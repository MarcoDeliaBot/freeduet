/**
 * D222: Agent Reach's two pinned files are in every member's computer at /opt/agent-reach (read-only), copied from
 * the one source in the repository. Static, like browser-image.test.ts: it reads the Dockerfile, it builds nothing.
 */
import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dockerfile = readFileSync(
  join(import.meta.dir, "..", "Dockerfile"),
  "utf8",
);
const sourceDir = join(
  import.meta.dir,
  "..",
  "..",
  "examples",
  "freeduet",
  "agent-reach",
);

test("the image copies both pinned files to /opt/agent-reach and makes them read-only", () => {
  expect(dockerfile).toContain(
    "COPY examples/freeduet/agent-reach/build-requirements.txt examples/freeduet/agent-reach/requirements.txt /opt/agent-reach/",
  );
  expect(dockerfile).toContain(
    "chmod 0444 /opt/agent-reach/*.txt && chmod 0555 /opt/agent-reach",
  );
});

test("both source files exist and the build context does not exclude them", () => {
  for (const name of ["build-requirements.txt", "requirements.txt"])
    expect(existsSync(join(sourceDir, name))).toBe(true);
  const ignore = readFileSync(
    join(import.meta.dir, "..", "..", ".dockerignore"),
    "utf8",
  );
  expect(ignore).not.toMatch(/agent-reach|examples|\.txt/);
});
