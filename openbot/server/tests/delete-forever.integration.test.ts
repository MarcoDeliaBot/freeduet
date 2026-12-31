import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import {
  AbstractAgent,
  type BaseEvent,
  EventType,
  type RunAgentInput,
} from "@ag-ui/client";
import { createIntelligenceThreadLock } from "@openbot/toolkit/copilotkit/thread-lock";
import { sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { lastValueFrom, type Observable, of, toArray } from "rxjs";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { type AuditTapEvent, addAuditTap } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { remoteMayReach } from "../src/auth/remote-limits";
import { createDeleteForever } from "../src/channels/delete-forever";
import { createDeleteForeverRoutes } from "../src/channels/delete-forever-routes";
import { createChannelStore } from "../src/channels/routes";
import { createThreadIdentity } from "../src/channels/thread-identity";
import { createDatabase } from "../src/db/client";
import { LOCAL_ENTITLEMENTS } from "../src/freeduet/backend";
import { createForgetFiles } from "../src/freeduet/forget-files";
import { createHopThreadLink } from "../src/freeduet/hop-threads";
import { LocalIntelligence } from "../src/freeduet/local-intelligence";
import {
  createThreadGuard,
  runnerForRuntime,
} from "../src/freeduet/thread-routes";
import { createPgAgentRunner } from "../src/freeduet/threads/pg-runner";
import { createLocalThreadStore } from "../src/freeduet/threads/store";
import { createWorkQueue } from "../src/work/queue";
import {
  createScratchDatabase,
  type ScratchDatabase,
} from "./support/scratch-database";

/**
 * D479: delete a conversation for good, against PostgreSQL, on a database of this file's own.
 *
 * The sweep: one marker string is put everywhere a conversation's words are kept, then every text and JSON
 * column of every table is read. The marker may stay only where docs/M1_PLAN.md section 410 says it stays,
 * and each such place is named here.
 */
let scratch: ScratchDatabase;
let database: ScratchDatabase["database"];
let channelStore: ReturnType<typeof createChannelStore>;
let member = "";
let other = "";
const owner: AgentActor = { id: "forever-owner", role: "user" };
const guest: AgentActor = { id: "forever-guest", role: "user" };
/** The thread lists the server asked agent-freeduet to forget, and whether it says it did. */
const agentFiles = { asked: [] as string[][], work: true };

beforeAll(async () => {
  // D491: several writers wait on a deletion at once, each on a connection of its own.
  scratch = await createScratchDatabase({ max: 12 });
  database = scratch.database;
  await database.execute(sql`
    insert into users (id, email) values
      (${owner.id}, 'owner@example.test'), (${guest.id}, 'guest@example.test')
  `);
  const profiles = createAgentProfileStore(
    database,
    new URL("https://managed.example.test/ag-ui"),
  );
  const make = async (name: string) =>
    (
      await profiles.create(owner, {
        name,
        title: "Member",
        roleDescription: "Works for one person.",
        visibility: "public",
      })
    ).id;
  member = await make("Jules");
  other = await make("Leo");
  channelStore = createChannelStore(
    database,
    profiles,
    createThreadIdentity("test-deployment"),
  );
});

afterAll(async () => {
  await scratch?.drop();
});

const service = (on = database) =>
  createDeleteForever(on, async (threads) => {
    agentFiles.asked.push(threads);
    return agentFiles.work;
  });

function appFor(who: AgentActor, options = {}) {
  const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", who as AppVariables["actor"]);
    await next();
  };
  const app = new Hono();
  app.route(
    "/forever",
    createDeleteForeverRoutes(requireUser, service(), options),
  );
  return app;
}
const post = (
  who: AgentActor,
  path: string,
  body: unknown = { confirm: true },
) =>
  appFor(who).request(`/forever${path}`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });

const json = (value: unknown) => sql`${JSON.stringify(value)}::text::jsonb`;

async function thread(threadId: string, agentId: string, text: string) {
  await database.execute(sql`
    insert into freeduet_threads (thread_id, user_id, agent_id, name)
    values (${threadId}, ${owner.id}, ${agentId}, ${text})
    on conflict (thread_id) do nothing
  `);
}
async function run(
  threadId: string,
  runId: string,
  text: string,
  events: unknown[] = [],
) {
  await database.execute(sql`
    insert into freeduet_thread_runs (thread_id, run_id, status, events, input)
    values (${threadId}, ${runId}, 'finished',
      ${json([{ type: "TEXT_MESSAGE_CONTENT", delta: text }, ...events])},
      ${json({ messages: [{ id: "handoff-x", role: "user", content: text }] })})
  `);
}

type Seeded = {
  channelId: string;
  threadId: string;
  /** Every thread that must be gone: the chat's and the members' scratch threads. */
  threads: string[];
};

/** One conversation with the marker in every place its words are kept. */
async function seed(marker: string): Promise<Seeded> {
  const channel = await channelStore.create(owner, [member]);
  const threadId = channel.threadId;
  const id = () => randomUUID();
  const linked = id();
  const carded = id();
  const legacy = id();
  const nested = id();
  const runId = id();
  const text = `say ${marker}`;

  await database.execute(sql`
    update channels set name = ${text}, summary = ${text}, last_message = ${text} where id = ${channel.id}
  `);
  await thread(threadId, member, text);
  const toolCallId = `toolu_${id()}`;
  await run(threadId, runId, text, [
    { type: "TOOL_CALL_START", toolCallId, toolCallName: "write_whiteboard" },
    { type: "TOOL_CALL_ARGS", toolCallId, delta: `{"plan":"${marker}"}` },
  ]);
  await database.execute(sql`
    insert into computer_page_frame (computer_id, tool_call_id, url, title, frame)
    values (${member}, ${toolCallId}, ${`https://example.test/${marker}`}, ${text}, 'AAAA')
  `);
  await database.execute(sql`
    insert into attachments (channel_id, uploaded_by, name, mime_type, size_bytes, bytes, attached_at)
    values (${channel.id}, ${owner.id}, ${`${marker}.txt`}, 'text/plain', 1, ''::bytea, now())
  `);
  await database.execute(sql`
    insert into saved_messages (id, owner_user_id, channel_id, member_id, message_id, role, text)
    values (${id()}, ${owner.id}, ${channel.id}, ${member}, 'm1', 'user', ${text})
  `);
  await database.execute(sql`
    insert into voice_sessions (id, channel_id, user_id, started_at, ended_at, duration_seconds, transcript, summary, summary_status)
    values (${id()}, ${channel.id}, ${owner.id}, now(), now(), 1, ${json([{ text }])}, ${text}, 'ready')
  `);

  const approval = async (where: string, askedIn: string | null) => {
    await database.execute(sql`
      insert into approval_requests
        (id, owner_user_id, run_id, tool_call_id, action_digest, action, status, decision, result, decided_at)
      values (${id()}, ${owner.id}, ${id()}, ${id()}, 'd',
        ${json({ threadId: where, askedIn, botId: member, args: { body: marker } })},
        'completed', 'allow_once', ${json({ content: text })}, now() - interval '2 days')
    `);
  };
  await approval(threadId, null);

  // A hop linked since D479, one known only by its card, one below the linked one, and one from before.
  await createHopThreadLink(database)({
    threadId: linked,
    askedThreadId: threadId,
  });
  await thread(linked, other, text);
  await run(linked, id(), text);
  await createHopThreadLink(database)({
    threadId: nested,
    askedThreadId: linked,
  });
  await thread(nested, member, text);
  await run(nested, id(), text);
  await thread(carded, other, text);
  await run(carded, id(), text);
  await approval(carded, threadId);
  const task = `find ${marker}`;
  await thread(legacy, other, text);
  await run(legacy, id(), `Jules asked Leo for this on your behalf: ${task}`);
  await database.execute(sql`
    insert into audit_events (actor_user_id, event_type, target_type, target_id, payload)
    values (${owner.id}, 'agent.handoff_offered', 'agent', ${other},
      ${json({ from: member, to: other, run: runId, task })})
  `);

  await database.execute(sql`
    insert into handoff_answers (id, owner_user_id, thread_id, hop_key, asker_bot_id, member_bot_id, answer)
    values (${id()}, ${owner.id}, ${threadId}, 'h', ${member}, ${other}, ${text})
  `);
  await database.execute(sql`
    insert into handoff_file_offers
      (id, owner_user_id, thread_id, hop_run_id, asker_bot_id, member_bot_id, path, name, bytes)
    values (${id()}, ${owner.id}, ${threadId}, 'r', ${member}, ${other}, ${marker}, ${marker}, 1)
  `);
  await database.execute(sql`
    insert into sign_in_requests (id, owner_user_id, bot_id, origin, reason, status, expires_at, thread_id, continuation)
    values (${id()}, ${owner.id}, ${member}, 'https://example.test', ${text}, 'cancelled', now(), ${threadId},
      ${json({ text })})
  `);
  await database.execute(sql`
    insert into work_items (kind, key, payload, finished_at) values
      ('bot.message', ${`hop:${id()}`}, ${json({ threadId, actorId: owner.id, toBotId: other, task })}, now()),
      ('person.question', ${`passed:${id()}`}, ${json({ threadId, actorId: owner.id, question: text })}, null),
      ('openduet.first-day', ${channel.id}, ${json({ channelId: channel.id, text })}, now())
  `);
  // A group's transcript, the phone queues, a finished standing job, a switched-off check-in and its
  // suggestion, and a routine since moved elsewhere.
  await database.execute(sql`
    insert into group_messages (id, channel_id, owner_user_id, agent_id, thread_id, text, details)
    values (${id()}, ${channel.id}, ${owner.id}, ${member}, ${threadId}, ${text}, ${json({ text })})
  `);
  await database.execute(sql`
    insert into delivery_bindings
      (id, owner_user_id, channel_id, agent_id, thread_id, transport, identity, realm, address, enabled)
    values (${id()}, ${owner.id}, ${channel.id}, ${member}, ${threadId}, 'sms', ${id()}, 'r', ${marker}, false)
  `);
  await database.execute(sql`
    insert into delivery_inbox (id, owner_user_id, channel_id, agent_id, thread_id, source, realm, external_id, text)
    values (${id()}, ${owner.id}, ${channel.id}, ${member}, ${threadId}, 'sms', 'r', ${id()}, ${text})
  `);
  await database.execute(sql`
    insert into delivery_outbox
      (id, owner_user_id, channel_id, agent_id, thread_id, dedupe_key, transport, text, kind)
    values (${id()}, ${owner.id}, ${channel.id}, ${member}, ${threadId}, ${id()}, 'sms', ${text}, 'reply')
  `);
  const job = id();
  const event = id();
  await database.execute(sql`
    insert into responsibilities
      (id, owner_user_id, agent_id, channel_id, thread_id, title, instruction, success_criteria, status, progress, last_result)
    values (${job}, ${owner.id}, ${member}, ${channel.id}, ${threadId}, ${text}, ${text}, ${text}, 'completed', ${text}, ${text})
  `);
  await database.execute(sql`
    insert into responsibility_events (id, owner_user_id, source, external_id, type, payload)
    values (${event}, ${owner.id}, 'manual', ${id()}, 'run', ${json({ text })})
  `);
  await database.execute(sql`
    insert into responsibility_runs (id, responsibility_id, event_id, status, reply_text)
    values (${id()}, ${job}, ${event}, 'succeeded', ${text})
  `);
  const setting = id();
  const suggestion = id();
  await database.execute(
    sql`delete from proactive_settings where owner_user_id = ${owner.id}`,
  );
  await database.execute(sql`
    insert into proactive_settings (id, owner_user_id, agent_id, channel_id, thread_id, focus, enabled)
    values (${setting}, ${owner.id}, ${member}, ${channel.id}, ${threadId}, ${text}, false)
  `);
  await database.execute(sql`
    insert into proactive_suggestions (id, owner_user_id, agent_id, setting_id, run_id, title, detail, from_channel_id)
    values (${suggestion}, ${owner.id}, ${member}, ${setting}, 'r', ${text}, ${text}, ${channel.id})
  `);
  await database.execute(sql`
    insert into work_items (kind, key, payload, finished_at)
    values ('proactive.task', ${suggestion}, ${json({ title: text })}, now())
  `);
  const elsewhere = await channelStore.create(owner, [other]);
  const routine = id();
  await database.execute(sql`
    insert into routines (id, owner_user_id, agent_id, channel_id, instruction, cron, next_run_at)
    values (${routine}, ${owner.id}, ${member}, ${elsewhere.id}, 'post', '0 9 * * *', now())
  `);
  await database.execute(sql`
    insert into routine_runs (id, routine_id, status, channel_id, error, waiting, finished_at)
    values (${id()}, ${routine}, 'failed', ${channel.id}, ${text}, ${json({ text })}, now())
  `);
  await database.execute(sql`
    insert into model_usage (agent_id, thread_id, model, source, allowed)
    values (${member}, ${threadId}, 'm', 'observed', true)
  `);
  return {
    channelId: channel.id,
    threadId,
    threads: [threadId, linked, nested, carded, legacy],
  };
}

/** `table.column` of every place the marker is in the database. */
async function whereIs(marker: string): Promise<string[]> {
  const columns = [
    ...(await database.execute(sql`
      select table_name, column_name from information_schema.columns
      where table_schema = 'public'
        and data_type in ('text', 'jsonb', 'json', 'ARRAY', 'USER-DEFINED', 'character varying')
    `)),
  ] as { table_name: string; column_name: string }[];
  expect(columns.length).toBeGreaterThan(300);
  const found: string[] = [];
  for (const { table_name, column_name } of columns) {
    const [hit] = [
      ...(await database.execute(sql`
        select 1 from ${sql.identifier(table_name)}
        where position(${marker}::text in ${sql.identifier(column_name)}::text) > 0 limit 1
      `)),
    ];
    if (hit) found.push(`${table_name}.${column_name}`);
  }
  return found.sort();
}

/** What stays by design, put in beside the conversation and asserted by name. */
async function seedKept(marker: string, channelId: string) {
  await database.execute(sql`
    insert into note_index (owner_user_id, member_bot_id, note_id, asked, worked, corrected, noted_at)
    values (${owner.id}, ${member}, ${randomUUID()}, ${marker}, '', '', now())
  `);
  await database.execute(sql`
    insert into personal_memories (id, owner_user_id, content, provenance)
    values (${randomUUID()}, ${owner.id}, ${marker}, 'you')
  `);
  await database.execute(sql`
    insert into openduet_pages (id, owner_user_id, bot_id, channel_id, kind, title, content)
    values (${randomUUID()}, ${owner.id}, ${member}, ${channelId}, 'doc', 'A page', ${json({ body: marker })})
  `);
}
const KEPT = [
  // The activity log is append-only: it quotes the task one member gave another.
  "audit_events.payload",
  // What a member's notes already hold.
  "note_index.asked",
  // Pages, documents and slides in the person's library.
  "openduet_pages.content",
  // What memory already holds.
  "personal_memories.content",
];

async function threadsLeft(threads: string[]) {
  const [row] = [
    ...(await database.execute(sql`
      select count(*)::int as n from freeduet_threads
      where thread_id in (select jsonb_array_elements_text(${json(threads)}))
    `)),
  ] as { n: number }[];
  return row?.n;
}

async function sweep(marker: string, seeded: Seeded) {
  expect(await whereIs(marker)).toEqual(KEPT);
  expect(await threadsLeft(seeded.threads)).toBe(0);
  expect(agentFiles.asked.flat().sort()).toEqual(
    expect.arrayContaining([...seeded.threads].sort()),
  );
  const [line] = [
    ...(await database.execute(sql`
      select payload::text as payload from audit_events
      where event_type = 'channel.deleted_forever'
        and position(${seeded.channelId}::text in payload::text) > 0
    `)),
  ] as { payload: string }[];
  expect(line?.payload).toBeDefined();
  expect(line?.payload).not.toContain(marker);
  // A tab left open cannot write it back.
  const store = createLocalThreadStore(database);
  await expect(
    store.getOrCreateThread({
      threadId: seeded.threadId,
      userId: owner.id,
      agentId: member,
    }),
  ).rejects.toThrow("Thread not found");
}

async function clearKept() {
  await database.execute(sql`delete from note_index`);
  await database.execute(sql`delete from personal_memories`);
  await database.execute(sql`delete from openduet_pages`);
  // The trail is append-only; its rows carry their own marker, so later sweeps do not meet them.
}

describe("delete for good leaves the words nowhere but where section 410 says", () => {
  test("a conversation on the list", async () => {
    const marker = `zq${randomUUID().replaceAll("-", "")}`;
    const seeded = await seed(marker);
    await seedKept(marker, seeded.channelId);
    expect((await whereIs(marker)).length).toBeGreaterThan(20);

    const response = await post(owner, `/${seeded.channelId}`);
    expect(await response.json()).toEqual({
      deleted: [seeded.channelId],
      refused: [],
      filesRemoved: true,
      filesRemovable: true,
      unclear: 0,
    });
    expect(response.status).toBe(200);
    await sweep(marker, seeded);
    await clearKept();
  });

  test("conversations hidden before, all at once, with their count; hiding alone kept every word", async () => {
    const marker = `zq${randomUUID().replaceAll("-", "")}`;
    const seeded = await seed(marker);
    await seedKept(marker, seeded.channelId);
    await channelStore.softDelete(owner, seeded.channelId);
    expect((await whereIs(marker)).length).toBeGreaterThan(20);
    expect(await service().status(owner.id)).toEqual({
      hidden: 1,
      filesPending: 0,
      filesRemovable: true,
    });

    const response = await post(owner, "/hidden");
    expect((await response.json()).deleted).toEqual([seeded.channelId]);
    await sweep(marker, seeded);
    expect((await service().status(owner.id)).hidden).toBe(0);
    await clearKept();
  });

  test("files that could not be removed are said, kept on record and tried again", async () => {
    const channel = await channelStore.create(owner, [member]);
    await thread(channel.threadId, member, "x");
    agentFiles.work = false;
    const response = await post(owner, `/${channel.id}`);
    expect((await response.json()).filesRemoved).toBe(false);
    expect((await service().status(owner.id)).filesPending).toBe(1);
    agentFiles.work = true;
    agentFiles.asked.length = 0;
    expect((await service().status(owner.id)).filesPending).toBe(0);
    expect(agentFiles.asked.flat()).toEqual([channel.threadId]);
  });

  test("a thread whose files stay does not hold back the batches after it", async () => {
    const stuck = `stuck-${randomUUID()}`;
    await database.execute(sql`
      insert into freeduet_forgotten_threads (thread_id, forgotten_at)
      select ${stuck}, now() - interval '2 hours'
      union all select gen_random_uuid()::text, now() - interval '1 hour' from generate_series(1, 600)
    `);
    const forget = createDeleteForever(database, async (threads) =>
      threads.includes(stuck) ? { left: [stuck] } : true,
    );
    expect(await forget.retryFiles()).toBe(false);
    expect((await forget.status(owner.id)).filesPending).toBe(1);

    // Another conversation's answer is about its own files.
    const channel = await channelStore.create(owner, [member]);
    await thread(channel.threadId, member, "x");
    expect((await forget.one(owner.id, channel.id)).filesRemoved).toBe(true);
    await database.execute(sql`delete from freeduet_forgotten_threads`);
  });

  test("with no service to remove files, the status says so", async () => {
    const channel = await channelStore.create(owner, [member]);
    await thread(channel.threadId, member, "x");
    const none = createDeleteForever(database, createForgetFiles(undefined));
    expect(await none.one(owner.id, channel.id)).toMatchObject({
      filesRemoved: false,
      filesRemovable: false,
    });
    expect(await none.status(owner.id)).toMatchObject({
      filesPending: 1,
      filesRemovable: false,
    });
    await database.execute(sql`delete from freeduet_forgotten_threads`);
  });

  test("a database failure after the delete is not answered as a failed delete", async () => {
    const channel = await channelStore.create(owner, [member]);
    await thread(channel.threadId, member, "x");
    // Every statement outside the transaction fails: the files' bookkeeping.
    const broken = {
      transaction: database.transaction.bind(database),
      execute: () => Promise.reject(new Error("down")),
    } as unknown as typeof database;
    const answer = await createDeleteForever(broken, async () => true).one(
      owner.id,
      channel.id,
    );
    expect(answer).toMatchObject({
      deleted: [channel.id],
      filesRemoved: false,
    });
    expect(await threadsLeft([channel.threadId])).toBe(0);
    await database.execute(sql`delete from freeduet_forgotten_threads`);
  });

  test("what agent-freeduet answers is taken only as far as it says", async () => {
    const managed = {
      endpoint: "https://managed.example.test/ag-ui",
      token: "t",
      serverKey: "k",
    } as unknown as Parameters<typeof createForgetFiles>[0];
    const answering = (body: unknown) =>
      createForgetFiles(managed, (async () =>
        Response.json(body)) as unknown as typeof fetch)?.(["a", "b"]);
    expect(await answering({ removed: true })).toBe(true);
    expect(await answering({ removed: false })).toBe(false);
    expect(await answering({ removed: false, left: ["b"] })).toEqual({
      left: ["b"],
    });
    for (const left of [[], ["z"], "b", [1]])
      expect(await answering({ removed: false, left })).toBe(false);
  });

  test("a side thread from before D479, as the real runner stored it, is found by its first line", async () => {
    const marker = `zq${randomUUID().replaceAll("-", "")}`;
    const channel = await channelStore.create(owner, [member]);
    const runId = randomUUID();
    await thread(channel.threadId, member, "x");
    await run(channel.threadId, runId, "x");
    const task = `look up ${marker}`;
    await database.execute(sql`
      insert into audit_events (actor_user_id, event_type, target_type, payload)
      values (${owner.id}, 'agent.handoff_offered', 'agent', ${json({ to: other, run: runId, task })})
    `);
    const side = randomUUID();
    const shown = `Jules asked Leo for this on your behalf: ${task}`;
    const store = createLocalThreadStore(database);
    const runner = createPgAgentRunner({ database, store });
    await store.getOrCreateThread({
      threadId: side,
      userId: owner.id,
      agentId: other,
    });
    class Answers extends AbstractAgent {
      run(input: RunAgentInput): Observable<BaseEvent> {
        const about = { threadId: input.threadId, runId: input.runId };
        return of(
          { type: EventType.RUN_STARTED, ...about } as BaseEvent,
          { type: EventType.RUN_FINISHED, ...about } as BaseEvent,
        );
      }
    }
    const agent = new Answers({ agentId: other });
    agent.threadId = side;
    await lastValueFrom(
      runner.run({
        threadId: side,
        agent,
        persistedInputMessages: [
          { id: "handoff-r", role: "user", content: shown },
        ],
        input: {
          threadId: side,
          runId: randomUUID(),
          messages: [{ id: "handoff-r", role: "user", content: "the brief" }],
          tools: [],
          context: [],
          state: {},
          forwardedProps: {},
        },
      }),
    );
    expect(await threadsLeft([side])).toBe(1);
    await post(owner, `/${channel.id}`);
    expect(await threadsLeft([side])).toBe(0);
  });

  test("a side thread that matches a task of two conversations is kept and counted", async () => {
    const [one, two] = [
      await channelStore.create(owner, [member]),
      await channelStore.create(owner, [member]),
    ];
    const task = `the same job ${randomUUID()}`;
    const side = randomUUID();
    for (const channel of [one, two]) {
      const runId = randomUUID();
      await thread(channel.threadId, member, "x");
      await run(channel.threadId, runId, "x");
      await database.execute(sql`
        insert into audit_events (actor_user_id, event_type, target_type, payload)
        values (${owner.id}, 'agent.handoff_offered', 'agent', ${json({ to: other, run: runId, task })})
      `);
    }
    await thread(side, other, "x");
    await run(
      side,
      randomUUID(),
      `Jules asked Leo for this on your behalf: ${task}`,
    );
    const response = await post(owner, `/${one.id}`);
    expect(await response.json()).toMatchObject({
      deleted: [one.id],
      unclear: 1,
    });
    expect(await threadsLeft([side])).toBe(1);
  });
});

describe("what refuses", () => {
  async function fresh() {
    const channel = await channelStore.create(owner, [member]);
    await thread(channel.threadId, member, "kept");
    return channel;
  }
  async function refusedFor(
    channel: { id: string; threadId: string },
    reason: string,
  ) {
    const response = await post(owner, `/${channel.id}`);
    expect((await response.json()).refused).toEqual([
      { channelId: channel.id, reason },
    ]);
    expect(response.status).toBe(409);
    expect(await threadsLeft([channel.threadId])).toBe(1);
  }

  test("without confirm: true, nothing", async () => {
    const channel = await fresh();
    for (const body of [{}, { confirm: "yes" }, null]) {
      expect((await post(owner, `/${channel.id}`, body)).status).toBe(400);
      expect((await post(owner, "/hidden", body)).status).toBe(400);
    }
    expect(await threadsLeft([channel.threadId])).toBe(1);
  });

  test("somebody who is not in it is told there is no such conversation", async () => {
    const channel = await fresh();
    expect((await post(guest, `/${channel.id}`)).status).toBe(404);
    expect(await threadsLeft([channel.threadId])).toBe(1);
  });

  test("a conversation another person is in, or has words in", async () => {
    const together = await fresh();
    await database.execute(sql`
      insert into channel_memberships (channel_id, user_id) values (${together.id}, ${guest.id})
    `);
    await refusedFor(together, "shared");
    // Removed from the group since, but what they said is still stored.
    await database.execute(sql`
      delete from channel_memberships where channel_id = ${together.id} and user_id = ${guest.id}
    `);
    await database.execute(sql`
      insert into group_messages (id, channel_id, owner_user_id, text)
      values (${randomUUID()}, ${together.id}, ${guest.id}, 'theirs')
    `);
    await refusedFor(together, "shared");
  });

  test("a running turn, in the chat or in a member's side thread", async () => {
    const lock = async (threadId: string) =>
      database.execute(sql`
        insert into freeduet_thread_locks (thread_id, run_id, user_id, agent_id, expires_at)
        values (${threadId}, ${randomUUID()}, ${owner.id}, ${member}, now() + interval '1 minute')
      `);
    const chat = await fresh();
    await lock(chat.threadId);
    await refusedFor(chat, "running");

    const asked = await fresh();
    const side = randomUUID();
    await createHopThreadLink(database)({
      threadId: side,
      askedThreadId: asked.threadId,
    });
    await lock(side);
    await refusedFor(asked, "running");
    // The refusal holds no lock behind it.
    const [held] = [
      ...(await database.execute(
        sql`select count(*)::int as n from freeduet_thread_locks where thread_id = ${asked.threadId}`,
      )),
    ] as { n: number }[];
    expect(held?.n).toBe(0);

    const claimed = await fresh();
    await database.execute(sql`
      insert into work_items (kind, key, payload, claimed_by, lease_until)
      values ('bot.message', ${randomUUID()}, ${json({ threadId: claimed.threadId })}, 'w', now() + interval '1 minute')
    `);
    await refusedFor(claimed, "running");
  });

  test("an open approval card, also one raised in a member's side thread", async () => {
    for (const hop of [false, true]) {
      const channel = await fresh();
      await database.execute(sql`
        insert into approval_requests (id, owner_user_id, run_id, tool_call_id, action_digest, action)
        values (${randomUUID()}, ${owner.id}, ${randomUUID()}, 't', 'd', ${json(
          hop
            ? { threadId: randomUUID(), askedIn: channel.threadId }
            : { threadId: channel.threadId },
        )})
      `);
      await refusedFor(channel, "approval");
    }
  });

  test("a routine, a standing job, a check-in the person switched on, a phone link", async () => {
    const routine = await fresh();
    await database.execute(sql`
      insert into routines (id, owner_user_id, agent_id, channel_id, instruction, cron, next_run_at, enabled)
      values (${randomUUID()}, ${owner.id}, ${member}, ${routine.id}, 'post', '0 9 * * *', now(), false)
    `);
    await refusedFor(routine, "routine");

    const job = await fresh();
    await database.execute(sql`
      insert into responsibilities (id, owner_user_id, agent_id, channel_id, thread_id, title, instruction, success_criteria, status)
      values (${randomUUID()}, ${owner.id}, ${member}, ${job.id}, ${job.threadId}, 't', 'i', 's', 'paused')
    `);
    await refusedFor(job, "standing_job");

    const checked = await fresh();
    await database.execute(sql`
      insert into proactive_settings (id, owner_user_id, agent_id, channel_id, thread_id, enabled, enabled_by_person)
      values (${randomUUID()}, ${owner.id}, ${member}, ${checked.id}, ${checked.threadId}, true, true)
    `);
    await refusedFor(checked, "check_in");

    const phone = await fresh();
    await database.execute(sql`
      insert into delivery_bindings (id, owner_user_id, channel_id, agent_id, thread_id, transport, identity, realm, address)
      values (${randomUUID()}, ${owner.id}, ${phone.id}, ${member}, ${phone.threadId}, 'sms', ${randomUUID()}, 'r', 'a')
    `);
    await refusedFor(phone, "connection");
  });

  test("one that cannot go does not stop the others among the hidden", async () => {
    const [busy, free] = [await fresh(), await fresh()];
    await database.execute(sql`
      insert into channel_memberships (channel_id, user_id) values (${busy.id}, ${guest.id})
    `);
    await channelStore.softDelete(owner, busy.id);
    await channelStore.softDelete(owner, free.id);
    const body = await (await post(owner, "/hidden")).json();
    expect(body.deleted).toContain(free.id);
    expect(body.refused).toContainEqual({
      channelId: busy.id,
      reason: "shared",
    });
    expect(await threadsLeft([busy.threadId])).toBe(1);
  });

  test("a remote session, and an installation that cannot tell the person from a member", async () => {
    for (const path of ["", "/hidden", "/some-channel"])
      for (const method of ["GET", "POST"])
        expect(
          remoteMayReach(method, `/api/freeduet/delete-forever${path}`),
        ).toBe(false);
    const channel = await fresh();
    const response = await appFor(owner, {
      singleUserWithoutSecret: true,
    }).request(`/forever/${channel.id}`, {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    });
    expect(response.status).toBe(403);
    expect(await threadsLeft([channel.threadId])).toBe(1);
  });
});

describe("queued work is held still while its conversation is deleted", () => {
  async function fresh() {
    const channel = await channelStore.create(owner, [member]);
    await thread(channel.threadId, member, "kept");
    return channel;
  }
  const offer = (key: string, threadId: string, kind = "bot.message") =>
    database.execute(sql`
      insert into work_items (kind, key, payload)
      values (${kind}, ${key}, ${json({ threadId, actorId: owner.id })})
    `);
  const itemsLeft = async (key: string) =>
    [
      ...(await database.execute(
        sql`select 1 from work_items where key = ${key}`,
      )),
    ].length;

  /** Waits until a statement like this one is waiting for a lock. */
  async function waiting(statement: string) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const [row] = [
        ...(await database.execute(sql`
          select 1 from pg_stat_activity
          where datname = current_database() and wait_event_type = 'Lock'
            and query ilike ${`%${statement}%`}
        `)),
      ];
      if (row) return;
      await Bun.sleep(10);
    }
    throw new Error(`nothing waits on ${statement}`);
  }

  /** A second connection holds `first` in an open transaction while `meanwhile` runs, then commits. */
  async function holding<T>(
    first: ReturnType<typeof sql>,
    meanwhile: () => Promise<T>,
  ): Promise<T> {
    const second = createDatabase(scratch.url, { max: 1 });
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    let taken = () => {};
    const held = new Promise<void>((resolve) => {
      taken = resolve;
    });
    const open = second.transaction(async (tx) => {
      await tx.execute(first);
      taken();
      await released;
    });
    await held;
    try {
      return await meanwhile();
    } finally {
      release();
      await open;
      await second.$client.end();
    }
  }
  /** Stops the delete half-way: its first write to `model_usage` waits for this lock. */
  const pause = sql`lock table model_usage in share row exclusive mode`;

  test("a queued hand-off cannot be claimed once the delete has checked", async () => {
    const channel = await fresh();
    const key = randomUUID();
    await offer(key, channel.threadId);
    const queue = createWorkQueue(database);
    const { answer, claimed } = await holding(pause, async () => {
      const answer = service().one(owner.id, channel.id);
      await waiting("model_usage");
      const claimed = await queue.claim({
        kind: "bot.message",
        owner: "late",
        leaseMs: 60_000,
        limit: 50,
      });
      return { answer, claimed };
    });
    expect(claimed.map((item) => item.key)).not.toContain(key);
    expect((await answer).deleted).toEqual([channel.id]);
    expect(await itemsLeft(key)).toBe(0);
  });

  test("work that arrives and is taken during the delete stops it, and nothing is removed", async () => {
    const channel = await fresh();
    const key = randomUUID();
    const queue = createWorkQueue(database);
    const { answer, claimed } = await holding(pause, async () => {
      const answer = service().one(owner.id, channel.id);
      await waiting("model_usage");
      await offer(key, channel.threadId, "late.kind");
      const claimed = await queue.claim({
        kind: "late.kind",
        owner: "late",
        leaseMs: 60_000,
      });
      return { answer, claimed };
    });
    expect(claimed.map((item) => item.key)).toEqual([key]);
    expect((await answer).refused).toEqual([
      { channelId: channel.id, reason: "running" },
    ]);
    expect(await threadsLeft([channel.threadId])).toBe(1);
    expect(await itemsLeft(key)).toBe(1);
  });

  for (const under of ["the chat", "a side thread of it"] as const)
    test(`a hand-off from ${under} that starts and finishes during the delete stops it (D484)`, async () => {
      const channel = await fresh();
      let asking = channel.threadId;
      if (under === "a side thread of it") {
        asking = randomUUID();
        await createHopThreadLink(database)({
          threadId: asking,
          askedThreadId: channel.threadId,
        });
        await thread(asking, other, "kept");
      }
      const late = randomUUID();
      const marker = `zq${randomUUID().replaceAll("-", "")}`;
      // The delete has listed the threads and waits half-way; a second connection runs a whole hand-off.
      const { answer } = await holding(pause, async () => {
        const answer = service().one(owner.id, channel.id);
        await waiting("model_usage");
        await createHopThreadLink(database)({
          threadId: late,
          askedThreadId: asking,
        });
        await thread(late, member, marker);
        await run(late, randomUUID(), marker);
        return { answer };
      });
      expect(await answer).toMatchObject({
        deleted: [],
        refused: [{ channelId: channel.id, reason: "running" }],
      });
      const all = [...new Set([channel.threadId, asking, late])];
      expect(await threadsLeft(all)).toBe(all.length);
      // Asked again, the new side thread is listed and goes with the rest.
      expect((await service().one(owner.id, channel.id)).deleted).toEqual([
        channel.id,
      ]);
      expect(await threadsLeft(all)).toBe(0);
      expect(await whereIs(marker)).toEqual([]);
    });

  test("a claim that commits while the delete starts counts as running", async () => {
    const channel = await fresh();
    const key = randomUUID();
    await offer(key, channel.threadId);
    const answer = await holding(
      sql`update work_items set claimed_by = 'w', lease_until = now() + interval '1 minute' where key = ${key}`,
      async () => {
        const answer = service().one(owner.id, channel.id);
        await waiting("work_items");
        return { answer };
      },
    );
    expect((await answer.answer).refused).toEqual([
      { channelId: channel.id, reason: "running" },
    ]);
    expect(await threadsLeft([channel.threadId])).toBe(1);
  });

  /** The `channel.deleted_forever` lines an audit tap hears while `during` runs. */
  async function heard<T>(during: () => Promise<T>) {
    const lines: AuditTapEvent[] = [];
    const remove = addAuditTap((event) => {
      if (event.eventType === "channel.deleted_forever") lines.push(event);
    });
    try {
      return { result: await during(), lines };
    } finally {
      remove();
    }
  }
  const trailLines = async (channelId: string) =>
    [
      ...(await database.execute(sql`
        select 1 from audit_events where event_type = 'channel.deleted_forever'
          and position(${channelId}::text in payload::text) > 0
      `)),
    ].length;

  /** A trigger that makes one statement fail, for the length of `during`. */
  async function failing<T>(
    trigger: ReturnType<typeof sql.raw>,
    table: string,
    during: () => Promise<T>,
  ): Promise<T> {
    await database.execute(sql`
      create or replace function refuse_d487() returns trigger language plpgsql
      as $$ begin raise exception 'refused for the test'; end $$
    `);
    await database.execute(trigger);
    try {
      return await during();
    } finally {
      await database.execute(
        sql.raw(
          `drop trigger refuse_d487 on ${table}; drop function refuse_d487()`,
        ),
      );
    }
  }

  test("an audit tap hears one line for a deletion, with no words of it (D487)", async () => {
    const marker = `zq${randomUUID().replaceAll("-", "")}`;
    const channel = await seed(marker);
    const { lines } = await heard(() =>
      service().one(owner.id, channel.channelId),
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      targetType: "channel",
      targetId: channel.channelId,
      actorUserId: owner.id,
      initiatorKind: "person",
      payload: { channelIds: [channel.channelId], channels: 1 },
    });
    expect(JSON.stringify(lines)).not.toContain(marker);
    expect(await trailLines(channel.channelId)).toBe(1);
  });

  test("a tap hears one line for several hidden ones, each named once (D487)", async () => {
    const [first, second] = [await fresh(), await fresh()];
    await channelStore.softDelete(owner, first.id);
    await channelStore.softDelete(owner, second.id);
    const { result, lines } = await heard(() => service().hidden(owner.id));
    expect(lines).toHaveLength(1);
    expect(lines[0]?.targetId).toBeUndefined();
    const named = lines[0]?.payload.channelIds as string[];
    expect(named).toEqual(result.deleted);
    for (const id of [first.id, second.id])
      expect(named.filter((each) => each === id)).toHaveLength(1);
  });

  test("a tap hears nothing of a deletion that is refused or fails before the line", async () => {
    const shared = await fresh();
    await database.execute(sql`
      insert into channel_memberships (channel_id, user_id) values (${shared.id}, ${guest.id})
    `);
    const refused = await heard(() => service().one(owner.id, shared.id));
    expect(refused.result.deleted).toEqual([]);
    expect(refused.lines).toEqual([]);

    const channel = await fresh();
    const failed = await failing(
      sql.raw(`create trigger refuse_d487 before delete on channels
        for each row execute function refuse_d487()`),
      "channels",
      () =>
        heard(() =>
          service()
            .one(owner.id, channel.id)
            .then(
              () => "deleted",
              () => "failed",
            ),
        ),
    );
    expect(failed.result).toBe("failed");
    expect(failed.lines).toEqual([]);
    expect(await threadsLeft([channel.threadId])).toBe(1);
  });

  test("a tap hears the line before the commit, so also when the commit fails (D487)", async () => {
    const channel = await fresh();
    const failed = await failing(
      sql.raw(`create constraint trigger refuse_d487 after delete on channels
        deferrable initially deferred for each row execute function refuse_d487()`),
      "channels",
      () =>
        heard(() =>
          service()
            .one(owner.id, channel.id)
            .then(
              () => "deleted",
              () => "failed",
            ),
        ),
    );
    expect(failed.result).toBe("failed");
    expect(failed.lines).toHaveLength(1);
    expect(await trailLines(channel.id)).toBe(0);
    expect(await threadsLeft([channel.threadId])).toBe(1);
  });

  /** Stops the delete after its last removal, before the commit: its audit line waits for this lock. */
  const beforeCommit = sql`lock table audit_events in share row exclusive mode`;

  /**
   * What a hop does: the link first, and only then the side thread and its words. `linked` settles with the
   * link's outcome, `done` once the hop has written all it is going to.
   */
  function hop(asking: string) {
    const late = randomUUID();
    const marker = `zq${randomUUID().replaceAll("-", "")}`;
    const linked = createHopThreadLink(database)({
      threadId: late,
      askedThreadId: asking,
    }).then(
      () => "linked",
      (error: Error) => error.name,
    );
    const done = linked.then(async (outcome) => {
      if (outcome !== "linked") return;
      await thread(late, member, marker);
      await run(late, randomUUID(), marker);
    });
    return { late, marker, linked, done };
  }
  const linksOf = async (threadId: string) =>
    [
      ...(await database.execute(
        sql`select 1 from freeduet_hop_threads where thread_id = ${threadId}`,
      )),
    ].length;

  for (const under of ["the chat", "a side thread of it"] as const)
    test(`a link asked under ${under} after the removal, before the commit, is refused (D487)`, async () => {
      const channel = await fresh();
      let asking = channel.threadId;
      if (under === "a side thread of it") {
        asking = randomUUID();
        await createHopThreadLink(database)({
          threadId: asking,
          askedThreadId: channel.threadId,
        });
        await thread(asking, other, "kept");
      }
      const { answer, late } = await holding(beforeCommit, async () => {
        const answer = service().one(owner.id, channel.id);
        await waiting("audit_events");
        const late = hop(asking);
        // It waits for the deletion, or (before D487) is written at once.
        await Promise.race([
          late.done,
          waiting("pg_advisory_xact_lock_shared"),
        ]);
        return { answer, late };
      });
      expect((await answer).deleted).toEqual([channel.id]);
      expect(await late.linked).toBe("AskingThreadForgottenError");
      await late.done;
      expect(await linksOf(late.late)).toBe(0);
      expect(await threadsLeft([late.late, asking])).toBe(0);
      expect(await whereIs(late.marker)).toEqual([]);
    }, 20_000);

  test("a link asked after the commit is refused, also where the asking thread had no row (D487)", async () => {
    for (const withRow of [true, false]) {
      const channel = withRow
        ? await fresh()
        : await channelStore.create(owner, [member]);
      expect(await threadsLeft([channel.threadId])).toBe(withRow ? 1 : 0);
      expect((await service().one(owner.id, channel.id)).deleted).toEqual([
        channel.id,
      ]);
      const late = hop(channel.threadId);
      expect(await late.linked).toBe("AskingThreadForgottenError");
      await late.done;
      expect(await linksOf(late.late)).toBe(0);
      expect(await threadsLeft([late.late])).toBe(0);
    }
  });

  test("a link that waited for a deletion that then failed is written (D487)", async () => {
    const channel = await fresh();
    const late = await failing(
      sql.raw(`create trigger refuse_d487 before insert on audit_events
        for each row when (new.event_type = 'channel.deleted_forever')
        execute function refuse_d487()`),
      "audit_events",
      async () => {
        const { answer, late } = await holding(beforeCommit, async () => {
          const answer = service()
            .one(owner.id, channel.id)
            .then(
              () => "deleted",
              () => "failed",
            );
          await waiting("audit_events");
          const late = hop(channel.threadId);
          await waiting("pg_advisory_xact_lock_shared");
          return { answer, late };
        });
        expect(await answer).toBe("failed");
        return late;
      },
    );
    expect(await late.linked).toBe("linked");
    await late.done;
    expect(await threadsLeft([channel.threadId, late.late])).toBe(2);
  }, 20_000);

  test("a deletion waits for a link being written, then sees it (D487)", async () => {
    const channel = await fresh();
    const late = randomUUID();
    const second = createDatabase(scratch.url, { max: 1 });
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    let taken = () => {};
    const held = new Promise<void>((resolve) => {
      taken = resolve;
    });
    // A link under way: it holds the lock a link holds, and writes its row only once the deletion waits.
    const link = second.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock_shared(hashtextextended('freeduet:delete-forever:links', 0))`,
      );
      taken();
      await released;
      await tx.execute(sql`
        insert into freeduet_hop_threads (thread_id, asked_thread_id) values (${late}, ${channel.threadId})
      `);
    });
    await held;
    const answer = service().one(owner.id, channel.id);
    try {
      await waiting("pg_advisory_xact_lock(");
    } finally {
      release();
      await link;
      await second.$client.end();
    }
    expect((await answer).refused).toEqual([
      { channelId: channel.id, reason: "running" },
    ]);
    expect(await threadsLeft([channel.threadId])).toBe(1);
  }, 20_000);

  test("all hidden and one of them, asked at once, do not deadlock (D487)", async () => {
    const pair = [await fresh(), await fresh()].sort((a, b) =>
      a.id < b.id ? -1 : 1,
    );
    const [first, last] = pair as [(typeof pair)[0], (typeof pair)[0]];
    await channelStore.softDelete(owner, first.id);
    await channelStore.softDelete(owner, last.id);
    // The bulk deletion stops with the links' lock held, inside the first of the two.
    const { bulk, one } = await holding(
      sql`select 1 from freeduet_threads where thread_id = ${first.threadId} for update`,
      async () => {
        const bulk = service().hidden(owner.id);
        await waiting("delete from freeduet_threads");
        const one = service().one(owner.id, last.id);
        await waiting("pg_advisory_xact_lock(");
        return { bulk, one };
      },
    );
    const [all, single] = await Promise.all([bulk, one]);
    expect(all.deleted).toEqual(expect.arrayContaining([first.id, last.id]));
    expect(single.refused).toEqual([
      { channelId: last.id, reason: "not_found" },
    ]);
  }, 20_000);

  /*
   * D491: a thread made for the first time while its conversation is being deleted. `channelStore.create` gives
   * the conversation a thread id and no thread row, which is a conversation where nothing has run yet.
   */
  const bare = () => channelStore.create(owner, [member]);
  const store = () => createLocalThreadStore(database);
  const nameOf = (made: Promise<unknown>) =>
    made.then(
      () => "made",
      (error: Error) => error.name,
    );
  const creation = (threadId: string) =>
    nameOf(
      store().getOrCreateThread({
        threadId,
        userId: owner.id,
        agentId: member,
      }),
    );
  const lockRun = (threadId: string, runId: string = randomUUID()) =>
    store().acquireLock({
      threadId,
      runId,
      userId: owner.id,
      agentId: member,
      ttlSeconds: 60,
    });
  const rowsFor = async (threadId: string) => {
    const [row] = [
      ...(await database.execute(sql`
        select
          (select count(*)::int from freeduet_threads where thread_id = ${threadId}) as threads,
          (select count(*)::int from freeduet_thread_runs where thread_id = ${threadId}) as runs,
          (select count(*)::int from freeduet_thread_locks where thread_id = ${threadId}) as locks
      `)),
    ];
    return row;
  };
  const NOTHING = { threads: 0, runs: 0, locks: 0 };

  /** As `holding`, for two holds that do not nest: returns the call that lets go. */
  async function hold(first: ReturnType<typeof sql>) {
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    let taken = () => {};
    const held = new Promise<void>((resolve) => {
      taken = resolve;
    });
    const second = createDatabase(scratch.url, { max: 1 });
    const open = second.transaction(async (tx) => {
      await tx.execute(first);
      taken();
      await released;
    });
    await held;
    return async () => {
      release();
      await open;
      await second.$client.end();
    };
  }

  test("a thread first made after the removal, before the commit, waits and is refused (D491)", async () => {
    const channel = await bare();
    const marker = `zq${randomUUID().replaceAll("-", "")}`;
    expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    const { answer, made } = await holding(beforeCommit, async () => {
      const answer = service().one(owner.id, channel.id);
      await waiting("audit_events");
      // What a run does: the thread, then its lock, then its words.
      const made = creation(channel.threadId).then(async (outcome) => {
        if (outcome !== "made") return outcome;
        await lockRun(channel.threadId);
        await run(channel.threadId, randomUUID(), marker);
        return outcome;
      });
      // It waits for the deletion, or (before D491) is made at once.
      await Promise.race([made, waiting("pg_advisory_xact_lock_shared")]);
      return { answer, made };
    });
    expect((await answer).deleted).toEqual([channel.id]);
    expect(await made).toBe("ForgottenThreadError");
    expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    expect(await whereIs(marker)).toEqual([]);
  }, 20_000);

  test("a thread first made after the threads were listed, before the deletion's lock, goes with it (D491)", async () => {
    const channel = await bare();
    const { answer } = await holding(pause, async () => {
      const answer = service().one(owner.id, channel.id);
      await waiting("model_usage");
      expect(await creation(channel.threadId)).toBe("made");
      return { answer };
    });
    expect((await answer).deleted).toEqual([channel.id]);
    expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
  }, 20_000);

  test("a creation still open when the deletion reaches its lock is waited for, then removed (D491)", async () => {
    const channel = await bare();
    // The creation stops inside its insert, holding the shared lock, while the deletion's removals stay free.
    await database.execute(sql`
      create or replace function stall_d491() returns trigger language plpgsql
      as $$ begin perform pg_advisory_xact_lock(491); return new; end $$
    `);
    await database.execute(sql`
      create trigger stall_d491 before insert on freeduet_threads
      for each row execute function stall_d491()
    `);
    const letGo = await hold(sql`select pg_advisory_xact_lock(491)`);
    let made: Promise<string> | undefined;
    let answer: ReturnType<ReturnType<typeof service>["one"]> | undefined;
    try {
      try {
        made = creation(channel.threadId);
        await waiting("insert into freeduet_threads");
        answer = service().one(owner.id, channel.id);
        // It waits for the lock the creation holds, or (before D491) ends without it.
        await Promise.race([answer, waiting("pg_advisory_xact_lock(")]);
      } finally {
        await letGo();
      }
      // The creation reads its row after its commit, and the deletion may have removed it by then.
      expect(["made", "ForgottenThreadError"]).toContain((await made) ?? "");
      expect((await answer)?.deleted).toEqual([channel.id]);
      expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    } finally {
      await database.execute(sql`drop trigger stall_d491 on freeduet_threads`);
    }
  }, 20_000);

  test("after the commit a thread is not made and its lock is not taken (D479, D491)", async () => {
    const channel = await bare();
    await service().one(owner.id, channel.id);
    expect(await creation(channel.threadId)).toBe("ForgottenThreadError");
    expect(await nameOf(lockRun(channel.threadId))).toBe(
      "ForgottenThreadError",
    );
    expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    await expect(
      new LocalIntelligence(store()).getOrCreateThread({
        threadId: channel.threadId,
        userId: owner.id,
        agentId: member,
      }),
    ).rejects.toMatchObject({ name: "PlatformRequestError", status: 404 });
  });

  for (const withRow of [true, false])
    test(`a run's lock asked during the removal waits and is refused, thread ${withRow ? "with" : "without"} a row (D491)`, async () => {
      const channel = withRow ? await fresh() : await bare();
      const { answer, taken } = await holding(beforeCommit, async () => {
        const answer = service().one(owner.id, channel.id);
        await waiting("audit_events");
        const taken = nameOf(lockRun(channel.threadId));
        await waiting("insert into freeduet_thread_locks");
        return { answer, taken };
      });
      expect((await answer).deleted).toEqual([channel.id]);
      expect(await taken).toBe("ForgottenThreadError");
      expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    }, 20_000);

  test("a creation that waited for a deletion that then failed is made (D491)", async () => {
    const channel = await bare();
    const made = await failing(
      sql.raw(`create trigger refuse_d487 before insert on audit_events
        for each row when (new.event_type = 'channel.deleted_forever')
        execute function refuse_d487()`),
      "audit_events",
      async () => {
        const { answer, made } = await holding(beforeCommit, async () => {
          const answer = nameOf(service().one(owner.id, channel.id));
          await waiting("audit_events");
          const made = creation(channel.threadId);
          await waiting("pg_advisory_xact_lock_shared");
          return { answer, made };
        });
        expect(await answer).not.toBe("made");
        return made;
      },
    );
    expect(await made).toBe("made");
    expect(await rowsFor(channel.threadId)).toMatchObject({ threads: 1 });
  }, 20_000);

  test("a creation that waited for a deletion that keeps the conversation is made (D491)", async () => {
    const channel = await bare();
    const late = randomUUID();
    const goOn = await hold(pause);
    const answer = service().one(owner.id, channel.id);
    await waiting("model_usage");
    // A side thread the deletion did not list, so it will keep the conversation (D484); its row is held, so
    // the deletion stops at the removal of the links with its lock taken.
    await createHopThreadLink(database)({
      threadId: late,
      askedThreadId: channel.threadId,
    });
    const finish = await hold(
      sql`select 1 from freeduet_hop_threads where thread_id = ${late} for update`,
    );
    await goOn();
    await waiting("delete from freeduet_hop_threads");
    const made = creation(channel.threadId);
    await waiting("pg_advisory_xact_lock_shared");
    await finish();
    expect((await answer).refused).toEqual([
      { channelId: channel.id, reason: "running" },
    ]);
    expect(await made).toBe("made");
  }, 20_000);

  test("two deletions, a creation, a run's lock and a hand-off link at once all end (D491)", async () => {
    const pair = [await bare(), await bare()].sort((a, b) =>
      a.id < b.id ? -1 : 1,
    );
    const [first, last] = pair as [(typeof pair)[0], (typeof pair)[0]];
    await channelStore.softDelete(owner, first.id);
    await channelStore.softDelete(owner, last.id);
    // Words stored in one of the two, so that the sweep below has something to find.
    const marker = `zq${randomUUID().replaceAll("-", "")}`;
    await thread(last.threadId, member, "kept");
    await run(last.threadId, randomUUID(), marker);
    expect(await whereIs(marker)).not.toEqual([]);
    const work = await holding(beforeCommit, async () => {
      const bulk = service().hidden(owner.id);
      await waiting("audit_events");
      const one = service().one(owner.id, last.id);
      await waiting("pg_advisory_xact_lock(");
      const made = creation(first.threadId);
      const linked = hop(last.threadId);
      const taken = nameOf(lockRun(last.threadId));
      await waiting("pg_advisory_xact_lock_shared");
      await waiting("insert into freeduet_thread_locks");
      return { bulk, one, made, linked, taken };
    });
    expect((await work.bulk).deleted).toEqual(
      expect.arrayContaining([first.id, last.id]),
    );
    expect((await work.one).refused).toEqual([
      { channelId: last.id, reason: "not_found" },
    ]);
    expect(await work.made).toBe("ForgottenThreadError");
    expect(await work.linked.linked).toBe("AskingThreadForgottenError");
    expect(await work.taken).toBe("ForgottenThreadError");
    expect(await rowsFor(first.threadId)).toEqual(NOTHING);
    expect(await rowsFor(last.threadId)).toEqual(NOTHING);
    expect(await whereIs(marker)).toEqual([]);
  }, 20_000);

  test("the chat's run route answers 503 to a creation that waited too long (D491)", async () => {
    const channel = await bare();
    const threads = store();
    const runner = createPgAgentRunner({ database, store: threads });
    // A whole local backend, as the server builds one. The guard reads its store, client and runner.
    const off = () => {
      throw new Error("Intelligence is off in this test.");
    };
    const guard = createThreadGuard({
      backend: {
        mode: "local",
        store: threads,
        client: new LocalIntelligence(threads),
        runner,
        runtimeRunner: runnerForRuntime(runner),
        memory: undefined,
        entitlements: {
          getRuntimeEntitlements: async () => LOCAL_ENTITLEMENTS,
        },
        learning: false,
        learningProbe: { getLearnedSkillsSnapshot: off },
        intelligence: off,
      },
      identifyUser: async () => ({ id: owner.id, name: "Owner" }),
      basePath: "/api/copilotkit",
      forward: async () => new Response("run"),
    });
    const letGo = await hold(
      sql`select pg_advisory_xact_lock(hashtextextended('freeduet:delete-forever:links', 0))`,
    );
    try {
      const response = await guard(
        new Request(`http://local/api/copilotkit/agent/${member}/run`, {
          method: "POST",
          body: JSON.stringify({
            threadId: channel.threadId,
            runId: randomUUID(),
          }),
        }),
      );
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        message: expect.stringContaining("Try again"),
      });
    } finally {
      await letGo();
    }
    expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
  }, 20_000);

  test("a run and a hand-off on a forgotten thread that still has a row are told it is not there (D491)", async () => {
    // A row an earlier fault left behind: the thread is forgotten and its row is still here.
    const threadId = randomUUID();
    await thread(threadId, member, "left");
    await database.execute(
      sql`insert into freeduet_forgotten_threads (thread_id, files_removed_at) values (${threadId}, now())`,
    );
    const threads = store();
    const events = await lastValueFrom(
      runnerForRuntime(createPgAgentRunner({ database, store: threads }))
        .run({
          threadId,
          agent: {},
          input: { threadId, runId: randomUUID(), messages: [] },
        } as never)
        .pipe(toArray()),
    );
    expect(events).toMatchObject([
      { type: "RUN_ERROR", code: "THREAD_NOT_FOUND" },
    ]);
    // A hand-off's lock: raised, not answered as busy, so it is not treated as a conversation in use.
    const lock = createIntelligenceThreadLock({
      client: new LocalIntelligence(threads),
    });
    await expect(
      lock.acquire({
        threadId,
        runId: randomUUID(),
        userId: owner.id,
        agentId: member,
      }),
    ).rejects.toMatchObject({ name: "ForgottenThreadError", status: 404 });
    expect(await rowsFor(threadId)).toEqual({ threads: 1, runs: 0, locks: 0 });
  });

  /*
   * D491: the same guarantees where the database's default is REPEATABLE READ. There a transaction that states
   * no level keeps the view of its first statement, so it cannot see what was committed while it waited.
   */
  describe("with a default isolation level of repeatable read (D491)", () => {
    let strict: typeof database;
    const setDefault = (to: string) => {
      const name = new URL(scratch.url).pathname.slice(1);
      return database.execute(sql.raw(`alter database "${name}" ${to}`));
    };
    beforeAll(async () => {
      await setDefault("set default_transaction_isolation = 'repeatable read'");
      // Its connections are opened after the change, so they take the new default.
      strict = createDatabase(scratch.url, { max: 4 });
      const [row] = [
        ...(await strict.execute(sql`show default_transaction_isolation`)),
      ];
      expect(row).toEqual({
        default_transaction_isolation: "repeatable read",
      });
    });
    afterAll(async () => {
      await setDefault("reset default_transaction_isolation");
      await strict.$client.close();
    });
    const who = () => ({ userId: owner.id, agentId: member });

    test("a creation that waits for a deletion is refused", async () => {
      const channel = await bare();
      const { answer, made } = await holding(beforeCommit, async () => {
        const answer = service(strict).one(owner.id, channel.id);
        await waiting("audit_events");
        const made = nameOf(
          createLocalThreadStore(strict).getOrCreateThread({
            threadId: channel.threadId,
            ...who(),
          }),
        );
        await waiting("pg_advisory_xact_lock_shared");
        return { answer, made };
      });
      expect((await answer).deleted).toEqual([channel.id]);
      expect(await made).toBe("ForgottenThreadError");
      expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    }, 20_000);

    test("a run's lock asked during the removal is refused", async () => {
      const channel = await fresh();
      const { answer, taken } = await holding(beforeCommit, async () => {
        const answer = service(strict).one(owner.id, channel.id);
        await waiting("audit_events");
        const taken = nameOf(
          createLocalThreadStore(strict).acquireLock({
            threadId: channel.threadId,
            runId: randomUUID(),
            ttlSeconds: 60,
            ...who(),
          }),
        );
        await waiting("insert into freeduet_thread_locks");
        return { answer, taken };
      });
      expect((await answer).deleted).toEqual([channel.id]);
      expect(await taken).toBe("ForgottenThreadError");
      expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    }, 20_000);

    test("a thread committed before the deletion takes its lock goes with it", async () => {
      const channel = await bare();
      const { answer } = await holding(pause, async () => {
        const answer = service(strict).one(owner.id, channel.id);
        await waiting("model_usage");
        await createLocalThreadStore(strict).getOrCreateThread({
          threadId: channel.threadId,
          ...who(),
        });
        return { answer };
      });
      expect((await answer).deleted).toEqual([channel.id]);
      expect(await rowsFor(channel.threadId)).toEqual(NOTHING);
    }, 20_000);

    test("a hand-off link asked during the removal is refused", async () => {
      const channel = await bare();
      const late = randomUUID();
      const { answer, linked } = await holding(beforeCommit, async () => {
        const answer = service(strict).one(owner.id, channel.id);
        await waiting("audit_events");
        const linked = nameOf(
          createHopThreadLink(strict)({
            threadId: late,
            askedThreadId: channel.threadId,
          }),
        );
        await waiting("pg_advisory_xact_lock_shared");
        return { answer, linked };
      });
      expect((await answer).deleted).toEqual([channel.id]);
      expect(await linked).toBe("AskingThreadForgottenError");
      expect(await linksOf(late)).toBe(0);
    }, 20_000);
  });
});
