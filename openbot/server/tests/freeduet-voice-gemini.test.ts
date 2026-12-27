/** D327: Gemini as the Italian voice, local voice as the fallback. The agent and the local speech server are fakes (no network). */
import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { readVoiceSetting } from "../src/freeduet/voice";
import {
  type CloudReach,
  createLocalVoiceRoutes,
} from "../src/freeduet/voice-routes";

const CLOUD = {
  FREEDUET_VOICE_CLOUD: "gemini",
  FREEDUET_VOICE_CLOUD_LANGS: "it",
};
const LOCAL = { FREEDUET_VOICE_URL: "http://127.0.0.1:8880" };
const WAV = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]);

type Agent = { url: string; headers: Headers; body: Record<string, unknown> };
function build(
  env: Record<string, string>,
  agentAnswer: (call: Agent) => Response | Promise<Response>,
  opts: { local?: (url: string) => Response | Promise<Response> } = {},
) {
  const agentCalls: Agent[] = [];
  const localCalls: { url: string; body: Record<string, unknown> }[] = [];
  const reach: CloudReach = {
    agent: () => ({
      endpoint: new URL("http://agent:4230/"),
      token: "tok",
      serverKey: "server-key",
    }),
    fetch: async (url, init) => {
      const call = {
        url: String(url),
        headers: new Headers(init.headers),
        body: JSON.parse(String(init.body)),
      };
      agentCalls.push(call);
      return agentAnswer(call);
    },
  };
  const localFetch = async (url: string, init: RequestInit) => {
    localCalls.push({ url, body: JSON.parse(String(init.body)) });
    return (
      opts.local?.(url) ??
      new Response(new Uint8Array([9, 9]), {
        headers: { "content-type": "audio/mpeg" },
      })
    );
  };
  const root = new Hono();
  root.route(
    "/v",
    createLocalVoiceRoutes(
      async (context, next) => {
        context.set("actor", {
          id: context.req.header("x-p") ?? "p1",
          email: "a@b.c",
          role: "admin",
        } as never);
        return next();
      },
      readVoiceSetting(env),
      localFetch as never,
      undefined,
      reach,
    ),
  );
  const speak = (body: unknown, person = "p1") =>
    root.request("/v/speak", {
      method: "POST",
      headers: { "content-type": "application/json", "x-p": person },
      body: JSON.stringify(body),
    });
  return { root, speak, agentCalls, localCalls };
}
const wav = () =>
  new Response(WAV, { headers: { "content-type": "audio/wav" } });

describe("setting", () => {
  test("off by default: the setting has no cloud", () => {
    const setting = readVoiceSetting(LOCAL);
    expect(setting.on && setting.config.cloud).toBeNull();
  });
  test("on: Italian only by default, voice Kore, settable", () => {
    const a = readVoiceSetting({ ...LOCAL, FREEDUET_VOICE_CLOUD: "gemini" });
    expect(a.on && a.config.cloud).toEqual({ langs: ["it"], voice: "Kore" });
    const b = readVoiceSetting({
      ...LOCAL,
      ...CLOUD,
      FREEDUET_VOICE_CLOUD_LANGS: "it, fr",
      FREEDUET_VOICE_GEMINI_VOICE: "Puck",
    });
    expect(b.on && b.config.cloud).toEqual({
      langs: ["it", "fr"],
      voice: "Puck",
    });
  });
  test("a bad cloud value turns only the cloud voice off: the local voice stays on, with a warning", () => {
    for (const extra of [
      { FREEDUET_VOICE_CLOUD: "other" },
      { ...CLOUD, FREEDUET_VOICE_GEMINI_VOICE: "a b" },
      { ...CLOUD, FREEDUET_VOICE_CLOUD_LANGS: "italian!" },
    ]) {
      const setting = readVoiceSetting({ ...LOCAL, ...extra });
      expect(setting.on).toBe(true);
      if (!setting.on) continue;
      expect(setting.config.cloud).toBeNull();
      expect(setting.config.endpoint).toBe(
        "http://127.0.0.1:8880/v1/audio/speech",
      );
      expect(setting.warning).toContain("only the local voice is on");
    }
  });
  test("a bad cloud value with no local voice leaves the voice off with a reason", () => {
    const setting = readVoiceSetting({ FREEDUET_VOICE_CLOUD: "other" });
    expect(setting.on).toBe(false);
    if (setting.on) return;
    expect(setting.reason).toBe("FREEDUET_VOICE_CLOUD can only be gemini");
  });
  test("a good setting has no warning", () => {
    const setting = readVoiceSetting({ ...LOCAL, ...CLOUD });
    expect(setting.on && setting.warning).toBeUndefined();
  });
});

describe("cloud path", () => {
  test("Italian goes to the agent with only text and voice, and the client gets wav", async () => {
    const t = build({ ...LOCAL, ...CLOUD }, wav);
    const response = await t.speak({
      text: " Ciao ",
      lang: "it",
      person: "x",
      member: "y",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/wav");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([...WAV]);
    expect(t.agentCalls).toHaveLength(1);
    expect(t.agentCalls[0].url).toBe(
      "http://agent:4230/engines/panel/google/speak",
    );
    expect(t.agentCalls[0].headers.get("x-openbot-agent-token")).toBe("tok");
    // D442.
    expect(t.agentCalls[0].headers.get("x-freeduet-learning-key")).toBe(
      "server-key",
    );
    expect(t.agentCalls[0].body).toEqual({ text: "Ciao", voice: "Kore" });
    expect(t.localCalls).toHaveLength(0);
  });

  test("English (not listed) goes to the local voice", async () => {
    const t = build({ ...LOCAL, ...CLOUD }, wav);
    const response = await t.speak({ text: "Hello", lang: "en" });
    expect(response.headers.get("content-type")).toBe("audio/mpeg");
    expect(t.agentCalls).toHaveLength(0);
    expect(t.localCalls).toHaveLength(1);
  });

  const failures: [string, () => Response | Promise<Response>][] = [
    [
      "no free key (the agent says key_first)",
      () => Response.json({ error: "key_first" }, { status: 400 }),
    ],
    ["429", () => Response.json({ error: "unreachable" }, { status: 429 })],
    ["500", () => new Response("boom", { status: 500 })],
    [
      "a non-audio answer",
      () =>
        new Response("<html>", { headers: { "content-type": "text/html" } }),
    ],
    [
      "audio over the cap",
      () =>
        new Response(new Uint8Array(6 * 1024 * 1024), {
          headers: { "content-type": "audio/wav" },
        }),
    ],
    [
      "a network error",
      () => {
        throw new Error("down");
      },
    ],
  ];
  for (const [name, answer] of failures) {
    test(`${name}: the local voice speaks`, async () => {
      const t = build({ ...LOCAL, ...CLOUD }, answer);
      const response = await t.speak({ text: "Ciao", lang: "it" });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("audio/mpeg");
      expect(t.localCalls).toHaveLength(1);
      expect(t.localCalls[0].body.voice).toBe("if_sara");
    });
    test(`${name}: with no local voice, the generic error`, async () => {
      const t = build(CLOUD, answer);
      const response = await t.speak({ text: "Ciao", lang: "it" });
      expect(response.status).toBe(502);
      expect(await response.json()).toEqual({
        error: "The voice could not speak.",
      });
    });
  }

  test("a timeout (12 s, shortened here) falls back to the local voice", async () => {
    const realSetTimeout = globalThis.setTimeout;
    globalThis.setTimeout = ((
      fn: () => void,
      ms?: number,
      ...rest: unknown[]
    ) => realSetTimeout(fn, ms === 12_000 ? 10 : ms, ...rest)) as never;
    try {
      const t = build({ ...LOCAL, ...CLOUD }, () => new Promise(() => {}));
      // The fake agent never answers and ignores the signal: the route must still not wait for it.
      const response = await t.speak({ text: "Ciao", lang: "it" });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("audio/mpeg");
    } finally {
      globalThis.setTimeout = realSetTimeout;
    }
  });

  test("limits hold: 600 characters, a language outside both maps, 60 a minute", async () => {
    const t = build({ ...LOCAL, ...CLOUD }, wav);
    expect((await t.speak({ text: "a".repeat(601), lang: "it" })).status).toBe(
      413,
    );
    expect((await t.speak({ text: "hi", lang: "xx" })).status).toBe(400);
    expect(t.agentCalls).toHaveLength(0);
    for (let i = 0; i < 58; i++)
      expect((await t.speak({ text: "ciao", lang: "it" }, "p2")).status).toBe(
        200,
      );
    expect((await t.speak({ text: "ciao", lang: "it" }, "p2")).status).toBe(
      200,
    );
    expect((await t.speak({ text: "ciao", lang: "it" }, "p2")).status).toBe(
      200,
    );
    expect((await t.speak({ text: "ciao", lang: "it" }, "p2")).status).toBe(
      429,
    );
    expect((await t.speak({ text: "ciao", lang: "en" }, "p2")).status).toBe(
      429,
    );
  });

  test("the info route lists the cloud languages and no address, key or voice name", async () => {
    const t = build({ ...LOCAL, ...CLOUD }, wav);
    const text = await (await t.root.request("/v")).text();
    expect(JSON.parse(text).cloud).toEqual(["it"]);
    expect(text).not.toContain("agent");
    expect(text).not.toContain("Kore");
  });

  test("cloud only, no local URL: Italian works, English is 400", async () => {
    const t = build(CLOUD, wav);
    expect((await t.speak({ text: "Ciao", lang: "it" })).status).toBe(200);
    expect((await t.speak({ text: "Hello", lang: "en" })).status).toBe(400);
  });

  test("with the setting off, nothing goes to the agent", async () => {
    const t = build(LOCAL, wav);
    const response = await t.speak({ text: "Ciao", lang: "it" });
    expect(response.headers.get("content-type")).toBe("audio/mpeg");
    expect(t.agentCalls).toHaveLength(0);
    const info = await (await t.root.request("/v")).json();
    expect(info).toEqual({
      on: true,
      languages: ["en", "it", "es", "fr", "pt"],
    });
  });
});
