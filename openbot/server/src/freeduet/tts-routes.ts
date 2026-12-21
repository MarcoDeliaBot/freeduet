/**
 * D410: `/api/freeduet/local-tts`, Sofia's local voice (docs/design/voice.md S5). Signed in only (and a phone that is
 * not paired with the computer is refused by the ledger's default, `auth/remote-limits.ts`).
 *
 *   GET  /          what state the voice is in; the licence notice while it waits for the person
 *   POST /licence   the person's confirmation of the licence notice (needs the header `x-freeduet-tts: 1`)
 *   POST /speak     {member, text} -> audio/wav, `Cache-Control: no-store`, in memory only
 *
 * The service's address never goes to the browser, and no text is logged. The member decides the voice: only a member
 * in `MEMBER_VOICES` has one, and the browser never names a voice.
 */
import { Hono, type MiddlewareHandler } from "hono";
import type { AppVariables } from "../auth/guards";
import {
  MAX_TTS_AUDIO_BYTES,
  MAX_TTS_TEXT_CHARS,
  MEMBER_VOICES,
  TTS_SPEAK_TIMEOUT_MS,
  TTS_STATUS_TIMEOUT_MS,
  type TtsSetting,
} from "./tts";

type Fetch = (input: string, init: RequestInit) => Promise<Response>;

/** The only fields of the service's status the browser gets. */
function publicStatus(raw: unknown): Record<string, unknown> {
  const status = (raw ?? {}) as Record<string, unknown>;
  const state = typeof status.state === "string" ? status.state : "error";
  const out: Record<string, unknown> = { on: true, state };
  if (typeof status.sizeLabel === "string") out.sizeLabel = status.sizeLabel;
  if (typeof status.totalBytes === "number") out.totalBytes = status.totalBytes;
  if (typeof status.licenceVersion === "string")
    out.licenceVersion = status.licenceVersion;
  if (typeof status.receivedBytes === "number")
    out.receivedBytes = status.receivedBytes;
  if (typeof status.error === "string") out.error = status.error;
  if (Array.isArray(status.voices))
    out.voices = status.voices.filter((v) => typeof v === "string");
  const licence = status.licence as Record<string, unknown> | undefined;
  if (state === "licence" && licence) {
    out.licence = {
      en: typeof licence.en === "string" ? licence.en : "",
      it: typeof licence.it === "string" ? licence.it : "",
      links: Array.isArray(licence.links)
        ? licence.links.filter((l) => typeof l === "string")
        : [],
    };
  }
  return out;
}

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
    if (size > MAX_TTS_AUDIO_BYTES) {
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

export function createLocalTtsRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  setting: TtsSetting,
  serviceFetch: Fetch = fetch,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);
  if (!setting.on && setting.reason)
    console.warn(`[freeduet] local voice stays off: ${setting.reason}`);
  // One reading at a time per person: the service makes one sentence at a time.
  const active = new Set<string>();

  routes.get("/", async (context) => {
    context.header("Cache-Control", "private, no-store");
    if (!setting.on) return context.json({ on: false });
    try {
      const response = await serviceFetch(`${setting.base}/status`, {
        redirect: "manual",
        signal: AbortSignal.timeout(TTS_STATUS_TIMEOUT_MS),
      });
      if (!response.ok) return context.json({ on: true, state: "unreachable" });
      return context.json(publicStatus(await response.json()));
    } catch {
      return context.json({ on: true, state: "unreachable" });
    }
  });

  routes.post("/licence", async (context) => {
    // A cross-origin HTML form cannot set this header; this route grants no CORS access.
    if (context.req.header("x-freeduet-tts") !== "1")
      return context.json({ error: "Invalid request." }, 403);
    if (!setting.on) return context.json({ error: "The voice is off." }, 503);
    let body: unknown;
    try {
      body = await context.req.json();
    } catch {
      return context.json({ error: "A JSON body is needed." }, 400);
    }
    const { version } = (body ?? {}) as { version?: unknown };
    if (typeof version !== "string" || version.length > 40)
      return context.json({ error: "version is needed." }, 400);
    try {
      const response = await serviceFetch(`${setting.base}/licence`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ version }),
        redirect: "manual",
        signal: AbortSignal.timeout(TTS_STATUS_TIMEOUT_MS),
      });
      if (response.status === 400)
        return context.json(
          { error: "The licence notice changed. Read it again." },
          409,
        );
      if (!response.ok)
        return context.json({ error: "The voice could not start." }, 502);
      return context.json(publicStatus(await response.json()));
    } catch {
      return context.json({ error: "The voice did not answer." }, 502);
    }
  });

  routes.post("/speak", async (context) => {
    if (!setting.on)
      return context.json({ error: "The voice is off.", code: "off" }, 503);
    // As for /licence: a cross-origin HTML form cannot set this header, so another site cannot make
    // this computer spend its processor on a reading (independent review of PR #976).
    if (context.req.header("x-freeduet-tts") !== "1")
      return context.json({ error: "Invalid request." }, 403);
    let body: unknown;
    try {
      body = await context.req.json();
    } catch {
      return context.json({ error: "A JSON body is needed." }, 400);
    }
    const { member, text } = (body ?? {}) as {
      member?: unknown;
      text?: unknown;
    };
    if (typeof member !== "string" || typeof text !== "string")
      return context.json({ error: "member and text are needed." }, 400);
    const voice = Object.hasOwn(MEMBER_VOICES, member)
      ? MEMBER_VOICES[member]
      : undefined;
    if (!voice)
      return context.json({ error: "This member has no server voice." }, 400);
    const input = text.trim();
    if (input === "") return context.json({ error: "text is empty." }, 400);
    if (input.length > MAX_TTS_TEXT_CHARS)
      return context.json(
        { error: `text is over ${MAX_TTS_TEXT_CHARS} characters.` },
        413,
      );
    const person = context.var.actor?.id ?? "";
    if (active.has(person) || active.size >= 4)
      return context.json({ error: "A reading is already running." }, 429);
    active.add(person);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TTS_SPEAK_TIMEOUT_MS);
    const signal = AbortSignal.any([context.req.raw.signal, controller.signal]);
    try {
      const upstream = await serviceFetch(`${setting.base}/speak`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ voice, text: input }),
        redirect: "manual",
        signal,
      });
      if (upstream.status === 503)
        return context.json(
          { error: "The voice is not ready.", code: "not_ready" },
          503,
        );
      if (!upstream.ok || !upstream.body)
        return context.json({ error: "The voice could not speak." }, 502);
      const type = (upstream.headers.get("content-type") ?? "").toLowerCase();
      if (!type.startsWith("audio/"))
        return context.json({ error: "The voice could not speak." }, 502);
      const audio = await readCapped(upstream.body, controller);
      if (!audio || audio.byteLength === 0)
        return context.json({ error: "The voice could not speak." }, 502);
      return new Response(audio, {
        status: 200,
        headers: {
          "content-type": "audio/wav",
          "cache-control": "private, no-store",
          "content-length": String(audio.byteLength),
        },
      });
    } catch {
      return context.json({ error: "The voice did not answer in time." }, 504);
    } finally {
      clearTimeout(timer);
      active.delete(person);
    }
  });
  return routes;
}
