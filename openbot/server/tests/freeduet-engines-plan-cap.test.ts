/**
 * D403: the cap on the plan's weekly use on the Engines routes. Only an administrator reads it; only the administrator at the computer changes it;
 * only a boolean is forwarded to agent-freeduet; what is saved is read back from the agent's answer; a change that cannot be
 * recorded is not made.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import {
  type AuthService,
  createRequireUser,
  type RoleRepository,
} from "../src/auth/guards";
import type { EngineChoices } from "../src/freeduet/engine-choices";
import {
  createEnginesRoutes,
  type EnginesReach,
} from "../src/freeduet/engines-routes";
import { LOOPBACK_PEER } from "./support/loopback-peer";

const TOKEN = "plan-cap-agent-token";
const SERVER_KEY = crypto.randomUUID(); // D442: agent-freeduet asks for it besides the token

type Seen = { method: string; path: string; body: string };
const stubs: { stop: () => void }[] = [];
afterEach(() => {
  for (const stub of stubs.splice(0)) stub.stop();
});

function agent(panel: (request: Request, path: string) => Response) {
  const seen: Seen[] = [];
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      const path = new URL(request.url).pathname;
      seen.push({ method: request.method, path, body: await request.text() });
      if (
        request.headers.get("x-openbot-agent-token") !== TOKEN ||
        request.headers.get("x-freeduet-learning-key") !== SERVER_KEY
      )
        return Response.json({ error: "unauthorised" }, { status: 401 });
      if (path === "/engines")
        return Response.json({
          engines: [
            { id: "claude", label: "Claude Code", kind: "cli", state: "ready" },
          ],
          members: [],
          choices_version: 1,
        });
      return panel(request, path);
    },
  });
  stubs.push({ stop: () => server.stop(true) });
  const reach: EnginesReach = {
    environment: {},
    managedAgent: {
      endpoint: new URL(`http://127.0.0.1:${server.port}/`),
      token: TOKEN,
      serverKey: SERVER_KEY,
    },
  };
  return {
    seen,
    reach,
    maskingCalls: () =>
      seen.filter((call) => call.path === "/engines/plan-cap"),
  };
}

function setup(
  reach: EnginesReach,
  options: { role?: "admin" | "user"; audit?: boolean } = {},
) {
  const events: Record<string, unknown>[] = [];
  const auth: AuthService = {
    handler: () => new Response(null, { status: 204 }),
    api: {
      getSession: async () => ({
        user: {
          id: "person-1",
          email: "p@openbot.test",
          role: options.role ?? "admin",
        },
      }),
    },
  };
  const roles: RoleRepository = { rolesForUser: async () => [] };
  const choices = {
    load: async () => {},
    current: () => ({ state: "ready", members: new Map() }),
  } as unknown as EngineChoices;
  const app = new Hono();
  app.route(
    "/api/freeduet/engines",
    createEnginesRoutes(
      createRequireUser(auth, roles),
      () => reach,
      choices,
      undefined,
      options.audit === false
        ? undefined
        : { record: async (event) => void events.push(event as never) },
    ),
  );
  const call = (
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) =>
    app.request(
      `/api/freeduet/engines${path}`,
      {
        method,
        headers: { "content-type": "application/json", ...headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
      LOOPBACK_PEER,
    );
  return { call, events };
}

const ok = (body: unknown) => Response.json(body);
const URL_CAP = "/plan-cap";
const READ = {
  engine: "claude-code",
  percent: 50,
  used: 0.42,
  resets_at: "2100-01-01T00:00:00+00:00",
  seen_at: 1,
  held: false,
};

describe("the cap on the plan's weekly use", () => {
  test("an administrator reads it, cut to four plain fields", async () => {
    const stub = agent(() => ok({ ...READ, secret: "no" }));
    const { call } = setup(stub.reach);
    const response = await call("GET", URL_CAP);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      percent: 50,
      used: 0.42,
      resetsAt: "2100-01-01T00:00:00+00:00",
      held: false,
      inForce: true,
    });
  });

  test("a non-administrator may not read or change it, and nothing reaches the agent", async () => {
    const stub = agent(() => ok(READ));
    const { call, events } = setup(stub.reach, { role: "user" });
    expect((await call("GET", URL_CAP)).status).toBe(403);
    expect((await call("PUT", URL_CAP, { percent: 10 })).status).toBe(403);
    expect(stub.maskingCalls()).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  test("an agent that says the cap is not in force is passed on", async () => {
    const stub = agent(() => ok({ ...READ, in_force: false }));
    const { call } = setup(stub.reach);
    expect((await (await call("GET", URL_CAP)).json()).inForce).toBe(false);
  });

  test("an agent that does not answer reads as unknown, not as off", async () => {
    const stub = agent(() => new Response("no", { status: 500 }));
    const { call } = setup(stub.reach);
    expect(await (await call("GET", URL_CAP)).json()).toEqual({
      percent: null,
      unknown: true,
    });
  });

  test("a change forwards the percent, reads back the agent's answer and is recorded", async () => {
    const stub = agent(() => ok({ ...READ, percent: 60 }));
    const { call, events } = setup(stub.reach);
    const response = await call("PUT", URL_CAP, { percent: 60 });
    expect(response.status).toBe(200);
    expect((await response.json()).percent).toBe(60);
    expect(JSON.parse(stub.maskingCalls()[0]?.body ?? "")).toEqual({
      percent: 60,
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      eventType: "configuration.changed",
      targetType: "engine_plan_cap",
      actorUserId: "person-1",
      payload: { change: "engine_plan_cap_changed", newValue: 60 },
    });
  });

  test("null takes the cap away", async () => {
    const stub = agent(() => ok({ ...READ, percent: null }));
    const { call, events } = setup(stub.reach);
    expect((await call("PUT", URL_CAP, { percent: null })).status).toBe(200);
    expect(events[0]).toMatchObject({ payload: { newValue: null } });
  });

  test("anything but a whole percent from 1 to 99 or null is refused before the agent is asked", async () => {
    const stub = agent(() => ok(READ));
    const { call, events } = setup(stub.reach);
    for (const bad of [
      { percent: "50" },
      { percent: 0 },
      { percent: 100 },
      { percent: 12.5 },
      { percent: true },
      {},
      null,
    ]) {
      expect((await call("PUT", URL_CAP, bad)).status).toBe(400);
    }
    expect(stub.maskingCalls()).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  test("a request through a tunnel is refused and nothing reaches the agent", async () => {
    const stub = agent(() => ok(READ));
    const { call, events } = setup(stub.reach);
    const answer = await call(
      "PUT",
      URL_CAP,
      { percent: 50 },
      { "cf-connecting-ip": "203.0.113.9" },
    );
    expect(answer.status).toBe(403);
    expect(stub.maskingCalls()).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  test("with nowhere to record the change, it is not made", async () => {
    const stub = agent(() => ok(READ));
    const { call } = setup(stub.reach, { audit: false });
    expect((await call("PUT", URL_CAP, { percent: 50 })).status).toBe(503);
    expect(stub.maskingCalls()).toHaveLength(0);
  });

  test("an agent that cannot save it is said so and nothing is recorded", async () => {
    const stub = agent(() => new Response("no", { status: 500 }));
    const { call, events } = setup(stub.reach);
    expect((await call("PUT", URL_CAP, { percent: 50 })).status).toBe(502);
    expect(events).toHaveLength(0);
  });
});
