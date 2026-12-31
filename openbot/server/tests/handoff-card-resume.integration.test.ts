/**
 * A CARD RAISED INSIDE A HAND-OFF MUST RUN WHEN THE PERSON ALLOWS IT, AND THE ANSWER MUST COME HOME
 * (docs/M1_PLAN.md D48), against a real database.
 *
 * The incident, on a real installation with sign-in on and a phone: the person asked Iris for a mail
 * job, Iris handed it to Otto, and Otto's write was held on a card. The person pressed Allow once, and
 * nothing happened: the write never ran, nothing came back, Iris kept saying "waiting for Otto". Asked
 * again three times, Otto raised three identical cards.
 *
 * Real: the hand-off queue, the runner and `createHandoffDelivery`; the approval service as the
 * deployment wires it (`createServerApprovalService`) over the real store and policy; the approved
 * action executor; the resume sweep; the signed run of the hop. Stand-ins: the member's model (a fake
 * agent that makes one gated call), the platform's thread runner (it only streams the agent's events),
 * the connector (it counts what really ran) and the conversation lookup, which is the one of
 * `index.ts` in miniature: the asking thread maps to Iris's channel and the hop's scratch thread maps
 * to nothing.
 *
 * "Restart" is a second set of every object over the same database: nothing is held in memory.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import type { AbstractAgent, BaseEvent } from "@ag-ui/client";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import type { TurnRunner } from "@openbot/toolkit/run-turn";
import { and, eq, like, sql } from "drizzle-orm";
import { Hono } from "hono";
import { Observable } from "rxjs";
import {
  mintRunAssertion,
  type RunAssertion,
  readApprovedRunAssertion,
} from "../src/agents/callback-token";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { createHandoffDelivery } from "../src/agents/handoff-delivery";
import {
  createForwardHopCheck,
  createHopRelay,
} from "../src/agents/handoff-resume";
import {
  createHandoffRunner,
  type HandoffWork,
} from "../src/agents/handoff-runner";
import { signHandoffDeliveryRun } from "../src/agents/handoff-signing";
import { serverTurnAdmission } from "../src/agents/turn-admission";
import { createApprovedActionExecutor } from "../src/approvals/execute";
import {
  boundResumeMessages,
  guardedSnapshot,
} from "../src/approvals/resume-input-guard";
import { createApprovalResumeTick } from "../src/approvals/resume-sweep";
import { createApprovalRoutes } from "../src/approvals/routes";
import { ALREADY_WAITING, isApprovalRecheck } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import {
  type ApprovalAction,
  ApprovalRefusedError,
  withApprovalContext,
} from "../src/approvals/types";
import { createServerApprovalService } from "../src/approvals/wiring";
import { createAuditStore, handoffInitiator } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { approvalRequests, users, workItems } from "../src/db/schema";
import { PRIVATE_SHARE_TOOL_REF } from "../src/proactive/private-share";
import { createWorkQueue, type WorkQueue } from "../src/work/queue";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const KEY = "k".repeat(44);
const PERSON = `cr-person-${suite}`;
const IRIS = `cr-iris-${suite}`;
const OTTO = `cr-otto-${suite}`;
const CHANNEL = `cr-channel-${suite}`;
const ASK_THREAD = `cr-ask-${suite}`;
const TOOL = "google-imap/gmail_create_label";
const TARGET = { serverId: "google-imap", toolName: "gmail_create_label" };
/** What the person said to Iris, which a hop must never be shown (D176). */
const PRIVATE_TEXT = "PRIVATE-CONVERSATION-WITH-IRIS";
const OTTO_DONE = "The label GitHub is created.";

const queue = createWorkQueue(database);

/** The conversation lookup of `index.ts`, in miniature: a hop's scratch thread maps to no channel. */
const sourceFor = async (run: {
  botId: string;
  threadId?: string;
  handoff?: unknown;
}) =>
  run.threadId === ASK_THREAD && (run.botId === IRIS || run.handoff)
    ? { channelId: CHANNEL, botId: IRIS }
    : null;

/** Everything the deployment builds, built from nothing but the database. Called again, it is a restart. */
function build() {
  /** What really ran at the connector. */
  const labels: string[] = [];
  /** The member runs the approval sweep started again from a saved call. */
  const continued: {
    threadId: string;
    resultContent: string;
    messages: { id: string; content?: unknown }[];
  }[] = [];
  const notices: string[] = [];
  /** The label the next hop's member tries to create. */
  const next = { label: "GitHub" };
  /** D176: messages a card saved BEFORE the fix carried in front of the hop's own (another thread's). */
  const legacy: { id: string; role: "user"; content: string }[] = [];

  const service = createServerApprovalService({
    storedApprovals: createApprovalStore(database),
    config: { keyEncryptionKey: KEY },
    sourceForCoordinationRun: sourceFor as never,
    agentProfileStore: { get: async () => ({ name: "Otto" }) } as never,
    actorFor: async (id: string) => ({ id, role: "user" }) as never,
    database,
    authoriseQuestion: async () => undefined,
    routineIntelligence: {} as never,
    approvalComputerTools: async () => [],
    review: async () =>
      JSON.stringify({
        verdict: "needs_approval",
        preApproved: false,
        safety: "none",
        reason: "Nothing the person said asks for this.",
      }),
    notify: async (_scope, input) => {
      notices.push(input.text);
    },
  });

  const executor = createApprovedActionExecutor({
    sourceFor: sourceFor as never,
    gate: (candidate) => service.gate(candidate),
    computerTools: async () => [],
    hostTools: () => [],
    callTool: async (input) => {
      // The connector's own gate, which an approved action passes by its own authority.
      await service.gate({
        actorId: input.actorId,
        botId: input.botId,
        toolRef: input.ref,
        effect: "write",
        scope: "google-imap",
        args: input.args,
        target: TARGET,
      });
      labels.push(String(input.args.name));
      return { text: '{"ok":true}', isError: false };
    },
    credentialActorFor: async (actorId) => actorId,
    coordinationCall: async () => null,
    readRun: (value) => readApprovedRunAssertion(value, KEY),
    answer: (result) => result.text,
    privateShareToolRef: PRIVATE_SHARE_TOOL_REF,
    refusalMarker: "Refused:",
    personInitiator: { kind: "person" },
  });
  const executeApprovedAction = async (action: ApprovalAction) =>
    executor(action);

  /** Otto, run again from the saved call: he says what became of it. */
  const otto: TurnRunner = async ({ threadId, continuation }) => {
    if (!continuation) throw new Error("Only continuations run here.");
    continued.push({
      threadId,
      resultContent: continuation.result.content,
      messages: continuation.snapshot.messages as never,
    });
    return {
      replyText: continuation.result.error
        ? `Not done: ${continuation.result.error}`
        : OTTO_DONE,
    };
  };

  /** The sweep, handed the one decision's work item, as the queue hands it after a decision. */
  async function sweep(approvalId: string) {
    const finished = new Set<string>();
    const handed = {
      claim: async () =>
        finished.has(approvalId)
          ? []
          : [
              {
                kind: "approval.resume",
                key: approvalId,
                payload: { ownerUserId: PERSON, approvalId },
                attempts: 1,
              },
            ],
      finish: async () => {
        finished.add(approvalId);
        return true;
      },
      release: async () => true,
    } as unknown as WorkQueue;
    await createApprovalResumeTick({
      approvalQueue: handed,
      approvalOwner: "replica",
      approvalService: service,
      executeApprovedAction,
      database,
      responsibilityStore: {} as never,
      groupConversations: { continueWaiting: (_id, run) => run() },
      approvalContinuationRunner: otto,
      channelStore: { recordActivity: async () => undefined } as never,
      actorFor: async (id: string) => ({ id }) as never,
      relayHop: createHopRelay({
        queue,
        database,
        readRun: (value) => readApprovedRunAssertion(value, KEY),
        askerOf: async (run) => (await sourceFor(run))?.botId ?? null,
      }),
      forwardHop: createForwardHopCheck({
        database,
        readRun: (value) => readApprovedRunAssertion(value, KEY),
      }),
      notify: async () => undefined,
    })();
  }

  /** Otto, delivered a hop: one gated call, in a scratch thread, ending with a pause or a refusal. */
  const ottoAgent = (): AbstractAgent => {
    const agent = {
      threadId: "",
      messages: [] as unknown[],
      setMessages(messages: unknown[]) {
        agent.messages = messages;
      },
      async runAgent(
        input: {
          runId: string;
          threadId: string;
          messages: never[];
          forwardedProps: unknown;
        },
        config: { onEvent: (emitted: { event: object }) => void },
      ) {
        const emit = (event: object) => config.onEvent({ event });
        emit({ type: "RUN_STARTED" });
        const say = (text: string) => {
          emit({ type: "TEXT_MESSAGE_START", messageId: "t" });
          emit({ type: "TEXT_MESSAGE_CONTENT", messageId: "t", delta: text });
          emit({ type: "TEXT_MESSAGE_END", messageId: "t" });
        };
        const args = { name: next.label };
        const continuation = {
          runId: input.runId,
          threadId: input.threadId,
          toolCallId: `call-${randomUUID()}`,
          toolName: "gmail_create_label",
          args,
          messages: [...legacy, ...input.messages],
          state: {},
          context: [],
          forwardedProps: input.forwardedProps,
          initiator: handoffInitiator(IRIS, { kind: "remote" }),
        };
        try {
          await withApprovalContext(continuation, () =>
            service.gate({
              actorId: PERSON,
              botId: OTTO,
              toolRef: TOOL,
              effect: "write",
              scope: "google-imap",
              args,
              target: TARGET,
            }),
          );
          say("It went through without a card.");
          emit({ type: "RUN_FINISHED" });
        } catch (error) {
          if (error instanceof HeadlessToolSuspension) {
            emit({
              type: "CUSTOM",
              name: "openbot.headless.waiting",
              value: {
                ...error.waiting,
                message: error.message,
                toolCallId: continuation.toolCallId,
              },
            });
            emit({ type: "RUN_FINISHED" });
          } else if (error instanceof ApprovalRefusedError) {
            say(error.message);
            emit({ type: "RUN_FINISHED" });
          } else throw error;
        }
      },
    };
    return agent as unknown as AbstractAgent;
  };

  /** The hand-off sweep. Every answer it carries is kept, by hop key. */
  const delivered: { work: HandoffWork; message: string }[] = [];
  let scratch = 0;
  const hops = createHandoffRunner({
    queue,
    owner: `replica-${randomUUID()}`,
    sign: (work, claim) => signHandoffDeliveryRun(work, KEY, undefined, claim),
    auditStore: createAuditStore(database),
    delivery: createHandoffDelivery({
      admission: serverTurnAdmission,
      agentFor: async (input) =>
        input.botId === OTTO
          ? ottoAgent()
          : ({
              threadId: "",
              setMessages: () => undefined,
              runAgent: async (
                _input: unknown,
                config: { onEvent: (emitted: { event: object }) => void },
              ) => config.onEvent({ event: { type: "RUN_FINISHED" } }),
            } as unknown as AbstractAgent),
      history: async () => [{ id: "m1", role: "user", content: PRIVATE_TEXT }],
      lock: {
        acquire: async () => ({ runId: `platform-${randomUUID()}` }),
        renew: async () => undefined,
        release: async () => undefined,
      } as never,
      mintThreadId: () => {
        scratch += 1;
        return `scratch-${suite}-${scratch}`;
      },
      newRunId: () => randomUUID(),
      runner: {
        run: (request) =>
          new Observable<BaseEvent>((subscriber) => {
            // As the platform's runner does: the agent's events, one by one, then the end.
            void (
              request.agent.runAgent as unknown as (
                input: unknown,
                config: { onEvent: (emitted: { event: BaseEvent }) => void },
              ) => Promise<void>
            )(request.input, {
              onEvent: ({ event }) => subscriber.next(event),
            }).then(
              () => subscriber.complete(),
              (error: unknown) => subscriber.error(error),
            );
          }),
      },
    }),
  });
  /** What the asking Bot (Iris) is handed in her own conversation, which is what the person is told. */
  const asker = createHandoffRunner({
    queue,
    owner: `replica-${randomUUID()}`,
    sign: () => "signed",
    auditStore: createAuditStore(database),
    delivery: {
      deliver: async ({ work, message }) => {
        delivered.push({ work, message });
        return { answer: null };
      },
    },
  });
  return {
    labels,
    continued,
    notices,
    next,
    legacy,
    service,
    sweep,
    hops,
    asker,
    delivered,
  };
}

let counter = 0;
/** What Iris's `message_bot` queued: one hop to Otto from the person's conversation. */
async function handOver(task = "Create the label GitHub.", doneWhen?: string) {
  counter += 1;
  const key = `hop:${suite}:${counter}`;
  const work: HandoffWork = {
    fromBotId: IRIS,
    toBotId: OTTO,
    actorId: PERSON,
    threadId: ASK_THREAD,
    runId: `cr-run-${suite}-${counter}`,
    depth: 1,
    task,
    toName: "Otto",
    ...(doneWhen ? { doneWhen } : {}),
  };
  await queue.offer({
    kind: HANDOFF_KIND,
    key,
    payload: work as unknown as Record<string, unknown>,
  });
  return key;
}

const cards = () =>
  database
    .select()
    .from(approvalRequests)
    .where(eq(approvalRequests.ownerUserId, PERSON));
const relaysOf = (key: string) =>
  database
    .select()
    .from(workItems)
    .where(
      and(
        eq(workItems.kind, HANDOFF_KIND),
        like(workItems.key, `relay:${key}%`),
      ),
    );

async function clean() {
  await database
    .delete(workItems)
    .where(sql`${workItems.payload}->>'actorId' = ${PERSON}`);
  await database
    .delete(approvalRequests)
    .where(eq(approvalRequests.ownerUserId, PERSON));
  await database.delete(users).where(eq(users.id, PERSON));
}
beforeAll(async () => {
  await clean();
  await database
    .insert(users)
    .values({ id: PERSON, email: `${PERSON}@example.test` });
});
afterAll(async () => {
  await clean();
  await database.$client.close();
});

describe("a card raised inside a hand-off", () => {
  test("with a done-when line, the answer after the card carries a record that says what it cannot see (D426)", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const stack = build();
    const key = await handOver("Create the label GitHub.", "the label exists");
    await stack.hops.sweep();
    const [card] = await cards();
    await stack.service.decide(PERSON, card?.id as string, "allow_once");
    await stack.sweep(card?.id as string);

    const [home] = await relaysOf(`${key}:card:${card?.id}`);
    const task = String((home?.payload as { task?: unknown })?.task);
    expect(task).toContain("Server's evidence record for this job");
    expect(task).toContain(
      "- Not in this record: what the member did before the person's card, and the approved action itself unless its outcome is uncertain",
    );
    expect(task).toContain("Do not say the job is done");
  });

  test("is allowed once: the write runs once, and the answer is relayed to the Bot that asked", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const stack = build();
    const key = await handOver();

    await stack.hops.sweep();

    // The hop held on one card; nothing ran, and the Bot that asked is told it is waiting.
    const [card] = await cards();
    expect(card?.status).toBe("pending");
    expect(stack.labels).toEqual([]);
    const [waiting] = await relaysOf(key);
    expect(JSON.stringify(waiting?.payload)).toContain("has not finished");
    // D453: a relay that is lost while this card waits must not tell the person to ask again.
    expect(waiting?.payload).toMatchObject({ cardOpen: true });

    await stack.service.decide(PERSON, card?.id as string, "allow_once");
    await stack.sweep(card?.id as string);

    // Exactly the one call ran, and Otto went on from its result in the hop's own thread.
    expect(stack.labels).toEqual(["GitHub"]);
    expect(stack.continued).toHaveLength(1);
    expect(stack.continued[0]?.threadId).toStartWith(`scratch-${suite}-`);
    // And what he said came home: a relay to Iris, in the conversation that asked.
    const [home] = await relaysOf(`${key}:card:${card?.id}`);
    expect(home?.payload).toMatchObject({
      fromBotId: OTTO,
      toBotId: IRIS,
      answerIn: ASK_THREAD,
      actorId: PERSON,
    });
    expect(JSON.stringify(home?.payload)).toContain(OTTO_DONE);
    await stack.asker.sweep();
    expect(
      stack.delivered.some(
        (entry) =>
          entry.work.toBotId === IRIS && entry.message.includes(OTTO_DONE),
      ),
    ).toBe(true);

    // Nothing runs twice: the same decision carried out again does nothing.
    await stack.sweep(card?.id as string);
    expect(stack.labels).toEqual(["GitHub"]);
    expect(stack.continued).toHaveLength(1);
    expect((await cards())[0]?.status).toBe("completed");
  });

  test("is allowed after a restart: nothing was held in memory", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const before = build();
    const key = await handOver();
    await before.hops.sweep();
    const [card] = await cards();
    expect(card?.status).toBe("pending");

    // Every object is built again from the database alone.
    const after = build();
    await after.service.decide(PERSON, card?.id as string, "allow_once");
    await after.sweep(card?.id as string);

    expect(after.labels).toEqual(["GitHub"]);
    expect(before.labels).toEqual([]);
    const [home] = await relaysOf(`${key}:card:${card?.id}`);
    expect(JSON.stringify(home?.payload)).toContain(OTTO_DONE);
  });

  test("is refused: nothing runs, and the refusal is relayed as a refusal", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const stack = build();
    const key = await handOver();
    await stack.hops.sweep();
    const [card] = await cards();

    await stack.service.decide(PERSON, card?.id as string, "deny");
    await stack.sweep(card?.id as string);

    expect(stack.labels).toEqual([]);
    const [home] = await relaysOf(`${key}:card:${card?.id}`);
    expect(JSON.stringify(home?.payload)).toContain("Not done:");
    expect(JSON.stringify(home?.payload)).toContain("declined");
    expect(JSON.stringify(home?.payload)).not.toContain(OTTO_DONE);
  });

  test("is not raised twice: the same call from a later hand-off of the same conversation reuses the open card", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const stack = build();
    await handOver();
    await stack.hops.sweep();
    const secondKey = await handOver();
    await stack.hops.sweep();

    expect(await cards()).toHaveLength(1);
    // Otto was told one is already waiting, and Iris is told so by the relay.
    const [relay] = await relaysOf(secondKey);
    expect(JSON.stringify(relay?.payload)).toContain(
      ALREADY_WAITING.slice(0, 40),
    );
    expect(stack.labels).toEqual([]);
  });

  test("is raised again for a different call: cards with other arguments are not merged", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const stack = build();
    await handOver();
    await stack.hops.sweep();
    stack.next.label = "Invoices";
    await handOver();
    await stack.hops.sweep();

    const open = await cards();
    expect(open).toHaveLength(2);
    expect(
      open.map((card) => (card.action.args as { name: string }).name).sort(),
    ).toEqual(["GitHub", "Invoices"]);
  });

  test("is raised again once the earlier card is decided: asking again is a new request", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const stack = build();
    await handOver();
    await stack.hops.sweep();
    const [first] = await cards();
    await stack.service.decide(PERSON, first?.id as string, "deny");
    await stack.sweep(first?.id as string);
    await handOver();
    await stack.hops.sweep();

    expect(await cards()).toHaveLength(2);
  });
});

describe("a hand-off resumed after a card sees only its own thread (D176)", () => {
  const fresh = async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    return build();
  };
  const everything = (messages: { content?: unknown }[]) =>
    JSON.stringify(messages);

  test("allowed once: the resumed run has the hop's framing and the decision, none of the person's conversation", async () => {
    const stack = await fresh();
    const key = await handOver();
    await stack.hops.sweep();
    const [card] = await cards();
    await stack.service.decide(PERSON, card?.id as string, "allow_once");
    await stack.sweep(card?.id as string);

    const resumed = stack.continued[0];
    expect(resumed?.messages.map((m) => m.id)).toEqual([
      expect.stringMatching(/^handoff-/),
    ]);
    expect(everything(resumed?.messages ?? [])).not.toContain(PRIVATE_TEXT);
    expect(resumed?.resultContent).toContain("ok");
    // The relay carries the resumed run's own answer.
    const [home] = await relaysOf(`${key}:card:${card?.id}`);
    expect(JSON.stringify(home?.payload)).toContain(OTTO_DONE);
  });

  test("denied: the same, and the refusal is what the resumed run is told", async () => {
    const stack = await fresh();
    await handOver();
    await stack.hops.sweep();
    const [card] = await cards();
    await stack.service.decide(PERSON, card?.id as string, "deny");
    await stack.sweep(card?.id as string);

    const resumed = stack.continued[0];
    expect(everything(resumed?.messages ?? [])).not.toContain(PRIVATE_TEXT);
    expect(stack.labels).toEqual([]);
    expect(resumed?.resultContent.length).toBeGreaterThan(0);
  });

  test("a card saved before the fix, with the asker's messages in front, is trimmed at the resume", async () => {
    const stack = await fresh();
    stack.legacy.push(
      { id: "old-1", role: "user", content: PRIVATE_TEXT },
      { id: "old-2", role: "user", content: "x".repeat(50_000) },
    );
    await handOver();
    await stack.hops.sweep();
    const [card] = await cards();
    await stack.service.decide(PERSON, card?.id as string, "allow_once");
    await stack.sweep(card?.id as string);

    const resumed = stack.continued[0];
    expect(resumed?.messages.map((m) => m.id)).toEqual([
      expect.stringMatching(/^handoff-/),
    ]);
    expect(everything(resumed?.messages ?? [])).not.toContain(PRIVATE_TEXT);
  });

  test("an ordinary card in the person's own conversation resumes with its messages unchanged", () => {
    const messages = [
      { id: "u1", role: "user", content: PRIVATE_TEXT },
      { id: "a1", role: "assistant", content: "ok" },
    ] as never[];
    const snapshot = {
      runId: "r",
      threadId: "t",
      toolCallId: "c",
      toolName: "n",
      args: {},
      messages,
      state: {},
      context: [],
      forwardedProps: {},
    };
    const kept = guardedSnapshot(snapshot, {
      forwardHop: false,
      log: () => {},
    });
    expect(kept).toBe(snapshot);
  });

  test("a resume over the size limit drops the oldest messages and says why", () => {
    const logged: Record<string, unknown>[] = [];
    const messages = [
      { id: "big", role: "user", content: "x".repeat(300) },
      { id: "u2", role: "user", content: "short" },
    ] as never[];
    const snapshot = {
      runId: "r",
      threadId: "t",
      toolCallId: "c",
      toolName: "n",
      args: {},
      messages,
      state: {},
      context: [],
      forwardedProps: {},
    };
    const kept = guardedSnapshot(snapshot, {
      forwardHop: false,
      max: 100,
      log: (line) => logged.push(line),
    });
    expect(kept.messages.map((m) => m.id)).toEqual(["u2"]);
    expect(logged[0]).toMatchObject({ reason: "over-size-limit", dropped: 1 });
  });
});

describe("the size limit keeps a request a provider accepts (D176)", () => {
  const big = (id: string, role: string, extra: object = {}) =>
    ({ id, role, content: "x".repeat(200), ...extra }) as never;

  test("a cut never leaves a tool result without its call, nor a call without its results; system stays", () => {
    const messages = [
      big("sys", "system"),
      big("a1", "assistant", { toolCalls: [{ id: "c1" }] }),
      big("t1", "tool", { toolCallId: "c1" }),
      big("u2", "user"),
      big("a2", "assistant", { toolCalls: [{ id: "c2" }] }),
      big("t2", "tool", { toolCallId: "c2" }),
      big("u3", "user"),
      big("pending", "assistant", { toolCalls: [{ id: "c3" }] }),
    ];
    // Room for the system message and about the last three: the cut falls on t2, a1 and t1 are gone.
    const kept = boundResumeMessages(messages, 800);
    const ids = kept.map((m) => m.id);
    expect(ids[0]).toBe("sys");
    expect(ids.at(-1)).toBe("pending");
    expect(ids).not.toContain("t2");
    expect(ids).not.toContain("a2");
    for (const m of kept as { role: string; toolCallId?: string }[])
      if (m.role === "tool") throw new Error("orphan tool result kept");
  });

  test("the call being resumed stays even when it alone is over the limit", () => {
    const kept = boundResumeMessages(
      [
        big("u1", "user"),
        big("pending", "assistant", { toolCalls: [{ id: "c" }] }),
      ],
      10,
    );
    expect(kept.map((m) => m.id)).toEqual(["pending"]);
  });
});

describe("a card raised in a relay turn back to the Bot that asked", () => {
  test("is allowed once: the write runs once and nothing is relayed a second time", async () => {
    await clean();
    await database
      .insert(users)
      .values({ id: PERSON, email: `${PERSON}@example.test` });
    const stack = build();
    // The relay of an answer: a hop whose row carries `answerIn`, delivered to Iris in her own thread.
    const key = `relay:hop:${suite}:turn`;
    const work: HandoffWork = {
      fromBotId: OTTO,
      toBotId: IRIS,
      actorId: PERSON,
      threadId: ASK_THREAD,
      runId: `cr-run-${suite}-relay`,
      depth: 1,
      task: "Give the person the outcome.",
      answerIn: ASK_THREAD,
    };
    await queue.offer({
      kind: HANDOFF_KIND,
      key,
      payload: work as unknown as Record<string, unknown>,
    });
    const signed = signHandoffDeliveryRun(work, KEY, undefined, {
      key,
      owner: "replica",
    });
    const args = { name: "GitHub" };
    await withApprovalContext(
      {
        runId: work.runId,
        threadId: ASK_THREAD,
        toolCallId: `call-${randomUUID()}`,
        toolName: "gmail_create_label",
        args,
        messages: [{ id: "m1", role: "user", content: "Make the label." }],
        state: {},
        context: [],
        forwardedProps: { openbotRun: signed },
        initiator: handoffInitiator(OTTO, { kind: "remote" }),
      },
      () =>
        stack.service.gate({
          actorId: PERSON,
          botId: IRIS,
          toolRef: TOOL,
          effect: "write",
          scope: "google-imap",
          args,
          target: TARGET,
        }),
    ).catch((error: unknown) => {
      if (!(error instanceof HeadlessToolSuspension)) throw error;
    });
    const [card] = await cards();
    expect(card?.status).toBe("pending");

    await stack.service.decide(PERSON, card?.id as string, "allow_once");
    await stack.sweep(card?.id as string);

    expect(stack.labels).toEqual(["GitHub"]);
    expect(stack.continued).toHaveLength(1);
    // The sweep wrote the answer into Iris's conversation itself; no second message is queued.
    expect(await relaysOf(key)).toHaveLength(0);
    const queued = await database
      .select()
      .from(workItems)
      .where(
        and(
          eq(workItems.kind, HANDOFF_KIND),
          sql`${workItems.payload}->>'actorId' = ${PERSON}`,
          like(workItems.key, "relay:%"),
        ),
      );
    expect(queued.map((row) => row.key)).toEqual([key]);
  });
});

describe("the signed run that names the conversation", () => {
  test("a forged or foreign run is not read: only the deployment's own signature counts", () => {
    const run: RunAssertion = {
      botId: OTTO,
      actorId: PERSON,
      runId: "r",
      threadId: ASK_THREAD,
      depth: 1,
      handoff: { key: "k", owner: "o" },
    };
    const signed = mintRunAssertion(run, KEY);
    expect(readApprovedRunAssertion(signed, KEY)?.threadId).toBe(ASK_THREAD);
    expect(readApprovedRunAssertion(signed, "j".repeat(44))).toBeNull();
    expect(readApprovedRunAssertion("not-signed", KEY)).toBeNull();
    // `isApprovalRecheck` is imported for the executor's own probe; here it is simply not active.
    expect(isApprovalRecheck()).toBe(false);
  });
});

/*
 * D52: the card that waits inside a hand-off is shown in the conversation the person is writing in.
 * The chat reads the SAME inbox the Tasks page reads (`GET /api/approvals`) and the app draws the pending
 * requests whose `askedIn` is its own thread; it decides through the same route. These tests are the
 * server half: what the inbox says, and that one decision, from either place, is the one decision.
 */
const OTHER = `cr-other-${suite}`;
type InboxRow = {
  id: string;
  status: string;
  action: { askedIn?: string; botId: string; toolCallId?: string };
};

/** The routes as the app calls them; `remote` is a signed-in browser that is not paired with the computer. */
function routesFor(stack: ReturnType<typeof build>, remote: boolean) {
  const app = new Hono();
  app.route(
    "/api/approvals",
    createApprovalRoutes(
      stack.service,
      async (context, next) => {
        context.set(
          "actor" as never,
          {
            id: context.req.header("x-test-user") ?? "",
            email: "x@example.test",
            role: "user",
          } as never,
        );
        await next();
      },
      {
        pairings: { standing: async () => (remote ? null : { id: "p" }) },
      } as never,
    ),
  );
  const call = (user: string, path: string, body?: unknown) =>
    app.request(`/api/approvals${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "x-test-user": user, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const inbox = async (user: string) =>
    ((await (await call(user, "")).json()) as { requests: InboxRow[] })
      .requests;
  return { call, inbox };
}

async function freshHop() {
  await clean();
  await database
    .insert(users)
    .values({ id: PERSON, email: `${PERSON}@example.test` });
  await database
    .insert(users)
    .values({ id: OTHER, email: `${OTHER}@example.test` })
    .onConflictDoNothing();
  const stack = build();
  const key = await handOver();
  await stack.hops.sweep();
  const [card] = await cards();
  return { stack, key, card: card as NonNullable<typeof card> };
}

describe("the card of a hand-off, shown in the conversation that asked (D52)", () => {
  test("the person's inbox names the asking conversation, so the chat can draw the card under the hand-off", async () => {
    const { stack, card } = await freshHop();
    const rows = await routesFor(stack, false).inbox(PERSON);
    const mine = rows.find((row) => row.id === card.id);
    expect(mine?.status).toBe("pending");
    expect(mine?.action.askedIn).toBe(ASK_THREAD);
    expect(mine?.action.botId).toBe(OTTO);
    // The call's own thread is the hop's scratch one; the chat's thread is the asking one.
    expect(card.action.threadId).not.toBe(ASK_THREAD);
  });

  test("allowed once in the chat is allowed once in Tasks: it runs once, the answer comes home, and no card is left waiting", async () => {
    const { stack, key, card } = await freshHop();
    const api = routesFor(stack, false);
    const answer = await api.call(PERSON, `/${card.id}/decision`, {
      decision: "allow_once",
    });
    expect(answer.status).toBe(200);
    await stack.sweep(card.id);

    expect(stack.labels).toEqual(["GitHub"]);
    const [home] = await relaysOf(`${key}:card:${card.id}`);
    expect(JSON.stringify(home?.payload)).toContain(OTTO_DONE);
    // Neither place has it waiting any more, and it is still the one card.
    const rows = await api.inbox(PERSON);
    expect(rows.filter((row) => row.status === "pending")).toHaveLength(0);
    expect(rows).toHaveLength(1);
    // The same decision again, from the other place, does nothing more.
    await api.call(PERSON, `/${card.id}/decision`, { decision: "allow_once" });
    await stack.sweep(card.id);
    expect(stack.labels).toEqual(["GitHub"]);
  });

  test("decided in Tasks, the chat's list loses it: the same pending filter both read", async () => {
    const { stack, card } = await freshHop();
    const api = routesFor(stack, false);
    const waitingIn = async () =>
      (await api.inbox(PERSON)).filter(
        (row) => row.status === "pending" && row.action.askedIn === ASK_THREAD,
      );
    expect((await waitingIn()).map((row) => row.id)).toEqual([card.id]);
    await stack.service.decide(PERSON, card.id, "allow_once");
    expect(await waitingIn()).toHaveLength(0);
  });

  test("another person does not see it, and cannot decide it", async () => {
    const { stack, card } = await freshHop();
    const api = routesFor(stack, false);
    expect(await api.inbox(OTHER)).toEqual([]);
    const refused = await api.call(OTHER, `/${card.id}/decision`, {
      decision: "allow_once",
    });
    expect(refused.status).toBe(404);
    expect((await cards())[0]?.status).toBe("pending");
    expect(stack.labels).toEqual([]);
  });

  test("a remote session may allow once from the chat and may not allow always", async () => {
    const { stack, card } = await freshHop();
    const api = routesFor(stack, true);
    const always = await api.call(PERSON, `/${card.id}/decision`, {
      decision: "allow_always",
    });
    expect(always.status).toBe(403);
    expect((await cards())[0]?.status).toBe("pending");
    const once = await api.call(PERSON, `/${card.id}/decision`, {
      decision: "allow_once",
    });
    expect(once.status).toBe(200);
    await stack.sweep(card.id);
    expect(stack.labels).toEqual(["GitHub"]);
  });

  test("a card denied in the chat runs nothing, and Otto is told", async () => {
    const { stack, key, card } = await freshHop();
    const api = routesFor(stack, false);
    await api.call(PERSON, `/${card.id}/decision`, { decision: "deny" });
    await stack.sweep(card.id);
    expect(stack.labels).toEqual([]);
    const [home] = await relaysOf(`${key}:card:${card.id}`);
    expect(JSON.stringify(home?.payload)).toContain("declined");
  });
});
