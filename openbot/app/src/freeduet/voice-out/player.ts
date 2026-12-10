/**
 * D321: plays chunks of a reply one after the other, fetching chunk n+1 while chunk n plays.
 *
 * One player for the whole app: only one reply is read at a time, a second press on the same reply stops
 * it, and a press on another reply replaces it. The browser and the network are injected, so the order,
 * the prefetch, the stop and the "never while the person speaks" rule are tested without either.
 */
import type { SpeakChunk } from "./chunks";

export type AudioLike = {
  play(): Promise<void>;
  pause(): void;
  onended: (() => void) | null;
  onerror: (() => void) | null;
};

export type PlayerDeps = {
  /** The audio of one chunk, as an address the audio element can play. Rejects when the voice cannot speak. */
  fetchAudio(chunk: SpeakChunk, signal: AbortSignal): Promise<string>;
  createAudio(url: string): AudioLike;
  release(url: string): void;
};

export type PlayerState = {
  key: string | null;
  status: "idle" | "loading" | "playing";
};

const IDLE: PlayerState = { key: null, status: "idle" };

export function createVoicePlayer(deps: PlayerDeps) {
  let state: PlayerState = IDLE;
  let run = 0;
  let controller: AbortController | null = null;
  let current: { audio: AudioLike; url: string } | null = null;
  let micOpen = false;
  const listeners = new Set<() => void>();
  const set = (next: PlayerState) => {
    state = next;
    for (const listener of listeners) listener();
  };

  function stop() {
    run += 1;
    controller?.abort();
    controller = null;
    if (current) {
      current.audio.onended = null;
      current.audio.onerror = null;
      current.audio.pause();
      deps.release(current.url);
      current = null;
    }
    if (state.status !== "idle") set(IDLE);
  }

  async function play(key: string, chunks: readonly SpeakChunk[]) {
    stop();
    if (micOpen || chunks.length === 0) return;
    const mine = run;
    const abort = new AbortController();
    controller = abort;
    set({ key, status: "loading" });
    const fetchOne = (index: number) => {
      const promise = deps.fetchAudio(chunks[index], abort.signal);
      // A prefetch that fails is read when its turn comes; until then it must not be an unhandled rejection.
      promise.catch(() => {});
      return promise;
    };
    let next: Promise<string> = fetchOne(0);
    for (let index = 0; index < chunks.length; index++) {
      let url: string;
      try {
        url = await next;
      } catch {
        if (run === mine) stop();
        return;
      }
      if (run !== mine || micOpen) {
        deps.release(url);
        return;
      }
      if (index + 1 < chunks.length) next = fetchOne(index + 1);
      const audio = deps.createAudio(url);
      const finished = new Promise<boolean>((resolve) => {
        audio.onended = () => resolve(true);
        audio.onerror = () => resolve(false);
      });
      current = { audio, url };
      try {
        await audio.play();
      } catch {
        // The browser refused to start it (no press yet on this page): stop quietly.
        if (run === mine) stop();
        return;
      }
      if (run !== mine) return;
      set({ key, status: "playing" });
      const ok = await finished;
      if (run !== mine) return;
      deps.release(url);
      current = null;
      if (!ok) {
        stop();
        return;
      }
    }
    if (run === mine) stop();
  }

  return {
    play,
    stop,
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** The microphone is open (dictation or a call): nothing is read, and what is being read stops. */
    setMicOpen(open: boolean) {
      micOpen = open;
      if (open) stop();
    },
  };
}

/** The browser's player: the app's own server fetches the audio, the page plays it. */
export const voicePlayer = createVoicePlayer({
  async fetchAudio(chunk, signal) {
    const response = await fetch("/api/freeduet/voice/speak", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: chunk.text, lang: chunk.lang }),
      signal,
    });
    if (!response.ok) throw new Error("The voice could not speak.");
    return URL.createObjectURL(await response.blob());
  },
  createAudio: (url) => new Audio(url) as unknown as AudioLike,
  release: (url) => URL.revokeObjectURL(url),
});
