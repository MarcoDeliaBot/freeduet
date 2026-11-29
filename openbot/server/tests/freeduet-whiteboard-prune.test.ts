/**
 * D272 (replacing D269): finished whiteboards are deleted after 30 days.
 *
 * Real: the computer gateway (policy, audit rows), the computer's own workspace code over a temporary directory (behind a
 * fetch stand-in for /files/list, /files/read, /files/write and /files/delete-whiteboard), the checkpoint writer and the pruner. The queue is a
 * stand-in for `hopsOf`, and one test reads the real `work_items` table. No network address is used.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { like } from "drizzle-orm";
import { createWorkspace } from "../../agent-computer/src/workspace";
import type { AuditEventInput, AuditStore } from "../src/audit";
import { createComputerGateway } from "../src/computer/gateway";
import type { ComputerProvider } from "../src/computer/provider";
import { createDatabase } from "../src/db/client";
import { workItems } from "../src/db/schema";
import { createWhiteboards } from "../src/freeduet/whiteboard";
import {
  checkpointPath,
  checkpointRun,
  checkpointText,
  createBoardFiles,
} from "../src/freeduet/whiteboard-checkpoint";
import {
  BOARD_KEEP_MS,
  clearedText,
  createBoardPruner,
  type HopState,
  hopsFromQueue,
  isBoardPath,
} from "../src/freeduet/whiteboard-prune";
import { handoffNoteKey } from "../src/freeduet/work-status";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

let root = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "fd-wp-"));
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

/** The computer's /files/list, /files/read and /files/write over a real workspace directory. */
function computerOver(dir: string, off = false) {
  const workspace = createWorkspace(dir);
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    if (off) throw new Error("connection refused");
    const path = new URL(url).pathname;
    const body = JSON.parse(String(init?.body ?? "{}")) as {
      path?: string;
      contents?: string;
    };
    try {
      if (path === "/files/list")
        return Response.json(await workspace.list(body.path));
      if (path === "/files/read")
        return Response.json(await workspace.read(String(body.path)));
      if (path === "/files/delete-whiteboard")
        return Response.json(await workspace.deleteBoard(String(body.path)));
      if (path === "/files/write")
        return Response.json(
          await workspace.write(String(body.path), String(body.contents), {}),
        );
    } catch (error) {
      return Response.json(
        { error: error instanceof Error ? error.message : "failed" },
        { status: /no (file|folder)/.test(String(error)) ? 404 : 400 },
      );
    }
    return Response.json({ error: "unknown" }, { status: 404 });
  }) as unknown as typeof fetch;
  const provider: ComputerProvider = {
    name: "test",
    isolation: "per-bot",
    locate: async () => "http://agent-computer:4100",
    status: async (botId) => ({ botId, state: "ready" }),
    stop: async () => ({ wasRunning: false }),
    reset: async () => ({ cleared: false }),
    list: async () => [],
  };
  const rows: AuditEventInput[] = [];
  const auditStore: AuditStore = {
    insert: async (event) => void rows.push(event),
  };
  const gateway = createComputerGateway({
    provider,
    fetchImpl,
    auditStore,
    policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
  });
  return { gateway, rows };
}

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 31, 12, 0, 0);
const BOT = "kai";
const PERSON = { id: "alice", userId: "alice" };
const whoFor = (n: number, owner = "alice", bot = BOT) => ({
  key: `iris|${bot}|thread-1|run-${n}`,
  ownerId: owner,
  botId: bot,
});

/** A board last written `ageMs` before NOW, saved as the checkpoint file of hop `n`. */
async function plant(
  dir: string,
  n: number,
  ageMs: number,
  owner = "alice",
  bot = BOT,
) {
  const who = whoFor(n, owner, bot);
  const boards = createWhiteboards();
  boards.open(who.key, who.ownerId, who.botId);
  const board = {
    understand: `plan ${n} secret-free text`,
    plan: "do the thing",
    parts: [{ text: "part", state: "tested" as const }],
    join: "tested" as const,
    retest: "tested" as const,
    deliver: "done",
    updatedAt: NOW - ageMs,
  };
  const path = checkpointPath(who.key);
  await mkdir(join(dir, path, ".."), { recursive: true });
  await writeFile(join(dir, path), checkpointText(who, board));
  return { who, path };
}

const noHops = async () => new Map<string, HopState>();
const pruner = (
  gateway: ReturnType<typeof computerOver>["gateway"],
  hopsOf: Parameters<typeof createBoardPruner>[0]["hopsOf"] = noHops,
) => createBoardPruner({ gateway, hopsOf, now: () => NOW });
const text = (dir: string, path: string) => readFile(join(dir, path), "utf8");

describe("a board is deleted 30 days after its task ended", () => {
  test("31 days old is deleted with its two empty folders; 29 days old is kept; the audit trail has the deletion", async () => {
    const dir = await mkdtemp(join(root, "a-"));
    const { gateway, rows } = computerOver(dir);
    const old = await plant(dir, 1, 31 * DAY);
    const recent = await plant(dir, 2, 29 * DAY);
    const before = await text(dir, recent.path);
    const report = await pruner(gateway).sweep(
      { ownerId: "alice", botId: BOT },
      PERSON,
    );
    expect(report).toEqual({ deleted: 1, kept: 1, skipped: false });
    expect(existsSync(join(dir, old.path))).toBe(false);
    expect(existsSync(join(dir, old.path, ".."))).toBe(false);
    expect(existsSync(join(dir, old.path, "..", ".."))).toBe(false);
    expect(await text(dir, recent.path)).toBe(before);
    const row = rows.find(
      (entry) =>
        (entry.payload as { action?: string }).action ===
        "computer_delete_whiteboard",
    );
    expect(row?.eventType).toBe("computer.action_allowed");
    expect(row?.payload).toMatchObject({ file: old.path });
    // the contents are not in the trail
    expect(JSON.stringify(rows)).not.toContain("plan 1");
    expect(JSON.stringify(rows)).not.toContain("computer_write_file");
    // nothing is left to resume
    const loaded = await createBoardFiles(gateway).load(old.who, PERSON);
    expect(loaded.found).toBe(false);
  });

  test("a folder that holds anything else is not removed, and neither is the folder above it", async () => {
    const dir = await mkdtemp(join(root, "b-"));
    const { gateway } = computerOver(dir);
    const old = await plant(dir, 1, 40 * DAY);
    const history = join(dir, old.path, "..");
    await writeFile(join(history, "other.txt"), "keep me");
    const report = await pruner(gateway).sweep(
      { ownerId: "alice", botId: BOT },
      PERSON,
    );
    expect(report.deleted).toBe(1);
    expect(existsSync(join(dir, old.path))).toBe(false);
    expect(await readFile(join(history, "other.txt"), "utf8")).toBe("keep me");
    // a sibling in the hop folder keeps the hop folder (the history folder is empty and goes)
    const second = await plant(dir, 2, 40 * DAY);
    const hop = join(dir, second.path, "..", "..");
    await writeFile(join(hop, "notes.txt"), "keep me too");
    await pruner(gateway).sweep({ ownerId: "alice", botId: BOT }, PERSON);
    expect(existsSync(join(hop, "history"))).toBe(false);
    expect(await readFile(join(hop, "notes.txt"), "utf8")).toBe("keep me too");
  });

  test("a cleared marker (D269) older than 30 days is deleted; a younger one stays", async () => {
    const dir = await mkdtemp(join(root, "m-"));
    const { gateway } = computerOver(dir);
    const put = async (n: number, ageMs: number) => {
      const path = checkpointPath(whoFor(n).key);
      await mkdir(join(dir, path, ".."), { recursive: true });
      await writeFile(
        join(dir, path),
        clearedText(new Date(NOW - ageMs).toISOString()),
      );
      return path;
    };
    const old = await put(1, 31 * DAY);
    const young = await put(2, 10 * DAY);
    const report = await pruner(gateway).sweep(
      { ownerId: "alice", botId: BOT },
      PERSON,
    );
    expect(report).toEqual({ deleted: 1, kept: 1, skipped: false });
    expect(existsSync(join(dir, old))).toBe(false);
    expect(existsSync(join(dir, old, "..", ".."))).toBe(false);
    expect(existsSync(join(dir, young))).toBe(true);
  });

  test("a failed deletion is one log line without content, and the sweep goes on", async () => {
    const dir = await mkdtemp(join(root, "n-"));
    const { gateway } = computerOver(dir);
    const one = await plant(dir, 1, 40 * DAY);
    const two = await plant(dir, 2, 40 * DAY);
    let failed = 0;
    const flaky = Object.create(gateway) as typeof gateway;
    flaky.deleteBoard = (async (
      ...args: Parameters<typeof gateway.deleteBoard>
    ) => {
      if (failed++ === 0) throw new Error("boom plan 1 secret");
      return gateway.deleteBoard(...args);
    }) as typeof gateway.deleteBoard;
    const lines: string[] = [];
    const warn = console.warn;
    console.warn = (line: string) => void lines.push(String(line));
    try {
      const report = await pruner(flaky).sweep(
        { ownerId: "alice", botId: BOT },
        PERSON,
      );
      expect(report.deleted).toBe(1);
      expect(report.kept).toBe(1);
    } finally {
      console.warn = warn;
    }
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "{}").type).toBe(
      "whiteboard-prune-file-failed",
    );
    expect(lines[0]).not.toContain("secret");
    expect(
      [one.path, two.path].filter((path) => existsSync(join(dir, path))),
    ).toHaveLength(1);
  });

  test("a board whose hop is still open (or may be tried again) is kept, however old", async () => {
    const dir = await mkdtemp(join(root, "c-"));
    const { gateway } = computerOver(dir);
    const old = await plant(dir, 1, 90 * DAY);
    const report = await pruner(
      gateway,
      async () => new Map([[old.who.key, { open: true, endedAtMs: null }]]),
    ).sweep({ ownerId: "alice", botId: BOT }, PERSON);
    expect(report.deleted).toBe(0);
    expect(JSON.parse(await text(dir, old.path)).whiteboard).toBeDefined();
  });

  test("the hop row's end time counts when it is later than the board's last write", async () => {
    const dir = await mkdtemp(join(root, "d-"));
    const { gateway } = computerOver(dir);
    const file = await plant(dir, 1, 60 * DAY);
    const report = await pruner(
      gateway,
      async () =>
        new Map([[file.who.key, { open: false, endedAtMs: NOW - 5 * DAY }]]),
    ).sweep({ ownerId: "alice", botId: BOT }, PERSON);
    expect(report.deleted).toBe(0);
  });

  test("a board time in the future is kept", async () => {
    const dir = await mkdtemp(join(root, "e-"));
    const { gateway } = computerOver(dir);
    await plant(dir, 1, -2 * DAY);
    expect(
      (await pruner(gateway).sweep({ ownerId: "alice", botId: BOT }, PERSON))
        .deleted,
    ).toBe(0);
  });

  test("a computer that is off is skipped without an error and without writing", async () => {
    const { gateway, rows } = computerOver("/nonexistent-dir-for-test", true);
    const report = await pruner(gateway).sweep(
      { ownerId: "alice", botId: BOT },
      PERSON,
    );
    expect(report).toEqual({ deleted: 0, kept: 0, skipped: true });
    expect(JSON.stringify(rows)).not.toContain("computer_delete_whiteboard");
  });

  test("when the queue cannot be read nothing is cleared", async () => {
    const dir = await mkdtemp(join(root, "f-"));
    const { gateway } = computerOver(dir);
    const old = await plant(dir, 1, 90 * DAY);
    const before = await text(dir, old.path);
    const report = await pruner(gateway, async () => {
      throw new Error("db down");
    }).sweep({ ownerId: "alice", botId: BOT }, PERSON);
    expect(report.skipped).toBe(true);
    expect(await text(dir, old.path)).toBe(before);
  });
});

describe("only the pattern, only this person's own member", () => {
  test("only the exact board path form is accepted", () => {
    const run = checkpointRun("a|b|c|d");
    expect(isBoardPath(`.ai/handoff/${run}/history/whiteboard.json`)).toBe(
      true,
    );
    for (const bad of [
      `.ai/handoff/${run}/history/other.json`,
      `.ai/handoff/${run}/whiteboard.json`,
      `.ai/handoff/../${run}/history/whiteboard.json`,
      `.ai/handoff/${run}/history/../history/whiteboard.json`,
      `.ai/notes/${run}.json`,
      `.ai/handoff/hop-XYZ/history/whiteboard.json`,
      `/etc/passwd`,
      `out/.ai/handoff/${run}/history/whiteboard.json`,
    ])
      expect(isBoardPath(bad)).toBe(false);
  });

  test("a file outside the pattern is never read or written, however old", async () => {
    const dir = await mkdtemp(join(root, "g-"));
    const { gateway, rows } = computerOver(dir);
    const old = await plant(dir, 1, 90 * DAY);
    // the same old checkpoint copied to places outside the pattern
    const copy = await text(dir, old.path);
    for (const place of [
      ".ai/handoff/notes.json",
      ".ai/handoff/hop-000000000000000000000000/history/other.json",
      ".ai/handoff/hop-000000000000000000000000/whiteboard.json",
    ]) {
      await mkdir(join(dir, place, ".."), { recursive: true });
      await writeFile(join(dir, place), copy);
    }
    await pruner(gateway).sweep({ ownerId: "alice", botId: BOT }, PERSON);
    for (const place of [
      ".ai/handoff/notes.json",
      ".ai/handoff/hop-000000000000000000000000/history/other.json",
      ".ai/handoff/hop-000000000000000000000000/whiteboard.json",
    ])
      expect(await text(dir, place)).toBe(copy);
    expect(JSON.stringify(rows)).not.toContain("hop-000000000000000000000000");
  });

  test("a board copied under a path that is not its own hop's is kept", async () => {
    const dir = await mkdtemp(join(root, "h-"));
    const { gateway } = computerOver(dir);
    const old = await plant(dir, 1, 90 * DAY);
    const other =
      ".ai/handoff/hop-111111111111111111111111/history/whiteboard.json";
    await mkdir(join(dir, other, ".."), { recursive: true });
    const copy = await text(dir, old.path);
    await writeFile(join(dir, other), copy);
    await pruner(gateway).sweep({ ownerId: "alice", botId: BOT }, PERSON);
    expect(await text(dir, other)).toBe(copy);
  });

  test("another person's board, and another member's, in the same workspace are untouched", async () => {
    const dir = await mkdtemp(join(root, "i-"));
    const { gateway } = computerOver(dir);
    const mine = await plant(dir, 1, 90 * DAY);
    const theirs = await plant(dir, 2, 90 * DAY, "bob");
    const otherMember = await plant(dir, 3, 90 * DAY, "alice", "ada");
    const keep = [
      await text(dir, theirs.path),
      await text(dir, otherMember.path),
    ];
    const report = await pruner(gateway).sweep(
      { ownerId: "alice", botId: BOT },
      PERSON,
    );
    expect(report.deleted).toBe(1);
    expect(existsSync(join(dir, mine.path))).toBe(false);
    expect(await text(dir, theirs.path)).toBe(keep[0]);
    expect(await text(dir, otherMember.path)).toBe(keep[1]);
  });

  test("a file that is not a checkpoint, or is too large, is kept", async () => {
    const dir = await mkdtemp(join(root, "j-"));
    const { gateway } = computerOver(dir);
    const a = checkpointPath("x|y|z|1");
    const b = checkpointPath("x|y|z|2");
    for (const [path, contents] of [
      [a, "not json at all"],
      [b, JSON.stringify({ pad: "x".repeat(40_000) })],
    ] as const) {
      await mkdir(join(dir, path, ".."), { recursive: true });
      await writeFile(join(dir, path), contents);
    }
    const report = await pruner(gateway).sweep(
      { ownerId: "alice", botId: BOT },
      PERSON,
    );
    expect(report.deleted).toBe(0);
    expect(await text(dir, a)).toBe("not json at all");
  });
});

describe("when it runs", () => {
  test("maybeSweep starts one sweep a day for one person and member, not more", async () => {
    const dir = await mkdtemp(join(root, "k-"));
    const { gateway, rows } = computerOver(dir);
    let clock = NOW;
    const sweeper = createBoardPruner({
      gateway,
      hopsOf: noHops,
      now: () => clock,
    });
    const who = { ownerId: "alice", botId: BOT };
    const lists = () =>
      rows.filter((row) => JSON.stringify(row).includes("computer_list_files"))
        .length;
    sweeper.maybeSweep(who, PERSON);
    await Bun.sleep(50);
    const first = lists();
    expect(first).toBeGreaterThan(0);
    sweeper.maybeSweep(who, PERSON);
    await Bun.sleep(50);
    expect(lists()).toBe(first);
    clock += 25 * 60 * 60 * 1000;
    sweeper.maybeSweep(who, PERSON);
    await Bun.sleep(50);
    expect(lists()).toBe(first * 2);
    sweeper.maybeSweep({ ownerId: "bob", botId: BOT }, PERSON);
    await Bun.sleep(50);
    expect(lists()).toBe(first * 3);
  });

  test("the keep time is 30 days", () => {
    expect(BOARD_KEEP_MS).toBe(30 * DAY);
  });
});

describe("the queue read", () => {
  test("an unfinished hop is open, a finished one has its end time, another person's row is not read", async () => {
    const database = createDatabase(testDatabaseUrl(), TEST_POOL);
    const tag = crypto.randomUUID().slice(0, 8);
    const owner = `alice-${tag}`;
    const mk = (run: string, who: string, finished: Date | null) => ({
      kind: "bot.message",
      key: `prune-test-${tag}-${run}`,
      finishedAt: finished,
      payload: {
        fromBotId: "iris",
        toBotId: BOT,
        actorId: who,
        threadId: "t1",
        runId: run,
      },
    });
    const ended = new Date(NOW - 3 * DAY);
    // 520 newer finished rows push the open hop out of the newest-500 window
    const newer = Array.from({ length: 520 }, (_, n) =>
      mk(`new-${n}`, owner, new Date(NOW - 1 * DAY)),
    );
    await database
      .insert(workItems)
      .values([
        mk("open", owner, null),
        mk("done", owner, ended),
        mk("theirs", `bob-${tag}`, null),
      ]);
    await Bun.sleep(5);
    await database.insert(workItems).values(newer);
    try {
      const found = await hopsFromQueue(database)({
        ownerId: owner,
        botId: BOT,
      });
      const key = (run: string) =>
        handoffNoteKey({
          fromBotId: "iris",
          toBotId: BOT,
          threadId: "t1",
          runId: run,
        });
      expect(found.get(key("open"))).toEqual({ open: true, endedAtMs: 0 });
      // a finished row inside the newest-500 window has its end time (older ones fall back to the file's own time)
      expect(found.get(key("new-0"))).toEqual({
        open: false,
        endedAtMs: NOW - DAY,
      });
      expect(found.has(key("theirs"))).toBe(false);
    } finally {
      await database
        .delete(workItems)
        .where(like(workItems.key, `prune-test-${tag}-%`));
    }
  });
});
