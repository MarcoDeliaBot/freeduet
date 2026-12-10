/** D321: the local voice setting and its two routes. A fake speech server stands in; nothing leaves this machine. */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createApp } from "../src/app";
import type { AuthService, RoleRepository } from "../src/auth/guards";
import { loadConfig } from "../src/config";
import { localHostOk, readVoiceSetting } from "../src/freeduet/voice";
import { createLocalVoiceRoutes } from "../src/freeduet/voice-routes";
import { testEnvironment } from "./support/environment";

describe("readVoiceSetting", () => {
  test("off when unset or empty, with no complaint", () => {
    expect(readVoiceSetting({})).toEqual({ on: false, reason: null });
    expect(readVoiceSetting({ FREEDUET_VOICE_URL: "  " })).toEqual({
      on: false,
      reason: null,
    });
  });

  test("this machine and the home network are accepted", () => {
    for (const url of [
      "http://127.0.0.1:8880",
      "http://localhost:8880/",
      "http://host.docker.internal:8880",
      "http://192.168.1.20:8880",
      "http://10.0.0.5:8880",
      "http://voice.local:8880",
      "http://[::1]:8880",
    ]) {
      const setting = readVoiceSetting({ FREEDUET_VOICE_URL: url });
      expect(setting.on).toBe(true);
      if (setting.on)
        expect(setting.config.endpoint).toEndWith("/v1/audio/speech");
    }
  });

  test("anything else is refused and the voice stays off", () => {
    for (const url of [
      "https://api.example.com",
      "http://8.8.8.8:8880",
      "http://169.254.169.254",
      "http://172.18.0.4:8880",
      "http://postgres:5432",
      "ftp://127.0.0.1",
      "http://user:pw@127.0.0.1:8880",
      "not a url",
    ]) {
      const setting = readVoiceSetting({ FREEDUET_VOICE_URL: url });
      expect(setting.on).toBe(false);
      if (!setting.on) expect(setting.reason).toBeTruthy();
    }
  });

  test("the voices map: defaults, an override, a bad value", () => {
    const base = { FREEDUET_VOICE_URL: "http://127.0.0.1:8880" };
    const ok = readVoiceSetting({
      ...base,
      FREEDUET_VOICE_VOICES: '{"it":"im_nicola","de":"x_y"}',
    });
    expect(ok.on && ok.config.voices.it).toBe("im_nicola");
    expect(ok.on && ok.config.voices.en).toBe("af_heart");
    expect(readVoiceSetting({ ...base, FREEDUET_VOICE_VOICES: "[1]" }).on).toBe(
      false,
    );
    expect(
      readVoiceSetting({ ...base, FREEDUET_VOICE_VOICES: "nope" }).on,
    ).toBe(false);
  });

  test("localHostOk reads mapped and link-local IPv6", () => {
    expect(localHostOk("::ffff:192.168.0.2")).toBe(true);
    expect(localHostOk("::ffff:8.8.8.8")).toBe(false);
    expect(localHostOk("fe80::1")).toBe(false);
    expect(localHostOk("fd00::1")).toBe(true);
  });
});

/** A fake speech server on loopback that records what it was asked. */
const asked: { url: string; body: Record<string, unknown> }[] = [];
let mode: "ok" | "slow" | "redirect" | "huge" | "html" = "ok";
let server: ReturnType<typeof Bun.serve>;
beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      asked.push({
        url: new URL(request.url).pathname,
        body: (await request.json()) as never,
      });
      if (mode === "slow") return new Promise(() => {});
      if (mode === "redirect")
        return Response.redirect("http://8.8.8.8/x", 302);
      if (mode === "huge")
        return new Response(new Uint8Array(6 * 1024 * 1024), {
          headers: { "content-type": "audio/mpeg" },
        });
      if (mode === "html")
        return new Response("<html>", {
          headers: { "content-type": "text/html" },
        });
      return new Response(new Uint8Array([1, 2, 3, 4]), {
        headers: { "content-type": "audio/mpeg" },
      });
    },
  });
});
afterAll(() => server.stop(true));

function appFor(signedIn: boolean, url?: string, fetcher?: typeof fetch) {
  const setting = readVoiceSetting(url ? { FREEDUET_VOICE_URL: url } : {});
  const root = new Hono();
  root.route(
    "/api/freeduet/voice",
    createLocalVoiceRoutes(
      async (context, next) => {
        if (!signedIn) return context.json({ error: "no" }, 401);
        context.set("actor", {
          // One test asks as a second person through this header (D326: the bucket is per person).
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
const speak = (app: Hono, body: unknown) =>
  app.request("/api/freeduet/voice/speak", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("voice routes", () => {
  test("off when unset: on false, no languages, speak refused", async () => {
    const app = appFor(true);
    const status = await (await app.request("/api/freeduet/voice")).json();
    expect(status).toEqual({ on: false, languages: [] });
    expect((await speak(app, { text: "hi", lang: "en" })).status).toBe(404);
  });

  test("a refused non-local URL leaves it off", async () => {
    const app = appFor(true, "https://tts.example.com");
    expect(await (await app.request("/api/freeduet/voice")).json()).toEqual({
      on: false,
      languages: [],
    });
  });

  test("auth is required on both routes", async () => {
    const app = appFor(false, server.url.origin);
    expect((await app.request("/api/freeduet/voice")).status).toBe(401);
    expect((await speak(app, { text: "hi", lang: "en" })).status).toBe(401);
  });

  test("on: languages listed and the address is never in the answer", async () => {
    const app = appFor(true, server.url.origin);
    const text = await (await app.request("/api/freeduet/voice")).text();
    const body = JSON.parse(text);
    expect(body.on).toBe(true);
    expect(body.languages).toEqual(["en", "it", "es", "fr", "pt"]);
    expect(text).not.toContain("127.0.0.1");
  });

  test("proxies audio from the fake local speech server, sending only text, voice and format", async () => {
    mode = "ok";
    asked.length = 0;
    const app = appFor(true, server.url.origin);
    const response = await speak(app, {
      text: "  Ciao a tutti.  ",
      lang: "it",
      url: "http://evil",
      voice: "x",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/mpeg");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([
      1, 2, 3, 4,
    ]);
    expect(asked).toHaveLength(1);
    expect(asked[0].url).toBe("/v1/audio/speech");
    expect(asked[0].body).toEqual({
      model: "kokoro",
      input: "Ciao a tutti.",
      voice: "if_sara",
      response_format: "mp3",
    });
  });

  test("over 600 characters is 413, a language outside the map is 400, a bad body is 400", async () => {
    mode = "ok";
    const app = appFor(true, server.url.origin);
    expect(
      (await speak(app, { text: "a".repeat(601), lang: "en" })).status,
    ).toBe(413);
    expect(
      (await speak(app, { text: "a".repeat(600), lang: "en" })).status,
    ).toBe(200);
    expect((await speak(app, { text: "hi", lang: "de" })).status).toBe(400);
    expect((await speak(app, { text: "hi", lang: "__proto__" })).status).toBe(
      400,
    );
    expect((await speak(app, { text: "   ", lang: "en" })).status).toBe(400);
    expect((await speak(app, { text: 5, lang: "en" })).status).toBe(400);
  });

  test("a redirect is not followed, and an answer that is not audio is refused", async () => {
    const app = appFor(true, server.url.origin);
    mode = "redirect";
    expect((await speak(app, { text: "hi", lang: "en" })).status).toBe(502);
    mode = "html";
    expect((await speak(app, { text: "hi", lang: "en" })).status).toBe(502);
  });

  test("an answer over the size cap is refused", async () => {
    mode = "huge";
    const app = appFor(true, server.url.origin);
    expect((await speak(app, { text: "hi", lang: "en" })).status).toBe(502);
  });

  test("a speech server that never answers times out with 504", async () => {
    // The route's own 20 s timer is the one under test; the fake fetch honours the abort signal at once.
    const hang = ((_url: string, init: RequestInit) =>
      new Promise((_, reject) => {
        init.signal?.addEventListener("abort", () =>
          reject(new Error("aborted")),
        );
      })) as never;
    const realSetTimeout = globalThis.setTimeout;
    globalThis.setTimeout = ((
      fn: () => void,
      ms?: number,
      ...rest: unknown[]
    ) => realSetTimeout(fn, ms === 20_000 ? 10 : ms, ...rest)) as never;
    try {
      const app = appFor(true, server.url.origin, hang);
      expect((await speak(app, { text: "hi", lang: "en" })).status).toBe(504);
    } finally {
      globalThis.setTimeout = realSetTimeout;
    }
  });

  test("60 a minute per person, the 61st is 429", async () => {
    mode = "ok";
    const app = appFor(true, server.url.origin);
    let last = 0;
    for (let i = 0; i < 61; i++)
      last = (await speak(app, { text: "hi", lang: "en" })).status;
    expect(last).toBe(429);
  });
});

describe("a remote session (D326)", () => {
  // The remote list sits in front of these routes and lets two calls through (remote-limits-ledger.test.ts,
  // remote-limits.integration.test.ts). What is held here: the routes behind it have the same limits for a
  // person whatever the session is, so a phone gets no more than the computer does.
  test("the per-person limit is one bucket: 60 a minute, the 61st is 429, and another person is not affected", async () => {
    mode = "ok";
    const app = appFor(true, server.url.origin);
    const statuses: number[] = [];
    for (let i = 0; i < 61; i++)
      statuses.push((await speak(app, { text: "hi", lang: "en" })).status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(60);
    expect(statuses[60]).toBe(429);
    // The same routes, a second person: a fresh bucket.
    const other = await app.request("/api/freeduet/voice/speak", {
      method: "POST",
      headers: { "content-type": "application/json", "x-test-person": "p2" },
      body: JSON.stringify({ text: "hi", lang: "en" }),
    });
    expect(other.status).toBe(200);
  });
});

describe("createApp mounts the local voice, not the call routes, at /api/freeduet/voice", () => {
  // Two factories were both called createVoiceRoutes (src/voice/routes.ts is the call feature):
  // a duplicate import would bind one of them to both mounts. This goes through createApp.
  const roles: RoleRepository = { rolesForUser: async () => ["user"] };
  const appFor = (session: unknown) => {
    const auth: AuthService = {
      handler: () => new Response(null, { status: 204 }),
      api: { getSession: async () => session as never },
    };
    return createApp(loadConfig(testEnvironment({})), auth, roles);
  };

  test("no session: 401; signed in with no FREEDUET_VOICE_URL: on is false", async () => {
    const saved = process.env.FREEDUET_VOICE_URL;
    delete process.env.FREEDUET_VOICE_URL;
    try {
      expect((await appFor(null).request("/api/freeduet/voice")).status).toBe(
        401,
      );
      const ok = await appFor({
        user: { id: "p", email: "p@openbot.test", name: null, image: null },
      }).request("/api/freeduet/voice");
      expect(ok.status).toBe(200);
      expect(((await ok.json()) as { on: boolean }).on).toBe(false);
    } finally {
      if (saved !== undefined) process.env.FREEDUET_VOICE_URL = saved;
    }
  });
});

describe("FREEDUET_VOICE_URL with a query or a fragment", () => {
  test("is refused, so nothing lands in front of the speech path", () => {
    for (const raw of [
      "http://localhost:8880?x=1",
      "http://localhost:8880/#top",
      "http://127.0.0.1:8880/v1?a=b",
    ]) {
      const setting = readVoiceSetting({ FREEDUET_VOICE_URL: raw });
      expect(setting.on).toBe(false);
    }
  });
  test("a plain base, with or without /v1 and a trailing slash, ends at /v1/audio/speech", () => {
    for (const raw of [
      "http://127.0.0.1:8880",
      "http://127.0.0.1:8880/",
      "http://127.0.0.1:8880/v1",
      "http://127.0.0.1:8880/v1/",
    ]) {
      const setting = readVoiceSetting({ FREEDUET_VOICE_URL: raw });
      expect(setting.on).toBe(true);
      if (setting.on)
        expect(setting.config.endpoint).toBe(
          "http://127.0.0.1:8880/v1/audio/speech",
        );
    }
  });
});
