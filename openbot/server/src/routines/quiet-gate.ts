/**
 * D393: has anything new happened since this routine last ran? Answered from the server's own tables,
 * with no model call and no outside account.
 *
 * A routine with `skip_when_quiet` on asks this before a SCHEDULED firing opens its run row
 * (`dispatchClaimedRoutines`). "Quiet" means every source below is empty; any one hit means the routine
 * runs as it always did. The gate can only ever turn a run into a skip, and every doubt resolves to run.
 *
 * THE CUT. The last run of this routine that SUCCEEDED, and only that: a failed, waiting or still-open
 * last run means the routine owes the person a result, so it runs again whatever the tables say. A skip
 * row (a missed firing, a switched-off one, a quiet one) is not a run and does not move the cut, so a
 * routine skipped three mornings in a row still compares against the last morning it ran. No earlier
 * succeeded run (a first run) means no cut, and the routine runs.
 *
 * WHAT COUNTS, each scoped to this routine's owner and its member, so a stranger's activity and another
 * member's work never wake it:
 *  - Conversations the owner is in with this member: a new `channels.last_activity_at` (D395). It is set
 *    wherever `last_message_at` is, except for a routine run's own reply (any routine, scheduled or
 *    manual: `recordActivity` with `routineReply`, which only the routine runner passes). So a person's
 *    message, a member's reply to a person, and a member's own post that is not a routine reply (a
 *    proactive result, a check-in, a hand-off answer) all count, and a routine's reply never hides an
 *    earlier one of these, because it does not touch the column. A second routine of the same member,
 *    in this routine's channel or any other, therefore no longer wakes this one.
 *    From the run's own start, except the routine's own post in its own channel (kept from D393 for rows
 *    that migration 0086 backfilled from `last_message_at`, where a routine's last reply is not told
 *    apart): that one is skipped by name.
 * *  - Hand-offs the owner's team made to or from this member, created after the last run closed.
 *  - Approval cards for this member, made or answered after the last run closed.
 *  - Responsibility runs of this member, created after the last run closed.
 *
 * WHAT DOES NOT COUNT, on purpose, because the answer is "unknown" and unknown means run:
 *  - The routine's own previous runs (`routine_runs`), which are the thing being compared against.
 *  - `team_log`: it is the agent service's own file, not a table the server reads.
 *  - Mail: the server stores no mail to look at (the mail rules keep counts), and no mailbox is read here.
 *    A routine whose input is the person's mail therefore must not use this setting: it would look quiet
 *    every day. The help text in the app and the tool text say so.
 *  - Files, attachments, memory writes and the audit trail: each can be written by the routine's own turn,
 *    so a hit could not be told from its own work.
 *
 * KNOWN GAP. A message that the person or the member writes in this routine's own channel inside the
 * routine's own run window, with the member as the channel's last speaker, is read as the routine's own
 * post and not seen (the same as before D395). A conversation whose last message predates migration 0086
 * counts that message, a routine's reply included, as activity once; the cut then moves past it.
 * A hand-off, card or responsibility run that begins while the last run was still running is
 * measured from the run's end, so it is not seen. Apart from the case above, a message in a channel is
 * measured from the run's start.
 */
import { and, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import type { Database } from "../db/client";
import {
  approvalRequests,
  channelAgents,
  channelMemberships,
  channels,
  responsibilities,
  responsibilityRuns,
  routineRuns,
  routines,
  workItems,
} from "../db/schema";

/**
 * The hand-off kind of `server/src/agents/handoff.ts` (`HANDOFF_KIND`). Written out here because that
 * file's import graph is large and the routines CronJob loads this one; a test pins the two together.
 */
export const QUIET_GATE_HANDOFF_KIND = "bot.message";

/**
 * How much later than the run's close a channel message must be to count when it is the routine's own
 * channel and the routine's own Bot. The reply carries the app's clock and the close carries the
 * database's, so a few seconds of skew must not turn the routine's own post into news.
 */
export const OWN_POST_SKEW_MS = 5_000;

export type QuietGateSource =
  | "first_run"
  | "last_run_not_succeeded"
  | "message"
  | "handoff"
  | "approval"
  | "responsibility";

/** `quiet: true` is the only answer that skips. `because` names why a run goes ahead, for logs and tests. */
export type QuietGateAnswer =
  | { quiet: true }
  | { quiet: false; because: QuietGateSource };

export async function quietGate(
  database: Database,
  routineId: string,
): Promise<QuietGateAnswer> {
  const [routine] = await database
    .select({
      ownerUserId: routines.ownerUserId,
      agentId: routines.agentId,
      channelId: routines.channelId,
    })
    .from(routines)
    .where(eq(routines.id, routineId))
    .limit(1);
  // A routine that is gone has nothing to skip; the caller's own re-read decides what that means.
  if (!routine) return { quiet: false, because: "first_run" };

  // The latest row that is a real run: a skip of any kind is not one.
  const [last] = await database
    .select({
      status: routineRuns.status,
      startedAt: routineRuns.startedAt,
      finishedAt: routineRuns.finishedAt,
    })
    .from(routineRuns)
    .where(
      and(
        eq(routineRuns.routineId, routineId),
        or(
          isNull(routineRuns.status),
          inArray(routineRuns.status, ["succeeded", "failed", "waiting"]),
        ),
      ),
    )
    .orderBy(desc(routineRuns.startedAt), desc(routineRuns.id))
    .limit(1);
  if (!last) return { quiet: false, because: "first_run" };
  if (last.status !== "succeeded" || !last.finishedAt) {
    return { quiet: false, because: "last_run_not_succeeded" };
  }
  const startedAt = last.startedAt;
  const finishedAt = last.finishedAt;
  const { ownerUserId, agentId } = routine;

  // Conversations the owner shares with this member.
  const [message] = await database
    .select({ id: channels.id })
    .from(channels)
    .innerJoin(
      channelMemberships,
      and(
        eq(channelMemberships.channelId, channels.id),
        eq(channelMemberships.userId, ownerUserId),
      ),
    )
    .innerJoin(
      channelAgents,
      and(
        eq(channelAgents.channelId, channels.id),
        eq(channelAgents.agentId, agentId),
      ),
    )
    .where(
      and(
        isNull(channels.deletedAt),
        gt(channels.lastActivityAt, startedAt),
        // The routine's own reply, in its own channel, written inside its own run.
        sql`not (
          ${channels.id} = ${routine.channelId}
          and ${channels.lastMessageAgentId} = ${agentId}
          and ${channels.lastActivityAt} <= ${finishedAt.toISOString()}::timestamptz + (${OWN_POST_SKEW_MS}::int * interval '1 millisecond')
        )`,
      ),
    )
    .limit(1);
  if (message) return { quiet: false, because: "message" };

  const [handoff] = await database
    .select({ key: workItems.key })
    .from(workItems)
    .where(
      and(
        eq(workItems.kind, QUIET_GATE_HANDOFF_KIND),
        sql`${workItems.payload}->>'actorId' = ${ownerUserId}`,
        sql`(${workItems.payload}->>'fromBotId' = ${agentId} or ${workItems.payload}->>'toBotId' = ${agentId})`,
        // Forward hops only, as Activity counts them: a relay or a failure notice is the tail of one.
        sql`${workItems.payload}->>'answerIn' is null`,
        gt(workItems.createdAt, finishedAt),
      ),
    )
    .limit(1);
  if (handoff) return { quiet: false, because: "handoff" };

  const [approval] = await database
    .select({ id: approvalRequests.id })
    .from(approvalRequests)
    .where(
      and(
        eq(approvalRequests.ownerUserId, ownerUserId),
        sql`${approvalRequests.action}->>'botId' = ${agentId}`,
        or(
          gt(approvalRequests.createdAt, finishedAt),
          gt(approvalRequests.decidedAt, finishedAt),
        ),
      ),
    )
    .limit(1);
  if (approval) return { quiet: false, because: "approval" };

  const [responsibility] = await database
    .select({ id: responsibilityRuns.id })
    .from(responsibilityRuns)
    .innerJoin(
      responsibilities,
      eq(responsibilities.id, responsibilityRuns.responsibilityId),
    )
    .where(
      and(
        eq(responsibilities.ownerUserId, ownerUserId),
        eq(responsibilities.agentId, agentId),
        gt(responsibilityRuns.createdAt, finishedAt),
      ),
    )
    .limit(1);
  if (responsibility) return { quiet: false, because: "responsibility" };

  return { quiet: true };
}
