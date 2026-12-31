/**
 * The thread store on FreeDuet's own Postgres: threads, their messages, and the lock a run holds.
 *
 * It answers what CopilotKit Intelligence answered (#42), in the shapes `./contract.ts` fixes, so
 * the readers OpenBot already has keep working when FREEDUET_INTELLIGENCE=off.
 *
 * MESSAGES ARE READ, NOT KEPT. There is no messages table. A thread's messages are what the events
 * of its runs add up to (`./events.ts`), so a routine's turn, a hand-off and a browser turn all
 * land in one history through the one runner, and nothing can fall out of step with the events.
 *
 * THE RUNNING TURN IS INCLUDED. The runner on this process registers itself here, and the run it
 * is streaming is read from its memory rather than from the last batch it wrote, so a reader sees
 * the reply as far as it has got.
 *
 * THE LOCK IS ONE ROW PER THREAD, TAKEN IN ONE STATEMENT. `insert ... on conflict do update ... where`
 * either inserts, takes over an expired row, or re-enters a row this same run already holds, and
 * does nothing otherwise. Postgres locks the conflicting row for the statement, so two runs asking
 * at once cannot both get it, and no read-then-write gap exists to race through.
 */
import { type BaseEvent, compactEvents, EventType } from "@ag-ui/client";
import { type SQL, sql } from "drizzle-orm";
import type { Database } from "../../db/client";
import { shareHopLinks } from "../hop-threads";
import type {
  LocalThreadStore,
  RecentThreadMessages,
  StoredThread,
  StoredThreadMessage,
} from "./contract";
import { reduceEvents, storedEvents, toStoredMessage } from "./events";
import { readRunChain, readRunChainTail, rowsOf } from "./runs";

/**
 * Refused: the thread exists and belongs to somebody else.
 *
 * Status 404 rather than 403, and the message says "not found": answering "forbidden" would tell
 * the asker that a conversation with that id exists, which is itself somebody else's information.
 */
export class ThreadOwnershipError extends Error {
  override name = "ThreadOwnershipError";
  readonly status = 404;
  constructor(readonly threadId: string) {
    super("Thread not found");
  }
}

/**
 * D491: the thread was deleted for good, so it is not made again and no run takes its lock. To a caller that
 * knows only the parent class it is a thread that is not there, and it says no more than that.
 */
export class ForgottenThreadError extends ThreadOwnershipError {
  override name = "ForgottenThreadError";
}

/** D491: a new thread waited too long for a deletion to end. Nothing was made, and it can be asked again. */
export class ThreadStartTimeoutError extends Error {
  override name = "ThreadStartTimeoutError";
  readonly status = 503;
  constructor(readonly threadId: string) {
    super(
      "This conversation could not be started while another one was being deleted. Try again in a moment.",
    );
  }
}

/**
 * D491: the longest a new thread waits for a deletion. Under the 10 seconds after which `Bun.serve` closes a
 * silent connection: the chat's run route makes the thread before it starts to answer.
 */
const CREATE_WAIT_MS = 5_000;

/** PostgreSQL's `lock_not_available`. Bun's driver puts it in `errno`, and drizzle wraps the error. */
function lockTimedOut(error: unknown): boolean {
  for (let at = error; at instanceof Error; at = at.cause) {
    const { errno, code } = at as { errno?: unknown; code?: unknown };
    if (errno === "55P03" || code === "55P03") return true;
  }
  return false;
}

/** The run a runner on this process is streaming on a thread, as far as it has got. */
export type LiveRunSource = {
  liveRun(threadId: string): { runId: string; events: BaseEvent[] } | undefined;
};

type ThreadRow = {
  thread_id: string;
  user_id: string;
  agent_id: string;
  name: string | null;
  created_at: Date;
  updated_at: Date;
};

function toThread(row: ThreadRow): StoredThread {
  return {
    threadId: row.thread_id,
    userId: row.user_id,
    agentId: row.agent_id,
    name: row.name,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

/** D491: the transactions below wait for a deletion, and then must see what it committed. */
const READ_COMMITTED = { isolationLevel: "read committed" } as const;

const DEFAULT_LIST_LIMIT = 50;
const MAX_LIST_LIMIT = 200;

/**
 * A list position. The timestamp travels as Postgres printed it, not as a JS `Date`: a `Date` keeps
 * milliseconds and the column keeps microseconds, so a cursor rounded through one would skip or
 * repeat the threads that differ below the millisecond.
 */
function encodeCursor(updatedAt: string, threadId: string): string {
  return Buffer.from(JSON.stringify([updatedAt, threadId])).toString(
    "base64url",
  );
}

function decodeCursor(cursor: string): [string, string] {
  try {
    const value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (
      Array.isArray(value) &&
      value.length === 2 &&
      typeof value[0] === "string" &&
      typeof value[1] === "string"
    ) {
      return [value[0], value[1]];
    }
  } catch {
    // Falls through to the refusal below: a cursor this list never returned.
  }
  throw new TypeError("The cursor is not one this list returned.");
}

async function isForgotten(
  on: Pick<Database, "execute">,
  threadId: string,
): Promise<boolean> {
  const rows = await rowsOf(
    on,
    sql`select 1 from freeduet_forgotten_threads where thread_id = ${threadId}`,
  );
  return rows.length > 0;
}

export class PgLocalThreadStore implements LocalThreadStore {
  private readonly liveSources = new Set<LiveRunSource>();

  constructor(private readonly database: Database) {}

  /** Called by the runner on this process; returns the call that detaches it. */
  attachLiveRuns(source: LiveRunSource): () => void {
    this.liveSources.add(source);
    return () => {
      this.liveSources.delete(source);
    };
  }

  async getOrCreateThread(params: {
    threadId: string;
    userId: string;
    agentId: string;
  }): Promise<StoredThread> {
    // A thread that exists is answered with no lock: every run starts here.
    const thread =
      (await this.getThread(params.threadId)) ??
      (await this.createThread(params));
    if (thread.userId !== params.userId) {
      throw new ThreadOwnershipError(params.threadId);
    }
    return thread;
  }

  /**
   * D479: a thread deleted for good is never made again, so a tab left open cannot write it back.
   *
   * D491: nor while the deletion runs. This shares the lock the deletion takes before its last removals and
   * keeps to its commit (`../hop-threads.ts`). A thread made before the deletion takes it is committed by then,
   * and the deletion removes it with the rest; a later one waits and then finds the thread forgotten.
   *
   * No deadlock: it asks for that lock while it holds nothing, and afterwards waits at most for another
   * creation of the same id, which holds the lock shared as well and needs nothing further.
   */
  private async createThread(params: {
    threadId: string;
    userId: string;
    agentId: string;
  }): Promise<StoredThread> {
    try {
      // READ COMMITTED, stated: another default would keep the view from before the wait for the lock.
      await this.database.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('lock_timeout', ${`${CREATE_WAIT_MS}ms`}, true)`,
        );
        // A statement of its own: the insert below then sees what a deletion it waited for committed.
        await shareHopLinks(tx);
        await tx.execute(sql`
          insert into freeduet_threads (thread_id, user_id, agent_id)
          select ${params.threadId}, ${params.userId}, ${params.agentId}
          where not exists (
            select 1 from freeduet_forgotten_threads where thread_id = ${params.threadId}
          )
          on conflict (thread_id) do nothing
        `);
      }, READ_COMMITTED);
    } catch (error) {
      if (lockTimedOut(error))
        throw new ThreadStartTimeoutError(params.threadId);
      throw error;
    }
    const thread = await this.getThread(params.threadId);
    if (thread) return thread;
    if (await isForgotten(this.database, params.threadId))
      throw new ForgottenThreadError(params.threadId);
    // Deleted between the two statements some other way; the caller retries a run anyway.
    throw new ThreadOwnershipError(params.threadId);
  }

  async getThread(threadId: string): Promise<StoredThread | null> {
    const [row] = await rowsOf<ThreadRow>(
      this.database,
      sql`
        select thread_id, user_id, agent_id, name, created_at, updated_at
        from freeduet_threads where thread_id = ${threadId}
      `,
    );
    return row ? toThread(row) : null;
  }

  async listThreads(params: {
    userId: string;
    agentId?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{ threads: StoredThread[]; nextCursor: string | null }> {
    const limit = Math.min(
      Math.max(Math.trunc(params.limit ?? DEFAULT_LIST_LIMIT), 1),
      MAX_LIST_LIMIT,
    );
    const conditions: SQL[] = [sql`user_id = ${params.userId}`];
    if (params.agentId !== undefined) {
      conditions.push(sql`agent_id = ${params.agentId}`);
    }
    if (params.cursor) {
      const [updatedAt, threadId] = decodeCursor(params.cursor);
      conditions.push(
        sql`(updated_at, thread_id) < (${updatedAt}::timestamptz, ${threadId})`,
      );
    }
    const rows = await rowsOf<ThreadRow & { position: string }>(
      this.database,
      sql`
        select thread_id, user_id, agent_id, name, created_at, updated_at,
               updated_at::text as position
        from freeduet_threads
        where ${sql.join(conditions, sql` and `)}
        order by updated_at desc, thread_id desc
        limit ${limit + 1}
      `,
    );
    const page = rows.slice(0, limit);
    const last = page.at(-1);
    return {
      threads: page.map(toThread),
      nextCursor:
        rows.length > limit && last
          ? encodeCursor(last.position, last.thread_id)
          : null,
    };
  }

  async getThreadMessages(threadId: string): Promise<StoredThreadMessage[]> {
    const runs = await readRunChain(this.database, threadId);
    const live = this.liveRun(threadId);
    const events = runs.flatMap((run) =>
      live && run.runId === live.runId ? storedEvents(live.events) : run.events,
    );
    const { messages } = await reduceEvents(compactEvents(events));
    return messages.map(toStoredMessage);
  }

  /**
   * D365: the messages of the newest `runs` turns only, and whether older turns exist. What a long conversation's
   * Chat asks for on opening: the whole chain of a 310-run thread took about 15 seconds to read and reduce.
   */
  async getRecentThreadMessages(
    threadId: string,
    runs: number,
    beforeRunId?: string,
  ): Promise<RecentThreadMessages> {
    const tail = await readRunChainTail(
      this.database,
      threadId,
      runs,
      beforeRunId,
    );
    const live = this.liveRun(threadId);
    const events = tail.runs.flatMap((run) =>
      live && run.runId === live.runId ? storedEvents(live.events) : run.events,
    );
    const { messages } = await reduceEvents(compactEvents(events));
    return {
      messages: messages.map(toStoredMessage),
      more: tail.more,
      firstRunId: tail.runs[0]?.runId ?? null,
    };
  }

  async getMessageTimes(threadId: string): Promise<Record<string, string>> {
    const runs = await readRunChain(this.database, threadId);
    const live = this.liveRun(threadId);
    const times: Record<string, string> = {};
    const seen = new Set<string>();
    for (const run of runs) {
      const events =
        live && run.runId === live.runId
          ? storedEvents(live.events)
          : run.events;
      const ended = run.status === "running" ? null : run.finishedAt;
      const note = (id: string, when: Date | null) => {
        if (seen.has(id)) return;
        seen.add(id);
        // A message the run did not say itself, or a reply still running, has no time here.
        if (when) times[id] = when.toISOString();
      };
      for (const event of events) {
        if (event.type === EventType.RUN_STARTED) {
          const input = (
            event as { input?: { messages?: { id: string; role: string }[] } }
          ).input;
          // What the run was given: the person's message is dated by the turn's start.
          for (const message of input?.messages ?? [])
            note(message.id, message.role === "user" ? run.createdAt : null);
        } else if (
          event.type === EventType.TEXT_MESSAGE_START &&
          typeof (event as { messageId?: unknown }).messageId === "string"
        ) {
          // A reply is dated by the turn's end.
          note((event as unknown as { messageId: string }).messageId, ended);
        }
      }
    }
    return times;
  }

  async acquireLock(params: {
    threadId: string;
    runId: string;
    userId: string;
    agentId: string;
    ttlSeconds: number;
  }): Promise<boolean> {
    /*
     * D491: no lock row for a forgotten thread. A deletion holds the lock rows of its threads until it
     * commits, so the insert can wait for it. A `where not exists` in that insert would not do: it reads what
     * was committed before the wait. So the check follows, and a refusal takes the row back with it.
     */
    return this.database.transaction(async (tx) => {
      const rows = await rowsOf<{ run_id: string }>(
        tx,
        sql`
      insert into freeduet_thread_locks as held
        (thread_id, run_id, user_id, agent_id, acquired_at, expires_at)
      values
        (${params.threadId}, ${params.runId}, ${params.userId}, ${params.agentId}, now(),
         now() + make_interval(secs => ${params.ttlSeconds}::double precision))
      on conflict (thread_id) do update
        set run_id = excluded.run_id,
            user_id = excluded.user_id,
            agent_id = excluded.agent_id,
            acquired_at = case when held.run_id = excluded.run_id
                               then held.acquired_at else excluded.acquired_at end,
            expires_at = excluded.expires_at
        where held.expires_at <= now() or held.run_id = excluded.run_id
      returning run_id
    `,
      );
      if (await isForgotten(tx, params.threadId))
        throw new ForgottenThreadError(params.threadId);
      return rows.length > 0;
    }, READ_COMMITTED);
  }

  async renewLock(params: {
    threadId: string;
    runId: string;
    ttlSeconds: number;
  }): Promise<boolean> {
    // An expired lock is not renewed even if nobody took it yet, as Intelligence refuses it: from
    // the moment it lapsed another run was entitled to it, so the run that let it lapse must stop.
    const rows = await rowsOf<{ run_id: string }>(
      this.database,
      sql`
      update freeduet_thread_locks
      set expires_at = now() + make_interval(secs => ${params.ttlSeconds}::double precision)
      where thread_id = ${params.threadId} and run_id = ${params.runId} and expires_at > now()
      returning run_id
    `,
    );
    return rows.length > 0;
  }

  async releaseLock(params: {
    threadId: string;
    runId: string;
  }): Promise<void> {
    await this.database.execute(sql`
      delete from freeduet_thread_locks
      where thread_id = ${params.threadId} and run_id = ${params.runId}
    `);
  }

  async activeRunId(threadId: string): Promise<string | null> {
    const [row] = await rowsOf<{ run_id: string }>(
      this.database,
      sql`
        select run_id from freeduet_thread_locks
        where thread_id = ${threadId} and expires_at > now()
      `,
    );
    return row?.run_id ?? null;
  }

  private liveRun(threadId: string) {
    for (const source of this.liveSources) {
      const live = source.liveRun(threadId);
      if (live) return live;
    }
    return undefined;
  }
}

export function createLocalThreadStore(database: Database): PgLocalThreadStore {
  return new PgLocalThreadStore(database);
}
