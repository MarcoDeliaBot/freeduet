/**
 * D361 (docs/M1_PLAN.md section 298): the gate skips ONE step for FreeDuet's own bookkeeping write, the reviewer
 * model, and only in the person's own turn. Through the real approval service and a real database; the reviewer is a
 * counting stand-in that answers "needs_approval", so a card with no reviewer call can only come from another layer.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { inArray } from "drizzle-orm";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import type { ApprovalCandidate } from "../src/approvals/types";
import type { AuditInitiator } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { approvalRules, approvalTeamRules, users } from "../src/db/schema";
import { checkpointPath } from "../src/freeduet/whiteboard-checkpoint";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `d361-${randomUUID()}`;
const owner = `${prefix}-owner`;
const admin = `${prefix}-admin`;
const store = createApprovalStore(database);
const teamRuleIds: string[] = [];

let reviewerCalls = 0;
const service = createApprovalService(store, undefined, undefined, {
  review: async () => {
    reviewerCalls += 1;
    return JSON.stringify({
      verdict: "needs_approval",
      preApproved: false,
      safety: "none",
      reason: "writes a note the person did not ask for",
    });
  },
});

beforeAll(async () => {
  await database.insert(users).values([
    { id: owner, email: `${owner}@example.test` },
    { id: admin, email: `${admin}@example.test` },
  ]);
  await service.setPreferences(owner, { enabled: false, autoReview: true });
});
afterAll(async () => {
  if (teamRuleIds.length)
    await database
      .delete(approvalTeamRules)
      .where(inArray(approvalTeamRules.id, teamRuleIds));
  await database
    .delete(approvalRules)
    .where(inArray(approvalRules.ownerUserId, [owner]));
  await database.delete(users).where(inArray(users.id, [owner, admin]));
  await database.$client.close();
});

const NOTE = `.ai/notes/20261214120000-hop-${"a".repeat(24)}.json`;
const BOARD = checkpointPath("iris|kai|thread|run");
const person: AuditInitiator = { kind: "person" };
const hopOfPerson: AuditInitiator = {
  kind: "handoff",
  id: "iris",
  origin: { kind: "person" },
};
const remote: AuditInitiator = { kind: "remote" };
const hopOfRemote: AuditInitiator = {
  kind: "handoff",
  id: "iris",
  origin: { kind: "remote" },
};
const routine: AuditInitiator = { kind: "routine", id: "r1" };
const hopOfRoutine: AuditInitiator = {
  kind: "handoff",
  id: "iris",
  origin: { kind: "routine", id: "r1" },
};

function write(
  path: string,
  initiator: AuditInitiator | undefined,
): ApprovalCandidate {
  const toolCallId = randomUUID();
  const args = { path, contents: "{}" };
  return {
    actorId: owner,
    botId: "kai",
    toolRef: "computer_write_file",
    effect: "write",
    scope: path.split("/").slice(0, -1).join("/"),
    args,
    target: { filePath: path },
    continuation: {
      runId: randomUUID(),
      threadId: `${prefix}-t-${toolCallId}`,
      toolCallId,
      toolName: "computer_write_file",
      args,
      messages: [{ id: "m1", role: "user", content: "do the task" }],
      state: {},
      context: [],
      forwardedProps: { openbotRun: "signed" },
      ...(initiator ? { initiator } : {}),
    },
  };
}
const MARK = { bookkeeping: true } as const;
const suspends = (promise: Promise<unknown>) =>
  promise.then(
    () => false,
    (error: unknown) => error instanceof HeadlessToolSuspension,
  );

describe("the reviewer step is skipped for a bookkeeping write, and nothing else", () => {
  test("a person's own turn, a note and a checkpoint: the reviewer is not called and there is no card", async () => {
    for (const initiator of [person, hopOfPerson])
      for (const path of [NOTE, BOARD]) {
        reviewerCalls = 0;
        await expect(
          service.gate(write(path, initiator), MARK),
        ).resolves.toBeUndefined();
        expect(reviewerCalls).toBe(0);
      }
  });

  test("a member's own write to the same paths (no mark) is still reviewed, and the review is a card", async () => {
    for (const path of [NOTE, BOARD]) {
      reviewerCalls = 0;
      expect(await suspends(service.gate(write(path, hopOfPerson)))).toBe(true);
      expect(reviewerCalls).toBe(1);
    }
  });

  test("a mark on the candidate or in the arguments is not read", async () => {
    reviewerCalls = 0;
    const candidate = {
      ...write(NOTE, hopOfPerson),
      bookkeeping: true,
      internal: MARK,
    } as ApprovalCandidate;
    (candidate.args as Record<string, unknown>).bookkeeping = true;
    expect(await suspends(service.gate(candidate))).toBe(true);
    expect(reviewerCalls).toBe(1);
  });

  test("a remote session's checkpoint and note still ask, marked or not", async () => {
    for (const initiator of [remote, hopOfRemote])
      for (const path of [NOTE, BOARD]) {
        expect(await suspends(service.gate(write(path, initiator), MARK))).toBe(
          true,
        );
      }
  });

  test("a routine's checkpoint is still judged by the reviewer, so it asks as before", async () => {
    for (const initiator of [routine, hopOfRoutine, undefined]) {
      reviewerCalls = 0;
      expect(await suspends(service.gate(write(BOARD, initiator), MARK))).toBe(
        true,
      );
      expect(reviewerCalls).toBe(1);
    }
  });

  test("a team rule that asks for file writes still asks for a bookkeeping write", async () => {
    const rule = await service.createTeamRule(admin, {
      botId: "*",
      toolRef: "computer_write_file",
      effect: "write",
      scope: "*",
      behaviour: "ask",
    });
    teamRuleIds.push(rule.id);
    for (const path of [NOTE, BOARD])
      expect(await suspends(service.gate(write(path, hopOfPerson), MARK))).toBe(
        true,
      );
    await service.revokeTeamRule(admin, rule.id);
  });

  test("the person's default 'ask before making changes' still asks", async () => {
    await service.setPreferences(owner, { enabled: true, autoReview: true });
    reviewerCalls = 0;
    expect(await suspends(service.gate(write(NOTE, person), MARK))).toBe(true);
    expect(reviewerCalls).toBe(0);
    await service.setPreferences(owner, { enabled: false, autoReview: true });
  });
});
