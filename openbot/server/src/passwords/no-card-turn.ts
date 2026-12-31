/**
 * Whether a sign-in request was made in the person's own live chat turn, the only turn in which a password is
 * typed with no card (D481).
 *
 * WHO DECIDES. The server's own signed statement of the run (`forwardedProps.openbotRun`): it names this member
 * and this person, is not older than its ten minutes, comes from no hand-off, continuation, routine, trigger or
 * remote session, and carries `watched`, which only the person's own live chat request gets and a resumed run
 * loses (D435). The conversation is the one their browser holds, as for every computer action of the open chat:
 * it must show the unanswered call for this site, and the person's latest message must not be dictated.
 *
 * A turn the server runs by itself never reaches this: only the open chat posts a request with its run, and the
 * headless tool types nothing.
 */
import { latestUserMessageIsVoice } from "@openbot/shared/voice-message";
import { readRunAssertion } from "../agents/callback-token";
import { parseApprovalContinuation } from "../approvals/types";
import { HANDOFF_MESSAGE_ID_PREFIX } from "../plugins/typed-recipients";

export function isPersonsLiveTurn(input: {
  /** What the app sent: the conversation and run of the tool call that asks. Not trusted as it stands. */
  run: unknown;
  botId: string;
  actorId: string;
  site: string;
  toolCallId: string | undefined;
  encryptionKey: string;
}): boolean {
  try {
    const run = parseApprovalContinuation(input.run);
    if (
      run.toolName !== "computer_request_sign_in" ||
      run.toolCallId !== input.toolCallId
    )
      return false;
    const forwarded = run.forwardedProps as { openbotRun?: unknown } | null;
    const signed = readRunAssertion(
      forwarded?.openbotRun,
      input.encryptionKey,
    );
    if (
      !signed?.watched ||
      signed.botId !== input.botId ||
      signed.actorId !== input.actorId ||
      signed.threadId !== run.threadId ||
      signed.handoff ||
      signed.continues ||
      (signed.depth ?? 0) !== 0 ||
      (signed.initiator && signed.initiator.kind !== "person")
    )
      return false;
    const call = run.messages
      .flatMap((message) =>
        message.role === "assistant" ? (message.toolCalls ?? []) : [],
      )
      .find((call) => call.id === run.toolCallId);
    if (
      !call ||
      call.function.name !== run.toolName ||
      (JSON.parse(call.function.arguments) as { site?: unknown }).site !==
        input.site ||
      run.messages.some(
        (message) =>
          message.role === "tool" && message.toolCallId === call.id,
      )
    )
      return false;
    const latest = run.messages.findLast((message) => message.role === "user");
    return (
      !!latest &&
      !latest.id.startsWith(HANDOFF_MESSAGE_ID_PREFIX) &&
      !latestUserMessageIsVoice(run.messages)
    );
  } catch {
    return false;
  }
}
