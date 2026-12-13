/**
 * D345: FREEDUET_EVAL_TRACE_LOCAL_TOOLS makes agent-freeduet write Iris's local tool calls to a file
 * for the team evals. Only the eval stack's Compose file may set it: the person's own files never do.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SWITCH = "FREEDUET_EVAL_TRACE_LOCAL_TOOLS";
const OPENBOT = join(import.meta.dir, "..");
const read = (relative: string) =>
  readFileSync(join(OPENBOT, relative), "utf8");

describe("the eval-only trace switch (D345)", () => {
  test("the eval stack's Compose file sets it for agent-freeduet", () => {
    expect(read("scripts/freeduet-eval-compose.yml")).toMatch(
      new RegExp(`agent-freeduet:\\s+environment:\\s+${SWITCH}: "1"`),
    );
  });

  test("the person's Compose file, env example, installers and start script never name it", () => {
    const files = [
      "docker-compose.yml",
      ".env.example",
      "scripts/start.sh",
      "scripts/install.sh",
      "scripts/install.ps1",
      "scripts/install-service.sh",
      "agent-freeduet/Dockerfile",
      "examples/freeduet/agents.yaml",
    ];
    for (const file of files)
      expect({ file, text: read(file) }).toEqual({
        file,
        text: expect.not.stringContaining(SWITCH),
      });
  });

  test("no shell script or compose file other than the eval stack's names it", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(OPENBOT, dir), {
        withFileTypes: true,
      })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) {
          if (!["node_modules", ".git", "site"].includes(entry.name))
            walk(path);
        } else if (
          /\.(sh|ps1|ya?ml)$/.test(entry.name) &&
          read(path).includes(SWITCH)
        ) {
          hits.push(path);
        }
      }
    };
    walk("scripts");
    walk(".");
    expect(
      [...new Set(hits)].filter(
        (h) => !h.endsWith("freeduet-eval-compose.yml"),
      ),
    ).toEqual([]);
  });
});
