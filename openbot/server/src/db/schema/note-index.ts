import {
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { users } from "./core";

/**
 * D446: the server's own copy of each member's notebook note (docs/design/lessons-to-skills.md 3.1). The
 * note file in the member's workspace stays as it is; this copy is what the member's next notes are chosen
 * from, and a shell in the workspace cannot change it.
 *
 * One row per person, member and note. The three texts are the cleaned ones, never the raw ones; `dropped`
 * and the weekly look-backs are not here. `kind` is empty until a later slice sorts notes. A row is really
 * deleted when the person deletes the note, and by a trigger when the person deletes the member or its row is
 * really deleted (migration 0088). A member the tenant package retires keeps its rows, unread while retired.
 */
export const noteIndex = pgTable(
  "note_index",
  {
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    memberBotId: text("member_bot_id").notNull(),
    /** The note file's name without folder and ending: the time, then the hop's run name. */
    noteId: text("note_id").notNull(),
    asked: text("asked").notNull(),
    worked: text("worked").notNull(),
    corrected: text("corrected").notNull(),
    notedAt: timestamp("noted_at", { withTimezone: true }).notNull(),
    kind: text("kind"),
  },
  (table) => [
    primaryKey({
      columns: [table.ownerUserId, table.memberBotId, table.noteId],
    }),
    index("note_index_member_idx").on(table.memberBotId),
  ],
);
