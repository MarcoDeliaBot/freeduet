/**
 * FreeDuet, D412 (docs/M1_PLAN.md section 347) through the REAL approval service, store and Full access, on a real
 * database. "The command runs" is `gate` returning with no permit; a card is the headless suspension it throws and
 * the request it leaves waiting.
 */
import { afterAll, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { eq } from "drizzle-orm";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import {
  type ApprovalCandidate,
  withApprovalContext,
} from "../src/approvals/types";
import { type AuditInitiator, createAuditStore } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { approvalRequests, users } from "../src/db/schema";
import { createFullAccess } from "../src/freeduet/full-access";
import { PUBLISH_COMMAND_REASON } from "../src/freeduet/publish-commands";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const owner = `pub-${suite}`;
const PLAIN = `pub-plain-${suite}`;
const FULL = `pub-full-${suite}`;
const NO_PAYMENTS = `pub-np-${suite}`;
const store = createApprovalStore(database);
const fullAccess = createFullAccess({
  database,
  known: async () => true,
  handedRequest: async () => null,
  audit: createAuditStore(database),
});
const service = createApprovalService(store, undefined, undefined, {
  fullAccess,
  review: async () =>
    JSON.stringify({
      verdict: "proceed",
      preApproved: true,
      safety: "none",
      reason: "stub",
    }),
});

await database
  .insert(users)
  .values({ id: owner, email: `${owner}@example.test` });
await service.setPreferences(owner, { enabled: false, autoReview: true });
await fullAccess.set(owner, FULL, true);
await fullAccess.set(owner, NO_PAYMENTS, true, "no_payments");

afterAll(async () => {
  await database
    .delete(approvalRequests)
    .where(eq(approvalRequests.ownerUserId, owner));
  await database.delete(users).where(eq(users.id, owner));
  await database.$client.close();
});

/** "runs", or the reason and source of the card the gate opened. */
async function attempt(
  botId: string,
  text: string,
  initiator?: AuditInitiator,
): Promise<string> {
  const toolCallId = randomUUID();
  const args = { command: text };
  const candidate: ApprovalCandidate = {
    actorId: owner,
    botId,
    toolRef: "computer_run_command",
    effect: "write",
    scope: "workspace",
    args,
  };
  try {
    await withApprovalContext(
      {
        runId: randomUUID(),
        threadId: `pub-thread-${toolCallId}`,
        toolCallId,
        toolName: "computer_run_command",
        args,
        messages: [],
        ...(initiator ? { initiator } : {}),
      } as never,
      () => service.gate(candidate),
    );
    return "runs";
  } catch (error) {
    if (!(error instanceof HeadlessToolSuspension)) throw error;
    const [request] = (await store.list(owner)).filter(
      (entry) => entry.action.continuation?.toolCallId === toolCallId,
    );
    return `${request?.action.policy?.source}: ${request?.action.policy?.reason}`;
  }
}

const HELD = `always_ask: ${PUBLISH_COMMAND_REASON}`;

test("a person's chat: a publish is a card, a read-only subcommand and a build run", async () => {
  expect(await attempt(PLAIN, "npx wrangler deploy")).toBe(HELD);
  expect(await attempt(PLAIN, "npx wrangler whoami")).toBe("runs");
  expect(await attempt(PLAIN, "npm run build")).toBe("runs");
});

test.each([
  ["a routine", { kind: "routine", id: "r1" }],
  ["a trigger", { kind: "responsibility", id: "t1" }],
  [
    "a hop from a routine",
    { kind: "handoff", id: "iris", origin: { kind: "routine", id: "r1" } },
  ],
] as [string, AuditInitiator][])("%s: a card", async (_name, initiator) => {
  expect(await attempt(PLAIN, "vercel --prod", initiator)).toBe(HELD);
  // Full access is never in force in a run nobody watches.
  expect(await attempt(FULL, "vercel --prod", initiator)).toBe(HELD);
});

test("Full access, in both settings, publishes in the person's own turn", async () => {
  expect(await attempt(FULL, "vercel --prod")).toBe("runs");
  expect(await attempt(NO_PAYMENTS, "vercel --prod")).toBe("runs");
});
