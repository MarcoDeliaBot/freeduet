import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createHash, randomUUID } from "node:crypto";
import type { ApprovalContinuation } from "@openbot/toolkit/continuation";
import { and, eq, inArray } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { createApprovalRoutes } from "../src/approvals/routes";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import type { AppVariables } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import { users } from "../src/db/schema";
import { workItems } from "../src/db/schema/work";
import { interruptIdForApproval } from "../src/delivery/opentag";
import {
  handleOpenTagRun,
  type OpenTagAgentDeps,
} from "../src/delivery/opentag-agent";
import { buildTaskReport } from "../src/openduet/task-report";
import { createPrivateShareCheck } from "../src/proactive/private-share";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D437 (docs/M1_PLAN.md section 368): no answer that carries an approval request holds its digest, the
 * private-share check's hash of the unmasked text, an internal field, or a value that is masked. With
 * either hash beside the masked arguments a short secret could be found by guessing.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const owner = `user_apa_${suite}`;
const approvals = createApprovalStore(database);
const service = createApprovalService(approvals);
const PIN = "4821";
const text = `The door code: password=${PIN}`;
const sha = (value: string) => createHash("sha256").update(value).digest("hex");

const context = (): ApprovalContinuation => ({
  runId: randomUUID(),
  threadId: `thread-${suite}`,
  toolCallId: randomUUID(),
  toolName: "tool",
  args: {},
  messages: [],
  state: {},
  context: [],
  forwardedProps: {},
});

/** The two kinds of request: a private share (it holds `contentDigest`) and a gate card. */
beforeAll(async () => {
  await database.insert(users).values({
    id: owner,
    email: `${owner}@apa.test`,
    name: owner,
    emailVerified: false,
  });
  await service.setPreferences(owner, { enabled: true, autoReview: false });
  await createPrivateShareCheck({ approvals })({
    ownerUserId: owner,
    botId: "bot",
    audience: {
      kind: "external",
      id: "sam@example.test",
      recipientUserIds: [],
    },
    content: text,
    message: { alsoSent: { apiToken: PIN } },
    origin: { kind: "unknown" },
    continuation: context(),
  });
  await service
    .gate({
      actorId: owner,
      botId: "bot",
      toolRef: "mcp/crm/update_contact",
      effect: "write",
      scope: "crm",
      args: { password: PIN, note: text },
      target: { url: `https://crm.example.test/?token=${PIN}` },
      continuation: context(),
    })
    .catch(() => undefined);
});

afterAll(async () => {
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

/** Every secret-bearing or internal value the two stored requests hold. */
async function forbidden() {
  const rows = await approvals.list(owner);
  expect(rows).toHaveLength(2);
  return [
    PIN,
    sha(text),
    ...rows.flatMap((row) => [row.action.actionDigest, row.action.runId]),
  ];
}

async function expectClean(
  answer: string,
  keys = ["actionDigest", "contentDigest", "ownerUserId", "runId"],
) {
  for (const value of await forbidden()) expect(answer).not.toContain(value);
  for (const key of keys) expect(answer).not.toContain(key);
}

describe("no answer carries the digest or an unmasked value", () => {
  test("GET /api/approvals, with every field it does send named", async () => {
    const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
      c,
      next,
    ) => {
      c.set("actor", { id: owner, role: "user" } as never);
      await next();
    };
    const app = new Hono().route(
      "/api/approvals",
      createApprovalRoutes(service, requireUser),
    );
    const response = await app.request("/api/approvals");
    const body = (await response.json()) as {
      requests: Record<string, unknown>[];
    };
    expect(body.requests).toHaveLength(2);
    await expectClean(JSON.stringify(body.requests));
    for (const request of body.requests) {
      expect(Object.keys(request).sort()).toEqual([
        "action",
        "completedAt",
        "createdAt",
        "decidedAt",
        "decision",
        "id",
        "result",
        "status",
      ]);
      // What the card draws is still there.
      expect(request.action).toMatchObject({
        botId: "bot",
        threadId: `thread-${suite}`,
      });
    }
    expect(JSON.stringify(body.requests)).toContain("The door code");
  });

  test("a task's report", async () => {
    const rows = await approvals.list(owner);
    const report = buildTaskReport({
      task: { id: "task", status: "ready_for_review" },
      messages: [{ id: "m", role: "user", content: "Do it." }],
      approvals: rows.map((row) => ({
        id: row.id,
        toolCallId: row.action.toolCallId,
        status: "completed",
        decision: "allow_once",
        createdAt: new Date(),
        decidedAt: new Date(),
        completedAt: new Date(),
        action: row.action,
      })),
      firstTurnEndedAt: null,
      resumedEndedAt: new Map(),
      lastMessageAt: null,
    });
    const decisions = report.entries.filter((e) => e.kind === "decision");
    expect(decisions).toHaveLength(2);
    await expectClean(JSON.stringify(decisions));
  });

  test("the card sent to a chat channel", async () => {
    for (const row of await approvals.list(owner)) {
      const binding = {
        id: "b",
        ownerUserId: owner,
        channelId: "c",
        agentId: "bot",
        threadId: row.action.threadId,
      };
      const deps = {
        opentag: { authenticates: () => true },
        router: {
          converse: async () => ({
            kind: "replied",
            binding,
            inboxId: "i",
            replyText: "",
            extras: { approvals: [row.id], questions: [] },
          }),
          notify: async () => undefined,
        },
        store: {
          findBinding: async () => binding,
          botIdentity: async () => ({ name: "Bot" }),
        },
        scopeFor: async () => ({ ...binding }),
        approvals: {
          store: approvals,
          inbox: async () => ({ questions: [] }),
        },
      } as unknown as OpenTagAgentDeps;
      const response = await handleOpenTagRun(
        deps,
        new Request("http://openbot.test/opentag", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            threadId: row.action.threadId,
            runId: randomUUID(),
            messages: [{ id: "u", role: "user", content: "Do it." }],
            context: [
              {
                description: "openbot.sender",
                value: JSON.stringify({
                  user: "slack:T1:U1",
                  conversation: { id: "D1", kind: "im" },
                  mentioned: false,
                }),
              },
            ],
            tools: [],
            state: {},
            forwardedProps: {},
          }),
        }),
      );
      const stream = await response.text();
      expect(stream).toContain(interruptIdForApproval(row.id));
      // The stream names its own run; the card still carries none of the record's internals.
      await expectClean(stream.replaceAll(row.action.threadId, ""), [
        "actionDigest",
        "contentDigest",
        "ownerUserId",
      ]);
    }
  });
});
