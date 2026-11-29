/**
 * D272: the server-only removal of a finished whiteboard.
 *
 * Real: the computer gateway (policy, audit rows), the computer's own workspace code over a temporary directory (behind a
 * fetch stand-in for the computer's HTTP calls), the tool registry and the computer routes. No network address is used.
 * The paths are built at run time under a temporary directory.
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
import { createWorkspace } from "../../agent-computer/src/workspace";
import type { AuditEventInput, AuditStore } from "../src/audit";
import { createComputerGateway } from "../src/computer/gateway";
import * as headless from "../src/computer/headless-tools";
import type { ActionPolicy } from "../src/computer/policy";
import type { ComputerProvider } from "../src/computer/provider";
import { createComputerRoutes } from "../src/computer/routes";
import { COMPUTER_ACTING_TOOLS, COMPUTER_TOOLS } from "../src/computer/schema";

let root = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "fd-wd-"));
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

const HOP = `hop-${"ab12".repeat(6)}`;
const BOARD = `.ai/handoff/${HOP}/history/whiteboard.json`;
const ACTOR = { id: "alice", userId: "alice" };
const ALLOW: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };

function computerOver(dir: string, policy: ActionPolicy = ALLOW) {
  const workspace = createWorkspace(dir);
  const urls: string[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    urls.push(path);
    const body = JSON.parse(String(init?.body ?? "{}")) as { path?: string };
    try {
      if (path === "/files/delete-whiteboard")
        return Response.json(await workspace.deleteBoard(String(body.path)));
    } catch (error) {
      return Response.json(
        { error: error instanceof Error ? error.message : "failed" },
        { status: 403 },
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
    policy: () => policy,
  });
  return { gateway, rows, urls };
}

async function plant(dir: string, path = BOARD) {
  await mkdir(join(dir, path, ".."), { recursive: true });
  await writeFile(join(dir, path), "{}");
}

describe("the deletion", () => {
  test("removes the file and its two empty folders, and writes one audit row with the path and no content", async () => {
    const dir = await mkdtemp(join(root, "a-"));
    await plant(dir);
    const { gateway, rows, urls } = computerOver(dir);
    const result = await gateway.deleteBoard("kai", ACTOR, { path: BOARD });
    expect(result).toEqual({ path: BOARD, deleted: true, foldersRemoved: 2 });
    expect(existsSync(join(dir, ".ai/handoff", HOP))).toBe(false);
    expect(existsSync(join(dir, ".ai/handoff"))).toBe(true);
    expect(urls).toEqual(["/files/delete-whiteboard"]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.eventType).toBe("computer.action_allowed");
    expect(rows[0]?.payload).toMatchObject({
      action: "computer_delete_whiteboard",
      bot: "kai",
      file: BOARD,
    });
  });

  test("a folder that holds anything else stays", async () => {
    const dir = await mkdtemp(join(root, "b-"));
    await plant(dir);
    await writeFile(join(dir, ".ai/handoff", HOP, "history", "x.txt"), "keep");
    const { gateway } = computerOver(dir);
    expect(
      (await gateway.deleteBoard("kai", ACTOR, { path: BOARD })).foldersRemoved,
    ).toBe(0);
    expect(existsSync(join(dir, BOARD))).toBe(false);
    expect(
      await readFile(join(dir, ".ai/handoff", HOP, "history", "x.txt"), "utf8"),
    ).toBe("keep");
  });

  test("the server refuses a path outside the allow-list before the policy, the trail or the computer", async () => {
    const dir = await mkdtemp(join(root, "c-"));
    await plant(dir);
    const { gateway, rows, urls } = computerOver(dir);
    for (const bad of [
      `.ai/handoff/${HOP}/history/other.json`,
      `.ai/handoff/${HOP}/whiteboard.json`,
      `.ai/handoff/${HOP}/history/`,
      `.ai/handoff/${HOP}`,
      `.ai/handoff/hop-${"AB12".repeat(6)}/history/whiteboard.json`,
      `.ai/handoff/hop-${"ab12".repeat(5)}/history/whiteboard.json`,
      `.ai/handoff/${HOP}0/history/whiteboard.json`,
      `.ai/handoff/../handoff/${HOP}/history/whiteboard.json`,
      `./.ai/handoff/${HOP}/history/whiteboard.json`,
      `out/.ai/handoff/${HOP}/history/whiteboard.json`,
      `${join(dir, BOARD)}`,
      `${BOARD}\n`,
      "notes.md",
      "",
    ])
      await expect(
        gateway.deleteBoard("kai", ACTOR, { path: bad }),
      ).rejects.toThrow();
    expect(urls).toEqual([]);
    expect(rows).toEqual([]);
    expect(existsSync(join(dir, BOARD))).toBe(true);
  });

  test("a symlinked history or hop folder is refused and nothing outside is touched", async () => {
    for (const linked of ["history", "hop"]) {
      const dir = await mkdtemp(join(root, `d-${linked}-`));
      const outside = await mkdtemp(join(root, `out-${linked}-`));
      // a real board lives outside, in the same shape, and the link points at it
      await mkdir(join(outside, "history"), { recursive: true });
      await writeFile(join(outside, "history", "whiteboard.json"), "outside");
      await mkdir(join(dir, ".ai/handoff", HOP), { recursive: true });
      if (linked === "history") {
        await symlink(
          join(outside, "history"),
          join(dir, ".ai/handoff", HOP, "history"),
        );
      } else {
        await rm(join(dir, ".ai/handoff", HOP), { recursive: true });
        await symlink(outside, join(dir, ".ai/handoff", HOP));
      }
      const { gateway } = computerOver(dir);
      await expect(
        gateway.deleteBoard("kai", ACTOR, { path: BOARD }),
      ).rejects.toThrow();
      expect(
        await readFile(join(outside, "history", "whiteboard.json"), "utf8"),
      ).toBe("outside");
    }
  });

  test("a symlink in place of the file is refused and its target is untouched", async () => {
    const dir = await mkdtemp(join(root, "e-"));
    const outside = await mkdtemp(join(root, "out-e-"));
    await writeFile(join(outside, "target.txt"), "outside");
    await mkdir(join(dir, ".ai/handoff", HOP, "history"), { recursive: true });
    await symlink(join(outside, "target.txt"), join(dir, BOARD));
    const { gateway } = computerOver(dir);
    await expect(
      gateway.deleteBoard("kai", ACTOR, { path: BOARD }),
    ).rejects.toThrow();
    expect(await readFile(join(outside, "target.txt"), "utf8")).toBe("outside");
  });

  test("the same policy as a write decides: a rule that refuses writes refuses the deletion, the computer is not reached, a refusal row is written", async () => {
    const dir = await mkdtemp(join(root, "f-"));
    await plant(dir);
    const { gateway, rows, urls } = computerOver(dir, {
      mode: "enforce",
      deny: ['intent == "write_file"'],
      allow: ["true"],
    });
    await expect(
      gateway.deleteBoard("kai", ACTOR, { path: BOARD }),
    ).rejects.toThrow();
    expect(urls).toEqual([]);
    expect(existsSync(join(dir, BOARD))).toBe(true);
    expect(rows[0]?.eventType).toBe("computer.action_refused");
  });
});

describe("a member cannot reach it", () => {
  test("it is in no tool list: not the member's tools, not the acting list, not the headless tools", async () => {
    expect(COMPUTER_TOOLS as readonly string[]).not.toContain(
      "computer_delete_whiteboard",
    );
    expect(COMPUTER_ACTING_TOOLS as readonly string[]).not.toContain(
      "computer_delete_whiteboard",
    );
    const { gateway } = computerOver(await mkdtemp(join(root, "g-")));
    const tools = headless.createHeadlessComputerTools({
      gateway,
      botId: "kai",
      actor: ACTOR,
    });
    const names = tools.map((tool) => tool.definition.name);
    expect(names.length).toBeGreaterThan(5);
    expect(names.filter((name) => /delete|remove|unlink/i.test(name))).toEqual(
      [],
    );
    // the file tools are the three known ones
    expect(names.filter((name) => /file/.test(name)).sort()).toEqual([
      "computer_list_files",
      "computer_read_file",
      "computer_write_file",
    ]);
  });

  test("no computer route reaches it", async () => {
    const dir = await mkdtemp(join(root, "h-"));
    await plant(dir);
    const { gateway } = computerOver(dir);
    const routes = createComputerRoutes(
      gateway,
      {} as never,
      (async (_context: unknown, next: () => Promise<void>) => next()) as never,
      async () => true,
    );
    for (const path of [
      "files/delete-whiteboard",
      "files/delete",
      "files/remove",
      "files/write/delete",
    ]) {
      for (const method of ["POST", "DELETE", "PUT"]) {
        const response = await routes.request(
          `http://openbot.test/kai/${path}`,
          {
            method,
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ path: BOARD }),
          },
        );
        expect(response.status).toBe(404);
      }
    }
    expect(existsSync(join(dir, BOARD))).toBe(true);
  });
});
