/**
 * D321: `GET /api/freeduet/voice` and `POST /api/freeduet/voice/speak`. Signed in only, like the other
 * /api/freeduet routes. The speech server's address is never sent to the browser, and the request to it
 * is built here from the person's `text` and `lang` and nothing else.
 */
import { Hono, type MiddlewareHandler } from "hono";
import type { AppVariables } from "../auth/guards";
import type { ManagedAgentConfig } from "../config";
import {
  GEMINI_TIMEOUT_MS,
  MAX_AUDIO_BYTES,
  MAX_TEXT_CHARS,
  RATE_PER_MINUTE,
  SPEECH_TIMEOUT_MS,
  type VoiceSetting,
} from "./voice";

type Fetch = (input: string, init: RequestInit) => Promise<Response>;

/** D327: where the cloud voice is asked. agent-freeduet holds the key; this server never sees it. */
export type CloudReach = {
  agent: () => Pick<ManagedAgentConfig, "endpoint" | "token"> | undefined;
  fetch?: (input: URL, init: RequestInit) => Promise<Response>;
};

const CLOUD_PATH = "/engines/panel/google/speak";
const AGENT_TOKEN_HEADER = "x-openbot-agent-token";

/** Reads a body to its end under the size cap, or null when it is over it. */
async function readCapped(
  body: ReadableStream<Uint8Array>,
  controller: AbortController,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const reader = body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_AUDIO_BYTES) {
      controller.abort();
      return null;
    }
    parts.push(value);
  }
  const audio = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    audio.set(part, offset);
    offset += part.byteLength;
  }
  return audio;
}

function audioResponse(audio: Uint8Array<ArrayBuffer>, type: string): Response {
  return new Response(audio, {
    status: 200,
    headers: {
      "content-type": type,
      "cache-control": "private, no-store",
      "content-length": String(audio.byteLength),
    },
  });
}

/** One request to agent-freeduet's Gemini route: only the text and the voice name. `null` is any failure, and the caller falls back. */
async function askCloud(
  reach: CloudReach,
  text: string,
  voice: string,
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  // Raced with the abort, so a fetch that ignores its signal still cannot hold the request past the timeout.
  const timedOut = new Promise<null>((resolve) =>
    controller.signal.addEventListener("abort", () => resolve(null)),
  );
  const work = async (): Promise<Response | null> => {
    const agent = reach.agent();
    if (!agent?.endpoint || !agent.token) return null;
    const upstream = await (reach.fetch ?? fetch)(
      new URL(CLOUD_PATH, agent.endpoint),
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          [AGENT_TOKEN_HEADER]: agent.token,
        },
        body: JSON.stringify({ text, voice }),
        redirect: "error",
        signal: controller.signal,
      },
    );
    if (upstream.status !== 200 || !upstream.body) return null;
    const type = (upstream.headers.get("content-type") ?? "").toLowerCase();
    if (!type.startsWith("audio/")) return null;
    const audio = await readCapped(upstream.body, controller);
    if (!audio || audio.byteLength === 0) return null;
    return audioResponse(audio, "audio/wav");
  };
  try {
    return await Promise.race([work(), timedOut]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function createLocalVoiceRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  setting: VoiceSetting,
  speechFetch: Fetch = fetch,
  now: () => number = Date.now,
  cloudReach?: CloudReach,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);
  const recent = new Map<string, number[]>();
  if (setting.on && setting.warning)
    console.warn(`[freeduet] cloud voice stays off: ${setting.warning}`);

  routes.get("/", (context) => {
    context.header("Cache-Control", "private, no-store");
    // `cloud` lists the languages Google reads (the text goes to Google): the app can say so. Never a key or an address.
    const cloud =
      setting.on && cloudReach ? (setting.config.cloud?.langs ?? []) : [];
    const local =
      setting.on && setting.config.endpoint
        ? Object.keys(setting.config.voices)
        : [];
    return context.json({
      on: setting.on,
      languages: [...new Set([...local, ...cloud])],
      ...(cloud.length > 0 ? { cloud } : {}),
    });
  });

  routes.post("/speak", async (context) => {
    if (!setting.on) return context.json({ error: "The voice is off." }, 404);
    const person = context.var.actor?.id ?? "";
    const at = now();
    const window = (recent.get(person) ?? []).filter(
      (time) => at - time < 60_000,
    );
    if (window.length >= RATE_PER_MINUTE) {
      recent.set(person, window);
      return context.json({ error: "Too many requests." }, 429);
    }
    window.push(at);
    recent.set(person, window);

    let body: unknown;
    try {
      body = await context.req.json();
    } catch {
      return context.json({ error: "A JSON body is needed." }, 400);
    }
    const { text, lang } = (body ?? {}) as { text?: unknown; lang?: unknown };
    if (typeof text !== "string" || typeof lang !== "string")
      return context.json({ error: "text and lang are needed." }, 400);
    const input = text.trim();
    if (input === "") return context.json({ error: "text is empty." }, 400);
    if (input.length > MAX_TEXT_CHARS)
      return context.json(
        { error: `text is over ${MAX_TEXT_CHARS} characters.` },
        413,
      );
    const started = performance.now();
    const cloud =
      cloudReach && setting.config.cloud?.langs.includes(lang)
        ? setting.config.cloud
        : null;
    const local =
      setting.config.endpoint && Object.hasOwn(setting.config.voices, lang);
    if (!cloud && !local)
      return context.json(
        { error: "lang is not one of the voice's languages." },
        400,
      );

    // D327: Gemini first for its languages, with a short timeout; any failure goes on to the local voice.
    if (cloud && cloudReach) {
      const done = await askCloud(cloudReach, input, cloud.voice);
      if (done) return done;
      if (!local)
        return context.json({ error: "The voice could not speak." }, 502);
    }
    if (!setting.config.endpoint)
      return context.json({ error: "The voice could not speak." }, 502);

    const controller = new AbortController();
    // The whole request fits in SPEECH_TIMEOUT_MS: what Gemini used is taken off (at least 2 s stay for the local voice).
    const used = performance.now() - started;
    const left =
      used < 1 ? SPEECH_TIMEOUT_MS : Math.max(2_000, SPEECH_TIMEOUT_MS - used);
    const timer = setTimeout(() => controller.abort(), left);
    try {
      const upstream = await speechFetch(setting.config.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: "kokoro",
          input,
          voice: setting.config.voices[lang],
          response_format: "mp3",
        }),
        redirect: "manual",
        signal: controller.signal,
      });
      if (!upstream.ok || !upstream.body)
        return context.json({ error: "The voice could not speak." }, 502);
      const type = upstream.headers.get("content-type") ?? "";
      if (!type.toLowerCase().startsWith("audio/"))
        return context.json({ error: "The voice could not speak." }, 502);
      // Read to the end under the cap and the timeout, then send: a short sentence is a few tens of kB.
      const audio = await readCapped(upstream.body, controller);
      if (!audio)
        return context.json({ error: "The voice answered too much." }, 502);
      return audioResponse(audio, "audio/mpeg");
    } catch {
      return context.json({ error: "The voice did not answer in time." }, 504);
    } finally {
      clearTimeout(timer);
    }
  });
  return routes;
}
