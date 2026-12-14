/**
 * The whiteboard (D190) kept as an ai-continuity checkpoint FILE in the member's own computer (D248).
 *
 * WHY. The board was a map in the server's memory and a restart lost it, with the plan of a task that was running. The
 * maintainer asked (29 November 2026) for the maintainer's own checkpoint format, so that the board survives a restart of
 * FreeDuet and of the computer, and a task cut short by a restart can be taken up again from it. The format is the
 * `project-continuity` checkpoint of the MIT project ai-continuity (see NOTICE.md): `schema_version` 1, a `run`, an `agent`, a
 * `phase` (planned, in-progress, blocked, complete) and a `state` of `objective` and the lists constraints, completed,
 * decisions, in_progress, changed_files, verification, blockers, next_steps. This file is our own small writer and reader in
 * TypeScript; no script of theirs is carried.
 *
 * WHERE. In the member's workspace, which is a volume (`agent-workspace:/workspace` in `openbot/docker-compose.yml`, a
 * `workspace` volume claim in the chart's computer StatefulSet), at `.ai/handoff/<run>/history/whiteboard.json`. The
 * folder names are the ones ai-continuity's own tools read (`history/*.json`, newest by name); the one file is written
 * again at each update, so a task holds one file and not one per save.
 *
 * WHAT THE FILE HOLDS. The checkpoint's `state` is made from the board for another AI or a person who opens the file; the
 * exact board is kept beside it under `whiteboard` (the four states of a part do not fit the checkpoint's lists without
 * loss), with `freeduet.owner`, `freeduet.bot` and `freeduet.hop` so a file is read back only for its own task.
 *
 * NO PATH FROM A CLIENT OR A MODEL. The run name is made here from the hop's key (a hash), so no caller names a path.
 *
 * THE WRITE goes through the same gateway call a file write of the member's own computer goes through
 * (`gateway.writeBookkeeping`, D361): same policy and audit row as a file of the member, but no reviewer and no card, and the row says it is FreeDuet's own bookkeeping. A failure (no computer, a rule that refuses it) never fails the tool:
 * the board stays in memory and the tool says it was not kept on the computer. THE READ goes through `gateway.readFile`,
 * as the person (the mirror) or as the member (resume): the same access check and audit row as a file read.
 *
 * REFUSED, WITH A SENTENCE: a file over `CHECKPOINT_MAX_BYTES`, one that is not JSON, one that is not a checkpoint of this
 * kind, one of another task, member or person. A refused file is never repaired and never shown.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { handoffInitiator } from "../audit";
import type { ComputerGateway } from "../computer/gateway";
import { markUntrusted } from "../untrusted-content";
import {
  type Board,
  boardView,
  DELIVER_MAX,
  PART_STATES,
  PART_TEXT_MAX,
  PARTS_MAX,
  PLAN_MAX,
  UNDERSTAND_MAX,
} from "./whiteboard";

/** The folder ai-continuity keeps its checkpoints in, from the workspace root. */
export const CHECKPOINT_FOLDER = ".ai/handoff";
/** A board holds under 4,000 characters; a file over this is not ours (the computer reads 64,000 bytes at most). */
export const CHECKPOINT_MAX_BYTES = 32_000;
export const CHECKPOINT_SCHEMA_VERSION = 1;
export const CHECKPOINT_WRITER = "freeduet-whiteboard-1";

const PHASES = ["planned", "in-progress", "blocked", "complete"] as const;
type Phase = (typeof PHASES)[number];

/** The run name of a hop: lowercase slug, no text of the hop in it. */
export function checkpointRun(hopKey: string): string {
  return `hop-${createHash("sha256").update(hopKey).digest("hex").slice(0, 24)}`;
}

export function checkpointPath(hopKey: string): string {
  return `${CHECKPOINT_FOLDER}/${checkpointRun(hopKey)}/history/whiteboard.json`;
}

type Who = { key: string; ownerId: string; botId: string };

/** The phase ai-continuity would give this board. */
function phaseOf(board: Board): Phase {
  const states = [
    ...board.parts.map((part) => part.state),
    board.join,
    board.retest,
  ];
  if (board.parts.some((part) => part.state === "failed")) return "blocked";
  if (
    board.parts.length > 0 &&
    states.every((state) => state === "tested") &&
    board.deliver.trim() !== ""
  )
    return "complete";
  if (
    board.parts.length === 0 ||
    (states.every((state) => state === "to do") && board.deliver === "")
  )
    return "planned";
  return "in-progress";
}

/** The checkpoint's own state, derived from the board (so another AI or a person can read it). */
function stateOf(board: Board, phase: Phase) {
  const parts = (state: string) =>
    board.parts
      .filter((part) => part.state === state)
      .map((part) => part.text)
      .filter((text) => text.trim() !== "");
  const completed = parts("tested");
  const todo = parts("to do");
  const next = [...parts("doing"), ...todo];
  if (board.join !== "tested") next.push("Join the parts");
  if (board.retest !== "tested") next.push("Test the whole again");
  if (board.deliver.trim() === "") next.push("Deliver, with the evidence");
  const verification = [
    ...completed.map((text) => `Tested: ${text}`),
    `Join: ${board.join}`,
    `Test again: ${board.retest}`,
    ...(board.deliver.trim() ? [`Delivered: ${board.deliver}`] : []),
  ];
  return {
    objective:
      board.understand.trim() ||
      "A task was handed over; its aim is not written on the whiteboard yet.",
    constraints: [] as string[],
    completed,
    decisions: board.plan.trim() ? [board.plan] : [],
    in_progress: parts("doing"),
    changed_files: [] as string[],
    verification,
    blockers: parts("failed"),
    next_steps: phase === "complete" ? [] : next,
  };
}

/** The file's text for a board. Pure. */
export function checkpointText(
  who: Who,
  board: Board,
  nowIso: string = new Date().toISOString(),
): string {
  const phase = phaseOf(board);
  const state = stateOf(board, phase);
  // The checkpoint rule: an unfinished task has next steps.
  if (phase !== "complete" && state.next_steps.length === 0)
    state.next_steps.push("Deliver, with the evidence");
  return `${JSON.stringify(
    {
      schema_version: CHECKPOINT_SCHEMA_VERSION,
      writer_version: CHECKPOINT_WRITER,
      created_at: nowIso,
      project: "workspace",
      run: checkpointRun(who.key),
      agent: "freeduet",
      agent_label: who.botId,
      phase,
      state,
      git: { available: false, reason: "not-tracked" },
      freeduet: { owner: who.ownerId, bot: who.botId, hop: who.key },
      whiteboard: board,
    },
    null,
    2,
  )}\n`;
}

const TEXT = (max: number) => z.string().max(max * 2);
const STATE = z.enum(PART_STATES);
const FILE = z
  .object({
    schema_version: z.literal(CHECKPOINT_SCHEMA_VERSION),
    phase: z.enum(PHASES),
    state: z
      .object({
        objective: z.string().min(1),
        constraints: z.array(z.string()),
        completed: z.array(z.string()),
        decisions: z.array(z.string()),
        in_progress: z.array(z.string()),
        changed_files: z.array(z.string()),
        verification: z.array(z.string()),
        blockers: z.array(z.string()),
        next_steps: z.array(z.string()),
      })
      .passthrough(),
    freeduet: z.object({
      owner: z.string(),
      bot: z.string(),
      hop: z.string(),
    }),
    whiteboard: z.object({
      understand: TEXT(UNDERSTAND_MAX),
      plan: TEXT(PLAN_MAX),
      parts: z
        .array(z.object({ text: TEXT(PART_TEXT_MAX), state: STATE }))
        .max(PARTS_MAX),
      join: STATE,
      retest: STATE,
      deliver: TEXT(DELIVER_MAX),
      updatedAt: z.number().finite(),
    }),
  })
  .passthrough();

export type ParsedCheckpoint =
  | { ok: true; board: Board }
  | { ok: false; reason: string };

export const NOT_VALID =
  "The whiteboard file on the computer is not a valid checkpoint, so it was not used.";
export const TOO_LARGE =
  "The whiteboard file on the computer is too large to be a whiteboard, so it was not used.";
export const OTHER_TASK =
  "The whiteboard file on the computer belongs to another task, so it was not used.";

/** A file's text to a board, or the sentence that says why not. Pure. */
export function parseCheckpoint(text: string, who: Who): ParsedCheckpoint {
  if (Buffer.byteLength(text, "utf8") > CHECKPOINT_MAX_BYTES)
    return { ok: false, reason: TOO_LARGE };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: NOT_VALID };
  }
  const parsed = FILE.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: NOT_VALID };
  const file = parsed.data;
  if (
    file.freeduet.owner !== who.ownerId ||
    file.freeduet.bot !== who.botId ||
    file.freeduet.hop !== who.key
  )
    return { ok: false, reason: OTHER_TASK };
  // The texts are cleaned again, whatever the file holds (a file in a workspace can be written by anyone who has a shell).
  const view = boardView({
    ...file.whiteboard,
    updatedAt: file.whiteboard.updatedAt,
  });
  return {
    ok: true,
    board: {
      understand: view.understand,
      plan: view.plan,
      parts: view.parts,
      join: view.join,
      retest: view.retest,
      deliver: view.deliver,
      updatedAt: file.whiteboard.updatedAt,
    },
  };
}

export type LoadResult =
  | { found: true; board: Board }
  | { found: false; reason?: string };

/** The two gateway calls this module uses, and nothing else of it. */
export type CheckpointGateway = Pick<
  ComputerGateway,
  "readFile" | "writeBookkeeping"
>;

export type ActorLike = Parameters<CheckpointGateway["readFile"]>[1];

const NOT_REACHED =
  "The whiteboard file could not be read from the computer just now.";

/** True for the gateway's "there is no such file" answer (matched by its words, as the other file callers do). */
function isMissing(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "WorkspaceNotFoundError" ||
    /^There is no file at /.test(error.message)
  );
}

export function createBoardFiles(gateway: CheckpointGateway) {
  return {
    /** Read the board of a task from the member's computer, as `actor`. Never throws. */
    async load(who: Who, actor: ActorLike): Promise<LoadResult> {
      let result: Awaited<ReturnType<CheckpointGateway["readFile"]>>;
      try {
        result = await gateway.readFile(who.botId, actor, {
          path: checkpointPath(who.key),
        });
      } catch (error) {
        return isMissing(error)
          ? { found: false }
          : { found: false, reason: NOT_REACHED };
      }
      if (result.truncated || result.bytes > CHECKPOINT_MAX_BYTES)
        return { found: false, reason: TOO_LARGE };
      const parsed = parseCheckpoint(result.text, who);
      return parsed.ok
        ? { found: true, board: parsed.board }
        : { found: false, reason: parsed.reason };
    },
    /** Write the board as the member (the hop's own actor). True when it is on the computer. Never throws. */
    async save(who: Who, actor: ActorLike, board: Board): Promise<boolean> {
      try {
        await gateway.writeBookkeeping(who.botId, actor, {
          path: checkpointPath(who.key),
          contents: checkpointText(who, board),
        });
        return true;
      } catch {
        return false;
      }
    },
  };
}

export type BoardFiles = ReturnType<typeof createBoardFiles>;

/** The actor of a hop's own writes and resume reads: the person's id, with the hop as what started it. */
export function hopActor(work: {
  actorId: string;
  fromBotId: string;
  initiator?: Parameters<typeof handoffInitiator>[1];
}): ActorLike {
  return {
    id: work.actorId,
    userId: work.actorId,
    initiator: handoffInitiator(work.fromBotId, work.initiator),
  };
}

/** The hop's task text for a try that has a board on the computer: said by the server, in English, in its own framing. */
export const RESUME_NOTE =
  "You started this task before it was interrupted. Your whiteboard is below, as you left it. Read it first, keep what is tested, and continue from the parts not yet tested; do not start again.";

/** The board as plain lines for the resume note (texts already cleaned; a part per line). */
export function resumeText(board: Board): string {
  const lines: string[] = [];
  if (board.understand) lines.push(`Asked: ${board.understand}`);
  if (board.plan) lines.push(`Plan: ${board.plan}`);
  for (const part of board.parts) lines.push(`- ${part.text} (${part.state})`);
  lines.push(`Join: ${board.join}. Test again: ${board.retest}.`);
  if (board.deliver) lines.push(`Delivery: ${board.deliver}`);
  // D205: the board is written by the member (who may have read hostile pages) or by anyone with a shell in the workspace.
  return `${RESUME_NOTE}\n\n${markUntrusted(lines.join("\n"), "whiteboard")}`;
}
