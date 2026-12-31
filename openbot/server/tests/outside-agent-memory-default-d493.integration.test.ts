/**
 * D493. A Bot that becomes an outside agent starts with the memory tools off: through the real agent routes, the
 * real profile store, the real callback route and the real memory and follow-up stores.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { Hono } from "hono";
import { mintRunAssertion } from "../src/agents/callback-token";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createAgentRoutes } from "../src/agents/routes";
import { createWakeUpStore, wakeUpTools } from "../src/agents/wake-up";
import { createApp, type DeploymentToolCaller } from "../src/app";
import { createAuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { loadConfig } from "../src/config";
import { createDatabase } from "../src/db/client";
import { agentProfiles, agents, auditEvents, users } from "../src/db/schema";
import { createMemoryStore } from "../src/memory/store";
import { memoryTools } from "../src/memory/tools";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { testEnvironment } from "./support/environment";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
/* The second connection, standing in for an edit that is being saved. */
const editor = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);
const OWNER = `d493_owner_${suite}`;
const OWNER_EMAIL = `${OWNER}@example.test`;
const SHARED_TOKEN = "d493-deployment-token";

/** Every built-in tool but the memory ones, written out so a change to the groups is seen here. */
const WITHOUT_MEMORY = [
  "add_tasks",
  "ask_person",
  "cancel_follow_up",
  "host_list_files",
  "host_list_folders",
  "host_read_file",
  "host_run_command",
  "host_write_file",
  "list_follow_ups",
  "make_page",
  "message_bot",
  "morning_brief",
  "offer_file",
  "offer_task",
  "read_page",
  "schedule_follow_up",
  "show_app_access",
  "start_task",
  "suggest_replies",
];
const MEMORY = [
  "forget_personal_memory",
  "recall_personal_memory",
  "remember_personal_fact",
  "save_observed_memory",
];

/* Loopback addresses that are only stored: nothing in this file dials one. */
const outsideUrl = "http://localhost:9/outside";
const otherOutsideUrl = "http://localhost:9/other";
const memberUrl = "http://localhost:9/member";

const config = loadConfig({
  ...testEnvironment(),
  AGENT_TOOL_TOKEN: SHARED_TOKEN,
});
const auditStore = createAuditStore(database);
const profiles = createAgentProfileStore(database, undefined);
const memory = createMemoryStore(database);
const wakeUps = createWakeUpStore(database, { auditStore });

const app = createApp(
  config,
  ...([
    ...Array(8).fill(undefined),
    profiles,
    undefined,
    undefined,
    auditStore,
    ...Array(15).fill(undefined),
    async (input: Parameters<DeploymentToolCaller>[0]) => {
      const tool = [
        ...wakeUpTools({
          store: wakeUps,
          ownerUserId: input.actorId,
          agentId: input.botId,
        }),
        ...memoryTools({
          store: memory,
          ingestion: { recall: async () => await memory.list(OWNER) } as never,
          ownerUserId: input.actorId,
          agentId: input.botId,
        }),
      ].find((candidate) => candidate.name === input.name);
      if (!tool) return null;
      const text = await tool.execute(input.args);
      return { text, isError: text.startsWith("Refused.") };
    },
  ] as never[]),
);

const owner: AgentActor = { id: OWNER, role: "user" };
const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
  context,
  next,
) => {
  context.set("actor", { ...owner, email: OWNER_EMAIL } as never);
  await next();
};
const routesOn = (store: typeof profiles) => {
  const hono = new Hono<{ Variables: AppVariables }>();
  hono.route("/", createAgentRoutes(store, requireUser, true, auditStore));
  return hono;
};
const routes = routesOn(profiles);
const made: string[] = [];

type Dto = {
  id: string;
  callbackTools: string[] | null;
  outsideAgent: boolean;
};

async function send(
  method: string,
  path: string,
  body: unknown,
  on = routes,
): Promise<Dto> {
  const response = await on.request(`http://openbot.local${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  expect([200, 201]).toContain(response.status);
  const { agent } = (await response.json()) as { agent: Dto };
  made.push(agent.id);
  return agent;
}

const form = (endpoint?: string) => ({
  name: "Helper",
  title: "Helper",
  roleDescription: "Helps.",
  visibility: "private",
  ...(endpoint ? { endpoint } : {}),
});
const create = (endpoint?: string, on = routes) =>
  send("POST", "/", form(endpoint), on);
const edit = (id: string, endpoint?: string) =>
  send("PATCH", `/${id}`, form(endpoint));
const copy = (id: string) => send("POST", `/${id}/duplicate`, undefined);
async function tick(id: string, tools: string[] | null) {
  const response = await routes.request(
    `http://openbot.local/${id}/callback-tools`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tools }),
    },
  );
  expect(response.status).toBe(204);
}

/** A Bot that was connected before D493: its rows written as they were, with no list unless one is given. */
async function seeded(endpoint: string, tools: string[] | null = null) {
  const id = `d493_seeded_${randomUUID()}`;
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
    visibility: "private",
    callbackTools: tools,
  });
  made.push(id);
  return id;
}

const listOf = async (id: string) =>
  (
    await database
      .select({ tools: agentProfiles.callbackTools })
      .from(agentProfiles)
      .where(eq(agentProfiles.agentId, id))
  )[0]?.tools;

async function call(
  botId: string,
  name: string,
  args: Record<string, unknown> = {},
) {
  const response = await app.request(
    "http://openbot.local/api/agent-tools/call",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-openbot-agent-token": SHARED_TOKEN,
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
          },
          config.keyEncryptionKey,
        ),
      }),
    },
  );
  expect(response.status).toBe(200);
  return (await response.json()) as { text: string; isError: boolean };
}

/** This Bot's audit rows of one kind. Every Bot here is new, so no other case writes to them. */
const rows = async (botId: string, eventType: string) =>
  (
    await database
      .select()
      .from(auditEvents)
      .where(
        sql`${auditEvents.payload}->>'bot' = ${botId} and ${auditEvents.eventType} = ${eventType}`,
      )
  ).map((row) => row.payload as Record<string, unknown>);
const listRows = (botId: string) => rows(botId, "bot.callback_tools_changed");
const defaultRow = (botId: string) => ({
  bot: botId,
  actor: OWNER_EMAIL,
  tools: WITHOUT_MEMORY,
  default: true,
});

const previousManaged = process.env.MANAGED_AGENT_AG_UI_URL;
const previousRouter = process.env.FREEDUET_ROUTER;

beforeAll(async () => {
  process.env.MANAGED_AGENT_AG_UI_URL = memberUrl;
  delete process.env.FREEDUET_ROUTER;
  await database
    .insert(users)
    .values({ id: OWNER, name: OWNER, email: OWNER_EMAIL });
});

afterAll(async () => {
  if (previousManaged === undefined) delete process.env.MANAGED_AGENT_AG_UI_URL;
  else process.env.MANAGED_AGENT_AG_UI_URL = previousManaged;
  if (previousRouter === undefined) delete process.env.FREEDUET_ROUTER;
  else process.env.FREEDUET_ROUTER = previousRouter;
  await database.delete(agents).where(inArray(agents.id, made));
  await database.delete(users).where(eq(users.id, OWNER));
  await editor.$client.close();
  await database.$client.close();
});

describe("a new outside agent", () => {
  test("is created with every built-in tool but the memory ones, and one audit row says so", async () => {
    const agent = await create(outsideUrl);

    expect(agent.outsideAgent).toBe(true);
    expect(agent.callbackTools).toEqual(WITHOUT_MEMORY);
    expect(await listOf(agent.id)).toEqual(WITHOUT_MEMORY);
    expect(await listRows(agent.id)).toEqual([defaultRow(agent.id)]);
    const [row] = await database
      .select({ actorUserId: auditEvents.actorUserId })
      .from(auditEvents)
      .where(
        sql`${auditEvents.payload}->>'bot' = ${agent.id} and ${auditEvents.eventType} = 'bot.callback_tools_changed'`,
      );
    expect(row?.actorUserId).toBe(OWNER);
    expect(agent).not.toHaveProperty("defaultToolsWritten");
  });

  test("is refused every memory tool at the callback route, and not a tool of another group", async () => {
    const agent = await create(outsideUrl);
    const item = await memory.create(OWNER, {
      content: `The office is on the second floor ${randomUUID()}`,
      provenance: "You",
      enabled: true,
    });

    for (const name of MEMORY) {
      const answer = await call(agent.id, name, { id: item.id });
      expect([name, answer.isError]).toEqual([name, true]);
      expect(answer.text).toContain("not on the list");
      expect(answer.text).not.toContain(item.id);
    }
    expect((await memory.list(OWNER)).map((one) => one.id)).toContain(item.id);
    const refused = await rows(agent.id, "mcp.call_rejected");
    expect(refused.map((row) => String(row.tool)).sort()).toEqual(MEMORY);
    expect(refused.map((row) => row.refusal)).toEqual(
      MEMORY.map(() => "not_on_agent_list"),
    );

    const other = await call(agent.id, "list_follow_ups");
    expect(other.isError).toBe(false);
    expect(await rows(agent.id, "mcp.call_rejected")).toHaveLength(
      MEMORY.length,
    );
  });

  test("gets memory back when the person ticks it", async () => {
    const agent = await create(outsideUrl);
    expect((await call(agent.id, "recall_personal_memory")).isError).toBe(true);

    // One box: looking memory up.
    await tick(agent.id, [...WITHOUT_MEMORY, "recall_personal_memory"]);
    expect((await call(agent.id, "recall_personal_memory")).isError).toBe(
      false,
    );
    expect(
      (await call(agent.id, "forget_personal_memory", { id: "x" })).text,
    ).toContain("not on the list");

    // Every box: the app stores no list.
    await tick(agent.id, null);
    expect(
      (await call(agent.id, "forget_personal_memory", { id: "x" })).text,
    ).not.toContain("not on the list");
  });
});

describe("what does not change", () => {
  test("an outside agent already connected keeps no list through an edit", async () => {
    const id = await seeded(outsideUrl);

    const agent = await edit(id, outsideUrl);
    await edit(id);

    expect(agent.callbackTools).toBeNull();
    expect(await listOf(id)).toBeNull();
    expect(await listRows(id)).toEqual([]);
    expect((await call(id, "recall_personal_memory")).isError).toBe(false);
  });

  test("a change from one outside address to another leaves the list as it was", async () => {
    const without = await seeded(outsideUrl);
    const withOne = await seeded(outsideUrl, ["ask_person"]);

    await edit(without, otherOutsideUrl);
    await edit(withOne, otherOutsideUrl);

    expect(await listOf(without)).toBeNull();
    expect(await listOf(withOne)).toEqual(["ask_person"]);
    expect(await listRows(without)).toEqual([]);
    expect(await listRows(withOne)).toEqual([]);
  });

  test("a member has no list, at creation, at an edit and on a copy", async () => {
    const member = await create(memberUrl);
    await edit(member.id, memberUrl);
    const duplicate = await copy(member.id);

    for (const id of [member.id, duplicate.id]) {
      expect(await listOf(id)).toBeNull();
      expect(await listRows(id)).toEqual([]);
    }
    expect((await call(member.id, "recall_personal_memory")).isError).toBe(
      false,
    );
  });

  test("a built-in Bot has no list, at creation, at an edit and on a copy", async () => {
    const builtIn = await create();
    await edit(builtIn.id);
    const duplicate = await copy(builtIn.id);

    for (const id of [builtIn.id, duplicate.id]) {
      expect(await listOf(id)).toBeNull();
      expect(await listRows(id)).toEqual([]);
    }
  });

  test("a Bot made with no address on the deployment's own Bot has no list, whatever that address counts as", async () => {
    // With the router off every address counts as outside (D482), the deployment's own Bot included.
    process.env.FREEDUET_ROUTER = "off";
    try {
      const managed = routesOn(
        createAgentProfileStore(database, new URL(memberUrl)),
      );
      const agent = await create(undefined, managed);
      expect(await listOf(agent.id)).toBeNull();
      expect(await listRows(agent.id)).toEqual([]);
    } finally {
      delete process.env.FREEDUET_ROUTER;
    }
  });
});

describe("a Bot that becomes an outside agent by an edit", () => {
  for (const from of ["no address", "an address agent-freeduet serves"]) {
    test(`from ${from} gets the default list and its row`, async () => {
      const bot = await create(from === "no address" ? undefined : memberUrl);
      expect(await listOf(bot.id)).toBeNull();

      const agent = await edit(bot.id, outsideUrl);

      expect(agent.callbackTools).toEqual(WITHOUT_MEMORY);
      expect(await listOf(bot.id)).toEqual(WITHOUT_MEMORY);
      expect(await listRows(bot.id)).toEqual([defaultRow(bot.id)]);
      expect((await call(bot.id, "recall_personal_memory")).text).toContain(
        "not on the list",
      );
    });
  }

  test("keeps the list it already has", async () => {
    const id = await seeded(memberUrl, ["recall_personal_memory"]);

    await edit(id, outsideUrl);

    expect(await listOf(id)).toEqual(["recall_personal_memory"]);
    expect(await listRows(id)).toEqual([]);
  });
});

describe("a copy", () => {
  test("of an outside agent with no list starts with the memory tools off, and the source is untouched", async () => {
    const source = await seeded(outsideUrl);

    const duplicate = await copy(source);

    expect(duplicate.callbackTools).toEqual(WITHOUT_MEMORY);
    expect(await listOf(duplicate.id)).toEqual(WITHOUT_MEMORY);
    expect(await listRows(duplicate.id)).toEqual([defaultRow(duplicate.id)]);
    expect(await listOf(source)).toBeNull();
    expect((await call(duplicate.id, "recall_personal_memory")).text).toContain(
      "not on the list",
    );
  });

  test("of an outside agent with a list carries that list, memory included, with no default row", async () => {
    for (const list of [["ask_person", "recall_personal_memory"], []]) {
      const duplicate = await copy(await seeded(outsideUrl, list));
      expect(await listOf(duplicate.id)).toEqual(list);
      expect(await listRows(duplicate.id)).toEqual([]);
    }
  });

  test("made while an edit moves the source outside waits for it, and is not left with memory on", async () => {
    const source = await seeded(memberUrl);
    const held = Promise.withResolvers<number>();
    const release = Promise.withResolvers<void>();
    // What an edit does, on its own connection: the profile row locked, then both rows written.
    const edit = editor.transaction(async (transaction) => {
      await transaction
        .select({ agentId: agentProfiles.agentId })
        .from(agentProfiles)
        .where(eq(agentProfiles.agentId, source))
        .for("update");
      const [self] = await transaction.execute<{ pid: number }>(
        sql`select pg_backend_pid() as pid`,
      );
      held.resolve(Number(self?.pid));
      await release.promise;
      await transaction
        .update(agents)
        .set({ configuration: { endpoint: outsideUrl } })
        .where(eq(agents.id, source));
      await transaction
        .update(agentProfiles)
        .set({ callbackTools: WITHOUT_MEMORY })
        .where(eq(agentProfiles.agentId, source));
    });
    const holder = await held.promise;

    let settled = false;
    const copying = copy(source).finally(() => {
      settled = true;
    });
    try {
      let waiting = false;
      for (let tries = 0; tries < 300 && !waiting && !settled; tries++) {
        const [blocked] = await database.execute<{ count: number }>(
          sql`select count(*)::int as count from pg_stat_activity where ${holder} = any(pg_blocking_pids(pid))`,
        );
        waiting = Number(blocked?.count) > 0;
        if (!waiting) await Bun.sleep(10);
      }
      expect({ waiting, settled }).toEqual({ waiting: true, settled: false });
    } finally {
      release.resolve();
      await edit;
      await copying.catch(() => {});
    }

    const duplicate = await copying;
    expect(duplicate.outsideAgent).toBe(true);
    expect(await listOf(duplicate.id)).toEqual(WITHOUT_MEMORY);
    expect((await call(duplicate.id, "recall_personal_memory")).text).toContain(
      "not on the list",
    );
  });
});
