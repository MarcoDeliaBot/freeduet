/**
 * D287: the paid card's two routes (Save, and the one button that switches it off). The person's own API credits spend real money, so
 * the same guards as a card change hold (an administrator at the computer, never through a tunnel, never without an audit row), the key
 * is forwarded once and is in no answer and no audit row, a limit that is missing is refused by the agent with one word, and the card
 * the page gets back carries only numbers and words from closed lists.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import {
  createRequireUser,
  type AuthService,
  type RoleRepository,
} from "../src/auth/guards";
import type { EngineChoices } from "../src/freeduet/engine-choices";
import {
  createEnginesRoutes,
  type EnginesReach,
} from "../src/freeduet/engines-routes";
import { LOOPBACK_PEER } from "./support/loopback-peer";

const TOKEN = "paid-agent-token";
const KEY = `canary-${"d287"}-server-key-77c1e0`;

const CARD = {
  id: "google-paid",
  tag: "paid",
  enabled: true,
  baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
  model: "gemini-2.5-flash",
  keySaved: true,
  needsKey: true,
  cloud: true,
  forMembers: true,
  forAssistants: true,
  blocked: null,
  addressFixed: true,
  useFor: { available: ["freeduet", "chef"], chosen: ["chef"] },
  paid: {
    models: ["gemini-2.5-flash", 5, "x".repeat(300)],
    currency: "USD",
    priceReadOn: "2026-12-02",
    capMonthly: 9,
    capDaily: 0.9,
    spentMonth: 1.25,
    spentToday: 0.4,
    unknownTurns: 0,
    held: "weird",
    heldUntil: null,
    sharedCap: 9,
    sharedWith: ["zai-paid", "not-a-card", 5],
    sharedByHand: 2,
    secretPath: "/data/keys/google-paid",
    key: KEY,
  },
  secretPath: "/data/keys/google-paid",
  key: KEY,
};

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
      if (request.headers.get("x-openbot-agent-token") !== TOKEN)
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
    },
  };
  return {
    seen,
    reach,
    calls: () => seen.filter((c) => c.path.startsWith("/engines/panel")),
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

const SAVE = {
  key: KEY,
  monthlyCap: 9,
  model: "gemini-2.5-flash",
  members: ["chef"],
};

describe("Save on a paid card", () => {
  test("is forwarded once with the key, answered with the card and the test, and recorded without the key", async () => {
    const stub = agent(() =>
      Response.json({ provider: CARD, test: { ok: true, code: "ok" } }),
    );
    const { call, events } = setup(stub.reach);
    const answer = await call("PUT", "/providers/google-paid/paid", SAVE);
    const text = await answer.text();
    expect(answer.status).toBe(200);
    expect(answer.headers.get("cache-control")).toBe("no-store");
    expect(JSON.parse(stub.calls()[0]?.body ?? "{}")).toEqual({
      key: KEY,
      monthlyCap: 9,
      model: "gemini-2.5-flash",
      replaceCap: false, // D287 review: no tick, no replacement of a shared limit
      members: ["chef"],
    });
    expect(stub.calls()[0]?.path).toBe("/engines/panel/google-paid/paid");
    const body = JSON.parse(text);
    expect(body.test).toEqual({ ok: true, code: "ok" });
    expect(text).not.toContain(KEY);
    expect(text).not.toContain("secretPath");
    expect(text).not.toContain("/data/keys");
    // The card carries only the closed shape: models are short strings, a held word outside the list is dropped.
    expect(body.provider.paid).toEqual({
      models: ["gemini-2.5-flash"],
      currency: "USD",
      priceReadOn: "2026-12-02",
      capMonthly: 9,
      capDaily: 0.9,
      spentMonth: 1.25,
      spentToday: 0.4,
      unknownTurns: 0,
      held: null,
      heldUntil: null,
      sharedCap: 9,
      sharedWith: ["zai-paid"], // the card's own list is closed: an id that is not a card, and a number, are dropped
      sharedByHand: 2,
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      eventType: "configuration.changed",
      targetType: "engine_provider",
      targetId: "google-paid",
      actorUserId: "person-1",
    });
    const row = JSON.stringify(events[0]);
    expect(row).toContain("engine_paid_saved");
    expect(row).toContain('"monthlyCap":9');
    expect(row).not.toContain(KEY);
  });

  test("without a limit the agent refuses with one word and the answer is a sentence from the closed list", async () => {
    const stub = agent(() =>
      Response.json({ error: "cap_first" }, { status: 400 }),
    );
    const { call, events } = setup(stub.reach);
    const answer = await call("PUT", "/providers/google-paid/paid", {
      ...SAVE,
      monthlyCap: null,
    });
    const body = await answer.json();
    expect(answer.status).toBe(400);
    expect(body.code).toBe("cap_first");
    expect(body.error).toContain("monthly limit");
    expect(JSON.stringify(body)).not.toContain(KEY);
    expect(events).toHaveLength(0); // nothing changed, nothing recorded
  });

  test("an odd cap or key is forwarded as null, never as something the agent might read as a number", async () => {
    const stub = agent(() =>
      Response.json({ error: "cap_first" }, { status: 400 }),
    );
    const { call } = setup(stub.reach);
    await call("PUT", "/providers/google-paid/paid", {
      key: { a: 1 },
      monthlyCap: { n: 9 },
      model: 5,
    });
    expect(JSON.parse(stub.calls()[0]?.body ?? "{}")).toEqual({
      key: null,
      monthlyCap: null,
      model: null,
      replaceCap: false,
    });
  });

  test("a non-administrator, a tunnel and a missing audit are all refused and nothing reaches the agent", async () => {
    const stub = agent(() =>
      Response.json({ provider: CARD, test: { ok: true, code: "ok" } }),
    );
    expect(
      (
        await setup(stub.reach, { role: "user" }).call(
          "PUT",
          "/providers/google-paid/paid",
          SAVE,
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await setup(stub.reach, { role: "user" }).call(
          "DELETE",
          "/providers/google-paid/paid",
        )
      ).status,
    ).toBe(403);
    const tunnelled = await setup(stub.reach).call(
      "PUT",
      "/providers/google-paid/paid",
      SAVE,
      { "cf-connecting-ip": "203.0.113.9" },
    );
    expect(tunnelled.status).toBe(403);
    expect(await tunnelled.text()).not.toContain(KEY);
    const noAudit = await setup(stub.reach, { audit: false }).call(
      "PUT",
      "/providers/google-paid/paid",
      SAVE,
    );
    expect(noAudit.status).toBe(503);
    expect(await noAudit.text()).not.toContain(KEY);
    expect(
      (
        await setup(stub.reach, { audit: false }).call(
          "DELETE",
          "/providers/google-paid/paid",
        )
      ).status,
    ).toBe(503);
    expect(stub.calls()).toHaveLength(0);
  });

  test("a provider the service does not know is refused before it is forwarded", async () => {
    const stub = agent(() => Response.json({}));
    const { call } = setup(stub.reach);
    expect((await call("PUT", "/providers/nothing/paid", SAVE)).status).toBe(
      404,
    );
    expect((await call("DELETE", "/providers/..%2Fadmin/paid")).status).toBe(
      404,
    );
    expect(stub.calls()).toHaveLength(0);
  });

  test("a blocked provider answers with its word and the page shows the reason", async () => {
    const stub = agent(() =>
      Response.json({ error: "no_price" }, { status: 400 }),
    );
    const { call, events } = setup(stub.reach);
    const answer = await call("PUT", "/providers/openai-api/paid", SAVE);
    const body = await answer.json();
    expect(body.code).toBe("no_price");
    expect(body.error).toContain("price page");
    expect(events).toHaveLength(0);
  });
});

describe("switching a paid card off", () => {
  test("is one DELETE, recorded, and answered with the card", async () => {
    const off = { ...CARD, enabled: false };
    const stub = agent(() => Response.json({ provider: off }));
    const { call, events } = setup(stub.reach);
    const answer = await call("DELETE", "/providers/google-paid/paid");
    expect(answer.status).toBe(200);
    expect((await answer.json()).provider.enabled).toBe(false);
    expect(stub.calls()[0]).toMatchObject({
      method: "DELETE",
      path: "/engines/panel/google-paid/paid",
    });
    expect(JSON.stringify(events[0])).toContain("engine_paid_switched_off");
  });
});

describe("the list", () => {
  test("shows a blocked paid card with the word no_price and a switched-on one with its numbers", async () => {
    const stub = agent(() =>
      Response.json({
        editable: true,
        reason: null,
        providers: [
          CARD,
          {
            ...CARD,
            id: "openai-api",
            blocked: "no_price",
            enabled: false,
            paid: null,
            useFor: null,
          },
        ],
      }),
    );
    const body = await (await setup(stub.reach).call("GET", "")).json();
    expect(
      body.providers.map((c: { id: string; blocked: string | null }) => [
        c.id,
        c.blocked,
      ]),
    ).toEqual([
      ["google-paid", null],
      ["openai-api", "no_price"],
    ]);
    expect(body.providers[1].paid).toBeNull();
    expect(body.providers[0].paid.capMonthly).toBe(9);
  });
});

describe("D287 review", () => {
  test("a replaced shared limit needs a real tick: only the boolean true is forwarded, anything else is false", async () => {
    const stub = agent(() =>
      Response.json({ provider: CARD, test: { ok: true, code: "ok" } }),
    );
    const { call } = setup(stub.reach);
    await call("PUT", "/providers/google-paid/paid", {
      ...SAVE,
      replaceCap: "yes",
    });
    await call("PUT", "/providers/google-paid/paid", {
      ...SAVE,
      replaceCap: true,
    });
    const sent = stub.calls().map((c) => JSON.parse(c.body).replaceCap);
    expect(sent).toEqual([false, true]);
  });

  test("the agent's cap_replace word is answered with its sentence, and the shared-limit facts of a card are closed lists and numbers", async () => {
    const stub = agent((_request, path) =>
      path.endsWith("/paid")
        ? Response.json(
            { error: "cap_replace", code: "cap_replace" },
            { status: 409 },
          )
        : Response.json({}),
    );
    const { call } = setup(stub.reach);
    const answer = await call("PUT", "/providers/google-paid/paid", SAVE);
    expect(answer.status).toBe(409);
    expect(JSON.stringify(await answer.json())).toContain(
      "share one monthly limit",
    );
    const listing = agent(() =>
      Response.json({ editable: true, reason: null, providers: [CARD] }),
    );
    const view = setup(listing.reach);
    const list = await (await view.call("GET", "")).json();
    const paid = list.providers.find(
      (c: { id: string }) => c.id === "google-paid",
    ).paid;
    expect(paid.sharedCap).toBe(9);
    expect(paid.sharedWith).toEqual(["zai-paid"]);
    expect(paid.sharedByHand).toBe(2);
  });

  test("the clear button is one POST, recorded, and answered with the card", async () => {
    const stub = agent(() => Response.json({ provider: CARD, cleared: 2 }));
    const { call, events } = setup(stub.reach);
    const answer = await call(
      "POST",
      "/providers/google-paid/paid/clear-unknown",
    );
    expect(answer.status).toBe(200);
    expect(stub.calls()[0]).toMatchObject({
      method: "POST",
      path: "/engines/panel/google-paid/paid/clear-unknown",
    });
    expect(JSON.stringify(events[0])).toContain("engine_paid_unknown_cleared");
    expect(JSON.stringify(events[0])).toContain('"cleared":2'); // how many turns were cleared is in the audit row
  });

  test("hosted FreeDuet does not run a person's own paid engines: the three routes answer 404 and nothing reaches the agent", async () => {
    const stub = agent(() => Response.json({ provider: CARD }));
    const hosted = {
      ...stub.reach,
      environment: { FREEDUET_DEPLOYMENT: "hosted" },
    };
    const { call, events } = setup(hosted);
    for (const [method, path, body] of [
      ["PUT", "/providers/google-paid/paid", SAVE],
      ["DELETE", "/providers/google-paid/paid", undefined],
      ["POST", "/providers/google-paid/paid/clear-unknown", undefined],
    ] as const)
      expect((await call(method, path, body)).status).toBe(404);
    expect(stub.calls()).toEqual([]);
    expect(events).toEqual([]);
  });
});
