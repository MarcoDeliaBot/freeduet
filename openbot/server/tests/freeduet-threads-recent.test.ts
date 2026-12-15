/**
 * D365: a long conversation's newest turns are read without reading the whole chain (against a real Postgres).
 * On 15 December 2026 a thread of 310 turns (about 6 MB of events) took about 15 seconds to read whole, and the
 * app waits 1.5 s and then 6 s, so Chat said it could not load earlier messages.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import {
  applyFreeDuetThreadMigrations,
  createLocalThreadStore,
} from "../src/freeduet/threads";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const store = createLocalThreadStore(database);
const threadId = `fd-recent-${randomUUID()}`;
const TURNS = 40;

beforeAll(async () => {
  await applyFreeDuetThreadMigrations(database);
  await database.execute(
    sql`insert into freeduet_threads (thread_id, user_id, agent_id) values (${threadId}, 'u1', 'bot')`,
  );
  let parent: string | null = null;
  for (let turn = 0; turn < TURNS; turn += 1) {
    const runId = `run-${turn}-${threadId}`;
    const events = [
      {
        type: "RUN_STARTED",
        threadId,
        runId,
        input: {
          messages: [
            { id: `u${turn}`, role: "user", content: `question ${turn}` },
          ],
        },
      },
      { type: "TEXT_MESSAGE_START", messageId: `a${turn}`, role: "assistant" },
      {
        type: "TEXT_MESSAGE_CONTENT",
        messageId: `a${turn}`,
        delta: `answer ${turn}`,
      },
      { type: "TEXT_MESSAGE_END", messageId: `a${turn}` },
      { type: "RUN_FINISHED", threadId, runId },
    ];
    await database.execute(sql`
      insert into freeduet_thread_runs
        (thread_id, run_id, parent_run_id, agent_id, status, events, input, runner_id, finished_at)
      values (${threadId}, ${runId}, ${parent}, 'bot', 'finished',
              ${JSON.stringify(events)}::text::jsonb, '{}'::text::jsonb, 'r', now())
    `);
    parent = runId;
  }
});

afterAll(async () => {
  await database.execute(
    sql`delete from freeduet_threads where thread_id = ${threadId}`,
  );
  await database.$client.close();
});

describe("the newest turns of a long conversation", () => {
  test("only the newest n turns are read, in order, and the rest is said to exist", async () => {
    const recent = await store.getRecentThreadMessages(threadId, 3);
    expect(recent.more).toBe(true);
    expect(recent.messages.map((message) => message.id)).toEqual([
      `u${TURNS - 3}`,
      `a${TURNS - 3}`,
      `u${TURNS - 2}`,
      `a${TURNS - 2}`,
      `u${TURNS - 1}`,
      `a${TURNS - 1}`,
    ]);
  });

  test("asking for more turns than exist gives all of them and no 'more'", async () => {
    const all = await store.getRecentThreadMessages(threadId, 500);
    expect(all.more).toBe(false);
    expect(all.messages).toHaveLength(TURNS * 2);
    expect(all.messages).toEqual(await store.getThreadMessages(threadId));
  });

  test("exactly as many turns as asked is not 'more'", async () => {
    const exact = await store.getRecentThreadMessages(threadId, TURNS);
    expect(exact.more).toBe(false);
    expect(exact.messages).toHaveLength(TURNS * 2);
  });
});
