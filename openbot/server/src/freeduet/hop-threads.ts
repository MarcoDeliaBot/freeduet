/**
 * D479: ties a forward hop's scratch thread to the conversation that asked, for deleting it for good.
 *
 * D487: the tie is refused once the asking thread is deleted for good, and no tie is written while a deletion
 * removes them. One advisory lock, held to the end of a transaction: a link takes it shared, a deletion takes
 * it exclusive just before it removes the links. A link takes it first, holding nothing else, and then waits
 * for no row, so no deadlock can include it. It names no thread row, so an asking thread without one is
 * covered too.
 */
import { sql } from "drizzle-orm";
import type { Database } from "../db/client";
import { rowsOf } from "./threads/runs";

const LINKS_LOCK = sql`hashtextextended('freeduet:delete-forever:links', 0)`;

/** The asking conversation is deleted for good. The hop runner ends such a hop: trying again changes nothing. */
export class AskingThreadForgottenError extends Error {
  override name = "AskingThreadForgottenError";
  constructor() {
    super(
      "This hand-off was not run: the conversation that asked for it was deleted for good.",
    );
  }
}

/**
 * D491: taken by the first creation of a thread (`threads/store.ts`), the way a link takes it: as a statement of
 * its own, while the transaction holds nothing else.
 */
export async function shareHopLinks(tx: Pick<Database, "execute">) {
  await tx.execute(sql`select pg_advisory_xact_lock_shared(${LINKS_LOCK})`);
}

/** For a deletion: waits for the links being written, and holds new ones back until `tx` ends. */
export async function holdHopLinks(tx: Pick<Database, "execute">) {
  await tx.execute(sql`select pg_advisory_xact_lock(${LINKS_LOCK})`);
}

export function createHopThreadLink(database: Database) {
  return async (input: { threadId: string; askedThreadId: string }) => {
    // D491: READ COMMITTED, stated, so the insert sees what was committed during the wait for the lock.
    await database.transaction(
      async (tx) => {
        // A statement of its own: the insert below then sees what a deletion it waited for committed.
        await tx.execute(
          sql`select pg_advisory_xact_lock_shared(${LINKS_LOCK})`,
        );
        const made = await rowsOf<{ thread_id: string }>(
          tx,
          sql`
          insert into freeduet_hop_threads (thread_id, asked_thread_id)
          select ${input.threadId}, ${input.askedThreadId}
          where not exists (
            select 1 from freeduet_forgotten_threads where thread_id = ${input.askedThreadId}
          )
          on conflict (thread_id) do nothing
          returning thread_id
        `,
        );
        // The thread id is new for each attempt, so no row means the asking thread is forgotten.
        if (made.length === 0) throw new AskingThreadForgottenError();
      },
      { isolationLevel: "read committed" },
    );
  };
}
