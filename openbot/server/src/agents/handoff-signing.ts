import { randomUUID } from "node:crypto";
import { mintRunAssertion, type RunAssertion } from "./callback-token";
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
): RunAssertion {
  return {
    botId: work.toBotId,
    actorId: work.actorId,
    runId,
    threadId: work.threadId,
    depth: work.depth,
    ...(work.initiator ? { initiator: work.initiator } : {}),
    ...(claim ? { handoff: claim } : {}),
    // D435: a forward hop of a watched turn stays watched; a relay (`answerIn`) is the server's own turn.
    ...(work.watched && !work.answerIn ? { watched: true as const } : {}),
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
