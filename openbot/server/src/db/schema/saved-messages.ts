import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { channels, users } from "./core";

/**
 * A message the person starred ("Salva"), kept for them alone (docs/M1_PLAN.md D262).
 *
 * One row per person and message: the owner, the conversation and the member it was said in, a snapshot of
 * the text up to a cap (so the list still reads if the thread is long gone), and when it was starred.
 * NEVER READ BY A MEMBER: no turn, tool or hand-off loads this table, so a star reaches a member only if
 * the person pastes it. Deleted with the person, with the conversation (the route that hides a conversation
 * also deletes its stars; the foreign key covers a hard delete) and when the person removes the star.
 */
export const savedMessages = pgTable(
  "saved_messages",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    channelId: text("channel_id")
      .notNull()
      .references(() => channels.id, { onDelete: "cascade" }),
    memberId: text("member_id").notNull(),
    messageId: text("message_id").notNull(),
    role: text("role").notNull(),
    text: text("text").notNull(),
    messageAt: timestamp("message_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("saved_messages_owner_idx").on(table.ownerUserId, table.createdAt),
    uniqueIndex("saved_messages_once").on(
      table.ownerUserId,
      table.channelId,
      table.messageId,
    ),
  ],
);
