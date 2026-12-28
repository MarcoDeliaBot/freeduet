/**
 * D455: an approved learned skill reaches a member (docs/design/lessons-to-skills.md 4.6). Reads only.
 *
 * TWO WAYS, and only the person's own ACTIVE versions in both: a proposed, not checked, did-not-pass, replaced, refused
 * or withdrawn version has another state, and a skill that is switched off or deleted has no active version.
 *
 * 1. ON A HANDED-OVER TASK the server picks at most one, by the words it shares with the title and "when to use"
 *    (the rule of `match.ts`), and adds it after the task in a marked block. It is picked after the conversation's lock is
 *    taken, just before the member runs, so one switched off or deleted while the task waited is not used. No tool is
 *    added, and the block is left out of the words that choose which granted tools are offered (`withoutSkillBlock`).
 * 2. WITH `/` IN A DIRECT CHAT the person picks it themself (`activeSkills`, served by `use-routes.ts`).
 *
 * The learning setting (D435) is not asked: "off" stops what is new, and an approved skill stays in use, as approved
 * lessons do.
 *
 * WHEN NOT, on a handed-over task: a relay or a notice; a task that was not started by the person (the notebook's own
 * rule, D267: a routine, a check-in, a trigger, a memory run, a browser away from the computer, and every hop after the
 * first); a member other than Iris handing over; a conversation that other people are in. On a member that belongs to
 * another person, only that member's own skill: a team skill is made from other members' notes, and the owner of the
 * member can read its work.
 *
 * Each use writes one audit line with ids only, before the member runs. With no line, no skill is used.
 */
import { and, desc, eq, or, sql } from "drizzle-orm";
import type { HandoffWork } from "../../agents/handoff-runner";
import {
  type AuditStore,
  handoffInitiator,
  recordAuditEvent,
} from "../../audit";
import type { Database } from "../../db/client";
import {
  learnedSkills,
  learnedSkillVersions,
  noteIndex,
} from "../../db/schema";
import { scoreSkills } from "./match";

/** Iris: `tenant.id` of the FreeDuet package. */
const IRIS = "freeduet";

export const SKILL_BLOCK_START = "=== Approved skill (added by FreeDuet) ===";
export const SKILL_BLOCK_END = "=== End of the approved skill ===";
/** The design's sentence (4.6). Read by a model, so not yet run live. */
export const SKILL_BLOCK_NOTE =
  "A skill the person approved. Use it where it fits; the person's words now come first. It adds no tool and no permission.";
/**
 * The longest block that is added, in characters (code points, as `readDraft` counts). What `readDraft` lets through is under 2,500 (title 80, "when to use"
 * 200, instructions 2,000 and the fixed lines). A longer one was not made here: it is not cut, it is not used.
 */
export const SKILL_BLOCK_CHARS_MAX = 2_600;

export type ActiveSkill = {
  id: string;
  versionId: string;
  slug: string;
  title: string;
  summary: string;
  instructions: string;
};

/**
 * This person's active skills for one member: the member's own and the team's. Newest approval first.
 * `ownOnly`: without the team's.
 */
export async function activeSkills(
  database: Database,
  ownerId: string,
  botId: string,
  ownOnly = false,
): Promise<ActiveSkill[]> {
  const own = eq(learnedSkills.memberBotId, botId);
  return database
    .select({
      id: learnedSkills.id,
      versionId: learnedSkillVersions.id,
      slug: learnedSkills.slug,
      title: learnedSkillVersions.title,
      summary: learnedSkillVersions.summary,
      instructions: learnedSkillVersions.instructions,
    })
    .from(learnedSkills)
    .innerJoin(
      learnedSkillVersions,
      eq(learnedSkillVersions.skillId, learnedSkills.id),
    )
    .where(
      and(
        eq(learnedSkills.ownerUserId, ownerId),
        eq(learnedSkillVersions.state, "active"),
        ownOnly ? own : or(own, eq(learnedSkills.scope, "team")),
      ),
    )
    .orderBy(desc(learnedSkillVersions.activatedAt), learnedSkills.id);
}

/** The one skill that fits the task best, or null. The rule is `match.ts`'s; a tie goes to the newer. */
export function matchingSkill(
  task: string,
  skills: readonly ActiveSkill[],
  notes: readonly string[] = [],
): ActiveSkill | null {
  const scores = scoreSkills(task, skills, notes);
  let best: ActiveSkill | null = null;
  let score = 0;
  skills.forEach((skill, at) => {
    if ((scores[at] ?? 0) > score) {
      best = skill;
      score = scores[at] as number;
    }
  });
  return best;
}

/** How many of the person's newest notes weigh the words. */
const NOTES_WEIGHED = 200;

/** The text of this person's newest indexed notes. It is only counted, and leaves the server in no form. */
async function noteTexts(database: Database, ownerId: string) {
  const rows = await database
    .select({
      asked: noteIndex.asked,
      worked: noteIndex.worked,
      corrected: noteIndex.corrected,
    })
    .from(noteIndex)
    .where(eq(noteIndex.ownerUserId, ownerId))
    .orderBy(desc(noteIndex.notedAt))
    .limit(NOTES_WEIGHED);
  return rows.map((row) => `${row.asked} ${row.worked} ${row.corrected}`);
}

const oneLine = (text: string) => text.replace(/\s+/gu, " ").trim();

/** What the member reads. Every line starts with fixed words or a step number, so none can pass for a line of the task. */
export function skillBlock(skill: ActiveSkill): string {
  return [
    SKILL_BLOCK_START,
    SKILL_BLOCK_NOTE,
    `Title: ${oneLine(skill.title)}`,
    `When to use: ${oneLine(skill.summary)}`,
    skill.instructions,
    SKILL_BLOCK_END,
  ].join("\n");
}

/** A hand-off's message without the block, which is the last thing on it. For choosing tools only. */
export function withoutSkillBlock(text: string): string {
  const at = text.lastIndexOf(`\n\n${SKILL_BLOCK_START}\n`);
  return at < 0 || !text.endsWith(SKILL_BLOCK_END) ? text : text.slice(0, at);
}

/** Whether somebody besides this person is in the conversation the task was handed over from. */
async function othersIn(database: Database, threadId: string, ownerId: string) {
  const rows = await database.execute(sql`
    select 1 from channel_memberships m
    where m.user_id <> ${ownerId} and m.channel_id in (
      select channel_id from group_bot_threads where thread_id = ${threadId}
      union select channel_id from intelligence_channel_mappings where thread_id = ${threadId}
    ) limit 1`);
  return Array.from(rows as unknown as Iterable<unknown>).length > 0;
}

/** Whether the member belongs to a person other than this one. */
export async function someoneElses(
  database: Database,
  botId: string,
  ownerId: string,
) {
  const rows = await database.execute(sql`
    select 1 from agent_profiles
    where agent_id = ${botId} and owner_user_id is not null and owner_user_id <> ${ownerId} limit 1`);
  return Array.from(rows as unknown as Iterable<unknown>).length > 0;
}

/**
 * The block for one hop that is about to run, or null. Called by the delivery with the conversation's lock held. A
 * failure to read or to write the audit line means no skill, never a failed hop.
 */
export function createSkillUse(database: Database, auditStore: AuditStore) {
  return async (work: HandoffWork): Promise<string | null> => {
    if (work.answerIn || work.fromBotId !== IRIS) return null;
    if (work.initiator !== undefined && work.initiator.kind !== "person")
      return null;
    try {
      if (await othersIn(database, work.threadId, work.actorId)) return null;
      const skills = await activeSkills(
        database,
        work.actorId,
        work.toBotId,
        await someoneElses(database, work.toBotId, work.actorId),
      );
      if (skills.length === 0) return null;
      const skill = matchingSkill(
        work.task,
        skills,
        await noteTexts(database, work.actorId),
      );
      if (!skill) return null;
      const block = skillBlock(skill);
      if (Array.from(block).length > SKILL_BLOCK_CHARS_MAX) return null;
      await recordAuditEvent(auditStore, {
        eventType: "configuration.changed",
        targetType: "learned_skill",
        targetId: skill.id,
        actorUserId: work.actorId,
        initiator: handoffInitiator(work.fromBotId, work.initiator),
        payload: {
          change: "learned_skill_used",
          versionId: skill.versionId,
          member: work.toBotId,
        },
      });
      return block;
    } catch {
      console.warn("[learned skills] no skill was added to a hand-off");
      return null;
    }
  };
}
