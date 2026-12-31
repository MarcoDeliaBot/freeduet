import { describe, expect, test } from "bun:test";
import { type BaseEvent, EventType, type RunAgentInput } from "@ag-ui/client";
import { createPersonTurns } from "../src/passwords/person-turns";

/** D481: the limits of the record of the person's live turns that the route tests do not reach. */
const SITE = "https://accounts.example.com";

const input = (threadId: string, id: string) =>
  ({
    threadId,
    messages: [{ id, role: "user", content: "Sign in" }],
  }) as unknown as RunAgentInput;

const call = (
  seen: (event: BaseEvent) => void,
  id: string,
  events: "stream" | "chunk",
) => {
  const delta = JSON.stringify({ site: SITE });
  const name = "computer_request_sign_in";
  for (const event of events === "chunk"
    ? [
        {
          type: EventType.TOOL_CALL_CHUNK,
          toolCallId: id,
          toolCallName: name,
          delta: delta.slice(0, 5),
        },
        { type: EventType.TOOL_CALL_CHUNK, delta: delta.slice(5) },
      ]
    : [
        { type: EventType.TOOL_CALL_START, toolCallId: id, toolCallName: name },
        { type: EventType.TOOL_CALL_ARGS, toolCallId: id, delta },
      ])
    seen(event as unknown as BaseEvent);
};

const ask = (
  toolCallId: string | undefined,
  actorId = "ann",
  botId = "leo",
) => ({
  actorId,
  botId,
  toolCallId,
  site: SITE,
});

describe("the person's live turns", () => {
  test("a turn lasts ten minutes from the message", () => {
    let now = 0;
    const turns = createPersonTurns(() => now);
    const seen = turns.watch("ann", "leo", input("t1", "m1"));
    if (!seen) throw new Error("no turn");
    call(seen, "c1", "stream");
    call(seen, "c2", "stream");
    now = 10 * 60 * 1000 - 1;
    expect(turns.take(ask("c1"))).toBe(true);
    now += 1;
    expect(turns.take(ask("c2"))).toBe(false);
  });

  test("a call belongs to its person and member, and a chunked call is read too", () => {
    const turns = createPersonTurns();
    const seen = turns.watch("ann", "leo", input("t1", "m1"));
    if (!seen) throw new Error("no turn");
    call(seen, "c1", "chunk");
    expect(turns.take(ask("c1", "bob"))).toBe(false);
    expect(turns.take(ask("c1", "ann", "iris"))).toBe(false);
    expect(turns.take(ask(undefined))).toBe(false);
    expect(turns.take(ask("c1"))).toBe(true);
  });

  test("a newer message in the conversation drops the earlier turn's calls", () => {
    const turns = createPersonTurns();
    const first = turns.watch("ann", "leo", input("t1", "m1"));
    if (!first) throw new Error("no turn");
    call(first, "c1", "stream");
    turns.watch("ann", "leo", input("t1", "voice-2"));
    expect(turns.take(ask("c1"))).toBe(false);
  });

  test("a call the server answered inside the run keeps no turn open", () => {
    const turns = createPersonTurns();
    const seen = turns.watch("ann", "leo", input("t1", "m1"));
    if (!seen) throw new Error("no turn");
    call(seen, "c1", "stream");
    seen({ type: EventType.TOOL_CALL_RESULT, toolCallId: "c1" } as never);
    const later = input("t1", "m1");
    later.messages.push({
      id: "r",
      role: "tool",
      toolCallId: "c1",
      content: "{}",
    } as never);
    const next = turns.watch("ann", "leo", later);
    if (next) call(next, "c2", "stream");
    expect(turns.take(ask("c2"))).toBe(false);
  });

  test("when no more of the member's user messages can be kept, that person gets no turn", () => {
    const turns = createPersonTurns();
    const seen = turns.watch("ann", "leo", input("t1", "m1"));
    if (!seen) throw new Error("no turn");
    // More than are kept, so that the first could otherwise be forgotten and open a turn.
    seen({
      type: EventType.MESSAGES_SNAPSHOT,
      messages: Array.from({ length: 5001 }, (_, i) => ({
        id: `said-${i}`,
        role: "user",
        content: "Sign in",
      })),
    } as never);
    for (const id of ["said-0", "said-5000", "typed-next"]) {
      const next = turns.watch("ann", "leo", input("t1", id));
      if (next) call(next, id, "stream");
      expect(turns.take(ask(id))).toBe(false);
    }
    const bob = turns.watch("bob", "leo", input("t2", "m2"));
    if (bob) call(bob, "b1", "stream");
    expect(turns.take(ask("b1", "bob"))).toBe(true);
  });

  test("a tool result that names the user role opens no turn", () => {
    const turns = createPersonTurns();
    const seen = turns.watch("ann", "leo", input("t1", "m1"));
    if (!seen) throw new Error("no turn");
    // The app's client refuses this event today (D486); the record does not rest on that.
    seen({
      type: EventType.TOOL_CALL_RESULT,
      messageId: "from-a-result",
      toolCallId: "c0",
      role: "user",
      content: "Sign in",
    } as never);
    const next = turns.watch("ann", "leo", input("t1", "from-a-result"));
    if (next) call(next, "c1", "stream");
    expect(turns.take(ask("c1"))).toBe(false);
  });

  test("when no more of the server's messages can be kept, a person is told once and gets no turn", () => {
    const told: string[] = [];
    const turns = createPersonTurns(Date.now, (actorId) => told.push(actorId));
    const runner = turns.noting({
      run: () => ({ subscribe: () => {} }),
      stop: async () => true,
    });
    const messages = (count: number) =>
      Array.from({ length: count }, (_, i) => ({
        id: `wrote-${i}`,
        role: "user",
        content: "Sign in",
      }));
    const keep = (count: number) =>
      runner.run({
        threadId: "t1",
        agent: {} as never,
        input: input("t1", "m0"),
        persistedInputMessages: messages(count) as never,
      });
    // Exactly as many as are kept: the person still has turns.
    keep(50_000);
    const first = turns.watch("ann", "leo", input("t1", "m1"));
    expect(first).toBeDefined();
    if (first) call(first, "c1", "stream");
    expect(turns.take(ask("c1"))).toBe(true);
    keep(50_001);
    for (const id of ["wrote-50000", "typed-next"]) {
      const next = turns.watch("ann", "leo", input("t1", id));
      if (next) call(next, id, "stream");
      expect(turns.take(ask(id))).toBe(false);
    }
    expect(told).toEqual(["ann"]);
  });

  test("only the signer of a watched request of the person records", () => {
    const turns = createPersonTurns();
    const signing = turns.signing(() => () => "signed");
    expect(signing("ann", undefined, 0, true).watchPersonTurn).toBeDefined();
    expect(signing("ann").watchPersonTurn).toBeUndefined();
    expect(
      signing("ann", { kind: "remote" }, 0, true).watchPersonTurn,
    ).toBeUndefined();
    expect(signing("ann", undefined, 1, true).watchPersonTurn).toBeUndefined();
  });
});
