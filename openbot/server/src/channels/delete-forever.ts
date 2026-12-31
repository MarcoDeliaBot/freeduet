/**
 * D479: delete a conversation for good (docs/M1_PLAN.md, section 410, which lists every place that holds a
 * conversation's words and what happens to each).
 *
 * WHO. The signed-in person, for a conversation that is theirs alone. A conversation that holds another
 * person's membership or words is refused whole: one member's wish never removes another's messages.
 *
 * ONE TRANSACTION for the database, then the files agent-freeduet keeps by thread. The thread ids stay in
 * `freeduet_forgotten_threads` until agent-freeduet says the files are gone, so a half-way failure is tried
 * again, and the answer says they are still there until then.
 *
 * THE ORDER, for each conversation. Its row is locked, then a savepoint of its own: a package's conversation is
 * refused; its threads are listed, side work included; a shared one is refused. Then each listed thread's run
 * lock is taken: a run that holds one makes the conversation busy, and a run that asks for one meanwhile waits.
 * Then the unfinished queued work that goes with the conversation is row-locked, so a worker's claim passes it
 * by, and what still stands in the way is checked. Then the rows are removed. Two things that arrive after the
 * check refuse the conversation at their removal, and its savepoint is rolled back: queued work a worker holds by
 * then, and a side thread that is not on the list (D484).
 *
 * LOCKS (D487). One deletion at a time: each takes the deletions' lock first. Just before the links are removed
 * it takes the hand-off links' lock (`freeduet/hop-threads.ts`) and keeps it until the commit, so a later link
 * waits and is then refused.
 */
import { sql } from "drizzle-orm";
import { createAuditStore, recordAuditEvent } from "../audit";
import type { Database } from "../db/client";
import { holdHopLinks } from "../freeduet/hop-threads";
import { rowsOf } from "../freeduet/threads/runs";
import { announceChannelActivity } from "./notifications";

/** Why a conversation was not deleted. The app has a sentence for each. */
export type ForeverRefusal =
  | "not_found"
  | "package"
  | "shared"
  | "running"
  | "approval"
  | "routine"
  | "standing_job"
  | "check_in"
  | "connection";

export type ForeverResult = {
  /** The conversations that are gone from the database. */
  deleted: string[];
  refused: { channelId: string; reason: ForeverRefusal }[];
  /** False while agent-freeduet has not confirmed that its files of these conversations are gone. */
  filesRemoved: boolean;
  /** False where no service is set up that could remove those files. */
  filesRemovable: boolean;
  /**
   * Pieces of a member's side work from before D479 that match a task of a deleted conversation and also one of
   * another, so they could not be told apart and were kept.
   */
  unclear: number;
};

export type ForeverStatus = {
  /** Conversations already deleted from the list, whose words are still stored. */
  hidden: number;
  /** Threads deleted for good whose files are not confirmed gone yet, for the whole installation. */
  filesPending: number;
  /** False where no service is set up that could remove those files. */
  filesRemovable: boolean;
};

/**
 * Removes agent-freeduet's files of these threads. True when they are all gone; `left` names the ones still
 * there when the others are gone; false when nothing is confirmed.
 */
export type ForgetFiles = (
  threadIds: string[],
) => Promise<boolean | { left: string[] }>;

export type DeleteForever = {
  status(userId: string): Promise<ForeverStatus>;
  one(userId: string, channelId: string): Promise<ForeverResult>;
  hidden(userId: string): Promise<ForeverResult>;
  retryFiles(): Promise<boolean>;
};

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Executor = Pick<Database, "execute">;

/** A list of ids as one parameter: `column in ${ids(list)}`. An empty list matches nothing. */
const ids = (list: Iterable<string>) =>
  sql`(select jsonb_array_elements_text(${JSON.stringify([...list])}::text::jsonb))`;

const rows = <Row>(on: Executor, statement: ReturnType<typeof sql>) =>
  rowsOf<Row>(on, statement);

/** How long an allowed action may still be running after its card was answered. */
const APPROVAL_IN_FLIGHT = sql`interval '1 hour'`;

/** Files are asked for in batches of this many threads. */
const FILE_BATCH = 500;

/** Every thread id the conversation's own tables name. */
async function ownThreads(tx: Executor, channelId: string) {
  const found = await rows<{ thread_id: string }>(
    tx,
    sql`
      select thread_id from intelligence_channel_mappings where channel_id = ${channelId}
      union select thread_id from group_bot_threads where channel_id = ${channelId}
      union select thread_id from group_messages where channel_id = ${channelId} and thread_id is not null
      union select thread_id from proactive_settings where channel_id = ${channelId}
      union select thread_id from responsibilities where channel_id = ${channelId}
      union select thread_id from delivery_bindings where channel_id = ${channelId}
      union select thread_id from delivery_challenges where channel_id = ${channelId}
      union select thread_id from delivery_inbox where channel_id = ${channelId}
      union select thread_id from delivery_outbox where channel_id = ${channelId}
    `,
  );
  return new Set(found.map((row) => row.thread_id));
}

/** A thread some conversation shows is never taken as another's side work. */
const SHOWN_THREADS = sql`
  select thread_id from intelligence_channel_mappings
  union select thread_id from group_bot_threads
  union select thread_id from proactive_settings
  union select thread_id from responsibilities
  union select thread_id from delivery_bindings
`;

/**
 * The scratch threads where members worked for this conversation, and for each other below it.
 *
 * Three records, the first two exact: the hop link written since D479, and an approval card raised in the hop
 * (`askedIn`). A hop from before has neither, so it is matched by its words: the thread's first line ends with
 * the task the trail recorded for a run of this conversation. A task also offered from somewhere else cannot
 * be told apart; such a thread is kept and counted.
 */
async function scratchThreads(
  tx: Executor,
  userId: string,
  threads: Set<string>,
): Promise<number> {
  const unclear = new Set<string>();
  for (;;) {
    const before = threads.size;
    const linked = await rows<{ thread_id: string }>(
      tx,
      sql`
        select thread_id from freeduet_hop_threads where asked_thread_id in ${ids(threads)}
        union
        select action->>'threadId' from approval_requests
        where owner_user_id = ${userId} and action->>'askedIn' in ${ids(threads)}
      `,
    );
    for (const row of linked) if (row.thread_id) threads.add(row.thread_id);

    const runs = await rows<{ run_id: string }>(
      tx,
      sql`select run_id from freeduet_thread_runs where thread_id in ${ids(threads)}`,
    );
    const runIds = runs.map((row) => row.run_id);
    const asked = await rows<{ member: string; task: string }>(
      tx,
      sql`
        select payload->>'to' as member, payload->>'task' as task from audit_events
        where event_type = 'agent.handoff_offered' and actor_user_id = ${userId}
          and payload->>'run' in ${ids(runIds)}
        union
        select payload->>'toBotId', left(payload->>'task', 500) from work_items
        where kind = 'bot.message' and payload->>'actorId' = ${userId}
          and payload->>'threadId' in ${ids(threads)} and payload->>'answerIn' is null
      `,
    );
    for (const { member, task } of asked) {
      if (!member || !task) continue;
      const line = `for this on your behalf: ${task}`;
      const candidates = await rows<{ thread_id: string }>(
        tx,
        sql`
          select t.thread_id from freeduet_threads t
          where t.user_id = ${userId} and t.agent_id = ${member}
            and t.thread_id not in ${ids(threads)}
            and t.thread_id not in (${SHOWN_THREADS})
            and t.thread_id not in (select thread_id from freeduet_hop_threads)
            and exists (
              select 1 from freeduet_thread_runs r,
                lateral jsonb_array_elements(
                  case when jsonb_typeof(r.input->'messages') = 'array' then r.input->'messages' else '[]'::jsonb end
                ) m
              where r.thread_id = t.thread_id and m->>'id' like 'handoff-%'
                and position(${line}::text in (m->>'content')) > 0
                and (length(${task}::text) >= 500 or right(m->>'content', length(${line}::text)) = ${line}::text)
            )
        `,
      );
      if (candidates.length === 0) continue;
      const [elsewhere] = await rows<{ n: number }>(
        tx,
        sql`
          select count(*)::int as n from audit_events
          where event_type = 'agent.handoff_offered' and actor_user_id = ${userId}
            and payload->>'to' = ${member} and payload->>'task' = ${task}
            and payload->>'run' not in ${ids(runIds)}
        `,
      );
      for (const row of candidates)
        if (elsewhere?.n) unclear.add(row.thread_id);
        else threads.add(row.thread_id);
    }
    if (threads.size === before) break;
  }
  return [...unclear].filter((id) => !threads.has(id)).length;
}

/** The work items that carry one of these ids: in their payload as a whole value, or in their key. */
function namesOne(list: Iterable<string>) {
  return sql`exists (
    select 1 from ${ids(list)} as wanted(id)
    where position('"' || wanted.id || '"' in w.payload::text) > 0
      or w.key = wanted.id
      or (length(wanted.id) >= 16 and position(wanted.id in w.key) > 0)
  )`;
}

/**
 * The queued work, finished or not, that goes with the conversation, as a condition on `work_items w`: what
 * names it, its threads or a suggestion made from it, and its phone deliveries.
 */
async function itsWork(tx: Executor, channelId: string, threads: Set<string>) {
  // Suggestions made from this conversation, its check-in, or the task it is.
  const found = await rows<{ id: string }>(
    tx,
    sql`
      select id from proactive_suggestions
      where from_channel_id = ${channelId}
        or setting_id in (select id from proactive_settings where channel_id = ${channelId})
        or id in (select suggestion_id from openduet_tasks
          where channel_id = ${channelId} and suggestion_id is not null)
    `,
  );
  const suggestionIds = found.map((row) => row.id);
  return {
    suggestionIds,
    condition: sql`(${namesOne([channelId, ...threads, ...suggestionIds])}
      or (w.kind like 'delivery.%' and w.key in (
        select id from delivery_inbox where channel_id = ${channelId}
        union select id from delivery_outbox where channel_id = ${channelId})))`,
  };
}

type Work = Awaited<ReturnType<typeof itsWork>>;

/**
 * Row-locks the unfinished work until the transaction ends. A claim skips a locked row, so nothing here starts
 * after the check; a claim that is committing is waited for, and the check then sees it as running.
 */
async function holdWork(tx: Executor, work: Work) {
  await tx.execute(sql`
    select 1 from work_items w
    where w.finished_at is null and ${work.condition}
    for update
  `);
}

/** A claim a worker holds now. A summary job is not one: it has nothing left to write to. */
const LIVE_CLAIM = sql`w.finished_at is null and w.claimed_by is not null and w.lease_until > now()
  and w.kind <> 'channel.summary'`;

/** Another person's seat or words in the conversation. */
async function isShared(
  tx: Executor,
  userId: string,
  channelId: string,
  threads: Set<string>,
): Promise<boolean> {
  const [row] = await rows<{ shared: boolean }>(
    tx,
    sql`select exists (
      select 1 from channel_memberships where channel_id = ${channelId} and user_id <> ${userId}
      union all select 1 from intelligence_channel_mappings where channel_id = ${channelId} and user_id <> ${userId}
      union all select 1 from group_messages where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from group_bot_threads where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from attachments where channel_id = ${channelId} and uploaded_by <> ${userId}
      union all select 1 from voice_sessions where channel_id = ${channelId} and user_id <> ${userId}
      union all select 1 from saved_messages where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from delivery_bindings where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from routines where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from responsibilities where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from proactive_settings where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from openduet_tasks where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from openduet_pages where channel_id = ${channelId} and owner_user_id <> ${userId}
      union all select 1 from freeduet_threads where thread_id in ${ids(threads)} and user_id <> ${userId}
    ) as shared`,
  );
  return row?.shared === true;
}

/** Something that would still write into the conversation, or points at it and can act. */
async function standingRefusal(
  tx: Executor,
  channelId: string,
  threads: Set<string>,
  work: Work,
): Promise<ForeverRefusal | null> {
  const [row] = await rows<{
    approval: boolean;
    routine: boolean;
    standing_job: boolean;
    check_in: boolean;
    connection: boolean;
    running: boolean;
  }>(
    tx,
    sql`select
      exists (
        select 1 from approval_requests
        where (action->>'threadId' in ${ids(threads)} or action->>'askedIn' in ${ids(threads)})
          and (status = 'pending'
            or (status in ('approved', 'consumed') and decided_at > now() - ${APPROVAL_IN_FLIGHT}))
      ) as approval,
      exists (select 1 from routines where channel_id = ${channelId}) as routine,
      exists (
        select 1 from responsibilities where channel_id = ${channelId} and status <> 'completed'
      ) as standing_job,
      exists (
        select 1 from proactive_settings
        where channel_id = ${channelId} and enabled and enabled_by_person
      ) as check_in,
      exists (select 1 from delivery_bindings where channel_id = ${channelId} and enabled) as connection,
      (
        exists (
          select 1 from work_items w where ${LIVE_CLAIM} and ${work.condition}
        )
        or exists (
          select 1 from channels c, jsonb_each_text(
            case when jsonb_typeof(c.busy_claims) = 'object' then c.busy_claims else '{}'::jsonb end
          ) claim
          where c.id = ${channelId} and claim.value::numeric > extract(epoch from now()) * 1000
        )
        or exists (
          select 1 from routine_runs
          where channel_id = ${channelId} and status is null and finished_at is null
            and started_at > now() - interval '1 hour'
        )
        or exists (
          select 1 from responsibility_runs r join responsibilities p on p.id = r.responsibility_id
          where p.channel_id = ${channelId} and r.status = 'running'
        )
        or exists (select 1 from delivery_outbox where channel_id = ${channelId} and state = 'running')
        or exists (select 1 from delivery_inbox where channel_id = ${channelId} and state = 'running')
      ) as running
    `,
  );
  for (const reason of [
    "running",
    "approval",
    "routine",
    "standing_job",
    "check_in",
    "connection",
  ] as const)
    if (row?.[reason]) return reason;
  return null;
}

/** Takes every thread's run lock. False when a run holds one; the caller's rollback frees the others. */
async function lockThreads(
  tx: Executor,
  userId: string,
  threads: Set<string>,
): Promise<boolean> {
  if (threads.size === 0) return true;
  const runId = `delete-forever-${crypto.randomUUID()}`;
  const taken = await rows<{ thread_id: string }>(
    tx,
    sql`
      insert into freeduet_thread_locks (thread_id, run_id, user_id, agent_id, expires_at)
      select id, ${runId}, ${userId}, 'delete-forever', now() + interval '1 minute'
      from jsonb_array_elements_text(${JSON.stringify([...threads])}::text::jsonb) as wanted(id)
      on conflict (thread_id) do update
        set run_id = excluded.run_id, expires_at = excluded.expires_at
        where freeduet_thread_locks.expires_at <= now()
      returning thread_id
    `,
  );
  return taken.length === threads.size;
}

/** A conversation that stays: thrown to roll its savepoint back. */
class Kept extends Error {
  constructor(readonly reason: ForeverRefusal) {
    super(reason);
  }
}

/** Removes the conversation's rows. The caller has checked that it may. */
async function erase(
  tx: Transaction,
  channelId: string,
  threads: Set<string>,
  work: Work,
) {
  const [counts] = await rows<{
    runs: number;
    attachments: number;
    approvals: number;
  }>(
    tx,
    sql`select
      (select count(*)::int from freeduet_thread_runs where thread_id in ${ids(threads)}) as runs,
      (select count(*)::int from attachments where channel_id = ${channelId}) as attachments,
      (select count(*)::int from approval_requests
        where action->>'threadId' in ${ids(threads)} or action->>'askedIn' in ${ids(threads)}) as approvals`,
  );

  await tx.execute(sql`
    insert into freeduet_forgotten_threads (thread_id)
    select id from ${ids(threads)} as wanted(id)
    on conflict (thread_id) do nothing
  `);

  // Page pictures are kept by computer and tool call: read the calls before the runs go.
  await tx.execute(sql`
    delete from computer_page_frame f using (
      select t.agent_id as computer_id, event->>'toolCallId' as tool_call_id
      from freeduet_thread_runs r
        join freeduet_threads t on t.thread_id = r.thread_id,
        lateral jsonb_array_elements(r.events) event
      where r.thread_id in ${ids(threads)} and event->>'toolCallId' is not null
      union
      select action->>'botId', tool_call_id from approval_requests
      where action->>'threadId' in ${ids(threads)} or action->>'askedIn' in ${ids(threads)}
    ) calls
    where f.computer_id = calls.computer_id and f.tool_call_id = calls.tool_call_id
  `);

  await tx.execute(sql`
    delete from approval_requests
    where action->>'threadId' in ${ids(threads)} or action->>'askedIn' in ${ids(threads)}
  `);
  for (const table of [
    "sign_in_requests",
    "handoff_answers",
    "handoff_file_offers",
    "learning_thread_bindings",
    "freeduet_thread_locks",
  ])
    await tx.execute(
      sql`delete from ${sql.identifier(table)} where thread_id in ${ids(threads)}`,
    );
  await tx.execute(
    sql`update model_usage set thread_id = null where thread_id in ${ids(threads)}`,
  );

  // Queued hand-offs, open questions and every finished item that still quotes the conversation.
  const removed = await rows<{ live: boolean }>(
    tx,
    sql`delete from work_items w where ${work.condition}
      returning coalesce(${LIVE_CLAIM}, false) as live`,
  );
  // One that arrived after `holdWork` and was claimed before this: its worker is running.
  if (removed.some((row) => row.live)) throw new Kept("running");
  await tx.execute(
    sql`delete from proactive_suggestions where id in ${ids(work.suggestionIds)}`,
  );
  // A check-in the person switched off stays off; one the deployment made may come back in a new conversation.
  await tx.execute(sql`
    insert into default_opt_outs (owner_user_id, agent_id, feature)
    select owner_user_id, agent_id, 'proactive_research' from proactive_settings
    where channel_id = ${channelId} and not enabled
    on conflict do nothing
  `);
  await tx.execute(
    sql`delete from proactive_settings where channel_id = ${channelId}`,
  );

  // A finished standing job is a record of this conversation. Its trigger keys are revoked with it.
  const jobs = sql`(select id from responsibilities where channel_id = ${channelId})`;
  await tx.execute(sql`
    update credentials set revoked_at = now(), updated_at = now()
    where revoked_at is null and id in (
      select credential_id from responsibility_triggers where responsibility_id in ${jobs}
    )
  `);
  await tx.execute(sql`
    delete from responsibility_events where id in (
      select event_id from responsibility_runs where responsibility_id in ${jobs}
    ) and id not in (
      select event_id from responsibility_runs where responsibility_id not in ${jobs}
    )
  `);
  await tx.execute(
    sql`delete from responsibilities where channel_id = ${channelId}`,
  );

  // A routine moved elsewhere keeps its past runs, without what they said or where.
  await tx.execute(sql`
    update routine_runs set channel_id = null, error = null, waiting = null
    where channel_id = ${channelId}
  `);
  await tx.execute(
    sql`update openduet_pages set channel_id = null where channel_id = ${channelId}`,
  );

  /*
   * D484: a hand-off that began after the threads were listed has a side thread this deletion does not hold.
   * The removal itself returns what it took, so no link can arrive between a check and the delete. Throwing
   * brings the links back; asked again, that side thread is listed with the rest.
   * D487: the lock first. A link written before it is taken is seen by the delete; a later one waits for the
   * commit and is refused. A savepoint that is rolled back gives the lock back.
   */
  await holdHopLinks(tx);
  const links = await rows<{ thread_id: string }>(
    tx,
    sql`delete from freeduet_hop_threads
      where thread_id in ${ids(threads)} or asked_thread_id in ${ids(threads)}
      returning thread_id`,
  );
  if (links.some((link) => !threads.has(link.thread_id)))
    throw new Kept("running");
  // The runs go with their thread.
  await tx.execute(
    sql`delete from freeduet_threads where thread_id in ${ids(threads)}`,
  );
  // Memberships, messages of a group, attachments, stars, voice transcripts and phone links go with the channel.
  await tx.execute(sql`delete from channels where id = ${channelId}`);

  return {
    threads: threads.size,
    runs: counts?.runs ?? 0,
    attachments: counts?.attachments ?? 0,
    approvals: counts?.approvals ?? 0,
  };
}

/** Checks one conversation and removes it, or throws `Kept`. */
async function remove(
  tx: Transaction,
  userId: string,
  channelId: string,
  packageId: string | null,
) {
  if (packageId !== null) throw new Kept("package");
  const threads = await ownThreads(tx, channelId);
  const unclear = await scratchThreads(tx, userId, threads);
  if (await isShared(tx, userId, channelId, threads)) throw new Kept("shared");
  // Locks first, then the check: what the check does not find running cannot start afterwards.
  if (!(await lockThreads(tx, userId, threads))) throw new Kept("running");
  const work = await itsWork(tx, channelId, threads);
  await holdWork(tx, work);
  const standing = await standingRefusal(tx, channelId, threads, work);
  if (standing) throw new Kept(standing);
  const counts = await erase(tx, channelId, threads, work);
  return { counts, threadIds: [...threads], unclear };
}

export function createDeleteForever(
  database: Database,
  /** Undefined where no service is set up that keeps files by thread. */
  forgetFiles: ForgetFiles | undefined,
): DeleteForever {
  async function pendingFiles(): Promise<number> {
    const [row] = await rows<{ n: number }>(
      database,
      sql`select count(*)::int as n from freeduet_forgotten_threads where files_removed_at is null`,
    );
    return row?.n ?? 0;
  }

  async function retryFiles(): Promise<boolean> {
    const pending = (
      await rows<{ thread_id: string }>(
        database,
        sql`
          select thread_id from freeduet_forgotten_threads
          where files_removed_at is null order by forgotten_at, thread_id
        `,
      )
    ).map((row) => row.thread_id);
    let all = true;
    for (let from = 0; from < pending.length; from += FILE_BATCH) {
      const list = pending.slice(from, from + FILE_BATCH);
      const answer = await forgetFiles?.(list).catch(() => false as const);
      // Nothing confirmed: the service, or a whole store of its, failed. The next batch would fare the same.
      if (!answer) return false;
      // A thread that keeps failing is passed over, so the batches after it are still tried.
      const left = new Set(answer === true ? [] : answer.left);
      if (left.size > 0) all = false;
      await database.execute(sql`
        update freeduet_forgotten_threads set files_removed_at = now()
        where thread_id in ${ids(list.filter((id) => !left.has(id)))}
      `);
    }
    return all;
  }

  /** Whether files of these threads are still to be removed. A failure to remove or to look counts as yes. */
  async function filesGone(threadIds: string[]): Promise<boolean> {
    try {
      await retryFiles();
      const [row] = await rows<{ n: number }>(
        database,
        sql`
          select count(*)::int as n from freeduet_forgotten_threads
          where files_removed_at is null and thread_id in ${ids(threadIds)}
        `,
      );
      return row?.n === 0;
    } catch (error) {
      // The conversations are already deleted: this must not answer as if they were not.
      console.error(
        JSON.stringify({
          type: "delete-forever-files-failed",
          error: error instanceof Error ? error.name : "unknown",
        }),
      );
      return false;
    }
  }

  async function run(
    userId: string,
    wanted: (tx: Transaction) => Promise<string[]>,
    bulk: boolean,
  ): Promise<ForeverResult> {
    const result: ForeverResult = {
      deleted: [],
      refused: [],
      filesRemoved: true,
      filesRemovable: forgetFiles !== undefined,
      unclear: 0,
    };
    const threadIds: string[] = [];
    // D491: READ COMMITTED, stated. The removals after the links' lock must see what was committed while it was
    // waited for, and another default would keep the view of the first statement. The savepoints keep this level.
    await database.transaction(
      async (tx) => {
        // D487: one deletion at a time, taken while nothing is held. Two could otherwise wait for each other: one
        // holds the links' lock and reaches for a conversation the other has locked.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('freeduet:delete-forever:deletions', 0))`,
        );
        const totals = { threads: 0, runs: 0, attachments: 0, approvals: 0 };
        for (const channelId of await wanted(tx)) {
          // The row lock holds back a new attachment or message while this conversation is checked and removed.
          const [channel] = await rows<{
            package_id: string | null;
            deleted_at: unknown;
          }>(
            tx,
            sql`
            select c.package_id, c.deleted_at from channels c
            where c.id = ${channelId} and exists (
              select 1 from channel_memberships m where m.channel_id = c.id and m.user_id = ${userId}
            )
            for update
          `,
          );
          const refuse = (reason: ForeverRefusal) =>
            result.refused.push({ channelId, reason });
          if (!channel) {
            refuse("not_found");
            continue;
          }
          let gone: Awaited<ReturnType<typeof remove>>;
          try {
            // A savepoint each: one that stays gives its locks back and keeps every row.
            gone = await tx.transaction((one) =>
              remove(one, userId, channelId, channel.package_id),
            );
          } catch (error) {
            if (!(error instanceof Kept)) throw error;
            refuse(error.reason);
            continue;
          }
          for (const key of Object.keys(totals) as (keyof typeof totals)[])
            totals[key] += gone.counts[key];
          threadIds.push(...gone.threadIds);
          result.unclear += gone.unclear;
          result.deleted.push(channelId);
          // A hidden one is already off every list; a shown one has one member, the person.
          if (channel.deleted_at === null)
            await announceChannelActivity(tx, {
              channelId,
              memberIds: [userId],
              lastMessage: null,
              lastMessageAt: null,
              lastMessageAgentId: null,
              deleted: true,
            });
        }
        if (result.deleted.length === 0) return;
        // In the same transaction: nothing is deleted without its line. D487: through the audit store, so that the
        // audit taps hear it; they hear it before the commit.
        await recordAuditEvent(createAuditStore(tx as unknown as Database), {
          eventType: "channel.deleted_forever",
          targetType: "channel",
          ...(bulk ? {} : { targetId: result.deleted[0] }),
          actorUserId: userId,
          payload: {
            channelIds: result.deleted,
            channels: result.deleted.length,
            ...totals,
            refused: result.refused.length,
            unclear: result.unclear,
          },
        });
      },
      { isolationLevel: "read committed" },
    );
    result.filesRemoved = await filesGone(threadIds);
    return result;
  }

  return {
    async status(userId) {
      // A failed removal of files is tried again whenever the person looks.
      await retryFiles();
      const [row] = await rows<{ n: number }>(
        database,
        sql`
          select count(*)::int as n from channels c
          join channel_memberships m on m.channel_id = c.id and m.user_id = ${userId}
          where c.deleted_at is not null and c.package_id is null
        `,
      );
      return {
        hidden: row?.n ?? 0,
        filesPending: await pendingFiles(),
        filesRemovable: forgetFiles !== undefined,
      };
    },
    one: (userId, channelId) => run(userId, async () => [channelId], false),
    hidden: (userId) =>
      run(
        userId,
        async (tx) => {
          const found = await rows<{ id: string }>(
            tx,
            sql`
              select c.id from channels c
              join channel_memberships m on m.channel_id = c.id and m.user_id = ${userId}
              where c.deleted_at is not null and c.package_id is null
              order by c.id
            `,
          );
          return found.map((row) => row.id);
        },
        true,
      ),
    retryFiles,
  };
}
