/**
 * A colleague's own words reach the person who asked (docs/M1_PLAN.md, D330).
 *
 * THE GAP. A member working on a hand-off runs in a scratch thread that no channel shows (an
 * Intelligence thread belongs to exactly one agent, so the colleague cannot speak inside the thread of
 * the Bot that asked). What it said was carried home as a relay: a turn of the Bot that asked, which wrote
 * its own summary. The person saw the summary and never the colleague's text, and a summary that says "the
 * full text is above" pointed at nothing. Seen live on 11 December 2026: Iris handed a GPU explanation to a
 * colleague and wrote that it was above; no such message existed, not even after a reload.
 *
 * WHAT THIS DOES, AND ONLY THIS. When a forward hop ends (or a hop resumed after a card ends), the words
 * the colleague said are kept in one row for this person and this conversation. The app draws them as a
 * message of that member under the hand-off line, next to the file cards of D177. Nothing is sent and
 * nothing changes for the relay: the Bot that asked is told exactly what it was told before. A row is
 * never read by a model and never grants anything.
 */
import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import type { HandoffWork } from "../agents/handoff-runner";
import type { AppVariables } from "../auth/guards";
import type { Database } from "../db/client";
import { handoffAnswers } from "../db/schema";
import { handoffNoteKey } from "./work-status";

/** The most characters kept of one answer: a book-sized report is cut, never stored whole. */
export const ANSWER_MAX_CHARS = 60_000;

/**
 * One hop's key: the hop itself (who asked whom, in which conversation, in which run) and the task, so two
 * different questions of one run to the same member are two rows. `after` names a hop resumed after a card.
 */
export function answerKeyOf(
  work: Parameters<typeof handoffNoteKey>[0] & { task?: string },
  after?: string,
): string {
  const task = createHash("sha256")
    .update(work.task ?? "")
    .digest("hex")
    .slice(0, 16);
  return [handoffNoteKey(work), task, ...(after ? [after] : [])].join("|");
}

export type HandoffAnswerRow = {
  id: string;
  askerBotId: string;
  memberBotId: string;
  answer: string;
  createdAt: string;
};

export function createHandoffAnswerStore(database: Database) {
  return {
    /** Idempotent for one hop: a retried hop keeps the latest words and one row. */
    async record(input: {
      ownerUserId: string;
      threadId: string;
      hopKey: string;
      askerBotId: string;
      memberBotId: string;
      answer: string;
    }): Promise<void> {
      const answer =
        input.answer.length > ANSWER_MAX_CHARS
          ? input.answer.slice(0, ANSWER_MAX_CHARS)
          : input.answer;
      await database
        .insert(handoffAnswers)
        .values({ id: randomUUID(), ...input, answer })
        .onConflictDoUpdate({
          target: [
            handoffAnswers.ownerUserId,
            handoffAnswers.threadId,
            handoffAnswers.hopKey,
          ],
          set: { answer },
        });
    },
    /**
     * One person's answers in one conversation, oldest first. Nobody else's, whatever the thread id.
     * The 100 NEWEST are kept (review of PR #859): a long conversation such as Iris's daily one can pass 100 hand-offs.
     */
    async list(
      ownerUserId: string,
      threadId: string,
    ): Promise<HandoffAnswerRow[]> {
      const rows = await database
        .select()
        .from(handoffAnswers)
        .where(
          and(
            eq(handoffAnswers.ownerUserId, ownerUserId),
            eq(handoffAnswers.threadId, threadId),
          ),
        )
        .orderBy(desc(handoffAnswers.createdAt))
        .limit(100);
      return rows.reverse().map((row) => ({
        id: row.id,
        askerBotId: row.askerBotId,
        memberBotId: row.memberBotId,
        answer: row.answer,
        createdAt: row.createdAt.toISOString(),
      }));
    },
  };
}

export type HandoffAnswerStore = ReturnType<typeof createHandoffAnswerStore>;

/**
 * Keeps what a colleague said in a hop. Never throws: the turn happened and the relay still goes home.
 * Answers true only when the row was really written (the insert was awaited and did not fail), false for a
 * relay or notice, empty words or a failed write (D336): the relay tells the asking Bot the words are shown
 * only on that true, never on a guess.
 * Only a hop that goes forward is recorded (a relay or a notice speaks in the asking thread itself, which
 * the person already sees).
 */
export function handoffAnswerRecorder(
  store: Pick<HandoffAnswerStore, "record">,
) {
  return async (input: {
    work: Pick<
      HandoffWork,
      "fromBotId" | "toBotId" | "actorId" | "threadId" | "answerIn"
    >;
    /** From `answerKeyOf`. */
    hopKey: string;
    answer: string;
  }): Promise<boolean> => {
    const { work } = input;
    if (work.answerIn !== undefined) return false;
    const answer = input.answer.trim();
    if (answer === "") return false;
    try {
      await store.record({
        ownerUserId: work.actorId,
        threadId: work.threadId,
        hopKey: input.hopKey,
        askerBotId: work.fromBotId,
        memberBotId: work.toBotId,
        answer,
      });
      return true;
    } catch (error) {
      console.warn(
        JSON.stringify({
          type: "handoff_answer_not_recorded",
          to: work.toBotId,
          thread: work.threadId,
          reason: error instanceof Error ? error.name : "unknown",
        }),
      );
      return false;
    }
  };
}

export function createHandoffAnswerRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  store: Pick<HandoffAnswerStore, "list">,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);
  /** The signed-in person's answers in one conversation. Another person's conversation is an empty list. */
  routes.get("/", async (context) => {
    const thread = context.req.query("thread")?.trim() ?? "";
    context.header("Cache-Control", "private, no-store");
    if (thread === "" || thread.length > 200)
      return context.json({ answers: [] });
    return context.json({
      answers: await store.list(context.var.actor.id, thread),
    });
  });
  return routes;
}
