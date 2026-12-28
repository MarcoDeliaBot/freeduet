/**
 * D453: a relay that fails for good tells the person, once, with one fixed line. Real PostgreSQL, the real
 * queue, the real hand-off runner and the real thread and group tables; only the delivery (the model's turn)
 * is made to fail.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { ThreadBusyError } from "../src/agents/handoff-delivery";
import {
  createHandoffRunner,
  type HandoffWork,
  relayPayload,
} from "../src/agents/handoff-runner";
import { createHopRelay } from "../src/agents/handoff-resume";
import { createDatabase } from "../src/db/client";
import {
  agents,
  channelMemberships,
  channels,
  groupBotThreads,
  groupMessages,
  intelligenceChannelMappings,
  users,
  workItems,
} from "../src/db/schema";
import {
  createRelayLostNotice,
  RELAY_LOST_PREFIX,
} from "../src/freeduet/relay-lost-notice";
import { applyFreeDuetThreadMigrations } from "../src/freeduet/threads/migrate";
import { createLocalThreadStore } from "../src/freeduet/threads/store";
import { createWorkQueue } from "../src/work/queue";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const queue = createWorkQueue(database);
const store = createLocalThreadStore(database);
const prefix = `rl-${randomUUID()}`;
const alice = `${prefix}-alice`;
const bob = `${prefix}-bob`;
const iris = `${prefix}-iris`;
const kai = `${prefix}-kai`;
// Built at run time: stands for anything that must never be copied into the line.
const secret = `zz${randomUUID().replaceAll("-", "")}`;

const announced: { channelId: string; agentId: string; text: string }[] = [];
const notice = createRelayLostNotice(database, {
  announce: async (input) => {
    announced.push(input);
  },
});

const mine = () =>
  database
    .delete(workItems)
    .where(sql`${workItems.payload}->>'actorId' = ${alice}`);

beforeAll(async () => {
  await applyFreeDuetThreadMigrations(database);
  await database.insert(users).values([
    { id: alice, email: `${alice}@example.test` },
    { id: bob, email: `${bob}@example.test` },
  ]);
  await database.insert(agents).values([
    { id: iris, name: "Iris", type: "built_in", configuration: {} },
    { id: kai, name: "Kai", type: "built_in", configuration: {} },
  ] as never);
});
beforeEach(async () => {
  announced.length = 0;
  await mine();
});
afterAll(async () => {
  await mine();
  await database.execute(
    sql`delete from freeduet_threads where thread_id like ${`${prefix}%`}`,
  );
  await database
    .delete(channels)
    .where(sql`${channels.id} like ${`${prefix}%`}`);
  await database.delete(agents).where(sql`${agents.id} like ${`${prefix}%`}`);
  await database.delete(users).where(sql`${users.id} like ${`${prefix}%`}`);
  await database.$client.close();
});

async function thread(owner = alice): Promise<string> {
  const id = `${prefix}-thread-${randomUUID()}`;
  await database.execute(sql`
    insert into freeduet_threads (thread_id, user_id, agent_id) values (${id}, ${owner}, ${iris})`);
  return id;
}

const hop = (threadId: string, extra: Partial<HandoffWork> = {}) =>
  ({
    fromBotId: iris,
    toBotId: kai,
    toName: "Kai",
    actorId: alice,
    threadId,
    runId: randomUUID(),
    depth: 1,
    task: `Build the page ${secret}`,
    ...extra,
  }) as HandoffWork;

const relay = (
  threadId: string,
  extra: Partial<HandoffWork> = {},
  shown = false,
) =>
  relayPayload(hop(threadId, extra), `The answer is ${secret}`, {
    ...(extra.continues ? { continues: extra.continues } : {}),
    shown,
  });

async function offer(work: HandoffWork, key = `relay:${randomUUID()}`) {
  await queue.offer({
    kind: HANDOFF_KIND,
    key,
    payload: work as unknown as Record<string, unknown>,
  });
  return key;
}

const texts = async (threadId: string) =>
  (await store.getThreadMessages(threadId)).map((message) => ({
    role: message.role,
    content: String(message.content),
  }));

const rows = () =>
  database
    .select()
    .from(workItems)
    .where(sql`${workItems.payload}->>'actorId' = ${alice}`);

function runnerThatFails(
  error: () => Error,
  options: {
    owner?: string;
    queue?: ReturnType<typeof createWorkQueue>;
    continuationOpen?: boolean;
  } = {},
) {
  let deliveries = 0;
  const runner = createHandoffRunner({
    queue: options.queue ?? queue,
    owner: options.owner ?? "worker-a",
    sign: () => "signed",
    auditStore: { insert: async () => {} },
    continuation: {
      requestFor: async () => null,
      stillOpen: async () => options.continuationOpen ?? true,
    },
    relayLost: notice,
    delivery: {
      deliver: async () => {
        deliveries += 1;
        throw error();
      },
    },
  });
  return {
    /** Sweeps `times`, each time with the retry delay already over. */
    async sweep(times: number) {
      for (let i = 0; i < times; i++) {
        await database
          .update(workItems)
          .set({ runAt: sql`now()` })
          .where(sql`${workItems.payload}->>'actorId' = ${alice}`);
        await runner.sweep();
      }
    },
    deliveries: () => deliveries,
  };
}

const named = (name: string) => () =>
  Object.assign(new Error(`${name} ${secret}`), { name });

const CHECK =
  "Iris may already have taken a next step, so check before asking to repeat it.";
const LINE = `Kai's answer arrived, but Iris could not work on it. Ask Iris again. ${CHECK}`;

describe("D453: a relay that fails for good tells the person", () => {
  for (const [label, error, attempts] of [
    ["a conversation that stays busy", () => new ThreadBusyError("busy"), 5],
    ["an engine that keeps failing", () => new Error(`engine ${secret}`), 5],
    ["a refusal by the controls", named("CapabilityRefusedError"), 1],
    ["the time cap", named("HopCapError"), 1],
  ] as const) {
    test(`${label}: one fixed line, after the last attempt and not before`, async () => {
      const threadId = await thread();
      await offer(relay(threadId));
      const runner = runnerThatFails(error);
      if (attempts > 1) {
        await runner.sweep(attempts - 1);
        expect(await texts(threadId)).toEqual([]);
        await runner.sweep(1);
      } else await runner.sweep(1);
      // Sweeping again serves nothing more and writes nothing more.
      await runner.sweep(3);
      expect(runner.deliveries()).toBe(attempts);
      expect(await texts(threadId)).toEqual([
        { role: "assistant", content: LINE },
      ]);
      // No notice about a notice: the failed relay is the only work there is.
      expect(await rows()).toHaveLength(1);
    });
  }

  test("the line holds the two names and nothing of the task, the answer or the reason", async () => {
    const threadId = await thread();
    await offer(relay(threadId));
    await runnerThatFails(() => new Error(secret)).sweep(5);
    const [line] = await texts(threadId);
    expect(line?.content).toBe(LINE);
    expect(line?.content).not.toContain(secret);
  });

  test("the conversation shows as unread in its channel", async () => {
    const threadId = await thread();
    const channelId = `${prefix}-channel-${randomUUID()}`;
    await database
      .insert(channels)
      .values({ id: channelId, name: "c", description: "c" });
    await database
      .insert(intelligenceChannelMappings)
      .values({ userId: alice, channelId, threadId });
    await offer(relay(threadId));
    await runnerThatFails(named("CapabilityRefusedError")).sweep(1);
    expect(announced).toEqual([
      { actorId: alice, channelId, agentId: iris, text: LINE } as never,
    ]);
  });

  test("when the colleague's words are on screen, the line points to them", async () => {
    const threadId = await thread();
    await offer(relay(threadId, {}, true));
    await runnerThatFails(named("HopCapError")).sweep(1);
    expect((await texts(threadId))[0]?.content).toContain(
      "read Kai's words under the hand-off line",
    );
  });

  test("in Italian when the person chose Italian", async () => {
    await database.execute(
      sql`update users set preferences = '{"freeduetLanguage":"it"}'::jsonb where id = ${alice}`,
    );
    const threadId = await thread();
    await offer(relay(threadId));
    await runnerThatFails(named("HopCapError")).sweep(1);
    await database
      .update(users)
      .set({ preferences: {} } as never)
      .where(eq(users.id, alice));
    expect((await texts(threadId))[0]?.content).toBe(
      "La risposta di Kai è arrivata, ma Iris non è riuscito a lavorarci. Chiedi di nuovo a Iris. Iris potrebbe avere già fatto un passo successivo: controlla prima di far ripetere.",
    );
  });

  test("a continuation that fails is told the same way", async () => {
    const threadId = await thread();
    const request = {
      by: alice,
      threadId,
      messageId: "m",
      textHash: "h",
    } as never;
    await offer(relay(threadId, { continues: { request } }));
    await runnerThatFails(() => new Error("x")).sweep(5);
    expect((await texts(threadId)).map((m) => m.content)).toEqual([LINE]);
  });

  test("a continuation whose request has closed becomes a plain relay, and its failure is told once", async () => {
    const threadId = await thread();
    const request = {
      by: alice,
      threadId,
      messageId: "m",
      textHash: "h",
    } as never;
    await offer(relay(threadId, { continues: { request, hop: randomUUID() } }));
    const runner = runnerThatFails(() => new Error("x"), {
      continuationOpen: false,
    });
    await runner.sweep(1);
    expect(await texts(threadId)).toEqual([]);
    await runner.sweep(6);
    expect((await texts(threadId)).map((m) => m.content)).toEqual([LINE]);
  });

  test("a relay for a routine is told too", async () => {
    const threadId = await thread();
    await offer(relay(threadId, { initiator: { kind: "routine", id: "r1" } }));
    await runnerThatFails(() => new Error("x")).sweep(5);
    expect((await texts(threadId)).map((m) => m.content)).toEqual([LINE]);
  });

  test("a failed notice (the colleague never answered) says that instead", async () => {
    const threadId = await thread();
    await offer(
      {
        ...hop(threadId),
        fromBotId: kai,
        toBotId: iris,
        answerIn: threadId,
      },
      `notice:${randomUUID()}`,
    );
    await runnerThatFails(() => new Error("x")).sweep(5);
    expect((await texts(threadId)).map((m) => m.content)).toEqual([
      `Kai did not come back with an answer, and Iris could not tell you more. Ask Iris again. ${CHECK}`,
    ]);
    expect(await rows()).toHaveLength(1);
  });

  test("two workers writing at once leave one line", async () => {
    const threadId = await thread();
    const work = relay(threadId);
    const key = `relay:${randomUUID()}`;
    await Promise.all([
      notice(work, key),
      notice(work, key),
      notice(work, key),
    ]);
    expect(await texts(threadId)).toHaveLength(1);
  });

  test("a restart between the line and the release does not write it again", async () => {
    const threadId = await thread();
    const key = await offer(relay(threadId));
    // The process dies after the line: the row is never released and its lease lapses.
    const dies = runnerThatFails(named("HopCapError"), {
      queue: {
        ...queue,
        release: async () => false,
        finish: async () => false,
      },
    });
    await dies.sweep(1);
    expect(await texts(threadId)).toHaveLength(1);
    await database
      .update(workItems)
      .set({ leaseUntil: sql`now() - interval '1 second'` })
      .where(eq(workItems.key, key));
    const next = runnerThatFails(named("HopCapError"), { owner: "worker-b" });
    await next.sweep(1);
    expect(next.deliveries()).toBe(1);
    expect(await texts(threadId)).toHaveLength(1);
  });

  test("a line that cannot be written still releases the row", async () => {
    const threadId = await thread();
    const key = await offer(relay(threadId));
    let asked = 0;
    const runner = createHandoffRunner({
      queue,
      owner: "worker-a",
      sign: () => "signed",
      auditStore: { insert: async () => {} },
      relayLost: async () => {
        asked += 1;
        throw new Error("the database said no");
      },
      delivery: {
        deliver: async () => {
          throw named("HopCapError")();
        },
      },
    });
    const report = await runner.sweep();
    expect(asked).toBe(1);
    expect(report.skipped.map((skipped) => skipped.key)).toContain(key);
    const [row] = await database
      .select()
      .from(workItems)
      .where(eq(workItems.key, key));
    expect(row?.claimedBy).toBeNull();
    expect(row?.finishedAt).not.toBeNull();
  });

  for (const broken of ["finish", "audit"] as const) {
    test(`a reply that was delivered is not called lost when only the ${broken} then fails`, async () => {
      const threadId = await thread();
      await offer(relay(threadId));
      await database
        .update(workItems)
        .set({ attempts: 4 })
        .where(sql`${workItems.payload}->>'actorId' = ${alice}`);
      let asked = 0;
      const runner = createHandoffRunner({
        queue:
          broken === "finish"
            ? {
                ...queue,
                finish: async () => {
                  throw new Error("no finish");
                },
              }
            : queue,
        owner: "worker-a",
        sign: () => "signed",
        auditStore: {
          insert: async (event: unknown) => {
            if (
              broken === "audit" &&
              JSON.stringify(event).includes("handoff_delivered")
            )
              throw new Error("no trail");
          },
        } as never,
        relayLost: async () => {
          asked += 1;
        },
        delivery: { deliver: async () => ({ answer: "said" }) },
      });
      await runner.sweep().catch(() => undefined);
      expect(asked).toBe(0);
    });
  }

  test("a colleague stopped on a card: the line does not say to ask again", async () => {
    const threadId = await thread();
    // The forward hop stops on a card; the relay the runner writes for it then fails for good.
    await offer(hop(threadId), `run:${randomUUID()}`);
    const forward = createHandoffRunner({
      queue,
      owner: "worker-a",
      sign: () => "signed",
      auditStore: { insert: async () => {} },
      delivery: {
        deliver: async () => ({
          answer: "Kai has not finished: it stopped on a card.",
          stoppedOnCard: true,
        }),
      },
    });
    await forward.sweep();
    await runnerThatFails(named("HopCapError")).sweep(1);
    const [line] = await texts(threadId);
    expect(line?.content).toBe(
      `Kai stopped on a card that only you can decide, and Iris could not work on the news. If the card is still waiting, it is in Tasks (Needs input): do not ask for the same job again while it is open. ${CHECK}`,
    );
  });

  test("a second card after the person's decision is marked on its relay too", async () => {
    const threadId = await thread();
    const key = `hop:${randomUUID()}`;
    await createHopRelay({
      queue,
      database,
      readRun: () => ({
        botId: kai,
        actorId: alice,
        runId: "r",
        threadId,
        depth: 1,
        handoff: { key, owner: "o" },
      }),
      askerOf: async () => iris,
    })({
      snapshot: { forwardedProps: { openbotRun: "signed" } } as never,
      approvalId: "a2",
      answer: "It stopped again on another card.",
      stoppedOnCard: true,
    });
    const [queued] = await rows();
    expect(queued?.payload).toMatchObject({ cardOpen: true });
    const sweep = await Bun.file(
      new URL("../src/approvals/resume-sweep.ts", import.meta.url),
    ).text();
    expect(sweep).toMatch(/Needs input\.`,\s*true,\s*\);/);
  });

  test("a name is cleaned, and one with nothing left is the id", async () => {
    const threadId = await thread();
    await database
      .update(agents)
      .set({ name: "K\u202eai [x](www.evil.test)\n@all" })
      .where(eq(agents.id, kai));
    await notice(relay(threadId), `relay:${randomUUID()}`);
    await database
      .update(agents)
      .set({ name: "Kai" })
      .where(eq(agents.id, kai));
    const [line] = await texts(threadId);
    expect(line?.content).not.toMatch(/[\u202e[\]@\n]|www\./);
    expect(
      line?.content?.startsWith("Kai x (www evil.test) all's answer"),
    ).toBe(true);
  });

  test("the same row told twice is announced once", async () => {
    const threadId = await thread();
    const channelId = `${prefix}-channel-${randomUUID()}`;
    await database
      .insert(channels)
      .values({ id: channelId, name: "c", description: "c" });
    await database
      .insert(intelligenceChannelMappings)
      .values({ userId: alice, channelId, threadId });
    const key = `relay:${randomUUID()}`;
    await notice(relay(threadId), key);
    await notice(relay(threadId), key);
    expect(announced).toHaveLength(1);
  });

  test("a group thread that is another person's gets nothing", async () => {
    const channelId = `${prefix}-group-${randomUUID()}`;
    const threadId = `${prefix}-gthread-${randomUUID()}`;
    await database
      .insert(channels)
      .values({ id: channelId, name: "g", description: "g" });
    // Only alice reads the group, but the thread is recorded as bob's.
    await database
      .insert(channelMemberships)
      .values({ channelId, userId: alice });
    await database
      .insert(groupBotThreads)
      .values({ ownerUserId: bob, channelId, agentId: iris, threadId });
    await notice(relay(threadId), `relay:${randomUUID()}`);
    expect(
      await database
        .select()
        .from(groupMessages)
        .where(eq(groupMessages.channelId, channelId)),
    ).toEqual([]);
  });

  test("never into another person's conversation", async () => {
    const threadId = await thread(bob);
    await offer(relay(threadId));
    await runnerThatFails(named("HopCapError")).sweep(1);
    expect(await texts(threadId)).toEqual([]);
  });

  for (const [label, others, expected] of [
    ["a group with only the person", [] as string[], 1],
    ["a group other people are in", [bob], 0],
  ] as const) {
    test(`${label}: ${expected} line in the group's transcript`, async () => {
      const channelId = `${prefix}-group-${randomUUID()}`;
      const threadId = `${prefix}-gthread-${randomUUID()}`;
      await database
        .insert(channels)
        .values({ id: channelId, name: "g", description: "g" });
      await database
        .insert(channelMemberships)
        .values([alice, ...others].map((userId) => ({ channelId, userId })));
      await database
        .insert(groupBotThreads)
        .values({ ownerUserId: alice, channelId, agentId: iris, threadId });
      const key = await offer(relay(threadId, {}, true));
      await runnerThatFails(named("HopCapError")).sweep(1);
      await notice(relay(threadId), key);
      const lines = await database
        .select()
        .from(groupMessages)
        .where(eq(groupMessages.channelId, channelId));
      expect(lines.map((line) => line.text)).toEqual(expected ? [LINE] : []);
      expect(lines.every((line) => line.id.startsWith(RELAY_LOST_PREFIX))).toBe(
        true,
      );
      expect(announced).toHaveLength(expected);
    });
  }

  test("the running server gives the runner the notice", async () => {
    const wiring = await Bun.file(
      new URL("../src/agents/handoff-wiring.ts", import.meta.url),
    ).text();
    expect(wiring).toContain("relayLost: createRelayLostNotice(database");
  });
});
