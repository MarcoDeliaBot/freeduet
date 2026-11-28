/**
 * The Team dashboard's reads (D191): the audit trail, the approval requests and the hop queue, narrowed to ONE person in
 * every query (`actor_user_id`, `owner_user_id`, `payload->>'actorId'`), bounded in rows, and never written to. See
 * `team-dashboard.ts` for what each number means.
 */
import { and, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { HANDOFF_KIND } from "../agents/handoff";
import type { Database } from "../db/client";
import { approvalRequests, auditEvents, workItems } from "../db/schema";
import { DEFAULT_MAX_ATTEMPTS } from "../work/queue";
import { FULL_ACCESS_SOURCE } from "./full-access";
import {
  type ApprovalFeedEntry,
  FEED_SIZE,
  HAND_OFF_ROWS_MAX,
  type HandoffEvent,
  type OpenRow,
  type TeamSources,
} from "./team-dashboard";

/** Most rows read of the queue for one person. */
const OPEN_ROWS_MAX = 200;
/** Most members the per-member approval read returns. */
const MEMBER_ROWS_MAX = 200;
/** Most Full access rows counted; a larger count is shown as this. */
const FULL_ACCESS_COUNT_MAX = 100_000;

const text = (value: unknown, max = 120): string =>
  typeof value === "string" ? value.slice(0, max) : "";

const TYPES = {
  "agent.handoff_offered": "offered",
  "agent.handoff_delivered": "delivered",
  "agent.handoff_failed": "failed",
} as const;

export function createTeamDashboardSources(database: Database): TeamSources {
  return {
    async handoffs(ownerUserId, since) {
      const rows = await database
        .select({
          eventType: auditEvents.eventType,
          at: auditEvents.createdAt,
          payload: auditEvents.payload,
        })
        .from(auditEvents)
        .where(
          and(
            eq(auditEvents.actorUserId, ownerUserId),
            inArray(auditEvents.eventType, Object.keys(TYPES)),
            gte(auditEvents.createdAt, since),
          ),
        )
        .orderBy(desc(auditEvents.createdAt))
        .limit(HAND_OFF_ROWS_MAX + 1);
      const truncated = rows.length > HAND_OFF_ROWS_MAX;
      const events: HandoffEvent[] = rows
        .slice(0, HAND_OFF_ROWS_MAX)
        .map((row) => {
          const payload = (row.payload ?? {}) as Record<string, unknown>;
          return {
            type: TYPES[row.eventType as keyof typeof TYPES],
            at: row.at,
            from: text(payload.from ?? payload.bot, 80),
            to: text(payload.to, 80),
            run: text(payload.run, 200),
            ...(row.eventType === "agent.handoff_offered"
              ? { task: text(payload.task, 500) }
              : {}),
          };
        })
        .filter((event) => event.to !== "");
      const open = await database
        .select({
          key: workItems.key,
          payload: workItems.payload,
          attempts: workItems.attempts,
          createdAt: workItems.createdAt,
        })
        .from(workItems)
        .where(
          and(
            eq(workItems.kind, HANDOFF_KIND),
            sql`${workItems.payload}->>'actorId' = ${ownerUserId}`,
            sql`${workItems.payload}->>'answerIn' is null`,
            isNull(workItems.finishedAt),
          ),
        )
        .orderBy(desc(workItems.createdAt))
        .limit(OPEN_ROWS_MAX);
      const openRows: OpenRow[] = open.map((row) => {
        const payload = (row.payload ?? {}) as Record<string, unknown>;
        return {
          key: row.key,
          from: text(payload.fromBotId, 80),
          to: text(payload.toBotId, 80),
          run: text(payload.runId, 200),
          task: text(payload.task, 500),
          createdAt: row.createdAt,
          gaveUp: row.attempts >= DEFAULT_MAX_ATTEMPTS,
        };
      });
      return { events, open: openRows, truncated };
    },

    async approvals(ownerUserId, since) {
      const [row] = await database
        .select({
          asked: sql<number>`count(*)::int`,
          approved: sql<number>`(count(*) filter (where ${approvalRequests.decision} in ('allow_once', 'allow_always')))::int`,
          refused: sql<number>`(count(*) filter (where ${approvalRequests.decision} = 'deny'))::int`,
          expired: sql<number>`(count(*) filter (where ${approvalRequests.status} = 'denied' and ${approvalRequests.decision} is null))::int`,
          pending: sql<number>`(count(*) filter (where ${approvalRequests.status} = 'pending'))::int`,
        })
        .from(approvalRequests)
        .where(
          and(
            eq(approvalRequests.ownerUserId, ownerUserId),
            gte(approvalRequests.createdAt, since),
          ),
        );
      const full = await database.execute<{ n: number }>(
        sql`select count(*)::int as n from (
          select 1 from ${auditEvents}
          where ${auditEvents.actorUserId} = ${ownerUserId}
            and ${auditEvents.eventType} = 'approval.evaluated'
            and ${auditEvents.createdAt} >= ${since}
            and ${auditEvents.payload} -> 'outcome' ->> 'source' = ${FULL_ACCESS_SOURCE}
          limit ${FULL_ACCESS_COUNT_MAX}
        ) as counted`,
      );
      return {
        asked: row?.asked ?? 0,
        approved: row?.approved ?? 0,
        refused: row?.refused ?? 0,
        expired: row?.expired ?? 0,
        pending: row?.pending ?? 0,
        fullAccess: Number(
          (full as unknown as Array<{ n: number }>)[0]?.n ?? 0,
        ),
      };
    },

    async approvalsByMember(ownerUserId, since) {
      const member = sql<string>`coalesce(${approvalRequests.action}->>'botId', '')`;
      const rows = await database
        .select({
          member,
          approved: sql<number>`(count(*) filter (where ${approvalRequests.decision} in ('allow_once', 'allow_always')))::int`,
          refused: sql<number>`(count(*) filter (where ${approvalRequests.decision} = 'deny'))::int`,
        })
        .from(approvalRequests)
        .where(
          and(
            eq(approvalRequests.ownerUserId, ownerUserId),
            gte(approvalRequests.createdAt, since),
          ),
        )
        .groupBy(member)
        .limit(MEMBER_ROWS_MAX);
      return rows
        .filter((row) => row.member !== "")
        .map((row) => ({
          member: text(row.member, 80),
          approved: row.approved,
          refused: row.refused,
        }));
    },

    async approvalFeed(ownerUserId, since) {
      const columns = {
        member: sql<string>`coalesce(${approvalRequests.action}->>'botId', '')`,
        createdAt: approvalRequests.createdAt,
        decidedAt: approvalRequests.decidedAt,
      };
      const [asked, answered] = await Promise.all([
        database
          .select(columns)
          .from(approvalRequests)
          .where(
            and(
              eq(approvalRequests.ownerUserId, ownerUserId),
              gte(approvalRequests.createdAt, since),
            ),
          )
          .orderBy(desc(approvalRequests.createdAt))
          .limit(FEED_SIZE),
        database
          .select(columns)
          .from(approvalRequests)
          .where(
            and(
              eq(approvalRequests.ownerUserId, ownerUserId),
              gte(approvalRequests.decidedAt, since),
              sql`${approvalRequests.decision} in ('allow_once', 'allow_always', 'deny')`,
            ),
          )
          .orderBy(desc(approvalRequests.decidedAt))
          .limit(FEED_SIZE),
      ]);
      const feed: ApprovalFeedEntry[] = [
        ...asked.map((row) => ({
          at: row.createdAt,
          kind: "asked" as const,
          member: row.member,
        })),
        ...answered.flatMap((row) =>
          row.decidedAt
            ? [
                {
                  at: row.decidedAt,
                  kind: "answered" as const,
                  member: row.member,
                },
              ]
            : [],
        ),
      ];
      return feed;
    },
  };
}
