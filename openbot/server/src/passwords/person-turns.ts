/**
 * Which sign-in calls were made in the person's own live chat turn, the only turn in which a password is typed
 * with no card (D481).
 *
 * THE SERVER'S OWN RECORD, AND NOTHING THE SIGN-IN REQUEST SAYS. It is written while the server serves the run:
 * the signer of the person's own live chat request (`createRequestAgents`, then `signing` below) is the only
 * thing that can open a turn, and the calls in it are read from the member's event stream as it passes. The
 * request that asks to be signed in only names its tool call, which is looked up here and used once.
 *
 * A TURN OPENS when a run ends in a message of the person's that opened none before, and that is not from a
 * hand-off, a passed-on answer, the microphone or the first-day greeting the app sends for them. A later run
 * stays in the turn only when it answers a tool call the turn made and has not seen answered, as the app's
 * follow-up runs do. A run resumed after a decision, and any run the server starts by itself (a routine, a
 * trigger, a hand-off, a continuation, a remote session), opens and extends nothing.
 *
 * The messages of a run are the ones the person's browser sent with it: there is no other way their words reach
 * the server. Full access reads the same ones. That browser also holds what a member's run added to the
 * conversation, so a user-role message seen in the events of a run watched here opens no turn. Runs that are not
 * watched (resumed ones, and the server's own) are not read for such messages.
 *
 * In memory, for ten minutes from the message. A restart, or a second server, means the card.
 */
import { type BaseEvent, EventType, type RunAgentInput } from "@ag-ui/client";
import { readFirstDay } from "@openbot/shared/first-day";
import { latestUserMessageIsVoice } from "@openbot/shared/voice-message";
import { isPassedAnswer } from "../approvals/questions";
import { type AuditInitiator, PERSON_INITIATOR } from "../audit";
import type { SignRun } from "../copilot";
import { HANDOFF_MESSAGE_ID_PREFIX } from "../plugins/typed-recipients";

const TURN_MS = 10 * 60 * 1000;
/** Far more than one person types in ten minutes; only bounds the memory. */
const KEPT = 5000;
const MAX_ARGS = 8192;

type Turn = {
  messageId: string;
  at: number;
  /** Calls the turn's runs made that no later run has answered yet. */
  open: Set<string>;
  calls: Map<string, { name: string; args: string }>;
};

export type PersonTurns = ReturnType<typeof createPersonTurns>;

export function createPersonTurns(now: () => number = Date.now) {
  /** By person, member and conversation: only the latest turn of each. */
  const turns = new Map<string, Turn>();
  /** Messages that already opened a turn, so no later run opens one from the same words. */
  const opened = new Set<string>();
  /** User-role messages that came in a member's run events. None of them opens a turn. */
  const said = new Set<string>();
  /** People for whom `said` had no room. Nothing is dropped from it: they get no turn until a restart. */
  const unkept = new Set<string>();

  function note(actorId: string, messageId: string) {
    const id = JSON.stringify([actorId, messageId]);
    if (opened.has(id) || said.has(id)) return;
    if (said.size < KEPT) said.add(id);
    else unkept.add(actorId);
  }

  function noteSaid(actorId: string, event: BaseEvent) {
    const e = event as BaseEvent & {
      messageId?: string;
      role?: string;
      messages?: RunAgentInput["messages"];
      input?: { messages?: RunAgentInput["messages"] };
    };
    if (
      e.type === EventType.TEXT_MESSAGE_START ||
      e.type === EventType.TEXT_MESSAGE_CHUNK
    ) {
      if (e.role === "user" && e.messageId) note(actorId, e.messageId);
      return;
    }
    const carried =
      e.type === EventType.MESSAGES_SNAPSHOT
        ? e.messages
        : e.type === EventType.RUN_STARTED
          ? e.input?.messages
          : undefined;
    for (const message of carried ?? [])
      if (message.role === "user") note(actorId, message.id);
  }

  const prefix = (actorId: string, botId: string) =>
    `${JSON.stringify([actorId, botId]).slice(0, -1)},`;

  function prune() {
    for (const [key, turn] of turns)
      if (now() - turn.at >= TURN_MS) turns.delete(key);
  }

  function open(
    key: string,
    actorId: string,
    latest: RunAgentInput["messages"][number],
    messages: RunAgentInput["messages"],
  ): Turn | undefined {
    turns.delete(key);
    const id = JSON.stringify([actorId, latest.id]);
    if (
      opened.has(id) ||
      said.has(id) ||
      unkept.has(actorId) ||
      latest.id.startsWith(HANDOFF_MESSAGE_ID_PREFIX) ||
      isPassedAnswer(latest.id) ||
      latestUserMessageIsVoice(messages) ||
      (typeof latest.content === "string" &&
        readFirstDay(latest.content) !== null)
    )
      return;
    opened.add(id);
    if (opened.size > KEPT)
      opened.delete(opened.values().next().value as string);
    const turn: Turn = {
      messageId: latest.id,
      at: now(),
      open: new Set(),
      calls: new Map(),
    };
    turns.set(key, turn);
    return turn;
  }

  /** The turn a run of the person's own live request opens or stays in, if any. */
  function turnOf(
    actorId: string,
    botId: string,
    input: RunAgentInput,
  ): Turn | undefined {
    prune();
    const key = JSON.stringify([actorId, botId, input.threadId]);
    const messages = input.messages;
    const at = messages.findLastIndex((message) => message.role === "user");
    const latest = messages[at];
    if (!latest) {
      turns.delete(key);
      return;
    }
    const last = messages.findLast(
      (message) => message.role !== "system" && message.role !== "developer",
    );
    let turn: Turn | undefined;
    if (last === latest) turn = open(key, actorId, latest, messages);
    else {
      const current = turns.get(key);
      if (current?.messageId !== latest.id) return;
      const answered = messages
        .slice(at + 1)
        .flatMap((message) =>
          message.role === "tool" && current.open.has(message.toolCallId)
            ? [message.toolCallId]
            : [],
        );
      if (answered.length === 0) return;
      for (const id of answered) current.open.delete(id);
      turn = current;
    }
    return turn;
  }

  /** What a turn keeps of its run's events: the calls, and which are unanswered. */
  function recording(found: Turn) {
    let chunked: string | undefined;
    const called = (id: string, name: string) => {
      found.calls.set(id, { name, args: "" });
      found.open.add(id);
    };
    const argued = (id: string, delta: string) => {
      const call = found.calls.get(id);
      if (call && call.args.length + delta.length <= MAX_ARGS)
        call.args += delta;
    };
    return (event: BaseEvent) => {
      const e = event as BaseEvent & {
        toolCallId?: string;
        toolCallName?: string;
        delta?: string;
      };
      if (e.type === EventType.TOOL_CALL_START) {
        if (e.toolCallId && e.toolCallName)
          called(e.toolCallId, e.toolCallName);
      } else if (e.type === EventType.TOOL_CALL_ARGS) {
        if (e.toolCallId && e.delta) argued(e.toolCallId, e.delta);
      } else if (e.type === EventType.TOOL_CALL_CHUNK) {
        const id = e.toolCallId ?? chunked;
        if (!id) return;
        chunked = id;
        if (e.toolCallName && !found.calls.has(id)) called(id, e.toolCallName);
        if (e.delta) argued(id, e.delta);
      } else if (e.type === EventType.TOOL_CALL_RESULT) {
        // Answered inside the run, by the server: no follow-up run of the app's answers it.
        if (e.toolCallId) found.open.delete(e.toolCallId);
      }
    };
  }

  /** Called for a run of the person's own live request. Returns what to show each of its events to. */
  function watch(
    actorId: string,
    botId: string,
    input: RunAgentInput,
  ): (event: BaseEvent) => void {
    const turn = turnOf(actorId, botId, input);
    const record = turn && recording(turn);
    return (event) => {
      noteSaid(actorId, event);
      record?.(event);
    };
  }

  return {
    watch,

    /**
     * Whether a live turn of this person with this member made this sign-in call for this site. Once: the
     * call is taken out of the record.
     */
    take(input: {
      actorId: string;
      botId: string;
      toolCallId: string | undefined;
      site: string;
    }): boolean {
      prune();
      if (!input.toolCallId) return false;
      const mine = prefix(input.actorId, input.botId);
      for (const [key, turn] of turns) {
        if (!key.startsWith(mine)) continue;
        const call = turn.calls.get(input.toolCallId);
        if (call?.name !== "computer_request_sign_in") continue;
        try {
          if ((JSON.parse(call.args) as { site?: unknown }).site !== input.site)
            continue;
        } catch {
          continue;
        }
        turn.calls.delete(input.toolCallId);
        return true;
      }
      return false;
    },

    /**
     * The same signer, which also records the runs it signs when they are the person's own live chat
     * request: `watched`, which only `createRequestAgents` asks for, and started by the person.
     */
    signing(
      base: (
        actorId: string,
        initiator?: AuditInitiator,
        depth?: number,
        watched?: true,
      ) => SignRun,
    ) {
      return (
        actorId: string,
        initiator: AuditInitiator = PERSON_INITIATOR,
        depth?: number,
        watched?: true,
      ): SignRun => {
        const sign = base(actorId, initiator, depth, watched);
        if (!watched || initiator.kind !== "person" || depth) return sign;
        return Object.assign((...args: Parameters<SignRun>) => sign(...args), {
          watchPersonTurn: (botId: string, input: RunAgentInput) =>
            watch(actorId, botId, input),
        });
      };
    },
  };
}
