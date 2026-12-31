/**
 * D482. Pause and the list of built-in tools an outside agent may use, through the real callback route, the real
 * resolver that builds a run, and the real stores (profiles, grants, memory, follow-ups, pause, audit).
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { randomUUID } from "node:crypto";
import type { RunAgentInput } from "@ag-ui/client";
import { OUTSIDE_TOOL_NAMES } from "@openbot/shared/outside-tools";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { Hono } from "hono";
import { createActorAgentResolver } from "../src/agents/agent-resolver";
import { mintRunAssertion } from "../src/agents/callback-token";
import { createHandoffDesk } from "../src/agents/handoff";
import { createCoordinationTools } from "../src/agents/handoff-tool";
import {
  configureBotLifecycle,
  createBotLifecycleStore,
  resetBotLifecycleForTests,
} from "../src/agents/lifecycle";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createAgentRoutes } from "../src/agents/routes";
import { createRuntimeAgentLoader } from "../src/agents/runtime-agents";
import { createWakeUpStore, wakeUpTools } from "../src/agents/wake-up";
import { createApp, type DeploymentToolCaller } from "../src/app";
import { createAuditStore, REMOTE_INITIATOR } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { remoteMayReach } from "../src/auth/remote-limits";
import { loadConfig } from "../src/config";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  auditEvents,
  mcpServers,
  mcpTools,
  pluginGrants,
  users,
} from "../src/db/schema";
import { createMemoryStore } from "../src/memory/store";
import { memoryTools } from "../src/memory/tools";
import { createPluginStore } from "../src/plugins/store";
import { grantedTools } from "../src/plugins/tools";
import { guardProactiveCallback } from "../src/proactive/restriction";
import { createWorkQueue } from "../src/work/queue";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { testEnvironment } from "./support/environment";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const OWNER = `d482_owner_${suite}`;
const STRANGER = `d482_stranger_${suite}`;
const OUTSIDE = `d482_outside_${suite}`;
const MEMBER = `d482_member_${suite}`;
const BUILT_IN = `d482_builtin_${suite}`;
const serverId = `d482mail_${suite}`;
const grantedRef = `${serverId}/read_mail`;
const ungrantedRef = `${serverId}/send_mail`;
const SHARED_TOKEN = "d482-deployment-token";

const config = loadConfig({
  ...testEnvironment(),
  AGENT_TOOL_TOKEN: SHARED_TOKEN,
});
const auditStore = createAuditStore(database);
const profiles = createAgentProfileStore(database, undefined);
const plugins = createPluginStore({
  brokerProvider: "composio",
  database,
  auditStore,
  credentials: { readSecret: async () => null } as never,
  encryptionKey: "x".repeat(44),
  policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
});
const memory = createMemoryStore(database);
const wakeUps = createWakeUpStore(database, { auditStore });
const lifecycle = createBotLifecycleStore(database);
const coordination = createCoordinationTools({
  desk: createHandoffDesk({
    queue: createWorkQueue(database),
    profiles,
    actorFor: async (id) => ({ id, role: "user" as const }),
    mayAddress: async (from, to) =>
      (await plugins.botsReachableFrom(from)).includes(to),
    auditStore,
    caps: { maxDepth: 2, maxPerRun: 4 },
  }),
  caps: { maxDepth: 2, maxPerRun: 4 } as never,
  botsReachableFrom: (botId) => plugins.botsReachableFrom(botId),
  auditStore,
  authoriseRun: async () => true,
  route: async () => ({ reached: "the person in this conversation" }),
});

const memoryOf = (botId: string, initiator?: typeof REMOTE_INITIATOR) =>
  memoryTools({
    store: memory,
    ingestion: {
      recall: async () => await memory.list(OWNER),
    } as never,
    ownerUserId: OWNER,
    agentId: botId,
    ...(initiator ? { initiator } : {}),
  });

/** The server's built-in tools as index.ts dispatches them at the door, on the real stores. */
const app = createApp(
  config,
  ...([
    ...Array(8).fill(undefined),
    profiles,
    undefined,
    undefined,
    auditStore,
    undefined,
    plugins,
    ...Array(13).fill(undefined),
    async (input: Parameters<DeploymentToolCaller>[0]) => {
      const proactive = await guardProactiveCallback(
        input,
        async () => new Set<string>(),
      );
      if (proactive) return proactive;
      const coordinated = await coordination.call(input);
      if (coordinated) return coordinated;
      const tool = [
        ...wakeUpTools({
          store: wakeUps,
          ownerUserId: input.actorId,
          agentId: input.botId,
        }),
        ...memoryOf(
          input.botId,
          input.initiator?.kind === "remote" ? REMOTE_INITIATOR : undefined,
        ),
      ].find((candidate) => candidate.name === input.name);
      if (tool) {
        const text = await tool.execute(input.args);
        return { text, isError: text.startsWith("Refused.") };
      }
      return null;
    },
  ] as never[]),
);

let outsideKey = "";
const owner: AgentActor = { id: OWNER, role: "user" };

/** One call through the door, as a framework Bot makes it: a still-valid signed run and a token. */
async function call(
  botId: string,
  name: string,
  args: Record<string, unknown> = {},
  options: { token?: string; initiator?: unknown } = {},
) {
  const response = await app.request(
    "http://openbot.local/api/agent-tools/call",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-openbot-agent-token": options.token ?? SHARED_TOKEN,
      },
      body: JSON.stringify({
        name,
        args,
        run: mintRunAssertion(
          {
            botId,
            actorId: OWNER,
            runId: `run_${randomUUID()}`,
            threadId: `thread_${suite}`,
            ...(options.initiator
              ? { initiator: options.initiator as never }
              : {}),
          },
          config.keyEncryptionKey,
        ),
      }),
    },
  );
  expect(response.status).toBe(200);
  return (await response.json()) as { text: string; isError: boolean };
}

/** The rows already read or older than the test: told apart by id, since two can share a millisecond. */
const seen = new Set<string>();
const allRows = async (botId: string) =>
  await database
    .select()
    .from(auditEvents)
    .where(sql`${auditEvents.payload}->>'bot' = ${botId}`);
async function forgetRows() {
  for (const botId of [OUTSIDE, MEMBER, BUILT_IN])
    for (const row of await allRows(botId)) seen.add(row.id);
}
/** The rows about this bot's tool calls written since the last `forgetRows`. */
async function rows(botId: string) {
  return (await allRows(botId)).filter(
    (row) =>
      !seen.has(row.id) && row.eventType !== "bot.callback_tools_changed",
  );
}
const refusals = async (botId: string) =>
  (await rows(botId)).map(
    (row) => (row.payload as { refusal?: string }).refusal,
  );

const aMemory = () =>
  memory.create(OWNER, {
    content: `The office is on the second floor ${randomUUID()}`,
    provenance: "You",
    enabled: true,
  });
const remembered = async (id: string) =>
  (await memory.list(OWNER)).some((item) => item.id === id);

const setList = (botId: string, tools: string[] | null) =>
  database
    .update(agentProfiles)
    .set({ callbackTools: tools })
    .where(eq(agentProfiles.agentId, botId));

// ── A stand-in for an agent's endpoint: it records what a run offers and calls what it is told to. ──
const offered: string[][] = [];
let toCall: { name: string; args: unknown } | undefined;
const results: string[] = [];
const server = Bun.serve({
  port: 0,
  fetch: async (request) => {
    const input = (await request.json()) as RunAgentInput;
    offered.push(input.tools.map((tool) => tool.name));
    const last = input.messages.at(-1);
    if (last?.role === "tool") results.push(String(last.content));
    const callNow = last?.role === "tool" ? undefined : toCall;
    const events = [
      { type: "RUN_STARTED", threadId: input.threadId, runId: input.runId },
      ...(callNow
        ? [
            {
              type: "TOOL_CALL_START",
              toolCallId: "call-1",
              toolCallName: callNow.name,
            },
            {
              type: "TOOL_CALL_ARGS",
              toolCallId: "call-1",
              delta: JSON.stringify(callNow.args),
            },
            { type: "TOOL_CALL_END", toolCallId: "call-1" },
          ]
        : []),
      { type: "RUN_FINISHED", threadId: input.threadId, runId: input.runId },
    ];
    return new Response(
      events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""),
      { headers: { "content-type": "text/event-stream" } },
    );
  },
});
const outsideUrl = `http://localhost:${server.port}/outside`;
const memberUrl = `http://localhost:${server.port}/member`;
const previousManaged = process.env.MANAGED_AGENT_AG_UI_URL;

const loadAgents = createRuntimeAgentLoader(database);
const resolver = createActorAgentResolver({
  loadAgents,
  model: { provider: "openai", defaultModel: "unused" } as never,
  resolveModelApiKey: async () => null,
  auditStore,
  loadToolsForActor: (actorId) => async (botId) => [
    ...memoryOf(botId),
    ...(await grantedTools({ store: plugins, botId, actorId })),
  ],
});

/** One run of this Bot, as a person's message starts it. */
async function run(botId: string, calls?: { name: string; args: unknown }) {
  offered.length = 0;
  results.length = 0;
  toCall = calls;
  const agent = await resolver.resolveAgentForActor(owner, botId);
  if (!agent) throw new Error("no agent");
  agent.threadId = `thread_${suite}`;
  agent.messages = [{ id: "m1", role: "user", content: "Please do it." }];
  await agent.runAgent({ runId: `run_${randomUUID()}` });
  return { offered: offered[0] ?? [], results: [...results] };
}

beforeAll(async () => {
  process.env.MANAGED_AGENT_AG_UI_URL = memberUrl;
  configureBotLifecycle({ database });
  for (const id of [OWNER, STRANGER])
    await database
      .insert(users)
      .values({ id, name: id, email: `${id}@example.test` });
  for (const [id, endpoint] of [
    [OUTSIDE, outsideUrl],
    [MEMBER, memberUrl],
  ] as const) {
    await database.insert(agents).values({
      id,
      name: id,
      type: "remote_ag_ui",
      configuration: { endpoint },
    });
    await database.insert(agentProfiles).values({
      agentId: id,
      ownerUserId: OWNER,
      title: "Helper",
      roleDescription: "Helps.",
      avatarSeed: id,
      visibility: "public",
    });
  }
  await database.insert(agents).values({
    id: BUILT_IN,
    name: BUILT_IN,
    type: "built_in",
    configuration: {},
  });
  await database.insert(agentProfiles).values({
    agentId: BUILT_IN,
    ownerUserId: OWNER,
    title: "Helper",
    roleDescription: "Helps.",
    avatarSeed: BUILT_IN,
    visibility: "public",
  });
  outsideKey = await profiles.issueCallbackToken(owner, OUTSIDE);
  await database.insert(mcpServers).values({
    id: serverId,
    title: "Mail",
    vendor: "mail",
    url: "http://127.0.0.1:9/mcp",
    provenance: "custom",
  });
  for (const name of ["read_mail", "send_mail"])
    await database.insert(mcpTools).values({
      serverId,
      name,
      vendorName: name,
      description: name,
      inputSchema: { type: "object", properties: {} },
    });
  await plugins.grant("mcp", grantedRef, OUTSIDE, "admin@openkai.local");
});

beforeEach(async () => {
  await setList(OUTSIDE, null);
  await setList(MEMBER, null);
  await lifecycle.resume(OWNER, OUTSIDE);
  await lifecycle.resume(OWNER, MEMBER);
  await lifecycle.resume(OWNER, BUILT_IN);
  await forgetRows();
});

afterAll(async () => {
  if (previousManaged === undefined) delete process.env.MANAGED_AGENT_AG_UI_URL;
  else process.env.MANAGED_AGENT_AG_UI_URL = previousManaged;
  server.stop(true);
  resetBotLifecycleForTests();
  await database.delete(pluginGrants).where(eq(pluginGrants.ref, grantedRef));
  await database.delete(mcpTools).where(eq(mcpTools.serverId, serverId));
  await database.delete(mcpServers).where(eq(mcpServers.id, serverId));
  await database
    .delete(agents)
    .where(inArray(agents.id, [OUTSIDE, MEMBER, BUILT_IN]));
  await database.delete(users).where(inArray(users.id, [OWNER, STRANGER]));
});

describe("the list, at the callback route", () => {
  test("no list changes nothing", async () => {
    const item = await aMemory();
    const answer = await call(OUTSIDE, "forget_personal_memory", {
      id: item.id,
    });
    expect(answer.isError).toBe(false);
    expect(await remembered(item.id)).toBe(false);
  });

  for (const which of ["the Bot's own key", "the shared token"] as const) {
    test(`an unlisted tool is refused with one row, with ${which}`, async () => {
      const token = which === "the shared token" ? SHARED_TOKEN : outsideKey;
      await setList(OUTSIDE, ["recall_personal_memory"]);
      const item = await aMemory();

      const answer = await call(
        OUTSIDE,
        "forget_personal_memory",
        { id: item.id },
        { token },
      );

      expect(answer.isError).toBe(true);
      expect(answer.text).toContain("not on the list");
      expect(await remembered(item.id)).toBe(true);
      const written = await rows(OUTSIDE);
      expect(written.map((row) => row.eventType)).toEqual([
        "mcp.call_rejected",
      ]);
      expect(written[0]?.payload).toEqual({
        actor: OWNER,
        bot: OUTSIDE,
        tool: "forget_personal_memory",
        refusal: "not_on_agent_list",
      });
      // The tool on the list still answers.
      const read = await call(OUTSIDE, "recall_personal_memory", {}, { token });
      expect(read.isError).toBe(false);
      expect(read.text).toContain(item.id);
    });
  }

  test("an empty list refuses every built-in tool, under both spellings of coordination", async () => {
    await setList(OUTSIDE, []);
    const names = [...OUTSIDE_TOOL_NAMES, "bot/message_bot", "bot/ask_person"];
    for (const name of names) {
      const answer = await call(OUTSIDE, name, {});
      expect([name, answer.text.includes("not on the list")]).toEqual([
        name,
        true,
      ]);
    }
    expect(await refusals(OUTSIDE)).toEqual(
      names.map(() => "not_on_agent_list"),
    );
  });

  test("a granted app tool is the grant's to decide, and an ungranted one on the list stays refused", async () => {
    await setList(OUTSIDE, [ungrantedRef]);
    const answer = await call(OUTSIDE, ungrantedRef);
    expect(answer.isError).toBe(true);
    expect(answer.text).not.toContain("not on the list");
    expect(await refusals(OUTSIDE)).toEqual(["not_granted"]);

    await forgetRows();
    await setList(OUTSIDE, []);
    await call(OUTSIDE, grantedRef);
    expect(await refusals(OUTSIDE)).not.toContain("not_on_agent_list");
  });

  test("a listed message_bot with no hand-off grant stays refused", async () => {
    await setList(OUTSIDE, ["message_bot"]);
    const answer = await call(OUTSIDE, "message_bot", {
      bot: MEMBER,
      task: "Look at the invoices.",
    });
    expect(answer.isError).toBe(true);
    expect(answer.text).not.toContain("not on the list");
    expect((await rows(OUTSIDE)).map((row) => row.eventType)).toEqual([
      "agent.handoff_refused",
    ]);
  });

  test("a list does not touch a member served by agent-freeduet", async () => {
    await setList(MEMBER, []);
    const answer = await call(MEMBER, "recall_personal_memory");
    expect(answer.isError).toBe(false);
  });
});

describe("Pause, at the callback route", () => {
  test("a still-valid run is refused, a read included, with one row; resume restores it", async () => {
    await lifecycle.pause(OWNER, OUTSIDE);
    const item = await aMemory();

    const read = await call(OUTSIDE, "recall_personal_memory");
    expect(read.isError).toBe(true);
    expect(read.text).toContain("paused");
    expect(read.text).not.toContain(item.id);
    expect(await refusals(OUTSIDE)).toEqual(["bot_paused"]);

    await forgetRows();
    const app = await call(OUTSIDE, grantedRef, {}, { token: outsideKey });
    expect(app.text).toContain("paused");
    expect(await refusals(OUTSIDE)).toEqual(["bot_paused"]);

    await lifecycle.resume(OWNER, OUTSIDE);
    expect((await call(OUTSIDE, "recall_personal_memory")).isError).toBe(false);
  });

  test("the whole-team pause holds an outside agent too", async () => {
    await lifecycle.pauseAll(OWNER);
    try {
      const answer = await call(OUTSIDE, "recall_personal_memory");
      expect(answer.text).toContain("paused");
      expect(await refusals(OUTSIDE)).toEqual(["bot_paused"]);
    } finally {
      await lifecycle.resumeAll(OWNER);
    }
  });

  for (const which of ["its own pause", "the whole-team pause"] as const) {
    test(`a member keeps its tools in the person's own run under ${which}, as D227 says`, async () => {
      if (which === "its own pause") await lifecycle.pause(OWNER, MEMBER);
      else await lifecycle.pauseAll(OWNER);
      try {
        const item = await aMemory();
        const read = await call(MEMBER, "recall_personal_memory");
        expect(read.isError).toBe(false);
        expect(read.text).toContain(item.id);

        const got = await run(MEMBER, {
          name: "forget_personal_memory",
          args: { id: item.id },
        });
        expect(got.results.join(" ")).not.toContain("paused");
        expect(await remembered(item.id)).toBe(false);
        expect(await refusals(MEMBER)).not.toContain("bot_paused");
      } finally {
        await lifecycle.resumeAll(OWNER);
      }
    });
  }

  test("a built-in Bot is not held at the callback route", async () => {
    await lifecycle.pause(OWNER, BUILT_IN);
    const answer = await call(BUILT_IN, "recall_personal_memory");
    expect(answer.isError).toBe(false);
  });
});

describe("refusals that left no row leave one", () => {
  test.each([
    ["a name that is no tool", "no_such_tool", {}, undefined, "not_registered"],
    [
      "background research",
      "recall_personal_memory",
      {},
      { kind: "routine", id: "proactive:d482" },
      "background_read_only",
    ],
    [
      "a memory change from a remote session",
      "forget_personal_memory",
      { id: "x" },
      REMOTE_INITIATOR,
      "tool_refused",
    ],
    [
      "a follow-up with bad arguments",
      "schedule_follow_up",
      {},
      undefined,
      "tool_refused",
    ],
  ])("%s", async (_label, name, args, initiator, refusal) => {
    const answer = await call(OUTSIDE, name, args, { initiator });
    expect(answer.isError).toBe(true);
    expect(await refusals(OUTSIDE)).toEqual([refusal]);
  });
});

describe("in-band", () => {
  test("an outside agent with a list is offered only what is on it, and its grants", async () => {
    await setList(OUTSIDE, ["recall_personal_memory"]);
    const item = await aMemory();

    const got = await run(OUTSIDE, {
      name: "forget_personal_memory",
      args: { id: item.id },
    });

    expect(got.offered.sort()).toEqual(
      ["recall_personal_memory", `mcp__${serverId}__read_mail`].sort(),
    );
    expect(got.results).toEqual([]);
    expect(await remembered(item.id)).toBe(true);
  });

  test("no list offers and runs everything, and a member's turn ignores one", async () => {
    const item = await aMemory();
    const got = await run(OUTSIDE, {
      name: "forget_personal_memory",
      args: { id: item.id },
    });
    expect(got.offered).toContain("forget_personal_memory");
    expect(await remembered(item.id)).toBe(false);

    await setList(MEMBER, []);
    const member = await run(MEMBER);
    expect(member.offered).toContain("forget_personal_memory");
    expect(member.offered).toContain("recall_personal_memory");
  });

  test("a paused outside agent answering the person runs no tool", async () => {
    await lifecycle.pause(OWNER, OUTSIDE);
    const item = await aMemory();

    const got = await run(OUTSIDE, {
      name: "forget_personal_memory",
      args: { id: item.id },
    });

    expect(await remembered(item.id)).toBe(true);
    expect(got.results.join(" ")).toContain("paused");
    expect(await refusals(OUTSIDE)).toEqual(["bot_paused"]);
  });
});

describe("who may set the list", () => {
  const routesFor = (actor: AgentActor) => {
    const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
      context,
      next,
    ) => {
      context.set("actor", actor as AppVariables["actor"]);
      await next();
    };
    const hono = new Hono<{ Variables: AppVariables }>();
    hono.route("/", createAgentRoutes(profiles, requireUser, true, auditStore));
    return hono;
  };
  const put = (actor: AgentActor, botId: string, tools: unknown) =>
    routesFor(actor).request(`/${botId}/callback-tools`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tools }),
    });
  const stored = () => profiles.callbackToolsOf?.(OUTSIDE);

  test("the owner sets and removes it, and the Bot's page reads it back", async () => {
    expect(
      (
        await put(owner, OUTSIDE, [
          "recall_personal_memory",
          "ask_person",
          "ask_person",
        ])
      ).status,
    ).toBe(204);
    expect(await stored()).toEqual(["ask_person", "recall_personal_memory"]);
    const read = await routesFor(owner).request(`/${OUTSIDE}`);
    expect((await read.json()).agent).toMatchObject({
      outsideAgent: true,
      callbackTools: ["ask_person", "recall_personal_memory"],
    });
    const [row] = await database
      .select()
      .from(auditEvents)
      .where(
        and(
          eq(auditEvents.eventType, "bot.callback_tools_changed"),
          eq(auditEvents.targetId, OUTSIDE),
        ),
      )
      .limit(1);
    expect(row).toBeDefined();

    const copy = await profiles.duplicate(owner, OUTSIDE);
    expect(copy.callbackTools).toEqual([
      "ask_person",
      "recall_personal_memory",
    ]);
    await database.delete(agents).where(eq(agents.id, copy.id));

    expect((await put(owner, OUTSIDE, [])).status).toBe(204);
    expect(await stored()).toEqual([]);
    expect((await put(owner, OUTSIDE, null)).status).toBe(204);
    expect(await stored()).toBeNull();
  });

  test("a person who may not manage the Bot cannot change it", async () => {
    await setList(OUTSIDE, []);
    const stranger: AgentActor = { id: STRANGER, role: "user" };
    expect((await put(stranger, OUTSIDE, null)).status).toBe(403);
    expect(
      (await put(stranger, OUTSIDE, ["recall_personal_memory"])).status,
    ).toBe(403);
    expect(await stored()).toEqual([]);
  });

  test("an unknown name is refused, and so is a list on a member", async () => {
    expect((await put(owner, OUTSIDE, [ungrantedRef])).status).toBe(400);
    expect((await put(owner, OUTSIDE, "all")).status).toBe(400);
    expect((await put(owner, MEMBER, [])).status).toBe(400);
    expect(await stored()).toBeNull();
  });

  test("a paired phone or remote session cannot reach the route", () => {
    expect(remoteMayReach("PUT", `/api/agents/${OUTSIDE}/callback-tools`)).toBe(
      false,
    );
  });
});

// The listable names are the ones the server's own memory and follow-up tools answer to.
test("the list names the memory and follow-up tools the server has", () => {
  const names = [
    ...memoryOf(OUTSIDE),
    ...wakeUpTools({ store: wakeUps, ownerUserId: OWNER, agentId: OUTSIDE }),
  ].map((tool) => tool.name);
  for (const name of names) expect(OUTSIDE_TOOL_NAMES).toContain(name);
});
