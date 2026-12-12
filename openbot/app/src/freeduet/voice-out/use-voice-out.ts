import { useEffect, useSyncExternalStore } from "react";
import type { MessageId } from "@/freeduet/i18n/catalogs";
import { tryClient } from "@/lib/client";
import { type PlayerState, voicePlayer } from "./player";

/** `cloud`: the languages Google reads with the Gemini voice (D327), empty when the cloud voice is off. */
export type VoiceStatus = { on: boolean; languages: string[]; cloud: string[] };

const OFF: VoiceStatus = { on: false, languages: [], cloud: [] };

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

/** The status the server's `GET /api/freeduet/voice` answered; off unless it says the voice is on. */
export function voiceStatusOf(body: unknown): VoiceStatus {
  const parsed = (body ?? {}) as Partial<Record<keyof VoiceStatus, unknown>>;
  if (parsed.on !== true || !Array.isArray(parsed.languages)) return OFF;
  return {
    on: true,
    languages: strings(parsed.languages),
    cloud: strings(parsed.cloud),
  };
}

/**
 * The note under the read-aloud setting that says Italian is read by Google, or null. It shows only
 * when the voice is on and the cloud voice reads Italian (D337).
 */
export function cloudLineOf(voice: VoiceStatus): MessageId | null {
  return voice.on && voice.cloud.includes("it")
    ? "settings.readAloudCloudItalian"
    : null;
}
const FRESH_MS = 5 * 60_000;

/*
 * `GET /api/freeduet/voice`, kept in a small store of its own rather than in a query: the transcript draws
 * in places that have no query client (the stories, the tests), and a missing voice must cost nothing.
 * Any failure reads as off. It is asked at most once every five minutes, and only once a reply is drawn.
 */
let status: VoiceStatus = OFF;
let askedAt = 0;
let asking = false;
const listeners = new Set<() => void>();

async function ask() {
  if (asking || Date.now() - askedAt < FRESH_MS) return;
  asking = true;
  askedAt = Date.now();
  let next = OFF;
  try {
    const response = await tryClient("/api/freeduet/voice");
    if (response.ok) next = voiceStatusOf(await response.json());
  } catch {
    // Not signed in, an older server, no network: the voice is off.
  }
  asking = false;
  if (
    next.on !== status.on ||
    next.languages.join() !== status.languages.join() ||
    next.cloud.join() !== status.cloud.join()
  ) {
    status = next;
    for (const listener of listeners) listener();
  }
}

/** For tests: forget what was read, so the next reader asks again. */
export function resetVoiceStatus() {
  status = OFF;
  askedAt = 0;
  asking = false;
  for (const listener of listeners) listener();
}

export function useVoiceStatus(): VoiceStatus {
  useEffect(() => {
    void ask();
  }, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => status,
    () => OFF,
  );
}

export function useVoicePlayerState(): PlayerState {
  return useSyncExternalStore(
    voicePlayer.subscribe,
    voicePlayer.getState,
    voicePlayer.getState,
  );
}
