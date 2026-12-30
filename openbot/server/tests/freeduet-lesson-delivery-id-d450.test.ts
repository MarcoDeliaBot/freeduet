import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/*
 * D450: agent-freeduet takes a message of a linked messaging app for the person's own by its id,
 * `delivery:` and the run id of the signed statement (freeduet/origin.py). The id is made in index.ts,
 * which starts the server when imported, so both sources are read.
 */

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("the id of a delivered message", () => {
  test("is the prefix agent-freeduet expects and the run's own id", () => {
    const origin = read("../../agent-freeduet/freeduet/origin.py");
    const prefix = origin.match(/^DELIVERY_ID_PREFIX = "([^"]+)"$/m)?.[1];
    expect(prefix).toBe("delivery:");
    const server = read("../src/index.ts");
    expect(server).toMatch(
      new RegExp(
        `runId: input\\.runId,[^}]*userMessage: \\{\\s*id: \`${prefix}\\$\\{input\\.runId\\}\`,`,
      ),
    );
  });
});
