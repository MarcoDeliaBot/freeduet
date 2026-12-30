/**
 * D382 (docs/design/connect-your-ai.md, section 13.5 and 13.6): the plan sign-in store's two server routes.
 *
 * The routes are asked through their real guards: an administrator, at the computer or paired as a `computer` (D106); a
 * non-administrator, a phone paired as a `device`, an unpaired browser, a tunnel in single-user mode, a remote session and a hosted
 * deployment are refused on both routes, and agent-freeduet is not asked, so nothing is deleted. The answer has exactly four
 * keys; a token that the stand-in agent holds is in no answer and no audit row (a canary built at run time).
 */
import { afterEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Hono } from "hono";
import type { AuditSink } from "../src/audit";
import {
  createBrowserPairings,
  createMemoryPairingStore,
} from "../src/auth/browser-pairings";
import {
  type AuthService,
  createRequireUser,
  type RoleRepository,
} from "../src/auth/guards";
import { signInGate } from "../src/auth/install-secret";
import { remoteMayReach } from "../src/auth/remote-limits";
import {
  CONNECTION_PROVIDERS,
  createConnectionsRoutes,
} from "../src/freeduet/connections-routes";
import type { EnginesReach } from "../src/freeduet/engines-routes";
import { LOOPBACK_PEER } from "./support/loopback-peer";

const SECRET = "s".repeat(40);
const AGENT_TOKEN = `agent-${crypto.randomUUID()}`;
const SERVER_KEY = crypto.randomUUID(); // D442: agent-freeduet asks for it besides the token
const CANARY = `tok-${crypto.randomUUID()}${crypto.randomUUID()}`;
const TUNNEL = { "cf-connecting-ip": "203.0.113.9" };
const PATH = "/api/freeduet/connections/claude";

type Seen = { method: string; path: string; token: string | null };
const stubs: { stop: () => void }[] = [];
afterEach(() => {
  for (const stub of stubs.splice(0)) stub.stop();
});

/** A stand-in for agent-freeduet's two routes. It holds a sign-in that the real store would hold, and never returns it. */
function agent(reply?: (request: Request) => Response) {
  const seen: Seen[] = [];
  const state = { connected: true };
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(request) {
      const path = new URL(request.url).pathname;
      seen.push({
        method: request.method,
        path,
        token: request.headers.get("x-openbot-agent-token"),
      });
      if (reply) return reply(request);
      if (
        request.headers.get("x-openbot-agent-token") !== AGENT_TOKEN ||
        request.headers.get("x-freeduet-learning-key") !== SERVER_KEY
      )
        return Response.json({ error: "unauthorised" }, { status: 401 });
      if (request.method === "DELETE") {
        const removed = state.connected;
        state.connected = false;
        return Response.json({ removed });
      }
      return Response.json({
        connected: state.connected,
        provider: "claude",
        expiresAt: 1_900_000_000_000,
        lastCheckedAt: null,
        // What a bug could add; the server must not pass it on.
        token: CANARY,
        error: CANARY,
      });
    },
  });
  stubs.push({ stop: () => server.stop(true) });
  return {
    seen,
    state,
    reach: (
      environment: Record<string, string | undefined> = {},
    ): EnginesReach => ({
      environment,
      managedAgent: {
        endpoint: new URL(`http://127.0.0.1:${server.port}/`),
        token: AGENT_TOKEN,
        serverKey: SERVER_KEY,
      },
    }),
  };
}

async function setup(
  options: {
    role?: "admin" | "user";
    environment?: Record<string, string | undefined>;
    withGate?: boolean;
    withAudit?: boolean;
    reply?: (request: Request) => Response;
    noSession?: boolean;
    failingAudit?: boolean;
  } = {},
) {
  const { role = "admin", withGate = true, withAudit = true } = options;
  const stub = agent(options.reply);
  const gate = signInGate(
    { singleUser: false, port: 3001, installSecret: SECRET },
    createBrowserPairings({
      store: createMemoryPairingStore(),
      secret: SECRET,
      port: 3001,
    }),
  );
  if (!gate) throw new Error("no gate");
  const computer = await gate.pairings.issue(
    "person-1",
    "computer",
    "PC",
    "link",
  );
  const device = await gate.pairings.issue(
    "person-1",
    "device",
    "Phone",
    "code",
  );
  const events: {
    eventType: string;
    targetId?: string;
    payload?: unknown;
    actorUserId?: string;
  }[] = [];
  const audit: AuditSink = {
    record: async (event) => {
      if (options.failingAudit) throw new Error(`audit down ${CANARY}`);
      events.push(event as never);
    },
  };
  const auth: AuthService = {
    handler: () => new Response(null, { status: 204 }),
    api: {
      getSession: async () =>
        options.noSession
          ? null
          : { user: { id: "person-1", email: "p@openbot.test", role } },
    },
  };
  const roles: RoleRepository = { rolesForUser: async () => [] };
  const app = new Hono();
  app.route(
    "/api/freeduet/connections",
    createConnectionsRoutes(
      createRequireUser(auth, roles),
      () => stub.reach(options.environment),
      withGate ? gate : undefined,
      withAudit ? audit : undefined,
    ),
  );
  const call = (
    method: "GET" | "DELETE",
    headers: Record<string, string> = {},
    path = PATH,
  ) => app.request(path, { method, headers }, LOOPBACK_PEER);
  return { app, stub, events, computer, device, call };
}
const cookie = (setCookie: string) => ({
  cookie: setCookie.split(";")[0] as string,
});

describe("the routes, as the administrator at the computer", () => {
  test("GET answers the four keys and nothing else, no-store, and never the token", async () => {
    const t = await setup();
    const response = await t.call("GET", cookie(t.computer.setCookie));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const text = await response.text();
    expect(Object.keys(JSON.parse(text)).sort()).toEqual([
      "connected",
      "expiresAt",
      "lastCheckedAt",
      "provider",
    ]);
    expect(JSON.parse(text)).toEqual({
      connected: true,
      provider: "claude",
      expiresAt: 1_900_000_000_000,
      lastCheckedAt: null,
    });
    expect(text).not.toContain(CANARY);
    expect(t.stub.seen).toEqual([
      { method: "GET", path: "/connections/claude", token: AGENT_TOKEN },
    ]);
  });

  test("DELETE removes, writes one audit row with no token, and a second removal writes none", async () => {
    const t = await setup();
    const first = await t.call("DELETE", cookie(t.computer.setCookie));
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ removed: true });
    expect(t.events.length).toBe(1);
    expect(t.events[0]).toMatchObject({
      eventType: "configuration.changed",
      targetId: "claude",
      actorUserId: "person-1",
      payload: { change: "connection_removed", provider: "claude" },
    });
    expect(JSON.stringify(t.events)).not.toContain(CANARY);
    const second = await t.call("DELETE", cookie(t.computer.setCookie));
    expect(await second.json()).toEqual({ removed: false });
    expect(t.events.length).toBe(1);
    const after = await t.call("GET", cookie(t.computer.setCookie));
    expect(((await after.json()) as { connected: boolean }).connected).toBe(
      false,
    );
  });

  test("through a tunnel with a live computer pairing, and the audit row says so", async () => {
    const t = await setup();
    const response = await t.call("DELETE", {
      ...TUNNEL,
      ...cookie(t.computer.setCookie),
    });
    expect(response.status).toBe(200);
    expect(t.events[0]?.payload).toMatchObject({ via: "tunnel" });
  });

  test("an audit record that fails after the delete still answers removed, and logs one line with no token", async () => {
    const t = await setup();
    const errors: string[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.join(" "));
    };
    try {
      // Replace the sink's behaviour through a second app whose sink throws.
      const failing = await setup({ failingAudit: true });
      const response = await failing.call(
        "DELETE",
        cookie(failing.computer.setCookie),
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ removed: true });
      expect(failing.stub.state.connected).toBe(false);
    } finally {
      console.error = original;
    }
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain("could not be written");
    expect(errors[0]).not.toContain(CANARY);
    expect(t.events).toEqual([]);
  });

  test("an unknown provider is 404 and the agent is not asked", async () => {
    const t = await setup();
    for (const name of ["codex", "CLAUDE", "claude%2F..%2Fx"]) {
      for (const method of ["GET", "DELETE"] as const) {
        const response = await t.call(
          method,
          cookie(t.computer.setCookie),
          `/api/freeduet/connections/${name}`,
        );
        expect(response.status).toBe(404);
      }
    }
    expect(t.stub.seen).toEqual([]);
    expect(CONNECTION_PROVIDERS).toEqual(["claude"]);
  });

  test("no audit sink: the removal is refused and nothing is deleted", async () => {
    const t = await setup({ withAudit: false });
    const response = await t.call("DELETE", cookie(t.computer.setCookie));
    expect(response.status).toBe(503);
    expect(t.stub.seen).toEqual([]);
  });

  test("an agent with no key set up, or one that does not answer, is one word, never content", async () => {
    const notSet = await setup({
      reply: () => Response.json({ error: "not_set_up" }, { status: 503 }),
    });
    const a = await notSet.call("GET", cookie(notSet.computer.setCookie));
    expect(a.status).toBe(503);
    expect(await a.json()).toEqual({ error: "not_set_up" });
    const broken = await setup({
      reply: () => new Response(`boom ${CANARY}`, { status: 500 }),
    });
    const b = await broken.call("GET", cookie(broken.computer.setCookie));
    expect(b.status).toBe(503);
    expect(await b.json()).toEqual({ error: "unreachable" });
    const d = await broken.call("DELETE", cookie(broken.computer.setCookie));
    expect(d.status).toBe(503);
    expect(broken.events).toEqual([]);
  });
});

describe("refused on both routes, with nothing asked of the agent and nothing deleted", () => {
  const both = async (
    t: Awaited<ReturnType<typeof setup>>,
    headers: Record<string, string>,
    status: number,
  ) => {
    for (const method of ["GET", "DELETE"] as const) {
      const response = await t.call(method, headers);
      expect(response.status).toBe(status);
      expect(JSON.stringify(await response.json())).not.toContain(CANARY);
    }
    expect(t.stub.seen).toEqual([]);
    expect(t.events).toEqual([]);
    expect(t.stub.state.connected).toBe(true);
  };

  test("a non-administrator, even with a computer pairing", async () => {
    const t = await setup({ role: "user" });
    await both(t, cookie(t.computer.setCookie), 403);
  });

  test("a phone paired as a device, through a tunnel", async () => {
    const t = await setup();
    await both(t, { ...TUNNEL, ...cookie(t.device.setCookie) }, 403);
  });

  test("an unpaired browser through a tunnel", async () => {
    const t = await setup();
    await both(t, { ...TUNNEL }, 403);
  });

  test("a tunnel in single-user mode (no gate)", async () => {
    const t = await setup({ withGate: false });
    await both(t, { ...TUNNEL }, 403);
  });

  test("a hosted deployment, for everybody", async () => {
    const t = await setup({ environment: { FREEDUET_DEPLOYMENT: "hosted" } });
    await both(t, cookie(t.computer.setCookie), 404);
  });

  test("a request with no session, even with the agent's own token header, is the sign-in guard's 401", async () => {
    const t = await setup({ noSession: true });
    await both(t, { "x-openbot-agent-token": AGENT_TOKEN }, 401);
  });

  test("a remote session never reaches either route (remote-limits.ts)", () => {
    for (const method of ["GET", "DELETE", "PUT", "POST"]) {
      expect(remoteMayReach(method, PATH)).toBe(false);
      expect(remoteMayReach(method, "/api/freeduet/connections/claude/")).toBe(
        false,
      );
      expect(remoteMayReach(method, "/api/freeduet/%63onnections/claude")).toBe(
        false,
      );
    }
  });
});

describe("no hand-off and no tool reaches these routes", () => {
  const SRC = join(import.meta.dir, "..", "src");
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(join(dir, entry.name))
        : entry.name.endsWith(".ts")
          ? [join(dir, entry.name)]
          : [],
    );

  test("only app.ts imports the routes, and no file under src names the path outside them", () => {
    const sources = files(SRC).map((file) => ({
      file,
      text: readFileSync(file, "utf8"),
    }));
    const importers = sources
      .filter(
        (s) =>
          /connections-routes/.test(s.text) &&
          !s.file.endsWith("connections-routes.ts"),
      )
      .map((s) => s.file.slice(SRC.length + 1));
    // D383 (phase 3a): the sign-in routes import `statusOf` from here, on purpose, and nothing else does.
    expect(importers.sort()).toEqual([
      "app.ts",
      "freeduet/claude-sign-in-routes.ts",
    ]);
    const namers = sources
      .filter((s) => s.text.includes("/api/freeduet/connections"))
      .map((s) => s.file.slice(SRC.length + 1))
      .sort();
    // The two files that decide the path (the route's own comment, the remote ledger) and the one that mounts it.
    // D383: and the sign-in routes' own comment.
    expect(namers).toEqual([
      "app.ts",
      "auth/remote-limits.ts",
      "freeduet/claude-sign-in-routes.ts",
      "freeduet/connections-routes.ts",
    ]);
  });

  test("the server tools (engines_overview, Dax's) call functions and never this path", () => {
    for (const name of [
      "freeduet/engines-overview-tool.ts",
      "freeduet/dax-tools.ts",
    ]) {
      const text = readFileSync(join(SRC, name), "utf8");
      expect(text).not.toContain("connections");
    }
  });

  test("the server never holds the connections key", () => {
    const named = files(SRC).filter((f) =>
      readFileSync(f, "utf8").includes("FREEDUET_CONNECTIONS_KEY"),
    );
    expect(named).toEqual([]);
  });
});
