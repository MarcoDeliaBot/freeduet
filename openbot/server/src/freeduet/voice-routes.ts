/**
 * D321: `GET /api/freeduet/voice` and `POST /api/freeduet/voice/speak`. Signed in only, like the other
 * /api/freeduet routes. The speech server's address is never sent to the browser, and the request to it
 * is built here from the person's `text` and `lang` and nothing else.
 */
import { Hono, type MiddlewareHandler } from "hono";
import type { AppVariables } from "../auth/guards";
import {
  MAX_AUDIO_BYTES,
  MAX_TEXT_CHARS,
  RATE_PER_MINUTE,
  SPEECH_TIMEOUT_MS,
  type VoiceSetting,
} from "./voice";

type Fetch = (input: string, init: RequestInit) => Promise<Response>;

export function createLocalVoiceRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  setting: VoiceSetting,
  speechFetch: Fetch = fetch,
  now: () => number = Date.now,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);
  const recent = new Map<string, number[]>();

  routes.get("/", (context) => {
    context.header("Cache-Control", "private, no-store");
    return context.json({
      on: setting.on,
      languages: setting.on ? Object.keys(setting.config.voices) : [],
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
    if (!Object.hasOwn(setting.config.voices, lang))
      return context.json(
        { error: "lang is not one of the voice's languages." },
        400,
      );

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SPEECH_TIMEOUT_MS);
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
      const reader = upstream.body.getReader();
      const parts: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_AUDIO_BYTES) {
          controller.abort();
          return context.json({ error: "The voice answered too much." }, 502);
        }
        parts.push(value);
      }
      const audio = new Uint8Array(size);
      let offset = 0;
      for (const part of parts) {
        audio.set(part, offset);
        offset += part.byteLength;
      }
      return new Response(audio, {
        status: 200,
        headers: {
          "content-type": "audio/mpeg",
          "cache-control": "private, no-store",
          "content-length": String(size),
        },
      });
    } catch {
      return context.json({ error: "The voice did not answer in time." }, 504);
    } finally {
      clearTimeout(timer);
    }
  });
  return routes;
}
