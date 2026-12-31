import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import {
  type ApprovalContinuation,
  withApprovalContext,
} from "@openbot/toolkit/continuation";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { eq, inArray } from "drizzle-orm";
import { DESTRUCTIVE_REASON } from "../src/approvals/policy";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import { ApprovalNeedsConversationError } from "../src/approvals/types";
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

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const owner = `user_dm_${suite}`;
const PLAIN = `agent_dm_plain_${suite}`;
const FULL = `agent_dm_full_${suite}`;
const NO_PAYMENTS = `agent_dm_nopay_${suite}`;
const bots = [PLAIN, FULL, NO_PAYMENTS];
const SERVER = `dm-crm-${suite}`;
const ARCADE_APP = `dmapp${suite}`;
const ARCADE = `arcade-${ARCADE_APP}`;
const MARKED = `${SERVER}/update_record`;
const UNMARKED = `${SERVER}/add_note`;
const READ = `${SERVER}/get_record`;
const ARCADE_WRITE = `${ARCADE}/update_record`;
const ROUTINE_ID = `routine_dm_${suite}`;
const policy: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };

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
    [MARKED, UNMARKED].map((ref) => ({ ref, name: ref, description: "x" })),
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
const options = {
  database,
  auditStore: audit,
  credentials: createCredentialStore(database),
  encryptionKey: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
  policy: () => policy,
  approvalGate: (candidate: Parameters<typeof service.gate>[0]) =>
    service.gate(candidate),
  callVendor: async (_connection: unknown, toolName: string) => {
    reached.push(toolName);
    return { text: "done", isError: false, truncated: false };
  },
};
const store = createPluginStore({ ...options, brokerProvider: "composio" });
const arcadeStore = createPluginStore({ ...options, brokerProvider: "arcade" });

const PERSON_TURN = undefined;
const ROUTINE_RUN: AuditInitiator = { kind: "routine", id: ROUTINE_ID };

function inTurn<T>(
  initiator: AuditInitiator | undefined,
  run: () => Promise<T>,
  ids: { runId: string; threadId: string; toolCallId: string } = {
    runId: randomUUID(),
    threadId: `thread-${randomUUID()}`,
    toolCallId: randomUUID(),
  },
) {
  const context: ApprovalContinuation = {
    ...ids,
    toolName: "tool",
    args: {},
    messages: [],
    state: {},
    context: [],
    forwardedProps: {},
    ...(initiator ? { initiator } : {}),
  };
  return withApprovalContext(context, run);
}

const call = (
  botId: string,
  ref: string,
  args: Record<string, unknown> = { id: "r1", note: "Called back" },
  initiator?: AuditInitiator,
) =>
  (ref.startsWith(ARCADE) ? arcadeStore : store).callTool({
    ref,
    args,
    botId,
    actorId: owner,
    ...(initiator ? { initiator } : {}),
  });

const pending = async () =>
  (await approvals.list(owner)).filter((row) => row.status === "pending");

async function reset() {
  reached.length = 0;
  for (const row of await pending())
    await approvals.decide(owner, row.id, "deny");
}

/** "ran" when the vendor was reached with no card, else the source of the one card. */
async function outcomeOf(
  botId: string,
  ref: string,
  initiator: AuditInitiator | undefined = PERSON_TURN,
  args?: Record<string, unknown>,
) {
  await reset();
  const held = await inTurn(initiator, () =>
    call(botId, ref, args, initiator),
  ).then(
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

beforeAll(async () => {
  await database.insert(users).values({
    id: owner,
    email: `${owner}@dm.test`,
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
  await database.insert(mcpServers).values([
    {
      id: SERVER,
      title: SERVER,
      vendor: "Test",
      url: "https://crm.example.test/mcp",
      provenance: "custom",
    },
    {
      id: ARCADE,
      title: ARCADE,
      vendor: "Test",
      url: `arcade://${ARCADE_APP}`,
      provenance: "arcade",
      accountMode: "personal",
    },
  ]);
  await database.insert(brokeredConnections).values({
    provider: "arcade",
    app: ARCADE_APP,
    holder: "person",
    userId: owner,
    vendorUserId: `vendor_dm_${suite}`,
    verified: true,
  });
  const tool = (
    serverId: string,
    name: string,
    effect: "read" | "write",
    destructive: boolean,
  ) => ({
    serverId,
    name,
    description: name,
    inputSchema: { type: "object", properties: {} },
    effect,
    destructive,
  });
  await database.insert(mcpTools).values([
    tool(SERVER, "update_record", "write", true),
    tool(SERVER, "add_note", "write", false),
    tool(SERVER, "get_record", "read", false),
    // What Arcade's listing stores for an action it says nothing about.
    tool(ARCADE, "update_record", "write", true),
  ]);
  for (const botId of bots)
    for (const ref of [MARKED, UNMARKED, READ, ARCADE_WRITE]) {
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
    tools: [MARKED, UNMARKED],
  });
});

afterAll(async () => {
  await reset();
  await database
    .delete(pluginGrants)
    .where(inArray(pluginGrants.agentId, bots));
  await database
    .delete(brokeredConnections)
    .where(eq(brokeredConnections.app, ARCADE_APP));
  await database
    .delete(mcpServers)
    .where(inArray(mcpServers.id, [SERVER, ARCADE]));
  await database.delete(agents).where(inArray(agents.id, bots));
  await database.delete(users).where(eq(users.id, owner));
  await database.$client.close();
});

const settings = [
  ["a saved Always allow", PLAIN],
  ["Full access", FULL],
  ["Full access without payments", NO_PAYMENTS],
] as const;

describe("D432: a tool its app marks destructive asks every time", () => {
  for (const [name, botId] of settings)
    test(`it asks under ${name}, and the card says why`, async () => {
      expect(await outcomeOf(botId, MARKED)).toBe("ask/always_ask");
      expect((await pending())[0]?.action.policy?.reason).toBe(
        DESTRUCTIVE_REASON,
      );
    });

  test("allowed once, it runs once, and the next call asks again", async () => {
    await reset();
    const ids = {
      runId: randomUUID(),
      threadId: `thread-${randomUUID()}`,
      toolCallId: randomUUID(),
    };
    await expect(
      inTurn(PERSON_TURN, () => call(FULL, MARKED), ids),
    ).rejects.toBeInstanceOf(HeadlessToolSuspension);
    const [card] = await pending();
    await approvals.decide(owner, card?.id as string, "allow_once");
    const done = await inTurn(PERSON_TURN, () => call(FULL, MARKED), ids);
    expect(done.isError).toBe(false);
    expect(reached).toEqual(["update_record"]);
    expect(await outcomeOf(FULL, MARKED)).toBe("ask/always_ask");
  });

  test("a routine the person let act without asking still asks for it", async () => {
    expect(await outcomeOf(PLAIN, MARKED, ROUTINE_RUN)).toBe("ask/always_ask");
  });

  test("with no conversation to ask in, nothing is carried out", async () => {
    await reset();
    await expect(call(FULL, MARKED)).rejects.toBeInstanceOf(
      ApprovalNeedsConversationError,
    );
    expect(reached).toHaveLength(0);
  });
});

describe("unchanged", () => {
  for (const [name, botId] of settings)
    test(`an unmarked write and a read run under ${name}`, async () => {
      expect(await outcomeOf(botId, UNMARKED)).toBe("ran");
      expect(await outcomeOf(botId, READ)).toBe("ran");
    });

  test("an unmarked write by the routine let act without asking runs", async () => {
    expect(await outcomeOf(PLAIN, UNMARKED, ROUTINE_RUN)).toBe("ran");
  });

  test("a payment still goes to the person: the hand-off wins over the card", async () => {
    expect(
      await outcomeOf(PLAIN, MARKED, PERSON_TURN, {
        id: "r1",
        note: "Pay the invoice and transfer the money",
      }),
    ).toMatch(/^hand_off\//);
  });

  // Not unchanged, and written down (section 363): plain Full access used to run this one.
  test("under plain Full access a marked tool with payment words is handed to the person", async () => {
    const args = { id: "r1", note: "Pay the invoice and transfer the money" };
    expect(await outcomeOf(FULL, MARKED, PERSON_TURN, args)).toMatch(
      /^hand_off\//,
    );
    expect(await outcomeOf(FULL, UNMARKED, PERSON_TURN, args)).toBe("ran");
  });

  for (const [name, botId] of settings)
    test(`Arcade's assumed mark does not turn a write into a card under ${name}`, async () => {
      expect(await outcomeOf(botId, ARCADE_WRITE)).toBe("ran");
    });
});
