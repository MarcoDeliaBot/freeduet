/** D410: Sofia's local voice, setting and routes. A fake fetch stands in for the service: no network, no model. */
import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createApp } from "../src/app";
import type { AuthService, RoleRepository } from "../src/auth/guards";
import { loadConfig } from "../src/config";
import {
  MAX_TTS_TEXT_CHARS,
  MEMBER_VOICES,
  readTtsSetting,
} from "../src/freeduet/tts";
import { createLocalTtsRoutes } from "../src/freeduet/tts-routes";
import { testEnvironment } from "./support/environment";

const BASE = "http://127.0.0.1:4250";

describe("readTtsSetting", () => {
  test("off unless FREEDUET_TTS=local; a wrong value is off with a reason", () => {
    expect(readTtsSetting({})).toEqual({ on: false, reason: null });
    expect(readTtsSetting({ FREEDUET_TTS: "off" })).toEqual({
      on: false,
      reason: null,
    });
    const wrong = readTtsSetting({ FREEDUET_TTS: "cloud" });
    expect(wrong.on).toBe(false);
  });

  test("local points at this computer's port by default", () => {
    expect(readTtsSetting({ FREEDUET_TTS: "local" })).toEqual({
      on: true,
      base: BASE,
    });
    expect(
      readTtsSetting({ FREEDUET_TTS: "local", FREEDUET_TTS_PORT: "4999" }),
    ).toEqual({ on: true, base: "http://127.0.0.1:4999" });
  });

  test("a public, link-local or odd address is refused", () => {
    for (const url of [
      "https://tts.example.com",
      "http://8.8.8.8:4250",
      "http://169.254.169.254",
      "http://user:pw@127.0.0.1:4250",
      "http://127.0.0.1:4250?x=1",
      "ftp://127.0.0.1",
    ]) {
      expect(
        readTtsSetting({ FREEDUET_TTS: "local", FREEDUET_TTS_URL: url }).on,
      ).toBe(false);
    }
    expect(
      readTtsSetting({ FREEDUET_TTS: "local", FREEDUET_TTS_PORT: "x" }).on,
    ).toBe(false);
  });

  test("only Sofia has a server voice", () => {
    expect(MEMBER_VOICES).toEqual({ teacher: "sofia-it" });
  });
});

type Seen = { url: string; body: unknown };
function fakeService(
  state: Record<string, unknown> = { state: "ready" },
  speakStatus = 200,
) {
  const seen: Seen[] = [];
  const fetcher = async (url: string, init: RequestInit = {}) => {
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    seen.push({ url, body });
    if (url.endsWith("/status")) return Response.json(state);
    if (url.endsWith("/licence"))
      return body.version === "v1"
        ? Response.json({ state: "downloading" })
        : Response.json({ error: "licence_version" }, { status: 400 });
    if (speakStatus !== 200)
      return Response.json({ error: "not_ready" }, { status: speakStatus });
    return new Response(new Uint8Array([82, 73, 70, 70, 1, 2]), {
      headers: { "content-type": "audio/wav" },
    });
  };
  return { seen, fetcher };
}

function appFor(
  signedIn: boolean,
  setting = readTtsSetting({ FREEDUET_TTS: "local" }),
  fetcher?: ReturnType<typeof fakeService>["fetcher"],
) {
  const root = new Hono();
  root.route(
    "/api/freeduet/local-tts",
    createLocalTtsRoutes(
      async (context, next) => {
        if (!signedIn) return context.json({ error: "no" }, 401);
        context.set("actor", {
          id: context.req.header("x-test-person") ?? "p1",
          email: "a@b.c",
          role: "admin",
        } as never);
        return next();
      },
      setting,
      fetcher as never,
    ),
  );
  return root;
}
const speak = (app: Hono, body: unknown, person = "p1") =>
  app.request("/api/freeduet/local-tts/speak", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-test-person": person,
      "x-freeduet-tts": "1",
    },
    body: JSON.stringify(body),
  });

describe("local-tts routes", () => {
  test("every route refuses without a session", async () => {
    const { fetcher, seen } = fakeService();
    const app = appFor(false, undefined, fetcher);
    expect((await app.request("/api/freeduet/local-tts")).status).toBe(401);
    expect((await speak(app, { member: "teacher", text: "Ciao" })).status).toBe(
      401,
    );
    expect(
      (
        await app.request("/api/freeduet/local-tts/licence", {
          method: "POST",
          headers: { "x-freeduet-tts": "1" },
          body: "{}",
        })
      ).status,
    ).toBe(401);
    expect(seen).toEqual([]);
  });

  test("off: status says so, speak is 503 and nothing is asked of the service", async () => {
    const { fetcher, seen } = fakeService();
    const app = appFor(true, readTtsSetting({}), fetcher);
    expect(await (await app.request("/api/freeduet/local-tts")).json()).toEqual(
      { on: false },
    );
    const response = await speak(app, { member: "teacher", text: "Ciao" });
    expect(response.status).toBe(503);
    expect(seen).toEqual([]);
  });

  test("status passes only known fields, never the address", async () => {
    const { fetcher } = fakeService({
      state: "licence",
      sizeLabel: "3.3 GB",
      licenceVersion: "v1",
      licence: { en: "E", it: "I", links: ["https://x.example"] },
      secret: "no",
      path: "/data/model",
    });
    const app = appFor(true, undefined, fetcher);
    const text = await (await app.request("/api/freeduet/local-tts")).text();
    expect(JSON.parse(text)).toEqual({
      on: true,
      state: "licence",
      sizeLabel: "3.3 GB",
      licenceVersion: "v1",
      licence: { en: "E", it: "I", links: ["https://x.example"] },
    });
    expect(text).not.toContain("127.0.0.1");
  });

  test("an unreachable service reads as unreachable", async () => {
    const app = appFor(true, undefined, (async () => {
      throw new Error("down");
    }) as never);
    expect(await (await app.request("/api/freeduet/local-tts")).json()).toEqual(
      { on: true, state: "unreachable" },
    );
  });

  test("the licence needs the header, and relays only the version", async () => {
    const { fetcher, seen } = fakeService();
    const app = appFor(true, undefined, fetcher);
    const post = (headers: Record<string, string>, body: unknown) =>
      app.request("/api/freeduet/local-tts/licence", {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify(body),
      });
    expect((await post({}, { version: "v1" })).status).toBe(403);
    expect(seen).toEqual([]);
    expect((await post({ "x-freeduet-tts": "1" }, {})).status).toBe(400);
    expect(
      (await post({ "x-freeduet-tts": "1" }, { version: "old" })).status,
    ).toBe(409);
    seen.length = 0;
    const ok = await post(
      { "x-freeduet-tts": "1" },
      { version: "v1", extra: "x" },
    );
    expect(ok.status).toBe(200);
    expect(seen).toEqual([{ url: `${BASE}/licence`, body: { version: "v1" } }]);
  });

  test("speak: Sofia gets sofia-it, audio is no-store, only the voice and text reach the service", async () => {
    const { fetcher, seen } = fakeService();
    const app = appFor(true, undefined, fetcher);
    const response = await speak(app, {
      member: "teacher",
      text: "  Oggi impariamo.  ",
      voice: "someone-else",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/wav");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(new Uint8Array(await response.arrayBuffer()).length).toBe(6);
    expect(seen).toEqual([
      {
        url: `${BASE}/speak`,
        body: { voice: "sofia-it", text: "Oggi impariamo." },
      },
    ]);
  });

  test("speak: any other member, a missing member or an empty text is refused before the service", async () => {
    const { fetcher, seen } = fakeService();
    const app = appFor(true, undefined, fetcher);
    for (const body of [
      { member: "mail", text: "Ciao" },
      { member: "__proto__", text: "Ciao" },
      { text: "Ciao" },
      { member: "teacher", text: "   " },
      { member: "teacher" },
    ]) {
      expect((await speak(app, body)).status).toBe(400);
    }
    expect(seen).toEqual([]);
  });

  test("speak: without the header the request is refused before the service", async () => {
    const { fetcher, seen } = fakeService();
    const app = appFor(true, undefined, fetcher);
    const response = await app.request("/api/freeduet/local-tts/speak", {
      method: "POST",
      headers: { "content-type": "application/json", "x-test-person": "p1" },
      body: JSON.stringify({ member: "teacher", text: "Ciao" }),
    });
    expect(response.status).toBe(403);
    expect(seen).toEqual([]);
  });

  test("speak: the size limit is 413", async () => {
    const { fetcher, seen } = fakeService();
    const app = appFor(true, undefined, fetcher);
    const response = await speak(app, {
      member: "teacher",
      text: "a".repeat(MAX_TTS_TEXT_CHARS + 1),
    });
    expect(response.status).toBe(413);
    expect(seen).toEqual([]);
    expect(
      (
        await speak(app, {
          member: "teacher",
          text: "a".repeat(MAX_TTS_TEXT_CHARS),
        })
      ).status,
    ).toBe(200);
  });

  test("speak: a service that is not ready is 503", async () => {
    const { fetcher } = fakeService({ state: "licence" }, 503);
    const app = appFor(true, undefined, fetcher);
    const response = await speak(app, { member: "teacher", text: "Ciao" });
    expect(response.status).toBe(503);
    expect(((await response.json()) as { code: string }).code).toBe(
      "not_ready",
    );
  });

  test("speak: a service that answers something that is not audio is 502", async () => {
    const app = appFor(
      true,
      undefined,
      (async () =>
        new Response("<html>", {
          headers: { "content-type": "text/html" },
        })) as never,
    );
    expect((await speak(app, { member: "teacher", text: "Ciao" })).status).toBe(
      502,
    );
  });

  test("speak: one reading at a time per person", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const app = appFor(true, undefined, (async () => {
      await gate;
      return new Response(new Uint8Array([1]), {
        headers: { "content-type": "audio/wav" },
      });
    }) as never);
    const first = speak(app, { member: "teacher", text: "uno" });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect((await speak(app, { member: "teacher", text: "due" })).status).toBe(
      429,
    );
    const other = speak(app, { member: "teacher", text: "due" }, "p2");
    release();
    expect((await other).status).toBe(200);
    expect((await first).status).toBe(200);
  });
});

describe("createApp mounts it at /api/freeduet/local-tts", () => {
  const roles: RoleRepository = { rolesForUser: async () => ["user"] };
  const appWith = (session: unknown) => {
    const auth: AuthService = {
      handler: () => new Response(null, { status: 204 }),
      api: { getSession: async () => session as never },
    };
    return createApp(loadConfig(testEnvironment({})), auth, roles);
  };

  test("no session is 401; signed in with FREEDUET_TTS unset is on:false and speak is 503", async () => {
    const saved = process.env.FREEDUET_TTS;
    delete process.env.FREEDUET_TTS;
    try {
      expect(
        (await appWith(null).request("/api/freeduet/local-tts")).status,
      ).toBe(401);
      const app = appWith({
        user: { id: "p", email: "p@openbot.test", name: null, image: null },
      });
      const ok = await app.request("/api/freeduet/local-tts");
      expect(await ok.json()).toEqual({ on: false });
      const spoken = await app.request("/api/freeduet/local-tts/speak", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ member: "teacher", text: "Ciao" }),
      });
      expect(spoken.status).toBe(503);
    } finally {
      if (saved !== undefined) process.env.FREEDUET_TTS = saved;
    }
  });
});
