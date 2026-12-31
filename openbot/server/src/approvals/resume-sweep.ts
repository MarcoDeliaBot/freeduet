import { type OfferedFile, readOfferedFile } from "@openbot/shared/member-file";
import type { ApprovalContinuation } from "@openbot/toolkit/continuation";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import type { TurnRunner } from "@openbot/toolkit/run-turn";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { headlessTurnRefusal } from "../admin/controls";
import {
  MAX_OFFERS_PER_HOP,
  OFFER_FILE_NAMES,
} from "../agents/handoff-delivery";
import {
  createEvidenceRecorder,
  type HopEvidence,
} from "../agents/handoff-evidence";
import { isBotPaused } from "../agents/lifecycle";
import type { AgentActor } from "../agents/profile-types";
import { PERSON_INITIATOR } from "../audit";
import type { GroupConversations } from "../channels/group";
import type { ChannelStore } from "../channels/routes";
import type { Database } from "../db/client";
import {
  intelligenceChannelMappings,
  responsibilityRuns,
  routineRuns,
} from "../db/schema";
import type { DeliveryScope } from "../delivery/types";
import { PRIVATE_SHARE_TOOL_REF } from "../proactive/private-share";
import { recordTaskContinuation } from "../proactive/store";
import type { ResponsibilityStore } from "../responsibilities/types";
import { DEFAULT_MAX_ATTEMPTS, type WorkQueue } from "../work/queue";
import { guardedSnapshot } from "./resume-input-guard";
import type { ApprovalResumeDependencies, ApprovalService } from "./service";

/** D227: what an approved action's request is answered with when the person paused the work before it ran. */
export const PAUSED_BEFORE_RUN_REFUSAL =
  "Not done: the person paused the work before this ran. Ask the person again if it is still needed.";

/**
 * Asked before an approved action is carried out: with Use Bots off, or the Bot's model off the allowlist, or (D227) with
 * the person's work paused (all of it with "Take back control", or this Bot alone), nothing is carried out. The refusal is
 * final: the request is finished, so lifting the pause later does not run it silently; the person asks again.
 */
export async function approvalResumeRefusal(action: {
  actorId: string;
  botId: string;
}): Promise<string | null> {
  const controls = await headlessTurnRefusal({
    ownerUserId: action.actorId,
    agentId: action.botId,
  });
  if (controls) return controls;
  return (await isBotPaused(action.actorId, action.botId))
    ? PAUSED_BEFORE_RUN_REFUSAL
    : null;
}

/**
 * One pass of the approval resume loop: claim a decided approval, carry it out, and pick the waiting
 * turn back up — a responsibility run, a group conversation or a routine run — then tell the channel.
 *
 * Moved out of index.ts verbatim. `notify` is taken as a function because index.ts assigns delivery
 * after this loop is created: the loop reads it when it runs, never when it is built.
 */
export function createApprovalResumeTick(deps: {
  approvalQueue: WorkQueue;
  approvalOwner: string;
  approvalService: ApprovalService;
  executeApprovedAction: ApprovalResumeDependencies["execute"];
  database: Database;
  responsibilityStore: ResponsibilityStore;
  groupConversations: Pick<GroupConversations, "continueWaiting">;
  approvalContinuationRunner: TurnRunner;
  channelStore: ChannelStore;
  actorFor: (ownerUserId: string) => Promise<AgentActor>;
  /**
   * D48: sends the answer of a member run that stopped on a card inside a hand-off back to the Bot
   * that asked (`agents/handoff-resume.ts`). Absent where there are no hand-offs; true when it was one.
   */
  relayHop?: (input: {
    snapshot: ApprovalContinuation;
    approvalId: string;
    answer: string;
    /** D178: files the member offered in the resumed run, by the exact tool names of D177. */
    files?: readonly OfferedFile[];
    /** D426: what the resumed run showed happened, for the record of a hand-off's answer. */
    evidence?: HopEvidence;
    /** D453: it stopped again on another card. */
    stoppedOnCard?: boolean;
  }) => Promise<boolean>;
  /** D176: true when the saved call was a forward hop's (`agents/handoff-resume.ts`). */
  forwardHop?: (snapshot: ApprovalContinuation) => Promise<boolean>;
  notify: (
    scope: DeliveryScope,
    input: { id: string; text: string; kind: "reply" },
  ) => Promise<void>;
}): () => Promise<void> {
  const {
    approvalQueue,
    approvalOwner,
    approvalService,
    executeApprovedAction,
    database,
    responsibilityStore,
    groupConversations,
    approvalContinuationRunner,
    channelStore,
    actorFor,
  } = deps;
  return async () => {
    try {
      const [item] = await approvalQueue.claim({
        kind: "approval.resume",
        owner: approvalOwner,
        leaseMs: 15 * 60_000,
        limit: 1,
      });
      if (!item) return;
      // Set once the item is understood, so its last failed try can still tell the Bot.
      let abandon: ((reason: string) => Promise<void>) | undefined;
      try {
        const input = z
          .object({
            ownerUserId: z.string().min(1),
            approvalId: z.string().min(1),
          })
          .parse(item.payload);
        const resumeDependencies: ApprovalResumeDependencies = {
          // Asked before the action runs: with Use Bots off, or the Bot's model off the allowlist,
          // nothing is carried out and the refusal is final rather than retried.
          refusal: approvalResumeRefusal,
          validate: (action) =>
            approvalService.validateReentry(action, () =>
              executeApprovedAction(action),
            ),
          execute: executeApprovedAction,
          carriedOutByContinuation: (action) =>
            action.toolRef === PRIVATE_SHARE_TOOL_REF,
          continue: async ({
            continuation: savedSnapshot,
            result,
            messageId,
            approvalId,
            answered = [{ approvalId, result }],
          }) => {
            // D176: a resume is fed the run's own messages, within a size limit.
            const snapshot = guardedSnapshot(savedSnapshot, {
              forwardHop: (await deps.forwardHop?.(savedSnapshot)) ?? false,
            });
            // The run waits on the first decision its step stopped on, which need not be this one.
            const decided = answered.map((entry) => entry.approvalId);
            const waitingOn = sql<string>`${responsibilityRuns.waiting}->>'approvalId'`;
            const [waitingRun] = await database
              .select({ id: responsibilityRuns.id, approvalId: waitingOn })
              .from(responsibilityRuns)
              .where(
                and(
                  eq(responsibilityRuns.status, "waiting"),
                  inArray(waitingOn, decided),
                ),
              )
              .limit(1);
            if (waitingRun) {
              await responsibilityStore.resumeWaiting(
                input.ownerUserId,
                waitingRun.id,
                answered.find(
                  (entry) => entry.approvalId === waitingRun.approvalId,
                )?.result ?? result,
              );
              return;
            }
            const request = await approvalService.store.get(
              input.ownerUserId,
              approvalId,
            );
            const [source] = await database
              .select({ channelId: intelligenceChannelMappings.channelId })
              .from(intelligenceChannelMappings)
              .where(
                and(
                  eq(intelligenceChannelMappings.userId, input.ownerUserId),
                  eq(intelligenceChannelMappings.threadId, snapshot.threadId),
                ),
              )
              .limit(1);
            const routineWaitingOn = sql<string>`${routineRuns.waiting}->>'approvalId'`;
            /*
             * A started task waiting on a decision this continuation answers takes the reply as where
             * it now stands (proactive/store.ts). A task waits on the first decision its step stopped
             * on, which need not be the one decided last, so every decision answered is offered. The
             * fallback by conversation (a task whose question led here) is used only for a step of one
             * decision, where it cannot match the wrong task. Never thrown: the conversation has
             * already continued, and a retry here would carry the decision out twice.
             */
            const recordTask = async (
              replyText: string | null,
              stoppedOn?: { kind: string; id: string },
            ) => {
              for (const id of decided)
                await recordTaskContinuation(database, {
                  ownerUserId: input.ownerUserId,
                  approvalId: id,
                  channelId:
                    decided.length === 1 ? (source?.channelId ?? null) : null,
                  askedAt: request.createdAt,
                  replyText,
                  ...(stoppedOn ? { stoppedOn } : {}),
                }).catch((failure: unknown) =>
                  console.error(
                    JSON.stringify({
                      type: "started-task-continuation-error",
                      error:
                        failure instanceof Error
                          ? failure.name
                          : "UnknownError",
                      timestamp: new Date().toISOString(),
                    }),
                  ),
                );
            };
            /*
             * D48: a member that stopped on a card inside a hand-off runs on in the hop's scratch
             * thread, which nobody sees, so what it says now goes to the Bot that asked. Never thrown:
             * the decision is carried out and the member has run on, and a retry here would do both
             * again.
             */
            const relayHop = async (answer: string, stoppedOnCard?: true) => {
              await deps
                .relayHop?.({
                  snapshot,
                  approvalId,
                  answer,
                  // A refused or failed decision records no file (D178).
                  ...(result.error ? {} : { files: offered }),
                  evidence: evidence.collected(),
                  ...(stoppedOnCard ? { stoppedOnCard } : {}),
                })
                .catch((failure: unknown) =>
                  console.error(
                    JSON.stringify({
                      type: "hop-relay-error",
                      error:
                        failure instanceof Error
                          ? failure.name
                          : "UnknownError",
                      timestamp: new Date().toISOString(),
                    }),
                  ),
                );
            };
            // D178: `offer_file` results of the resumed run, read from its own events by call name.
            const offered: OfferedFile[] = [];
            // D426: the same results, and the approved action itself, whose answer may have been lost.
            const evidence = createEvidenceRecorder();
            if (result.error) evidence.uncertainAction(result.error);
            const onToolResult = (done: { name: string; content: string }) => {
              evidence.result(done.name, done.content);
              if (!OFFER_FILE_NAMES.has(done.name)) return;
              const file = readOfferedFile(done.content);
              if (
                file &&
                offered.length < MAX_OFFERS_PER_HOP &&
                !offered.some((each) => each.path === file.path)
              )
                offered.push(file);
            };
            // A group turn's approval also writes the resumed reply into the shared transcript.
            let outcome: { replyText: string };
            try {
              outcome = await groupConversations.continueWaiting(
                approvalId,
                () =>
                  approvalContinuationRunner({
                    ownerUserId: input.ownerUserId,
                    routineId: "approval",
                    agentId: request.action.botId,
                    threadId: snapshot.threadId,
                    instruction: "",
                    initiator: snapshot.initiator ?? PERSON_INITIATOR,
                    continuation: { snapshot, result, messageId },
                    ...(deps.relayHop ? { onToolResult } : {}),
                  }),
              );
            } catch (error) {
              /*
               * Carried on, then stopped on another decision only the person can make: the
               * conversation now waits on that one, as a routine's does. This decision is done.
               * Thrown, it was retried, and every retry carried the turn on again from here,
               * repeating what it had already done before it stopped: the same email to Sam,
               * twelve times. (Found and fixed the same way by builder C on #37.)
               */
              if (!(error instanceof HeadlessToolSuspension)) throw error;
              await relayHop(
                `It stopped again on another card that only the person can decide (${error.message}). Tell the person to open Tasks, Needs input.`,
                true,
              );
              // A routine run waiting on this decision now waits on the next one.
              await database
                .update(routineRuns)
                .set({ waiting: error.waiting })
                .where(
                  and(
                    eq(routineRuns.status, "waiting"),
                    inArray(routineWaitingOn, decided),
                  ),
                );
              await recordTask(
                null,
                error.waiting.requestId
                  ? { kind: error.waiting.kind, id: error.waiting.requestId }
                  : undefined,
              );
              return;
            }
            await recordTask(outcome.replyText);
            await relayHop(
              outcome.replyText ||
                (result.error
                  ? `The action was not carried out: ${result.error}`
                  : "The action the person allowed was carried out."),
            );
            if (source && outcome.replyText)
              await channelStore.recordActivity(
                await actorFor(input.ownerUserId),
                source.channelId,
                {
                  text: outcome.replyText,
                  agentId: request.action.botId,
                  at: new Date(),
                },
                { id: messageId },
              );
            // A decision made in Slack, SMS or the phone gets its result back there too.
            if (source && outcome.replyText)
              await deps.notify(
                {
                  ownerUserId: input.ownerUserId,
                  channelId: source.channelId,
                  agentId: request.action.botId,
                  threadId: snapshot.threadId,
                },
                { id: messageId, text: outcome.replyText, kind: "reply" },
              );
            await database
              .update(routineRuns)
              .set({
                status: "succeeded",
                finishedAt: new Date(),
                error: null,
                waiting: null,
              })
              .where(
                and(
                  eq(routineRuns.status, "waiting"),
                  inArray(routineWaitingOn, decided),
                ),
              );
          },
        };
        abandon = (reason) =>
          approvalService.abandon(
            input.ownerUserId,
            input.approvalId,
            reason,
            resumeDependencies,
          );
        await approvalService.resume(
          input.ownerUserId,
          input.approvalId,
          resumeDependencies,
        );
        if (
          !(await approvalQueue.finish({
            kind: item.kind,
            key: item.key,
            owner: approvalOwner,
          }))
        )
          throw new Error(
            "The approval work lease was lost before completion.",
          );
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        // The queue will not hand this item out again, so the conversation hears now or never.
        if (abandon && item.attempts >= DEFAULT_MAX_ATTEMPTS) {
          try {
            await abandon(reason);
            await approvalQueue.finish({
              kind: item.kind,
              key: item.key,
              owner: approvalOwner,
            });
            return;
          } catch (failure) {
            console.error(
              JSON.stringify({
                type: "approval-abandon-error",
                error:
                  failure instanceof Error ? failure.message : String(failure),
                timestamp: new Date().toISOString(),
              }),
            );
          }
        }
        await approvalQueue.release({
          kind: item.kind,
          key: item.key,
          owner: approvalOwner,
          delayMs: 10_000,
          reason,
        });
        throw error;
      }
    } catch (error) {
      console.error(
        JSON.stringify({
          type: "approval-resume-error",
          error: error instanceof Error ? error.message : String(error),
          timestamp: new Date().toISOString(),
        }),
      );
    }
  };
}
