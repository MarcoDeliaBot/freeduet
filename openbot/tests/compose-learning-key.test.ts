import { expect, test } from "bun:test";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * D435. `FREEDUET_LEARNING_KEY` is what the server adds to the managed agent's token on the learning setting's routes. Other
 * agent containers hold that token on the same network as agent-freeduet, so compose gives this key to agent-freeduet alone.
 */
const root = join(import.meta.dir, "..");
const compose = readFileSync(join(root, "docker-compose.yml"), "utf8");

function servicesNaming(name: string): string[] {
  const found: string[] = [];
  let service = "";
  for (const line of compose.split("\n")) {
    service = line.match(/^ {2}([a-z0-9-]+):\s*$/)?.[1] ?? service;
    if (line.includes(name) && !line.trim().startsWith("#"))
      found.push(service);
  }
  return found;
}

test("other agent containers hold the agent's token and are never given the learning key", () => {
  expect(servicesNaming("MANAGED_AGENT_TOKEN").length).toBeGreaterThan(1);
  expect(servicesNaming("FREEDUET_LEARNING_KEY")).toEqual(["agent-freeduet"]);
});

test("start.sh makes the key, and no service's env_file is the settings file", () => {
  const start = readFileSync(join(root, "scripts/start.sh"), "utf8");
  expect(start).toContain('FREEDUET_LEARNING_KEY="$(openssl rand -hex 32)"');
  expect(compose).not.toMatch(/env_file:\s*\n\s*-\s*(path:\s*)?\.\/?\.env\b/);
});

/** D442 guards D435: the key is made once, and a second start keeps it. The lines are run out of start.sh itself. */
test.skipIf(process.platform === "win32")(
  "start.sh makes the key once and keeps it on a second start, and never prints it",
  () => {
    const start = readFileSync(join(root, "scripts/start.sh"), "utf8");
    const cut = (from: string, to: string) => {
      const begin = start.indexOf(from);
      const end = start.indexOf(to, begin);
      expect(begin).toBeGreaterThanOrEqual(0);
      expect(end).toBeGreaterThan(begin);
      return start.slice(begin, end + to.length);
    };
    const folder = mkdtempSync(join(tmpdir(), "d442-"));
    try {
      const file = join(folder, "settings");
      writeFileSync(file, "OTHER=1\n");
      const script = [
        "set -euo pipefail",
        `ENV_FILE='${file}'; ENV_NAME=settings; SECRETS_ROTATED=false`,
        cut("setting() {", "\n}\n"),
        cut("freeduet_env_line() {", "\n}\n"),
        cut(
          '  FREEDUET_LEARNING_KEY="$(setting',
          "  export FREEDUET_LEARNING_KEY\n",
        ),
        'echo "made=$SECRETS_ROTATED"',
      ].join("\n");
      const run = () => Bun.spawnSync(["bash", "-c", script]);
      const value = () =>
        readFileSync(file, "utf8").match(/^FREEDUET_LEARNING_KEY=(.*)$/m)?.[1];
      const first = run();
      expect(first.exitCode).toBe(0);
      const made = value();
      expect(made).toMatch(/^[0-9a-f]{64}$/);
      expect(first.stdout.toString()).toContain("made=true");
      expect(first.stdout.toString()).not.toContain(made as string);
      const second = run();
      expect(second.stdout.toString()).toContain("made=false");
      expect(value()).toBe(made as string);
      expect(statSync(file).mode & 0o777).toBe(0o600);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  },
);
