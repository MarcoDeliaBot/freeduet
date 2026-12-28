import type { Message } from "@ag-ui/core";
import type { QueryClient } from "@tanstack/react-query";
import { fullAccessOptions } from "@/freeduet/full-access-section";
import { workStatusQueryOptions } from "@/freeduet/work-status/status";
import { approvalInboxOptions } from "@/lib/approvals";
import type { ContinueOffer } from "@/lib/channels/run-error-memory";
import { isApprovalWaitingResult } from "@/lib/channels/run-lifecycle";
import { isUnansweredResult } from "@/lib/copilot/repair-history";

/*
 * D457: when a stopped turn may be carried on with one press
 * (docs/design/continue-and-ask-the-person.md section 4). Every function here answers "no" when in doubt.
 */

/** The codes of a turn that stopped on a limit or an engine that gave up. Anything else gets no button. */
const CONTINUE_CODES: ReadonlySet<string> = new Set([
  "FREEDUET_ENGINE_LIMITED",
  "AGENT_STREAM_STALLED",
  "FREEDUET_TURN_TIMEOUT",
  "FREEDUET_ENGINE_UNAVAILABLE",
]);

export function isContinueCode(code: unknown): boolean {
  return typeof code === "string" && CONTINUE_CODES.has(code);
}

/** The calls among `messages` that have a result: not one that waits in a card, nor the repair's filler. */
function answeredCalls(messages: readonly Message[]): Set<string> {
  return new Set(
    messages.flatMap((message) =>
      message.role === "tool" &&
      !isApprovalWaitingResult(message) &&
      !isUnansweredResult(message)
        ? [message.toolCallId]
        : [],
    ),
  );
}

/**
 * The tool calls made since the person's message `userMessageId`, and whether each has a result. Null when
 * that message is not there any more: what the turn did cannot be known, so nothing is offered.
 */
export function stoppedCalls(
  messages: readonly Message[],
  userMessageId: string,
): ContinueOffer["calls"] | null {
  const from = messages.findIndex((message) => message.id === userMessageId);
  if (from < 0) return null;
  const turn = messages.slice(from + 1);
  const answered = answeredCalls(turn);
  return turn.flatMap((message) =>
    message.role === "assistant"
      ? (message.toolCalls ?? []).map((call) => ({
          id: call.id,
          name: call.function.name,
          done: answered.has(call.id),
        }))
      : [],
  );
}

/**
 * The calls of a turn the button started, together with those of the turns it carried on. Without them the
 * next button would have no warning, ignore Full access and not say "check first" about a send made earlier.
 * A result that reached the conversation since, such as an approved card's, marks its call done.
 */
export function carriedCalls(
  earlier: ContinueOffer["calls"],
  now: ContinueOffer["calls"],
  messages: readonly Message[],
): ContinueOffer["calls"] {
  const answered = answeredCalls(messages);
  const merged = new Map(
    earlier.map((call) => [
      call.id,
      { ...call, done: call.done || answered.has(call.id) },
    ]),
  );
  for (const call of now) {
    const before = merged.get(call.id);
    merged.set(call.id, { ...call, done: call.done || before?.done === true });
  }
  return [...merged.values()];
}

export function isHandOffTool(name: string): boolean {
  return name === "message_bot" || name.endsWith("__message_bot");
}

/** How long the three reads may take before the answer is "no". */
const READ_DEADLINE_MS = 3000;

type Where = { memberId: string; threadId: string };

/**
 * Whether the button may stand now, read fresh from the server: no card or question waiting on the person
 * here, no hand-off of this conversation still open, and, after any tool call, no Full access (a repeat
 * would then pass with no card). A read that fails or is late is a "no".
 */
export async function continueIsOpen(
  client: QueryClient,
  offer: ContinueOffer,
  { memberId, threadId }: Where,
): Promise<boolean> {
  const acted = offer.calls.length > 0;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    const [inbox, work, access] = await Promise.race([
      Promise.all([
        client.fetchQuery({ ...approvalInboxOptions(), staleTime: 0 }),
        client.fetchQuery({ ...workStatusQueryOptions(), staleTime: 0 }),
        acted
          ? client.fetchQuery({ ...fullAccessOptions(), staleTime: 0 })
          : null,
      ]),
      new Promise<never>((_resolve, reject) => {
        deadline = setTimeout(
          () => reject(new Error("Too slow")),
          READ_DEADLINE_MS,
        );
      }),
    ]);
    const calls = new Set(offer.calls.map((call) => call.id));
    const cardWaits = inbox.requests.some(
      (request) =>
        request.status === "pending" &&
        (request.action.threadId === threadId ||
          request.action.askedIn === threadId ||
          (request.action.toolCallId !== undefined &&
            calls.has(request.action.toolCallId))),
    );
    if (cardWaits) return false;
    if (inbox.questions.some((question) => question.threadId === threadId))
      return false;
    // A colleague's answer that the asking member has not said yet. A server that does not say is a "no".
    if (!work.relaying || work.relaying.includes(threadId)) return false;
    if (
      work.handoffs.some(
        (hop) => hop.threadId === threadId && hop.state !== "done",
      )
    )
      return false;
    if (!acted) return true;
    if (!access || access.bots[memberId]) return false;
    // A hand-off made again runs under the colleague's own setting, so any member's Full access counts.
    return !(
      offer.calls.some((call) => isHandOffTool(call.name)) &&
      Object.keys(access.bots).length > 0
    );
  } catch {
    return false;
  } finally {
    clearTimeout(deadline);
  }
}

/** One press per failed turn in this page, whatever remounts in between. */
const claimed = new Set<string>();

export function claimContinue(channelId: string, after: string): boolean {
  const key = `${channelId}\n${after}`;
  if (claimed.has(key)) return false;
  claimed.add(key);
  return true;
}

/** The press sent nothing, so the button may be pressed again. */
export function releaseContinue(channelId: string, after: string): void {
  claimed.delete(`${channelId}\n${after}`);
}

export function continueClaimed(channelId: string, after: string): boolean {
  return claimed.has(`${channelId}\n${after}`);
}

/** Thrown for a failed turn whose words must not return to the composer (the button stands instead). */
export class ContinueOfferedError extends Error {}

/** A press that sent nothing: the conversation moved on, or it could not be read. */
export class ContinueNotSentError extends Error {}
