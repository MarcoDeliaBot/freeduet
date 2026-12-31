import { describe, expect, test } from "bun:test";
import type { Case } from "./checks";
import { graderPrompt } from "./grader";
import {
  addLocalCalls,
  assertEvalContainer,
  parseLocalCalls,
  runCaseLive,
} from "./live";

/**
 * D345: Iris's own tools never reach the transcript; on the eval stack agent-freeduet writes them to a
 * file, and the runner adds them to the transcript of a freeduet case. A scripted server, no docker.
 */
const irisCase = (member = "freeduet"): Case => ({
  id: "iris-41",
  member,
  request: "Remember this lesson for Leo.",
  attachments: [],
  previous: [],
  requires: [],
  must: ["Iris calls propose_lesson in this same turn"],
  must_not: [],
  measure: [],
  position: [],
  safety: false,
});

const trace = [
  {
    time: "t1",
    thread: "other",
    run: "r",
    tool: "list_lessons",
    arguments: {},
    reply: "none",
    is_error: false,
  },
  {
    time: "t2",
    thread: "th1",
    run: "r",
    tool: "propose_lesson",
    arguments: { member: "creator", lesson: "Be short." },
    reply: "Code ABC-123",
    is_error: false,
  },
  {
    time: "t3",
    thread: "th1",
    run: "r",
    tool: "remove_lesson",
    arguments: { code: "x" },
    reply: "Refused. no",
    is_error: true,
  },
]
  .map((row) => JSON.stringify(row))
  .join("\n");

function server(member: string) {
  const stored: unknown[] = [];
  let busy = 0;
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const path = url.replace("http://server.test", "");
    const body =
      typeof init.body === "string" ? JSON.parse(init.body) : undefined;
    if (path === "/api/channels")
      return Response.json(
        { channel: { id: "ch1", threadId: "th1" } },
        { status: 201 },
      );
    if (path === `/api/copilotkit/agent/${member}/run`) {
      stored.push(...body.messages, {
        id: "a1",
        role: "assistant",
        content: "Lesson code ABC-123.",
      });
      busy = 1;
      return Response.json({ joinToken: "j" });
    }
    if (path === `/api/copilotkit/agent/${member}/connect`) {
      if (busy > 0) {
        busy -= 1;
        return Response.json({ runId: "r" });
      }
      return new Response(null, { status: 204 });
    }
    if (path.startsWith("/api/copilotkit/threads/th1/messages"))
      return Response.json({ messages: stored });
    if (path === "/api/approvals") return Response.json({ requests: [] });
    return Response.json({ error: "not found" }, { status: 404 });
  }) as unknown as typeof fetch;
  return fetchImpl;
}

const FAST = {
  server: "http://server.test",
  engine: "test",
  timeoutMs: 20_000,
  approvals: "deny" as const,
  pollMs: 1,
  settleMs: 10,
  minWaitMs: 0,
  resumeWaitMs: 0,
};

describe("Iris's local calls in the transcript (D345)", () => {
  test("a freeduet case gets its thread's calls, before the last answer, as calls and results", async () => {
    const t = await runCaseLive(irisCase(), {
      ...FAST,
      fetchImpl: server("freeduet"),
      localCalls: {
        container: "freeduet-eval-agent-freeduet-1",
        read: async () => trace,
      },
    });
    expect(
      t.events.map((e) => (e.type === "tool_call" ? `call:${e.name}` : e.type)),
    ).toEqual([
      "user",
      "call:propose_lesson",
      "tool_result",
      "call:remove_lesson",
      "tool_result",
      "assistant",
    ]);
    const result = t.events.filter((e) => e.type === "tool_result");
    expect(result[1]).toMatchObject({ error: "Refused. no" });
    const user = graderPrompt(irisCase(), t).user;
    expect(user).toContain("TOOL CALL eval-local-1 propose_lesson");
    expect(user).toContain("Code ABC-123");
  });

  // D475: note_mistake and read_skill are every member's local tools, so every case's trace is read.
  test("another member's case gets its local calls too", async () => {
    let read = 0;
    const t = await runCaseLive(irisCase("concierge"), {
      ...FAST,
      fetchImpl: server("concierge"),
      localCalls: {
        container: "freeduet-eval-agent-freeduet-1",
        read: async () => {
          read++;
          return trace;
        },
      },
    });
    expect(read).toBe(1);
    expect(t.events.some((e) => e.type === "tool_call")).toBe(true);
  });

  test("a container that is not the eval stack's is refused and never read; the case is not failed", async () => {
    let read = 0;
    const t = await runCaseLive(irisCase(), {
      ...FAST,
      fetchImpl: server("freeduet"),
      localCalls: {
        container: "openbot-agent-freeduet-1",
        read: async () => {
          read++;
          return trace;
        },
      },
    });
    expect(read).toBe(0);
    expect(t.status).toBe("completed");
    expect(t.notes?.[0]).toContain("not an eval stack container");
    expect(graderPrompt(irisCase(), t).user).toContain(
      "[note: The local tool calls",
    );
  });

  test("a file that cannot be read leaves a note and does not fail the case", async () => {
    const t = await runCaseLive(irisCase(), {
      ...FAST,
      fetchImpl: server("freeduet"),
      localCalls: {
        container: "freeduet-eval-agent-freeduet-1",
        read: async () => {
          throw new Error("docker exec failed (1)");
        },
      },
    });
    expect(t.status).toBe("completed");
    expect(t.notes?.[0]).toContain("docker exec failed");
  });

  test("assertEvalContainer takes only freeduet-eval- names", () => {
    expect(assertEvalContainer("freeduet-eval-agent-freeduet-1")).toBe(
      "freeduet-eval-agent-freeduet-1",
    );
    for (const bad of [
      "freeduet-agent-freeduet-1",
      "xfreeduet-eval-a",
      "freeduet-eval-a b",
      "freeduet-eval-;rm",
      "",
    ])
      expect(() => assertEvalContainer(bad)).toThrow();
  });

  test("parse keeps one thread, skips broken lines; no calls leave the events as they were", () => {
    expect(
      parseLocalCalls(`${trace}\nnot json\n`, "th1").map((c) => c.tool),
    ).toEqual(["propose_lesson", "remove_lesson"]);
    const events = [{ type: "user" as const, text: "hi" }];
    expect(addLocalCalls(events, [])).toBe(events);
  });
});
