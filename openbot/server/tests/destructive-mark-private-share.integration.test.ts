import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import type { Message } from "@ag-ui/client";
import {
  type ApprovalContinuation,
  withApprovalContext,
} from "@openbot/toolkit/continuation";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { and, eq, inArray } from "drizzle-orm";
import { createApprovedActionExecutor } from "../src/approvals/execute";
import {
  type ApprovalResumeDependencies,
  createApprovalService,
} from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import { createAuditStore } from "../src/audit";
import type { ActionPolicy } from "../src/computer/policy";
import { createCredentialStore } from "../src/credentials";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  mcpServers,
  mcpTools,
  pluginGrants,
  users,
} from "../src/db/schema";
import { workItems } from "../src/db/schema/work";
import { createPluginStore } from "../src/plugins/store";
import {
  createPrivateShareCheck,
  PRIVATE_SHARE_TOOL_REF,
} from "../src/proactive/private-share";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D432 (docs/M1_PLAN.md section 363): a send that needs both cards, the private-share one and then the
 * gate's, goes out once. Real plugin store, gate, share check, `service.resume` and approved-action
 * executor. "The vendor" is `reached`.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const owner = `user_dms_${suite}`;
const botId = `agent_dms_${suite}`;
const serverId = `dms-chat-${suite}`;
/** Send-named tools: marked destructive, held by an "ask" rule, and let through by an allow rule. */
const MARKED = "delete_message";
const ASKED = "post_message";
const FREE = "send_note_message";
const policy: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };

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
const reached: Record<string, unknown>[] = [];
const store = createPluginStore({
  brokerProvider: "composio",
  database,
  auditStore: createAuditStore(database),
  credentials: createCredentialStore(database),
  encryptionKey: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
  policy: () => policy,
  approvalGate: (candidate) => service.gate(candidate),
  privateShareCheck: createPrivateShareCheck({ approvals }),
  callVendor: async (_connection, _toolName, args) => {
    reached.push(args);
    return { text: "sent", isError: false, truncated: false };
  },
});
const executor = createApprovedActionExecutor({
  sourceFor: async () => ({}),
  gate: (candidate) => service.gate(candidate),
  computerTools: async () => [],
  hostTools: () => [],
  callTool: (input) => store.callTool(input),
  credentialActorFor: async (actorId) => actorId,
  coordinationCall: async () => null,
  answer: (result) => result.text,
  privateShareToolRef: PRIVATE_SHARE_TOOL_REF,
  refusalMarker: "Refused:",
  personInitiator: { kind: "person" },
});

/**
 * Carries out one decision as the resume sweep does, and returns what the Bot is told. `bot` is what the
 * Bot does in the continuation: a share permit lives only while it runs.
 */
async function resume(id: string, bot?: () => Promise<void>) {
  const told: string[] = [];
  const dependencies: ApprovalResumeDependencies = {
    validate: (action) =>
      service.validateReentry(action, () => executor(action)),
    execute: executor,
    carriedOutByContinuation: (action) =>
      action.toolRef === PRIVATE_SHARE_TOOL_REF,
    continue: async ({ result }) => {
      told.push(result.content);
      await bot?.();
    },
  };
  await service.resume(owner, id, dependencies);
  return told.join("\n");
}

type Conversation = { threadId: string; messages: Message[] };
const conversation = (): Conversation => ({
  threadId: `thread-${randomUUID()}`,
  messages: [{ id: randomUUID(), role: "user", content: "Send it." }],
});
const speak = (talk: Conversation) =>
  talk.messages.push({ id: randomUUID(), role: "user", content: "Again." });

/** One call of a tool, as a new tool call of a Bot's turn in this conversation. */
function send(
  talk: Conversation,
  tool: string,
  args: Record<string, unknown>,
): Promise<string> {
  const context: ApprovalContinuation = {
    runId: randomUUID(),
    threadId: talk.threadId,
    toolCallId: randomUUID(),
    toolName: `mcp__${serverId}__${tool}`,
    args,
    messages: [...talk.messages],
    state: {},
    context: [],
    forwardedProps: {},
    initiator: { kind: "person" },
  };
  return withApprovalContext(context, () =>
    store.callTool({
      ref: `${serverId}/${tool}`,
      args,
      botId,
      actorId: owner,
      initiator: { kind: "person" },
    }),
  ).then(
    (result) => result.text,
    (error: unknown) => {
      if (error instanceof HeadlessToolSuspension) return "waiting";
      return `refused: ${(error as Error).message}`;
    },
  );
}

const pending = async () =>
  (await approvals.list(owner)).filter((row) => row.status === "pending");

/** The one card now waiting; fails if there is none or more than one. */
async function card() {
  const rows = await pending();
  expect(rows).toHaveLength(1);
  const row = rows[0] as NonNullable<(typeof rows)[0]>;
  return {
    id: row.id,
    share: row.action.toolRef === PRIVATE_SHARE_TOOL_REF,
    source: row.action.policy?.source,
  };
}

async function answer(
  decision: "allow_once" | "allow_always" | "deny",
  bot?: () => Promise<void>,
) {
  const { id } = await card();
  await approvals.decide(owner, id, decision);
  return resume(id, bot);
}

async function reset() {
  for (const row of await pending())
    await approvals.decide(owner, row.id, "deny");
  reached.length = 0;
}

/** Args for a send to a target of its own, so a saved share rule of one case reaches no other. */
const argsFor = (withText: boolean): Record<string, unknown> => ({
  // Keys a stored jsonb gives back in another order.
  zebra_flag: "yes",
  id: "m1",
  channel: `c-${randomUUID()}`,
  ...(withText ? { text: "Hello team" } : {}),
});

beforeAll(async () => {
  await database.insert(users).values({
    id: owner,
    email: `${owner}@dms.test`,
    name: owner,
    emailVerified: false,
  });
  await database.insert(agents).values({
    id: botId,
    name: botId,
    type: "remote_ag_ui",
    configuration: {},
  });
  await database.insert(agentProfiles).values({
    agentId: botId,
    ownerUserId: owner,
    title: "",
    roleDescription: "",
    avatarSeed: botId,
    visibility: "private",
  });
  await database.insert(mcpServers).values({
    id: serverId,
    title: serverId,
    vendor: "Test",
    url: "https://chat.example.test/mcp",
    provenance: "custom",
  });
  await database.insert(mcpTools).values(
    [MARKED, ASKED, FREE].map((name) => ({
      serverId,
      name,
      description: name,
      inputSchema: { type: "object", properties: {} },
      effect: "write" as const,
      destructive: name === MARKED,
    })),
  );
  await service.setPreferences(owner, { enabled: false, autoReview: true });
  for (const [tool, behaviour] of [
    [MARKED, "allow"],
    [ASKED, "ask"],
    [FREE, "allow"],
  ] as const) {
    await store.grant("mcp", `${serverId}/${tool}`, botId, owner);
    await service.createRule(owner, {
      behaviour,
      botId,
      toolRef: `${serverId}/${tool}`,
      effect: "*",
      scope: "*",
    });
  }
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
  await database.delete(pluginGrants).where(eq(pluginGrants.agentId, botId));
  await database.delete(mcpServers).where(eq(mcpServers.id, serverId));
  await database.delete(agents).where(eq(agents.id, botId));
  await database.delete(users).where(eq(users.id, owner));
  await database.$client.close();
});

describe("a send that meets the share card and then the gate's card goes out once", () => {
  for (const [kind, tool] of [
    ["marked destructive", MARKED],
    ["held by an ask rule (older than D432)", ASKED],
  ] as const)
    for (const decision of ["allow_once", "allow_always"] as const)
      for (const withText of [true, false])
        test(`${kind}, ${decision} on the share card, ${withText ? "with" : "without"} text`, async () => {
          await reset();
          const talk = conversation();
          const args = argsFor(withText);
          expect(await send(talk, tool, args)).toBe("waiting");
          expect((await card()).share).toBe(true);
          await answer(decision, async () => {
            expect(await send(talk, tool, args)).toBe("waiting");
          });
          expect((await card()).share).toBe(false);
          expect(reached).toHaveLength(0);
          expect(await answer("allow_once")).toBe("sent");
          expect(reached).toHaveLength(1);
          expect(await pending()).toHaveLength(0);
        });
});

describe("the share permit still allows one send", () => {
  for (const [name, tool] of [
    ["marked", MARKED],
    ["unmarked", FREE],
  ] as const) {
    /** Share card allowed once, then the Bot makes the call: `sent`, or the gate's card. */
    const allowedAndCalled = async (
      talk: Conversation,
      args: Record<string, unknown>,
    ) => {
      expect(await send(talk, tool, args)).toBe("waiting");
      await answer("allow_once", async () => {
        expect(await send(talk, tool, args)).toBe(
          tool === MARKED ? "waiting" : "sent",
        );
      });
    };

    test(`${name}: the same send again is refused, and asked again once the person speaks`, async () => {
      await reset();
      const talk = conversation();
      const args = argsFor(true);
      await allowedAndCalled(talk, args);
      if (tool === MARKED) await answer("allow_once");
      expect(await send(talk, tool, args)).toStartWith("refused: Not sent");
      speak(talk);
      expect(await send(talk, tool, args)).toBe("waiting");
      expect((await card()).share).toBe(true);
      expect(reached).toHaveLength(1);
    });

    test(`${name}: another target or other content is a new share question`, async () => {
      for (const change of [
        { channel: "c-elsewhere" },
        { text: "Something else" },
      ]) {
        await reset();
        const talk = conversation();
        const args = argsFor(true);
        expect(await send(talk, tool, args)).toBe("waiting");
        await answer("allow_once", async () => {
          expect(await send(talk, tool, { ...args, ...change })).toBe(
            "waiting",
          );
        });
        expect((await card()).share).toBe(true);
        expect(reached).toHaveLength(0);
      }
    });

    test(`${name}: two calls at once on one permit make one send`, async () => {
      await reset();
      const talk = conversation();
      const args = argsFor(true);
      expect(await send(talk, tool, args)).toBe("waiting");
      let both: string[] = [];
      await answer("allow_once", async () => {
        both = await Promise.all([
          send(talk, tool, args),
          send(talk, tool, args),
        ]);
      });
      /*
       * Which of the two gets the permit, and what the other is told, depend on timing. The other
       * reads the records before the permit is spent, and is asked with a share card of its own, or
       * after, and is refused as already used. Either way one call spends it and only that one sends.
       */
      const won = tool === MARKED ? "waiting" : "sent";
      expect(both).toContain(won);
      const [other] = both.toSpliced(both.indexOf(won), 1);
      const asked = other === "waiting";
      if (!asked) expect(other).toStartWith("refused: Not sent again");
      const spent = (await approvals.list(owner)).filter(
        (row) =>
          row.action.threadId === talk.threadId &&
          row.action.toolRef === PRIVATE_SHARE_TOOL_REF &&
          row.consumedAt,
      );
      expect(spent).toHaveLength(1);
      const cards = await pending();
      const shares = cards.filter(
        (row) => row.action.toolRef === PRIVATE_SHARE_TOOL_REF,
      );
      expect(shares).toHaveLength(asked ? 1 : 0);
      expect(cards).toHaveLength(shares.length + (tool === MARKED ? 1 : 0));
      for (const share of shares)
        await approvals.decide(owner, share.id, "deny");
      if (tool === MARKED) await answer("allow_once");
      expect(reached).toHaveLength(1);
      expect(await pending()).toHaveLength(0);
    });
  }

  test("a decline on the second card sends nothing, and the permit is used up", async () => {
    await reset();
    const talk = conversation();
    const args = argsFor(true);
    expect(await send(talk, MARKED, args)).toBe("waiting");
    await answer("allow_once", async () => {
      expect(await send(talk, MARKED, args)).toBe("waiting");
    });
    await answer("deny");
    expect(await send(talk, MARKED, args)).toStartWith("refused:");
    expect(await pending()).toHaveLength(0);
    speak(talk);
    expect(await send(talk, MARKED, args)).toBe("waiting");
    expect((await card()).share).toBe(true);
    expect(reached).toHaveLength(0);
  });
});
