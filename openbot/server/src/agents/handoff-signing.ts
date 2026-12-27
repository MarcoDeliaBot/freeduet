import { randomUUID } from "node:crypto";
import {
  mintRunAssertion,
  type RunAssertion,
  WATCHED_HOP_MAX_AGE_MS,
} from "./callback-token";
import type { HandoffWork } from "./handoff-runner";

/**
 * The signed run identity for a queued handoff delivery.
 *
 * Kept outside index.ts so tests can exercise the same production boundary without booting the
 * server. The queue already carries the original run context; this function is the single place that
 * turns that queued context into the assertion the addressed Bot receives.
 */
export function handoffDeliveryRunAssertion(
  work: HandoffWork,
  runId: string,
  claim?: RunAssertion["handoff"],
  now: number = Date.now(),
): RunAssertion {
  return {
    botId: work.toBotId,
    actorId: work.actorId,
    runId,
    threadId: work.threadId,
    depth: work.depth,
    ...(work.initiator ? { initiator: work.initiator } : {}),
    ...(claim ? { handoff: claim } : {}),
    // D435: a forward hop of a watched turn stays watched while the person's request is recent; a hop delivered
    // later, and a relay (`answerIn`, the server's own turn), do not.
    ...(work.watched &&
    !work.answerIn &&
    now - work.watched <= WATCHED_HOP_MAX_AGE_MS
      ? { watched: work.watched }
      : {}),
    // D234: only a continuation row carries it, and only the server writes that row.
    ...(work.continues
      ? { continues: { request: work.continues.request } }
      : {}),
  };
}

export function signHandoffDeliveryRun(
  work: HandoffWork,
  encryptionKey: string,
  runId: string = randomUUID(),
  claim?: RunAssertion["handoff"],
): string {
  return mintRunAssertion(
    handoffDeliveryRunAssertion(work, runId, claim),
    encryptionKey,
  );
}
