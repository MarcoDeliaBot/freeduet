import {
  type ApprovalInboxData,
  type ApprovalRequest,
  type PersonQuestion,
  waitingOnYou,
} from "@/lib/approvals";
import type { OpeningAnswer } from "./choice";

/** One thing that waits for the person on Chat's first screen (D506), from the one inbox Tasks reads. */
export type OpeningDecision =
  | { kind: "request"; id: string; at: string; request: ApprovalRequest }
  | { kind: "question"; id: string; at: string; question: PersonQuestion };

/** Everything that waits, the one that has waited longest first. */
export function openingDecisions(
  inbox: ApprovalInboxData | undefined,
): OpeningDecision[] {
  const { requests, questions } = waitingOnYou(inbox);
  return [
    ...requests.map((request) => ({
      kind: "request" as const,
      id: request.id,
      at: request.createdAt,
      request,
    })),
    ...questions.map((question) => ({
      kind: "question" as const,
      id: question.id,
      at: question.createdAt,
      question,
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));
}

/**
 * The actions light enough to allow without opening them: tidying the person's own mailbox in ways the
 * person can undo there. A LIST OF WHAT IS LIGHT, never of what is heavy: a payment can be a click on a
 * page, so anything not named here (an email, a payment, a page, a command, a file, a tool nobody has
 * thought of) is read first.
 */
const LIGHT =
  /^(?:google-imap|google-workspace)\/(?:gmail_create_label|gmail_label_messages|gmail_archive_messages|gmail_mark_messages|gmail_restore_messages)$/;

/**
 * Whether the first screen offers Allow once for this request, beside Review. What the person has to do
 * themselves (`hand_off`: a credential, a security setting, most payments) and what the server says must
 * be asked every time are opened first, whatever the choice: their card has other buttons, or a reason to
 * read.
 */
export function canAllowFromOpening(
  request: ApprovalRequest,
  answer: OpeningAnswer,
): boolean {
  const policy = request.action.policy;
  if (policy?.behaviour === "hand_off" || policy?.behaviour === "deny")
    return false;
  if (policy?.source === "always_ask" || policy?.source === "safety")
    return false;
  return answer === "direct" || LIGHT.test(request.action.toolRef);
}

const SEEN_KEY = "freeduet.opening.seen";

/** The decisions the person already closed this screen on, in this tab: closed is not asked again. */
export function seenDecisions(): Set<string> {
  try {
    const value: unknown = JSON.parse(
      window.sessionStorage.getItem(SEEN_KEY) ?? "[]",
    );
    return new Set(
      Array.isArray(value)
        ? value.filter((id): id is string => typeof id === "string")
        : [],
    );
  } catch {
    return new Set();
  }
}

export function markSeen(ids: readonly string[]): void {
  try {
    window.sessionStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(-200)));
  } catch {
    // Nothing kept: the screen may open again on the next visit to Chat.
  }
}
