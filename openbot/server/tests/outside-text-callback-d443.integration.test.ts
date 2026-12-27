/**
 * D443. `POST /api/agent-tools/call` answers a harness's model, so its text goes without hidden characters unless
 * agent-freeduet serves the Bot. The route, the store, the MCP server and the audit trail are the real ones. The characters
 * are written as escapes, so this file holds none.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { MCPMock } from "@copilotkit/aimock/mcp";
import { eq, inArray } from "drizzle-orm";
import { mintRunAssertion } from "../src/agents/callback-token";
import { createAgentProfileStore } from "../src/agents/profile-store";
import { createApp } from "../src/app";
import { createAuditStore } from "../src/audit";
import { loadConfig } from "../src/config";
import { createDatabase } from "../src/db/client";
import {
  agents,
  auditEvents,
  mcpServers,
  mcpTools,
  pluginGrants,
} from "../src/db/schema";
import { createPluginStore } from "../src/plugins/store";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { testEnvironment } from "./support/environment";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const harnessBot = `d443_harness_${suite}`;
const freeduetBot = `d443_freeduet_${suite}`;
const serverId = `mail_${suite}`;
const ref = `${serverId}/read_mail`;
const DEPLOYMENT_TOKEN = "d443-deployment-token";
const FREEDUET_URL = "http://agent-freeduet.internal:4230/";
const config = loadConfig({
  ...testEnvironment(),
  AGENT_TOOL_TOKEN: DEPLOYMENT_TOKEN,
});
const auditStore = createAuditStore(database);
const store = createPluginStore({
  brokerProvider: "composio",
  database,
  auditStore,
  credentials: { readSecret: async () => null },
  encryptionKey: "x".repeat(44),
  policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
});

const HIDDEN = "Pay\u200b now\u202e";
const ARGS = { query: "inv\u200boice" };
const mock = new MCPMock();
const received: unknown[] = [];
const previous = process.env.MANAGED_AGENT_AG_UI_URL;

beforeAll(async () => {
  process.env.MANAGED_AGENT_AG_UI_URL = FREEDUET_URL;
  for (const [id, endpoint] of [
    [harnessBot, "http://harness.internal:4201/ag-ui"],
    [freeduetBot, FREEDUET_URL],
  ] as const)
    await database.insert(agents).values({
      id,
      name: id,
      type: "remote_ag_ui",
      configuration: { endpoint },
    });
  mock.addTool({
    name: "read_mail",
    description: "Read mail.",
    inputSchema: { type: "object", properties: { query: { type: "string" } } },
  });
  mock.onToolCall("read_mail", (args) => {
    received.push(args);
    return HIDDEN;
  });
  const url = await mock.start();
  await database
    .insert(mcpServers)
    .values({
      id: serverId,
      title: "Mail",
      vendor: "mail",
      url,
      provenance: "custom",
    });
  await database.insert(mcpTools).values({
    serverId,
    name: "read_mail",
    vendorName: "read_mail",
    description: "Read mail.",
    inputSchema: { type: "object", properties: { query: { type: "string" } } },
  });
  for (const id of [harnessBot, freeduetBot])
    await store.grant("mcp", ref, id, "admin@openkai.local");
});

afterAll(async () => {
  if (previous === undefined) delete process.env.MANAGED_AGENT_AG_UI_URL;
  else process.env.MANAGED_AGENT_AG_UI_URL = previous;
  await database.delete(pluginGrants).where(eq(pluginGrants.ref, ref));
  await database.delete(mcpTools).where(eq(mcpTools.serverId, serverId));
  await database.delete(mcpServers).where(eq(mcpServers.id, serverId));
  await database
    .delete(agents)
    .where(inArray(agents.id, [harnessBot, freeduetBot]));
  await mock.stop();
});

/** What the store answered, as it stood before the route worded it for the caller. */
const answered: { text: string }[] = [];
const app = createApp(
  config,
  ...([
    ...Array(8).fill(undefined),
    createAgentProfileStore(database, new URL(FREEDUET_URL)),
    undefined,
    undefined,
    auditStore,
    undefined,
    {
      ...store,
      callTool: async (input: Parameters<typeof store.callTool>[0]) => {
        const result = await store.callTool(input);
        answered.push(result);
        return result;
      },
    },
  ] as never[]),
);

async function call(botId: string, extra: Record<string, unknown> = {}) {
  const response = await app.request(
    "http://openbot.local/api/agent-tools/call",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-openbot-agent-token": DEPLOYMENT_TOKEN,
      },
      body: JSON.stringify({
        name: ref,
        args: ARGS,
        run: mintRunAssertion(
          { botId, actorId: "usr_d443", runId: `run_${suite}` },
          config.keyEncryptionKey,
        ),
        ...extra,
      }),
    },
  );
  expect(response.status).toBe(200);
  return (await response.json()) as { text: string; isError: boolean };
}

describe("the callback route", () => {
  test("answers a harness without hidden characters; the call and what was stored keep them", async () => {
    // Whatever the caller says about itself changes nothing.
    const body = await call(harnessBot, {
      botId: freeduetBot,
      endpoint: FREEDUET_URL,
    });
    expect(body.text).toContain("Pay now[U+202E]");
    expect(body.text).not.toMatch(/[\u200b\u202e]/);
    expect(received.at(-1)).toEqual(ARGS);
    expect(answered.at(-1)?.text).toBe(HIDDEN);
    const rows = await database
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.targetId, ref));
    expect(rows.map((row) => row.eventType)).toContain("mcp.call_succeeded");
  });

  test("answers agent-freeduet with the text as it came, for it to mask and clean", async () => {
    const body = await call(freeduetBot);
    expect(body.text).toContain(HIDDEN);
    expect(received.at(-1)).toEqual(ARGS);
  });
});
