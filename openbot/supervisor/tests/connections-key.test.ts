import { describe, expect, test } from "bun:test";
import { environmentFor } from "../src/environment";

/**
 * D382. The key that seals a plan sign-in (`FREEDUET_CONNECTIONS_KEY`) is for agent-freeduet only. The supervisor can be started
 * from an environment that holds the whole settings file, and it creates every member's computer; what a computer is told is
 * built by `environmentFor` from an allow-list (install-secret.test.ts), so the key is not in it, by name or by value.
 */
const KEY = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", "");

describe("a Bot's computer and the connections key", () => {
  test("is never handed the key, by name or by value", () => {
    const told = environmentFor("freeduet", {
      FREEDUET_CONNECTIONS_KEY: KEY,
      SUPERVISOR_TOKEN: "supervisor-token-value",
      COMPUTER_BROWSER_MODE: "headless",
    }).join("\n");
    expect(told).not.toContain(KEY);
    expect(told).not.toContain("FREEDUET_CONNECTIONS_KEY");
  });
});
