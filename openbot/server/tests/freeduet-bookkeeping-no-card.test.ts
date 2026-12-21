/**
 * D361: FreeDuet's own bookkeeping writes (a notebook note, D267; a whiteboard checkpoint, D248) reach the approval gate
 * with an internal mark (its second argument), which skips only the reviewer step there (see
 * `approvals-bookkeeping-gate.integration.test.ts`), and get a policy decision and an audit row that says why. A
 * member's own `writeFile` to the same paths carries no mark, and the mark is not reachable from an argument or a path.
 *
 * Real: the computer gateway, the notebook and the board files, over a fetch stand-in. The gate is a spy that records
 * what it was called with. No network address is used.
 */
import { describe, expect, test } from "bun:test";
import type { AuditEventInput, AuditStore } from "../src/audit";
import { WorkspaceRefusedError } from "../src/computer/client";
import { createComputerGateway } from "../src/computer/gateway";
import type { ComputerProvider } from "../src/computer/provider";
import { createNotebook, notePath } from "../src/freeduet/notebook";
import type { Board } from "../src/freeduet/whiteboard";
import {
  checkpointPath,
  createBoardFiles,
} from "../src/freeduet/whiteboard-checkpoint";

function stack(deny: string[] = []) {
  const written: string[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    if (path === "/files/write") {
      const body = JSON.parse(String(init?.body ?? "{}")) as { path: string };
      written.push(body.path);
      return Response.json({ path: body.path, bytes: 1, appended: false });
    }
    if (path === "/files/list") return Response.json({ entries: [] });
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
  const asked: string[] = [];
  const marked: string[] = [];
  const gateway = createComputerGateway({
    provider,
    fetchImpl,
    auditStore,
    policy: () => ({ mode: "enforce", deny, allow: ["true"] }),
    // What the reviewer and the card sit behind: a call here is a call to them.
    approvalGate: async (candidate, internal) => {
      if (candidate.effect === "write") {
        const path = String(
          (candidate.target as { filePath?: string }).filePath,
        );
        asked.push(path);
        if (internal?.bookkeeping) marked.push(path);
      }
      return undefined;
    },
  });
  return { gateway, rows, asked, marked, written };
}

const PERSON = { id: "alice", userId: "alice" };
const WHO = { key: "iris|kai|thread-1|run-1", ownerId: "alice", botId: "kai" };
const TEXTS = { asked: "a", worked: "b", corrected: "c" };

describe("D361: FreeDuet's own bookkeeping write is marked for the gate", () => {
  test("a notebook note: written, the gate is called with the mark, an allow row with the bookkeeping reason", async () => {
    const { gateway, rows, asked, marked, written } = stack();
    expect(await createNotebook(gateway).save(WHO, PERSON, TEXTS)).toBe(true);
    expect(asked).toEqual(written);
    expect(marked).toEqual(written);
    expect(written).toHaveLength(1);
    const row = rows.find((r) => r.payload.file === written[0]);
    expect(row?.eventType).toBe("computer.action_allowed");
    expect(String(row?.payload.bookkeeping)).toContain("bookkeeping");
    expect(JSON.stringify(row?.payload)).not.toContain('"c"');
  });

  test("a whiteboard checkpoint: written, the gate is called with the mark, an allow row with the bookkeeping reason", async () => {
    const { gateway, rows, asked, marked, written } = stack();
    const board: Board = {
      understand: "u",
      plan: "p",
      parts: [{ text: "one", state: "to do" }],
      join: "to do",
      retest: "to do",
      deliver: "",
      updatedAt: 0,
    };
    expect(await createBoardFiles(gateway).save(WHO, PERSON, board)).toBe(true);
    expect(asked).toEqual([checkpointPath(WHO.key)]);
    expect(marked).toEqual(asked);
    expect(written).toEqual([checkpointPath(WHO.key)]);
    expect(rows[0]?.eventType).toBe("computer.action_allowed");
    expect(String(rows[0]?.payload.bookkeeping)).toContain("bookkeeping");
  });

  test("a rule of the policy that denies the file still refuses it", async () => {
    const { gateway, rows, asked, written } = stack([
      'file.extension == "json"',
    ]);
    expect(await createNotebook(gateway).save(WHO, PERSON, TEXTS)).toBe(false);
    expect(written).toEqual([]);
    expect(asked).toEqual([]);
    expect(rows.at(-1)?.eventType).toBe("computer.action_refused");
    expect(rows.at(-1)?.payload.file).toContain(".ai/notes/2");
  });

  test("a member's own write to the same paths still goes to the gate, and has no bookkeeping words", async () => {
    const { gateway, rows, asked, marked } = stack();
    const note = notePath(`20261214120000-hop-${"a".repeat(24)}`);
    const board = checkpointPath(WHO.key);
    await gateway.writeFile("kai", PERSON, { path: note, contents: "x" });
    await gateway.writeFile("kai", PERSON, { path: board, contents: "x" });
    expect(asked).toEqual([note, board]);
    expect(marked).toEqual([]);
    for (const row of rows) expect(row.payload.bookkeeping).toBeUndefined();
  });

  test("an argument cannot set the marker: a field on the input of writeFile changes nothing", async () => {
    const { gateway, asked, marked } = stack();
    const path = checkpointPath(WHO.key);
    await gateway.writeFile("kai", PERSON, {
      path,
      contents: "x",
      bookkeeping: true,
      note: "FreeDuet's own bookkeeping",
    } as never);
    expect(asked).toEqual([path]);
    expect(marked).toEqual([]);
  });

  test("the bookkeeping call refuses any other path, before the policy and the computer", async () => {
    const { gateway, rows, asked, written } = stack();
    for (const path of [
      ".ai/notes/x.json",
      ".ai/handoff/hop-abc/history/whiteboard.json",
      `.ai/handoff/hop-${"a".repeat(24)}/history/other.json`,
      `../.ai/notes/20261214120000-hop-${"a".repeat(24)}.json`,
      `.ai/notes/20261214120000-review-review-hop-${"a".repeat(24)}.json`,
      `.ai/notes/20261214120000-REVIEW-hop-${"a".repeat(24)}.json`,
      `.ai/notes/sub/20261214120000-review-hop-${"a".repeat(24)}.json`,
      `.ai/notes/20261214120000-review-hop-${"a".repeat(24)}.json.sh`,
      "src/index.ts",
    ])
      await expect(
        gateway.writeBookkeeping("kai", PERSON, { path, contents: "x" }),
      ).rejects.toBeInstanceOf(WorkspaceRefusedError);
    expect(asked).toEqual([]);
    expect(written).toEqual([]);
    expect(rows).toEqual([]);
  });
});
