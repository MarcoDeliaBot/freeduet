/**
 * D449: the learned skills of one person, in the database (docs/design/lessons-to-skills.md 4). Every read and write
 * names the person. A version is made active only by `approve` and `rollback`, which only the person's own routes call
 * (`routes.ts`, D451). `propose` is called by Iris's turn (`day.ts`, D454) and can only make a waiting version.
 *
 * A proposal is kept as `not_checked` first, then checked: the check takes minutes, and a note deleted meanwhile
 * withdraws the waiting version (migration 0089), after which the verdict is not written.
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, max, sql } from "drizzle-orm";
import type { Database } from "../../db/client";
import {
  type Evidence,
  learnedSkillKinds,
  learnedSkills,
  learnedSkillVersions,
  type NoteRef,
  noteIndex,
  users,
} from "../../db/schema";
import { cleanNote, isNoteId } from "../notebook";
import {
  type CheckNote,
  judge,
  readAnswer,
  type SkillCheckCompleter,
  systemText,
  userText,
} from "./check";
import {
  cleanKind,
  type Draft,
  fingerprint,
  instructionsOf,
  kindHash,
  normalKind,
  quoteHolds,
  type Refusal,
  readDraft,
} from "./checks";

/** The notes of a kind that a draft may be made from (4.2). */
export const CONSULTED_MAX = 12;

export type Proposal = {
  scope: "member" | "team";
  /** The member of a `member` skill. */
  member?: string;
  kind?: string;
  /** What the model sent: read by `readDraft`. */
  draft: unknown;
  /** Other notes of the kind the writer was given, for the check to look for a contradiction. */
  consulted?: readonly NoteRef[];
  /** Set for a revision: the skill's own scope and member apply, not the ones above. */
  skillId?: string;
};

export type CheckedState =
  | "proposed"
  | "did_not_pass"
  | "not_checked"
  | "withdrawn";

export type ProposeResult =
  | { ok: true; skillId: string; versionId: string; state: CheckedState }
  | {
      ok: false;
      reason: Refusal | "scope" | "no_evidence" | "no_skill" | "waiting";
    };

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * D451, "The person decides": the person's own words that they may approve a skill that did not pass. A key of
 * `users.preferences`, like Full access: the generic preferences route is strict and cannot write it. Only `true` is on.
 */
export const APPROVE_FAILED_PREFERENCE = "freeduetApproveFailedSkills";

/** The line that `instructionsOf` (checks.ts) puts last. */
const IF_FAILS = "When a step fails: ";

/** The steps and the "if a step fails" line, from the instructions as they are stored. */
export function partsOf(instructions: string) {
  const lines = instructions.split("\n");
  const ifFails = (lines.pop() ?? "").replace(IF_FAILS, "");
  return { steps: lines.map((line) => line.replace(/^\d+\. /, "")), ifFails };
}

export type ActionRefusal =
  | "no_skill"
  | "no_version"
  /** The version, or the skill, is not in a state that allows this. */
  | "state"
  /** The text that was read is not the text of the version. */
  | "fingerprint"
  /** The verdict that was read is not the version's verdict now: it was opened or checked again. */
  | "verdict"
  /** The approved text the verdict was made against is no longer the approved one: it goes back to `not_checked`. */
  | "stale"
  /** It did not pass, and the person's setting is off. */
  | "setting_off";

export type ActionResult =
  | { ok: true; number: number }
  | { ok: false; reason: ActionRefusal };

const refused = (reason: ActionRefusal) => ({ ok: false, reason }) as const;

const WAITING_STATES = ["proposed", "did_not_pass", "not_checked"] as const;

/**
 * What the person read about a version's check, as one hash: the page sends it back with "Approve", so that a press never
 * activates a version under another verdict than the one on screen. The text has its own hash (`fingerprint`).
 */
export function verdictStamp(
  version: typeof learnedSkillVersions.$inferSelect,
): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        version.id,
        version.state,
        version.reason,
        version.verdict?.labels ?? null,
        version.verdict?.grounded ?? null,
        version.score,
        version.previousScore,
        version.checkEngine,
        version.checkModel,
        version.checkedAt?.toISOString() ?? null,
        version.baseVersionId,
      ]),
    )
    .digest("hex");
}

const keyOf = (ref: NoteRef) => JSON.stringify([ref.member, ref.noteId]);

/**
 * This person's notes among `refs`, cleaned as they are shown, by `keyOf`. `lock` holds the rows until the
 * transaction ends, so a delete at the same moment runs after and finds what was saved.
 */
async function notesOf(
  database: Database | Transaction,
  ownerId: string,
  refs: readonly NoteRef[],
  lock = false,
): Promise<Map<string, CheckNote>> {
  const found = new Map<string, CheckNote>();
  for (const ref of refs) {
    if (!isNoteId(ref.noteId) || found.has(keyOf(ref))) continue;
    const query = database
      .select()
      .from(noteIndex)
      .where(
        and(
          eq(noteIndex.ownerUserId, ownerId),
          eq(noteIndex.memberBotId, ref.member),
          eq(noteIndex.noteId, ref.noteId),
        ),
      );
    const [row] = await (lock ? query.for("share") : query);
    if (!row) continue;
    const { asked, worked, corrected } = cleanNote(row);
    found.set(keyOf(ref), {
      member: ref.member,
      noteId: ref.noteId,
      asked,
      worked,
      corrected,
    });
  }
  return found;
}

/**
 * The approved text a revision is compared with: the active one, or the one that was active last, so that a skill
 * switched off meanwhile does not let a revision through without the comparison.
 */
export async function approvedBase(
  database: Database | Transaction,
  skillId: string,
) {
  const approved = await database
    .select()
    .from(learnedSkillVersions)
    .where(
      and(
        eq(learnedSkillVersions.skillId, skillId),
        inArray(learnedSkillVersions.state, ["active", "superseded"]),
      ),
    )
    .orderBy(
      sql`${learnedSkillVersions.activatedAt} desc nulls last`,
      desc(learnedSkillVersions.number),
    );
  return approved.find((each) => each.state === "active") ?? approved[0];
}

/**
 * A checked version whose verdict was made against another text than the approved one goes back to `not_checked`,
 * with nothing of the old verdict, so that no score is offered that no longer compares. True when it did. S5 calls it
 * in the transaction that would activate the version, with the skill's row locked.
 */
export async function reopenIfStale(
  transaction: Transaction,
  version: {
    id: string;
    skillId: string;
    baseVersionId: string | null;
  },
): Promise<boolean> {
  const base = await approvedBase(transaction, version.skillId);
  if ((base?.id ?? null) === version.baseVersionId) return false;
  const reopened = await transaction
    .update(learnedSkillVersions)
    .set({
      state: "not_checked",
      reason: "base_changed",
      verdict: null,
      score: null,
      previousScore: null,
      checkEngine: null,
      checkModel: null,
      checkedAt: null,
      baseVersionId: null,
    })
    .where(
      and(
        eq(learnedSkillVersions.id, version.id),
        inArray(learnedSkillVersions.state, ["proposed", "did_not_pass"]),
      ),
    )
    .returning({ id: learnedSkillVersions.id });
  return reopened.length > 0;
}

/** D454: the kind is named again only after three notes written from now on. */
export async function holdKind(
  database: Database | Transaction,
  ownerId: string,
  kind: string,
): Promise<void> {
  const heldSince = new Date();
  await database
    .insert(learnedSkillKinds)
    .values({ ownerUserId: ownerId, kindHash: kindHash(kind), heldSince })
    .onConflictDoUpdate({
      target: [learnedSkillKinds.ownerUserId, learnedSkillKinds.kindHash],
      set: { heldSince },
    });
}

function slugOf(title: string): string {
  const words = title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "");
  return `learned-${words ? `${words}-` : ""}${randomBytes(4).toString("hex")}`;
}

export function createLearnedSkills(
  database: Database,
  complete: SkillCheckCompleter,
) {
  const owned = (ownerId: string, versionId: string) =>
    database
      .select({ version: learnedSkillVersions, skill: learnedSkills })
      .from(learnedSkillVersions)
      .innerJoin(
        learnedSkills,
        eq(learnedSkills.id, learnedSkillVersions.skillId),
      )
      .where(
        and(
          eq(learnedSkills.ownerUserId, ownerId),
          eq(learnedSkillVersions.id, versionId),
        ),
      );

  /**
   * Ask the second model about a `not_checked` version of this person, and write its verdict. The state afterwards, or
   * null when there is no such version. Used by `propose`, and again on a later day for one that got no answer.
   */
  async function check(
    ownerId: string,
    versionId: string,
  ): Promise<CheckedState | null> {
    const [found] = await owned(ownerId, versionId);
    if (!found) return null;
    const { version, skill } = found;
    if (version.state !== "not_checked")
      return version.state === "proposed" ||
        version.state === "did_not_pass" ||
        version.state === "withdrawn"
        ? version.state
        : null;
    const evidence = [...version.evidence].sort((a, b) => a.step - b.step);
    const notes = await notesOf(database, ownerId, version.noteRefs);
    // A quote is proved again now: the note may have been written again since.
    const quotes = evidence.map((each) => {
      const note = notes.get(keyOf(each));
      return each.quote && note && quoteHolds(each.quote, note)
        ? each.quote
        : "";
    });
    const base = await approvedBase(database, skill.id);
    const revision = base !== undefined;
    const parts = partsOf(version.instructions);
    const draft: Draft = {
      title: version.title,
      summary: version.summary,
      ifFails: parts.ifFails,
      steps: evidence.map((each, at) => ({
        text: parts.steps[at] ?? "",
        member: each.member,
        noteId: each.noteId,
        quote: quotes[at] ?? "",
      })),
    };
    const nonce = randomBytes(6).toString("hex");
    const asked = await complete(
      systemText(nonce, revision),
      userText({
        draft,
        quotes,
        notes: [...notes.values()],
        ...(base
          ? {
              old: {
                title: base.title,
                summary: base.summary,
                instructions: base.instructions,
              },
            }
          : {}),
      }),
    ).catch(() => null);
    const answer = asked
      ? readAnswer(asked.text, { nonce, steps: evidence.length, revision })
      : null;
    const waiting = and(
      eq(learnedSkillVersions.id, versionId),
      eq(learnedSkillVersions.state, "not_checked"),
    );
    // The old text may have been switched while the model read it: its score then says nothing.
    const stale = (await approvedBase(database, skill.id))?.id !== base?.id;
    if (!asked || !answer || stale) {
      await database
        .update(learnedSkillVersions)
        .set({
          reason: !asked
            ? "no_answer"
            : !answer
              ? "bad_answer"
              : "base_changed",
        })
        .where(waiting);
    } else {
      const judged = judge(
        answer,
        quotes.map((quote) => quote !== ""),
      );
      await database
        .update(learnedSkillVersions)
        .set({
          state: judged.state,
          reason: judged.reason,
          verdict: { labels: answer.labels, grounded: judged.grounded },
          score: judged.score,
          previousScore: judged.previousScore,
          checkEngine: asked.engine,
          checkModel: asked.model,
          checkedAt: new Date(),
          baseVersionId: base?.id ?? null,
        })
        .where(waiting);
    }
    const [after] = await owned(ownerId, versionId);
    return (after?.version.state as CheckedState | undefined) ?? null;
  }

  /** One action of the person on one of their skills, with the skill's row locked until it ends. */
  function locked(
    ownerId: string,
    skillId: string,
    run: (transaction: Transaction) => Promise<ActionResult>,
  ): Promise<ActionResult> {
    return database.transaction(async (transaction) => {
      const [skill] = await transaction
        .select({ id: learnedSkills.id })
        .from(learnedSkills)
        .where(
          and(
            eq(learnedSkills.ownerUserId, ownerId),
            eq(learnedSkills.id, skillId),
          ),
        )
        .for("update");
      return skill ? run(transaction) : refused("no_skill");
    });
  }

  /** The version of this (owned) skill, read and held inside the transaction. */
  async function held(
    transaction: Transaction,
    skillId: string,
    versionId: string,
  ) {
    const [version] = await transaction
      .select()
      .from(learnedSkillVersions)
      .where(
        and(
          eq(learnedSkillVersions.skillId, skillId),
          eq(learnedSkillVersions.id, versionId),
        ),
      )
      .for("update");
    return version;
  }

  const supersedeActive = (transaction: Transaction, skillId: string) =>
    transaction
      .update(learnedSkillVersions)
      .set({ state: "superseded" })
      .where(
        and(
          eq(learnedSkillVersions.skillId, skillId),
          eq(learnedSkillVersions.state, "active"),
        ),
      )
      .returning({ number: learnedSkillVersions.number });

  /** The earlier active version is replaced first: the database allows one active version of a skill. */
  async function activate(
    transaction: Transaction,
    skillId: string,
    versionId: string,
  ) {
    await supersedeActive(transaction, skillId);
    await transaction
      .update(learnedSkillVersions)
      .set({ state: "active" })
      .where(eq(learnedSkillVersions.id, versionId));
  }

  /** Whether the text on screen is this version's text, computed from what is stored now. */
  const readIs = (
    version: typeof learnedSkillVersions.$inferSelect,
    sent: string,
  ) => fingerprint(version) === sent;

  async function approveFailed(
    reader: Database | Transaction,
    ownerId: string,
    lock = false,
  ): Promise<boolean> {
    const query = reader
      .select({
        on: sql<boolean>`coalesce(${users.preferences} -> ${APPROVE_FAILED_PREFERENCE} = 'true'::jsonb, false)`,
      })
      .from(users)
      .where(eq(users.id, ownerId));
    // Held, so that switching the setting off waits for an approval that read it, and the other way round.
    const [row] = await (lock ? query.for("share") : query);
    return row?.on === true;
  }

  return {
    check,

    approveFailed: (ownerId: string) => approveFailed(database, ownerId),

    /** The person's setting. Written by the person's own route only. */
    async setApproveFailed(ownerId: string, on: boolean): Promise<void> {
      const entry = JSON.stringify({ [APPROVE_FAILED_PREFERENCE]: on });
      await database
        .update(users)
        .set({
          preferences: sql`${users.preferences} || ${entry}::text::jsonb`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, ownerId));
    },

    /** One version of one skill of this person, or undefined. */
    async version(ownerId: string, skillId: string, versionId: string) {
      const [found] = await owned(ownerId, versionId);
      return found?.skill.id === skillId ? found.version : undefined;
    },

    /**
     * Make a waiting version the active one (design 4.4). Everything is read inside one transaction with the skill's
     * row locked. `override`: the person approves a version that did not pass, which needs their setting. `stamp` is the
     * verdict they read (`verdictStamp`).
     */
    approve(
      ownerId: string,
      skillId: string,
      input: {
        versionId: string;
        fingerprint: string;
        stamp: string;
        override: boolean;
      },
    ): Promise<ActionResult> {
      return locked(ownerId, skillId, async (transaction) => {
        const version = await held(transaction, skillId, input.versionId);
        if (!version) return refused("no_version");
        if (version.state !== (input.override ? "did_not_pass" : "proposed"))
          return refused("state");
        if (!readIs(version, input.fingerprint)) return refused("fingerprint");
        if (verdictStamp(version) !== input.stamp) return refused("verdict");
        if (
          input.override &&
          !(await approveFailed(transaction, ownerId, true))
        )
          return refused("setting_off");
        if (await reopenIfStale(transaction, version)) return refused("stale");
        await activate(transaction, skillId, version.id);
        return { ok: true, number: version.number };
      });
    },

    /** Go back to (or switch on again) a version the person approved before. No model call: the text is the stored one. */
    rollback(
      ownerId: string,
      skillId: string,
      input: { versionId: string; fingerprint: string },
    ): Promise<ActionResult> {
      return locked(ownerId, skillId, async (transaction) => {
        const version = await held(transaction, skillId, input.versionId);
        if (!version) return refused("no_version");
        if (version.state !== "superseded" || !version.activatedAt)
          return refused("state");
        if (!readIs(version, input.fingerprint)) return refused("fingerprint");
        await activate(transaction, skillId, version.id);
        return { ok: true, number: version.number };
      });
    },

    /** The person's "No" to a waiting version. It is kept as refused. */
    refuse(
      ownerId: string,
      skillId: string,
      versionId: string,
    ): Promise<ActionResult> {
      return locked(ownerId, skillId, async (transaction) => {
        const [done] = await transaction
          .update(learnedSkillVersions)
          .set({ state: "refused" })
          .where(
            and(
              eq(learnedSkillVersions.skillId, skillId),
              eq(learnedSkillVersions.id, versionId),
              inArray(learnedSkillVersions.state, [...WAITING_STATES]),
            ),
          )
          .returning({ number: learnedSkillVersions.number });
        return done ? { ok: true, number: done.number } : refused("state");
      });
    },

    /** No version stays active. The text is kept, and `rollback` switches it on again. */
    switchOff(ownerId: string, skillId: string): Promise<ActionResult> {
      return locked(ownerId, skillId, async (transaction) => {
        const [done] = await supersedeActive(transaction, skillId);
        return done ? { ok: true, number: done.number } : refused("state");
      });
    },

    /** The skill, its versions and their quotes, for real (the versions go with the row). */
    async remove(ownerId: string, skillId: string): Promise<boolean> {
      return database.transaction(async (transaction) => {
        const [gone] = await transaction
          .delete(learnedSkills)
          .where(
            and(
              eq(learnedSkills.ownerUserId, ownerId),
              eq(learnedSkills.id, skillId),
            ),
          )
          .returning({ kind: learnedSkills.kind });
        // D454: nothing of the skill stays. Only the kind's hash and the time, so that it is not proposed again at once.
        const kind = normalKind(gone?.kind);
        if (kind) await holdKind(transaction, ownerId, kind);
        return gone !== undefined;
      });
    },

    /**
     * `reopenIfStale` for one version of this person. Its state afterwards, or null when there is no such version. The
     * list asks this, so it is read with no lock first and nothing is locked while the base is unchanged. To write, the
     * skill's row is locked first and then the version's, the order of every other action.
     */
    async reopen(ownerId: string, versionId: string) {
      const [seen] = await owned(ownerId, versionId);
      if (!seen) return null;
      const { version, skill } = seen;
      if (
        (version.state !== "proposed" && version.state !== "did_not_pass") ||
        ((await approvedBase(database, skill.id))?.id ?? null) ===
          version.baseVersionId
      )
        return version.state;
      return database.transaction(async (transaction) => {
        const [mine] = await transaction
          .select({ id: learnedSkills.id })
          .from(learnedSkills)
          .where(eq(learnedSkills.id, skill.id))
          .for("update");
        const now = mine && (await held(transaction, skill.id, versionId));
        if (!now) return null;
        return (await reopenIfStale(transaction, now))
          ? "not_checked"
          : now.state;
      });
    },

    /**
     * Keep a draft that passes the code checks, then check it. Nothing is stored for a refused draft. `onKept` is told
     * as soon as the draft is stored, before the check, which takes minutes.
     */
    async propose(
      ownerId: string,
      proposal: Proposal,
      onKept?: (kept: { skillId: string; versionId: string }) => void,
    ): Promise<ProposeResult> {
      const read = readDraft(proposal.draft);
      if (!read.ok) return { ok: false, reason: read.reason };
      const { draft } = read;
      const instructions = instructionsOf(draft);
      const saved = await database.transaction(async (transaction) => {
        let skill: { id: string; scope: string; memberBotId: string | null };
        if (proposal.skillId) {
          const [held] = await transaction
            .select()
            .from(learnedSkills)
            .where(
              and(
                eq(learnedSkills.ownerUserId, ownerId),
                eq(learnedSkills.id, proposal.skillId),
              ),
            )
            .for("update");
          if (!held) return { ok: false, reason: "no_skill" } as const;
          const versions = await transaction
            .select({
              state: learnedSkillVersions.state,
              activatedAt: learnedSkillVersions.activatedAt,
            })
            .from(learnedSkillVersions)
            .where(eq(learnedSkillVersions.skillId, held.id));
          const active = versions.some((each) => each.state === "active");
          const waiting = versions.some((each) =>
            (WAITING_STATES as readonly string[]).includes(each.state),
          );
          // A revision is of an approved, active text, one at a time: one that did not pass waits for the person too.
          // A skill that was never approved takes a new first text once its last one was refused or withdrawn (D454).
          // A skill the person switched off takes nothing.
          if (!active && (waiting || versions.some((each) => each.activatedAt)))
            return { ok: false, reason: "no_skill" } as const;
          if (active && waiting)
            return { ok: false, reason: "waiting" } as const;
          skill = held;
        } else {
          const member = proposal.scope === "member" ? proposal.member : null;
          if (proposal.scope === "member" && !member)
            return { ok: false, reason: "scope" } as const;
          skill = {
            id: randomUUID(),
            scope: proposal.scope,
            memberBotId: member ?? null,
          };
        }
        const mine = (ref: NoteRef) =>
          skill.scope === "team" || ref.member === skill.memberBotId;
        const refs = [
          ...draft.steps.map(({ member, noteId }) => ({ member, noteId })),
          ...(proposal.consulted ?? []).slice(0, CONSULTED_MAX),
        ].filter(mine);
        const notes = await notesOf(transaction, ownerId, refs, true);
        // Every step names a note this person has, of a member of the skill: nothing else a model wrote as a
        // member's id is ever stored.
        if (!draft.steps.every((step) => mine(step) && notes.has(keyOf(step))))
          return { ok: false, reason: "no_evidence" } as const;
        if (!proposal.skillId)
          await transaction.insert(learnedSkills).values({
            id: skill.id,
            ownerUserId: ownerId,
            scope: proposal.scope,
            memberBotId: skill.memberBotId,
            slug: slugOf(draft.title),
            kind: cleanKind(proposal.kind),
          });
        // Only words that are in the person's own note are ever stored as evidence.
        const evidence: Evidence[] = draft.steps.map((step, at) => {
          const note = notes.get(keyOf(step));
          return {
            step: at + 1,
            member: step.member,
            noteId: step.noteId,
            quote: note && quoteHolds(step.quote, note) ? step.quote : "",
          };
        });
        const [last] = await transaction
          .select({ number: max(learnedSkillVersions.number) })
          .from(learnedSkillVersions)
          .where(eq(learnedSkillVersions.skillId, skill.id));
        const versionId = randomUUID();
        const text = {
          title: draft.title,
          summary: draft.summary,
          instructions,
        };
        await transaction.insert(learnedSkillVersions).values({
          id: versionId,
          skillId: skill.id,
          number: (last?.number ?? 0) + 1,
          ...text,
          fingerprint: fingerprint(text),
          evidence,
          noteRefs: [...notes.values()].map(({ member, noteId }) => ({
            member,
            noteId,
          })),
          state: "not_checked",
        });
        return { ok: true, skillId: skill.id, versionId } as const;
      });
      if (!saved.ok) return saved;
      onKept?.({ skillId: saved.skillId, versionId: saved.versionId });
      const state = await check(ownerId, saved.versionId);
      return { ...saved, state: state ?? "not_checked" };
    },

    /** This person's skills, oldest first, each with its versions, newest first. */
    async list(ownerId: string) {
      const skills = await database
        .select()
        .from(learnedSkills)
        .where(eq(learnedSkills.ownerUserId, ownerId))
        .orderBy(asc(learnedSkills.createdAt), asc(learnedSkills.id));
      if (skills.length === 0) return [];
      const versions = await database
        .select()
        .from(learnedSkillVersions)
        .where(
          inArray(
            learnedSkillVersions.skillId,
            skills.map((skill) => skill.id),
          ),
        )
        .orderBy(desc(learnedSkillVersions.number));
      return skills.map((skill) => ({
        ...skill,
        versions: versions.filter((version) => version.skillId === skill.id),
      }));
    },
  };
}

export type LearnedSkills = ReturnType<typeof createLearnedSkills>;
