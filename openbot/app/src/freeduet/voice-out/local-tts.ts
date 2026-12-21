import { useEffect, useSyncExternalStore } from "react";
import { tryClient } from "@/lib/client";
import { createVoicePlayer } from "./player";

/**
 * D410: Sofia's local voice (docs/design/voice.md S5). What the server says about the voice, a store for it, and
 * the player that reads Sofia's replies with it.
 *
 * Only Sofia (`teacher`) has a server voice; every other member keeps the browser voice. The server decides the
 * voice from the member, so the browser never names one.
 */

export const TTS_MEMBER = "teacher";
const BASE = "/api/freeduet/local-tts";

export type TtsState =
  | "off"
  | "unreachable"
  | "licence"
  | "downloading"
  | "loading"
  | "preparing"
  | "ready"
  | "error";

export type TtsLicence = { en: string; it: string; links: string[] };

export type TtsStatus = {
  state: TtsState;
  sizeLabel: string;
  totalBytes: number;
  receivedBytes: number;
  licenceVersion: string;
  licence: TtsLicence | null;
  error: string;
};

const OFF: TtsStatus = {
  state: "off",
  sizeLabel: "",
  totalBytes: 0,
  receivedBytes: 0,
  licenceVersion: "",
  licence: null,
  error: "",
};

const STATES: readonly TtsState[] = [
  "unreachable",
  "licence",
  "downloading",
  "loading",
  "preparing",
  "ready",
  "error",
];

/** The status the server's `GET /api/freeduet/local-tts` answered; off unless it says on with a known state. */
export function ttsStatusOf(body: unknown): TtsStatus {
  const raw = (body ?? {}) as Record<string, unknown>;
  if (raw.on !== true) return OFF;
  const state = STATES.find((candidate) => candidate === raw.state);
  if (!state) return { ...OFF, state: "error" };
  const licence = raw.licence as Record<string, unknown> | undefined;
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  return {
    state,
    sizeLabel: text(raw.sizeLabel),
    totalBytes: typeof raw.totalBytes === "number" ? raw.totalBytes : 0,
    receivedBytes:
      typeof raw.receivedBytes === "number" ? raw.receivedBytes : 0,
    licenceVersion: text(raw.licenceVersion),
    licence:
      state === "licence" && licence
        ? {
            en: text(licence.en),
            it: text(licence.it),
            links: Array.isArray(licence.links)
              ? licence.links.filter(
                  (link): link is string =>
                    typeof link === "string" && link.startsWith("https://"),
                )
              : [],
          }
        : null,
    error: text(raw.error),
  };
}

/** The server voice reads this member's replies now: the voice is ready and the member is Sofia. */
export function serverVoiceFor(
  status: Pick<TtsStatus, "state">,
  member: string | undefined,
): boolean {
  return status.state === "ready" && member === TTS_MEMBER;
}

const FRESH_MS = 60_000;
let status: TtsStatus = OFF;
let askedAt = 0;
let asking = false;
const listeners = new Set<() => void>();

function publish(next: TtsStatus) {
  if (JSON.stringify(next) === JSON.stringify(status)) return;
  status = next;
  for (const listener of listeners) listener();
}

async function ask(force = false) {
  if (asking || (!force && Date.now() - askedAt < FRESH_MS)) return;
  asking = true;
  askedAt = Date.now();
  let next = OFF;
  try {
    const response = await tryClient(BASE);
    if (response.ok) next = ttsStatusOf(await response.json());
  } catch {
    // Not signed in, a phone not paired, an older server: the voice is off.
  }
  asking = false;
  publish(next);
}

/** For tests: forget what was read. */
export function resetTtsStatus() {
  status = OFF;
  askedAt = 0;
  asking = false;
  for (const listener of listeners) listener();
}

/**
 * The status, asked once a minute at most. `watch`: the settings card asks every three seconds while the voice is
 * downloading or being made ready, so the person sees it go on.
 */
export function useLocalTtsStatus(watch = false): TtsStatus {
  useEffect(() => {
    void ask(watch);
  }, [watch]);
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => status,
    () => OFF,
  );
  const busy =
    current.state === "downloading" ||
    current.state === "loading" ||
    current.state === "preparing";
  useEffect(() => {
    if (!watch || !busy) return;
    const timer = setInterval(() => void ask(true), 3000);
    return () => clearInterval(timer);
  }, [watch, busy]);
  return current;
}

/** The person's confirmation of the licence notice the server showed. Resolves to whether it was accepted. */
export async function confirmTtsLicence(version: string): Promise<boolean> {
  try {
    const response = await fetch(`${BASE}/licence`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json", "x-freeduet-tts": "1" },
      body: JSON.stringify({ version }),
    });
    await ask(true);
    return response.ok;
  } catch {
    return false;
  }
}

/** Plays Sofia's replies: the server makes sentence n+1 while sentence n plays (the player prefetches). */
export const sofiaPlayer = createVoicePlayer({
  async fetchAudio(chunk, signal) {
    const response = await fetch(`${BASE}/speak`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json", "x-freeduet-tts": "1" },
      body: JSON.stringify({ member: TTS_MEMBER, text: chunk.text }),
      signal,
    });
    if (!response.ok) throw new Error("The voice could not speak.");
    return URL.createObjectURL(await response.blob());
  },
  createAudio: (url) => new Audio(url) as never,
  release: (url) => URL.revokeObjectURL(url),
});

export function useSofiaPlayerState() {
  return useSyncExternalStore(
    sofiaPlayer.subscribe,
    sofiaPlayer.getState,
    sofiaPlayer.getState,
  );
}
