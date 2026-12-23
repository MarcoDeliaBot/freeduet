import {
  bigint,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./core";
import { jsonb } from "./json";

/**
 * A file a colleague offered while working on a hand-off (docs/M1_PLAN.md D177).
 *
 * One row per file: whose hand-off (`owner_user_id`), the conversation that asked (`thread_id`), the Bot
 * that asked (`asker_bot_id`) and the member whose computer holds the file (`member_bot_id`), the path in
 * that member's workspace and the facts the card draws. NEVER THE BYTES and never a link: the card's
 * Download button goes through the computer download route, which decides again.
 *
 * `copy_path` is where the server put a read-only copy for the Bot that asked, in that Bot's OWN
 * workspace (`in/<member>/<name>`), so it can check the delivery (D159). Null with a `copy_note` that says
 * why no copy was made (binary, over the write limit, a script, the asker's computer is off).
 */
export const handoffFileOffers = pgTable(
  "handoff_file_offers",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    threadId: text("thread_id").notNull(),
    hopRunId: text("hop_run_id").notNull(),
    askerBotId: text("asker_bot_id").notNull(),
    memberBotId: text("member_bot_id").notNull(),
    path: text("path").notNull(),
    name: text("name").notNull(),
    bytes: bigint("bytes", { mode: "number" }).notNull(),
    copyPath: text("copy_path"),
    copyNote: text("copy_note"),
    /** D420: the server's check of an offered `.html` page, as `OfferedCheck` (shared/member-file.ts). */
    pageCheck: jsonb("page_check"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("handoff_file_offers_thread_idx").on(
      table.ownerUserId,
      table.threadId,
    ),
    uniqueIndex("handoff_file_offers_once").on(
      table.ownerUserId,
      table.threadId,
      table.hopRunId,
      table.memberBotId,
      table.path,
    ),
  ],
);

/**
 * What a colleague said in a hand-off, kept for the conversation that asked (docs/M1_PLAN.md D330).
 *
 * The colleague works in a scratch thread of its own that no channel shows, so its words were carried to
 * the Bot that asked as a relay and the person saw only that Bot's summary. One row per hop (`hop_key`, the
 * hand-off queue's key; a hop resumed after a card has its own key): who asked (`owner_user_id`), the
 * conversation (`thread_id`), the Bot that asked, the member who spoke and what it said. The app draws the
 * text as a message of that member under the hand-off line. Nothing in it is read back to a model.
 */
export const handoffAnswers = pgTable(
  "handoff_answers",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    threadId: text("thread_id").notNull(),
    hopKey: text("hop_key").notNull(),
    askerBotId: text("asker_bot_id").notNull(),
    memberBotId: text("member_bot_id").notNull(),
    answer: text("answer").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("handoff_answers_thread_idx").on(table.ownerUserId, table.threadId),
    uniqueIndex("handoff_answers_once").on(
      table.ownerUserId,
      table.threadId,
      table.hopKey,
    ),
  ],
);
