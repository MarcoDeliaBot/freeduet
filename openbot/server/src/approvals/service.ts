import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { isBotPaused } from "../agents/lifecycle";
import { PERSON_INITIATOR } from "../audit";
import {
  alwaysAskReason,
  liftableUnattended,
  startedByPerson,
  startedRemote,
  startedUnattended,
} from "../freeduet/always-ask";
import type { FullAccess } from "../freeduet/full-access";
import type { PersonLanguage } from "../freeduet/person-language";
import type { RoutineAutonomy } from "../freeduet/routine-autonomy";
import {
  type ConversationMessage,
  typedRequestInHandedRequest,
} from "../plugins/typed-recipients";
import {
  decideAction,
  effectiveHostCommandPolicy,
  HANDED_REVIEW_TOOLS,
  type ReviewModel,
  ruleMatches,
} from "./policy";
import type { ApprovalQuestions } from "./questions";
import {
  type ApprovalAction,
  ApprovalAlreadyAnsweredError,
  type ApprovalCandidate,
  type ApprovalContinuation,
  type ApprovalDecision,
  type ApprovalDetails,
  type ApprovalInternal,
  type ApprovalPermit,
  type ApprovalPolicyOutcome,
  type ApprovalPreferences,
  type ApprovalRecord,
  ApprovalRefusedError,
  type ApprovalRule,
  type ApprovalRuleInput,
  type ApprovalStore,
  type ApprovalTeamSettings,
  actionDigestOf,
  approvalAction,
  approvalPreview,
  currentApprovalContext,
  type HostCommandPolicy,
  parseApprovalContinuation,
  shownArgs,
  withApprovalContext,
} from "./types";

/**
 * What the Bot is told when the person says no. Plain, and distinct from a policy or boundary
 * refusal, so the model reports it truthfully and does not go looking for another way round it.
 */
export const DECLINED_BY_PERSON =
  "The person declined this action when you asked for their approval, so it was not done. This was their decision, not a policy or a boundary. Do not try this action, or anything equivalent, again in this conversation unless the person asks you to in words; tell them you did not do it because they declined.";
/**
 * What the Bot is told when the person closes a card that was HANDED to them (behaviour `hand_off`),
 * where nobody asked for approval: a credential, a security setting, a payment. It must not say
 * "approval", or the Bot offers "approve it next time" for a password (D368, D76).
 */
export const HANDOFF_DECLINED_BY_PERSON =
  "The person declined this action, which was handed to them to do themselves, so it was not done. They chose not to do it. A password, a sign-in code or another credential is typed only by the person, in the secure sign-in form, and no one else can do it for them. Do not try this action, or anything equivalent, again in this conversation unless the person asks you to in words; tell them you did not do it because they chose not to.";
/** The sentence for a refused request: the hand-off one when the request was handed off. */
export function declinedSentence(request: {
  policy?: { behaviour?: string };
}): string {
  return request.policy?.behaviour === "hand_off"
    ? HANDOFF_DECLINED_BY_PERSON
    : DECLINED_BY_PERSON;
}
/** True for either sentence the Bot is told when the person says no. */
export function isPersonDecline(text: unknown): boolean {
  return text === DECLINED_BY_PERSON || text === HANDOFF_DECLINED_BY_PERSON;
}
/** What a Bot retrying an action that is still waiting is told, instead of opening a second request. */
export const ALREADY_WAITING =
  "An identical request is already waiting for the person's decision on the Bot's page in OpenBot, so this was not done and no second request was made. Do not repeat it; wait for their answer.";
export const WITHDRAWN_APPROVALS_OFF =
  "Not done: this request was withdrawn because the person switched off asking before changes. Try the action again if it is still needed.";
export const WITHDRAWN_RULE_ALLOWS =
  "Not done: this request was withdrawn because a rule the person saved now allows it without asking. Try the action again if it is still needed.";

/** Snapshot ids and element refs change on every page read; the action they point at does not. */
const VOLATILE = new Set(["snapshotId", "ref", "toolCallId", "signal"]);
function stable(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value))
    return value.map((entry) => stable(entry, depth + 1));
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !VOLATILE.has(key))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, entry]) => [key, stable(entry, depth + 1)]),
  );
}
export function equivalenceOf(candidate: ApprovalCandidate): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        candidate.actorId,
        candidate.botId,
        candidate.toolRef,
        candidate.effect,
        candidate.scope,
        // Both: a connector, host or hand-off target names the tool, not the call, so the target
        // alone made every later call to that tool "the same" as one the person declined.
        stable(candidate.target),
        stable(candidate.args),
      ]),
    )
    .digest("hex");
}
const userTurnsOf = (continuation: ApprovalContinuation | undefined) =>
  (continuation?.messages ?? []).filter((message) => message.role === "user")
    .length;

/** What a hand-off answers the Bot with once the person has done it themselves. */
export const HANDLED_BY_PERSON =
  "The person did this themselves. Do not repeat it; continue from what they have done.";

const executionAuthority = new AsyncLocalStorage<{
  approvalId: string;
  digest: string;
  owner: string;
  /** D437: {@link ApprovalCandidate.shareAnswered}, as stored when the card was opened. */
  shareAnswered?: string;
}>();
const validationProbe = new AsyncLocalStorage<{ action?: ApprovalAction }>();
/**
 * Whether this call is an approved action's re-check, which only asks the gate what it would decide.
 * Anything with a side effect of its own (spending a one-time consent) must wait for the real run.
 */
export const isApprovalRecheck = () => validationProbe.getStore() !== undefined;
/**
 * D437: whether the private-share question `share` needs no asking now, for a caller that asks it before
 * the gate: the call is being carried out as allowed, and that very question (reader and text) was
 * answered before its card was opened. Unlike {@link carryingOutApproved}, an execution needs the record
 * stored on the card: who reads a hand-off is not part of the action's digest.
 */
export function shareAnsweredBeforeCard(
  call: Parameters<typeof actionDigestOf>[0],
  share: string,
): boolean {
  // The re-check sends nothing: it stops at the gate.
  if (validationProbe.getStore() !== undefined) return true;
  return (
    carryingOutApproved(call) &&
    executionAuthority.getStore()?.shareAnswered === share
  );
}
/**
 * D432: whether this call is an action the person already allowed, on its way out: the re-check before
 * it, which stops at the gate and sends nothing, or its execution by `resume`, for exactly the action
 * that was allowed (same person, same digest). A check that runs before the gate, and was passed before
 * the card could be opened, is not asked again then. A call that differs in any part is not this.
 */
export function carryingOutApproved(
  call: Parameters<typeof actionDigestOf>[0],
): boolean {
  if (validationProbe.getStore() !== undefined) return true;
  const authority = executionAuthority.getStore();
  return (
    authority !== undefined &&
    authority.owner === call.actorId &&
    authority.digest === actionDigestOf(call)
  );
}
class ApprovalValidated extends HeadlessToolSuspension {
  constructor() {
    super("The action was checked before execution.", {
      kind: "approval_validation",
    });
  }
}
export type ApprovalResumeDependencies = {
  /**
   * Whether the deployment still lets this Bot run for this person (Use Bots, the model allowlist).
   * Asked before anything else, so a refused action is never carried out, and final: the Bot cannot
   * answer the result either, so the request ends with the refusal saved and no continuation.
   */
  refusal?(action: ApprovalAction): Promise<string | null>;
  /** Resolve the target again and recheck current policy/grants; never trust approval as authority. */
  validate(action: ApprovalAction): Promise<ApprovalAction>;
  execute(action: ApprovalAction): Promise<unknown>;
  /**
   * Whether the approved action is carried out by the continuation rather than here: a private
   * share, which the Bot sends again. Such a request is not consumed here. The send consumes it
   * (`proactive/private-share.ts`), so a continuation that runs twice cannot send it twice.
   */
  carriedOutByContinuation?(action: ApprovalAction): boolean;
  /** Persist this deterministic tool result and resume its canonical conversation. */
  continue(input: {
    approvalId: string;
    messageId: string;
    continuation: ApprovalContinuation;
    result: { content: string; error?: string };
    /**
     * Every decision this continuation answers, this one included: the other calls the same step
     * of the run made and stopped on. A waiting routine or responsibility run is found by any of
     * them.
     */
    answered?: {
      approvalId: string;
      result: { content: string; error?: string };
    }[];
  }): Promise<void>;
};
/** What the runner of a step's last decision does while an earlier one is still being carried out. */
export const STEP_STILL_RUNNING =
  "Another decision in the same step is still being carried out.";
/** An earlier decision in a step that was still being carried out when the step had to go on. */
const OUTCOME_UNKNOWN_IN_STEP =
  "This action's outcome is unknown: it was still being carried out when the conversation went on. It was not repeated. Check whether it happened before asking the person again.";
type Answered = ApprovalRecord & {
  result: { content: string; error?: string };
};
/** The tool calls the step that made this call made, by id. */
function stepCalls(
  snapshot: ApprovalContinuation | undefined,
  toolCallId: string,
): Set<string> {
  const step = snapshot?.messages.find(
    (message) =>
      message.role === "assistant" &&
      message.toolCalls?.some((call) => call.id === toolCallId),
  );
  return new Set(
    step && step.role === "assistant"
      ? (step.toolCalls ?? []).map((call) => call.id)
      : [],
  );
}
/** Decided last, so the one whose work carries the step on. Ties go to the larger id. */
function decidedLast(requests: ApprovalRecord[]): ApprovalRecord | undefined {
  return [...requests].sort(
    (left, right) =>
      (right.decidedAt?.getTime() ?? 0) - (left.decidedAt?.getTime() ?? 0) ||
      right.id.localeCompare(left.id),
  )[0];
}
/**
 * One continuation for a step that stopped on several decisions: the fullest snapshot of the step,
 * with the other decisions' results answered right after it and this one's left for the runner.
 */
function stepContinuation(
  own: ApprovalContinuation,
  others: Answered[],
): ApprovalContinuation {
  let base = own;
  const width = (snapshot: ApprovalContinuation) =>
    stepCalls(snapshot, own.toolCallId).size;
  for (const other of others) {
    const snapshot = other.action.continuation;
    if (snapshot && width(snapshot) > width(base)) base = snapshot;
  }
  const calls = stepCalls(base, own.toolCallId);
  const answered = new Set(
    base.messages.flatMap((message) =>
      message.role === "tool" ? [message.toolCallId] : [],
    ),
  );
  const results: ApprovalContinuation["messages"] = others
    .filter(
      (other) =>
        calls.has(other.action.toolCallId) &&
        !answered.has(other.action.toolCallId),
    )
    .map((other) => ({
      id: `approval:${other.id}`,
      role: "tool" as const,
      toolCallId: other.action.toolCallId,
      content: other.result.content,
      ...(other.result.error ? { error: other.result.error } : {}),
    }));
  return {
    ...base,
    toolCallId: own.toolCallId,
    toolName: own.toolName,
    args: own.args,
    ...(own.initiator ? { initiator: own.initiator } : {}),
    messages: [...base.messages, ...results],
  };
}
export type ApprovalService = ReturnType<typeof createApprovalService>;

export function createApprovalService(
  store: ApprovalStore,
  questions?: ApprovalQuestions,
  frontend?: (
    ownerUserId: string,
    botId: string,
    snapshot: ApprovalContinuation,
  ) => Promise<unknown>,
  options: {
    /** The deployment's configured model, for auto-review and pre-approval checks. */
    review?: ReviewModel;
    /** FreeDuet: members the person switched to Full access (docs/FULL_ACCESS.md). Absent, none is. */
    fullAccess?: FullAccess;
    /** FreeDuet, D408: the routines and triggers the person let write without asking (freeduet/routine-autonomy.ts). */
    routineAutonomy?: RoutineAutonomy;
    /**
     * D50: the language this person reads (their own choice, else the deployment's), or null for
     * English. Asked once when a card is opened, so the reviewer writes its reason in it, and by the
     * route the app reads it from. A failure is no language.
     */
    personLanguage?: (ownerUserId: string) => Promise<PersonLanguage | null>;
    /**
     * D317: the person's own message a hop was made from, loaded from the conversation it was made in
     * (`agents/handoff-request.ts`, the loader D27 uses). Used for one thing only: the request the
     * reviewer reads for a write or a command on the member's own computer inside such a hop. Absent,
     * or answering null, a hop's request is empty, as it was.
     */
    handedRequest?: (input: {
      assertion: unknown;
      botId: string;
      actorId: string;
    }) => Promise<{ threadId: string; message: ConversationMessage } | null>;
  } = {},
) {
  const languageOf = async (
    ownerUserId: string,
  ): Promise<PersonLanguage | null> =>
    options.personLanguage
      ? await options.personLanguage(ownerUserId).catch(() => null)
      : null;
  /**
   * A personal "allow" rule closes the requests it now covers that were only waiting on the person's
   * default or their own rules. Safety hand-offs, team rules and auto-review stops are left alone.
   */
  async function withdrawAllowed(ownerUserId: string, rule: ApprovalRule) {
    if (rule.behaviour !== "allow" || !store.policy) return;
    await store.policy.withdrawPending(
      ownerUserId,
      WITHDRAWN_RULE_ALLOWS,
      (action) =>
        (!action.policy ||
          action.policy.source === "default" ||
          action.policy.source === "personal_rule") &&
        ruleMatches(rule, action),
    );
  }
  /** The other approvals the same step of the same run stopped on: calls the model made together. */
  async function decidedTogether(
    ownerUserId: string,
    request: ApprovalRecord,
  ): Promise<ApprovalRecord[]> {
    const { runId, toolCallId } = request.action;
    const inRun = store.forRun
      ? await store.forRun(ownerUserId, runId)
      : (await store.list(ownerUserId)).filter(
          (other) => other.action.runId === runId,
        );
    const mine = stepCalls(request.action.continuation, toolCallId);
    return inRun.filter(
      (other) =>
        other.id !== request.id &&
        (mine.has(other.action.toolCallId) ||
          stepCalls(other.action.continuation, other.action.toolCallId).has(
            toolCallId,
          )),
    );
  }
  /**
   * Carry the run on after this decision, once per step. A step that made two calls the person had
   * to decide on waits for both: each decision is carried out on its own, and the last one decided
   * runs one continuation that answers them all. Before, each ran its own continuation from its own
   * snapshot, so the first was left with a call nobody had answered, made it again, and stopped on
   * a new question every time it was retried.
   *
   * `final` is the last try: an earlier decision still being carried out is answered as unknown
   * rather than waited for.
   */
  async function carryOn(
    ownerUserId: string,
    request: Answered,
    dependencies: Pick<ApprovalResumeDependencies, "continue">,
    final: boolean,
  ): Promise<void> {
    const continuation = request.action.continuation;
    const together = await decidedTogether(ownerUserId, request);
    if (together.some((other) => other.status === "pending")) return;
    if (decidedLast([request, ...together])?.id !== request.id) return;
    const others: Answered[] = [];
    for (const other of together) {
      if (other.result) {
        others.push({ ...other, result: other.result });
        continue;
      }
      if (!final) throw new Error(STEP_STILL_RUNNING);
      const unknown = {
        content: OUTCOME_UNKNOWN_IN_STEP,
        error: OUTCOME_UNKNOWN_IN_STEP,
      };
      await store.saveResult(ownerUserId, other.id, unknown);
      const saved = await store.get(ownerUserId, other.id);
      others.push({ ...saved, result: saved.result ?? unknown });
    }
    if (continuation)
      await dependencies.continue({
        approvalId: request.id,
        messageId: `approval:${request.id}`,
        continuation: stepContinuation(continuation, others),
        result: request.result,
        answered: [request, ...others].map((answered) => ({
          approvalId: answered.id,
          result: answered.result,
        })),
      });
    for (const answered of [request, ...others])
      if (answered.status !== "completed")
        await store.finish(ownerUserId, answered.id);
  }
  /**
   * D317: the person's typed message a hand-off was made from, for the two tools of the member's own
   * computer that write or run (`computer_write_file`, `computer_run_command`), or null. The same trace
   * as D27a (`typedRequestInHandedRequest`): the signed assertion, the hop's queue row and the origin
   * conversation's unchanged latest message, loaded by `options.handedRequest`; written text only, not
   * voice, within the length cap. A load that fails, any other tool and any other run are null.
   */
  async function tracedHandedRequest(
    candidate: ApprovalCandidate,
    continuation: ApprovalContinuation | undefined,
  ): Promise<string | null> {
    if (!options.handedRequest || !continuation) return null;
    if (
      candidate.effect !== "write" ||
      !HANDED_REVIEW_TOOLS.test(candidate.toolRef)
    )
      return null;
    const run = continuation.initiator;
    if (run?.kind !== "handoff" || run.origin?.kind !== "person") return null;
    const forwarded = continuation.forwardedProps as
      | { openbotRun?: unknown }
      | null
      | undefined;
    const loaded = await options
      .handedRequest({
        assertion: forwarded?.openbotRun,
        botId: candidate.botId,
        actorId: candidate.actorId,
      })
      .catch(() => null);
    if (!loaded) return null;
    return typedRequestInHandedRequest({
      request: loaded.message,
      runInitiator: run,
      callInitiator: candidate.initiator,
    });
  }
  /**
   * D408: what the audit line of a write let through without a card keeps of its arguments: the
   * target's ids (top-level keys named `id`, `...Id`, `..._id` or `...Ids`, `..._ids`, scalars only,
   * at most 5, each cut to 64 characters) and the length of the whole. Never the other values, so a
   * mail or record body does not enter the retained audit trail, and no hash of them either: the
   * arguments can hold a password or a key, and a fast hash of one is a guessable record of it.
   */
  const TARGET_ID_KEY = /^(id|ids|.+_id|.+_ids|.+Id|.+Ids)$/;
  function argumentsFingerprint(args: unknown): {
    targetIds: Record<string, string>;
    argumentsLength: number;
  } {
    let length = 0;
    try {
      length = (JSON.stringify(args) ?? "").length;
    } catch {
      length = 0;
    }
    const targetIds: Record<string, string> = {};
    if (args && typeof args === "object" && !Array.isArray(args)) {
      for (const [key, value] of Object.entries(args)) {
        if (Object.keys(targetIds).length >= 5) break;
        if (!TARGET_ID_KEY.test(key)) continue;
        const values = Array.isArray(value) ? value.slice(0, 5) : [value];
        const scalars = values.filter(
          (item) => typeof item === "string" || typeof item === "number",
        );
        if (scalars.length === 0) continue;
        targetIds[key] = scalars.map(String).join(",").slice(0, 64);
      }
    }
    return { targetIds, argumentsLength: length };
  }
  /** Safety, rules, auto-review and the person's default, settled once per action and audited. */
  async function evaluate(
    candidate: ApprovalCandidate,
    internal?: ApprovalInternal,
  ): Promise<ApprovalPolicyOutcome | undefined> {
    const policy = store.policy;
    if (!policy) return undefined;
    const [preferences, team, teamRules, personal] = await Promise.all([
      policy.preferences(candidate.actorId),
      policy.teamSettings(),
      policy.teamRules(),
      store.rules(candidate.actorId),
    ]);
    const continuation = candidate.continuation ?? currentApprovalContext();
    // FreeDuet, D35 (freeduet/always-ask.ts): a write by a routine's or a trigger's run, and any write
    // that sets one up, changes it or removes it, is held to a card whatever else the person switched
    // on. Decided here, from what the server holds, so no door has to remember to ask.
    const alwaysAskFacts = {
      effect: candidate.effect,
      toolRef: candidate.toolRef,
      runInitiator: continuation?.initiator,
      callInitiator: candidate.initiator,
      configuresAutomation: candidate.configuresAutomation === true,
      changesSetting: candidate.changesSetting === true,
      answeredByCard: candidate.answeredByCard === true,
    };
    const alwaysAsk = alwaysAskReason(alwaysAskFacts);
    // FreeDuet, D408 (freeduet/routine-autonomy.ts): the person may let ONE routine or trigger write with no
    // card for the tools they picked. Asked only when the one reason to ask is D35 case 1 and the run is the
    // routine's own (never a hop, never a remote session), from the signed run's facts. A place in the
    // run's limit is reserved here and given back below when the gate does not use it.
    const lifted = alwaysAsk ? liftableUnattended(alwaysAskFacts) : undefined;
    const routineAutonomy =
      lifted && options.routineAutonomy && continuation?.runId
        ? await options.routineAutonomy
            .grant({
              actorId: candidate.actorId,
              kind: lifted.kind,
              id: lifted.id,
              toolRef: candidate.toolRef,
              runId: continuation.runId,
            })
            .catch(() => undefined)
        : undefined;
    // FreeDuet: Full access, for an action and a turn it applies to, and in which of its two
    // settings (docs/FULL_ACCESS.md). Undefined is the switch off, and so is any action D35 holds.
    const fullAccess =
      candidate.effect !== "read" && !alwaysAsk
        ? await options.fullAccess?.effective({
            actorId: candidate.actorId,
            botId: candidate.botId,
            continuation,
          })
        : undefined;
    // A call made with no approval context (the callback door) names its run's initiator itself.
    const initiator = continuation?.initiator ?? candidate.initiator;
    const language =
      candidate.effect === "read" ? null : await languageOf(candidate.actorId);
    // D243: a read-only command is let through by the list only while the work is not paused (D227).
    // `isBotPaused` fails closed once the server has wired it, so a read that fails is "paused".
    const botPaused =
      candidate.toolRef === "computer_run_command"
        ? await isBotPaused(candidate.actorId, candidate.botId)
        : false;
    // D317: in a hop traced to the person's own typed message, the reviewer reads that message for a
    // write or a command on the member's own computer. Every doubt is no text, which is today's card.
    const handedRequest = await tracedHandedRequest(candidate, continuation);
    const outcome = await decideAction({
      candidate,
      fullAccess,
      ...(handedRequest !== null ? { handedRequest } : {}),
      ...(botPaused ? { botPaused } : {}),
      ...(language ? { language } : {}),
      ...(alwaysAsk ? { alwaysAsk } : {}),
      ...(routineAutonomy && lifted && continuation
        ? {
            routineAutonomy: {
              kind: lifted.kind,
              id: lifted.id,
              runId: continuation.runId,
              limit: routineAutonomy.limit,
              used: routineAutonomy.used,
              ...argumentsFingerprint(candidate.args),
            },
          }
        : {}),
      // mail-organise: a change to a mailbox is judged against the person's typed words only.
      ...(candidate.organisesMailbox
        ? { mailboxChange: candidate.organisesMailbox }
        : {}),
      messages: continuation?.messages,
      team: teamRules,
      personal,
      customRulesEnabled: team.customRulesEnabled,
      autoReview: preferences.autoReview || team.enforceAutoReview,
      askBeforeChanges: preferences.enabled,
      ...(options.review ? { model: options.review } : {}),
      // D361: set only from the gate's second argument, which only the gateway's `writeBookkeeping` passes.
      // And only in the person's own turn: a routine, a trigger or a remote session keeps the reviewer's step.
      ...(internal?.bookkeeping === true &&
      startedByPerson(initiator) &&
      !startedUnattended(candidate.initiator) &&
      !startedRemote(candidate.initiator)
        ? { bookkeeping: true }
        : {}),
    });
    if (routineAutonomy && outcome.source !== "routine_autonomy")
      routineAutonomy.release();
    // An unremarkable read is not a verdict anybody asked for; everything else is on the trail.
    if (
      outcome.review ||
      outcome.behaviour !== "allow" ||
      outcome.source !== "default"
    )
      await policy.recordDecision({
        ownerUserId: candidate.actorId,
        botId: candidate.botId,
        toolRef: candidate.toolRef,
        effect: candidate.effect,
        scope: candidate.scope,
        outcome,
        target: candidate.target,
        ...(initiator ? { initiator } : {}),
      });
    return outcome;
  }
  return {
    store,
    /** FreeDuet: the Full access setting, for the routes that let the person change it. */
    fullAccess: options.fullAccess,
    /** FreeDuet, D408: the setting, for the routes that let the person change it. */
    routineAutonomy: options.routineAutonomy,
    async frontendAction(ownerUserId: string, botId: string, input: unknown) {
      if (!frontend)
        throw new ApprovalRefusedError(
          "Computer approvals are unavailable in this deployment.",
        );
      const snapshot = parseApprovalContinuation(input);
      snapshot.initiator = PERSON_INITIATOR;
      if (!snapshot.toolName.startsWith("computer_"))
        throw new ApprovalRefusedError(
          "That tool cannot be called through this computer request.",
        );
      const call = snapshot.messages
        .flatMap((message) =>
          message.role === "assistant" ? (message.toolCalls ?? []) : [],
        )
        .find((call) => call.id === snapshot.toolCallId);
      if (
        !call ||
        call.function.name !== snapshot.toolName ||
        !isDeepStrictEqual(
          JSON.parse(call.function.arguments),
          snapshot.args,
        ) ||
        snapshot.messages.some(
          (message) =>
            message.role === "tool" && message.toolCallId === call.id,
        )
      )
        throw new ApprovalRefusedError(
          "The action does not match an unanswered tool call in this conversation.",
        );
      return withApprovalContext(snapshot, () =>
        frontend(ownerUserId, botId, snapshot),
      );
    },
    async validateReentry(
      action: ApprovalAction,
      execute: () => Promise<unknown>,
    ): Promise<ApprovalAction> {
      const continuation = parseApprovalContinuation(action.continuation);
      const probe: { action?: ApprovalAction } = {};
      try {
        await withApprovalContext(continuation, () =>
          validationProbe.run(probe, execute),
        );
      } catch (error) {
        if (!(error instanceof ApprovalValidated)) throw error;
      }
      if (!probe.action)
        throw new ApprovalRefusedError(
          "That action is no longer available for approval.",
        );
      return probe.action;
    },
    async gate(
      candidate: ApprovalCandidate,
      internal?: ApprovalInternal,
    ): Promise<ApprovalPermit | undefined> {
      const probe = validationProbe.getStore();
      if (probe) {
        probe.action = approvalAction(candidate);
        throw new ApprovalValidated();
      }
      // The approved action itself, being executed by `resume`. Decided already; never re-asked.
      const authority = executionAuthority.getStore();
      if (authority) {
        const approved = approvalAction(candidate);
        if (
          authority.owner === approved.actorId &&
          authority.digest === approved.actionDigest
        )
          return;
      }
      /*
       * The person's own earlier answer in this conversation comes first, before any policy that
       * might now allow the action: a declined action and its equivalents are not tried again until
       * the person has spoken since, and an action already waiting is not asked about twice.
       */
      const policy = store.policy;
      const continuation = candidate.continuation ?? currentApprovalContext();
      const equivalence =
        policy && candidate.effect !== "read" && continuation?.threadId
          ? equivalenceOf(candidate)
          : undefined;
      const userTurns = userTurnsOf(continuation);
      if (policy && equivalence && continuation) {
        const prior = await policy.findEquivalent({
          ownerUserId: candidate.actorId,
          threadId: continuation.threadId,
          equivalence,
          excludeToolCallId: continuation.toolCallId,
        });
        if (prior?.status === "pending")
          throw new ApprovalRefusedError(ALREADY_WAITING);
        if (
          prior?.decision === "deny" &&
          (prior.action.userTurns ?? 0) >= userTurns
        ) {
          await policy.recordDecision({
            ownerUserId: candidate.actorId,
            botId: candidate.botId,
            toolRef: candidate.toolRef,
            effect: candidate.effect,
            scope: candidate.scope,
            outcome: {
              behaviour: "deny",
              source: "person_declined",
              reason: declinedSentence(prior.action),
            },
            target: candidate.target,
            ...(continuation.initiator
              ? { initiator: continuation.initiator }
              : {}),
          });
          throw new ApprovalRefusedError(declinedSentence(prior.action));
        }
      }
      const outcome = await evaluate(candidate, internal);
      if (outcome) {
        if (outcome.behaviour === "allow") return;
      } else if (
        candidate.effect === "read" ||
        !(await store.enabled(candidate.actorId))
      )
        return;
      /*
       * What the call touches, read only now that the person is to be asked, and never into the gate's
       * way: a mailbox that cannot be read leaves the card to be drawn from the arguments and to say so.
       */
      let details: ApprovalDetails | undefined;
      try {
        details = await candidate.describe?.();
      } catch {
        details = undefined;
      }
      const action: ApprovalAction = {
        ...approvalAction(candidate),
        ...(details ? { details } : {}),
        ...(outcome ? { policy: outcome } : {}),
        ...(equivalence ? { equivalence, userTurns } : {}),
      };
      // The trail's refusal row, if the person closes a handed-off card, carries the hand-off sentence.
      const declined = action.declined;
      if (
        outcome?.behaviour === "hand_off" &&
        declined?.payload.reason === DECLINED_BY_PERSON
      )
        action.declined = {
          ...declined,
          payload: { ...declined.payload, reason: HANDOFF_DECLINED_BY_PERSON },
        };
      const request = await store.open(action);
      if (request.decision === "handled")
        return { replay: HANDLED_BY_PERSON, complete: async () => undefined };
      if (request.result) {
        if (request.result.error)
          throw new ApprovalAlreadyAnsweredError(request.result.error);
        let replay: unknown;
        try {
          replay = JSON.parse(request.result.content);
        } catch {
          replay = request.result.content;
        }
        return { replay, complete: async () => undefined };
      }
      if (request.status === "denied")
        throw new ApprovalAlreadyAnsweredError(
          declinedSentence(request.action),
        );
      if (
        request.status === "approved" &&
        (await store.consume(action.actorId, request.id, action.actionDigest))
      )
        return {
          complete: async (output) => {
            const content =
              typeof output === "string" ? output : JSON.stringify(output);
            if (content === undefined)
              throw new ApprovalRefusedError(
                "The approved action returned no result.",
              );
            await store.saveResult(action.actorId, request.id, { content });
            await store.finish(action.actorId, request.id);
          },
        };
      if (request.status !== "pending")
        throw new ApprovalAlreadyAnsweredError(
          "This approval has already been used or revoked. The action was not repeated.",
        );
      const handOff = request.action.policy?.behaviour === "hand_off";
      throw new HeadlessToolSuspension(
        handOff
          ? `This needs you: ${request.action.policy?.reason} Do it yourself, then mark it done on the Bot's page in OpenBot.`
          : "This action is waiting for your approval.",
        {
          kind: "approval",
          approvalId: request.id,
          requestId: request.id,
          ...(handOff ? { handoff: true } : {}),
          continuation: action.continuation,
        },
      );
    },
    async decide(ownerUserId: string, id: string, decision: ApprovalDecision) {
      if (!["allow_once", "allow_always", "deny", "handled"].includes(decision))
        throw new ApprovalRefusedError(
          "Choose allow once, allow always, deny, or done.",
        );
      return store.decide(ownerUserId, id, decision);
    },
    /** D50: the language this person's cards are drawn in, or null for English. */
    language: languageOf,
    revoke: (ownerUserId: string, id: string) => store.revoke(ownerUserId, id),
    async answerQuestion(
      ownerUserId: string,
      id: string,
      response: string,
      options: { remote?: boolean } = {},
    ) {
      if (!questions)
        throw new ApprovalRefusedError(
          "Questions are unavailable in this deployment.",
        );
      return questions.respond(ownerUserId, id, response, options);
    },
    async inbox(ownerUserId: string) {
      const requests = await store.list(ownerUserId);
      const lang = await languageOf(ownerUserId);
      const policy = store.policy;
      const [preferences, team, teamRules] = policy
        ? await Promise.all([
            policy.preferences(ownerUserId),
            policy.teamSettings(),
            policy.teamRules(),
          ])
        : [undefined, undefined, []];
      return {
        enabled: await store.enabled(ownerUserId),
        requests: requests.map(publicApproval),
        // D50: the code of the language this person's cards are drawn in; absent for English.
        ...(lang ? { language: lang.code } : {}),
        rules: await store.rules(ownerUserId),
        teamRules,
        ...(preferences && team
          ? {
              preferences,
              team,
              hostCommands: effectiveHostCommandPolicy(
                preferences.hostCommands,
                team.hostCommandsCap,
              ),
            }
          : {}),
        questions: (await questions?.list(ownerUserId)) ?? [],
      };
    },
    /** Commands on this person's own computer, after the team cap: the stricter setting applies. */
    async hostCommandPolicy(ownerUserId: string): Promise<HostCommandPolicy> {
      const policy = store.policy;
      if (!policy) return "ask";
      const [preferences, team] = await Promise.all([
        policy.preferences(ownerUserId),
        policy.teamSettings(),
      ]);
      return effectiveHostCommandPolicy(
        preferences.hostCommands,
        team.hostCommandsCap,
      );
    },
    async setPreferences(
      ownerUserId: string,
      input: Partial<ApprovalPreferences>,
    ) {
      if (!store.policy)
        throw new ApprovalRefusedError("Custom rules are unavailable here.");
      if (input.enabled !== undefined)
        await store.setEnabled(ownerUserId, input.enabled);
      const saved = await store.policy.setPreferences(ownerUserId, input);
      // Requests that were only asked because of this switch would otherwise wait for ever.
      if (input.enabled === false)
        await store.policy.withdrawPending(
          ownerUserId,
          WITHDRAWN_APPROVALS_OFF,
          (action) => !action.policy || action.policy.source === "default",
        );
      return saved;
    },
    async createRule(ownerUserId: string, input: ApprovalRuleInput) {
      const policy = store.policy;
      if (!policy)
        throw new ApprovalRefusedError("Custom rules are unavailable here.");
      if (!(await policy.teamSettings()).customRulesEnabled)
        throw new ApprovalRefusedError(
          "Your workspace has switched custom rules off, so personal rules cannot be edited.",
        );
      const rule = await policy.createRule(ownerUserId, input);
      await withdrawAllowed(ownerUserId, rule);
      return rule;
    },
    async updateRule(
      ownerUserId: string,
      id: string,
      input: Partial<ApprovalRuleInput>,
    ) {
      const policy = store.policy;
      if (!policy)
        throw new ApprovalRefusedError("Custom rules are unavailable here.");
      if (!(await policy.teamSettings()).customRulesEnabled)
        throw new ApprovalRefusedError(
          "Your workspace has switched custom rules off, so personal rules cannot be edited.",
        );
      const rule = await policy.updateRule(ownerUserId, id, input);
      await withdrawAllowed(ownerUserId, rule);
      return rule;
    },
    async updateTeamRule(
      by: string,
      id: string,
      input: Partial<ApprovalRuleInput>,
    ) {
      if (!store.policy)
        throw new ApprovalRefusedError("Team rules are unavailable here.");
      return store.policy.updateTeamRule(by, id, input);
    },
    async setTeamSettings(by: string, input: Partial<ApprovalTeamSettings>) {
      if (!store.policy)
        throw new ApprovalRefusedError("Team rules are unavailable here.");
      return store.policy.setTeamSettings(by, input);
    },
    async createTeamRule(by: string, input: ApprovalRuleInput) {
      if (!store.policy)
        throw new ApprovalRefusedError("Team rules are unavailable here.");
      return store.policy.createTeamRule(by, input);
    },
    async revokeTeamRule(by: string, id: string) {
      if (!store.policy)
        throw new ApprovalRefusedError("Team rules are unavailable here.");
      return store.policy.revokeTeamRule(by, id);
    },
    async resume(
      ownerUserId: string,
      id: string,
      dependencies: ApprovalResumeDependencies,
    ): Promise<void> {
      const request = await store.get(ownerUserId, id);
      if (request.status === "completed") return;
      if (request.status === "pending")
        throw new ApprovalRefusedError(
          "This action is still waiting for your decision.",
        );
      const continuation = request.action.continuation;
      if (!continuation)
        throw new ApprovalRefusedError(
          "The interrupted conversation is unavailable.",
        );
      let result = request.result;
      const refused =
        !result && dependencies.refusal
          ? await dependencies.refusal(request.action)
          : null;
      if (refused) {
        // Only the process that saves the refusal ends the request.
        if (
          !(await store.saveResult(ownerUserId, id, {
            content: refused,
            error: refused,
          }))
        )
          return;
        await store.finish(ownerUserId, id);
        return;
      }
      if (!result && request.status === "consumed") {
        /*
         * Started, and the process running it stopped before saving what happened. Repeating it
         * could do it twice, and refusing to answer left the conversation waiting forever, so the
         * Bot is told. Only the process that saves this answer continues the conversation.
         */
        const reason =
          "This action was started but its outcome is unknown. It was not repeated. Check whether it happened before asking the person again.";
        if (
          !(await store.saveResult(ownerUserId, id, {
            content: reason,
            error: reason,
          }))
        )
          return;
        result = { content: reason, error: reason };
      } else if (!result) {
        if (request.status === "denied")
          result = {
            content: declinedSentence(request.action),
            error: declinedSentence(request.action),
          };
        else if (request.decision === "handled")
          result = { content: HANDLED_BY_PERSON };
        else {
          /*
           * A re-check that refuses is an answer, not a failure to retry. Thrown, the sweep retried
           * it until its attempts ran out, nothing was saved, and the conversation hung with the
           * request stuck in `approved`. Told to the Bot, the run continues. Anything else (a
           * database or network failure) still throws, so the sweep retries it.
           */
          let current: ApprovalAction | undefined;
          let refusal: string | undefined;
          try {
            current = await dependencies.validate(request.action);
            if (
              current.actorId !== ownerUserId ||
              current.actionDigest !== request.action.actionDigest
            )
              throw new ApprovalRefusedError(
                "The approved action or resolved target has changed.",
              );
            // A share is consumed by the send that carries it out, in the continuation.
            if (
              !dependencies.carriedOutByContinuation?.(current) &&
              !(await store.consume(ownerUserId, id, current.actionDigest))
            ) {
              // Still `approved`: an "Always allow" whose rule was revoked before it ran. Anything
              // else means another replica took the request, and it continues the conversation.
              if ((await store.get(ownerUserId, id)).status !== "approved")
                return;
              throw new ApprovalRefusedError(
                "The rule that allowed this was removed before it ran.",
              );
            }
          } catch (error) {
            if (!(error instanceof ApprovalRefusedError) && !isPermanent(error))
              throw error;
            refusal = `Not done: ${
              error instanceof ApprovalRefusedError
                ? error.message
                : permanentReason(error)
            } Ask the person again if it is still needed.`;
          }
          if (refusal !== undefined || !current) {
            const reason = refusal ?? "Not done.";
            result = { content: reason, error: reason };
          } else {
            const approved = current;
            try {
              const output = await withApprovalContext(continuation, () =>
                executionAuthority.run(
                  {
                    approvalId: id,
                    digest: approved.actionDigest,
                    owner: ownerUserId,
                    ...(request.action.shareAnswered
                      ? { shareAnswered: request.action.shareAnswered }
                      : {}),
                  },
                  () => dependencies.execute(approved),
                ),
              );
              const content =
                typeof output === "string" ? output : JSON.stringify(output);
              if (content === undefined)
                throw new Error("The approved action returned no result.");
              result = { content };
            } catch (error) {
              const reason =
                error instanceof Error ? error.message : String(error);
              result = { content: reason, error: reason };
            }
          }
        }
        // Saved by one process only: whichever saves the answer is the one that continues.
        if (!(await store.saveResult(ownerUserId, id, result))) return;
      }
      await carryOn(ownerUserId, { ...request, result }, dependencies, false);
    },
    /**
     * The work item carrying this resume ran out of tries. Left alone, the request stayed approved
     * and the conversation waited forever, so the Bot is told the action could not be carried out
     * and the conversation continues. Only the process that saves that answer continues it.
     */
    async abandon(
      ownerUserId: string,
      id: string,
      reason: string,
      dependencies: Pick<ApprovalResumeDependencies, "continue">,
    ): Promise<void> {
      const request = await store.get(ownerUserId, id);
      if (request.status === "completed" || request.status === "pending")
        return;
      let result = request.result;
      if (!result) {
        const text = `Not done: this action could not be carried out (${reason.slice(0, 300)}). Check whether it happened before asking the person again.`;
        if (
          !(await store.saveResult(ownerUserId, id, {
            content: text,
            error: text,
          }))
        )
          return;
        result = { content: text, error: text };
      }
      await carryOn(ownerUserId, { ...request, result }, dependencies, true);
    },
  };
}

/**
 * Failures the re-check will meet again on every try: the connector was removed, a saved argument no
 * longer parses, or a private-share check is waiting again. Retried, they only delayed the moment the
 * work item died and the conversation hung.
 */
function isPermanent(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "ZodError" || error.name === "CatalogueEntryUnknownError")
    return true;
  return (
    error instanceof HeadlessToolSuspension &&
    !(error instanceof ApprovalValidated)
  );
}
function permanentReason(error: unknown): string {
  if (error instanceof HeadlessToolSuspension)
    return "it is waiting for another decision first.";
  if (error instanceof Error && error.name === "ZodError")
    return "the saved request no longer has a valid shape.";
  return "the app it needs is no longer available.";
}
/**
 * One request as an answer carries it: each field named, so that nothing the record holds goes out by
 * being there (D437). Never the action's digest, which beside the masked arguments let a short secret be
 * found by guessing, and never an unmasked value.
 */
function publicApproval(request: ApprovalRecord) {
  const { action } = request;
  const masked = (value: unknown) => approvalPreview(value, 0, { whole: true });
  return {
    id: request.id,
    status: request.status,
    decision: request.decision,
    createdAt: request.createdAt,
    decidedAt: request.decidedAt,
    completedAt: request.completedAt,
    result: request.result ? { error: masked(request.result.error) } : null,
    action: {
      botId: action.botId,
      toolRef: action.toolRef,
      effect: action.effect,
      scope: masked(action.scope),
      threadId: action.threadId,
      // The owner's own call id, so the conversation can draw this request where the action was.
      toolCallId: action.toolCallId,
      // D52: for a call raised inside a hand-off, the conversation that asked (set by the deployment from
      // the signed run, never by a model), so that conversation can draw this same card under the hand-off.
      ...(action.askedIn ? { askedIn: action.askedIn } : {}),
      // Whole: the person decides from this, so it is never a cut copy. See `approvalPreview`.
      args: shownArgs(action, { whole: true }),
      target: masked(action.target),
      // What the server read about the messages a mail call names (mail-organise); absent for the rest.
      ...(action.details ? { details: masked(action.details) } : {}),
      ...(action.policy
        ? {
            policy: {
              behaviour: action.policy.behaviour,
              source: action.policy.source,
              reason: masked(action.policy.reason),
            },
          }
        : {}),
    },
  };
}
