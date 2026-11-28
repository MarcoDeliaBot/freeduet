/**
 * D188 (server part): the line the server writes into the conversation that asked, once, when a
 * hand-off shows no sign of life for five minutes. Real PostgreSQL, the real thread tables, two people.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { createActivityStore } from "../src/activity/activity";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { createDatabase } from "../src/db/client";
import { users } from "../src/db/schema/core";
import { workItems } from "../src/db/schema/work";
import {
  createStuckNotices,
  NOTICE_RUN_PREFIX,
} from "../src/freeduet/stuck-notice";
import { applyFreeDuetThreadMigrations } from "../src/freeduet/threads/migrate";
import { createLocalThreadStore } from "../src/freeduet/threads/store";
import {
  createWorkNotes,
  handoffNoteKey,
  STUCK_AFTER_MS,
} from "../src/freeduet/work-status";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const store = createLocalThreadStore(database);
const activity = createActivityStore(database);
const prefix = `sn-${randomUUID()}`;
const alice = `${prefix}-alice`;
const bob = `${prefix}-bob`;
const MIN = 60_000;

let clock = Date.parse("2026-11-28T10:00:00Z");
const notes = createWorkNotes(() => clock);
const notices = createStuckNotices({
  database,
  sources: { hops: activity.workStatusRows, attention: activity.attention },
  notes,
  now: () => clock,
});

type Hop = {
  key: string;
  payload: Record<string, unknown>;
};

async function seed(options: {
  name: string;
  owner: string;
  threadOwner?: string;
  finished?: boolean;
}): Promise<Hop & { thread: string }> {
  const thread = `${prefix}-thread-${options.name}`;
  await database.execute(sql`
    insert into freeduet_threads (thread_id, user_id, agent_id)
    values (${thread}, ${options.threadOwner ?? options.owner}, 'freeduet')`);
  const payload = {
    fromBotId: "freeduet",
    toBotId: "kai",
    toName: "Kai",
    actorId: options.owner,
    threadId: thread,
    runId: `${prefix}-run-${options.name}`,
    task: "Build the page",
  };
  const key = `hop:${prefix}:${options.name}`;
  await database.insert(workItems).values({
    kind: HANDOFF_KIND,
    key,
    claimedBy: "worker-a",
    leaseUntil: new Date(Date.now() + 60 * MIN),
    finishedAt: options.finished ? new Date() : null,
    payload,
  });
  return { key, payload, thread };
}

const noticeRuns = async (thread: string) =>
  [
    ...(await database.execute(sql`
      select run_id, status from freeduet_thread_runs
      where thread_id = ${thread} and run_id like ${`${NOTICE_RUN_PREFIX}%`} order by id`)),
  ] as { run_id: string; status: string }[];

const textsOf = async (thread: string) =>
  (await store.getThreadMessages(thread)).map((message) => ({
    role: message.role,
    content: message.content,
  }));

beforeAll(async () => {
  await applyFreeDuetThreadMigrations(database);
  await database.insert(users).values([
    { id: alice, email: `${alice}@example.test` },
    { id: bob, email: `${bob}@example.test` },
  ]);
});

afterAll(async () => {
  await database.execute(
    sql`delete from freeduet_threads where thread_id like ${`${prefix}%`}`,
  );
  await database.execute(
    sql`delete from work_items where key like ${`hop:${prefix}%`}`,
  );
  await database.execute(sql`delete from users where id like ${`${prefix}%`}`);
});

describe("D188: a notice when a colleague goes quiet", () => {
  test("a hop quiet for five minutes gets exactly one notice in its asking conversation, in English", async () => {
    const hop = await seed({ name: "en", owner: alice });
    notes.event(handoffNoteKey(hop.payload), "TEXT_MESSAGE_CONTENT");
    // 4 minutes: still working, nothing written.
    clock += STUCK_AFTER_MS - MIN;
    expect((await notices.check()).written).toEqual([]);
    expect(await noticeRuns(hop.thread)).toEqual([]);
    // 5 minutes: one notice. Ten passes later: still one.
    clock += MIN;
    expect((await notices.check()).written).toEqual([hop.key]);
    for (let pass = 0; pass < 3; pass += 1) await notices.check();
    const runs = await noticeRuns(hop.thread);
    expect(runs).toHaveLength(1);
    expect(runs[0]?.status).toBe("finished");
    const messages = await textsOf(hop.thread);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.role).toBe("assistant");
    expect(String(messages[0]?.content)).toContain("Kai");
    expect(String(messages[0]?.content)).toContain("5 min");
    expect(String(messages[0]?.content)).toContain("ask Iris to check on Kai");
    expect(String(messages[0]?.content)).toContain("open the mirror");
  });

  test("in Italian when the person chose Italian", async () => {
    await database.execute(
      sql`update users set preferences = coalesce(preferences, '{}'::jsonb) || '{"freeduetLanguage":"it"}'::jsonb where id = ${alice}`,
    );
    const hop = await seed({ name: "it", owner: alice });
    notes.event(handoffNoteKey(hop.payload), "TEXT_MESSAGE_CONTENT");
    clock += 6 * MIN;
    expect((await notices.check()).written).toContain(hop.key);
    const [message] = await textsOf(hop.thread);
    expect(String(message?.content)).toContain("non dà segni di vita da 6 min");
    expect(String(message?.content)).toContain(
      "chiedere a Iris di controllare Kai",
    );
    await database.execute(
      sql`update users set preferences = preferences - 'freeduetLanguage' where id = ${alice}`,
    );
  });

  test("a hop that recovers and goes quiet again gets a second notice, but not before an hour", async () => {
    const hop = await seed({ name: "again", owner: alice });
    const key = handoffNoteKey(hop.payload);
    notes.event(key, "TEXT_MESSAGE_CONTENT");
    clock += 5 * MIN;
    await notices.check();
    expect(await noticeRuns(hop.thread)).toHaveLength(1);
    // It recovers (a sign of life), is fine for a while, then goes quiet again: within the hour, no second line.
    clock += MIN;
    notes.event(key, "TOOL_CALL_START", "write_file");
    clock += 2 * MIN;
    expect((await notices.check()).written).not.toContain(hop.key);
    clock += 4 * MIN;
    expect((await notices.check()).written).not.toContain(hop.key);
    expect(await noticeRuns(hop.thread)).toHaveLength(1);
    // An hour after the first one (its stored time moved back), the same quiet spell now gets its second.
    await database.execute(
      sql`update freeduet_thread_runs set created_at = now() - interval '61 minutes' where thread_id = ${hop.thread}`,
    );
    expect((await notices.check()).written).toContain(hop.key);
    expect(await noticeRuns(hop.thread)).toHaveLength(2);
    await notices.check();
    expect(await noticeRuns(hop.thread)).toHaveLength(2);
  });

  test("no notice for a finished hop", async () => {
    const hop = await seed({ name: "done", owner: alice, finished: true });
    notes.event(handoffNoteKey(hop.payload), "TEXT_MESSAGE_CONTENT");
    clock += 30 * MIN;
    await notices.check();
    expect(await noticeRuns(hop.thread)).toEqual([]);
  });

  test("starts no model run, and no user message reaches the thread", async () => {
    const hop = await seed({ name: "norun", owner: alice });
    notes.event(handoffNoteKey(hop.payload), "TEXT_MESSAGE_CONTENT");
    clock += 10 * MIN;
    await notices.check();
    const runs = [
      ...(await database.execute(sql`
        select run_id, status, agent_id, runner_id from freeduet_thread_runs where thread_id = ${hop.thread}`)),
    ] as {
      run_id: string;
      status: string;
      agent_id: string | null;
      runner_id: string;
    }[];
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({
      status: "finished",
      agent_id: null,
      runner_id: "stuck-notice",
    });
    expect(
      (await textsOf(hop.thread)).every((m) => m.role === "assistant"),
    ).toBe(true);
    // No thread lock was taken, and no new hop or other work was queued.
    const locks = [
      ...(await database.execute(
        sql`select 1 from freeduet_thread_locks where thread_id = ${hop.thread}`,
      )),
    ];
    expect(locks).toHaveLength(0);
    const queued = [
      ...(await database.execute(
        sql`select 1 from work_items where payload->>'threadId' = ${hop.thread} and key <> ${hop.key}`,
      )),
    ];
    expect(queued).toHaveLength(0);
  });

  test("another person's conversation never receives it", async () => {
    // Alice's hop names a thread that is Bob's: nothing is written there.
    const stray = await seed({ name: "stray", owner: alice, threadOwner: bob });
    notes.event(handoffNoteKey(stray.payload), "TEXT_MESSAGE_CONTENT");
    // Bob's own quiet hop gets a line in Bob's thread only.
    const own = await seed({ name: "bobs", owner: bob });
    notes.event(handoffNoteKey(own.payload), "TEXT_MESSAGE_CONTENT");
    clock += 10 * MIN;
    const report = await notices.check();
    expect(await noticeRuns(stray.thread)).toEqual([]);
    expect(report.written).not.toContain(stray.key);
    expect(report.written).toContain(own.key);
    expect(await noticeRuns(own.thread)).toHaveLength(1);
    expect(await noticeRuns(`${prefix}-thread-en`)).toHaveLength(1);
  });

  test("with more people than one pass reads, every one is reached in turn", async () => {
    const limited = createStuckNotices({
      database,
      sources: { hops: activity.workStatusRows, attention: activity.attention },
      notes,
      now: () => clock,
      ownersPerPass: 1,
    });
    const hops = [];
    for (const name of ["rot-a", "rot-b", "rot-c"]) {
      const who = `${prefix}-${name}`;
      await database
        .insert(users)
        .values({ id: who, email: `${who}@example.test` });
      const hop = await seed({ name, owner: who });
      notes.event(handoffNoteKey(hop.payload), "TEXT_MESSAGE_CONTENT");
      hops.push(hop);
    }
    clock += 10 * MIN;
    const seen = new Set<string>();
    for (
      let pass = 0;
      pass < 40 && !hops.every((h) => seen.has(h.key));
      pass += 1
    )
      for (const key of (await limited.check()).written) seen.add(key);
    expect(hops.every((h) => seen.has(h.key))).toBe(true);
  });
});
