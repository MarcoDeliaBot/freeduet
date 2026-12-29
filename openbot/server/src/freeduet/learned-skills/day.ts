/**
 * D454: Iris's day note and her two tools, `sort_notes` and `propose_skill` (docs/design/lessons-to-skills.md 4.2).
 * This is what turns learned skills on. It can only make a waiting version: no code here activates one.
 *
 * THE HOOK. A middleware on Iris's run, inside the one that states the run (copilot.ts, `runWith`). On the person's own
 * live turn it adds `forwardedProps.openbotSkillDay` and the two tools, which run here, in this process, through the
 * same `HeadlessToolsMiddleware` as every other server tool. agent-freeduet writes the note into Iris's system text
 * (`freeduet/skill_day.py`) and drops note and tools on a metered engine. The note's texts are in that system text
 * only: no tool result holds them, so the conversation keeps no copy of it.
 *
 * WHOSE TURN (`ownTurn`, the rule of D450, `origin.own_live_message` in agent-freeduet): the person's watched chat
 * request, or a message from their linked messaging app. Never a routine, a trigger, a check-in, a task, a hand-off,
 * a group turn, words from the microphone or a resumed run.
 *
 * ONCE A DAY. The first such turn of a UTC day with an unsorted note claims the day in `learned_skill_days`; only that
 * run gets the note again (a turn has several segments). One draft a day, claimed the same way, and one new check a day
 * of a draft that got no answer. The learning setting of D435 rules all of it: "off", or a setting that cannot be read,
 * means no note, no tool and no check.
 */
import {
  type AbstractAgent,
  type BaseEvent,
  Middleware,
  type RunAgentInput,
} from "@ag-ui/client";
import {
  type HeadlessTool,
  HeadlessToolsMiddleware,
} from "@openbot/toolkit/headless-tools";
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
} from "drizzle-orm";
import { defer, from, type Observable, switchMap } from "rxjs";
import { z } from "zod";
import {
  type RunAssertion,
  readRunAssertion,
} from "../../agents/callback-token";
import { isPassedAnswer } from "../../approvals/questions";
import type { AuditSink } from "../../audit";
import type { Database } from "../../db/client";
import {
  agentProfiles,
  learnedSkillDays,
  learnedSkillKinds,
  learnedSkills,
  learnedSkillVersions,
  type NamedKind,
  type NoteRef,
  noteIndex,
} from "../../db/schema";
import type { LearningMode } from "../mistake-lessons";
import { cleanNote } from "../notebook";
import { kindAllowed, kindHash, normalKind } from "./checks";
import {
  approvedBase,
  CONSULTED_MAX,
  holdKind,
  type LearnedSkills,
  type ProposeResult,
} from "./store";

/** The `forwardedProps` key agent-freeduet reads (agent-freeduet/freeduet/skill_day.py). */
export const SKILL_DAY_PROP = "openbotSkillDay";
/** Iris. */
export const SKILL_DAY_MEMBER = "freeduet";
export const SORT_NOTES_TOOL = "sort_notes";
export const PROPOSE_SKILL_TOOL = "propose_skill";
export const NOTES_SHOWN = 20;
/** A kind with no skill is named at this many notes; one with a skill at `NEW_NOTES` written since. */
export const FIRST_NOTES = 5;
export const NEW_NOTES = 3;
const KINDS_SHOWN = 50;
/** Drafts the code checks may refuse in one day before the day's one draft is used up. */
const MAX_REFUSALS = 3;
/** How long a tool call waits for the second model. The check goes on after it. */
const CHECK_WAIT_MS = 45_000;

export type SkillNote = {
  member: string;
  noteId: string;
  asked: string;
  worked: string;
  corrected: string;
};
export type SkillDayValue = {
  version: 1;
  notes: SkillNote[];
  kinds: string[];
  named: null | {
    kind: string;
    notes: SkillNote[];
    /** The approved text, for a revision. */
    old: null | { title: string; summary: string; instructions: string };
  };
};

export type SkillDayTurn = {
  value: () => Promise<SkillDayValue | null>;
  tools: HeadlessTool[];
};
export type LoadSkillDay = (
  input: RunAgentInput,
) => Promise<SkillDayTurn | null>;

const VOICE_ID_PREFIX = "voice-";
const HANDOFF_ID_PREFIX = "handoff-";
const DELIVERY_ID_PREFIX = "delivery:";

/** Whether this run was started by the person's own live message (the rule of D450). */
export function ownTurn(
  input: RunAgentInput,
  claims: RunAssertion | null,
  botId: string,
  ownerId: string,
): boolean {
  if (!claims || claims.botId !== botId || claims.actorId !== ownerId)
    return false;
  if (claims.runId !== input.runId || (input.resume?.length ?? 0) > 0)
    return false;
  if (claims.handoff || (claims.depth ?? 0) > 0 || claims.continues)
    return false;
  const kind = claims.initiator?.kind ?? "person";
  if (kind !== "person" && kind !== "remote") return false;
  const latest = [...input.messages]
    .reverse()
    .find((message) => message.role === "user");
  if (!latest) return false;
  const id = latest.id ?? "";
  if (id.startsWith(VOICE_ID_PREFIX) || id.startsWith(HANDOFF_ID_PREFIX))
    return false;
  // D458: nor is the answer to a colleague's question, which quotes the colleague.
  if (isPassedAnswer(id)) return false;
  return (
    claims.watched !== undefined ||
    (kind === "person" && id === `${DELIVERY_ID_PREFIX}${claims.runId}`)
  );
}

const sortInput = z.strictObject({
  notes: z
    .array(
      z.strictObject({
        member: z.string().max(200),
        noteId: z.string().max(100),
        kind: z.string().max(200),
      }),
    )
    .min(1)
    .max(NOTES_SHOWN),
});
const proposeInput = z.strictObject({
  kind: z.string().max(200),
  /** A revision only: the notes change nothing in the approved text. */
  unchanged: z.boolean().optional(),
  title: z.string().optional(),
  summary: z.string().optional(),
  steps: z
    .array(
      z.strictObject({
        text: z.string(),
        member: z.string(),
        noteId: z.string(),
        quote: z.string(),
      }),
    )
    .optional(),
  ifFails: z.string().optional(),
});

const NOT_THIS_TURN =
  "Refused. This tool works only in the turn that got the note about skills. Nothing was changed.";
const OFF =
  "Refused. Learning from mistakes is switched off, or its setting cannot be read. Nothing was changed.";
const ONE_A_DAY =
  "One skill draft a day, and today's is used. Nothing else to do about skills.";

const keyOf = (ref: NoteRef) => JSON.stringify([ref.member, ref.noteId]);

export function createSkillDays(deps: {
  database: Database;
  store: LearnedSkills;
  /** The key that signs run statements. */
  encryptionKey: string;
  /** The D435 setting, or null when it cannot be read. */
  mode: () => Promise<LearningMode | null>;
  audit?: AuditSink;
  now?: () => Date;
  checkWaitMs?: number;
}) {
  const { database, store } = deps;
  const now = deps.now ?? (() => new Date());
  const today = () => now().toISOString().slice(0, 10);
  const on = async () => {
    const mode = await deps.mode().catch(() => null);
    return mode === "propose" || mode === "apply";
  };

  const dayOf = async (ownerId: string) =>
    (
      await database
        .select()
        .from(learnedSkillDays)
        .where(eq(learnedSkillDays.ownerUserId, ownerId))
    )[0];

  /** This person's notes, cleaned, never those of a member that is deleted or retired. */
  async function notesWhere(ownerId: string, unsorted: boolean, limit: number) {
    const rows = await database
      .select({ note: noteIndex })
      .from(noteIndex)
      .leftJoin(agentProfiles, eq(agentProfiles.agentId, noteIndex.memberBotId))
      .where(
        and(
          eq(noteIndex.ownerUserId, ownerId),
          isNull(agentProfiles.deletedAt),
          unsorted ? isNull(noteIndex.kind) : isNotNull(noteIndex.kind),
        ),
      )
      .orderBy(
        unsorted ? asc(noteIndex.notedAt) : desc(noteIndex.notedAt),
        asc(noteIndex.memberBotId),
        asc(noteIndex.noteId),
      )
      .limit(limit);
    return rows.map((row) => row.note);
  }

  /** Those of `refs` that are still there, in their order. */
  async function notesOfRefs(ownerId: string, refs: readonly NoteRef[]) {
    if (refs.length === 0) return [];
    const rows = await database
      .select()
      .from(noteIndex)
      .where(
        and(
          eq(noteIndex.ownerUserId, ownerId),
          inArray(
            noteIndex.noteId,
            refs.map((ref) => ref.noteId),
          ),
        ),
      );
    const byKey = new Map(
      rows.map((row) => [
        keyOf({ member: row.memberBotId, noteId: row.noteId }),
        row,
      ]),
    );
    return refs.flatMap((ref) => byKey.get(keyOf(ref)) ?? []);
  }

  const shownAs = (row: typeof noteIndex.$inferSelect): SkillNote => ({
    member: row.memberBotId,
    noteId: row.noteId,
    ...(({ asked, worked, corrected }) => ({ asked, worked, corrected }))(
      cleanNote(row),
    ),
  });

  async function value(
    ownerId: string,
    runId: string,
  ): Promise<SkillDayValue | null> {
    const row = await dayOf(ownerId);
    if (!row || row.runId !== runId || row.day !== today()) return null;
    const shown = (await notesOfRefs(ownerId, row.shown)).filter(
      (note) => note.kind === null,
    );
    const kinds = await database
      .selectDistinct({ kind: noteIndex.kind })
      .from(noteIndex)
      .where(and(eq(noteIndex.ownerUserId, ownerId), isNotNull(noteIndex.kind)))
      .orderBy(asc(noteIndex.kind))
      .limit(KINDS_SHOWN);
    let named: SkillDayValue["named"] = null;
    if (row.named) {
      const base = row.named.skillId
        ? await approvedBase(database, row.named.skillId)
        : undefined;
      named = {
        kind: row.named.kind,
        notes: (await notesOfRefs(ownerId, row.named.refs)).map(shownAs),
        old: base
          ? {
              title: base.title,
              summary: base.summary,
              instructions: base.instructions,
            }
          : null,
      };
    }
    return {
      version: 1,
      notes: shown.map(shownAs),
      kinds: kinds.flatMap((each) => each.kind ?? []),
      named,
    };
  }

  /** The kind to name now (design 4.2, 3 and 4), or null. The server counts; nothing here is a model's word. */
  async function reachedKind(ownerId: string): Promise<NamedKind | null> {
    const notes = await notesWhere(ownerId, false, 2_000);
    const byKind = new Map<string, typeof notes>();
    for (const note of notes) {
      const kind = normalKind(note.kind);
      if (!kind) continue;
      byKind.set(kind, [...(byKind.get(kind) ?? []), note]);
    }
    const skills = await database
      .select()
      .from(learnedSkills)
      .where(eq(learnedSkills.ownerUserId, ownerId))
      .orderBy(desc(learnedSkills.createdAt));
    const versions = skills.length
      ? await database
          .select()
          .from(learnedSkillVersions)
          .where(
            inArray(
              learnedSkillVersions.skillId,
              skills.map((skill) => skill.id),
            ),
          )
          .orderBy(desc(learnedSkillVersions.number))
      : [];
    const marks = new Map(
      (
        await database
          .select()
          .from(learnedSkillKinds)
          .where(eq(learnedSkillKinds.ownerUserId, ownerId))
      ).map((mark) => [mark.kindHash, mark]),
    );
    const found: (NamedKind & { namedAt: number; count: number })[] = [];
    for (const [kind, all] of byKind) {
      const mark = marks.get(kindHash(kind));
      const skill = skills.find((each) => normalKind(each.kind) === kind);
      const mine = skill?.memberBotId
        ? all.filter((note) => note.memberBotId === skill.memberBotId)
        : all;
      const own = versions.filter((each) => each.skillId === skill?.id);
      // One waiting draft at a time; a skill the person switched off is left alone.
      if (
        own.some(
          (each) =>
            each.state === "proposed" ||
            each.state === "did_not_pass" ||
            each.state === "not_checked",
        ) ||
        (!own.some((each) => each.state === "active") &&
          own.some((each) => each.activatedAt))
      )
        continue;
      const since = Math.max(
        mark?.heldSince?.getTime() ?? 0,
        own[0]?.createdAt.getTime() ?? 0,
      );
      const fresh = mine.filter((note) => note.notedAt.getTime() > since);
      if (!skill && mine.length < FIRST_NOTES) continue;
      if (since > 0 && fresh.length < NEW_NOTES) continue;
      const members = new Set(mine.map((note) => note.memberBotId));
      const scope = skill?.scope ?? (members.size > 1 ? "team" : "member");
      found.push({
        kind,
        skillId: skill?.id ?? null,
        scope,
        member:
          scope === "member"
            ? (skill?.memberBotId ?? mine[0]?.memberBotId ?? null)
            : null,
        refs: mine.slice(0, CONSULTED_MAX).map((note) => ({
          member: note.memberBotId,
          noteId: note.noteId,
        })),
        namedAt: mark?.namedAt?.getTime() ?? 0,
        count: mine.length,
      });
    }
    found.sort(
      (a, b) =>
        a.namedAt - b.namedAt ||
        b.count - a.count ||
        a.kind.localeCompare(b.kind),
    );
    const first = found[0];
    if (!first) return null;
    const { namedAt: _, count: __, ...named } = first;
    return named;
  }

  async function sortNotes(
    ownerId: string,
    runId: string,
    args: unknown,
  ): Promise<string> {
    const read = sortInput.safeParse(args);
    if (!read.success)
      return `Refused. Give 1 to ${NOTES_SHOWN} notes, each with member, noteId and kind.`;
    const row = await dayOf(ownerId);
    if (!row || row.runId !== runId || row.day !== today())
      return NOT_THIS_TURN;
    if (!(await on())) return OFF;
    const shown = new Set(row.shown.map(keyOf));
    let sorted = 0;
    let refused = 0;
    for (const each of read.data.notes) {
      const kind = kindAllowed(each.kind) ? normalKind(each.kind) : null;
      // Only a note this very turn showed: that is this person's note, and no other id is looked up.
      if (!kind || !shown.has(keyOf(each))) {
        refused += 1;
        continue;
      }
      const written = await database
        .update(noteIndex)
        .set({ kind })
        .where(
          and(
            eq(noteIndex.ownerUserId, ownerId),
            eq(noteIndex.memberBotId, each.member),
            eq(noteIndex.noteId, each.noteId),
            isNull(noteIndex.kind),
          ),
        )
        .returning({ noteId: noteIndex.noteId });
      if (written.length > 0) sorted += 1;
      else refused += 1;
    }
    const said = [
      `Sorted ${sorted} note(s).${refused ? ` ${refused} refused: not a note shown in this turn with no kind yet, or a kind that is empty or holds a link, an address, a command, a long number or a code.` : ""}`,
    ];
    if (row.candidateDay === today()) return [...said, ONE_A_DAY].join(" ");
    let named = row.named;
    if (!named) {
      named = await reachedKind(ownerId);
      if (named) {
        await database
          .update(learnedSkillDays)
          .set({ named })
          .where(eq(learnedSkillDays.ownerUserId, ownerId));
        const namedAt = now();
        await database
          .insert(learnedSkillKinds)
          .values({
            ownerUserId: ownerId,
            kindHash: kindHash(named.kind),
            namedAt,
          })
          .onConflictDoUpdate({
            target: [learnedSkillKinds.ownerUserId, learnedSkillKinds.kindHash],
            set: { namedAt },
          });
      }
    }
    if (!named)
      return [...said, "No kind of work has enough notes for a skill."].join(
        " ",
      );
    return [
      ...said,
      `The kind ${JSON.stringify(named.kind)} has enough notes for ${named.skillId ? "a revised or new draft" : "a skill"}. Its notes are now in your instructions, under "Notes of the named kind". Write the draft with ${PROPOSE_SKILL_TOOL} and that kind.`,
    ].join(" ");
  }

  async function audit(ownerId: string, skillId: string, versionId: string) {
    await deps.audit
      ?.record({
        eventType: "configuration.changed",
        targetType: "learned_skill",
        targetId: skillId,
        actorUserId: ownerId,
        payload: { change: "learned_skill_proposed", versionId },
      })
      .catch(() => console.warn("[learned skills] no audit line for a draft"));
  }

  async function propose(
    ownerId: string,
    runId: string,
    args: unknown,
  ): Promise<string> {
    const read = proposeInput.safeParse(args);
    if (!read.success)
      return "Refused. Give kind, title, summary, ifFails and steps, each step with text, member, noteId and quote. A skill has no other field, and no tool.";
    const row = await dayOf(ownerId);
    if (!row || row.runId !== runId || row.day !== today())
      return NOT_THIS_TURN;
    if (!(await on())) return OFF;
    const day = today();
    if (row.candidateDay === day) return ONE_A_DAY;
    const named = row.named;
    if (!named || normalKind(read.data.kind) !== named.kind)
      return `Refused. A draft is only for the kind that ${SORT_NOTES_TOOL} named in this turn.`;
    if (read.data.unchanged) {
      if (!named.skillId || !(await approvedBase(database, named.skillId)))
        return "Refused. There is no approved text to leave unchanged.";
      await holdKind(database, ownerId, named.kind);
      await database
        .update(learnedSkillDays)
        .set({ named: null })
        .where(eq(learnedSkillDays.ownerUserId, ownerId));
      return "The approved skill stays as it is.";
    }
    const { title, summary, steps, ifFails } = read.data;
    const refs = new Set(named.refs.map(keyOf));
    if (!steps?.every((step) => refs.has(keyOf(step))))
      return "Refused. Every step names one of the notes of the named kind, by its member and noteId. Nothing was kept.";
    // The day's one draft, claimed in one statement: of two calls at the same moment one gets it.
    const claimed = await database
      .update(learnedSkillDays)
      .set({ candidateDay: day })
      .where(
        and(
          eq(learnedSkillDays.ownerUserId, ownerId),
          sql`${learnedSkillDays.candidateDay} is distinct from ${day}`,
        ),
      )
      .returning({ ownerUserId: learnedSkillDays.ownerUserId });
    if (claimed.length === 0) return ONE_A_DAY;

    let kept: { skillId: string; versionId: string } | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let told: (value: "slow") => void = () => {};
    const slow = new Promise<"slow">((resolve) => {
      told = resolve;
    });
    const release = () =>
      database
        .update(learnedSkillDays)
        .set({
          candidateDay: sql`case when ${learnedSkillDays.refusals} + 1 >= ${MAX_REFUSALS} then ${day} else null end`,
          refusals: sql`${learnedSkillDays.refusals} + 1`,
        })
        .where(eq(learnedSkillDays.ownerUserId, ownerId));
    const running = store.propose(
      ownerId,
      {
        scope: named.scope,
        ...(named.member ? { member: named.member } : {}),
        ...(named.skillId ? { skillId: named.skillId } : {}),
        kind: named.kind,
        draft: { title, summary, steps, ifFails },
        consulted: named.refs,
      },
      (stored) => {
        kept = stored;
        timer = setTimeout(
          () => told("slow"),
          deps.checkWaitMs ?? CHECK_WAIT_MS,
        );
      },
    );
    let result: ProposeResult | "slow";
    try {
      result = await Promise.race([running, slow]);
    } catch (error) {
      // Before the draft was stored: nothing was kept. After it: the draft is there, so it is audited and said.
      if (!kept) {
        await release();
        throw error;
      }
      result = "slow";
    } finally {
      clearTimeout(timer);
    }
    if (result !== "slow" && !result.ok) {
      await release();
      return `Refused. The draft did not pass FreeDuet's own checks (${result.reason}), so nothing was kept. 3 to 8 one-line steps, at most 2,000 characters, no link, address, long number, key or command.`;
    }
    if (result === "slow")
      running.catch((error) =>
        console.warn(
          "[learned skills] a check failed:",
          error instanceof Error ? error.message : error,
        ),
      );
    const ids = result === "slow" ? kept : result;
    if (!ids) return "The draft was not kept.";
    await database
      .update(learnedSkillDays)
      .set({ named: null })
      .where(eq(learnedSkillDays.ownerUserId, ownerId));
    await audit(ownerId, ids.skillId, ids.versionId);
    // Read again: the person may have deleted the skill while the second model read the draft.
    const [stored] = await database
      .select({ id: learnedSkillVersions.id })
      .from(learnedSkillVersions)
      .where(eq(learnedSkillVersions.id, ids.versionId));
    if (!stored)
      return "The skill was deleted while its draft was being checked, so nothing of the draft is kept. Do not say that it waits for an answer.";
    const state = result === "slow" ? "not_checked" : result.state;
    const what = {
      proposed:
        "It passed the second model's check and now waits for the person's answer.",
      did_not_pass:
        "It did not pass the second model's check. The person can read why.",
      not_checked:
        "The second model has not answered yet, so it is not checked and cannot be approved now.",
      withdrawn:
        "It was withdrawn: a note it used was deleted or changed meanwhile.",
    }[state];
    return JSON.stringify({
      proposal: { skillId: ids.skillId, versionId: ids.versionId, state },
      say: `The draft is kept and is NOT active. ${what} Only the person can approve it, on the card in this conversation or on the Skills page. Mention it to them in one sentence, and do not say or suggest that it is approved or in use.`,
    });
  }

  /** Once a day, one draft of this person that got no answer on an earlier day is checked again (design 4.3). */
  async function retry(ownerId: string): Promise<void> {
    const day = today();
    const before = new Date(`${day}T00:00:00Z`);
    const waiting = await database
      .select({ id: learnedSkillVersions.id })
      .from(learnedSkillVersions)
      .innerJoin(
        learnedSkills,
        eq(learnedSkills.id, learnedSkillVersions.skillId),
      )
      .where(
        and(
          eq(learnedSkills.ownerUserId, ownerId),
          eq(learnedSkillVersions.state, "not_checked"),
          sql`${learnedSkillVersions.createdAt} < ${before.toISOString()}::timestamptz`,
        ),
      )
      .orderBy(asc(learnedSkillVersions.id));
    if (waiting.length === 0) return;
    const row = await dayOf(ownerId);
    if (row?.retryDay === day) return;
    // In turn, so that one that never gets an answer does not stand in the way of the others.
    const next =
      waiting.find((each) => each.id > (row?.retryVersionId ?? ""))?.id ??
      (waiting[0] as { id: string }).id;
    const claimed = await database
      .insert(learnedSkillDays)
      .values({ ownerUserId: ownerId, retryDay: day, retryVersionId: next })
      .onConflictDoUpdate({
        target: learnedSkillDays.ownerUserId,
        set: { retryDay: day, retryVersionId: next },
        setWhere: sql`${learnedSkillDays.retryDay} is distinct from ${day}`,
      })
      .returning({ ownerUserId: learnedSkillDays.ownerUserId });
    if (claimed.length === 0) return;
    // Not awaited: the turn does not wait for a second model.
    void store
      .check(ownerId, next)
      .catch((error) =>
        console.warn(
          "[learned skills] a check failed:",
          error instanceof Error ? error.message : error,
        ),
      );
  }

  function tools(ownerId: string, runId: string): HeadlessTool[] {
    const schema = (shape: z.ZodType) =>
      z.toJSONSchema(shape) as Record<string, unknown>;
    return [
      {
        definition: {
          name: SORT_NOTES_TOOL,
          description:
            "Give each note shown in today's note about skills a kind of work (a few words; the same words for the same kind). Give member and noteId exactly as shown. The result says whether a kind has enough notes for a skill.",
          parameters: schema(sortInput),
        },
        execute: (args) => sortNotes(ownerId, runId, args),
      },
      {
        definition: {
          name: PROPOSE_SKILL_TOOL,
          description: `Write the draft of one skill, only for the kind that ${SORT_NOTES_TOOL} named: title, summary (when to use it), 3 to 8 steps and ifFails. For each step give the member and noteId of the note it comes from and quote its exact words (8 to 140 characters). It declares no tools. This only PROPOSES: nothing is active until the person approves it on the card.`,
          parameters: schema(proposeInput),
        },
        execute: (args) => propose(ownerId, runId, args),
      },
    ];
  }

  async function open(
    ownerId: string,
    input: RunAgentInput,
  ): Promise<SkillDayTurn | null> {
    const forwarded = (input.forwardedProps ?? {}) as Record<string, unknown>;
    const claims = readRunAssertion(forwarded.openbotRun, deps.encryptionKey);
    if (!ownTurn(input, claims, SKILL_DAY_MEMBER, ownerId)) return null;
    const day = today();
    const turn = (): SkillDayTurn => ({
      value: () => value(ownerId, input.runId),
      tools: tools(ownerId, input.runId),
    });
    const row = await dayOf(ownerId);
    const retried = row?.retryDay === day;
    if (row?.day === day && row.runId !== input.runId && retried) return null;
    if (!(await on())) return null;
    if (!retried) await retry(ownerId);
    if (row?.day === day) return row.runId === input.runId ? turn() : null;
    const shown = (await notesWhere(ownerId, true, NOTES_SHOWN)).map(
      (note) => ({
        member: note.memberBotId,
        noteId: note.noteId,
      }),
    );
    if (shown.length === 0) return null;
    const start = {
      day,
      runId: input.runId,
      shown,
      named: null,
      refusals: 0,
    };
    // The day's note, claimed in one statement: of two turns at the same moment one gets it.
    const claimed = await database
      .insert(learnedSkillDays)
      .values({ ownerUserId: ownerId, ...start })
      .onConflictDoUpdate({
        target: learnedSkillDays.ownerUserId,
        set: start,
        setWhere: sql`${learnedSkillDays.day} is distinct from ${day}`,
      })
      .returning({ ownerUserId: learnedSkillDays.ownerUserId });
    return claimed.length > 0 ? turn() : null;
  }

  return {
    /** The loader of one person, as the agents of their request are built. */
    for:
      (ownerId: string): LoadSkillDay =>
      (input) =>
        open(ownerId, input),
  };
}

/** Adds the day's note and tools to Iris's run; whatever a caller put under the key is dropped. */
export class SkillDayMiddleware extends Middleware {
  constructor(
    private readonly botId: string,
    private readonly load: LoadSkillDay | undefined,
  ) {
    super();
  }

  run(input: RunAgentInput, next: AbstractAgent): Observable<BaseEvent> {
    const { [SKILL_DAY_PROP]: _fromCaller, ...own } = (input.forwardedProps ??
      {}) as Record<string, unknown>;
    const clean = { ...input, forwardedProps: own };
    const load = this.load;
    if (!load || this.botId !== SKILL_DAY_MEMBER)
      return this.runNext(clean, next);
    return defer(() =>
      // A failed read costs a note, never a conversation.
      from(
        load(clean).catch((error) => {
          console.warn(
            "[learned skills] the day note was not made:",
            error instanceof Error ? error.message : error,
          );
          return null;
        }),
      ),
    ).pipe(
      switchMap((turn) => {
        if (!turn) return this.runNext(clean, next);
        // Read again for every segment: after `sort_notes` the named kind's notes are part of it.
        const stated = {
          run: (request: RunAgentInput) =>
            defer(() => from(turn.value().catch(() => null))).pipe(
              switchMap((value) =>
                next.run({
                  ...request,
                  forwardedProps: {
                    ...request.forwardedProps,
                    ...(value ? { [SKILL_DAY_PROP]: value } : {}),
                  },
                }),
              ),
            ),
        } as AbstractAgent;
        return new HeadlessToolsMiddleware(turn.tools, {
          kind: "person",
        }).run(clean, stated);
      }),
    );
  }
}
