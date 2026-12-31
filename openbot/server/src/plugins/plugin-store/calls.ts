import { createHash } from "node:crypto";
import { connectAppRefusal } from "@openbot/shared/connect-prompt";
import { and, eq } from "drizzle-orm";
import {
  carryingOutApproved,
  DECLINED_BY_PERSON,
} from "../../approvals/service";
import {
  ApprovalAlreadyAnsweredError,
  ApprovalNeedsConversationError,
  ApprovalRefusedError,
  currentApprovalContext,
} from "../../approvals/types";
import { type AuditInitiator, recordAuditEvent } from "../../audit";
import {
  evaluateActionPolicy,
  type PolicyContext,
  policyInitiator,
  policyInitiatorRoot,
} from "../../computer/policy";
import { withoutStatement } from "../../db/query-failure";
import {
  brokeredConnections,
  mcpTools,
  pluginGrants,
  vendorNameOf,
} from "../../db/schema";
import { personText } from "../../freeduet/person-language";
import { settingChangeRefusal } from "../../settings-in-chat/own-turn";
import {
  undeclaredArguments,
  undeclaredArgumentsSentence,
} from "../builtin-routines";
import { classifyTool, tokenHeaderFor } from "../catalogue";
import { VERSION_ARG } from "../composio";
import { inspectToolArguments } from "../content-governance";
import { plainAddress } from "../mail-address";
import {
  isOrganiseMessageTool,
  isOrganiseTool,
  isOrganiseWrite,
  organiseRefusal,
} from "../mail-organise";
import {
  isMailRuleTool,
  isMailRuleWrite,
  mailRuleRefusal,
} from "../mail-rules";
import type { McpCallResult } from "../mcp";
import { isNewEmailSend, shareTargetOf } from "../share-target";
import type { AccountMode } from "../shared-accounts";
import { transportFor } from "../transport";
import {
  recipientsTypedByPerson,
  recipientsTypedInHandedRequest,
  typedRequestByPerson,
  typedRequestInHandedRequest,
} from "../typed-recipients";
import type { StoreContext } from "./context";
import { mailRuleMethods } from "./mail-rules";
import {
  effectiveUrl,
  type PluginDecision,
  type PluginKind,
  PluginRefusedError,
  reachedAsFor,
  toolNameFor,
  UNATTRIBUTED_ACTOR,
  withoutEmptyOptionals,
} from "./model";

/** How many sent-by-request emails are remembered; the oldest is forgotten first. */
const SPENT_REQUESTS_KEPT = 500;
/**
 * What is known of an email the person's request sent: `sent` when the vendor answered and reported
 * nothing wrong, `tried` when it was handed to the vendor and no clean answer came back.
 */
type SpentRequest = "sent" | "tried";

/**
 * An email's recipients as one string however the call spelled them: lower case, in order, once each.
 * Only called for a call whose recipients the person's own words named, so each is a plain address.
 */
function recipientsKey(to: unknown): string {
  const addresses = Array.isArray(to) ? to : [];
  return JSON.stringify(
    [
      ...new Set(
        addresses.map((address) => plainAddress(address) ?? String(address)),
      ),
    ].sort(),
  );
}

/** Deciding whether a Bot may call a tool, and calling it. */
export function callMethods(context: StoreContext) {
  const {
    options,
    database,
    auditStore,
    injectedVendor,
    connectionTokenFor,
    requireServer,
    brokerProvider,
  } = context;
  /*
   * ONE SEND PER REQUEST. An email sent because the person's own words named its recipients has no
   * card, so no approval to spend, and a Bot that repeats itself, a turn carried on twice, or a turn
   * carried on by another engine after the first one hit its limit (docs/ENGINES_PLAN.md, E2; the run
   * id stays the same across all of those) would send it again. The same email (same person, same
   * run, the same recipients however they are spelled, same subject and body) is therefore sent once
   * per run. What is remembered is the ATTEMPT, and whether it is known to have gone:
   *
   * - `sent`: the vendor answered and reported nothing wrong. A repeat is refused, and the person is
   *   told it went.
   * - `tried`: it was handed to the vendor and no clean answer came back (an error, some recipients
   *   refused, a timeout). Whether it arrived is not known, so a repeat is refused too: a send the
   *   vendor half-delivered must not go to the others twice, and the person is told it could not be
   *   confirmed and can look in their sent mail and ask again. This is the stricter reading, kept on
   *   purpose: counting only COMPLETED sends would let a repeat of an unknown one go out with no card.
   * - nothing: it never reached the vendor (no connection, a token that could not be had). Nothing
   *   went out, so the same email may be tried again.
   *
   * Held in this process, which is where a run's calls are made: the engine switch happens between two
   * segments of one run, inside the process that serves it. A restart takes the run with it, and a
   * run resumed after a card carries an initiator, which D27 never lets skip the card. A new run is a
   * new request.
   */
  const rules = mailRuleMethods(context);
  const spentRequests = new Map<string, SpentRequest>();
  const spendRequest = (key: string): boolean => {
    if (spentRequests.has(key)) return false;
    if (spentRequests.size >= SPENT_REQUESTS_KEPT) {
      const oldest = spentRequests.keys().next().value;
      if (oldest !== undefined) spentRequests.delete(oldest);
    }
    spentRequests.set(key, "tried");
    return true;
  };
  return {
    /**
     * May this Bot use this plugin?
     *
     * The single question every caller asks, so there is one place the answer is decided and one
     * place to audit it. A missing row is a refusal, not an oversight.
     */
    async decide(
      kind: PluginKind,
      ref: string,
      agentId: string,
    ): Promise<PluginDecision> {
      const [row] = await database
        .select()
        .from(pluginGrants)
        .where(
          and(
            eq(pluginGrants.kind, kind),
            eq(pluginGrants.ref, ref),
            eq(pluginGrants.agentId, agentId),
          ),
        )
        .limit(1);

      if (!row) {
        return {
          allowed: false,
          reason:
            kind === "mcp"
              ? `This Bot has not been given the tool ${ref}.`
              : `This Bot has not been given the skill ${ref}.`,
        };
      }
      return { allowed: true };
    },

    /**
     * Call a tool on somebody else's server, on a Bot's behalf.
     *
     * Decide, record, then act, which is the order the computer gateway uses and for the same
     * reason: a call that was permitted and then failed is exactly what an investigation needs to
     * see, and a trail written only on success cannot show it. The grant is checked first because a
     * tool this Bot was never given should not reach the policy engine, the vault or the network.
     */
    async callTool(input: {
      ref: string;
      args: Record<string, unknown>;
      botId: string;
      actorId: string;
      initiator?: AuditInitiator;
      /**
       * Whose connected account the call goes out on, when that is not the asker's: a Team Bot
       * reaching its owner's account (team-bots/team-bots.ts). Every gate is still the asker's.
       */
      credentialActorId?: string;
    }): Promise<{ text: string; isError: boolean }> {
      const [serverId, ...rest] = input.ref.split("/");
      const toolName = rest.join("/");
      if (!serverId || !toolName) {
        throw new PluginRefusedError(`${input.ref} is not a tool.`, null);
      }

      /*
       * Who the trail says made this call, which is not what the call is made AS.
       *
       * `input.actorId` stays the value every gate is decided on, and the empty string must go on
       * matching no grant and no connection anywhere. This is only what the row says: a run nobody
       * could be attributed to is `unattributed` rather than blank, on the criterion at
       * {@link DEPLOYMENT_ACTOR}, and never `deployment` — a run this deployment could not put a
       * name to is not the deployment having acted.
       */
      const auditActor = input.actorId || UNATTRIBUTED_ACTOR;

      const decision = await this.decide("mcp", input.ref, input.botId);
      if (!decision.allowed) {
        await recordAuditEvent(auditStore, {
          eventType: "mcp.call_rejected",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          payload: {
            actor: auditActor,
            bot: input.botId,
            server: serverId,
            tool: toolName,
            refusal: "not_granted",
            reason: decision.reason,
          },
        });
        throw new PluginRefusedError(decision.reason, null);
      }

      const { row, entry, access, app } = await requireServer(serverId);

      const advertised = await database
        .select({
          name: mcpTools.name,
          vendorName: vendorNameOf(),
          inputSchema: mcpTools.inputSchema,
          effect: mcpTools.effect,
          destructive: mcpTools.destructive,
          version: mcpTools.version,
        })
        .from(mcpTools)
        .where(
          and(eq(mcpTools.serverId, serverId), eq(mcpTools.name, toolName)),
        )
        .limit(1);

      const effect = classifyTool(
        entry,
        toolName,
        advertised.length > 0,
        advertised[0]?.effect,
      );

      const args = withoutEmptyOptionals(
        input.args,
        advertised[0]?.inputSchema as Record<string, unknown> | undefined,
      );

      /*
       * The version this action was listed at, handed to the transport that needs one.
       *
       * Under a reserved key rather than as a parameter on the shared signature, because that
       * signature is MCP's and three other transports implement it. The Composio transport strips
       * the key before anything reaches the vendor, and asserts that it did.
       *
       * A `__version` in the model's own arguments is not an argument: it is this key, and no
       * vendor publishes it. So it is stripped unconditionally, whatever its value, and that strip
       * is the whole protection. The recorded version is then merged into arguments that provably
       * cannot carry the key, which makes both spread orders identical: the merge order has no
       * reachable failure mode. Do not read the strip as belt-and-braces on top of an ordering
       * guarantee — the ordering is the redundant half, and removing the strip is what would let a
       * model choose which revision of an action runs.
       *
       * Absent when the app has not been refreshed since the column existed, and because the key
       * was stripped there is then no version at all for the transport to read, which is what makes
       * its refusal hold rather than guessing — a guessed version is a call against an action's
       * other behaviour.
       */
      const { [VERSION_ARG]: _dropped, ...modelArgs } = args;
      const vendorArgs = advertised[0]?.version
        ? { ...modelArgs, [VERSION_ARG]: advertised[0].version }
        : modelArgs;

      /**
       * The same policy the computer actions are judged by, asked about a tool call.
       *
       * Every field is present, including the ones a tool call has no use for, and that is load
       * bearing rather than tidy. This engine treats an expression it cannot evaluate as a match,
       * which is correct for a browser action on an element the server could not resolve. Applied to
       * a tool call it is a disaster: the boundary this product ships in `.env.example` denies
       * `contains(element.name, "submit") || key == "Enter"`, and with `element` and `key` absent
       * that rule is unevaluable, so it would match, so every deployment using the shipped preset
       * would refuse every MCP call for a reason mentioning a submit button.
       *
       * Neutral values instead. Empty strings match no substring, no key and no extension, so a rule
       * written about the browser evaluates to false against a tool call, which is the honest answer:
       * a tool call did not click anything. A rule meant to catch tool calls says so, with `mcp` or
       * with `intent`.
       */
      const context: PolicyContext = {
        tool: { name: toolNameFor(input.ref) },
        bot: { id: input.botId },
        actor: { id: input.actorId },
        page: { url: "", host: "" },
        element: { ref: "", role: "", name: "", type: "" },
        key: "",
        file: { path: "", name: "", extension: "" },
        // Empty, like the browser fields above: an MCP call runs no shell command, but a
        // `deny: contains(command, "rm -rf")` names `command`, and an unbound identifier throws and
        // fails closed — which would refuse every MCP call once a deployment wrote a rule about its
        // shell. An empty command matches no such rule.
        command: "",
        intent: effect === "write" ? "write_tool" : "read_tool",
        mcp: { server: serverId, tool: toolName, effect },
        /*
         * The real one, and this is the path where it is not neutral. A routine's turn reaches its
         * tools through here, carrying the initiator its run assertion was signed with, so this is
         * where `initiator.kind == "routine"` becomes a rule a deployment can actually write. A
         * chat turn arrives with none and reads as a person.
         */
        initiator: policyInitiator(input.initiator),
        initiatorRoot: policyInitiatorRoot(input.initiator),
      };

      const verdict = evaluateActionPolicy(options.policy(), context);

      /*
       * The parts of the row that are known before the attempt, held rather than written.
       *
       * Everything here is a fact about the decision, and the decision is final at this point. What
       * is NOT yet known is whether the call worked, which is why this is a variable and not a write:
       * the row goes down once, after the outcome exists.
       */
      const decided = {
        actor: auditActor,
        bot: input.botId,
        server: serverId,
        tool: toolName,
        effect,
        /*
         * Whose credential this call goes out with.
         *
         * Without it the trail cannot answer "who did this run reach as", which is the whole question
         * a per-person connector raises — two rows for the same tool and the same Bot can legitimately
         * have seen entirely different documents, and nothing else in the row says why.
         */
        reachedAs: reachedAsFor(
          access,
          input.credentialActorId ?? input.actorId,
        ),
        decision: {
          allowed: verdict.allowed,
          mode: verdict.mode,
          rule: verdict.matched,
          source: verdict.source,
          carriedOut: verdict.forward,
        },
      };

      /*
       * A refusal is written on the POLICY's answer, not on whether the call was then let through.
       *
       * This deployment declining is the whole event, and it is recorded before the throw so that a
       * refusal cannot be lost by the caller's error handling.
       *
       * In `dry-run` the policy still refuses and the mode forwards anyway, which is the whole point
       * of the mode: `evaluateActionPolicy` returns `allowed: false` with `forward: true` so a rule
       * can be tried against live traffic before it starts refusing anybody. Writing this row on
       * `forward` therefore recorded nothing at all on this surface for exactly the traffic an
       * operator switched dry-run on to measure — the browser gateway keys its row on
       * `decision.allowed` and does record it — so `Blocked` on the audit page, and every
       * `eventType=mcp.call_rejected` query behind it, answered "this rule would refuse none of your
       * tool calls" about calls it would refuse. The rule then looked inert, and enforcing it
       * started refusing Bots with no warning in the trail.
       *
       * `decision.carriedOut` is what tells the two rows apart: false is a call this deployment
       * stopped, true is one dry-run recorded and let past. The outcome row below is unchanged, so a
       * forwarded call still says separately whether the vendor answered.
       */
      if (!verdict.allowed) {
        await recordAuditEvent(auditStore, {
          eventType: "mcp.call_rejected",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          payload: decided,
        });
      }
      if (!verdict.forward) {
        throw new PluginRefusedError(verdict.reason, verdict.matched);
      }

      /**
       * Structural policy answers whether this Bot may call this tool. Content inspection answers
       * whether the arguments would carry a credential out of the deployment. It runs after policy
       * and before credentials are read or a vendor is contacted, and its result contains paths and
       * categories only: never the values it refused.
       *
       * IT IS ASKED ABOUT WHAT WOULD BE SENT, WHICH IS `vendorArgs` AND NOT `args`.
       *
       * CRITERION. The object this inspection judges is the object handed to the transport below,
       * identically — not a version of it taken before the reserved key was stripped and the
       * recorded one merged in.
       *
       * REASON. It was asked about `args`, so the gate and the call were about two different
       * objects, and they came apart in both directions. Whatever is merged in below the strip left
       * this deployment WITHOUT HAVING BEEN LOOKED AT, which is not a boundary at all — it is a
       * boundary around a neighbouring value. And the reserved key, which is stripped
       * unconditionally and provably reaches no vendor, was still judged: a model that put anything
       * credential-shaped under `__version` had its granted call refused and its person told the
       * arguments carry credential material, over material that was never going anywhere and a
       * refusal no rule of this deployment's asked for.
       */
      const contentDecision = inspectToolArguments(vendorArgs);
      if (!contentDecision.safe) {
        await recordAuditEvent(auditStore, {
          eventType: "mcp.call_rejected",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          payload: {
            ...decided,
            decision: { ...decided.decision, carriedOut: false },
            refusal: "sensitive_tool_arguments",
            contentInspection: {
              reason: contentDecision.reason,
              findings: contentDecision.findings,
            },
          },
        });
        throw new PluginRefusedError(
          contentDecision.reason === "sensitive_content"
            ? "The tool call was refused because its arguments contain a password or key."
            : "The tool call was refused because its arguments could not be inspected safely.",
          null,
        );
      }

      /*
       * THE APPROVAL GATE IS ASKED UNDER THE APP'S ID TOO, for a brokered row whose app has an
       * answering row. Rules are written against the app — the Shared default is `${appId}/*`
       * scoped to the app's id — so a write granted through a duplicate row has to be judged as
       * the app's, or it matches no rule and walks past the ask an administrator set. `target`
       * still names the dialled row, which is what the call itself goes to; every other row is
       * asked about exactly as before.
       */
      const gateApp = access.credential === "brokered" ? app : null;
      // What the gate is asked about, built once: the share check below reads the same identity.
      const gated = {
        actorId: input.actorId,
        botId: input.botId,
        toolRef: gateApp ? `${gateApp.id}/${toolName}` : input.ref,
        effect,
        scope: gateApp ? gateApp.id : serverId,
        args: vendorArgs,
        target: { serverId, toolName, url: row.url, effect },
      };

      /*
       * A write that sends content to other people asks the owner first, whatever their general
       * approvals switch says. Pending throws the check's own wait, which a headless turn and the
       * open chat both turn into a paused tool call; denied is a refusal like any other.
       */
      const share =
        effect === "write" && options.privateShareCheck
          ? shareTargetOf(serverId, toolName, vendorArgs)
          : null;
      let personAnswered = false;
      // D35: the send check has just put this exact new email on its own card, and the person said yes.
      let answeredByCard = false;
      /*
       * A NEW EMAIL IS NEVER SENT UNASKED, and this is the one place that decides it.
       *
       * Nothing that can ask means nothing is sent: a deployment with no private-share check would
       * otherwise fall through to the approval gate alone, which by default allows a write. And the
       * person's own words are the only thing that stands in for the card (D27): every recipient
       * written in their latest message of their own live chat turn, read from the run the server
       * holds and never from the arguments. See `typed-recipients.ts` for each condition. Any other
       * send, a routine's, a check-in's, a hand-off the server cannot trace to the person's own typed
       * message (see the second place below), one to an address that came from a page or a mail or
       * that the Bot corrected, is put to the person like any other send, and no earlier "Always
       * allow" answers it.
       */
      if (isNewEmailSend(serverId, toolName) && !share) {
        throw new PluginRefusedError(
          "A new email needs your permission, and this deployment cannot ask for it. It was not sent.",
          null,
        );
      }
      const approvalContext = currentApprovalContext();
      /*
       * THE PERSON'S OWN MESSAGE, in the two places it can be: this run's own latest message, when
       * the person is chatting with this member, or, in a run that delivers a hand-off, the message
       * the server recorded on the hop and loads again from the conversation it came from. The
       * receiver's own history is never read for the second: it holds a Bot's envelope.
       */
      const askable = share?.askEveryTime === true;
      const direct =
        askable &&
        recipientsTypedByPerson({
          to: vendorArgs.to,
          messages: approvalContext?.messages,
          runInitiator: approvalContext?.initiator,
          callInitiator: input.initiator,
        });
      const handed =
        askable &&
        !direct &&
        options.handedRequest !== undefined &&
        approvalContext?.initiator?.kind === "handoff"
          ? await options
              .handedRequest({
                assertion: (
                  approvalContext.forwardedProps as
                    | { openbotRun?: unknown }
                    | null
                    | undefined
                )?.openbotRun,
                botId: input.botId,
                actorId: input.actorId,
              })
              .catch(() => null)
          : null;
      const askedByHandedRequest =
        handed !== null &&
        recipientsTypedInHandedRequest({
          to: vendorArgs.to,
          request: handed.message,
          runInitiator: approvalContext?.initiator,
          callInitiator: input.initiator,
        });
      const askedByRequest = direct || askedByHandedRequest;
      /*
       * THE REFUSAL OF AN EMAIL THAT ALREADY WENT, written for the person first (docs/M1_PLAN.md D37).
       *
       * A refusal reaches the person as the detail of a "Blocked" line in the transcript and reaches
       * the model as the tool's answer, and both are this sentence, in the language the person reads
       * (D26). So the fact is told by the server, in plain words, and does not depend on what the model
       * goes on to say. The audit row says which of the two cases it was.
       */
      const repeatRefusal = async (earlier: SpentRequest) => {
        await recordAuditEvent(auditStore, {
          eventType: "mcp.call_rejected",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          payload: {
            ...decided,
            decision: { ...decided.decision, carriedOut: false },
            refusal: "already_sent_this_turn",
            earlierSend: earlier === "sent" ? "sent" : "unconfirmed",
          },
        });
        return new PluginRefusedError(
          personText(
            earlier === "sent" ? "send.repeated" : "send.unconfirmed",
            options.personLanguage,
          ),
          null,
        );
      };
      let requestKey: string | null = null;
      if (askedByRequest) {
        personAnswered = true;
        /*
         * ONE SEND PER REQUEST, wherever it was handed on. A direct request is one per run; a handed
         * one is one per message the person typed, so two hops made from the same message cannot send
         * the same email twice.
         */
        requestKey = createHash("sha256")
          .update(
            JSON.stringify([
              input.actorId,
              askedByHandedRequest
                ? ["handed", handed?.threadId, handed?.message.id]
                : approvalContext?.runId,
              recipientsKey(vendorArgs.to),
              vendorArgs.subject,
              vendorArgs.body,
            ]),
          )
          .digest("hex");
        /*
         * THE PERSON'S TYPED WORDS APPROVE AN EMAIL ONCE (docs/ENGINES_PLAN.md, E2). They named these
         * recipients to start this request, and the email they asked for has already gone, or been
         * tried: sending it again is not something they asked, whichever engine is carrying the turn.
         * Asked here, before the card is decided and before any other gate, so the shortcut is never
         * applied to a repeat; the check where the email is spent below is the atomic one and answers
         * the same way for two calls that arrive together.
         */
        const earlier = spentRequests.get(requestKey);
        if (earlier !== undefined) throw await repeatRefusal(earlier);
      }
      /*
       * D432: an action the person allowed on the gate's card is not put to the share check again. The
       * card is only opened after that check let this very call through, and its "Allow once" permit is
       * spent: asked twice, an allowed send was refused as already sent and never went out. The gate's
       * approval is used once (`approvals/service.ts` `resume`), so this is still one send per permit.
       */
      if (
        share &&
        options.privateShareCheck &&
        !askedByRequest &&
        !carryingOutApproved(gated)
      ) {
        const shareVerdict = await options.privateShareCheck({
          ownerUserId: input.actorId,
          botId: input.botId,
          audience: share.audience,
          content: share.content,
          message: share.message,
          origin: { kind: "unknown" },
          ...(share.askEveryTime ? { askEveryTime: true as const } : {}),
        });
        if (shareVerdict.status !== "allowed") {
          await recordAuditEvent(auditStore, {
            eventType: "mcp.call_rejected",
            targetType: "mcp_tool",
            targetId: input.ref,
            ...(input.initiator ? { initiator: input.initiator } : {}),
            payload: {
              ...decided,
              decision: { ...decided.decision, carriedOut: false },
              refusal:
                shareVerdict.status === "pending"
                  ? "private_share_pending"
                  : "private_share_denied",
            },
          });
          // A pending share outside any run that can wait says so and sends nothing.
          if (shareVerdict.status === "pending" && currentApprovalContext())
            throw shareVerdict.suspension;
          throw new PluginRefusedError(shareVerdict.message, null);
        }
        personAnswered = shareVerdict.byPerson === true;
        // Only for a send asked about every time, whose answer is never a saved "Always allow".
        answeredByCard = personAnswered && share.askEveryTime === true;
      }

      /*
       * A SHARED ACCOUNT ANSWERS TO WHOEVER CAN STEER THE BOT, and that is checked on every call.
       *
       * The grant says this Bot may use the app; it says nothing about who may reach the Bot. A
       * Shared app acts as one team account for everyone, so a Bot opened to more people than an
       * administrator approved would hand that account to all of them. The gate decides that here,
       * at call time, so an audience widened a moment ago is caught on its next call. With no gate
       * wired there is nothing that can answer the question, and the call is refused rather than
       * assumed safe.
       */
      /*
       * DECIDED ON, AND KEYED BY, THE APP'S ANSWERING ROW — never the dialled one. A duplicate row
       * at a Shared app's url saying `personal` must not take the call round this gate, and an
       * approval is a fact about the app, so it is asked for under the app's id whichever row the
       * grant happens to name. `gatedMode` then travels to {@link connectionTokenFor}, which
       * refuses if the account it resolves is not the one this gate was decided about.
       */
      const gatedMode: AccountMode | null =
        access.credential !== "brokered"
          ? null
          : app?.accountMode === "shared"
            ? "shared"
            : "personal";
      if (gatedMode === "shared" && app) {
        const verdict = options.sharedUse
          ? await options.sharedUse({
              botId: input.botId,
              serverId: app.id,
              title: row.title,
              actorId: input.actorId,
              ...(input.initiator ? { initiator: input.initiator } : {}),
            })
          : {
              allowed: false as const,
              message: `${row.title} is shared, and OpenBot can't check who may use it, so it wasn't called.`,
            };
        if (!verdict.allowed) {
          await recordAuditEvent(auditStore, {
            eventType: "mcp.call_rejected",
            targetType: "mcp_tool",
            targetId: input.ref,
            ...(input.initiator ? { initiator: input.initiator } : {}),
            payload: {
              ...decided,
              decision: { ...decided.decision, carriedOut: false },
              refusal: verdict.refusal ?? "shared_audience",
            },
          });
          throw new PluginRefusedError(verdict.message, null);
        }
      }

      /*
       * A SETTING IS CHANGED ONLY IN A CONVERSATION WITH THE PERSON (docs/design/settings-in-chat.md,
       * 8.9). Refused here, before the gate, so no card is opened for a routine's, a trigger's, a
       * check-in's, a forward hop's or any other run the person is not in: there is then nothing to
       * answer later, and nothing is recorded as a change. Read off the transport the row resolved to,
       * like `changesSetting` below, so it covers every setting on the list, now and later, and never
       * the name of one. The person's own turn goes on to the gate and is asked, as before.
       */
      const settingRefusal =
        effect === "write" && access.transport === "builtin-settings"
          ? settingChangeRefusal({
              context: approvalContext,
              callInitiator: input.initiator,
              botId: input.botId,
              actorId: input.actorId,
              encryptionKey: options.encryptionKey,
            })
          : null;
      if (settingRefusal) {
        await recordAuditEvent(auditStore, {
          eventType: "mcp.call_rejected",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          payload: {
            ...decided,
            decision: { ...decided.decision, carriedOut: false },
            refusal: "setting_change_outside_own_turn",
            why: settingRefusal.why,
          },
        });
        throw new PluginRefusedError(settingRefusal.message, null);
      }

      /*
       * A MAILBOX IS ORGANISED ONLY BY A CALL THAT CAN BE CARRIED OUT (docs/design/mail-organise.md).
       * The two Gmail connections' tools that label, archive and mark mail are read once here, before the
       * gate, so the person is never asked about a call the tool would refuse (Trash or Spam as a label,
       * a hundred and one messages, a field that says "everything a search matches"). Read off the
       * transport the row resolved to and the tool's name together, and the refusal is a sentence written
       * in `mail-organise.ts` that quotes nothing it was handed. The person's card is drawn from the
       * messages this server reads for it, further down, and not from anything a Bot said about them.
       */
      const organises =
        (access.transport === "google-imap" ||
          access.transport === "google-workspace-rest") &&
        isOrganiseTool(toolName);
      /*
       * Mail rules (docs/design/mail-rules.md): the three tools that keep a standing rule are written by
       * the same reading before the gate, on the same two transports, and are asked about as changes to
       * the mailbox. They are carried out by this store, not by the vendor: see `ruleCall` below.
       */
      const mailRule =
        (access.transport === "google-imap" ||
          access.transport === "google-workspace-rest") &&
        isMailRuleTool(toolName);
      const organiseRefused = organises
        ? organiseRefusal(toolName, vendorArgs)
        : mailRule
          ? mailRuleRefusal(toolName, vendorArgs)
          : null;
      if (organiseRefused) {
        await recordAuditEvent(auditStore, {
          eventType: "mcp.call_rejected",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          payload: {
            ...decided,
            decision: { ...decided.decision, carriedOut: false },
            refusal: "mail_organise_call_invalid",
          },
        });
        throw new PluginRefusedError(organiseRefused, null);
      }
      // How the card learns which messages a call names, from the transport that will carry it out. A
      // test that stands in for the vendor stands in for this too, or none is read at all.
      const describeVendor = organises
        ? (options.describeVendor ??
          (injectedVendor
            ? undefined
            : transportFor(access.transport).describeCall))
        : undefined;

      /*
       * mail-organise: for the four writes that change a mailbox, the person's own typed words of this
       * live turn, the same reading D27 uses (typed-recipients.ts), and nothing else. The gate judges
       * whether they asked for the change against exactly this text. Null when none can be traced
       * (a routine, a check-in, a remote or voice turn, a paste, an attachment, a hand-off that is not
       * one hop from the person): the person is then asked.
       */
      const organisesNow =
        effect === "write" &&
        ((organises && isOrganiseWrite(toolName)) ||
          (mailRule && isMailRuleWrite(toolName)));
      let typedRequest: string | null = null;
      if (organisesNow) {
        const context = currentApprovalContext();
        typedRequest = typedRequestByPerson({
          messages: context?.messages,
          runInitiator: context?.initiator,
          callInitiator: input.initiator,
        });
        if (
          typedRequest === null &&
          options.handedRequest !== undefined &&
          context?.initiator?.kind === "handoff"
        ) {
          const handedOn = await options
            .handedRequest({
              assertion: (
                context.forwardedProps as
                  | { openbotRun?: unknown }
                  | null
                  | undefined
              )?.openbotRun,
              botId: input.botId,
              actorId: input.actorId,
            })
            .catch(() => null);
          typedRequest = typedRequestInHandedRequest({
            request: handedOn?.message ?? null,
            runInitiator: context.initiator,
            callInitiator: input.initiator,
          });
        }
      }
      // D81: a Routines write with an argument the tool does not declare is refused before any card exists.
      if (effect === "write" && access.transport === "builtin-routines") {
        const extra = undeclaredArguments(toolName, vendorArgs);
        if (extra.length > 0) {
          await recordAuditEvent(auditStore, {
            eventType: "mcp.call_rejected",
            targetType: "mcp_tool",
            targetId: input.ref,
            ...(input.initiator ? { initiator: input.initiator } : {}),
            payload: {
              ...decided,
              decision: { ...decided.decision, carriedOut: false },
              refusal: "routines_call_undeclared_arguments",
            },
          });
          throw new PluginRefusedError(
            undeclaredArgumentsSentence(toolName, extra),
            null,
          );
        }
      }
      /** A call the approval gate or the person turned away, as this surface's other refusals read. */
      const refusedRow = (refusal: string, reason: string) => ({
        eventType: "mcp.call_rejected" as const,
        targetType: "mcp_tool",
        targetId: input.ref,
        ...(input.initiator ? { initiator: input.initiator } : {}),
        payload: {
          ...decided,
          decision: { ...decided.decision, carriedOut: false },
          refusal,
          reason,
        },
      });
      const approval = await options
        .approvalGate?.({
          ...gated,
          continuation: currentApprovalContext(),
          // Asked once: the share check just put this exact send in front of the person.
          ...(personAnswered ? { personAnswered } : {}),
          /*
           * D35 (freeduet/always-ask.ts): what the gate cannot read from the call. The signed run's
           * initiator, for a call made with no approval context (the callback door); whether this is a
           * write on the Routines connector, which is read off the transport the row resolved to and
           * never off a name or an argument; and whether the person just answered this send's own card.
           */
          ...(input.initiator ? { initiator: input.initiator } : {}),
          ...(effect === "write" && access.transport === "builtin-routines"
            ? { configuresAutomation: true as const }
            : {}),
          // settings-in-chat (slice 1): a write on the Settings connector changes a setting from chat.
          ...(effect === "write" && access.transport === "builtin-settings"
            ? { changesSetting: true as const }
            : {}),
          // mail-organise: a write that changes a mailbox, judged against the person's typed words only.
          ...(organisesNow
            ? {
                organisesMailbox: { request: typedRequest },
              }
            : {}),
          ...(answeredByCard ? { answeredByCard: true as const } : {}),
          /*
           * D432: the app's own mark, off the stored tool and never off the call. Not read on an Arcade
           * row: its listing stores `destructive` for an action Arcade said nothing about
           * (`plugins/arcade.ts`, `classify`), so there the column does not say the app marked it, and
           * every unannotated write would ask (docs/M1_PLAN.md section 363).
           */
          ...(advertised[0]?.destructive && access.transport !== "arcade"
            ? { destructive: true as const }
            : {}),
          // Which messages the call names, as this server reads them, run only if the person is to be asked.
          ...(describeVendor && isOrganiseMessageTool(toolName)
            ? {
                describe: async () => {
                  const { token, vendorUserId } = await connectionTokenFor(
                    row,
                    entry,
                    input.credentialActorId ?? input.actorId,
                    access,
                    gatedMode,
                  );
                  return describeVendor(
                    {
                      url: effectiveUrl(row, entry),
                      token,
                      tokenHeader: tokenHeaderFor(entry),
                      actorId:
                        vendorUserId ??
                        input.credentialActorId ??
                        input.actorId,
                      botId: input.botId,
                    },
                    advertised[0]?.vendorName ?? toolName,
                    vendorArgs,
                  );
                },
              }
            : {}),
          declined: refusedRow("person_declined", DECLINED_BY_PERSON),
        })
        ?.catch(async (error: unknown) => {
          /*
           * Turned away at the gate: an equivalent call the person denied earlier in this conversation,
           * or one already waiting for them. On the trail like any other refusal (D212). A call that has
           * to come again through a conversation, and the same call answered already, refuse nothing new.
           */
          if (
            error instanceof ApprovalRefusedError &&
            !(error instanceof ApprovalNeedsConversationError) &&
            !(error instanceof ApprovalAlreadyAnsweredError)
          )
            await recordAuditEvent(
              auditStore,
              refusedRow("approval", withoutStatement(error)),
            );
          throw error;
        });
      if (approval && "replay" in approval)
        return approval.replay as { text: string; isError: boolean };

      /*
       * The email the person's request sent is spent here, after every gate has let it through and
       * just before it goes, so a send that was held for any reason is not counted as sent.
       */
      if (requestKey !== null && !spendRequest(requestKey))
        throw await repeatRefusal(spentRequests.get(requestKey) ?? "tried");

      /*
       * Attempt first, record second.
       *
       * The row now says what HAPPENED rather than what was permitted. It used to be written here,
       * before the two lines below, which meant a call that died at the vendor left `call_succeeded`
       * behind it — and a per-person connector fails at exactly these two lines: no connection for
       * the asker, a refresh token the vendor no longer accepts, an API not enabled for the project.
       * Every one of those was invisible, and worse than invisible, because the trail asserted the
       * opposite.
       *
       * `isError` counts as a failure. A vendor that answers the protocol correctly to say the tool
       * itself failed has not completed the call, and a reader counting successes should not be told
       * it did.
       */
      let reachedVendor = false;
      try {
        const { token, vendorUserId } = await connectionTokenFor(
          row,
          entry,
          input.credentialActorId ?? input.actorId,
          access,
          gatedMode,
        );
        // A mail rule is kept by this store: the vendor is never asked, whatever stands in for it.
        const ruleCall = mailRule
          ? async (
              _connection: unknown,
              _name: string,
              ruleArgs: Record<string, unknown>,
            ): Promise<McpCallResult> => ({
              ...(await rules.handleRuleTool({
                serverId,
                toolName,
                args: ruleArgs,
                userId: input.credentialActorId ?? input.actorId,
                ...(input.initiator ? { initiator: input.initiator } : {}),
              })),
              truncated: false,
            })
          : null;
        const vendor =
          ruleCall ?? injectedVendor ?? transportFor(access.transport).callTool;
        // From the next line the vendor may hold the email, whatever it answers or fails to.
        reachedVendor = true;
        const result = await vendor(
          {
            url: effectiveUrl(row, entry),
            token,
            tokenHeader: tokenHeaderFor(entry),
            actorId: vendorUserId ?? input.credentialActorId ?? input.actorId,
            botId: input.botId,
            /*
             * D373: the conversation this call was asked in, for a routine made "here". From the run's
             * approval context, which the pending action stored when its card was made and which the
             * approved call runs inside, so a decision in a later request still names the asking
             * conversation. Only the Routines connector is told; never from the model's arguments.
             */
            ...(access.transport === "builtin-routines"
              ? (() => {
                  const threadId = currentApprovalContext()?.threadId;
                  return threadId ? { threadId } : {};
                })()
              : {}),
          },
          /*
           * THE NAME THE VENDOR KNOWS, WHICH IS THE ONLY ONE IT WILL ANSWER TO. `toolName` is this
           * deployment's half of the ref and is what the model was offered; Arcade is called by the
           * qualified name its listing gave. They are the same string for every other transport,
           * which is what the fallback records rather than papers over — see
           * {@link mcpTools.vendorName}.
           *
           * FALLING BACK TO `toolName` RATHER THAN REFUSING, because a row this read did not find
           * is not an unknown action: `classifyTool` above is built to decide on an app whose
           * listing predates its catalogue entry, and the call goes on to the vendor to be judged
           * there. The fallback is reached only for an action with no recorded row at all, and for
           * those two names were never distinct.
           */
          advertised[0]?.vendorName ?? toolName,
          vendorArgs,
        );
        // The vendor answered and reported nothing wrong: the email went, and a repeat is told so.
        if (requestKey !== null && !result.isError && !result.accountGone)
          spentRequests.set(requestKey, "sent");
        await recordAuditEvent(auditStore, {
          eventType: result.isError ? "mcp.call_failed" : "mcp.call_succeeded",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          /*
           * The vendor's own words, when it is reporting a failure.
           *
           * Only on the failure branch, and this is the whole point of the distinction. A successful
           * result is somebody's data — a file listing, a document — and it has no business in an
           * audit row that an administrator can read. An `isError` result is a message written for
           * whoever operates this deployment, and it is the most useful sentence available: Google
           * refuses the Drive MCP server with "The caller does not have permission", which named the
           * problem after a generic message had already cost a round of probing.
           *
           * Capped, because the failure branch is not a promise about length.
           */
          payload: result.isError
            ? {
                ...decided,
                ...(askedByRequest ? { approvedBy: "person_request" } : {}),
                failure:
                  result.text.slice(0, 400) || "the tool reported an error",
              }
            : askedByRequest
              ? { ...decided, approvedBy: "person_request" }
              : decided,
        });
        const answer = { text: result.text, isError: result.isError };
        await approval?.complete(answer);
        /*
         * The one answer that leaves this block without returning: see below the catch. Thrown
         * from in here, the catch would write a second `mcp.call_failed` row about the same call.
         */
        if (!result.accountGone) return answer;
      } catch (error) {
        /*
         * An email that never reached the vendor (no connection, a token that could not be had) did
         * not go, so it is not spent: the same email may be tried again in this request. One that did
         * reach it stays spent, `tried`, because what the vendor did with it is not known.
         */
        if (requestKey !== null && !reachedVendor)
          spentRequests.delete(requestKey);
        /*
         * Recorded, then rethrown unchanged. The caller's behaviour is unaffected — what changes is
         * that the failure now exists in the trail, which is where somebody asking "is this connector
         * working" looks. The vendor's own sentence is kept, since for a 403 that is the sentence
         * naming which API is not enabled.
         *
         * Capped like the `isError` branch above, and for the same reason: parts of this sentence
         * came from the vendor, and a failure is not a promise about length.
         */
        await recordAuditEvent(auditStore, {
          eventType: "mcp.call_failed",
          targetType: "mcp_tool",
          targetId: input.ref,
          ...(input.initiator ? { initiator: input.initiator } : {}),
          payload: {
            ...decided,
            /*
             * Asked through {@link withoutStatement}, because not every throw in this block is a
             * vendor's sentence.
             *
             * The vendor's own words are what this field is for and are kept. But every query on
             * the way here throws a `DrizzleQueryError` whose message is our statement and its
             * bound values — credential ids, user ids, server ids — and `audit_events` is read by
             * an operator and exported. A dump in the row that records a failed call is the same
             * disclosure the tool-list replace was fixed for, in the trail rather than on a page.
             */
            failure: (error instanceof Error
              ? withoutStatement(error)
              : String(error)
            ).slice(0, 400),
          },
        });
        throw error;
      }
      /*
       * THE ACCOUNT IS GONE AT THE VENDOR, AND THE PERSON CAN PUT IT BACK FROM WHERE THEY ARE. The
       * only way here: every other answer returned inside the block and every throw left the catch.
       *
       * Recorded above as the failure it is, with the vendor's condition in the trail. Handed on as
       * a refusal carrying an app card rather than as the vendor's error, because nothing on this
       * deployment's rows knows the account is gone — the app reads as ready on every screen — and
       * the card is the one place the person is told, with Reconnect beside it. A Shared app's
       * account is the deployment's, so there the card says an administrator has to reconnect it.
       *
       * AND THE ROW GOES, as it does when a confirm hears the same no from the vendor: the row is
       * only the vendor's last answer, and one that outlived the account would go on reading
       * `ready` on every screen — `show_app_access` telling the model to use the app straight after
       * this card — and would make the connect route refuse a fresh connection until somebody
       * found Disconnect. Deleted, the app reads not connected for the person, or the team account
       * not connected for everybody, which is the truth and the state whose button fixes it. Like
       * the confirm's, the delete files no trail entry: nobody disconnected anything here.
       */
      if (access.credential === "brokered" && access.toolkit)
        await database
          .delete(brokeredConnections)
          .where(
            gatedMode === "shared"
              ? and(
                  eq(brokeredConnections.provider, brokerProvider),
                  eq(brokeredConnections.app, access.toolkit),
                  eq(brokeredConnections.holder, "deployment"),
                )
              : and(
                  eq(brokeredConnections.provider, brokerProvider),
                  eq(brokeredConnections.app, access.toolkit),
                  eq(brokeredConnections.holder, "person"),
                  eq(
                    brokeredConnections.userId,
                    input.credentialActorId ?? input.actorId,
                  ),
                ),
          );
      throw new PluginRefusedError(
        connectAppRefusal({
          serverId: row.id,
          title: row.title,
          message:
            gatedMode === "shared"
              ? `The shared ${row.title} account is no longer connected, so this wasn't done. Ask an admin to reconnect it.`
              : `Your ${row.title} account is no longer connected, so this wasn't done. Reconnect it and ask again.`,
          reason: gatedMode === "shared" ? "shared" : "reconnect",
          at: new Date().toISOString(),
        }),
        null,
      );
    },
  };
}
