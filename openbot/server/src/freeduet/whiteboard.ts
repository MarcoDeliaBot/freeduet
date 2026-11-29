/**
 * A whiteboard per task (D190): the plan a colleague writes first for a hand-off, and keeps current.
 *
 * WHAT IT IS. The colleague who receives a hop (a FORWARD hop, the scratch thread where he works) is told in the
 * hop's brief to write his plan first: what is asked and what "done" means, the plan, the parts (each to do, doing,
 * tested or failed), the join, the test again, and the delivery with its evidence. He writes it with ONE tool,
 * `update_whiteboard`. The mirror (D189) and the work card (D168) show it READ-ONLY.
 *
 * WHERE IT IS KEPT (D248). Two places. THE FILE is the record: an ai-continuity checkpoint in the member's own computer,
 * `.ai/handoff/<run>/history/whiteboard.json` in the workspace volume (`whiteboard-checkpoint.ts`), so it survives a restart
 * of FreeDuet and of the computer and a task cut short can be taken up again from it. THE MAP below is the fast copy, keyed
 * like the mirror's notes (`handoffNoteKey`), which the work card's progress line is made from without a read of the computer
 * on every poll; after a restart it is empty until the route or a resumed delivery fills it from the file (`restore`). It is bounded (12 parts, short texts), dropped 30 minutes after the hop ends (the time
 * the hop stays visible, `DONE_VISIBLE_MS`) and in any case 6 hours after its last write (the mirror's notes use the
 * same 6 hours).
 *
 * WHAT THE TOOL CAN DO. It is built INSIDE one delivery, with that hop's key, its owner and its member in the
 * closure. It takes no hop id, member or person from the model, so it cannot name another board. The store checks
 * the owner and the member again and refuses a write when the hop is not open (never opened, or ended). It grants
 * nothing, calls no other tool, reaches no account and changes no approval: it is not an account action.
 *
 * WHAT IS KEPT OUT. Every text goes through `plainClip` when it is WRITTEN (code, commands, links, addresses, paths and
 * anything key-shaped are replaced), and again when it is read for the route. `plainClip` tries to hide these; it is
 * not a proof, so the route answers only the owner of the conversation the hop was asked from.
 */
import type { HeadlessTool } from "@openbot/toolkit/headless-tools";
import { z } from "zod";
import { REFUSAL_MARKER } from "../plugins/tools";
import { plainClip } from "./work-mirror";

export const WHITEBOARD_TOOL = "update_whiteboard";

export const PART_STATES = ["to do", "doing", "tested", "failed"] as const;
export type PartState = (typeof PART_STATES)[number];

export const UNDERSTAND_MAX = 300;
export const PLAN_MAX = 600;
export const PART_TEXT_MAX = 120;
export const PARTS_MAX = 12;
export const DELIVER_MAX = 600;

/** A board is dropped this long after its hop ended (equal to `DONE_VISIBLE_MS` in `work-status.ts`; a test pins it). */
export const KEEP_AFTER_END_MS = 30 * 60 * 1000;
/** A board nobody wrote to for this long is dropped, ended or not (the mirror's notes use the same 6 hours). */
export const KEEP_AFTER_WRITE_MS = 6 * 60 * 60 * 1000;

export type Board = {
  understand: string;
  plan: string;
  parts: Array<{ text: string; state: PartState }>;
  join: PartState;
  retest: PartState;
  deliver: string;
  updatedAt: number;
};

const emptyBoard = (now: number): Board => ({
  understand: "",
  plan: "",
  parts: [],
  join: "to do",
  retest: "to do",
  deliver: "",
  updatedAt: now,
});

/** What the tool accepts. Every field is optional: what is left out keeps its value; `parts` replaces the list. */
const INPUT = z
  .object({
    understand: z.string().max(5000).optional(),
    plan: z.string().max(5000).optional(),
    parts: z
      .array(
        z
          .object({
            text: z.string().min(1).max(5000),
            state: z.enum(PART_STATES),
          })
          .strict(),
      )
      .max(PARTS_MAX)
      .optional(),
    join: z.enum(PART_STATES).optional(),
    retest: z.enum(PART_STATES).optional(),
    deliver: z.string().max(5000).optional(),
  })
  .strict();

export type WhiteboardInput = z.infer<typeof INPUT>;

export type WriteResult =
  | { ok: true; board: Board }
  | { ok: false; reason: string };

type Entry = {
  ownerId: string;
  botId: string;
  /** Set when the hop ended; no write is accepted after it. */
  endedAt: number | null;
  board: Board | null;
  lastWriteAt: number;
};

/** The in-memory boards. The clock is injected so a test needs no waiting. */
export function createWhiteboards(now: () => number = Date.now) {
  const entries = new Map<string, Entry>();
  const sweep = () => {
    for (const [key, entry] of entries) {
      const ended = entry.endedAt !== null;
      if (
        (ended && now() - (entry.endedAt as number) > KEEP_AFTER_END_MS) ||
        now() - entry.lastWriteAt > KEEP_AFTER_WRITE_MS
      )
        entries.delete(key);
    }
  };
  return {
    /** A delivery of this hop began: its board may be written. A second delivery of the same hop keeps the board. */
    open(key: string, ownerId: string, botId: string) {
      sweep();
      const kept = entries.get(key);
      if (kept && kept.ownerId === ownerId && kept.botId === botId) {
        kept.endedAt = null;
        return;
      }
      entries.set(key, {
        ownerId,
        botId,
        endedAt: null,
        board: null,
        lastWriteAt: now(),
      });
    },
    /** The delivery ended: no more writes; the board stays readable for `KEEP_AFTER_END_MS`. */
    close(key: string) {
      const entry = entries.get(key);
      if (entry && entry.endedAt === null) entry.endedAt = now();
    },
    /** Write the member's own board of an open hop. Refuses another member, another person, an ended or unknown hop. */
    write(
      key: string,
      ownerId: string,
      botId: string,
      raw: unknown,
    ): WriteResult {
      const entry = entries.get(key);
      if (!entry || entry.endedAt !== null)
        return { ok: false, reason: "That task is not open." };
      if (entry.ownerId !== ownerId || entry.botId !== botId)
        return { ok: false, reason: "That is not your whiteboard." };
      const parsed = INPUT.safeParse(raw ?? {});
      if (!parsed.success)
        return {
          ok: false,
          reason: `Use only the fields understand, plan, parts (at most ${PARTS_MAX}, each with text and a state of ${PART_STATES.join(", ")}), join, retest and deliver.`,
        };
      const input = parsed.data;
      const board = entry.board ?? emptyBoard(now());
      if (input.understand !== undefined)
        board.understand = plainClip(input.understand, UNDERSTAND_MAX);
      if (input.plan !== undefined)
        board.plan = plainClip(input.plan, PLAN_MAX);
      if (input.parts !== undefined)
        board.parts = input.parts.map((part) => ({
          text: plainClip(part.text, PART_TEXT_MAX),
          state: part.state,
        }));
      if (input.join !== undefined) board.join = input.join;
      if (input.retest !== undefined) board.retest = input.retest;
      if (input.deliver !== undefined)
        board.deliver = plainClip(input.deliver, DELIVER_MAX);
      board.updatedAt = now();
      entry.board = board;
      entry.lastWriteAt = now();
      return { ok: true, board };
    },
    /**
     * Put a board read from the file back in the map (D248): after a restart, or for a hop another replica wrote. Never
     * replaces a board the map already holds, and never makes a hop writable (`write` still wants a delivery's `open`).
     * `lastWriteAt` is the board's own time, so the 6 hours run from the real last write.
     */
    restore(key: string, ownerId: string, botId: string, board: Board) {
      sweep();
      const kept = entries.get(key);
      if (kept) {
        if (kept.ownerId === ownerId && kept.botId === botId && !kept.board)
          kept.board = board;
        return;
      }
      entries.set(key, {
        ownerId,
        botId,
        endedAt: null,
        board,
        lastWriteAt: board.updatedAt,
      });
    },
    /** True when the map holds a board for this hop (for any owner: the caller only asks about its own hop). */
    has(key: string): boolean {
      return entries.get(key)?.board != null;
    },
    /** The board of a hop, for its owner only; null for anyone else, for no board and for a dropped one. */
    get(key: string, ownerId: string): Board | null {
      sweep();
      const entry = entries.get(key);
      if (!entry || entry.ownerId !== ownerId || !entry.board) return null;
      return entry.board;
    },
  };
}

export type Whiteboards = ReturnType<typeof createWhiteboards>;

/** The process-wide boards the hand-off delivery writes and the route reads. */
export const whiteboards = createWhiteboards();

/** The board as the route returns it: every text through `plainClip` again, whatever was stored. */
export function boardView(board: Board) {
  return {
    understand: plainClip(board.understand, UNDERSTAND_MAX),
    plan: plainClip(board.plan, PLAN_MAX),
    parts: board.parts.slice(0, PARTS_MAX).map((part) => ({
      text: plainClip(part.text, PART_TEXT_MAX),
      state: part.state,
    })),
    join: board.join,
    retest: board.retest,
    deliver: plainClip(board.deliver, DELIVER_MAX),
    updatedAt: new Date(board.updatedAt).toISOString(),
  };
}

export type BoardView = ReturnType<typeof boardView>;

/** "3 of 5 parts tested", as numbers: what the card's progress line is made from. No text leaves. */
export function boardProgress(
  board: Board | null,
): { tested: number; total: number } | null {
  if (!board || board.parts.length === 0) return null;
  return {
    tested: board.parts.filter((part) => part.state === "tested").length,
    total: board.parts.length,
  };
}

/**
 * The tool for ONE open hop. `key`, `ownerId` and `botId` come from the delivery's own hop row, never from the model.
 * It is a plain headless tool: it runs here, asks nobody and touches no account.
 */
export function whiteboardTool(input: {
  key: string;
  ownerId: string;
  botId: string;
  boards?: Whiteboards;
  /**
   * D248: keeps the board in the member's computer (`whiteboard-checkpoint.ts`); true when it is there. Absent, or false,
   * the board is in memory only and the tool says so. It receives the board, never a path.
   */
  keep?: (board: Board) => Promise<boolean>;
}): HeadlessTool {
  const boards = input.boards ?? whiteboards;
  return {
    definition: {
      name: WHITEBOARD_TOOL,
      description:
        "Write or update your whiteboard for the task you were handed: what is asked and what done means (understand), your plan, the parts with a state each (to do, doing, tested, failed), the join, the test again, and what you deliver with the evidence. Fields you leave out keep their value; parts replaces the whole list. It only writes your own board for this task. It does nothing else and needs no approval.",
      parameters: {
        type: "object",
        properties: {
          understand: {
            type: "string",
            description: `One line: what is asked and what done means. At most ${UNDERSTAND_MAX} characters.`,
          },
          plan: {
            type: "string",
            description: `Your plan in a few lines. At most ${PLAN_MAX} characters.`,
          },
          parts: {
            type: "array",
            maxItems: PARTS_MAX,
            description: `The simple parts of the work, at most ${PARTS_MAX}.`,
            items: {
              type: "object",
              properties: {
                text: {
                  type: "string",
                  description: `At most ${PART_TEXT_MAX} characters.`,
                },
                state: { type: "string", enum: [...PART_STATES] },
              },
              required: ["text", "state"],
              additionalProperties: false,
            },
          },
          join: { type: "string", enum: [...PART_STATES] },
          retest: { type: "string", enum: [...PART_STATES] },
          deliver: {
            type: "string",
            description: `What you deliver, with the evidence: what was tested and how. At most ${DELIVER_MAX} characters.`,
          },
        },
        additionalProperties: false,
      },
    },
    async execute(args) {
      const done = boards.write(input.key, input.ownerId, input.botId, args);
      if (!done.ok)
        return `${REFUSAL_MARKER} ${done.reason} Nothing was saved.`;
      const progress = boardProgress(done.board);
      const saved = progress
        ? `Whiteboard saved: ${progress.tested} of ${progress.total} parts tested.`
        : "Whiteboard saved.";
      if (!input.keep) return saved;
      return (await input.keep(done.board))
        ? saved
        : `${saved} It could not be kept on your computer, so a restart would lose it; update it again later.`;
    },
  };
}
