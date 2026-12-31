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
 * follow-up runs do. A run resumed after a decision, one that carries a signed run, and any run the server
 * starts by itself (a routine, a trigger, a hand-off, a continuation, a remote session), opens and extends
 * nothing.
 *
 * The messages of a run are the ones the person's browser sent with it: there is no other way their words reach
 * the server. Full access reads the same ones. That browser also holds what a member added to the conversation
 * and what the server wrote there, so two kinds of user-role message open no turn (D486): one seen in the events
 * of a run of the person's own request, resumed ones included (`watch`), and one that the runner of the server's
 * own turns was given to keep (`noting`). The events of the server's own runs and of a remote session's are not
 * read.
 *
 * In memory, for ten minutes from the message. A restart, or a second server, means the card.
 */
import { type BaseEvent, EventType, type RunAgentInput } from "@ag-ui/client";
import { readFirstDay } from "@openbot/shared/first-day";
import { latestUserMessageIsVoice } from "@openbot/shared/voice-message";
import type { RunnerLike } from "@openbot/toolkit/run-turn";
import { isPassedAnswer } from "../approvals/questions";
import { type AuditInitiator, PERSON_INITIATOR } from "../audit";
import type { SignRun } from "../copilot";
import { HANDOFF_MESSAGE_ID_PREFIX } from "../plugins/typed-recipients";

const TURN_MS = 10 * 60 * 1000;
/** Far more than one person types in ten minutes; only bounds the memory. */
const KEPT = 5000;
/** The same bound for the server's own messages, which routines add to all day. */
const WRITTEN = 50_000;
const MAX_ARGS = 8192;

type Turn = {
  messageId: string;
  at: number;
  /** Calls the turn's runs made that no later run has answered yet. */
  open: Set<string>;
  calls: Map<string, { name: string; args: string }>;
};

export type PersonTurns = ReturnType<typeof createPersonTurns>;

export function createPersonTurns(
  now: () => number = Date.now,
  /** Told once for each person who gets no turn from now on, because a set below is full. */
  onUnkept?: (actorId: string) => void,
) {
  /** By person, member and conversation: only the latest turn of each. */
  const turns = new Map<string, Turn>();
  /** Messages that already opened a turn, so no later run opens one from the same words. */
  const opened = new Set<string>();
  /** Ids of user-role messages that came in a member's run events. None of them opens a turn, for anyone. */
  const said = new Set<string>();
  /** Ids of user-role messages that a turn of the server's own wrote. None of them opens a turn either. */
  const written = new Set<string>();
  /** Set when `written` had no room for one. Whose it was is not known there, so it counts for everyone. */
  let overflowed = false;
  /** People who get no turn until a restart: nothing is dropped from `said` or `written` to make room. */
  const unkept = new Set<string>();

  function unkeep(actorId: string) {
    if (unkept.has(actorId)) return;
    unkept.add(actorId);
    onUnkept?.(actorId);
  }

  function note(actorId: string, messageId: string) {
    if (opened.has(JSON.stringify([actorId, messageId]))) return;
    if (said.has(messageId)) return;
    if (said.size < KEPT) said.add(messageId);
    else unkeep(actorId);
  }

  function wrote(messageId: string) {
    if (written.has(messageId)) return;
    if (written.size < WRITTEN) written.add(messageId);
    else overflowed = true;
  }

  function noteSaid(actorId: string, event: BaseEvent) {
    const e = event as BaseEvent & {
      messageId?: string;
      role?: string;
      messages?: RunAgentInput["messages"];
      input?: { messages?: RunAgentInput["messages"] };
    };
    // A tool result makes a message too, with the role it names. The client refuses "user" there today.
    if (
      e.type === EventType.TEXT_MESSAGE_START ||
      e.type === EventType.TEXT_MESSAGE_CHUNK ||
      e.type === EventType.TOOL_CALL_RESULT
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
    if (overflowed) unkeep(actorId);
    if (
      opened.has(id) ||
      said.has(latest.id) ||
      written.has(latest.id) ||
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

  /**
   * Called for a run of the person's own live request. Returns what to show each of its events to. A resumed
   * run, or one that carries a signed run, is read for its user-role messages only: it opens no turn, stays in
   * none, and no call of it is kept.
   */
  function watch(
    actorId: string,
    botId: string,
    input: RunAgentInput,
  ): (event: BaseEvent) => void {
    const turn =
      input.resume?.length || input.forwardedProps?.openbotRun !== undefined
        ? undefined
        : turnOf(actorId, botId, input);
    const record = turn && recording(turn);
    return (event) => {
      noteSaid(actorId, event);
      record?.(event);
    };
  }

  /**
   * The runner of the server's own turns, which first notes each user-role message it is given to keep: the
   * server wrote it, or a turn carries it, and nobody sent it from their browser just now.
   */
  function noting(runner: RunnerLike): RunnerLike {
    return {
      run(request) {
        for (const message of request.persistedInputMessages ??
          request.input.messages)
          if (message.role === "user") wrote(message.id);
        return runner.run(request);
      },
      stop: (request) => runner.stop(request),
    };
  }

  return {
    watch,
    noting,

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
