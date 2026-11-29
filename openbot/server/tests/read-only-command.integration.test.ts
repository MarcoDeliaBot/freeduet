import { afterAll, beforeAll, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import {
  configureBotLifecycle,
  createBotLifecycleStore,
  resetBotLifecycleForTests,
} from "../src/agents/lifecycle";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import {
  type ApprovalCandidate,
  withApprovalContext,
} from "../src/approvals/types";
import { createDatabase } from "../src/db/client";
import { agents, approvalRequests, auditEvents, users } from "../src/db/schema";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D243: the REAL approval service and store, a reviewer that answers 503 (the live case of 29 November 2026), the real
 * pause switch (D227) and the real audit trail. A read-only command in the member's own workspace runs with no card and
 * leaves a row saying why; anything the list does not prove goes to a card; a pause stops the list.
 */
const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const owner = `ro-owner-${suite}`;
const bot = `ro-bot-${suite}`;
const store = createApprovalStore(database);
const lifecycle = createBotLifecycleStore(database);
const service = createApprovalService(store, undefined, undefined, {
  review: async () => {
    throw new Error("router model answered 503");
  },
});
const LIVE =
  "cd /workspace && ls -la out/ && wc -c out/labirinto-pastello.html";

beforeAll(async () => {
  configureBotLifecycle({ database });
  await database
    .insert(users)
    .values({ id: owner, email: `${owner}@example.test` });
  await database
    .insert(agents)
    .values({ id: bot, name: "Kai", type: "built_in", configuration: {} });
  // The default of a new person: auto-review on, so the reviewer is in the way of every command.
  await service.setPreferences(owner, { autoReview: true });
});
afterAll(async () => {
  const requests = await store.list(owner);
  await database
    .delete(approvalRequests)
    .where(
      inArray(
        approvalRequests.id,
        requests.map((request) => request.id),
      ),
    );
  await database.delete(users).where(eq(users.id, owner));
  await database.delete(agents).where(eq(agents.id, bot));
  resetBotLifecycleForTests();
  await database.$client.close();
});

function command(text: string): ApprovalCandidate & {
  continuation: NonNullable<ApprovalCandidate["continuation"]>;
} {
  const toolCallId = randomUUID();
  const args = { command: text };
  return {
    actorId: owner,
    botId: bot,
    toolRef: "computer_run_command",
    effect: "write",
    scope: "workspace",
    args,
    continuation: {
      runId: randomUUID(),
      threadId: `${suite}-thread-${toolCallId}`,
      toolCallId,
      toolName: "computer_run_command",
      args,
      messages: [{ id: "u1", role: "user", content: "Show me the output" }],
      state: {},
      context: [],
      forwardedProps: {},
      initiator: { kind: "person" },
    },
  };
}
const gate = (candidate: ReturnType<typeof command>) =>
  withApprovalContext(candidate.continuation, () => service.gate(candidate));
const suspends = (promise: Promise<unknown>) =>
  promise.then(
    () => false,
    (error: unknown) => error instanceof HeadlessToolSuspension,
  );

test("the live command runs with the reviewer unreachable, opens no card, and the audit row says why", async () => {
  const before = (await store.list(owner)).length;
  await expect(gate(command(LIVE))).resolves.toBeUndefined();
  expect((await store.list(owner)).length).toBe(before);
  const rows = await database
    .select()
    .from(auditEvents)
    .where(
      and(
        eq(auditEvents.actorUserId, owner),
        eq(auditEvents.eventType, "approval.evaluated"),
      ),
    );
  expect(rows).toContainEqual(
    expect.objectContaining({
      payload: expect.objectContaining({
        tool: "computer_run_command",
        scope: "workspace",
        outcome: expect.objectContaining({
          behaviour: "allow",
          source: "read_only_command",
          reason: "read-only command",
        }),
      }),
    }),
  );
});

test("a command the list does not prove still asks, with the reviewer down", async () => {
  for (const text of [
    "ls; rm -rf x",
    "cat a > b",
    "find . -delete",
    "ls $(whoami)",
    "cat ~/.ssh/id_rsa",
    "ls | xargs rm",
    "echo x >> f",
    "cat .env",
  ])
    expect({ text, asks: await suspends(gate(command(text))) }).toEqual({
      text,
      asks: true,
    });
});

test("a pause stops the list: one member paused on its own, then all of the person's work", async () => {
  await lifecycle.pause(owner, bot);
  expect(await suspends(gate(command("ls")))).toBeTrue();
  await lifecycle.resume(owner, bot);
  await expect(gate(command("ls"))).resolves.toBeUndefined();

  await lifecycle.pauseAll(owner);
  expect(await suspends(gate(command("ls")))).toBeTrue();
  await lifecycle.resumeAll(owner);
  await expect(gate(command("ls"))).resolves.toBeUndefined();
});

test("a run that began in a remote session is still a card (D35 reason), and a routine is no stricter than before", async () => {
  const remote = command("ls");
  remote.continuation.initiator = { kind: "remote" };
  expect(await suspends(gate(remote))).toBeTrue();
  // A routine's command in the member's own workspace was never held to a card by D35; it is judged as before,
  // so a read-only one now runs and one the list does not prove still goes to the reviewer (down here: a card).
  const routine = command("ls");
  routine.continuation.initiator = { kind: "routine", id: `${suite}-routine` };
  await expect(gate(routine)).resolves.toBeUndefined();
  const writing = command("ls; rm -rf x");
  writing.continuation.initiator = { kind: "routine", id: `${suite}-routine` };
  expect(await suspends(gate(writing))).toBeTrue();
});
