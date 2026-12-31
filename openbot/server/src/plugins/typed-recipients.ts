import { isVoiceMessageId } from "@openbot/shared/voice-message";
import { isPassedAnswer } from "../approvals/questions";
import type { AuditInitiator } from "../audit";
import { plainAddress } from "./mail-address";

/**
 * Whether the person's own written request already names every recipient of a new email.
 *
 * THE DECISION (docs/M1_PLAN.md, D27). "Write to ana@example.com saying good morning" is the person
 * asking for exactly that email to that address, so a second card asking the same thing is noise. When
 * this says yes, `gmail_send_message` goes out without a card. When it says no, for any reason, the
 * person is asked, so every doubt below resolves to no.
 *
 * It is a pure function of what the SERVER holds, never of what the model says about itself:
 *
 * - THE RUN. Only the person's own live chat turn counts: the run's initiator is absent, which is what
 *   a turn started from the app carries. A turn the server started on the person's behalf (a task, a
 *   message delivered from another channel, a group conversation, the continuation after another
 *   approval) carries an explicit initiator and is refused here, as are routines, check-ins, memory
 *   runs and hand-offs, whose own text is written by a Bot. A hand-off is refused HERE because its run
 *   carries a Bot's envelope and not the person's message; the one hand-off that may pass has its own
 *   rule, {@link recipientsTypedInHandedRequest}, which reads the person's message from where the
 *   server recorded it and not from the hand-off's run.
 * - THE MESSAGE. The person's latest message of that conversation and no other (a window of one): the
 *   one that started this turn. An earlier message cannot be told from a routine's stored prompt or a check-in's text
 *   that now sits in the same history, so none is trusted, and an address typed long ago can never
 *   pre-approve a later send. A hand-off's envelope, a Bot's text, a tool's result and anything read
 *   from mail, calendar or the web are other roles or other ids and are never looked at.
 * - ONLY WHAT WAS TYPED. A message with attachments is a list of parts, not a string, and is refused;
 *   so is a long one, because a pasted mail or document is the commonest way for somebody else's
 *   words to reach a message the person sent, and "write to x@y.com" is short.
 * - NOT WORDS FROM THE MICROPHONE (docs/design/voice.md, D7 and D8). A message whose id carries the
 *   `voice-` mark is refused: dictation sent with one press was never read by the person, and a voice
 *   call's model writes its own request. The app puts the mark on those two and on nothing the person
 *   placed in the box and sent with the Send button (`@openbot/shared/voice-message`). The server
 *   cannot tell the origin of a message by itself, so a message without the mark is only "the app did
 *   not say so", and a client that leaves it off is the person's own browser, which this rule already
 *   trusts for the text. What it does hold is that nothing a Bot or a page writes can set the mark.
 * - THE ADDRESS. Each recipient must be one whole word of that message, equal ignoring case. A
 *   recipient that merely appears inside a longer address, a different domain, an added dot or a
 *   look-alike character is not that word and does not match. Display names are not accepted.
 *
 * What it cannot see, and says so: a message the person sent by tapping a suggestion a Bot wrote is
 * still the person's message in the history, and a pasted address is still in their message. The
 * person's own words are the approval, and the card still shows everything for any other case.
 */

/** A longer message is a paste, not a request, and approves nothing. */
export const MAX_REQUEST_CHARS = 600;
/** The id the deployment gives the envelope of a hand-off, which a Bot wrote (agents/handoff-delivery.ts). */
export const HANDOFF_MESSAGE_ID_PREFIX = "handoff-";
/** The most recipients one email may have; the adapters hold the same number. */
const MAX_RECIPIENTS = 5;

export type ConversationMessage = {
  id?: string | undefined;
  role?: string | undefined;
  content?: unknown;
};

export type TypedRequestInput = {
  /** The recipients exactly as the call carries them. */
  to: unknown;
  /** The messages of the run the call is made in, as the approval context holds them. */
  messages: readonly ConversationMessage[] | undefined;
  /**
   * The initiator of the RUN, from its approval context. Absent for the person's own live chat turn;
   * anything else is a turn the server started, or a Bot's.
   */
  runInitiator: AuditInitiator | undefined;
  /** The initiator the call itself carries: absent or the person's, never a routine's or a hand-off's. */
  callInitiator: AuditInitiator | undefined;
};

/** Separators between the words of a message; an address is one word. */
const WORD_BREAK = /[\s<>()[\]{},;:"'‘’“”«»]+/;

/** The plain addresses a message holds, each as a whole word, lower case. */
export function addressesTypedIn(text: string): Set<string> {
  const found = new Set<string>();
  for (const word of text.split(WORD_BREAK)) {
    const address = plainAddress(word.replace(/^[.!?]+|[.!?]+$/g, ""));
    if (address !== null) found.add(address);
  }
  return found;
}

/**
 * The person's latest message of the conversation when it is their own typed words, or null: the one
 * that started this turn, a plain string, not a hand-off's envelope, not from the microphone and
 * short enough not to be a paste. The single reading of "what the person typed" that D27 and the
 * mailbox changes (docs/design/mail-organise.md) share.
 */
export function latestTypedText(
  all: readonly ConversationMessage[] | undefined,
): string | null {
  const messages = all ?? [];
  let latest: ConversationMessage | undefined;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === "user") {
      latest = messages[index];
      break;
    }
  }
  if (!latest || typeof latest.content !== "string") return null;
  if (latest.id?.startsWith(HANDOFF_MESSAGE_ID_PREFIX)) return null;
  // D458: it quotes a colleague's question, so an address in it was not typed by the person.
  if (isPassedAnswer(latest.id)) return null;
  // Words that came from the microphone are not written words (D7, D8): the same card a hop gets.
  if (isVoiceMessageId(latest.id)) return null;
  if (latest.content.length > MAX_REQUEST_CHARS) return null;
  return latest.content;
}

/**
 * What the person typed, for a change to their mailbox, or null when none can be traced: the same
 * run and message conditions as {@link recipientsTypedByPerson}, without the recipients.
 */
export function typedRequestByPerson(input: {
  messages: readonly ConversationMessage[] | undefined;
  runInitiator: AuditInitiator | undefined;
  callInitiator: AuditInitiator | undefined;
}): string | null {
  if (input.runInitiator !== undefined) return null;
  if (
    input.callInitiator !== undefined &&
    input.callInitiator.kind !== "person"
  )
    return null;
  return latestTypedText(input.messages);
}

/** The hand-off case of {@link typedRequestByPerson}: the one hop from the person's own live turn. */
export function typedRequestInHandedRequest(input: {
  request: ConversationMessage | null;
  runInitiator: AuditInitiator | undefined;
  callInitiator: AuditInitiator | undefined;
}): string | null {
  const run = input.runInitiator;
  if (run?.kind !== "handoff" || run.origin?.kind !== "person") return null;
  const call = input.callInitiator;
  if (
    call !== undefined &&
    !(
      call.kind === "handoff" &&
      call.id === run.id &&
      call.origin?.kind === "person"
    )
  )
    return null;
  if (input.request === null) return null;
  return latestTypedText([input.request]);
}

export function recipientsTypedByPerson(input: TypedRequestInput): boolean {
  // The run: the person's own live chat turn, and a call that is not a routine's or a Bot's.
  if (input.runInitiator !== undefined) return false;
  if (
    input.callInitiator !== undefined &&
    input.callInitiator.kind !== "person"
  )
    return false;

  const recipients = Array.isArray(input.to) ? input.to : [];
  if (recipients.length === 0 || recipients.length > MAX_RECIPIENTS)
    return false;
  const wanted: string[] = [];
  for (const recipient of recipients) {
    const address = plainAddress(recipient);
    if (address === null) return false;
    wanted.push(address);
  }

  // The message: the person's latest, whole and typed.
  const text = latestTypedText(input.messages);
  if (text === null) return false;
  const typed = addressesTypedIn(text);
  return wanted.every((address) => typed.has(address));
}

/**
 * The hand-off case of the same decision (docs/M1_PLAN.md, D27 amendment): the person asked Iris, and
 * Iris handed the email to Otto, who calls the tool.
 *
 * THE RECEIVER'S OWN RUN IS NEVER READ. Its history holds a Bot's envelope, the brief Iris wrote, and
 * the person's earlier words copied across, and none of that is the person's request. What this rule
 * reads is `request`: the person's message that started the asking turn, which the SERVER recorded
 * on the hop when it was made (`agents/handoff-request.ts`) and loaded again from the origin
 * conversation at the gate, only while it is still that conversation's latest message from the person.
 * Whether the hop carries such a record at all is decided where it is made, and only the person's own
 * live chat turn, one hop deep, is given one; a routine's, a check-in's, a task's, a group
 * conversation's, a server-run turn's and a hand-off's own hops are not.
 *
 * The same rule then applies to THAT message and no other: {@link recipientsTypedByPerson} with the
 * person's own live turn as its run. One message, a plain string of at most {@link MAX_REQUEST_CHARS},
 * every recipient one whole word of it, equal ignoring case. The brief's text, the receiver's history
 * and what the member says about itself are not consulted, so a brief that names an address the
 * person never typed, a corrected address and an extra recipient all fall out as no.
 *
 * The run must be a hop from a person's request and the call must carry nothing but that hop's own
 * initiator: a call claiming to be the person's own is not what a hop's call looks like, so it is no.
 */
export type HandedRequestInput = {
  /** The recipients exactly as the call carries them. */
  to: unknown;
  /**
   * The person's message as the deployment loaded it from the origin conversation, or null when it
   * could not: no record, a record that does not match, a newer message, an unreadable conversation.
   */
  request: ConversationMessage | null;
  /** The initiator of the RUN, from its approval context: what `agentFor` gave the addressed Bot. */
  runInitiator: AuditInitiator | undefined;
  /** The initiator the call itself carries. */
  callInitiator: AuditInitiator | undefined;
};

export function recipientsTypedInHandedRequest(
  input: HandedRequestInput,
): boolean {
  const run = input.runInitiator;
  // A hop that started from a person's request, and nothing else: its origin is what the server
  // recorded, never taken from text.
  if (run?.kind !== "handoff" || run.origin?.kind !== "person") return false;
  const call = input.callInitiator;
  if (
    call !== undefined &&
    !(
      call.kind === "handoff" &&
      call.id === run.id &&
      call.origin?.kind === "person"
    )
  )
    return false;
  if (input.request === null) return false;
  return recipientsTypedByPerson({
    to: input.to,
    messages: [input.request],
    runInitiator: undefined,
    callInitiator: undefined,
  });
}
