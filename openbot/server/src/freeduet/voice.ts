/**
 * D321: a member's reply read aloud with a LOCAL voice. Configuration only: FreeDuet ships no speech code.
 * Any OpenAI-compatible speech server (`POST <base>/v1/audio/speech`) on this machine or the home network
 * will do; the reference one is Kokoro-FastAPI (docs/VOICE.md).
 *
 * Off by default. `FREEDUET_VOICE_URL` empty or missing is off. A URL whose host is not this machine or the
 * person's own home network is refused at start, and the voice stays off: a cloud voice is not part of this
 * (it would be a paid engine under the person's caps, later).
 *
 * D327, one exception the person switches on: `FREEDUET_VOICE_CLOUD=gemini` sends the languages in
 * `FREEDUET_VOICE_CLOUD_LANGS` (default `it`) to Google's Gemini text-to-speech, with the local voice as the fallback. Only the
 * text to read and the voice name go to Google, and the call is made by agent-freeduet with the saved key of the FREE `google`
 * provider (voice-routes.ts). Off unless that line is set.
 */
import { isIP } from "node:net";

/** Built-in map for the Kokoro languages. */
export const DEFAULT_VOICES: Readonly<Record<string, string>> = {
  en: "af_heart",
  it: "if_sara",
  es: "ef_dora",
  fr: "ff_siwis",
  pt: "pf_dora",
};

export const MAX_TEXT_CHARS = 600;
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024;
export const SPEECH_TIMEOUT_MS = 20_000;
export const RATE_PER_MINUTE = 60;

/** D327: the cloud voice. `langs` are the languages sent to Gemini; `voice` is its voice name. */
export type CloudVoice = { langs: readonly string[]; voice: string };

export const GEMINI_TIMEOUT_MS = 12_000;
export const DEFAULT_GEMINI_VOICE = "Kore";

export type VoiceConfig = {
  /** The speech endpoint, `<base>/v1/audio/speech`; null when only the cloud voice is set. Never sent to the browser. */
  endpoint: string | null;
  voices: Readonly<Record<string, string>>;
  cloud: CloudVoice | null;
};

export type VoiceSetting =
  /** `warning`: a bad cloud value that was ignored, so only the local voice is on (review of PR #854). */
  | { on: true; config: VoiceConfig; warning?: string }
  | { on: false; reason: string | null };

/**
 * Loopback, `host.docker.internal`, a `*.local` name, or an address literal in the person's own LAN
 * (10/8, 192.168/16, unique-local IPv6). Never link-local (169.254/16 holds a cloud's metadata service),
 * the Docker networks' ranges (172.16/12, 198.18/15), a public address, or a name with no dot.
 * The same rule as the llama.cpp card (`_local_host_ok` in agent-freeduet/freeduet/engine_panel.py).
 */
export function localHostOk(rawHost: string): boolean {
  let host = rawHost.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[") && host.endsWith("]")) host = host.slice(1, -1);
  if (host === "localhost" || host === "host.docker.internal") return true;
  if (
    host.endsWith(".local") &&
    host.length > ".local".length &&
    /^[a-z0-9.-]+$/.test(host)
  )
    return true;
  const family = isIP(host);
  if (family === 4) return ipv4Ok(host.split(".").map(Number));
  if (family === 6) {
    const bytes = ipv6Bytes(host);
    if (!bytes) return false;
    const mapped =
      bytes.slice(0, 10).every((b) => b === 0) &&
      bytes[10] === 0xff &&
      bytes[11] === 0xff;
    if (mapped) return ipv4Ok([bytes[12], bytes[13], bytes[14], bytes[15]]);
    if (bytes.slice(0, 15).every((b) => b === 0) && bytes[15] === 1)
      return true;
    if (bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80) return false;
    return (bytes[0] & 0xfe) === 0xfc;
  }
  return false;
}

function ipv4Ok([a, b]: number[]): boolean {
  if (a === 127) return true;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  return a === 10 || (a === 192 && b === 168);
}

function ipv6Bytes(address: string): number[] | null {
  let text = address.split("%")[0];
  let tail: number[] = [];
  const dotted = text.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (dotted) {
    const parts = dotted[2].split(".").map(Number);
    tail = parts;
    text = `${dotted[1]}0:0`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 ? missing !== 0 : missing < 0) return null;
  const groups = [
    ...head,
    ...Array(halves.length === 2 ? missing : 0).fill("0"),
    ...rest,
  ];
  if (groups.length !== 8) return null;
  const bytes: number[] = [];
  for (const group of groups) {
    const value = Number.parseInt(group, 16);
    if (!/^[0-9a-f]{1,4}$/i.test(group) || Number.isNaN(value)) return null;
    bytes.push(value >> 8, value & 0xff);
  }
  if (dotted) bytes.splice(12, 4, ...tail);
  return bytes;
}

function parseVoices(
  raw: string | undefined,
): { voices: Record<string, string> } | { error: string } {
  const voices: Record<string, string> = { ...DEFAULT_VOICES };
  if (!raw?.trim()) return { voices };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "FREEDUET_VOICE_VOICES is not valid JSON" };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    return { error: "FREEDUET_VOICE_VOICES must be a JSON object" };
  for (const [language, voice] of Object.entries(parsed)) {
    if (
      !/^[a-z]{2,3}$/.test(language) ||
      typeof voice !== "string" ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(voice)
    )
      return {
        error: "FREEDUET_VOICE_VOICES has an entry that is not language: voice",
      };
    voices[language] = voice;
  }
  return { voices };
}

function parseCloud(
  env: Record<string, string | undefined>,
): { cloud: CloudVoice | null } | { error: string } {
  const which = env.FREEDUET_VOICE_CLOUD?.trim().toLowerCase();
  if (!which) return { cloud: null };
  if (which !== "gemini")
    return { error: "FREEDUET_VOICE_CLOUD can only be gemini" };
  const langs = (env.FREEDUET_VOICE_CLOUD_LANGS?.trim() || "it")
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  if (langs.length === 0 || langs.some((lang) => !/^[a-z]{2,3}$/.test(lang)))
    return { error: "FREEDUET_VOICE_CLOUD_LANGS is not a list of languages" };
  const voice = env.FREEDUET_VOICE_GEMINI_VOICE?.trim() || DEFAULT_GEMINI_VOICE;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(voice))
    return { error: "FREEDUET_VOICE_GEMINI_VOICE is not a voice name" };
  return { cloud: { langs: [...new Set(langs)], voice } };
}

/**
 * Reads the setting from the environment. Never throws: a bad local value leaves the voice off, with a reason to log.
 * A bad cloud value turns only the cloud voice off: the local voice stays on, with a warning to log (review of PR #854).
 */
export function readVoiceSetting(
  env: Record<string, string | undefined>,
): VoiceSetting {
  const parsed = parseCloud(env);
  const cloudError = "error" in parsed ? parsed.error : undefined;
  const cloud = { cloud: "error" in parsed ? null : parsed.cloud };
  const raw = env.FREEDUET_VOICE_URL?.trim();
  if (!raw) {
    if (cloudError) return { on: false, reason: cloudError };
    if (!cloud.cloud) return { on: false, reason: null };
    return {
      on: true,
      config: { endpoint: null, voices: {}, cloud: cloud.cloud },
    };
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { on: false, reason: "FREEDUET_VOICE_URL is not a web address" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    return {
      on: false,
      reason: "FREEDUET_VOICE_URL must start with http:// or https://",
    };
  if (url.username || url.password)
    return {
      on: false,
      reason: "FREEDUET_VOICE_URL must not hold a user name or password",
    };
  if (!localHostOk(url.hostname))
    return {
      on: false,
      reason:
        "FREEDUET_VOICE_URL is refused: the voice must be on this machine or the home network (localhost, host.docker.internal, a *.local name or a private address)",
    };
  // A query or a fragment would end up in front of the /v1/audio/speech path (review of PR #843).
  if (url.search || url.hash)
    return {
      on: false,
      reason: "FREEDUET_VOICE_URL must not hold a query (?) or a fragment (#)",
    };
  const voices = parseVoices(env.FREEDUET_VOICE_VOICES);
  if ("error" in voices) return { on: false, reason: voices.error };
  const base = `${url.origin}${url.pathname}`
    .replace(/\/+$/, "")
    .replace(/\/v1$/, "");
  return {
    on: true,
    config: {
      endpoint: `${base}/v1/audio/speech`,
      voices: voices.voices,
      cloud: cloud.cloud,
    },
    ...(cloudError
      ? { warning: `${cloudError}; only the local voice is on` }
      : {}),
  };
}
