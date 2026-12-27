import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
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
  expect(start).toContain(
    'FREEDUET_LEARNING_KEY="$(openssl rand -hex 32)"',
  );
  expect(compose).not.toMatch(/env_file:\s*\n\s*-\s*(path:\s*)?\.\/?\.env\b/);
});
