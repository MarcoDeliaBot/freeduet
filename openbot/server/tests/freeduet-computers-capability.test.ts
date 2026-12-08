/**
 * D294: `/api/capabilities` says whether the members have a computer in this installation. The native Windows
 * launcher starts none, so its app is told plainly; a deployment that names a computer says true.
 */
import { describe, expect, test } from "bun:test";
import { createApp } from "../src/app";
import { loadConfig } from "../src/config";
import { testEnvironment } from "./support/environment";

async function capabilities(extra: Record<string, string>) {
  const app = createApp(loadConfig(testEnvironment(extra)));
  const response = await app.request("http://openbot.local/api/capabilities");
  expect(response.status).toBe(200);
  return (await response.json()) as Record<string, unknown>;
}

describe("/api/capabilities and the members' computers", () => {
  test("no computer configured: computers is false", async () => {
    expect((await capabilities({})).computers).toBe(false);
  });

  test("a shared computer configured: computers is true", async () => {
    expect(
      (
        await capabilities({
          AGENT_COMPUTER_URL: "http://127.0.0.1:4100",
          COMPUTER_TOKEN: "t".repeat(32),
        })
      ).computers,
    ).toBe(true);
  });

  test("D310: FREEDUET_COMPUTERS=browser-only with a computer says computerKind browser-only; without a computer it says nothing", async () => {
    const withComputer = await capabilities({
      AGENT_COMPUTER_URL: "http://127.0.0.1:4100",
      COMPUTER_TOKEN: "t".repeat(32),
    });
    expect(withComputer.computerKind).toBeUndefined();
    const previous = process.env.FREEDUET_COMPUTERS;
    process.env.FREEDUET_COMPUTERS = "browser-only";
    try {
      const told = await capabilities({
        AGENT_COMPUTER_URL: "http://127.0.0.1:4100",
        COMPUTER_TOKEN: "t".repeat(32),
      });
      expect(told.computers).toBe(true);
      expect(told.computerKind).toBe("browser-only");
      expect((await capabilities({})).computerKind).toBeUndefined();
    } finally {
      if (previous === undefined) delete process.env.FREEDUET_COMPUTERS;
      else process.env.FREEDUET_COMPUTERS = previous;
    }
  });
});
