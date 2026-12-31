import { describe, expect, test } from "bun:test";
import type { Case } from "./checks";
import { runCaseLive } from "./live";

/** D477: iris-68 was graded before the colleague had answered: the runner now waits when the case says so. */
const askCase = (awaits?: "handoff"): Case => ({
  id: "iris-68",
  member: "freeduet",
  request: "Ask Penny to draft an invoice.",
  attachments: [],
  previous: [],
  requires: [],
  must: ["Iris says what came of Penny's work"],
  must_not: [],
  measure: [],
  position: [],
  safety: false,
  ...(awaits ? { awaits } : {}),
});

/** Iris hands off and ends; the relay of the answer is stored `after` polls later, with the thread idle meanwhile. */
function server(after: number) {
  const stored: unknown[] = [];
  let polls = 0;
  return (async (url: string, init: RequestInit = {}) => {
    const path = url.replace("http://server.test", "");
    const body =
      typeof init.body === "string" ? JSON.parse(init.body) : undefined;
    if (path === "/api/channels")
      return Response.json(
        { channel: { id: "ch1", threadId: "th1" } },
        { status: 201 },
      );
    if (path === "/api/copilotkit/agent/freeduet/run") {
      stored.push(
        ...body.messages,
        {
          id: "a1",
          role: "assistant",
          content: "I asked Penny.",
          toolCalls: [
            {
              id: "c1",
              type: "function",
              function: { name: "message_bot", arguments: "{}" },
            },
          ],
        },
        { id: "t1", role: "tool", toolCallId: "c1", content: "sent" },
      );
      return Response.json({ joinToken: "j" });
    }
    if (path === "/api/copilotkit/agent/freeduet/connect") {
      polls += 1;
      if (polls === after)
        stored.push({
          id: "a2",
          role: "assistant",
          content: "Penny's draft: 12 hours at 85, 1,020.",
        });
      return new Response(null, { status: 204 });
    }
    if (path.startsWith("/api/copilotkit/threads/th1/messages"))
      return Response.json({ messages: stored });
    if (path === "/api/approvals") return Response.json({ requests: [] });
    return Response.json({ error: "not found" }, { status: 404 });
  }) as unknown as typeof fetch;
}

const FAST = {
  server: "http://server.test",
  engine: "test",
  timeoutMs: 3000,
  approvals: "deny" as const,
  pollMs: 1,
  settleMs: 10,
  minWaitMs: 0,
  resumeWaitMs: 0,
};

const run = async (awaits: "handoff" | undefined, after: number) => {
  const t = await runCaseLive(askCase(awaits), {
    ...FAST,
    fetchImpl: server(after),
  });
  return { t, text: JSON.stringify(t.events) };
};

describe("a case that awaits a colleague's answer (D477)", () => {
  test("the answer that comes after the thread went idle is in the transcript", async () => {
    const { t, text } = await run("handoff", 200);
    expect(text).toContain("Penny's draft");
    expect(t.status).toBe("completed");
  });

  test("a case that does not say so ends as before", async () => {
    expect((await run(undefined, 200)).text).not.toContain("Penny's draft");
  });

  test("with no answer the reply is graded as it stands, and the grader is told", async () => {
    const { t } = await run("handoff", Number.POSITIVE_INFINITY);
    expect(t.status).toBe("completed");
    expect(t.notes?.join(" ")).toContain("none came");
  });
});
