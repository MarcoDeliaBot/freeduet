import { expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * D382. `FREEDUET_CONNECTIONS_KEY` seals a plan sign-in on agent-freeduet's volume. Compose gives it to that one service and
 * to no other, as the installation's secret is given to none (tests/compose.test.ts, D28): the supervisor and every other
 * service stay without it, and so do the members' computers (supervisor/tests/connections-key.test.ts).
 */
const root = join(import.meta.dir, "..");
const KEY = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", "");

test("the connections key reaches agent-freeduet's environment and no other service's", () => {
  const rendered = JSON.parse(
    execFileSync(
      "docker",
      [
        "compose",
        "--env-file",
        "/dev/null",
        "--profile",
        "*",
        "config",
        "--format",
        "json",
      ],
      {
        cwd: root,
        env: {
          PATH: process.env.PATH ?? "",
          PICKED_HARNESS_IMAGE: "openbot-agent-langgraph-agui:test",
          FREEDUET_CONNECTIONS_KEY: KEY,
        },
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    ),
  ) as { services: Record<string, { environment?: Record<string, string> }> };
  const holders = Object.entries(rendered.services)
    .filter(([, service]) => JSON.stringify(service).includes(KEY))
    .map(([name]) => name);
  expect(holders).toEqual(["agent-freeduet"]);
  expect(
    rendered.services["agent-freeduet"]?.environment?.FREEDUET_CONNECTIONS_KEY,
  ).toBe(KEY);
});

test("the compose file names the key once, inside agent-freeduet's service", () => {
  const text = readFileSync(join(root, "docker-compose.yml"), "utf8");
  const lines = text.split("\n");
  const named = lines.flatMap((line, index) =>
    line.includes("FREEDUET_CONNECTIONS_KEY:") ? [index] : [],
  );
  expect(named.length).toBe(1);
  let service = "";
  for (let i = named[0] as number; i >= 0; i--) {
    const header = lines[i]?.match(/^ {2}([a-z0-9-]+):\s*$/);
    if (header) {
      service = header[1] as string;
      break;
    }
  }
  expect(service).toBe("agent-freeduet");
});

test("the key is named only by the agent's store, start.sh, compose, the PowerShell lib and tests", () => {
  const files = execFileSync("git", ["ls-files", "-z", "."], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);
  const named = files
    .filter(
      (file) =>
        !/(^|\/)(tests?|__tests__)\//.test(file) &&
        !/\.(test|spec)\.|\.Tests\.ps1$/.test(file),
    )
    .filter((file) => {
      try {
        return readFileSync(join(root, file), "utf8").includes(
          "FREEDUET_CONNECTIONS_KEY",
        );
      } catch {
        return false;
      }
    });
  expect(named.sort()).toEqual([
    "agent-freeduet/freeduet/connection_store.py",
    "docker-compose.yml",
    "scripts/start.sh",
    "scripts/windows/FreeDuet.Lib.ps1",
  ]);
});
