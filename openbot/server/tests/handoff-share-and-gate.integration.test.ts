import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import {
  type ApprovalContinuation,
  withApprovalContext,
} from "@openbot/toolkit/continuation";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { and, eq, inArray } from "drizzle-orm";
import type { RunAssertion } from "../src/agents/callback-token";
import { createHandoffDesk } from "../src/agents/handoff";
import { createCoordinationTools } from "../src/agents/handoff-tool";
import { createApprovedActionExecutor } from "../src/approvals/execute";
import {
  type ApprovalResumeDependencies,
  createApprovalService,
} from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import { type AuditInitiator, createAuditStore } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { users } from "../src/db/schema";
import { workItems } from "../src/db/schema/work";
import {
  createPrivateShareCheck,
  PRIVATE_SHARE_TOOL_REF,
} from "../src/proactive/private-share";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D437 (docs/M1_PLAN.md section 368): a hand-off to another person's Bot that an "ask" rule also holds is
 * asked both questions and goes out once. Real coordination tool, approval service, share check,
 * `service.resume` and approved-action executor. "Sent" is `sent`: what reached the hand-off desk.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const owner = `user_hsg_${suite}`;
const BOT = `agent_hsg_${suite}`;
const approvals = createApprovalStore(database);
const service = createApprovalService(approvals, undefined, undefined, {
  review: async () =>
    JSON.stringify({
      verdict: "proceed",
      preApproved: true,
      safety: "none",
      reason: "Test reviewer.",
    }),
});

const sent: string[] = [];
/** Whose Bot the target is, or null for one of the owner's own. */
let reader: string | null = "user_somebody_else";
const coordination = createCoordinationTools({
  desk: {
    send: async (input: { envelope: { task: string } }) => {
      sent.push(input.envelope.task);
      return { ok: true, toName: "Rex" };
    },
  } as never,
  caps: { maxDepth: 3, maxPerRun: 5 } as never,
  botsReachableFrom: async () => ["rex"],
  route: {} as never,
  auditStore: createAuditStore(database),
  authoriseRun: async () => true,
  approvalGate: (candidate) => service.gate(candidate),
  privateShare: {
    check: createPrivateShareCheck({ approvals }),
    audienceFor: async () =>
      reader
        ? {
            kind: "handoff",
            id: reader,
            recipientUserIds: [reader],
            label: "Rex",
          }
        : null,
  },
});
const executor = createApprovedActionExecutor({
  sourceFor: async () => ({}),
  gate: (candidate) => service.gate(candidate),
  computerTools: async () => [],
  hostTools: () => [],
  callTool: async () => {
    throw new Error("Not a connector call.");
  },
  credentialActorFor: async (actorId) => actorId,
  coordinationCall: (input) => coordination.call(input),
  answer: (result) => result.text,
  privateShareToolRef: PRIVATE_SHARE_TOOL_REF,
  refusalMarker: "Refused:",
  personInitiator: { kind: "person" },
});

type Talk = { threadId: string; initiator: AuditInitiator; turns: number };
const talk = (initiator: AuditInitiator = { kind: "person" }): Talk => ({
  threadId: `thread-${randomUUID()}`,
  initiator,
  turns: 1,
});

/** One `message_bot` call in a run of its own. */
async function handOff(at: Talk, args: Record<string, unknown>) {
  const run: RunAssertion = {
    actorId: owner,
    botId: BOT,
    runId: randomUUID(),
    threadId: at.threadId,
    depth: 0,
    initiator: at.initiator,
  };
  const context: ApprovalContinuation = {
    runId: run.runId,
    threadId: at.threadId,
    toolCallId: randomUUID(),
    toolName: "message_bot",
    args,
    messages: Array.from({ length: at.turns }, (_, index) => ({
      id: `u${index}`,
      role: "user" as const,
      content: "Ask Rex.",
    })),
    state: {},
    context: [],
    forwardedProps: {},
    initiator: at.initiator,
  };
  try {
    const answered = await withApprovalContext(context, () =>
      coordination.call({ name: "message_bot", args, run }),
    );
    return answered?.text ?? "";
  } catch (error) {
    if (error instanceof HeadlessToolSuspension) return "waiting";
    return `error: ${(error as Error).message}`;
  }
}

const pending = async () =>
  (await approvals.list(owner)).filter((row) => row.status === "pending");
const isShare = (row: { action: { toolRef: string } }) =>
  row.action.toolRef === PRIVATE_SHARE_TOOL_REF;

/**
 * Decides the one waiting card and carries it out as the resume sweep does. After a share card, the Bot
 * makes the same call again inside the continuation, as it is told to. Returns what the Bot heard.
 */
async function answer(
  at: Talk,
  args: Record<string, unknown>,
  decision: "allow_once" | "allow_always" | "deny" = "allow_once",
) {
  const cards = await pending();
  expect(cards).toHaveLength(1);
  const card = cards[0] as NonNullable<(typeof cards)[0]>;
  await approvals.decide(owner, card.id, decision);
  const heard: string[] = [];
  const dependencies: ApprovalResumeDependencies = {
    validate: (action) =>
      service.validateReentry(action, () => executor(action)),
    execute: executor,
    carriedOutByContinuation: (action) =>
      action.toolRef === PRIVATE_SHARE_TOOL_REF,
    continue: async ({ result }) => {
      heard.push(result.content);
      if (isShare(card) && decision !== "deny")
        heard.push(await handOff(at, args));
    },
  };
  await service.resume(owner, card.id, dependencies);
  return heard.join("\n");
}

/** Answers every card with "Allow once" until none waits; which questions were asked, in order. */
async function allowAll(at: Talk, args: Record<string, unknown>) {
  const asked: string[] = [];
  for (let round = 0; round < 4; round++) {
    const [card] = await pending();
    if (!card) break;
    asked.push(isShare(card) ? "share" : "gate");
    await answer(at, args);
  }
  return asked;
}

async function reset() {
  for (const row of await pending())
    await approvals.decide(owner, row.id, "deny");
  sent.length = 0;
  // A reader of its own, so an "Always allow" saved in one case answers for no other.
  reader = `user_else_${randomUUID()}`;
}

const brief = () => ({
  bot: "rex",
  task: `Draft the note ${randomUUID()}`,
  expecting: "Two lines.",
  constraints: "No prices.",
});

beforeAll(async () => {
  await database.insert(users).values({
    id: owner,
    email: `${owner}@hsg.test`,
    name: owner,
    emailVerified: false,
  });
  await service.createRule(owner, {
    behaviour: "ask",
    botId: BOT,
    toolRef: "bot/message_bot",
    effect: "*",
    scope: "*",
  });
});

afterAll(async () => {
  await reset();
  await database.delete(workItems).where(
    and(
      eq(workItems.kind, "approval.resume"),
      inArray(
        workItems.key,
        (await approvals.list(owner)).map((row) => row.id),
      ),
    ),
  );
  await database.delete(users).where(eq(users.id, owner));
  await database.$client.close();
});

describe("a hand-off to another person's Bot that an ask rule holds", () => {
  for (const [name, initiator] of [
    ["the person's own turn", { kind: "person" }],
    ["a routine's run", { kind: "routine", id: "routine-hsg" }],
  ] as const)
    test(`${name}: both questions are asked, share first, and it goes out once`, async () => {
      await reset();
      const at = talk(initiator);
      const args = brief();
      expect(await handOff(at, args)).not.toContain("Handed");
      expect(sent).toHaveLength(0);
      expect(await allowAll(at, args)).toEqual(["share", "gate"]);
      expect(sent).toEqual([args.task]);
    });

  test("Always allow on the share card still asks the rule's question, once", async () => {
    await reset();
    const at = talk();
    const args = brief();
    await handOff(at, args);
    await answer(at, args, "allow_always");
    expect(sent).toHaveLength(0);
    expect(await allowAll(at, args)).toEqual(["gate"]);
    expect(sent).toEqual([args.task]);
  });

  test("a no to the share question sends nothing and asks nothing more", async () => {
    await reset();
    const at = talk();
    const args = brief();
    await handOff(at, args);
    await answer(at, args, "deny");
    expect(await pending()).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  test("a no to the second card sends nothing", async () => {
    await reset();
    const at = talk();
    const args = brief();
    await handOff(at, args);
    await answer(at, args);
    await answer(at, args, "deny");
    expect(await pending()).toHaveLength(0);
    expect(sent).toHaveLength(0);
    // Once the person speaks, the share question is asked again, first.
    at.turns += 1;
    await handOff(at, args);
    expect((await pending()).map(isShare)).toEqual([true]);
  });

  test("the same hand-off again does not go without a new question", async () => {
    await reset();
    const at = talk();
    const args = brief();
    await handOff(at, args);
    await allowAll(at, args);
    expect(await handOff(at, args)).toContain("Not sent again");
    at.turns += 1;
    await handOff(at, args);
    expect((await pending()).map(isShare)).toEqual([true]);
    expect(sent).toHaveLength(1);
  });

  for (const [name, before, after] of [
    ["the Bot has become another person's since the card", null, "user_other"],
    ["the reader has changed since the share was allowed", "user_a", "user_b"],
  ] as const)
    test(`${name}: the card's yes sends nothing`, async () => {
      await reset();
      reader = before;
      const at = talk();
      const args = brief();
      await handOff(at, args);
      if (before) await answer(at, args);
      expect((await pending()).map(isShare)).toEqual([false]);
      reader = after;
      await answer(at, args);
      expect(sent).toHaveLength(0);
    });

  test("the owner's own Bot is asked the rule's question only, and it goes out once", async () => {
    await reset();
    reader = null;
    const at = talk();
    const args = brief();
    await handOff(at, args);
    expect(await allowAll(at, args)).toEqual(["gate"]);
    expect(sent).toEqual([args.task]);
  });
});

/*
 * The reader is resolved by the name before the gate, and the desk resolves the name again when it
 * sends. The real desk, over a roster that changes while the gate is deciding.
 */
describe("the send is tied to the reader that was checked", () => {
  const roster = (reader: string) => [
    {
      id: "rex",
      name: "Rex",
      ownerUserId: reader,
      hidden: false,
      deletedAt: null,
    },
  ];
  for (const [name, before, after, goes] of [
    ["own Bot, then another person's", owner, "user_later", false],
    ["one person's Bot, then another's", "user_first", "user_later", false],
    ["another person's Bot, then the owner's own", "user_first", owner, false],
    ["unchanged, the owner's own", owner, owner, true],
    ["unchanged, another person's", "user_first", "user_first", true],
  ] as const)
    test(`${name}: ${goes ? "sent" : "nothing is sent"}`, async () => {
      let now = roster(before);
      const offered: unknown[] = [];
      const profiles = { list: async () => now } as never;
      const tools = createCoordinationTools({
        desk: createHandoffDesk({
          queue: {
            offer: async (work: unknown) => {
              offered.push(work);
              return "queued";
            },
          } as never,
          profiles,
          mayAddress: async () => true,
          actorFor: async (id: string) => ({ id, role: "user" }),
          auditStore: createAuditStore(database),
          caps: { maxDepth: 3, maxPerRun: 5 },
        }),
        caps: { maxDepth: 3, maxPerRun: 5 },
        botsReachableFrom: async () => ["rex"],
        route: {} as never,
        auditStore: createAuditStore(database),
        authoriseRun: async () => true,
        // The gate lets it through, and the roster has changed by the time it has.
        approvalGate: async () => {
          now = roster(after);
          return undefined;
        },
        privateShare: {
          check: async () => ({ status: "allowed", reason: "Allowed." }),
          audienceFor: async () => {
            const [found] = now;
            return found && found.ownerUserId !== owner
              ? {
                  kind: "handoff",
                  id: found.ownerUserId,
                  recipientUserIds: [found.ownerUserId],
                  label: found.name,
                }
              : null;
          },
        },
      });
      const answered = await tools.call({
        name: "message_bot",
        args: brief(),
        run: {
          actorId: owner,
          botId: BOT,
          runId: randomUUID(),
          threadId: `thread-${randomUUID()}`,
          depth: 0,
          initiator: { kind: "person" },
        },
      });
      expect(offered).toHaveLength(goes ? 1 : 0);
      expect(answered?.isError).toBe(!goes);
    });
});
