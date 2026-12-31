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
    expect(turns.watch("ann", "leo", later)).toBeUndefined();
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
