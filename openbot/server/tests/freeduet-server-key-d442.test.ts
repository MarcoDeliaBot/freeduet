import { describe, expect, spyOn, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../src/config";
import { pinModelBaseToRouter } from "../src/freeduet/model-base";

/**
 * D442. agent-freeduet asks for a key that only the server and it are given, because other agent containers hold
 * MANAGED_AGENT_TOKEN. The server presents it to agent-freeduet and to no other address.
 */
const KEY = crypto.randomUUID();
const environment = {
  DATABASE_URL: "postgresql://openbot:openbot@localhost:5432/openbot",
  KEY_ENCRYPTION_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
  FREEDUET_INTELLIGENCE: "off",
  OPENBOT_SINGLE_USER: "true",
  MANAGED_AGENT_AG_UI_URL: "http://localhost:4230/",
  MANAGED_AGENT_TOKEN: "managed-agent-token",
  FREEDUET_LEARNING_KEY: KEY,
};
const managed = (changes: Record<string, string>) =>
  loadConfig({ ...environment, ...changes }).managedAgent;

describe("D442: which endpoint is given the server's key", () => {
  test("agent-freeduet, on the router's port", () => {
    expect(managed({})?.serverKey).toBe(KEY);
    expect(
      managed({
        FREEDUET_PORT: "4231",
        MANAGED_AGENT_AG_UI_URL: "http://127.0.0.1:4231/",
      })?.serverKey,
    ).toBe(KEY);
  });

  test("not another Bot, and not with the router off", () => {
    const keys = (changes: Record<string, string>) =>
      Object.keys(managed(changes) ?? {}).sort();
    expect(
      keys({ MANAGED_AGENT_AG_UI_URL: "http://localhost:4201/ag-ui" }),
    ).toEqual(["endpoint", "token"]);
    expect(keys({ FREEDUET_ROUTER: "off" })).toEqual(["endpoint", "token"]);
  });

  test("with none configured the log names the variable, and no value", () => {
    const said: string[] = [];
    const warn = spyOn(console, "warn").mockImplementation((line) => {
      said.push(String(line));
    });
    try {
      expect(
        Object.keys(managed({ FREEDUET_LEARNING_KEY: "  " }) ?? {}).sort(),
      ).toEqual(["endpoint", "token"]);
      expect(said.join("\n")).toContain("FREEDUET_LEARNING_KEY");
      expect(said.join("\n")).not.toContain("managed-agent-token");
    } finally {
      warn.mockRestore();
    }
  });
});

describe("D442: the server's own model calls", () => {
  test("present the server's key, over the ANTHROPIC_API_KEY that containers also get", () => {
    const process: Record<string, string | undefined> = {
      ANTHROPIC_API_KEY: "the-local-key",
      ANTHROPIC_BASE_URL: "http://localhost:4230/v1",
      FREEDUET_LEARNING_KEY: KEY,
    };
    const said: string[] = [];
    pinModelBaseToRouter(process, (line) => said.push(line));
    expect(process.ANTHROPIC_API_KEY).toBe(KEY);
    expect(said.join("\n")).not.toContain(KEY);
  });

  test("are left alone with the router off, or with no key to present", () => {
    for (const extra of [
      { FREEDUET_ROUTER: "off", FREEDUET_LEARNING_KEY: KEY },
      { FREEDUET_LEARNING_KEY: "" },
    ]) {
      const process: Record<string, string | undefined> = {
        ANTHROPIC_API_KEY: "theirs",
        ...extra,
      };
      pinModelBaseToRouter(process, () => {});
      expect(process.ANTHROPIC_API_KEY).toBe("theirs");
    }
  });
});

test("D442: nothing in the server writes the token header by hand towards agent-freeduet", () => {
  const source = join(import.meta.dir, "..", "src");
  const writers = (readdirSync(source, { recursive: true }) as string[])
    .filter((file) => file.endsWith(".ts"))
    .filter((file) =>
      /(\[AGENT_TOKEN_HEADER\]|"x-openbot-agent-token")\s*:/.test(
        readFileSync(join(source, file), "utf8"),
      ),
    )
    .sort();
  // plan-model.ts talks to the harness picked during setup, which is one of the containers.
  expect(writers).toEqual([
    "agents/managed-endpoint.ts",
    "agents/plan-model.ts",
  ]);
});
