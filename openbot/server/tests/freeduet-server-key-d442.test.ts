import { describe, expect, spyOn, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../src/config";
import {
  pinModelBaseToRouter,
  useServerKeyAtRouter,
} from "../src/freeduet/model-base";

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

  test("this computer or agent-freeduet's Compose name, and no other host on the port", () => {
    for (const host of ["127.0.0.1", "[::1]", "agent-freeduet"])
      expect(
        managed({ MANAGED_AGENT_AG_UI_URL: `http://${host}:4230/` })?.serverKey,
      ).toBe(KEY);
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    try {
      for (const host of [
        "192.168.1.10",
        "host.docker.internal",
        "example.test",
      ])
        expect(
          Object.keys(
            managed({ MANAGED_AGENT_AG_UI_URL: `http://${host}:4230/` }) ?? {},
          ).sort(),
        ).toEqual(["endpoint", "token"]);
      const refused = warn.mock.calls
        .map((call) => String(call[0]))
        .filter((line) => line.includes("FREEDUET_LEARNING_KEY is not sent"));
      expect(refused).toHaveLength(3);
      expect(refused.join("\n")).not.toContain(KEY);
    } finally {
      warn.mockRestore();
    }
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
  const run = (changes: Record<string, string | undefined>) => {
    const settings: Record<string, string | undefined> = {
      ANTHROPIC_API_KEY: "the-local-key",
      ANTHROPIC_BASE_URL: "http://localhost:4230/v1",
      FREEDUET_LEARNING_KEY: KEY,
      ...changes,
    };
    const swapped = useServerKeyAtRouter(settings);
    return { swapped, key: settings.ANTHROPIC_API_KEY };
  };

  test("present the server's key at the router's own address", () => {
    for (const base of [
      "http://localhost:4230/v1",
      "http://localhost:4230",
      "http://127.0.0.1:4230/v1/",
      "http://[::1]:4230",
      "http://agent-freeduet:4230/v1",
    ])
      expect(run({ ANTHROPIC_BASE_URL: base })).toEqual({
        swapped: true,
        key: KEY,
      });
    expect(
      run({
        FREEDUET_PORT: "4231",
        ANTHROPIC_BASE_URL: "http://localhost:4231",
      }),
    ).toEqual({ swapped: true, key: KEY });
  });

  test("never present it to any other base", () => {
    for (const base of [
      "https://api.anthropic.com",
      "http://192.168.1.10:4230/v1",
      "http://host.docker.internal:4230/v1",
      "http://localhost.example.test:4230",
      "https://localhost:4230",
      "http://localhost:4201/v1",
      "http://localhost:4230/proxy",
      "http://user@localhost:4230",
      "not a url",
      "",
      undefined,
    ])
      expect(run({ ANTHROPIC_BASE_URL: base })).toEqual({
        swapped: false,
        key: "the-local-key",
      });
  });

  test("are left alone with the router off, or with no key to present", () => {
    for (const changes of [
      { FREEDUET_ROUTER: "off" },
      { FREEDUET_ROUTER: " OFF " },
      { FREEDUET_LEARNING_KEY: "" },
    ])
      expect(run(changes)).toEqual({ swapped: false, key: "the-local-key" });
  });

  test("after the pin, FreeDuet's package ends on the router with the key", () => {
    const settings: Record<string, string | undefined> = {
      ANTHROPIC_BASE_URL: "https://api.anthropic.com",
      FREEDUET_LEARNING_KEY: KEY,
    };
    const said: string[] = [];
    pinModelBaseToRouter(settings, (line) => said.push(line));
    useServerKeyAtRouter(settings);
    expect(settings.ANTHROPIC_API_KEY).toBe(KEY);
    expect(said.join("\n")).not.toContain(KEY);
  });

  test("the server does the swap whatever the package: the call is outside the package's condition", () => {
    const index = readFileSync(
      join(import.meta.dir, "..", "src", "index.ts"),
      "utf8",
    );
    expect(index).toMatch(/^useServerKeyAtRouter\(process\.env\);$/m);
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
