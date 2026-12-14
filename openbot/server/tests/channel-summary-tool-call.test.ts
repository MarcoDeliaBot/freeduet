import { describe, expect, test } from "bun:test";
import { isToolCallText } from "../src/channels/summary";

describe("tool-call markup is never a channel title", () => {
  test("the invoke and parameter tags the Bash call is written with", () => {
    expect(
      isToolCallText(
        '<invoke name="Bash"> <parameter name="command">cd /tmp/x',
      ),
    ).toBe(true);
  });

  test("the function_calls, tool_call and special-token forms", () => {
    expect(isToolCallText("<function_calls>")).toBe(true);
    expect(isToolCallText('<tool_call id="call-1">')).toBe(true);
    expect(isToolCallText("<tool_calls>")).toBe(true);
    expect(isToolCallText("<|tool_call|>")).toBe(true);
    expect(isToolCallText("<|tool_call_start|>")).toBe(true);
    expect(isToolCallText("```tool_call")).toBe(true);
  });

  test("an ordinary title, even one with a word or a bracket in it, passes", () => {
    expect(isToolCallText("Travel receipt rules")).toBe(false);
    expect(isToolCallText("Fix the layout of the <div> header")).toBe(false);
    expect(isToolCallText("Parameter tags in our styleguide")).toBe(false);
    expect(isToolCallText("Function calls in Python")).toBe(false);
  });
});
