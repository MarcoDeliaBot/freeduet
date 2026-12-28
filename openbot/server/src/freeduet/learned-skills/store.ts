/**
 * D449: the learned skills of one person, in the database (docs/design/lessons-to-skills.md 4). Every read and write
 * names the person. Nothing here activates a version: that is the person's own route, a later slice (S5), and nothing
 * calls this store yet (S6).
 *
 * A proposal is kept as `not_checked` first, then checked: the check takes minutes, and a note deleted meanwhile
 * withdraws the waiting version (migration 0089), after which the verdict is not written.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, max, sql } from "drizzle-orm";
import type { Database } from "../../db/client";
import {
  type Evidence,
  learnedSkills,
  learnedSkillVersions,
  type NoteRef,
  noteIndex,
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
    const lines = version.instructions.split("\n");
    const draft: Draft = {
      title: version.title,
      summary: version.summary,
      ifFails: (lines.pop() ?? "").replace(/^When a step fails: /, ""),
      steps: evidence.map((each, at) => ({
        text: (lines[at] ?? "").replace(/^\d+\. /, ""),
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

  return {
    check,

    /** `reopenIfStale` for one version of this person. Its state afterwards, or null when there is no such version. */
    async reopen(ownerId: string, versionId: string) {
      return database.transaction(async (transaction) => {
        const [found] = await transaction
          .select({ version: learnedSkillVersions })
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
          )
          .for("update");
        if (!found) return null;
        return (await reopenIfStale(transaction, found.version))
          ? "not_checked"
          : found.version.state;
      });
    },

    /** Keep a draft that passes the code checks, then check it. Nothing is stored for a refused draft. */
    async propose(ownerId: string, proposal: Proposal): Promise<ProposeResult> {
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
          const open = await transaction
            .select({ state: learnedSkillVersions.state })
            .from(learnedSkillVersions)
            .where(
              and(
                eq(learnedSkillVersions.skillId, held.id),
                inArray(learnedSkillVersions.state, [
                  "active",
                  "proposed",
                  "not_checked",
                ]),
              ),
            );
          // A revision is of an approved, active text, one at a time.
          if (!open.some((each) => each.state === "active"))
            return { ok: false, reason: "no_skill" } as const;
          if (open.length > 1) return { ok: false, reason: "waiting" } as const;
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
