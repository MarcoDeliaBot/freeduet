/**
 * The limits a headless turn runs under, in one place.
 *
 * No imports, on purpose: the routines sweep runs as a CronJob and derives its own cutoff from
 * `turnTimeoutMs`, so it reads this file without pulling the turn runner, the Intelligence client and
 * everything behind them into that process.
 */
export const TURN_LIMITS = {
  /** How long one headless turn may take before it is stopped. */
  turnTimeoutMs: 5 * 60_000,

  /**
   * How long a task thread's turn may take (D352). A task is work the person started and waits for
   * (a small game, a page, a report), so it gets the same ceiling as a hand-off to a member
   * (`HOP_CAP_MS`, D170, 25 minutes), not the five minutes of a routine. A live run of 13 December
   * 2026 stopped two task turns at exactly 300 s with nothing delivered. Routines, check-ins and
   * every other headless turn keep `turnTimeoutMs`. The thread lock is renewed by the heartbeat for
   * the whole turn, so this does not change `lockTtlSeconds`.
   */
  taskTurnTimeoutMs: 25 * 60_000,

  /**
   * The gap between stopping a turn and giving up on it.
   *
   * `abortRun` on `RunSelectedAgent` reaches the agent the run turned into, and that agent does not
   * exist until `build()` resolves (`copilot.ts:649, 664-673`): during that window the wrapper has no
   * `inner`, so abort is a no-op and the deadline cannot actually stop anything. This is the backstop
   * that settles the promise anyway, so a firing cannot hang for ever on a build that never finishes.
   */
  abortGraceMs: 5_000,

  /**
   * The lock lifetime this turn asks for, and how often it renews.
   *
   * The same relationship the runtime's own handler uses: renew comfortably inside the lifetime so one
   * slow request does not drop a lock we still hold. The lifetime matters to a person: while it is
   * held, their browser's next message is refused with 409 "Thread lock denied" (`run.mjs:91`), so a
   * lock leaked by a failed routine locks them out of their own conversation for that long.
   *
   * 120 SECONDS, THE PLATFORM'S OWN. The Intelligence platform currently ignores the requested
   * lifetime and applies its fixed 120 seconds on acquire and renew (`THREAD_LOCK_TTL_SECONDS` in
   * `apps/app-api/src/routes/thread-lock.ts`), so asking for the same number keeps this one true. It
   * was 20, which never took effect.
   *
   * And it is the right number if the platform starts honouring it. A renewal that merely failed is
   * skipped rather than ending the turn (see `keepLease`), so the lifetime is what carries a turn
   * across a missed renewal: 120 seconds survives about seven at a 15-second heartbeat, where 20
   * would have lost the lock to one. The cost is how long a crashed turn holds the conversation,
   * which is two minutes either way today.
   */
  lockTtlSeconds: 120,
  heartbeatMs: 15_000,
} as const;
