/**
 * A relay that fails for good tells the person (docs/M1_PLAN.md, D453).
 *
 * THE GAP. A colleague's answer goes home as a relay, a turn of the member that asked. A relay that used up
 * its attempts (a busy conversation, an engine that fails) or was refused or capped ended in silence: the
 * hand-off runner sends no notice about a relay or a notice, so that nothing recurses, and the "Needs you"
 * lists leave those rows out.
 *
 * WHAT IT DOES. One fixed line in the conversation that asked, naming the colleague. No model call, no run,
 * no lock and no work item, so there is nothing that can fail and be noticed again. Only the two names go into
 * the line: never the task, the colleague's words, or the failure's reason. The line is not retried if it
 * cannot be written, and an open conversation shows it after a reload.
 *
 * ONCE. The line's id comes from the failed row's key and is unique in Postgres, so a second worker, or the
 * same row run again after a restart between this line and the release, writes nothing.
 *
 * WHOSE. Only the person's own conversation: the thread row must be theirs. A group's line goes into the
 * group's transcript, and only while nobody but the person is in the group. A conversation this server does
 * not keep (Intelligence on, outside a group) gets no line.
 */
import { createHash } from "node:crypto";
import type { BaseEvent } from "@ag-ui/client";
import { EventType } from "@ag-ui/client";
import { and, eq, gte, isNull, sql } from "drizzle-orm";
import { HANDOFF_KIND } from "../agents/handoff";
import type { HandoffWork } from "../agents/handoff-runner";
import { plainName } from "../approvals/questions";
import { createGroupStore } from "../channels/group";
import type { Database } from "../db/client";
import { workItems } from "../db/schema";
import { DEFAULT_MAX_ATTEMPTS } from "../work/queue";
import {
  englishName,
  type PersonLanguage,
  type PersonTextKey,
  personLanguageFrom,
  personText,
} from "./person-language";
import { readLanguageChoice } from "./person-language-choice";
import { storedEvents } from "./threads/events";
import { latestRunId, rowsOf, touchThread } from "./threads/runs";

/** Ids of these lines start with this: the run id in a conversation, the message id in a group. */
export const RELAY_LOST_PREFIX = "relay-lost:";

const RUNNER = "relay-lost";

/**
 * The server's own lines into a conversation: the relay that was lost (D453) and the question that was closed
 * (D458). Written only into the person's own conversation, once for an id.
 */
export function createConversationLines(
  database: Database,
  options: {
    /** Tells the roster the conversation has something new. Its failure costs the unread dot, never the line. */
    announce?: (input: {
      actorId: string;
      channelId: string;
      agentId: string;
      text: string;
    }) => Promise<void>;
  } = {},
) {
  // Only reads and `append` are used here, never a new thread.
  const groups = createGroupStore(database, () => {
    throw new Error("a notice starts no thread");
  });

  async function languageOf(owner: string): Promise<PersonLanguage | null> {
    const chosen = await readLanguageChoice(database, owner).catch(() => null);
    if (chosen) return { code: chosen, name: englishName(chosen) };
    try {
      return personLanguageFrom();
    } catch {
      return null;
    }
  }

  /** A member's name on one short line (`plainName`); its id when it has no row or nothing is left of it. */
  async function nameOf(id: string): Promise<string> {
    const [row] = await rowsOf<{ name: string }>(
      database,
      sql`select name from agents where id = ${id}`,
    );
    return plainName(row?.name ?? "") || plainName(id);
  }

  async function write(input: {
    /** `<prefix><key>`: the same id writes the line once. */
    prefix: string;
    key: string;
    actorId: string;
    threadId: string;
    agentId: string;
    text: (inGroup: boolean) => Promise<string>;
  }): Promise<void> {
    const { prefix, key, actorId, threadId } = input;
    const id = `${prefix}${key}`;
    let channelId: string | undefined;
    let text: string;

    const group = await groups.threadRow(threadId);
    if (group) {
      if (group.ownerUserId !== actorId) return;
      const members = await groups.members(group.channelId);
      if (members.some((userId) => userId !== actorId)) return;
      text = await input.text(true);
      const added = await groups.append({
        id: `${prefix}${createHash("sha256").update(key).digest("hex").slice(0, 32)}`,
        ownerUserId: group.ownerUserId,
        channelId: group.channelId,
        agentId: group.agentId,
        threadId,
        text,
        details: {},
      });
      if (!added) return;
      channelId = group.channelId;
    } else {
      const [thread] = await rowsOf<{ thread_id: string }>(
        database,
        sql`select thread_id from freeduet_threads
            where thread_id = ${threadId} and user_id = ${actorId}`,
      );
      if (!thread) return;
      text = await input.text(false);
      const messageId = `${id}:message`;
      const events = storedEvents([
        { type: EventType.RUN_STARTED, threadId, runId: id },
        { type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" },
        { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta: text },
        { type: EventType.TEXT_MESSAGE_END, messageId },
        { type: EventType.RUN_FINISHED, threadId, runId: id },
      ] as BaseEvent[]);
      const parent = await latestRunId(database, threadId);
      const inserted = await rowsOf<{ run_id: string }>(
        database,
        sql`insert into freeduet_thread_runs
              (thread_id, run_id, parent_run_id, agent_id, status, events, runner_id, finished_at)
            values
              (${threadId}, ${id}, ${parent}, null, 'finished',
               ${JSON.stringify(events)}::text::jsonb, ${RUNNER}, now())
            on conflict (run_id) do nothing
            returning run_id`,
      );
      if (inserted.length === 0) return;
      await touchThread(database, threadId);
      const [mapped] = await rowsOf<{ channel_id: string }>(
        database,
        sql`select channel_id from intelligence_channel_mappings
            where thread_id = ${threadId} and user_id = ${actorId} limit 1`,
      );
      channelId = mapped?.channel_id;
    }

    if (channelId)
      await options
        .announce?.({
          actorId,
          channelId,
          agentId: input.agentId,
          text,
        })
        .catch(() => undefined);
  }

  return { languageOf, nameOf, write };
}

export function createRelayLostNotice(
  database: Database,
  options: Parameters<typeof createConversationLines>[1] = {},
) {
  const lines = createConversationLines(database, options);

  async function textFor(
    work: HandoffWork,
    key: string,
    inGroup: boolean,
  ): Promise<string> {
    // A relay runs from the colleague to the member that asked, and so does a notice.
    const values = {
      colleague: await lines.nameOf(work.fromBotId),
      asker: await lines.nameOf(work.toBotId),
    };
    const textKey: PersonTextKey = key.startsWith("notice:")
      ? "relay.noNotice"
      : work.cardOpen
        ? "relay.lostCard"
        : work.wordsShown && !inGroup
          ? "relay.lostShown"
          : "relay.lost";
    const language = await lines.languageOf(work.actorId);
    // The turn that failed had its tools, so it may have acted before it failed: said on every line.
    return `${personText(textKey, language, values)} ${personText("relay.lostMayHaveActed", language, values)}`;
  }

  return async (work: HandoffWork, key: string): Promise<void> => {
    const threadId = work.answerIn;
    if (!threadId) return;
    await lines.write({
      prefix: RELAY_LOST_PREFIX,
      key,
      actorId: work.actorId,
      threadId,
      agentId: work.toBotId,
      text: (inGroup) => textFor(work, key, inGroup),
    });
  };
}

/**
 * D459: a relay or a notice whose process died during its last attempt. Nothing claims it again (the queue
 * stops at the attempt cap), so nobody was told. It gets the line above and is closed. The line is written
 * first and its id comes from the row, so two servers, or a death between the two steps, leave one line.
 */
export async function closeDeadRelays(
  database: Database,
  relayLost: ReturnType<typeof createRelayLostNotice>,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
): Promise<number> {
  const dead = () =>
    and(
      eq(workItems.kind, HANDOFF_KIND),
      sql`${workItems.payload}->>'answerIn' is not null`,
      isNull(workItems.finishedAt),
      gte(workItems.attempts, maxAttempts),
      // A row released after its last attempt has no lease, and the runner wrote its line before releasing it.
      sql`${workItems.leaseUntil} <= now()`,
    );
  const rows = await database
    .select({ key: workItems.key, payload: workItems.payload })
    .from(workItems)
    .where(dead())
    .limit(20);
  let closed = 0;
  for (const row of rows) {
    try {
      await relayLost(row.payload as unknown as HandoffWork, row.key);
      const done = await database
        .update(workItems)
        .set({ finishedAt: sql`now()`, updatedAt: sql`now()` })
        .where(and(dead(), eq(workItems.key, row.key)))
        .returning({ key: workItems.key });
      closed += done.length;
    } catch (error) {
      // Left as it is, so the next pass tries again.
      console.warn("Could not write the line for a relay that died.", error);
    }
  }
  return closed;
}
