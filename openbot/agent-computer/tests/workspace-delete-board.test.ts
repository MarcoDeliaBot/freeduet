/**
 * D272: the computer's own removal of a finished whiteboard. It refuses everything but
 * `.ai/handoff/hop-<24 lowercase hex>/history/whiteboard.json`, follows no link, and removes a folder only when empty.
 * Paths are built at run time under a temporary directory.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { actsOnTheComputer } from "../src/authorisation";
import { createWorkspace } from "../src/workspace";

let root = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "ac-wdb-"));
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

const HOP = `hop-${"0f1e".repeat(6)}`;
const BOARD = `.ai/handoff/${HOP}/history/whiteboard.json`;

async function workspaceWithBoard(name: string) {
  const dir = await mkdtemp(join(root, `${name}-`));
  await mkdir(join(dir, ".ai/handoff", HOP, "history"), { recursive: true });
  await writeFile(join(dir, BOARD), "{}");
  return { dir, workspace: createWorkspace(dir) };
}

describe("workspace.deleteBoard", () => {
  test("removes the file and the two empty folders, and nothing above them", async () => {
    const { dir, workspace } = await workspaceWithBoard("a");
    await writeFile(join(dir, ".ai/handoff/keep.txt"), "keep");
    const result = await workspace.deleteBoard(BOARD);
    expect(result).toEqual({ path: BOARD, deleted: true, foldersRemoved: 2 });
    expect(existsSync(join(dir, ".ai/handoff", HOP))).toBe(false);
    expect(await readFile(join(dir, ".ai/handoff/keep.txt"), "utf8")).toBe(
      "keep",
    );
  });

  test("a folder that holds anything else is not removed", async () => {
    const { dir, workspace } = await workspaceWithBoard("b");
    await writeFile(join(dir, ".ai/handoff", HOP, "history", "x.json"), "x");
    expect((await workspace.deleteBoard(BOARD)).foldersRemoved).toBe(0);
    expect(existsSync(join(dir, ".ai/handoff", HOP, "history", "x.json"))).toBe(
      true,
    );
    const second = await workspaceWithBoard("b2");
    await writeFile(join(second.dir, ".ai/handoff", HOP, "notes"), "n");
    expect((await second.workspace.deleteBoard(BOARD)).foldersRemoved).toBe(1);
    expect(existsSync(join(second.dir, ".ai/handoff", HOP, "notes"))).toBe(
      true,
    );
  });

  test("refuses every path outside the allow-list and touches nothing", async () => {
    const { dir, workspace } = await workspaceWithBoard("c");
    await writeFile(join(dir, "notes.md"), "n");
    for (const bad of [
      "notes.md",
      ".ai/handoff",
      `.ai/handoff/${HOP}`,
      `.ai/handoff/${HOP}/history`,
      `.ai/handoff/${HOP}/history/other.json`,
      `.ai/handoff/${HOP}/whiteboard.json`,
      `.ai/handoff/hop-${"0F1E".repeat(6)}/history/whiteboard.json`,
      `.ai/handoff/hop-${"0f1e".repeat(5)}/history/whiteboard.json`,
      `.ai/handoff/../handoff/${HOP}/history/whiteboard.json`,
      `./${BOARD}`,
      `/${BOARD}`,
      join(dir, BOARD),
      `${BOARD}\n`,
      "",
    ])
      await expect(workspace.deleteBoard(bad)).rejects.toThrow();
    await expect(workspace.deleteBoard(undefined as never)).rejects.toThrow();
    expect(existsSync(join(dir, BOARD))).toBe(true);
    expect(existsSync(join(dir, "notes.md"))).toBe(true);
  });

  test("a symlinked history, hop or handoff folder is refused and the target is untouched", async () => {
    for (const linked of ["history", "hop", "handoff"]) {
      const dir = await mkdtemp(join(root, `d-${linked}-`));
      const outside = await mkdtemp(join(root, `o-${linked}-`));
      const target = join(outside, "x");
      const shape =
        linked === "history"
          ? join(target, "whiteboard.json")
          : linked === "hop"
            ? join(target, "history", "whiteboard.json")
            : join(target, HOP, "history", "whiteboard.json");
      await mkdir(join(shape, ".."), { recursive: true });
      await writeFile(shape, "outside");
      if (linked === "history") {
        await mkdir(join(dir, ".ai/handoff", HOP), { recursive: true });
        await symlink(target, join(dir, ".ai/handoff", HOP, "history"));
      } else if (linked === "hop") {
        await mkdir(join(dir, ".ai/handoff"), { recursive: true });
        await symlink(target, join(dir, ".ai/handoff", HOP));
      } else {
        await mkdir(join(dir, ".ai"), { recursive: true });
        await symlink(target, join(dir, ".ai/handoff"));
      }
      await expect(createWorkspace(dir).deleteBoard(BOARD)).rejects.toThrow();
      expect(await readFile(shape, "utf8")).toBe("outside");
    }
  });

  test("a symlink in place of the file is refused; its target stays", async () => {
    const { dir, workspace } = await workspaceWithBoard("e");
    const outside = await mkdtemp(join(root, "o-e-"));
    await writeFile(join(outside, "t.txt"), "outside");
    await rm(join(dir, BOARD));
    await symlink(join(outside, "t.txt"), join(dir, BOARD));
    await expect(workspace.deleteBoard(BOARD)).rejects.toThrow();
    expect(await readFile(join(outside, "t.txt"), "utf8")).toBe("outside");
  });

  test("a directory named like the file is refused; a missing file is a not-found answer", async () => {
    const dir = await mkdtemp(join(root, "f-"));
    await mkdir(join(dir, BOARD), { recursive: true });
    await expect(createWorkspace(dir).deleteBoard(BOARD)).rejects.toThrow();
    expect(existsSync(join(dir, BOARD))).toBe(true);
    const empty = await mkdtemp(join(root, "g-"));
    await expect(createWorkspace(empty).deleteBoard(BOARD)).rejects.toThrow(
      /There is no file/,
    );
  });

  test("the computer's own rule is pinned: look-alike paths that really exist are refused and nothing is removed", async () => {
    const dir = await mkdtemp(join(root, "pin-"));
    const workspace = createWorkspace(dir);
    const upper = `hop-${"0F1E".repeat(6)}`;
    const short = `hop-${"0f1e".repeat(5)}abc`;
    const real = [
      `.ai/handoff/${HOP}/history/other.json`,
      `.ai/handoff/${HOP}/whiteboard.json`,
      `.ai/handoff/${upper}/history/whiteboard.json`,
      `.ai/handoff/${short}/history/whiteboard.json`,
    ];
    for (const path of real) {
      await mkdir(join(dir, path, ".."), { recursive: true });
      await writeFile(join(dir, path), "keep");
    }
    for (const path of real) {
      await expect(workspace.deleteBoard(path)).rejects.toThrow(
        /Only a finished task/,
      );
      expect(await readFile(join(dir, path), "utf8")).toBe("keep");
    }
  });

  test("a symlinked whiteboard.json pointing inside the same history folder is refused; both files stay", async () => {
    const { dir, workspace } = await workspaceWithBoard("inner");
    const history = join(dir, ".ai/handoff", HOP, "history");
    await rm(join(dir, BOARD));
    await writeFile(join(history, "real.json"), "real");
    await symlink(join(history, "real.json"), join(dir, BOARD));
    await expect(workspace.deleteBoard(BOARD)).rejects.toThrow(/is a link/);
    expect(await readFile(join(history, "real.json"), "utf8")).toBe("real");
    expect(await readFile(join(dir, BOARD), "utf8")).toBe("real");
  });

  test("its route counts as acting, so it is refused while a person holds the wheel", () => {
    expect(actsOnTheComputer("/files/delete-whiteboard")).toBe(true);
  });
});
