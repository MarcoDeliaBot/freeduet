import { afterAll, afterEach, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createAgentRoutes } from "../src/agents/routes";
import { createAuditStore } from "../src/audit";
import { createDevRequireUser } from "../src/auth/dev-actor";
import { initializeDevActorUser } from "../src/auth/dev-actor";
import type { AppVariables } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import { agentProfiles, agents, auditEvents, users } from "../src/db/schema";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { LOOPBACK_PEER } from "./support/loopback-peer";

/**
 * D305: opening a Bot on a member's own server to everybody is an administrator's call.
 *
 * Through the real routes, the real store, the real audit trail and a real database. What is proved:
 *   - a person who is not an administrator is refused (403, code, nothing saved, one `bot.share_refused`
 *     row with the endpoint host and no key) on create and on edit when the Bot would be public AND have an
 *     endpoint that is not the deployment's own;
 *   - an edit that leaves the address out of the request still counts the address the Bot already has;
 *   - an administrator, and the single-user person (an administrator), are allowed;
 *   - private with an endpoint, and public without one, still work for anybody;
 *   - a Bot that is already public with its endpoint can still be edited, and is not touched.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const store = createAgentProfileStore(database, undefined);
const audit = createAuditStore(database);
const prefix = `share-${randomUUID()}`;
const createdUserIds: string[] = [];
const ownedByRun = () => createdUserIds.splice(0);

const FOREIGN = "https://partner.example/ag-ui";
const OTHER_FOREIGN = "https://elsewhere.example/ag-ui";
const OWN = "https://box.example/ag-ui";
const ALSO_OWN = "https://harness.example/ag-ui";
/** A key in a request: it must appear in no audit row. */
const KEY_VALUE = ["sk", "share", randomUUID().replaceAll("-", "")].join("-");

afterEach(async () => {
  for (const userId of ownedByRun()) {
    const owned = await database
      .select({ agentId: agentProfiles.agentId })
      .from(agentProfiles)
      .where(eq(agentProfiles.ownerUserId, userId));
    if (owned.length > 0) {
      await database.delete(agents).where(
        inArray(
          agents.id,
          owned.map((row) => row.agentId),
        ),
      );
    }
    // The person's row stays: the trail is append-only and keeps a reference to it. The id is unique to this run.
  }
});

afterAll(async () => {
  await database.$client.close();
});

async function person(role: "admin" | "user"): Promise<AgentActor> {
  const id = `${prefix}-${role}-${randomUUID()}`;
  await database
    .insert(users)
    .values({ id, email: `${id}@example.test`, name: "Share Test" });
  createdUserIds.push(id);
  return { id, role };
}

function appFor(actor: AgentActor) {
  const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", {
      id: actor.id,
      email: `${actor.id}@example.test`,
      role: actor.role,
    });
    await next();
  };
  return routesWith(requireUser);
}

function routesWith(requireUser: MiddlewareHandler<{ Variables: AppVariables }>) {
  return new Hono<{ Variables: AppVariables }>().route(
    "/api/agents",
    createAgentRoutes(
      store,
      requireUser,
      false,
      audit,
      undefined,
      undefined,
      true,
      OWN,
      undefined,
      { token: "t", endpoints: [OWN, ALSO_OWN] },
    ),
  );
}

type TestApp = ReturnType<typeof appFor>;

const body = (extra: Record<string, unknown>) => ({
  name: "Partner Bot",
  title: "Partner assistant",
  roleDescription: "Answers partner questions.",
  visibility: "private",
  ...extra,
});

function send(
  app: TestApp,
  method: "POST" | "PATCH",
  path: string,
  payload: Record<string, unknown>,
  env?: unknown,
) {
  return app.request(
    `http://openbot.test${path}`,
    {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
    env as never,
  );
}

async function refusals(actor: AgentActor) {
  return database
    .select()
    .from(auditEvents)
    .where(
      and(
        eq(auditEvents.eventType, "bot.share_refused"),
        sql`${auditEvents.payload}->>'actor' = ${`${actor.id}@example.test`}`,
      ),
    );
}

async function ownedCount(actor: AgentActor) {
  const rows = await database
    .select({ id: agentProfiles.agentId })
    .from(agentProfiles)
    .where(eq(agentProfiles.ownerUserId, actor.id));
  return rows.length;
}

describe("creating a Bot", () => {
  test("a non-administrator is refused public with an endpoint of their own: 403, nothing saved, one audit row", async () => {
    const actor = await person("user");
    const response = await send(
      appFor(actor),
      "POST",
      "/api/agents",
      body({
        visibility: "public",
        endpoint: `${FOREIGN}?token=abc`,
        auth: { header: "authorization", value: KEY_VALUE },
      }),
    );

    expect(response.status).toBe(403);
    const answer = (await response.json()) as { code?: string; error: string };
    expect(answer.code).toBe("bot_share_admin_only");
    expect(await ownedCount(actor)).toBe(0);

    const rows = await refusals(actor);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.payload).toMatchObject({
      route: "create",
      visibility: "public",
      endpointHost: "partner.example",
    });
    // The host and nothing else: no path, no query, never the key.
    const written = JSON.stringify(rows[0]?.payload);
    expect(written).not.toContain("token=abc");
    expect(written).not.toContain(KEY_VALUE);
    expect(written).not.toContain("/ag-ui");
  });

  test("an administrator is allowed", async () => {
    const actor = await person("admin");
    const response = await send(
      appFor(actor),
      "POST",
      "/api/agents",
      body({ visibility: "public", endpoint: FOREIGN }),
    );
    expect(response.status).toBe(201);
    expect(await refusals(actor)).toHaveLength(0);
  });

  test("a non-administrator may still make it private with an endpoint, or public with no endpoint, or public on the deployment's own addresses", async () => {
    const actor = await person("user");
    const app = appFor(actor);
    expect(
      (
        await send(
          app,
          "POST",
          "/api/agents",
          body({ visibility: "private", endpoint: FOREIGN }),
        )
      ).status,
    ).toBe(201);
    expect(
      (await send(app, "POST", "/api/agents", body({ visibility: "public" })))
        .status,
    ).toBe(201);
    for (const own of [OWN, `${OWN}/`, ALSO_OWN]) {
      expect(
        (
          await send(
            app,
            "POST",
            "/api/agents",
            body({ visibility: "public", endpoint: own }),
          )
        ).status,
      ).toBe(201);
    }
    expect(await refusals(actor)).toHaveLength(0);
  });

  test("single-user mode: the person at this machine is the administrator and is allowed", async () => {
    await initializeDevActorUser(database, true);
    const app = routesWith(createDevRequireUser({ loopbackOnly: true }));
    const response = await send(
      app,
      "POST",
      "/api/agents",
      body({ visibility: "public", endpoint: FOREIGN }),
      LOOPBACK_PEER,
    );
    expect(response.status).toBe(201);
    const created = (await response.json()) as { agent: { id: string } };
    await database.delete(agents).where(eq(agents.id, created.agent.id));
  });
});

describe("editing a Bot", () => {
  async function makeBot(
    actor: AgentActor,
    extra: Record<string, unknown>,
  ): Promise<string> {
    const admin = appFor({ id: actor.id, role: "admin" });
    const response = await send(admin, "POST", "/api/agents", body(extra));
    expect(response.status).toBe(201);
    return ((await response.json()) as { agent: { id: string } }).agent.id;
  }

  async function visibilityOf(id: string) {
    const [row] = await database
      .select({ visibility: agentProfiles.visibility })
      .from(agentProfiles)
      .where(eq(agentProfiles.agentId, id));
    return row?.visibility;
  }

  test("a non-administrator is refused opening a private Bot with an endpoint, and it stays private", async () => {
    const actor = await person("user");
    const id = await makeBot(actor, { endpoint: FOREIGN });
    const response = await send(
      appFor(actor),
      "PATCH",
      `/api/agents/${id}`,
      body({ visibility: "public", endpoint: FOREIGN }),
    );
    expect(response.status).toBe(403);
    expect(await visibilityOf(id)).toBe("private");
    const rows = await refusals(actor);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.targetId).toBe(id);
    expect(rows[0]?.payload).toMatchObject({
      route: "update",
      endpointHost: "partner.example",
    });
  });

  test("leaving the address out of the edit does not get round it: the Bot's own stored address counts", async () => {
    const actor = await person("user");
    const id = await makeBot(actor, { endpoint: FOREIGN });
    const response = await send(
      appFor(actor),
      "PATCH",
      `/api/agents/${id}`,
      body({ visibility: "public" }),
    );
    expect(response.status).toBe(403);
    expect(await visibilityOf(id)).toBe("private");
    expect(await refusals(actor)).toHaveLength(1);
  });

  test("an administrator may open it; a non-administrator may keep it private or edit it as before", async () => {
    const actor = await person("user");
    const id = await makeBot(actor, { endpoint: FOREIGN });
    const admin = await person("admin");
    expect(
      (
        await send(
          appFor(admin),
          "PATCH",
          `/api/agents/${id}`,
          body({ visibility: "public", endpoint: FOREIGN }),
        )
      ).status,
    ).toBe(200);
    expect(await visibilityOf(id)).toBe("public");

    const privateOne = await makeBot(actor, { endpoint: FOREIGN });
    expect(
      (
        await send(
          appFor(actor),
          "PATCH",
          `/api/agents/${privateOne}`,
          body({ visibility: "private", title: "Renamed" }),
        )
      ).status,
    ).toBe(200);
    expect(await refusals(actor)).toHaveLength(0);
  });

  test("a Bot already public with its endpoint is left as it is: its owner may edit the title, not point it somewhere else", async () => {
    const actor = await person("user");
    const id = await makeBot(actor, {
      visibility: "public",
      endpoint: FOREIGN,
    });
    const app = appFor(actor);
    const retitled = await send(
      app,
      "PATCH",
      `/api/agents/${id}`,
      body({ visibility: "public", title: "New title" }),
    );
    expect(retitled.status).toBe(200);
    expect(await visibilityOf(id)).toBe("public");

    const moved = await send(
      app,
      "PATCH",
      `/api/agents/${id}`,
      body({ visibility: "public", endpoint: OTHER_FOREIGN }),
    );
    expect(moved.status).toBe(403);
    expect(await refusals(actor)).toHaveLength(1);
  });
});
