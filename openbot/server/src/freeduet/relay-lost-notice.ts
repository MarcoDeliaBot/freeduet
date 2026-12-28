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
import { sql } from "drizzle-orm";
import type { HandoffWork } from "../agents/handoff-runner";
import { plainName } from "../approvals/questions";
import { createGroupStore } from "../channels/group";
import type { Database } from "../db/client";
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

export function createRelayLostNotice(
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

  async function textFor(
    work: HandoffWork,
    key: string,
    inGroup: boolean,
  ): Promise<string> {
    // A relay runs from the colleague to the member that asked, and so does a notice.
    const values = {
      colleague: await nameOf(work.fromBotId),
      asker: await nameOf(work.toBotId),
    };
    const textKey: PersonTextKey = key.startsWith("notice:")
      ? "relay.noNotice"
      : work.cardOpen
        ? "relay.lostCard"
        : work.wordsShown && !inGroup
          ? "relay.lostShown"
          : "relay.lost";
    const language = await languageOf(work.actorId);
    // The turn that failed had its tools, so it may have acted before it failed: said on every line.
    return `${personText(textKey, language, values)} ${personText("relay.lostMayHaveActed", language, values)}`;
  }

  return async (work: HandoffWork, key: string): Promise<void> => {
    const threadId = work.answerIn;
    if (!threadId) return;
    const id = `${RELAY_LOST_PREFIX}${key}`;
    let channelId: string | undefined;
    let text: string;

    const group = await groups.threadRow(threadId);
    if (group) {
      if (group.ownerUserId !== work.actorId) return;
      const members = await groups.members(group.channelId);
      if (members.some((userId) => userId !== work.actorId)) return;
      text = await textFor(work, key, true);
      const added = await groups.append({
        id: `${RELAY_LOST_PREFIX}${createHash("sha256").update(key).digest("hex").slice(0, 32)}`,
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
            where thread_id = ${threadId} and user_id = ${work.actorId}`,
      );
      if (!thread) return;
      text = await textFor(work, key, false);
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
            where thread_id = ${threadId} and user_id = ${work.actorId} limit 1`,
      );
      channelId = mapped?.channel_id;
    }

    if (channelId)
      await options
        .announce?.({
          actorId: work.actorId,
          channelId,
          agentId: work.toBotId,
          text,
        })
        .catch(() => undefined);
  };
}
