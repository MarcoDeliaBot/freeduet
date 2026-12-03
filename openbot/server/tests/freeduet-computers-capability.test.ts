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
});
