import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import {
  configureBotLifecycle,
  createBotLifecycleStore,
  resetBotLifecycleForTests,
} from "../src/agents/lifecycle";
import {
  approvalResumeRefusal,
  PAUSED_BEFORE_RUN_REFUSAL,
} from "../src/approvals/resume-sweep";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import type { ApprovalAction } from "../src/approvals/types";
import { createDatabase } from "../src/db/client";
import { agents, approvalRequests, users } from "../src/db/schema";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D227: a card answered while the person's work is paused. The REAL approval service resumes the answered request with
 * the REAL refusal hook the resume sweep uses; the executor and the conversation are spies. The approved action must not
 * run while paused, and lifting the pause must not run it afterwards either (the request is finished).
 */
const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const ada = `tbc-ap-ada-${suite}`;
const bob = `tbc-ap-bob-${suite}`;
const bot = `tbc-ap-bot-${suite}`;
const lifecycle = createBotLifecycleStore(database);
const approvals = createApprovalStore(database);
const service = createApprovalService(approvals);
const ids: string[] = [];

beforeAll(async () => {
  configureBotLifecycle({ database });
  await database.insert(users).values([
    { id: ada, email: `${ada}@example.test` },
    { id: bob, email: `${bob}@example.test` },
  ]);
  await database
    .insert(agents)
    .values({ id: bot, name: "Test", type: "built_in", configuration: {} });
});
afterAll(async () => {
  await database
    .delete(approvalRequests)
    .where(inArray(approvalRequests.id, ids));
  await database.delete(users).where(inArray(users.id, [ada, bob]));
  await database.delete(agents).where(eq(agents.id, bot));
  resetBotLifecycleForTests();
  await database.$client.close();
});

async function answeredCard(owner: string, tag: string) {
  const id = `${suite}-${tag}`;
  ids.push(id);
  const action = {
    botId: bot,
    actorId: owner,
    toolRef: "mcp__mail__send",
    effect: "send",
    scope: "account",
    args: {},
    runId: `run-${tag}`,
    threadId: `thread-${tag}`,
    toolCallId: `call-${tag}`,
    actionDigest: `digest-${tag}`,
    continuation: { threadId: `thread-${tag}`, messages: [] },
  } as unknown as ApprovalAction;
  await database.insert(approvalRequests).values({
    id,
    ownerUserId: owner,
    runId: action.runId,
    toolCallId: action.toolCallId,
    actionDigest: action.actionDigest,
    action: action as never,
    status: "approved",
    decision: "allow_once",
    decidedAt: new Date(),
  });
  return { id, action };
}

function spies() {
  const calls = { executed: 0, continued: 0 };
  return {
    calls,
    dependencies: {
      refusal: approvalResumeRefusal,
      validate: async (action: ApprovalAction) => action,
      execute: async () => {
        calls.executed += 1;
        return "sent";
      },
      continue: async () => {
        calls.continued += 1;
      },
    },
  };
}

describe("an approval answered during the pause (D227)", () => {
  test("control: with no pause the approved action runs once", async () => {
    const { id } = await answeredCard(ada, "free");
    const { calls, dependencies } = spies();
    await service.resume(ada, id, dependencies as never);
    expect(calls.executed).toBe(1);
  });

  test("while Ada's work is paused her approved action does not run, the request is finished, and Bob's card still runs", async () => {
    const { id } = await answeredCard(ada, "paused");
    const bobs = await answeredCard(bob, "bob");
    await lifecycle.pauseAll(ada);

    const { calls, dependencies } = spies();
    await service.resume(ada, id, dependencies as never);
    expect(calls.executed).toBe(0);
    const saved = await approvals.get(ada, id);
    expect(saved.result?.error).toBe(PAUSED_BEFORE_RUN_REFUSAL);
    expect(saved.status).toBe("completed");

    const other = spies();
    await service.resume(bob, bobs.id, other.dependencies as never);
    expect(other.calls.executed).toBe(1);

    // Lifting the pause does not run it silently: the same card, resumed again, still does nothing.
    await lifecycle.resumeAll(ada);
    await service.resume(ada, id, dependencies as never);
    expect(calls.executed).toBe(0);
    expect((await approvals.get(ada, id)).result?.error).toBe(
      PAUSED_BEFORE_RUN_REFUSAL,
    );
  });

  test("a card of one Bot paused on its own is refused the same way", async () => {
    const { id } = await answeredCard(ada, "bot-paused");
    await lifecycle.pause(ada, bot);
    const { calls, dependencies } = spies();
    await service.resume(ada, id, dependencies as never);
    expect(calls.executed).toBe(0);
    await lifecycle.resume(ada, bot);
  });
});
