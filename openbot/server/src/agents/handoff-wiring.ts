import { randomUUID } from "node:crypto";
import { workOwner } from "@openbot/shared/work-owner";
import { eq } from "drizzle-orm";
import { type AuditStore, handoffInitiator } from "../audit";
import type { GroupConversations } from "../channels/group";
import type { ChannelStore } from "../channels/routes";
import type { ThreadIdentity } from "../channels/thread-identity";
import type { DeploymentConfig } from "../config";
import type { mountCopilotRuntime } from "../copilot";
import type { Database } from "../db/client";
import { intelligenceChannelMappings } from "../db/schema";
import { createNoteIndex } from "../freeduet/notebook";
import type { PassedQuestions } from "../freeduet/passed-question";
import { createRelayLostNotice } from "../freeduet/relay-lost-notice";
import { whiteboards } from "../freeduet/whiteboard";
import {
  createBoardPruner,
  hopsFromQueue,
  type PruneGateway,
} from "../freeduet/whiteboard-prune";
import { repeatAfterEach } from "../work/loop";
import {
  createWorkQueue,
  startWorkOfferedListener,
  type WorkOfferedListener,
} from "../work/queue";
import { HANDOFF_KIND } from "./handoff";
import { createContinuation } from "./handoff-continue";
import { createHandoffDelivery, type NotebookParts } from "./handoff-delivery";
import { createSkillUse } from "../freeduet/learned-skills/use";
import { createHandoffRunner } from "./handoff-runner";
import { signHandoffDeliveryRun } from "./handoff-signing";
import type { AgentActor } from "./profile-types";
import { serverTurnAdmission } from "./turn-admission";

/**
 * Handing work between Bots, started on this replica: the runner that claims hops, the delivery
 * that runs the addressed Bot, and the loop and queue wake-up that drive them.
 *
 * Moved out of index.ts verbatim. Returns the queue's wake-up listener, which index.ts holds so its
 * shutdown can give the connection back. Called only where handing work between Bots is on.
 */
export async function startHandoffDelivery(deps: {
  config: DeploymentConfig;
  database: Database;
  bootAuditStore: AuditStore;
  actorFor: (ownerUserId: string) => Promise<AgentActor>;
  copilotRuntime: ReturnType<typeof mountCopilotRuntime>;
  threadIdentity: ThreadIdentity;
  groupConversations: GroupConversations;
  channelStore: ChannelStore;
  /** The computer a relay turn gets (FreeDuet, D22); absent, no hop gets one. */
  toolsForTurn?: Parameters<typeof createHandoffDelivery>[0]["toolsForTurn"];
  /** D177: records the files a colleague offered in a forward hop; see `freeduet/handoff-files.ts`. */
  offeredFiles?: Parameters<typeof createHandoffDelivery>[0]["offeredFiles"];
  /** D479: records which conversation a forward hop's scratch thread works for. */
  hopThread?: Parameters<typeof createHandoffDelivery>[0]["hopThread"];
  /** D330: keeps what a colleague said in a forward hop, to be drawn in the conversation that asked. */
  colleagueSaid?: Parameters<typeof createHandoffDelivery>[0]["colleagueSaid"];
  /** D248: the computer's file calls, where a forward hop's whiteboard is kept as a checkpoint file. */
  whiteboardFiles?: Parameters<
    typeof createHandoffDelivery
  >[0]["whiteboardFiles"];
  /** D267: the same calls, for a member's notebook. */
  notebookFiles?: Parameters<typeof createHandoffDelivery>[0]["notebookFiles"];
  /** D269: the same calls, to clear whiteboard files that finished 30 days ago. */
  whiteboardPrune?: PruneGateway;
  /** D458: a colleague's question to Iris, and its way to the person (`freeduet/passed-question.ts`). */
  questions?: PassedQuestions;
}): Promise<WorkOfferedListener> {
  const {
    config,
    database,
    bootAuditStore,
    actorFor,
    copilotRuntime,
    threadIdentity,
    groupConversations,
    channelStore,
    toolsForTurn,
    offeredFiles,
    colleagueSaid,
    hopThread,
    whiteboardFiles,
    notebookFiles,
    whiteboardPrune,
    questions,
  } = deps;
  // D446: the notebook is the computer's file calls and the server's own copy of the notes, in this database. Typed,
  // so that one cannot be passed without the other.
  const notebook: NotebookParts = notebookFiles
    ? { notebookFiles, noteIndex: createNoteIndex(database) }
    : {};
  const runner = createHandoffRunner({
    queue: createWorkQueue(database),
    owner: workOwner("handoff"),
    auditStore: bootAuditStore,
    // D234: a colleague's answer may let the asking member go on while the person's request is open.
    continuation: createContinuation({ history: copilotRuntime.history }),
    ...(questions ? { questions } : {}),
    // D453: a relay that fails for good leaves one fixed line, and the conversation shows as unread.
    relayLost: createRelayLostNotice(database, {
      announce: async (input) => {
        await channelStore.recordActivity(
          await actorFor(input.actorId),
          input.channelId,
          { text: input.text, agentId: input.agentId, at: new Date() },
        );
      },
    }),
    /*
     * The signed statement of the run the addressed Bot is about to start, carrying how deep the
     * chain has gone. Minted here, where the key lives, and one deeper than the run that asked.
     */
    sign: (work, claim) =>
      signHandoffDeliveryRun(work, config.keyEncryptionKey, undefined, claim),
    delivery: createHandoffDelivery({
      admission: serverTurnAdmission,
      ...(questions ? { askIris: questions.toolFor } : {}),
      ...(toolsForTurn ? { toolsForTurn } : {}),
      ...(offeredFiles ? { offeredFiles } : {}),
      ...(colleagueSaid ? { colleagueSaid } : {}),
      ...(hopThread ? { hopThread } : {}),
      // D190: a forward hop gets the whiteboard tool; the route reads the same process-wide store.
      whiteboards,
      ...(whiteboardFiles ? { whiteboardFiles } : {}),
      ...notebook,
      // D455: built here from this database and this trail, so no caller can leave it out.
      learnedSkillFor: createSkillUse(database, bootAuditStore),
      ...(whiteboardPrune
        ? {
            whiteboardPruner: createBoardPruner({
              gateway: whiteboardPrune,
              hopsOf: hopsFromQueue(database),
            }),
          }
        : {}),
      /*
       * Built as the person, WITH THEIR ROLE. The desk resolved it to decide the hop was allowed; a
       * delivery that then rebuilt them as an ordinary user could not find the Bot the desk had just
       * agreed to, and the person was told it never answered.
       */
      agentFor: async ({ actorId, botId, fromBotId, initiator }) => {
        const actor = await actorFor(actorId).catch(() => null);
        if (!actor) {
          throw new Error(
            "who this is for could not be confirmed, so the Bot was not run",
          );
        }
        return copilotRuntime.agentFor({
          actor,
          botId,
          initiator: handoffInitiator(fromBotId, initiator),
        });
      },
      history: copilotRuntime.history,
      lock: copilotRuntime.threadLock,
      /*
       * A scratch thread of the addressed Bot's own, one per hop.
       *
       * An Intelligence thread has exactly one agent, so a second Bot cannot answer inside the first
       * Bot's conversation however it asks. Its turn runs here instead, unmapped to any channel, and
       * what it said comes back to the conversation that asked through the relay — in the asking
       * Bot's voice, which is the only voice that thread admits. Minted with the deployment's own
       * identity, like every thread this deployment starts.
       */
      mintThreadId: () => threadIdentity.mint(),
      /*
       * The roster, told that a relayed answer landed. The delivery knows only the thread it ran
       * in; this resolves which channel shows that thread — a scratch thread maps to nothing and
       * announces nowhere, which is the point of a scratch thread.
       */
      announce: async (input) => {
        const [mapped] = await database
          .select({ channelId: intelligenceChannelMappings.channelId })
          .from(intelligenceChannelMappings)
          .where(eq(intelligenceChannelMappings.threadId, input.threadId))
          .limit(1);
        // A Bot's group thread maps to no channel; its answer goes to the shared transcript.
        if (!mapped) {
          await groupConversations.announceHandoff(input);
          return;
        }
        const actor = await actorFor(input.actorId).catch(() => null);
        if (!actor) return;
        await channelStore.recordActivity(actor, mapped.channelId, {
          text: input.text,
          agentId: input.agentId,
          at: new Date(),
        });
      },
      // The asking conversation shown as working while a hop runs in it. Keyed by thread, resolved
      // to its channel by the store; a scratch thread maps to none and signals nowhere.
      setBusy: (input) =>
        channelStore.signalBusy(input.threadId, input.busy, input.runId),
      newRunId: () => randomUUID(),
      // The same address and the same token the runtime uses. Assembling either from configuration
      // produced a runner every join was refused for, because the thread's active run is a lock the
      // platform issues rather than something an API key can claim.
      // FreeDuet (#42): with FREEDUET_INTELLIGENCE=off, the runner the runtime shares.
      runner: copilotRuntime.handoffRunner() as never,
    }),
  });

  const sweep = async () => {
    try {
      const report = await runner.sweep();
      if (report.delivered.length > 0 || report.skipped.length > 0) {
        console.info(JSON.stringify({ type: "bot-handoff", ...report }));
      }
    } catch (error) {
      // A sweep that failed must not take the loop with it: the next one may find the database back.
      console.warn(
        "[handoff] a sweep could not run:",
        error instanceof Error ? error.message : error,
      );
    }
  };

  /*
   * ONE SWEEP AT A TIME ON THIS REPLICA, from both callers below. A sweep poked while one is
   * running is remembered rather than started, and runs once the current one ends — a wake-up
   * that arrived mid-sweep may be for a hop the running sweep's claim already missed.
   */
  let sweeping = false;
  let sweepAgain = false;
  const kick = async () => {
    if (sweeping) {
      sweepAgain = true;
      return;
    }
    sweeping = true;
    try {
      do {
        sweepAgain = false;
        await sweep();
      } while (sweepAgain);
    } finally {
      sweeping = false;
    }
  };

  /*
   * Woken by the queue itself, from any replica: a person is waiting through every hop, and the
   * poll below would spend up to two seconds per leg doing nothing. The poll stays as the
   * backstop — a notification is a latency optimisation, and one lost in transit costs one
   * interval, never the work. See repeatAfterEach for why an interval must not be used: an
   * interval would start another sweep every two seconds while a five-minute delivery runs, each
   * claiming a different batch, and this replica's concurrent agent runs would grow with the
   * backlog rather than stopping at the limit it was asked for.
   */
  const listener = await startWorkOfferedListener(
    config.databaseUrl,
    (kind) => {
      if (kind === HANDOFF_KIND) void kick();
    },
  );
  repeatAfterEach(kick, 2_000);
  return listener;
}
