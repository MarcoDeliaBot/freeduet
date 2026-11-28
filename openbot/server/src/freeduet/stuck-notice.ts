/**
 * A notice when a colleague goes quiet (D188, the server part).
 *
 * WHAT IT DOES. A hand-off that has shown no sign of life for `STUCK_AFTER_MS` (work-status.ts decides
 * "stuck", one place) gets ONE plain line in the conversation that asked for it, written by the server:
 * who is quiet, for how long, and what the person can do (open the mirror, ask Iris to check, or wait).
 *
 * NOT A MODEL, NOT A RUN. The line is stored as a finished run of that thread holding one assistant
 * message, written straight to the thread tables. It starts no model turn, holds no thread lock, wakes
 * no member and is not a message to Iris: nothing polls. (Iris reads it with the rest of the history on
 * her next turn, as she reads any line already in the conversation.)
 *
 * ONCE PER EPISODE, NEVER MORE THAN ONE AN HOUR. The run id is `stuck-notice:<hop>:<time of the last sign
 * of life>`: the same quiet spell can only be written once (the id is unique in Postgres, so two replicas
 * or a restart cannot repeat it). A hop that recovers and goes quiet again has a new last sign of life,
 * hence a new id, but a second line for the same hop waits until an hour has passed since the first
 * (read from the thread's own rows, so it survives a restart).
 *
 * WHOSE. Only the person's own conversation: the thread row must belong to the hop's owner, or nothing is
 * written. A conversation the store does not hold (Intelligence on, a thread of the platform's own) gets
 * no line.
 *
 * WHERE IT RUNS. `check` is called by one timer in `index.ts` (`repeatAfterEach`, 30 s). The hand-off
 * sweep could not be used: it waits for each delivery to end (`work/loop.ts`), and a delivery lasts as
 * long as the hop that goes quiet. The reaper runs hourly. The hop state is the same `buildWorkStatus`
 * the strip and the ring read.
 */
import type { BaseEvent } from "@ag-ui/client";
import { EventType } from "@ag-ui/client";
import { sql } from "drizzle-orm";
import { HANDOFF_KIND } from "../agents/handoff";
import type { Database } from "../db/client";
import { DEFAULT_MAX_ATTEMPTS } from "../work/queue";
import {
  englishName,
  type PersonLanguage,
  personLanguageFrom,
  personText,
} from "./person-language";
import { readLanguageChoice } from "./person-language-choice";
import { storedEvents } from "./threads/events";
import { latestRunId, rowsOf, touchThread } from "./threads/runs";
import {
  buildWorkStatus,
  DONE_VISIBLE_MS,
  STUCK_AFTER_MS,
  type WorkNotes,
  workNotes,
} from "./work-status";
import type { WorkStatusSources } from "./work-status-routes";

/** A second notice for the same hop waits at least this long after the first. */
export const NOTICE_GAP_MS = 60 * 60 * 1000;

/** Run ids of these notices start with this; the message id is derived from the run id. */
export const NOTICE_RUN_PREFIX = "stuck-notice:";

const RUNNER = "stuck-notice";
const OWNERS_CAP = 100;

export type StuckNoticeReport = { written: string[] };

export function createStuckNotices(deps: {
  database: Database;
  sources: WorkStatusSources;
  notes?: Pick<WorkNotes, "get">;
  now?: () => number;
  /** How many people one pass reads; the next pass carries on after them, so everyone is reached. */
  ownersPerPass?: number;
}) {
  const { database, sources } = deps;
  const notes = deps.notes ?? workNotes;
  const now = deps.now ?? Date.now;
  const perPass = deps.ownersPerPass ?? OWNERS_CAP;
  let cursor = "";

  /** The people who have a hand-off running right now (any thread); the state is decided per person below. */
  async function owners(): Promise<string[]> {
    const rows = await rowsOf<{ actor: string | null }>(
      database,
      sql`
        select distinct payload->>'actorId' as actor from work_items
        where kind = ${HANDOFF_KIND} and finished_at is null and claimed_by is not null
          and lease_until > now() and payload->>'answerIn' is null
        order by 1
      `,
    );
    const all = rows.flatMap((row) => (row.actor ? [row.actor] : []));
    // A rotating window in id order: the next pass starts after the last person read, wrapping round.
    const after = all.filter((id) => id > cursor);
    const batch = [...after, ...all.filter((id) => id <= cursor)].slice(
      0,
      perPass,
    );
    cursor = after.length > perPass ? (batch.at(-1) ?? "") : "";
    return batch;
  }

  async function languageOf(owner: string): Promise<PersonLanguage | null> {
    const chosen = await readLanguageChoice(database, owner).catch(() => null);
    if (chosen) return { code: chosen, name: englishName(chosen) };
    try {
      return personLanguageFrom();
    } catch {
      return null;
    }
  }

  /** Writes the line for one hop; says whether it was written. */
  async function write(input: {
    owner: string;
    threadId: string;
    hopKey: string;
    aliveMs: number;
    name: string;
    minutes: number;
  }): Promise<boolean> {
    const [thread] = await rowsOf<{ thread_id: string }>(
      database,
      sql`select thread_id from freeduet_threads
          where thread_id = ${input.threadId} and user_id = ${input.owner}`,
    );
    if (!thread) return false;
    const [recent] = await rowsOf<{ run_id: string }>(
      database,
      sql`select run_id from freeduet_thread_runs
          where thread_id = ${input.threadId}
            and run_id like ${`${NOTICE_RUN_PREFIX}${input.hopKey}:%`}
            and created_at > now() - make_interval(secs => ${NOTICE_GAP_MS / 1000}::double precision)
          limit 1`,
    );
    if (recent) return false;
    const runId = `${NOTICE_RUN_PREFIX}${input.hopKey}:${input.aliveMs}`;
    const text = personText("stuck.notice", await languageOf(input.owner), {
      name: input.name,
      minutes: input.minutes,
    });
    const messageId = `${runId}:message`;
    const events = storedEvents([
      { type: EventType.RUN_STARTED, threadId: input.threadId, runId },
      { type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" },
      { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta: text },
      { type: EventType.TEXT_MESSAGE_END, messageId },
      { type: EventType.RUN_FINISHED, threadId: input.threadId, runId },
    ] as BaseEvent[]);
    const parent = await latestRunId(database, input.threadId);
    const inserted = await rowsOf<{ run_id: string }>(
      database,
      sql`insert into freeduet_thread_runs
            (thread_id, run_id, parent_run_id, agent_id, status, events, runner_id, finished_at)
          values
            (${input.threadId}, ${runId}, ${parent}, null, 'finished',
             ${JSON.stringify(events)}::text::jsonb, ${RUNNER}, now())
          on conflict (run_id) do nothing
          returning run_id`,
    );
    if (inserted.length === 0) return false;
    await touchThread(database, input.threadId);
    return true;
  }

  return {
    /** One pass over everybody's running hops. A person whose read fails is skipped; the next pass tries again. */
    async check(): Promise<StuckNoticeReport> {
      const report: StuckNoticeReport = { written: [] };
      for (const owner of await owners()) {
        try {
          const [hops, attention] = await Promise.all([
            sources.hops(owner, DONE_VISIBLE_MS),
            sources.attention(owner),
          ]);
          const needsYou = new Map(
            attention.map((row) => [
              row.agentId,
              row.questions + row.approvals,
            ]),
          );
          const { handoffs } = buildWorkStatus({
            hops,
            notes,
            needsYou,
            names: new Map(),
            now: now(),
            maxAttempts: DEFAULT_MAX_ATTEMPTS,
          });
          for (const hop of handoffs) {
            if (hop.state !== "stuck" || !hop.threadId || !hop.lastEventAt)
              continue;
            const aliveMs = Date.parse(hop.lastEventAt);
            const wrote = await write({
              owner,
              threadId: hop.threadId,
              hopKey: hop.id,
              aliveMs,
              name: Array.from(hop.toName).slice(0, 60).join(""),
              minutes: Math.max(
                Math.floor(STUCK_AFTER_MS / 60_000),
                Math.floor((now() - aliveMs) / 60_000),
              ),
            });
            if (wrote) report.written.push(hop.id);
          }
        } catch (error) {
          console.warn(
            "[stuck-notice] a person's hops could not be checked:",
            error instanceof Error ? error.message : error,
          );
        }
      }
      return report;
    },
  };
}
