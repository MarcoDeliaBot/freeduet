import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import type { AbstractAgent, BaseEvent } from "@ag-ui/client";
import type { ApprovalContinuation } from "@openbot/toolkit/continuation";
import { inArray } from "drizzle-orm";
import { Hono } from "hono";
import { Observable } from "rxjs";
import type { RunAssertion } from "../src/agents/callback-token";
import { createHandoffDelivery } from "../src/agents/handoff-delivery";
import { createHopRelay } from "../src/agents/handoff-resume";
import {
  type HandoffWork,
  offerRelay,
  relayPayload,
} from "../src/agents/handoff-runner";
import { serverTurnAdmission } from "../src/agents/turn-admission";
import type { AuthService } from "../src/auth/guards";
import { createRequireUser, createRoleRepository } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import { handoffAnswers, userRoles, users } from "../src/db/schema";
import {
  answerKeyOf,
  createHandoffAnswerRoutes,
  createHandoffAnswerStore,
  handoffAnswerRecorder,
} from "../src/freeduet/handoff-answers";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D330: what a colleague says in a hand-off is kept for the conversation that asked, so the app can draw it
 * as that member's own message. Real: the delivery (events going past), the store and the route over
 * Postgres, and the relay after a card (`createHopRelay`). Stand-ins: the member's run and the work queue.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `hfa-${randomUUID().slice(0, 8)}`;
const owner = `${prefix}-owner`;
const stranger = `${prefix}-stranger`;
const people = [owner, stranger];
const irisId = `${prefix}-iris`;
const sofiaId = `${prefix}-sofia`;
const threadId = `${prefix}-thread`;
const EXPLANATION =
  "A GPU runs thousands of small threads at once, so it is fast at the same sum on a lot of numbers.";

const store = createHandoffAnswerStore(database);
const record = handoffAnswerRecorder(store);
const colleagueSaid = ({
  work,
  answer,
  after,
}: {
  work: HandoffWork;
  answer: string;
  after?: string;
}) => record({ work, hopKey: answerKeyOf(work, after), answer });

let hopNumber = 0;
function hop(extra: Partial<HandoffWork> = {}): HandoffWork {
  hopNumber += 1;
  return {
    fromBotId: irisId,
    toBotId: sofiaId,
    actorId: owner,
    threadId,
    runId: `${prefix}-run-${hopNumber}`,
    depth: 1,
    task: "explain how a GPU works",
    toName: "Sofia",
    ...extra,
  };
}

function memberSaying(...messages: string[]): AbstractAgent {
  const agent = {
    threadId: "",
    messages: [] as unknown[],
    setMessages(next: unknown[]) {
      agent.messages = next;
    },
    runAgent: (
      _input: unknown,
      config?: { onEvent?: (emitted: unknown) => void },
    ) => {
      for (const words of messages)
        for (const event of [
          { type: "TEXT_MESSAGE_START" },
          { type: "TEXT_MESSAGE_CONTENT", delta: words },
          { type: "TEXT_MESSAGE_END" },
        ])
          config?.onEvent?.({ event });
      return Promise.resolve();
    },
  };
  return agent as unknown as AbstractAgent;
}

function deliveryFor(agent: AbstractAgent, wired = true) {
  return createHandoffDelivery({
    admission: serverTurnAdmission,
    agentFor: async () => agent,
    history: async () => [],
    newRunId: () => "run-2",
    mintThreadId: () => `${prefix}-scratch`,
    lock: {
      acquire: async () => ({ runId: "platform-run" }),
      renew: async () => {},
      release: async () => {},
    },
    runner: {
      run: () => {
        void (
          agent as unknown as {
            runAgent: (input: unknown, config?: unknown) => Promise<void>;
          }
        ).runAgent({}, {});
        return new Observable<BaseEvent>((subscriber) => {
          subscriber.next({ type: "RUN_FINISHED" } as unknown as BaseEvent);
          subscriber.complete();
        });
      },
    },
    ...(wired ? { colleagueSaid } : {}),
  });
}

const deliver = (work: HandoffWork, agent: AbstractAgent, wired = true) =>
  deliveryFor(agent, wired).deliver({
    work,
    message: "m",
    shown: "s",
    assertion: "s",
  });

beforeAll(async () => {
  await database
    .insert(users)
    .values(people.map((id) => ({ id, email: `${id}@example.test` })));
  await database
    .insert(userRoles)
    .values(people.map((userId) => ({ userId, role: "user" as const })));
});

afterAll(async () => {
  await database
    .delete(handoffAnswers)
    .where(inArray(handoffAnswers.ownerUserId, people));
  await database.delete(users).where(inArray(users.id, people));
  await database.$client.close();
});

describe("the colleague's own words are kept for the conversation that asked", () => {
  test("a forward hop stores what the member said, as its own message of this conversation", async () => {
    const work = hop();
    const { answer } = await deliver(work, memberSaying(EXPLANATION));
    // The relay is unchanged: the Bot that asked is still given the words.
    expect(answer).toBe(EXPLANATION);
    const mine = await store.list(owner, threadId);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({
      askerBotId: irisId,
      memberBotId: sofiaId,
      answer: EXPLANATION,
    });
  });

  test("every message the member said is kept, in order, and nothing the server added", async () => {
    const work = hop({ task: "second question" });
    await deliver(work, memberSaying("First part.", "Second part."));
    const found = (await store.list(owner, threadId)).find((row) =>
      row.answer.startsWith("First part."),
    );
    expect(found?.answer).toBe("First part.\n\nSecond part.");
  });

  test("another person and another conversation get none", async () => {
    expect(await store.list(stranger, threadId)).toEqual([]);
    expect(await store.list(owner, `${threadId}-other`)).toEqual([]);
  });

  test("a retried hop keeps one row; two different questions of one run keep two", async () => {
    const first = hop({ task: "question one" });
    await deliver(first, memberSaying("old words"));
    await deliver(first, memberSaying("new words"));
    const second = hop({ task: "question two", runId: first.runId });
    await deliver(second, memberSaying("other words"));
    const answers = (await store.list(owner, threadId)).map(
      (row) => row.answer,
    );
    expect(answers.filter((each) => each === "new words")).toHaveLength(1);
    expect(answers).not.toContain("old words");
    expect(answers).toContain("other words");
  });

  test("a relay or a notice speaks in the asking thread itself and records nothing", async () => {
    const before = (await store.list(owner, threadId)).length;
    await deliver(hop({ answerIn: threadId }), memberSaying("relayed"));
    expect(await store.list(owner, threadId)).toHaveLength(before);
  });

  test("with nothing wired a hop behaves as before: no row", async () => {
    const thread = `${threadId}-unwired`;
    const { answer } = await deliver(
      hop({ threadId: thread }),
      memberSaying("quiet"),
      false,
    );
    expect(answer).toBe("quiet");
    expect(await store.list(owner, thread)).toEqual([]);
  });

  test("a hop that said nothing records nothing", async () => {
    const thread = `${threadId}-silent`;
    await deliver(hop({ threadId: thread }), memberSaying());
    expect(await store.list(owner, thread)).toEqual([]);
  });

  test("a very long answer is cut at the limit, not stored whole", async () => {
    const thread = `${threadId}-long`;
    await deliver(hop({ threadId: thread }), memberSaying("x".repeat(70_000)));
    const [row] = await store.list(owner, thread);
    expect(row?.answer.length).toBe(60_000);
  });
});

describe("a hop resumed after a card keeps its words too", () => {
  test("the relay after a decision stores the member's words under its own key", async () => {
    const thread = `${threadId}-card`;
    const work = hop({ threadId: thread });
    const run = {
      botId: sofiaId,
      actorId: owner,
      runId: work.runId,
      threadId: thread,
      depth: 1,
      handoff: { key: "k", owner: "o" },
    } as unknown as RunAssertion;
    const offered: string[] = [];
    const relay = createHopRelay({
      queue: {
        offer: async (item: { key: string }) => {
          offered.push(item.key);
          return true;
        },
      } as never,
      database,
      readRun: () => run,
      askerOf: async () => irisId,
      colleagueSaid,
    });
    const snapshot = {
      forwardedProps: { openbotRun: "signed" },
    } as unknown as ApprovalContinuation;
    // The first run said something; the resumed run says the rest after the person's yes.
    await deliver(work, memberSaying("Started."));
    expect(await relay({ snapshot, approvalId: "ap-1", answer: "Done." })).toBe(
      true,
    );
    expect(offered.length).toBe(1);
    const found = (await store.list(owner, thread)).map((row) => row.answer);
    expect(found).toContain("Done.");
  });
});

describe("the route", () => {
  test("answers the signed-in person's own list and an empty one to anybody else", async () => {
    const auth: AuthService = {
      handler: async () => new Response(null, { status: 404 }),
      api: {
        getSession: async ({ headers }) => {
          const id = headers.get("x-test-person");
          return id ? { user: { id, email: `${id}@example.invalid` } } : null;
        },
      },
    };
    const app = new Hono().route(
      "/api/freeduet/handoff-answers",
      createHandoffAnswerRoutes(
        createRequireUser(auth, createRoleRepository(database)),
        store,
      ),
    );
    const ask = (person: string | null) =>
      app.request(
        `http://app.test/api/freeduet/handoff-answers?thread=${encodeURIComponent(threadId)}`,
        person ? { headers: { "x-test-person": person } } : {},
      );
    const mine = await ask(owner);
    expect(mine.status).toBe(200);
    const body = (await mine.json()) as { answers: { answer: string }[] };
    expect(body.answers.map((row) => row.answer)).toContain(EXPLANATION);
    expect(await (await ask(stranger)).json()).toEqual({ answers: [] });
    expect((await ask(null)).status).toBe(401);
  });
});

test("a conversation with more than 100 answers keeps the 100 newest, oldest first (review of PR #859)", async () => {
  const longThread = `${prefix}-long-thread`;
  for (let n = 0; n < 105; n += 1) {
    await store.record({
      ownerUserId: owner,
      threadId: longThread,
      hopKey: `long-${n}`,
      askerBotId: irisId,
      memberBotId: sofiaId,
      answer: `answer ${n}`,
    });
  }
  const rows = await store.list(owner, longThread);
  expect(rows).toHaveLength(100);
  expect(rows[0]?.answer).toBe("answer 5");
  expect(rows[99]?.answer).toBe("answer 104");
});

describe("the relay says the words are shown only when the row was really written (D336)", () => {
  const SHOWN =
    "The person already sees these words in this chat, under your hand-off line, as a message from Sofia. Do not repeat them. Write one line that points to that message, and add only what is missing or the next step.";
  const OUTCOME =
    "Give the person the outcome. Keep what matters, drop the pleasantries, and say it came from Sofia.";

  test("the delivery reports the words as shown only after the row exists", async () => {
    const thread = `${threadId}-shown`;
    const out = await deliver(
      hop({ threadId: thread }),
      memberSaying(EXPLANATION),
    );
    expect(out.answerShown).toBe(true);
    expect(await store.list(owner, thread)).toHaveLength(1);
  });

  test("a failed write, nothing wired, a silent hop and a relay are not shown", async () => {
    const failing = createHandoffDelivery({
      admission: serverTurnAdmission,
      agentFor: async () => memberSaying("said"),
      history: async () => [],
      newRunId: () => "run-3",
      mintThreadId: () => `${prefix}-scratch`,
      lock: {
        acquire: async () => ({ runId: "platform-run" }),
        renew: async () => {},
        release: async () => {},
      },
      runner: {
        run: () =>
          new Observable<BaseEvent>((subscriber) => {
            subscriber.next({ type: "RUN_FINISHED" } as unknown as BaseEvent);
            subscriber.complete();
          }),
      },
      colleagueSaid: handoffAnswerRecorder({
        record: async () => {
          throw new Error("database down");
        },
      }) as never,
    });
    const out = await failing.deliver({
      work: hop({ threadId: `${threadId}-failing` }),
      message: "m",
      shown: "s",
      assertion: "s",
    });
    expect(out.answerShown).toBe(false);
    expect(
      (
        await deliver(
          hop({ threadId: `${threadId}-u2` }),
          memberSaying("q"),
          false,
        )
      ).answerShown,
    ).toBe(false);
    expect(
      (await deliver(hop({ threadId: `${threadId}-s2` }), memberSaying()))
        .answerShown,
    ).toBe(false);
  });

  test("the recorder answers false on a failed write and true on a written one", async () => {
    const work = hop({ threadId: `${threadId}-rec` });
    const bad = handoffAnswerRecorder({
      record: async () => {
        throw new Error("down");
      },
    });
    expect(await bad({ work, hopKey: "k", answer: "words" })).toBe(false);
    expect(
      await record({ work, hopKey: answerKeyOf(work), answer: "words" }),
    ).toBe(true);
  });

  test("relay text: shown asks for one pointer line; not shown keeps today's text", () => {
    const work = hop();
    const shown = String(relayPayload(work, EXPLANATION, { shown: true }).task);
    expect(shown).toContain(`It answered:\n\n${EXPLANATION}\n\n${SHOWN}`);
    expect(shown).not.toContain("Give the person the outcome");
    for (const extra of [{}, { shown: false }]) {
      const plain = String(relayPayload(work, EXPLANATION, extra).task);
      expect(plain).toBe(
        `You asked Sofia to help with this: explain how a GPU works\n\nIt answered:\n\n${EXPLANATION}\n\n${OUTCOME}`,
      );
    }
  });

  test("the queued relay carries the flag it was given", async () => {
    const seen: string[] = [];
    const queue = {
      offer: async (item: { payload: { task: string } }) => {
        seen.push(item.payload.task);
        return "queued" as const;
      },
    };
    await offerRelay(queue as never, undefined, hop(), "k1", "words", true);
    await offerRelay(queue as never, undefined, hop(), "k2", "words", false);
    await offerRelay(queue as never, undefined, hop(), "k3", "words");
    expect(seen[0]).toContain(SHOWN);
    expect(seen[1]).toContain(OUTCOME);
    expect(seen[2]).toContain(OUTCOME);
  });

  test("a hop resumed after a card says shown only when its row was written", async () => {
    const thread = `${threadId}-card2`;
    const work = hop({ threadId: thread });
    const run = {
      botId: sofiaId,
      actorId: owner,
      runId: work.runId,
      threadId: thread,
      depth: 1,
      handoff: { key: "k", owner: "o" },
    } as unknown as RunAssertion;
    const snapshot = {
      forwardedProps: { openbotRun: "signed" },
    } as unknown as ApprovalContinuation;
    const tasks: string[] = [];
    const make = (said: typeof colleagueSaid) =>
      createHopRelay({
        queue: {
          offer: async (item: { payload: { task: string } }) => {
            tasks.push(item.payload.task);
            return "queued";
          },
        } as never,
        database,
        readRun: () => run,
        askerOf: async () => irisId,
        colleagueSaid: said,
      });
    await make(colleagueSaid)({
      snapshot,
      approvalId: "ap-9",
      answer: "Done.",
    });
    await make((async () => {
      throw new Error("down");
    }) as never)({ snapshot, approvalId: "ap-10", answer: "Done." });
    expect(tasks[0]).toContain(
      "Do not repeat them. Write one line that points to that message",
    );
    expect(tasks[1]).toContain("Give the person the outcome.");
  });
});
