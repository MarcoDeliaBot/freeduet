import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import {
  type ApprovalContinuation,
  withApprovalContext,
} from "@openbot/toolkit/continuation";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { eq, inArray } from "drizzle-orm";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import { type AuditInitiator, createAuditStore } from "../src/audit";
import type { ActionPolicy } from "../src/computer/policy";
import { createCredentialStore } from "../src/credentials";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  brokeredConnections,
  mcpServers,
  mcpTools,
  pluginGrants,
  users,
} from "../src/db/schema";
import { createFullAccess } from "../src/freeduet/full-access";
import { createRoutineAutonomy } from "../src/freeduet/routine-autonomy";
import { createPluginStore } from "../src/plugins/store";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D432 (docs/M1_PLAN.md section 363): a tool its own app marks destructive asks every time, through
 * the REAL plugin store, which is what reads the mark off the stored tool, and the real approval gate.
 * "The vendor" is `reached`: the one function every call that gets past the gates goes through.
 */

/**
 * D438 (docs/M1_PLAN.md section 369): a change that makes something public, or visible to anyone, asks
 * the person every time, through the REAL plugin store and approval gate, on a brokered (Composio) app whose tools
 * carry no destructive mark. "The vendor" is `reached`: what every call that gets past the gates goes through.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const owner = `user_pe_${suite}`;
const PLAIN = `agent_pe_plain_${suite}`;
const FULL = `agent_pe_full_${suite}`;
const NO_PAYMENTS = `agent_pe_nopay_${suite}`;
const bots = [PLAIN, FULL, NO_PAYMENTS];
const APP = `peapp${suite}`;
const policy: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };
const REPO = "GITHUB_UPDATE_REPOSITORY_SETTINGS";
const DRIVE = "GOOGLEDRIVE_ADD_FILE_SHARING_PREFERENCE";
const CALENDAR = "GOOGLECALENDAR_ACL_INSERT";
const CALENDAR_UPDATE = "GOOGLECALENDAR_CALENDARS_UPDATE";
const DOC = "GOOGLEDOCS_UPDATE_DOCUMENT_MARKDOWN";
const POST = "LINKEDIN_CREATE_LINKED_IN_POST";
const READ = "GITHUB_GET_A_REPOSITORY";
const writes = [REPO, DRIVE, CALENDAR, CALENDAR_UPDATE, DOC, POST];

const ROUTINE_ID = `routine_pe_${suite}`;
const ROUTINE_RUN: AuditInitiator = { kind: "routine", id: ROUTINE_ID };

const approvals = createApprovalStore(database);
const audit = createAuditStore(database);
const fullAccess = createFullAccess({
  database,
  known: async () => true,
  audit,
});
const autonomy = createRoutineAutonomy({
  database,
  audit,
  owns: async () => true,
  toolsOf: async () =>
    writes.map((name) => ({
      ref: `${APP}/${name}`,
      name,
      description: "x",
    })),
});
const service = createApprovalService(approvals, undefined, undefined, {
  fullAccess,
  routineAutonomy: autonomy,
  review: async () =>
    JSON.stringify({
      verdict: "proceed",
      preApproved: true,
      safety: "none",
      reason: "Test reviewer.",
    }),
});
const reached: string[] = [];
const shareAsked: string[] = [];
const store = createPluginStore({
  database,
  auditStore: audit,
  credentials: createCredentialStore(database),
  encryptionKey: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
  policy: () => policy,
  brokerProvider: "composio",
  approvalGate: (candidate: Parameters<typeof service.gate>[0]) =>
    service.gate(candidate),
  privateShareCheck: async (request) => {
    shareAsked.push(request.content);
    return { status: "allowed" as const, reason: "Test." };
  },
  callVendor: async (_connection: unknown, toolName: string) => {
    reached.push(toolName);
    return { text: "done", isError: false, truncated: false };
  },
});

const pending = async () =>
  (await approvals.list(owner)).filter((row) => row.status === "pending");

type Ids = { runId: string; threadId: string; toolCallId: string };
const ids = (): Ids => ({
  runId: randomUUID(),
  threadId: `thread-${randomUUID()}`,
  toolCallId: randomUUID(),
});

function call(
  botId: string,
  tool: string,
  args: Record<string, unknown>,
  turn: Ids = ids(),
  initiator?: AuditInitiator,
) {
  const context: ApprovalContinuation = {
    ...turn,
    toolName: "tool",
    args: {},
    messages: [],
    state: {},
    context: [],
    forwardedProps: {},
    ...(initiator ? { initiator } : {}),
  };
  return withApprovalContext(context, () =>
    store.callTool({
      ref: `${APP}/${tool}`,
      args,
      botId,
      actorId: owner,
      ...(initiator ? { initiator } : {}),
    }),
  );
}

async function reset() {
  reached.length = 0;
  for (const row of await pending())
    await approvals.decide(owner, row.id, "deny");
}

/** "ran" when the vendor was reached with no card, else behaviour/source of the one card. */
async function outcomeOf(
  botId: string,
  tool: string,
  args: Record<string, unknown>,
  initiator?: AuditInitiator,
) {
  await reset();
  const held = await call(botId, tool, args, ids(), initiator).then(
    () => false,
    (error: unknown) => {
      if (error instanceof HeadlessToolSuspension) return true;
      throw error;
    },
  );
  if (!held) {
    expect(await pending()).toHaveLength(0);
    expect(reached).toHaveLength(1);
    return "ran";
  }
  expect(reached).toHaveLength(0);
  const cards = await pending();
  expect(cards).toHaveLength(1);
  const card = cards[0]?.action.policy;
  return `${card?.behaviour}/${card?.source}`;
}

const ASKED = "ask/always_ask";

beforeAll(async () => {
  await database.insert(users).values({
    id: owner,
    email: `${owner}@pe.test`,
    name: owner,
    emailVerified: false,
  });
  for (const id of bots) {
    await database
      .insert(agents)
      .values({ id, name: id, type: "remote_ag_ui", configuration: {} });
    await database.insert(agentProfiles).values({
      agentId: id,
      ownerUserId: owner,
      title: "",
      roleDescription: "",
      avatarSeed: id,
      visibility: "private",
    });
  }
  await database.insert(mcpServers).values({
    id: APP,
    title: APP,
    vendor: "Composio",
    url: `composio://${APP}`,
    provenance: "composio",
    authScheme: "OAUTH2",
    accountMode: "personal",
  });
  await database.insert(brokeredConnections).values({
    provider: "composio",
    app: APP,
    holder: "person",
    userId: owner,
    vendorUserId: `vendor_pe_${suite}`,
    verified: true,
  });
  await database.insert(mcpTools).values(
    [...writes, READ].map((name) => ({
      serverId: APP,
      name,
      description: name,
      inputSchema: { type: "object", properties: {} },
      effect: name === READ ? ("read" as const) : ("write" as const),
      destructive: false,
    })),
  );
  for (const botId of bots)
    for (const name of [...writes, READ]) {
      const ref = `${APP}/${name}`;
      await store.grant("mcp", ref, botId, owner);
      // "Always allow", saved for every one of them.
      await service.createRule(owner, {
        behaviour: "allow",
        botId,
        toolRef: ref,
        effect: "*",
        scope: "*",
      });
    }
  await fullAccess.set(owner, FULL, true);
  await fullAccess.set(owner, NO_PAYMENTS, true, "no_payments");
  await service.setPreferences(owner, { enabled: true, autoReview: true });
  await autonomy.set(owner, "routine", ROUTINE_ID, {
    enabled: true,
    tools: writes.map((name) => `${APP}/${name}`),
  });
});

afterAll(async () => {
  for (const row of await pending())
    await approvals.decide(owner, row.id, "deny");
  await database
    .delete(pluginGrants)
    .where(inArray(pluginGrants.agentId, bots));
  await database
    .delete(brokeredConnections)
    .where(eq(brokeredConnections.app, APP));
  await database.delete(mcpServers).where(eq(mcpServers.id, APP));
  await database.delete(agents).where(inArray(agents.id, bots));
  await database.delete(users).where(eq(users.id, owner));
  await database.$client.close();
});

const settings = [
  ["a saved Always allow", PLAIN],
  ["Full access", FULL],
  ["Full access without payments", NO_PAYMENTS],
] as const;

const opened: [string, string, Record<string, unknown>][] = [
  ["a repository, visibility", REPO, { repo: "r", visibility: "public" }],
  ["a repository, private false", REPO, { repo: "r", private: false }],
  ["a repository, isPrivate 'false'", REPO, { repo: "r", isPrivate: "false" }],
  ["a drive file opened to anyone", DRIVE, { file_id: "f", type: "anyone" }],
  ["a calendar's public access rule", CALENDAR, { scope: { type: "default" } }],
  ["a calendar made public", CALENDAR_UPDATE, { visibility: "PUBLIC" }],
];

describe("D438: a change that makes something public asks every time", () => {
  for (const [setting, botId] of settings)
    for (const [name, tool, args] of opened)
      test(`${name}, under ${setting}`, async () => {
        shareAsked.length = 0;
        expect(await outcomeOf(botId, tool, args)).toBe(ASKED);
        expect((await pending())[0]?.action.policy?.reason).toContain(
          "public or visible to anyone",
        );
        // Nothing later in the store stands in: these names are not sends.
        expect(shareAsked).toEqual([]);
      });

  test("a routine let act without asking still asks", async () => {
    expect(await outcomeOf(PLAIN, REPO, { private: false }, ROUTINE_RUN)).toBe(
      ASKED,
    );
  });

  test("allowed once it runs once, Always allow is refused, and the next call asks", async () => {
    await reset();
    const turn = ids();
    const args = { repo: "r", private: false };
    await expect(call(FULL, REPO, args, turn)).rejects.toBeInstanceOf(
      HeadlessToolSuspension,
    );
    const [card] = await pending();
    await expect(
      approvals.decide(owner, card?.id as string, "allow_always"),
    ).rejects.toThrow("Allow it once or refuse it");
    await approvals.decide(owner, card?.id as string, "allow_once");
    const done = await call(FULL, REPO, args, turn);
    expect(done.isError).toBe(false);
    expect(reached).toEqual([REPO]);
    expect(await outcomeOf(FULL, REPO, args)).toBe(ASKED);
  });

  test("the make public words are still a hand-off", async () => {
    expect(
      await outcomeOf(FULL, REPO, { private: false, note: "make public" }),
    ).toBe("hand_off/safety");
  });
});

describe("unchanged", () => {
  const same: [string, string, Record<string, unknown>][] = [
    ["a repository made private", REPO, { visibility: "private" }],
    ["private true", REPO, { private: true }],
    [
      "a document that mentions the words",
      DOC,
      { markdown: "Set visibility: public and private: false for anyone." },
    ],
    [
      "a public social post",
      POST,
      { commentary: "Hello", visibility: "PUBLIC" },
    ],
    ["a read", READ, { visibility: "public" }],
  ];
  for (const [name, tool, args] of same)
    test(`${name} runs under Full access`, async () => {
      expect(await outcomeOf(FULL, tool, args)).toBe("ran");
    });
});
