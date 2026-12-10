import { useEffect, useSyncExternalStore } from "react";
import { tryClient } from "@/lib/client";
import { type PlayerState, voicePlayer } from "./player";

export type VoiceStatus = { on: boolean; languages: string[] };

const OFF: VoiceStatus = { on: false, languages: [] };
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
    if (response.ok) {
      const body = (await response.json()) as Partial<VoiceStatus>;
      if (body.on === true && Array.isArray(body.languages))
        next = {
          on: true,
          languages: body.languages.filter((l) => typeof l === "string"),
        };
    }
  } catch {
    // Not signed in, an older server, no network: the voice is off.
  }
  asking = false;
  if (
    next.on !== status.on ||
    next.languages.join() !== status.languages.join()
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
