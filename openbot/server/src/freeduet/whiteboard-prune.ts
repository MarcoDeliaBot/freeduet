/**
 * Finished whiteboards are cleared after 30 days (D269).
 *
 * WHY. A task's whiteboard is kept as a checkpoint file in the member's own workspace
 * (`.ai/handoff/<run>/history/whiteboard.json`, D248). Without an end, every finished plan stays on the member's computer
 * for ever. The maintainer decided (29 November 2026) that such a file goes 30 days after its task finished.
 *
 * "CLEARED" IS AN OVERWRITE, NOT A DELETE. The computer has no call that removes a file (the notebook, D267, says the same),
 * so the file is overwritten with a marker that holds no text (`kind: "whiteboard-cleared"`, the time), through the same
 * gateway call (`writeFile`) as every board write: same policy, same audit row. The plan's text is gone from the computer; the
 * folder and the file name (a hash) stay. A true removal needs a new call on the computer: left to the maintainer.
 * A marker is not a checkpoint (`parseCheckpoint` refuses it), so it is never resumed and never shown.
 *
 * HOW THE END IS KNOWN, NEVER FROM TEXT THE MODEL WROTE. From two server-made times: the board's own `updatedAt` (the server's
 * clock when the server last wrote the board; the board is closed with its hop, so this is the last write of the task), and,
 * while the hop's row is still on the queue, the row's `finished_at` (the database's clock). The later of the two counts. The
 * hop rows are dropped a day after they end (`REAP_OLDER_THAN_MS` in `handoff-runner.ts`), so the file's own time is what
 * decides in practice; the row is read only to keep a board whose hop is still open or may be tried again.
 *
 * WHEN IT RUNS. When a hop starts on a member's computer (the computer is then on and in use), at most once a day for one person
 * and member, in the background; a failure of any kind (computer off or unreachable, a rule that refuses the file call) skips
 * that sweep without error and without a message. There is no timer and no walk over other people's computers.
 *
 * WHAT IT TOUCHES. Only the listing of `.ai/handoff` of this member's own workspace, and only a path of exactly the form
 * `.ai/handoff/hop-<24 hex>/history/whiteboard.json` whose run name is the hash of the hop named inside the file. The path
 * to write is rebuilt from that hop (`checkpointPath`), never taken from the listing or from a model. A file that does not
 * name this person and this member, a marker, a file that is not a checkpoint, one over the size cap, and one whose time is
 * in the future are left as they are.
 */
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { HANDOFF_KIND } from "../agents/handoff";
import type { Database } from "../db/client";
import { workItems } from "../db/schema";
import {
  type ActorLike,
  CHECKPOINT_FOLDER,
  CHECKPOINT_MAX_BYTES,
  CHECKPOINT_SCHEMA_VERSION,
  CHECKPOINT_WRITER,
  type CheckpointGateway,
  checkpointPath,
  checkpointRun,
} from "./whiteboard-checkpoint";
import { handoffNoteKey } from "./work-status";

/** A board is cleared this long after its task ended. */
export const BOARD_KEEP_MS = 30 * 24 * 60 * 60 * 1000;
/** One sweep per person and member at most this often. */
export const PRUNE_EVERY_MS = 24 * 60 * 60 * 1000;
/** Files looked at in one sweep; a computer holding more is cleared over the next sweeps. */
export const PRUNE_FILES_MAX = 200;

/** The one path form a sweep may touch. */
const BOARD_FILE =
  /^\.ai\/handoff\/(hop-[0-9a-f]{24})\/history\/whiteboard\.json$/;

export function isBoardPath(path: string): boolean {
  return BOARD_FILE.test(path);
}

export const CLEARED_KIND = "whiteboard-cleared";

export function clearedText(nowIso: string = new Date().toISOString()): string {
  return `${JSON.stringify({
    schema_version: CHECKPOINT_SCHEMA_VERSION,
    writer_version: CHECKPOINT_WRITER,
    kind: CLEARED_KIND,
    cleared_at: nowIso,
  })}\n`;
}

export type HopState = { open: boolean; endedAtMs: number | null };
/** What the queue says of this member's hops for this person, by the hop's key (as the checkpoint names it). */
export type HopsOf = (who: {
  ownerId: string;
  botId: string;
}) => Promise<Map<string, HopState>>;

/** The hops' rows of one person and member (a bounded read of the queue). */
export function hopsFromQueue(database: Database): HopsOf {
  return async ({ ownerId, botId }) => {
    const mine = and(
      eq(workItems.kind, HANDOFF_KIND),
      sql`${workItems.payload}->>'actorId' = ${ownerId}`,
      sql`${workItems.payload}->>'toBotId' = ${botId}`,
      sql`${workItems.payload}->>'answerIn' is null`,
    );
    // The hops not finished are read on their own, with no window, so an open hop is always known however many newer
    // rows there are; the finished ones (their end times) are the newest 500.
    const [unfinished, finished] = await Promise.all([
      database
        .select({
          payload: workItems.payload,
          finishedAt: workItems.finishedAt,
        })
        .from(workItems)
        .where(and(mine, isNull(workItems.finishedAt))),
      database
        .select({
          payload: workItems.payload,
          finishedAt: workItems.finishedAt,
        })
        .from(workItems)
        .where(and(mine, isNotNull(workItems.finishedAt)))
        .orderBy(desc(workItems.createdAt))
        .limit(500),
    ]);
    const found = new Map<string, HopState>();
    for (const row of [...unfinished, ...finished]) {
      const key = handoffNoteKey(
        row.payload as Parameters<typeof handoffNoteKey>[0],
      );
      const before = found.get(key) ?? { open: false, endedAtMs: null };
      found.set(key, {
        // A row not finished (running, waiting, or given up and still on "Try again") is a hop that may go on.
        open: before.open || row.finishedAt === null,
        endedAtMs: Math.max(
          before.endedAtMs ?? 0,
          row.finishedAt?.getTime() ?? 0,
        ),
      });
    }
    return found;
  };
}

export type PruneGateway = CheckpointGateway &
  Pick<import("../computer/gateway").ComputerGateway, "listFiles">;

export type PruneReport = { cleared: number; kept: number; skipped: boolean };

/** The fields of a checkpoint a sweep needs; anything else in the file is not read. */
function readFields(text: string): {
  owner: string;
  bot: string;
  hop: string;
  updatedAt: number;
} | null {
  if (Buffer.byteLength(text, "utf8") > CHECKPOINT_MAX_BYTES) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (raw === null || typeof raw !== "object") return null;
  const file = raw as {
    schema_version?: unknown;
    kind?: unknown;
    freeduet?: { owner?: unknown; bot?: unknown; hop?: unknown };
    whiteboard?: { updatedAt?: unknown };
  };
  if (file.schema_version !== CHECKPOINT_SCHEMA_VERSION) return null;
  if (file.kind === CLEARED_KIND) return null;
  const { owner, bot, hop } = file.freeduet ?? {};
  const updatedAt = file.whiteboard?.updatedAt;
  if (
    typeof owner !== "string" ||
    typeof bot !== "string" ||
    typeof hop !== "string" ||
    typeof updatedAt !== "number" ||
    !Number.isFinite(updatedAt)
  )
    return null;
  return { owner, bot, hop, updatedAt };
}

export function createBoardPruner(options: {
  gateway: PruneGateway;
  hopsOf: HopsOf;
  /** Test seam: the clock, in ms. */
  now?: () => number;
}) {
  const { gateway, hopsOf } = options;
  const clock = options.now ?? Date.now;
  const lastSweep = new Map<string, number>();

  async function sweep(
    who: { ownerId: string; botId: string },
    actor: ActorLike,
  ): Promise<PruneReport> {
    const report: PruneReport = { cleared: 0, kept: 0, skipped: false };
    let listed: Awaited<ReturnType<PruneGateway["listFiles"]>>;
    try {
      listed = await gateway.listFiles(who.botId, actor, {
        path: CHECKPOINT_FOLDER,
      });
    } catch {
      // A computer that is off, a folder not made yet, a rule that refuses the listing: nothing to do, no error.
      return { ...report, skipped: true };
    }
    const paths = listed.entries
      .filter((entry) => entry.kind === "file" && isBoardPath(entry.path))
      .map((entry) => entry.path)
      .slice(0, PRUNE_FILES_MAX);
    if (paths.length === 0) return report;
    let hops: Map<string, HopState>;
    try {
      hops = await hopsOf(who);
    } catch {
      // Without the queue's word on which hops are open nothing is cleared.
      return { ...report, skipped: true };
    }
    for (const path of paths) {
      try {
        const result = await gateway.readFile(who.botId, actor, { path });
        const fields =
          result.truncated || result.bytes > CHECKPOINT_MAX_BYTES
            ? null
            : readFields(result.text);
        if (
          !fields ||
          fields.owner !== who.ownerId ||
          fields.bot !== who.botId ||
          // Defence in depth (the listing is already pattern-checked): the path must be the one this file's own hop gives, so a copied or renamed file is not touched
          checkpointPath(fields.hop) !== path ||
          !path.includes(`/${checkpointRun(fields.hop)}/`)
        ) {
          report.kept += 1;
          continue;
        }
        const now = clock();
        const state = hops.get(fields.hop);
        const endedAt = Math.max(fields.updatedAt, state?.endedAtMs ?? 0);
        if (
          state?.open ||
          fields.updatedAt > now ||
          now - endedAt < BOARD_KEEP_MS
        ) {
          report.kept += 1;
          continue;
        }
        await gateway.writeFile(who.botId, actor, {
          path: checkpointPath(fields.hop),
          contents: clearedText(new Date(now).toISOString()),
        });
        report.cleared += 1;
      } catch {
        // One structured line, no file content.
        console.warn(
          JSON.stringify({
            type: "whiteboard-prune-file-failed",
            botId: who.botId,
          }),
        );
        report.kept += 1;
      }
    }
    return report;
  }

  return {
    sweep,
    /** Start a sweep in the background unless one ran for this person and member in the last day. Never throws. */
    maybeSweep(
      who: { ownerId: string; botId: string },
      actor: ActorLike,
    ): void {
      const key = `${who.ownerId}\u0000${who.botId}`;
      const now = clock();
      const last = lastSweep.get(key);
      if (last !== undefined && now - last < PRUNE_EVERY_MS) return;
      lastSweep.set(key, now);
      void sweep(who, actor).catch(() => undefined);
    },
  };
}

export type BoardPruner = ReturnType<typeof createBoardPruner>;
