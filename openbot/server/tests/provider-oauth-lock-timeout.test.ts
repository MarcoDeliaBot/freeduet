import { expect, test } from "bun:test";
import { WINDOWS_LOCK_HELPER_ANSWER_MS } from "../src/provider-oauth-lock";

// Upstream OpenBot #1456: on Windows the lock helper gives up after 15 s while
// PowerShell is still compiling the lock's C#, so the store read as busy.
// The helper's own script gives up 5 s after its first try, so the outer stop
// only has to catch a helper that hangs; it must be 60 s.
test("the Windows credential lock helper waits 60 seconds for its answer", () => {
  expect(WINDOWS_LOCK_HELPER_ANSWER_MS).toBe(60_000);
});

test("the Windows helper's answer wait outlasts the script's own 5 second give-up", () => {
  expect(WINDOWS_LOCK_HELPER_ANSWER_MS).toBeGreaterThan(5_000);
});
