import type { TurnRunner } from "@openbot/toolkit/run-turn";

/**
 * A turn runner that tells the conversation it is busy for as long as the turn runs.
 *
 * A run the browser starts is announced by the runtime (`onRunBusy`), but a turn the server starts
 * on its own is not: the continuation after Allow once ran for about 20 seconds with nothing on the
 * person's screen saying the Bot was working, then the answer simply appeared. The roster's busy
 * flag is what the app's header pill reads for work it did not start, so this sets it around the
 * turn and clears it however the turn ends. A failure to announce never fails the turn.
 */
export function signallingBusy(
  runner: TurnRunner,
  signalBusy: (threadId: string, busy: boolean, runId: string) => Promise<void>,
): TurnRunner {
  return async (input) => {
    const busyOwner = `server-turn:${crypto.randomUUID()}`;
    await signalBusy(input.threadId, true, busyOwner).catch(() => undefined);
    try {
      return await runner(input);
    } finally {
      await signalBusy(input.threadId, false, busyOwner).catch(() => undefined);
    }
  };
}

/**
 * How often a long turn says again that it is still working. The channel's busy claim lives 15
 * minutes (`BUSY_CLAIM_MS` in `activity/activity.ts`) and a task turn or a hop may run 25, so the
 * claim is written again well inside its life (D353).
 */
export const BUSY_RENEW_MS = 5 * 60_000;

/**
 * Announces busy again every `BUSY_RENEW_MS` until the returned function is called. The caller made
 * the first announce; call the returned function in `finally` so the renewals stop however the turn
 * ends, before the caller clears the claim. A failed renewal is ignored, as the first announce is,
 * and the timer never keeps the process alive.
 */
export function renewBusy(
  renew: () => Promise<void>,
  everyMs: number = BUSY_RENEW_MS,
): () => void {
  let stopped = false;
  const timer = setInterval(() => {
    if (stopped) return;
    void renew().catch(() => undefined);
  }, everyMs);
  timer.unref?.();
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
