import { describe, expect, test } from "bun:test";
import type { MiddlewareHandler } from "hono";
import type { AuditEventInput } from "../src/audit";
import type { AppVariables, AuthenticatedActor } from "../src/auth/guards";
import { createComputerGateway } from "../src/computer/gateway";
import type { ActionPolicy } from "../src/computer/policy";
import type { PolicyStore } from "../src/computer/policy-store";
import { createComputerRoutes } from "../src/computer/routes";

/**
 * A page rendered and checked for the person (D416): the real route, gateway, policy and audit row,
 * with only the network to the computer faked. It is decided and recorded as a download of the file.
 */
const member: AuthenticatedActor = {
  id: "user-1",
  email: "member@openbot.test",
  role: "user",
};

function asActor(): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (context, next) => {
    context.set("actor", member);
    await next();
  };
}

const allow: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };
const REPORT = { path: "out/shop.html", bytes: 12, sizes: [] };

function setUp(
  policy: ActionPolicy = allow,
  canUse = true,
  answer: () => Response = () => Response.json(REPORT),
) {
  const rows: AuditEventInput[] = [];
  const asked: { path: string; payload: unknown }[] = [];
  // The real transport, with only the network faked.
  const fetchImpl = (async (url: string | URL, init?: RequestInit) => {
    asked.push({
      path: new URL(String(url)).pathname,
      payload: JSON.parse(String(init?.body)),
    });
    return answer();
  }) as unknown as typeof fetch;
  const gateway = createComputerGateway({
    provider: {
      name: "shared",
      isolation: "shared",
      locate: async () => "http://agent-computer:4200",
      sessionOf: async () => ({ session: "s" }),
    } as never,
    fetchImpl,
    policy: () => policy,
    auditStore: {
      insert: async (event: AuditEventInput) => {
        rows.push(event);
      },
    },
    snapshots: {
      save: async () => {},
      load: async () => undefined,
      clear: async () => {},
    } as never,
  });
  const app = createComputerRoutes(
    gateway,
    {} as PolicyStore,
    asActor(),
    async () => canUse,
  );
  const render = (body: unknown) =>
    app.request("http://openbot.test/bot-17/files/render", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  return { render, rows, asked };
}

describe("POST /api/computers/:botId/files/render", () => {
  test("asks the computer once, returns its report and writes one download row", async () => {
    const { render, rows, asked } = setUp();
    const response = await render({
      path: " out/shop.html ",
      outline: '[data-part="hours"]',
      sizes: ["phone"],
      extra: "dropped",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    await expect(response.json()).resolves.toEqual(REPORT);
    expect(asked).toEqual([
      {
        path: "/render",
        payload: {
          path: "out/shop.html",
          outline: '[data-part="hours"]',
          sizes: ["phone"],
        },
      },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.eventType).toBe("computer.action_allowed");
    expect(rows[0]?.payload).toMatchObject({
      action: "computer_download_file",
      file: "out/shop.html",
      view: "render",
      actor: "user-1",
    });
  });

  test("a rule against downloading a file refuses its render, and records the refusal", async () => {
    const { render, rows, asked } = setUp({
      mode: "enforce",
      deny: ['intent == "download_file" && file.extension == "html"'],
      allow: ["true"],
    });
    const response = await render({ path: "out/shop.html" });
    expect(response.status).toBe(403);
    expect(asked).toEqual([]);
    expect(rows.map((row) => row.eventType)).toEqual([
      "computer.action_refused",
    ]);
  });

  test("somebody who may not use the Bot is told there is no such Bot", async () => {
    const { render, rows, asked } = setUp(allow, false);
    const response = await render({ path: "out/shop.html" });
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "There is no such Bot.",
    });
    expect(asked).toEqual([]);
    expect(rows).toEqual([]);
  });

  test.each([
    {},
    { path: "  " },
    { path: "a.html", outline: 3 },
    { path: "a.html", outline: "x".repeat(1_001) },
    { path: "a.html", sizes: ["tablet"] },
    { path: "a.html", sizes: [] },
  ])("refuses %p before deciding anything", async (body) => {
    const { render, rows, asked } = setUp();
    expect((await render(body)).status).toBe(400);
    expect(asked).toEqual([]);
    expect(rows).toEqual([]);
  });

  test("a computer from before rendering is said to be, not that the file is missing", async () => {
    const { render } = setUp(allow, true, () =>
      Response.json({ error: "Not found." }, { status: 404 }),
    );
    const response = await render({ path: "out/shop.html" });
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).toContain("older");
  });
});
