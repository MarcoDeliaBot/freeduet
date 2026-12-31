import { createHash } from "node:crypto";
import { RunAgentInputSchema } from "@ag-ui/core/schemas";
import {
  type ApprovalContinuation,
  currentApprovalContext,
  withApprovalContext,
} from "@openbot/toolkit/continuation";
import type { AuditEventInput, AuditInitiator } from "../audit";

/** `handled` answers a hand-off: the person did it themselves, so it is never executed for them. */
export type ApprovalDecision =
  | "allow_once"
  | "allow_always"
  | "deny"
  | "handled";
/**
 * What a matching custom rule does, in Dot's four behaviours: take action without asking; take
 * action only when the person explicitly asked for that exact action in this run's request; ask
 * before taking action; hand it off to the person.
 */
export type RuleBehaviour = "allow" | "pre_approved" | "ask" | "hand_off";
export const RULE_BEHAVIOURS = [
  "allow",
  "pre_approved",
  "ask",
  "hand_off",
] as const satisfies readonly RuleBehaviour[];
/** Commands on the person's own computer. */
export type HostCommandPolicy = "ask" | "allow" | "never";
/**
 * FreeDuet: the two settings of Full access the person can give a member (docs/FULL_ACCESS.md).
 * `full` also lifts the payments safety requirement; `no_payments` lifts nothing the safety floor
 * holds, so a payment asks exactly as it does with the switch off. Off is not a mode: it is the
 * absence of one.
 */
export type FullAccessMode = "full" | "no_payments";
/** Why the gate settled an action the way it did; stored on the request and in the audit row. */
export type ApprovalPolicyOutcome = {
  behaviour: "allow" | "ask" | "hand_off" | "deny";
  /** Which layer decided: a built-in safety requirement, a rule, auto-review, or the default. */
  source:
    | "safety"
    | "team_rule"
    | "personal_rule"
    | "auto_review"
    | "default"
    /** The person already declined this action, or an equivalent, earlier in this conversation. */
    | "person_declined"
    /** An action asked about every time: "Always allow" is neither offered nor honoured for it. */
    | "always_ask"
    /** FreeDuet: the person switched this member to Full access (docs/FULL_ACCESS.md). */
    | "full_access"
    /** FreeDuet, D243: a command in a member's own workspace that the read-only list proves harmless. */
    | "read_only_command"
    /** FreeDuet, D408: the person switched one routine or trigger to act without asking, for this tool. */
    | "routine_autonomy";
  reason: string;
  ruleId?: string;
  /** FreeDuet: which setting of Full access decided, when `source` is `full_access`. */
  fullAccessMode?: FullAccessMode;
  /**
   * FreeDuet, D408: which routine (or trigger) and which run a write let through by `routine_autonomy`
   * belongs to, and its place against the limit. The run's id is what the next write is counted by.
   */
  routineAutonomy?: {
    kind: "routine" | "responsibility";
    id: string;
    runId: string;
    limit: number;
    used: number;
    /** The target's ids from the arguments, and the length of the whole (never their text or a hash). */
    targetIds?: Record<string, string>;
    argumentsLength?: number;
  };
  review?: {
    verdict: "proceed" | "needs_approval" | "hand_off";
    preApproved: boolean;
    reason: string;
    /** The reviewer's safety classification; any value but `none` hands the action off. */
    safety?: "none" | "credentials" | "security_settings" | "payments";
    failedClosed?: boolean;
  };
};
export {
  type ApprovalContinuation,
  currentApprovalContext,
  withApprovalContext,
};

/**
 * FreeDuet, mail organising (docs/design/mail-organise.md): the messages a call names, as the SERVER
 * read them from the mailbox, for the card the person answers. Never what a Bot said about them: a
 * model asked to describe ten messages could describe others, so the card is drawn from this and from
 * the arguments, and says when this could not be read.
 *
 * Not part of the digest. It is read once, when the person is about to be asked, and stored with the
 * request; what is approved is still the call's own arguments and target.
 */
export type ApprovalDetails = {
  messages: { from: string; subject: string }[];
  /** How many of the named ids the mailbox does not hold. The call is refused whole while any is missing. */
  missing: number;
};

export type ApprovalCandidate = {
  actorId: string;
  botId: string;
  toolRef: string;
  effect: string;
  scope: string;
  args: unknown;
  target?: unknown;
  continuation?: ApprovalContinuation;
  /**
   * The person already answered for this exact action, through the check that asks before a send to
   * other people. Auto-review then has nothing to add, so it is skipped and the person is asked once.
   * Rules, the safety floor and "ask before every change" still apply. Not part of the digest.
   */
  personAnswered?: boolean;
  /**
   * FreeDuet, D35 (`freeduet/always-ask.ts`): facts the call site holds and the gate cannot read from
   * the call. None is part of the digest, and none comes from the model: they are set from the signed
   * run, the connector's transport and the answer of the send check.
   *
   * `initiator`: what the call itself says started its run, for a call made with no approval context
   * (the callback door carries the signed run's initiator and no continuation). A routine's or a
   * trigger's in either place is a routine's.
   */
  initiator?: AuditInitiator;
  /** The call is a write on the Routines connector: it creates, changes, switches or deletes one. */
  configuresAutomation?: true;
  /**
   * The call changes one of the person's settings from chat (settings-in-chat, slice 1): a write on the
   * Settings connector, read off its transport and never off a name or an argument. Held to a card.
   */
  changesSetting?: true;
  /**
   * D432: the app marks this tool destructive (MCP `destructiveHint`, `mcpTools.destructive`). A fact
   * about the tool as the server stored it when the app listed it, never about this call and never from
   * the model or the arguments. It asks every time, as a deletion does (`deletingAskReason`). Set by
   * `plugins/plugin-store/calls.ts`. Not part of the digest.
   */
  destructive?: true;
  /**
   * D437: the private-share question that was answered before this card could be opened (which reader,
   * which text), so that carrying the card out asks it again only if either has changed. Set by
   * `agents/handoff-tool.ts` from what the server holds. Stored with the request; not part of the digest.
   */
  shareAnswered?: string;
  /**
   * The call changes a mailbox (create a label, label, archive, mark: the four writes of
   * docs/design/mail-organise.md), read off the transport the row resolved to and the tool's name together.
   * `request` is the person's own typed words of this live turn as the server traced them
   * (`plugins/typed-recipients.ts`), or null when none can be traced. The gate always judges whether
   * the person asked for the change against this text and no other, and shows a card when it is null.
   */
  organisesMailbox?: { request: string | null };
  /**
   * The person just allowed this exact send on its own card, the check that asks about a new email
   * every time. Asked about again, it would be a second card for one email.
   */
  answeredByCard?: true;
  /**
   * How to read what the call touches, for its card (see {@link ApprovalDetails}). A closure, so that
   * it runs only when the person is about to be asked and costs nothing when the gate lets the call
   * through; it never throws into the gate, and it is never stored. Not part of the digest.
   */
  describe?: () => Promise<ApprovalDetails | undefined>;
  /**
   * The row the trail records for this action if the person denies it, built by the code that would
   * have carried it out, so a denial reads like that surface's other refusals and lands in the
   * Blocked view. Written once, with the decision, in the transaction that saves it. Not part of what
   * the person approves, so not in the action's digest.
   */
  declined?: AuditEventInput;
};
export type ApprovalAction = ApprovalCandidate & {
  runId: string;
  threadId: string;
  toolCallId: string;
  actionDigest: string;
  /** What `describe` read when the request was opened. Stored with it; see {@link ApprovalDetails}. */
  details?: ApprovalDetails;
  /** Set by the gate. Absent on a request opened by older code, which may still auto-approve. */
  policy?: ApprovalPolicyOutcome;
  /**
   * The same action with its volatile parts removed (snapshot ids, element refs), so a retry of a
   * declined or still-pending action is recognised as the same thing.
   */
  equivalence?: string;
  /** How many times the person had spoken in the conversation when this was asked. */
  userTurns?: number;
  /**
   * D48: the conversation that asked, for a call raised inside a hand-off's run (whose own thread is
   * a scratch one). Set by the deployment from the signed run, never from anything a model wrote.
   */
  askedIn?: string;
};
export type ApprovalRecord = {
  id: string;
  ownerUserId: string;
  action: ApprovalAction;
  status: "pending" | "approved" | "denied" | "consumed" | "completed";
  decision: ApprovalDecision | null;
  result: { content: string; error?: string } | null;
  createdAt: Date;
  decidedAt: Date | null;
  consumedAt: Date | null;
  completedAt: Date | null;
};
/**
 * An action class and what happens to it. `botId`, `toolRef`, `effect` and `scope` (the target) are
 * exact values or globs where `*` matches anything, so `mcp/gmail/*` names every Gmail tool.
 */
export type ApprovalRule = {
  id: string;
  ownerUserId: string;
  botId: string;
  toolRef: string;
  effect: string;
  scope: string;
  behaviour: RuleBehaviour;
  revokedAt: Date | null;
  createdAt: Date;
};
export type ApprovalTeamRule = Omit<ApprovalRule, "ownerUserId"> & {
  createdBy: string | null;
};
export type ApprovalRuleInput = {
  botId: string;
  toolRef: string;
  effect: string;
  scope: string;
  behaviour: RuleBehaviour;
};
export type ApprovalPreferences = {
  enabled: boolean;
  autoReview: boolean;
  hostCommands: HostCommandPolicy;
};
export type ApprovalTeamSettings = {
  enforceAutoReview: boolean;
  customRulesEnabled: boolean;
  hostCommandsCap: HostCommandPolicy;
};
/** Rules, preferences and team settings. Optional on the store so older fakes keep working. */
export type ApprovalPolicyStore = {
  preferences(ownerUserId: string): Promise<ApprovalPreferences>;
  setPreferences(
    ownerUserId: string,
    input: Partial<ApprovalPreferences>,
  ): Promise<ApprovalPreferences>;
  teamSettings(): Promise<ApprovalTeamSettings>;
  setTeamSettings(
    by: string,
    input: Partial<ApprovalTeamSettings>,
  ): Promise<ApprovalTeamSettings>;
  teamRules(): Promise<ApprovalTeamRule[]>;
  createRule(
    ownerUserId: string,
    input: ApprovalRuleInput,
  ): Promise<ApprovalRule>;
  createTeamRule(
    by: string,
    input: ApprovalRuleInput,
  ): Promise<ApprovalTeamRule>;
  /** Owner-scoped: another person's rule id is not found. */
  updateRule(
    ownerUserId: string,
    id: string,
    input: Partial<ApprovalRuleInput>,
  ): Promise<ApprovalRule>;
  updateTeamRule(
    by: string,
    id: string,
    input: Partial<ApprovalRuleInput>,
  ): Promise<ApprovalTeamRule>;
  revokeTeamRule(by: string, id: string): Promise<void>;
  /** The newest request in this conversation for an equivalent action, other than this call. */
  findEquivalent(input: {
    ownerUserId: string;
    threadId: string;
    equivalence: string;
    excludeToolCallId: string;
  }): Promise<ApprovalRecord | undefined>;
  /**
   * Close this person's pending requests that `match` selects without executing them: the waiting
   * conversation is resumed with `reason` as the result, and each is audited.
   */
  withdrawPending(
    ownerUserId: string,
    reason: string,
    match: (action: ApprovalAction) => boolean,
  ): Promise<string[]>;
  /** One audit row per settled action, so every verdict can be read back. */
  recordDecision(input: {
    ownerUserId: string;
    botId: string;
    toolRef: string;
    effect: string;
    scope: string;
    outcome: ApprovalPolicyOutcome;
    initiator?: AuditInitiator;
    /** What the action was aimed at, so the row can name the file or page it was about. */
    target?: unknown;
  }): Promise<void>;
};
export type ApprovalPermit = {
  replay?: unknown;
  complete(result: unknown): Promise<void>;
};
/**
 * D361: what only the server's own code can say about a call, as a second argument of the gate and never a field of the
 * candidate (a candidate is built from tool calls). `bookkeeping`: FreeDuet's own notebook note or whiteboard checkpoint
 * (`computer/gateway.ts` `writeBookkeeping`); the gate skips only the reviewer model for it.
 */
export type ApprovalInternal = { bookkeeping?: true };
export type ApprovalGate = (
  candidate: ApprovalCandidate,
  internal?: ApprovalInternal,
) => Promise<ApprovalPermit | undefined>;
export type ApprovalStore = {
  enabled(ownerUserId: string): Promise<boolean>;
  setEnabled(ownerUserId: string, enabled: boolean): Promise<void>;
  open(action: ApprovalAction): Promise<ApprovalRecord>;
  get(ownerUserId: string, id: string): Promise<ApprovalRecord>;
  list(ownerUserId: string): Promise<ApprovalRecord[]>;
  /** Every request one run of a Bot opened. Without it, the recent ones in `list` are searched. */
  forRun?(ownerUserId: string, runId: string): Promise<ApprovalRecord[]>;
  decide(
    ownerUserId: string,
    id: string,
    decision: ApprovalDecision,
  ): Promise<ApprovalRecord>;
  consume(ownerUserId: string, id: string, digest: string): Promise<boolean>;
  saveResult(
    ownerUserId: string,
    id: string,
    result: { content: string; error?: string },
  ): Promise<boolean>;
  finish(ownerUserId: string, id: string): Promise<void>;
  rules(ownerUserId: string): Promise<ApprovalRule[]>;
  revoke(ownerUserId: string, id: string): Promise<void>;
  policy?: ApprovalPolicyStore;
};
export class ApprovalRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApprovalRefusedError";
  }
}
/**
 * The call needs a person's answer and came with no conversation to ask in (the signed callback, a
 * routine). Nothing was turned away that a person could have decided, and the same call made again
 * from a chat is asked there, so the action's code records no refusal for it. Still an
 * `ApprovalRefusedError`, with the same sentence as before.
 */
export class ApprovalNeedsConversationError extends ApprovalRefusedError {
  constructor() {
    super(
      "This action needs your approval, but it was not started from a conversation that can ask you. Nothing was done. Ask for it in a chat with this Bot, or change your rules in Settings → Approvals.",
    );
    this.name = "ApprovalNeedsConversationError";
  }
}
/**
 * This same call was answered already: it was denied, it failed, or its approval was used. What it
 * got then is what it gets now. Nothing new was turned away, so the action's code records nothing new.
 * Still an `ApprovalRefusedError`: every caller that refuses on that class refuses on this one too.
 */
export class ApprovalAlreadyAnsweredError extends ApprovalRefusedError {
  constructor(message: string) {
    super(message);
    this.name = "ApprovalAlreadyAnsweredError";
  }
}
export class ApprovalNotFoundError extends Error {
  constructor() {
    super("This approval could not be found.");
    this.name = "ApprovalNotFoundError";
  }
}
/**
 * The file or page an action was aimed at, for its approval rows on the trail: without it a decision
 * names a tool and a folder, and nobody can tell which of the actions beside it it was about.
 */
export function targetSubject(target: unknown): {
  file?: string;
  page?: string;
} {
  if (!target || typeof target !== "object") return {};
  const { filePath, pageUrl } = target as {
    filePath?: unknown;
    pageUrl?: unknown;
  };
  return {
    ...(typeof filePath === "string" && filePath ? { file: filePath } : {}),
    ...(typeof pageUrl === "string" && pageUrl ? { page: pageUrl } : {}),
  };
}
export function parseApprovalResult(value: unknown): {
  content: string;
  error?: string;
} {
  if (typeof value === "string") return { content: value };
  if (
    value &&
    typeof value === "object" &&
    "content" in value &&
    typeof value.content === "string"
  ) {
    if (
      "error" in value &&
      value.error !== undefined &&
      typeof value.error !== "string"
    )
      throw new ApprovalRefusedError("The saved tool error is invalid.");
    return {
      content: value.content,
      ...("error" in value && typeof value.error === "string"
        ? { error: value.error }
        : {}),
    };
  }
  throw new ApprovalRefusedError("The saved tool result is invalid.");
}
export function parseApprovalContinuation(
  value: unknown,
): ApprovalContinuation {
  if (!value || typeof value !== "object")
    throw new ApprovalRefusedError(
      "The interrupted conversation is unavailable.",
    );
  const input = value as Partial<ApprovalContinuation>;
  if (
    typeof input.toolCallId !== "string" ||
    !input.toolCallId ||
    typeof input.toolName !== "string" ||
    !input.toolName
  )
    throw new ApprovalRefusedError(
      "The interrupted tool identity is unavailable.",
    );
  const parsed = RunAgentInputSchema.safeParse({ ...input, tools: [] });
  if (!parsed.success)
    throw new ApprovalRefusedError("The interrupted conversation is invalid.");
  return {
    runId: parsed.data.runId,
    threadId: parsed.data.threadId,
    toolCallId: input.toolCallId,
    toolName: input.toolName,
    args: input.args,
    messages: parsed.data.messages,
    state: parsed.data.state,
    context: parsed.data.context,
    forwardedProps: parsed.data.forwardedProps,
    ...(input.initiator ? { initiator: input.initiator } : {}),
  };
}
function canonical(value: unknown): string {
  if (value === null || typeof value !== "object")
    return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  return `{${Object.entries(value)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`)
    .join(",")}}`;
}
/** What an approval is of: a change in any of these is a different action, and a new question. */
export function actionDigestOf(
  candidate: Pick<
    ApprovalCandidate,
    "actorId" | "botId" | "toolRef" | "effect" | "scope" | "args" | "target"
  >,
): string {
  return createHash("sha256")
    .update(
      canonical({
        actorId: candidate.actorId,
        botId: candidate.botId,
        toolRef: candidate.toolRef,
        effect: candidate.effect,
        scope: candidate.scope,
        args: candidate.args,
        target: candidate.target,
      }),
    )
    .digest("hex");
}
export function approvalAction(candidate: ApprovalCandidate): ApprovalAction {
  const continuation = candidate.continuation ?? currentApprovalContext();
  if (
    !continuation?.runId ||
    !continuation.threadId ||
    !continuation.toolCallId
  )
    throw new ApprovalNeedsConversationError();
  if (
    ![
      candidate.actorId,
      candidate.botId,
      candidate.toolRef,
      candidate.effect,
      candidate.scope,
    ].every((value) => typeof value === "string" && value.trim())
  )
    throw new ApprovalRefusedError("The action identity is incomplete.");
  const actionDigest = actionDigestOf(candidate);
  // The closure that reads what a call touches is the call site's, and is run by the gate; the action
  // that is stored and signed has no function in it.
  const { describe: _describe, ...stored } = candidate;
  return {
    ...stored,
    continuation,
    runId: continuation.runId,
    threadId: continuation.threadId,
    toolCallId: continuation.toolCallId,
    actionDigest,
  };
}

/**
 * An approval's arguments as any answer may carry them: {@link approvalPreview}, and without the
 * private-share check's `contentDigest`. That is a hash of the text before it was masked, so beside the
 * masked text a short secret in it could be found by guessing (D437).
 */
export function shownArgs(
  action: { effect: string; args: unknown },
  options: { whole?: boolean } = {},
): unknown {
  let { args } = action;
  if (
    action.effect === "share_private" &&
    args &&
    typeof args === "object" &&
    !Array.isArray(args)
  ) {
    const { contentDigest: _digest, ...shown } = args as Record<
      string,
      unknown
    >;
    args = shown;
  }
  return approvalPreview(args, 0, options);
}
/**
 * What an approval shows the person: its arguments with secrets masked.
 *
 * `whole` is the person's own approvals inbox, where they decide. There nothing is cut: not a long
 * string, not the twenty-first recipient, not a nested argument. An approval drawn from a cut copy
 * is an approval of something nobody saw, and the cuts were silent: a 2,000-character email body
 * lost its end with one ellipsis and no way to read the rest, and a list of 25 recipients showed 20.
 * The app folds a long body behind "Show all" instead (components/approvals/approval-card.tsx).
 *
 * Without it, the bounded copy a chat card can carry (delivery/opentag-agent.ts), which clips each
 * field again for its own limits.
 */
export function approvalPreview(
  args: unknown,
  depth = 0,
  options: { whole?: boolean } = {},
): unknown {
  const whole = options.whole === true;
  if (!whole && depth > 4) return "…";
  if (Array.isArray(args))
    return (whole ? args : args.slice(0, 20)).map((value) =>
      approvalPreview(value, depth + 1, options),
    );
  if (args && typeof args === "object") {
    const entries = Object.entries(args);
    return Object.fromEntries(
      (whole ? entries : entries.slice(0, 20)).map(([key, value]) => [
        key,
        // Secrets by name. Not `text` or `content`: what is typed, written or sent is exactly
        // what the person is approving, and hiding it let a Bot get "Allow once" on a payload
        // nobody could see. Secret-looking values inside it are still masked below.
        /pass|secret|token|authorization|cookie|credential/i.test(key)
          ? "[private value]"
          : approvalPreview(value, depth + 1, options),
      ]),
    );
  }
  if (typeof args === "string")
    return (!whole && args.length > 2000 ? `${args.slice(0, 1999)}…` : args)
      .replace(
        /((?:password|token|secret|api[_-]?key)\s*[=:]\s*)[^\s;]+/gi,
        "$1[private value]",
      )
      .replace(/Bearer\s+\S+/gi, "Bearer [private value]");
  return args;
}
