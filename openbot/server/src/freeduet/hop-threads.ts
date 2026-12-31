/** D479: ties a forward hop's scratch thread to the conversation that asked, for deleting it for good. */
import { sql } from "drizzle-orm";
import type { Database } from "../db/client";

export function createHopThreadLink(database: Database) {
  return async (input: { threadId: string; askedThreadId: string }) => {
    await database.execute(sql`
      insert into freeduet_hop_threads (thread_id, asked_thread_id)
      values (${input.threadId}, ${input.askedThreadId})
      on conflict (thread_id) do nothing
    `);
  };
}
