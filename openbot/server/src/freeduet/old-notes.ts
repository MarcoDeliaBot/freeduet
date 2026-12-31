/**
 * D480 (docs/M1_PLAN.md, section 411): the old notes of the members that may hold a password, shown to the person,
 * who keeps or deletes each one. There is no automatic pass, no model and no tool: every call here is made by the
 * person's own routes (`old-notes-routes.ts`).
 *
 * A CANDIDATE is a note (or a weekly look-back) with a stored text that holds `[hidden]`, so a value may stand next
 * to it, or that cleaning it again would change. It is a try and not a proof: section 411 says what it misses.
 *
 * TWO STORES. The file in the member's workspace and, for a note, its row in `note_index`. Anything with a shell in the
 * workspace can write the file, so its content is data: the id comes from the file's name and never from inside it.
 *
 * DELETE. One database transaction: the row and the "kept" mark go, the file is overwritten, then the audit line is
 * written. When the write fails, the row, the mark and the line are not committed. A database and a computer are two
 * systems, so this is not atomic: a commit that fails after the write leaves the row, to be deleted again.
 *
 * WHICH COMPUTERS. A check asks a member's computer only when there is a record that a note was written for this person
 * on it, or when it is already running (`membersToCheck`). One member at a time, a few seconds of reading per request.
 *
 * The stored texts are never logged, never put in the audit trail and never in an error message.
 */
import { createHash } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { createAuditStore, recordAuditEvent } from "../audit";
import type { ComputerGateway } from "../computer/gateway";
import type { Database } from "../db/client";
import { auditEvents, noteIndex, oldNoteKeeps } from "../db/schema";
import {
  cleanNote,
  cleanNoteText,
  cleanReview,
  deletedText,
  isNoteId,
  isReviewId,
  NOTE_DROPPED_MAX,
  NOTE_FIELD_MAX,
  NOTE_MAX_BYTES,
  NOTES_FOLDER,
  notePath,
  REVIEW_KIND,
  REVIEW_MAX_CHARS,
} from "./notebook";
import type { ActorLike } from "./whiteboard-checkpoint";

/** The mark a text holds where a value was hidden (secret-phrases.ts). */
const HIDDEN_MARK = "[hidden]";

/** The stored texts of one copy, as written, by field. */
export type StoredTexts = Partial<
  Record<"asked" | "worked" | "corrected" | "dropped" | "text", string>
>;
type Stored = { file: StoredTexts | null; row: StoredTexts | null };

const LIMITS: Record<keyof StoredTexts, number> = {
  asked: NOTE_FIELD_MAX.asked,
  worked: NOTE_FIELD_MAX.worked,
  corrected: NOTE_FIELD_MAX.corrected,
  dropped: NOTE_DROPPED_MAX,
  text: REVIEW_MAX_CHARS,
};

/** The rule of section 411. Pure. */
export function isCandidateText(field: keyof StoredTexts, stored: string) {
  return (
    stored.includes(HIDDEN_MARK) ||
    cleanNoteText(stored, LIMITS[field]) !== stored
  );
}

function isCandidate(stored: Stored): boolean {
  return [stored.file, stored.row].some(
    (copy) =>
      copy !== null &&
      Object.entries(copy).some(([field, text]) =>
        isCandidateText(field as keyof StoredTexts, text),
      ),
  );
}

/** A hash of the stored texts of both copies: what "Keep" remembers, and what a press must have been shown. */
function versionOf(stored: Stored): string {
  const ordered = (copy: StoredTexts | null) =>
    copy &&
    (Object.keys(LIMITS) as (keyof StoredTexts)[]).map(
      (field) => copy[field] ?? null,
    );
  return createHash("sha256")
    .update(JSON.stringify([ordered(stored.file), ordered(stored.row)]))
    .digest("hex");
}

const OWNER = z.object({ owner: z.string(), bot: z.string() });
const NOTE = z.object({
  schema_version: z.literal(1),
  kind: z.literal("member-note"),
  freeduet: OWNER,
  note: z.object({
    asked: z.string(),
    worked: z.string(),
    corrected: z.string(),
    dropped: z.string().optional(),
  }),
});
const REVIEW = z.object({
  schema_version: z.literal(1),
  kind: z.literal(REVIEW_KIND),
  freeduet: OWNER,
  review: z.string(),
});

type FileState =
  /** This person's note or look-back of this member. */
  | { state: "texts"; texts: StoredTexts }
  /** No file, or the marker of a deleted one. */
  | { state: "none" }
  /** A file that names another person or member. */
  | { state: "foreign" }
  /** Not read: the computer refused or failed, or the file is not one this code can parse. */
  | { state: "unreadable" };

function parseStored(
  raw: string,
  id: string,
  ownerId: string,
  botId: string,
): FileState {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    // The parser's own message can quote the text, so it is dropped here.
    return { state: "unreadable" };
  }
  const kind = (json as { kind?: unknown } | null)?.kind;
  if (kind === "member-note-deleted" || kind === "member-review-deleted")
    return { state: "none" };
  const parsed = (isReviewId(id) ? REVIEW : NOTE).safeParse(json);
  if (!parsed.success) return { state: "unreadable" };
  const file = parsed.data;
  if (file.freeduet.owner !== ownerId || file.freeduet.bot !== botId)
    return { state: "foreign" };
  return {
    state: "texts",
    texts:
      file.kind === "member-note" ? { ...file.note } : { text: file.review },
  };
}

function isMissing(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "WorkspaceNotFoundError" ||
    /^There is no (?:file|folder) at /.test(error.message)
  );
}

function stampToIso(id: string): string {
  return `${id.slice(0, 4)}-${id.slice(4, 6)}-${id.slice(6, 8)}T${id.slice(8, 10)}:${id.slice(10, 12)}:${id.slice(12, 14)}Z`;
}

export type OldNote = {
  member: string;
  memberName: string;
  id: string;
  kind: "note" | "review";
  at: string;
  version: string;
  /** The text cleaned now, as the person's notebook shows it. */
  clean: StoredTexts;
};

/** One request's worth of one member's notes. */
export type OldNotesPage = {
  notes: OldNote[];
  /** Candidates the person chose to keep, which are not listed. */
  kept: number;
  /** Note files that could not be read or parsed. Their content is not shown. */
  unreadable: number;
  /** The member's notes folder could not be listed. */
  unreached: boolean;
  /** The member has more files than one listing returns. */
  partial: boolean;
  /** Ask again with this as `after`. Null when the member is done. */
  next: string | null;
};

/** After this long, a page stops and says where to go on. At least one note is looked at in each. */
export const PAGE_BUDGET_MS = 5_000;

export type DeleteOutcome = "deleted" | "changed" | "gone" | "failed";

export type OldNotesMember = { id: string; name: string };

export type OldNotesGateway = Pick<
  ComputerGateway,
  "listFiles" | "readFile" | "writeFile" | "status"
>;

export function createOldNotes(database: Database, gateway: OldNotesGateway) {
  const rowsOf = (ownerId: string, botId: string) =>
    database
      .select()
      .from(noteIndex)
      .where(
        and(
          eq(noteIndex.ownerUserId, ownerId),
          eq(noteIndex.memberBotId, botId),
        ),
      );
  const rowOf = (ownerId: string, botId: string, id: string) =>
    and(
      eq(noteIndex.ownerUserId, ownerId),
      eq(noteIndex.memberBotId, botId),
      eq(noteIndex.noteId, id),
    );
  const keepOf = (ownerId: string, botId: string, id: string) =>
    and(
      eq(oldNoteKeeps.ownerUserId, ownerId),
      eq(oldNoteKeeps.memberBotId, botId),
      eq(oldNoteKeeps.noteId, id),
    );
  const textsOf = (row: typeof noteIndex.$inferSelect): StoredTexts => ({
    asked: row.asked,
    worked: row.worked,
    corrected: row.corrected,
  });

  /** The note and look-back files in the folder, each with the size the listing gives. Throws when the computer cannot say. */
  async function listing(botId: string, actor: ActorLike) {
    let result: Awaited<ReturnType<OldNotesGateway["listFiles"]>>;
    try {
      result = await gateway.listFiles(botId, actor, { path: NOTES_FOLDER });
    } catch (error) {
      if (isMissing(error))
        return {
          ids: new Map<string, number | undefined>(),
          truncated: false,
        };
      throw error;
    }
    const ids = new Map<string, number | undefined>();
    for (const entry of result.entries) {
      if (entry.kind !== "file") continue;
      const id = entry.path.slice(NOTES_FOLDER.length + 1, -".json".length);
      if ((isNoteId(id) || isReviewId(id)) && entry.path === notePath(id))
        ids.set(id, entry.bytes);
    }
    return { ids, truncated: result.truncated };
  }

  async function readFile(
    botId: string,
    actor: ActorLike,
    ownerId: string,
    id: string,
    listedBytes?: number,
  ): Promise<FileState> {
    // The computer reads a file whole before it cuts it, so a large one is not asked for.
    if (listedBytes !== undefined && listedBytes > NOTE_MAX_BYTES)
      return { state: "unreadable" };
    try {
      const result = await gateway.readFile(botId, actor, {
        path: notePath(id),
      });
      if (result.truncated || result.bytes > NOTE_MAX_BYTES)
        return { state: "unreadable" };
      return parseStored(result.text, id, ownerId, botId);
    } catch (error) {
      return { state: isMissing(error) ? "none" : "unreadable" };
    }
  }

  /** Both copies of one note, as they are now. Null when the folder cannot be listed. */
  async function load(
    botId: string,
    actor: ActorLike,
    ownerId: string,
    id: string,
  ) {
    let files: Awaited<ReturnType<typeof listing>>;
    try {
      files = await listing(botId, actor);
    } catch {
      return null;
    }
    const [row] = await database
      .select()
      .from(noteIndex)
      .where(rowOf(ownerId, botId, id));
    // A listing cut short may leave out a file that is there, so a note with a row is asked for by name.
    const file: FileState =
      files.ids.has(id) || (files.truncated && row)
        ? await readFile(botId, actor, ownerId, id, files.ids.get(id))
        : { state: "none" };
    const stored: Stored = {
      file: file.state === "texts" ? file.texts : null,
      row: row ? textsOf(row) : null,
    };
    // A listing cut short cannot say that a file is not a plain one.
    const unlisted = !files.ids.has(id) && !files.truncated;
    return { file, stored, unlisted };
  }

  function shown(member: OldNotesMember, id: string, stored: Stored): OldNote {
    const review = isReviewId(id);
    return {
      member: member.id,
      memberName: member.name,
      id,
      kind: review ? "review" : "note",
      at: stampToIso(id),
      version: versionOf(stored),
      clean: review
        ? { text: cleanReview(stored.file?.text) }
        : cleanNote(
            stored.row
              ? { ...stored.row, dropped: stored.file?.dropped }
              : (stored.file ?? {}),
          ),
    };
  }

  return {
    /**
     * The members whose computer a check asks: those with a note row of this person, those where the audit trail
     * holds a write of a note file made as this person, and those whose computer is already running. Asking the state
     * of a computer starts nothing.
     */
    async membersToCheck(
      members: readonly OldNotesMember[],
      ownerId: string,
    ): Promise<OldNotesMember[]> {
      if (members.length === 0) return [];
      const ids = members.map((member) => member.id);
      const rows = await database
        .selectDistinct({ member: noteIndex.memberBotId })
        .from(noteIndex)
        .where(
          and(
            eq(noteIndex.ownerUserId, ownerId),
            inArray(noteIndex.memberBotId, ids),
          ),
        );
      const written = await database
        .selectDistinct({ member: auditEvents.targetId })
        .from(auditEvents)
        .where(
          and(
            eq(auditEvents.targetType, "computer"),
            inArray(auditEvents.targetId, ids),
            sql`${auditEvents.payload}->>'actor' = ${ownerId}`,
            sql`${auditEvents.payload}->>'action' = 'computer_write_file'`,
            sql`starts_with(${auditEvents.payload}->>'file', ${`${NOTES_FOLDER}/`}::text)`,
          ),
        );
      const recorded = new Set([...rows, ...written].map((row) => row.member));
      const asked = await Promise.all(
        members.map(async (member) => {
          if (recorded.has(member.id)) return true;
          try {
            return (await gateway.status(member.id)).state === "ready";
          } catch {
            return false;
          }
        }),
      );
      return members.filter((_, index) => asked[index]);
    },

    /**
     * Look at one member's notes, newest first, from after `after`. Reads each file through the computer gateway, as
     * the person.
     */
    async checkMember(
      member: OldNotesMember,
      actor: ActorLike,
      ownerId: string,
      options: { after?: string; budgetMs?: number } = {},
    ): Promise<OldNotesPage> {
      const started = Date.now();
      const budget = options.budgetMs ?? PAGE_BUDGET_MS;
      const found: OldNotesPage = {
        notes: [],
        kept: 0,
        unreadable: 0,
        unreached: false,
        partial: false,
        next: null,
      };
      let files: Awaited<ReturnType<typeof listing>>;
      try {
        files = await listing(member.id, actor);
      } catch {
        return { ...found, unreached: true };
      }
      found.partial = files.truncated;
      const rows = new Map(
        (await rowsOf(ownerId, member.id)).map((row) => [row.noteId, row]),
      );
      const marks = new Map(
        (
          await database
            .select()
            .from(oldNoteKeeps)
            .where(
              and(
                eq(oldNoteKeeps.ownerUserId, ownerId),
                eq(oldNoteKeeps.memberBotId, member.id),
              ),
            )
        ).map((mark) => [mark.noteId, mark.version]),
      );
      const after = options.after;
      const ids = [...new Set([...files.ids.keys(), ...rows.keys()])]
        .filter((id) => isNoteId(id) || isReviewId(id))
        .filter((id) => after === undefined || id < after)
        .sort()
        .reverse();
      for (const [index, id] of ids.entries()) {
        const row = rows.get(id);
        const file: FileState =
          files.ids.has(id) || (files.truncated && row)
            ? await readFile(member.id, actor, ownerId, id, files.ids.get(id))
            : { state: "none" };
        if (file.state === "unreadable") found.unreadable += 1;
        const stored: Stored = {
          file: file.state === "texts" ? file.texts : null,
          row: row ? textsOf(row) : null,
        };
        if (isCandidate(stored)) {
          if (marks.get(id) === versionOf(stored)) found.kept += 1;
          else found.notes.push(shown(member, id, stored));
        }
        if (index < ids.length - 1 && Date.now() - started >= budget) {
          found.next = id;
          break;
        }
      }
      return found;
    },

    /** The stored texts of one note of this person, for the person's screen only. Null when there is none. */
    async stored(
      botId: string,
      actor: ActorLike,
      ownerId: string,
      id: string,
    ): Promise<Stored | null> {
      if (!isNoteId(id) && !isReviewId(id)) return null;
      const now = await load(botId, actor, ownerId, id);
      if (!now || (!now.stored.file && !now.stored.row)) return null;
      return now.stored;
    },

    /** Remember that the person keeps this note as it was shown to them. */
    async keep(
      botId: string,
      actor: ActorLike,
      ownerId: string,
      id: string,
      version: string,
    ): Promise<"kept" | "changed" | "failed"> {
      if (!isNoteId(id) && !isReviewId(id)) return "changed";
      const now = await load(botId, actor, ownerId, id);
      if (!now) return "failed";
      if (versionOf(now.stored) !== version) return "changed";
      if (!now.stored.file && !now.stored.row) return "changed";
      await database
        .insert(oldNoteKeeps)
        .values({
          ownerUserId: ownerId,
          memberBotId: botId,
          noteId: id,
          version,
        })
        .onConflictDoUpdate({
          target: [
            oldNoteKeeps.ownerUserId,
            oldNoteKeeps.memberBotId,
            oldNoteKeeps.noteId,
          ],
          set: { version, keptAt: new Date() },
        });
      return "kept";
    },

    /** Delete one note as it was shown to the person: the file's text and its row. See the top of this file. */
    async remove(
      botId: string,
      actor: ActorLike,
      ownerId: string,
      id: string,
      version: string,
    ): Promise<DeleteOutcome> {
      if (!isNoteId(id) && !isReviewId(id)) return "gone";
      const now = await load(botId, actor, ownerId, id);
      if (!now) return "failed";
      const { file, stored, unlisted } = now;
      if (!stored.file && !stored.row)
        return file.state === "unreadable" ? "failed" : "gone";
      if (versionOf(stored) !== version) return "changed";
      // Something at the path that the listing does not give as a plain file (a link, a folder) may still hold the
      // text: nothing is deleted.
      if (
        unlisted &&
        (await readFile(botId, actor, ownerId, id)).state !== "none"
      )
        return "failed";
      // A file that is not this person's note is overwritten only when their row says it was.
      const overwrite =
        file.state === "texts" ||
        (stored.row !== null && file.state !== "none");
      const review = isReviewId(id);
      try {
        return await database.transaction(async (tx) => {
          const removed = await tx
            .delete(noteIndex)
            .where(rowOf(ownerId, botId, id))
            .returning();
          const gone = removed[0];
          // The row was rewritten since it was read above: leave all as it is.
          if (
            gone &&
            (!stored.row ||
              gone.asked !== stored.row.asked ||
              gone.worked !== stored.row.worked ||
              gone.corrected !== stored.row.corrected)
          )
            throw new Changed();
          await tx.delete(oldNoteKeeps).where(keepOf(ownerId, botId, id));
          // A write that fails commits nothing above.
          if (overwrite)
            await gateway.writeFile(botId, actor, {
              path: notePath(id),
              contents: deletedText(
                undefined,
                review ? "member-review-deleted" : "member-note-deleted",
              ),
            });
          // Through the audit store, on this transaction, so that the audit exports hear it too. Last, so that they
          // hear nothing of a delete whose write failed.
          await recordAuditEvent(createAuditStore(tx as unknown as Database), {
            eventType: "note.old_deleted",
            targetType: "note",
            targetId: id,
            actorUserId: ownerId,
            payload: {
              member: botId,
              kind: review ? "review" : "note",
              files: overwrite ? 1 : 0,
              rows: removed.length,
            },
          });
          return "deleted" as const;
        });
      } catch (error) {
        return error instanceof Changed ? "changed" : "failed";
      }
    },
  };
}

class Changed extends Error {}

export type OldNotes = ReturnType<typeof createOldNotes>;
