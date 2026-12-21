import { isDeepStrictEqual } from "node:util";
import { and, eq, sql } from "drizzle-orm";
import type { HeadlessTool } from "@openbot/toolkit/headless-tools";
import type { IntelligenceLike } from "@openbot/toolkit/run-turn";
import { type RunAssertion, readRunAssertion } from "../agents/callback-token";
import type { AgentProfileStore } from "../agents/profile-store";
import type { AgentActor } from "../agents/profile-types";
import { type AuditInitiator, PERSON_INITIATOR } from "../audit";
import type { DeploymentConfig } from "../config";
import type { Database } from "../db/client";
import { approvalRequests } from "../db/schema";
import type { DeliveryScope } from "../delivery/types";
import type { FullAccess } from "../freeduet/full-access";
import type { RoutineAutonomy } from "../freeduet/routine-autonomy";
import { englishName } from "../freeduet/person-language";
import { readLanguageChoice } from "../freeduet/person-language-choice";
import type { ConversationMessage } from "../plugins/typed-recipients";
import type { ReviewModel } from "./policy";
import { createApprovalQuestions, type PersonQuestion } from "./questions";
import { ALREADY_WAITING, createApprovalService } from "./service";
import { ApprovalRefusedError, type ApprovalStore } from "./types";

/**
 * The deployment's approval service: the stored approvals, told the person's channel when one
 * opens; the question store; and a computer tool resumed only when its call is really saved in the
 * conversation it claims to come from.
 *
 * Moved out of index.ts verbatim. `notify` is taken as a function because delivery is assigned after
 * this is created, and a notice reads it when an approval opens, never when this is built.
 */
export function createServerApprovalService(deps: {
  storedApprovals: ApprovalStore;
  config: Pick<DeploymentConfig, "keyEncryptionKey" | "personLanguage">;
  sourceForCoordinationRun: (
    run: RunAssertion,
  ) => Promise<{ channelId: string; botId: string } | null>;
  agentProfileStore: AgentProfileStore;
  actorFor: (ownerUserId: string) => Promise<AgentActor>;
  database: Database;
  authoriseQuestion: (question: PersonQuestion) => Promise<void>;
  routineIntelligence: Pick<IntelligenceLike, "getThreadMessages">;
  approvalComputerTools: (
    ownerUserId: string,
    agentId: string,
    initiator: AuditInitiator,
  ) => Promise<HeadlessTool[]>;
  review: ReviewModel;
  /** FreeDuet: the Full access setting (docs/FULL_ACCESS.md). */
  fullAccess?: FullAccess;
  /** FreeDuet, D408: "Act without asking" for one routine or trigger (docs/design/routine-autonomy.md). */
  routineAutonomy?: RoutineAutonomy;
  /** D317: the person's message a hop was made from (the loader D27 and Full access use). */
  handedRequest?: (input: {
    assertion: unknown;
    botId: string;
    actorId: string;
  }) => Promise<{ threadId: string; message: ConversationMessage } | null>;
  notify: (
    scope: DeliveryScope,
    input: { id: string; kind: "approval"; requestId: string; text: string },
  ) => Promise<void>;
}) {
  const {
    storedApprovals,
    config,
    sourceForCoordinationRun,
    agentProfileStore,
    actorFor,
    database,
    authoriseQuestion,
    routineIntelligence,
    approvalComputerTools,
  } = deps;
  return createApprovalService(
    {
      ...storedApprovals,
      open: async (action) => {
        const forwarded = action.continuation?.forwardedProps;
        const signed =
          forwarded &&
          typeof forwarded === "object" &&
          "openbotRun" in forwarded
            ? readRunAssertion(forwarded.openbotRun, config.keyEncryptionKey)
            : null;
        /*
         * D48: a call raised inside a hand-off's run is asked about in the conversation that asked
         * (the signed run names it), and the same member asking the same thing again from a later
         * hand-off of that conversation is not asked about twice. Each hop runs in a scratch thread
         * of its own, so the gate's own check by thread never saw the earlier card. The member is
         * told one is already waiting, exactly as for a retry inside one run. Only an OPEN card
         * counts: once it is decided, asking again is a new request.
         */
        const hop =
          signed?.handoff &&
          signed.threadId &&
          signed.actorId === action.actorId &&
          signed.botId === action.botId
            ? signed
            : null;
        if (hop && action.equivalence) {
          const [earlier] = await database
            .select({ id: approvalRequests.id })
            .from(approvalRequests)
            .where(
              and(
                eq(approvalRequests.ownerUserId, action.actorId),
                eq(approvalRequests.status, "pending"),
                sql`${approvalRequests.action}->>'askedIn' = ${hop.threadId}`,
                sql`${approvalRequests.action}->>'equivalence' = ${action.equivalence}`,
                sql`not (${approvalRequests.runId} = ${action.runId} and ${approvalRequests.toolCallId} = ${action.toolCallId})`,
              ),
            )
            .limit(1);
          if (earlier) throw new ApprovalRefusedError(ALREADY_WAITING);
        }
        const request = await storedApprovals.open(
          hop ? { ...action, askedIn: hop.threadId } : action,
        );
        if (request.status === "pending") {
          const run =
            signed &&
            signed.actorId === action.actorId &&
            signed.botId === action.botId
              ? signed
              : {
                  actorId: action.actorId,
                  botId: action.botId,
                  runId: action.runId,
                  threadId: action.threadId,
                  depth: 0,
                };
          const source = await sourceForCoordinationRun(run);
          const botName = source
            ? ((
                await agentProfileStore
                  .get(await actorFor(action.actorId), action.botId)
                  .catch(() => null)
              )?.name ?? action.botId)
            : action.botId;
          if (source && run.threadId)
            await deps.notify(
              {
                ownerUserId: action.actorId,
                channelId: source.channelId,
                agentId: source.botId,
                threadId: run.threadId,
              },
              {
                id: request.id,
                kind: "approval",
                requestId: request.id,
                text: `${botName} asks for approval to use ${action.toolRef}. Open the Bot's page in OpenBot to review this action.`,
              },
            );
        }
        return request;
      },
    },
    createApprovalQuestions(database, authoriseQuestion),
    async (ownerUserId, botId, snapshot) => {
      const source = await sourceForCoordinationRun({
        actorId: ownerUserId,
        botId,
        threadId: snapshot.threadId,
        runId: snapshot.runId,
        depth: 0,
        initiator: PERSON_INITIATOR,
      });
      if (!source)
        throw new ApprovalRefusedError(
          "That conversation is no longer available to this Bot and person.",
        );
      // Intelligence saves a streaming run's messages a moment behind the stream, and the browser runs
      // the tool as soon as the call arrives. A call that is not saved yet is waited for briefly; one
      // that never appears is refused below.
      let history = await routineIntelligence.getThreadMessages({
        threadId: snapshot.threadId,
        userId: ownerUserId,
      });
      const findCall = () =>
        history.messages
          .flatMap((message) => message.toolCalls ?? [])
          .find((call) => call.id === snapshot.toolCallId);
      for (let attempt = 0; !findCall() && attempt < 10; attempt++) {
        await Bun.sleep(500);
        history = await routineIntelligence.getThreadMessages({
          threadId: snapshot.threadId,
          userId: ownerUserId,
        });
      }
      const canonicalCall = findCall();
      if (
        !canonicalCall ||
        canonicalCall.name !== snapshot.toolName ||
        !isDeepStrictEqual(JSON.parse(canonicalCall.args), snapshot.args) ||
        history.messages.some(
          (message) =>
            message.role === "tool" &&
            message.toolCallId === snapshot.toolCallId,
        )
      )
        throw new ApprovalRefusedError(
          "That unanswered tool call is not saved in this conversation.",
        );
      const tools = await approvalComputerTools(
        ownerUserId,
        botId,
        PERSON_INITIATOR,
      );
      const tool = tools.find(
        (tool) => tool.definition.name === snapshot.toolName,
      );
      if (!tool)
        throw new ApprovalRefusedError("That computer tool is not available.");
      return tool.execute(snapshot.args, {
        toolCallId: snapshot.toolCallId,
        signal: new AbortController().signal,
      });
    },
    {
      review: deps.review,
      ...(deps.fullAccess ? { fullAccess: deps.fullAccess } : {}),
      ...(deps.routineAutonomy
        ? { routineAutonomy: deps.routineAutonomy }
        : {}),
      ...(deps.handedRequest ? { handedRequest: deps.handedRequest } : {}),
      personLanguage: async (ownerUserId) => {
        const choice = await readLanguageChoice(database, ownerUserId);
        return choice
          ? { code: choice, name: englishName(choice) }
          : (config.personLanguage ?? null);
      },
    },
  );
}
