/**
 * D410: Sofia's local voice (docs/design/voice.md S5). Configuration and the closed member-to-voice list.
 *
 * Off unless `FREEDUET_TTS=local`. The service (openbot/voice) runs beside the stack on this computer and is reached on
 * loopback or the home network only (`localHostOk`, the rule of the D321 voice). It holds the model; nothing here
 * downloads anything.
 */
import { localHostOk } from "./voice";

/** The members that have a server voice, and which. Everybody else keeps the browser voice. */
export const MEMBER_VOICES: Readonly<Record<string, string>> = {
  teacher: "sofia-it",
};

export const MAX_TTS_TEXT_CHARS = 600;
export const TTS_SPEAK_TIMEOUT_MS = 150_000;
export const TTS_STATUS_TIMEOUT_MS = 4_000;
export const MAX_TTS_AUDIO_BYTES = 20 * 1024 * 1024;

export type TtsSetting =
  | { on: true; base: string }
  | { on: false; reason: string | null };

export function readTtsSetting(
  env: Record<string, string | undefined>,
): TtsSetting {
  const flag = env.FREEDUET_TTS?.trim();
  if (!flag || flag === "off") return { on: false, reason: null };
  if (flag !== "local")
    return { on: false, reason: "FREEDUET_TTS must be local, or unset" };
  const port = env.FREEDUET_TTS_PORT?.trim() || "4250";
  if (!/^\d{1,5}$/.test(port))
    return { on: false, reason: "FREEDUET_TTS_PORT must be a port number" };
  const raw = env.FREEDUET_TTS_URL?.trim() || `http://127.0.0.1:${port}`;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { on: false, reason: "FREEDUET_TTS_URL is not a web address" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    return {
      on: false,
      reason: "FREEDUET_TTS_URL must start with http:// or https://",
    };
  if (url.username || url.password || url.search || url.hash)
    return {
      on: false,
      reason:
        "FREEDUET_TTS_URL must not hold a user name, a password, a query or a fragment",
    };
  if (!localHostOk(url.hostname))
    return {
      on: false,
      reason:
        "FREEDUET_TTS_URL is refused: the voice must be on this machine or the home network",
    };
  return { on: true, base: `${url.origin}${url.pathname}`.replace(/\/+$/, "") };
}
