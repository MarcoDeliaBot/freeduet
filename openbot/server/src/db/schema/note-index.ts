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

/**
 * D480: an old note the person looked at and chose to keep (freeduet/old-notes.ts). `version` is a hash of the
 * note's stored texts at that moment, so the note is shown again only when they change. It holds no text. A trigger
 * removes the mark when the note's index row is deleted (migration 0093).
 */
export const oldNoteKeeps = pgTable(
  "old_note_keeps",
  {
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    memberBotId: text("member_bot_id").notNull(),
    /** A note's or a weekly look-back's id, as in `note_index.note_id`. */
    noteId: text("note_id").notNull(),
    version: text("version").notNull(),
    keptAt: timestamp("kept_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.ownerUserId, table.memberBotId, table.noteId],
    }),
  ],
);
