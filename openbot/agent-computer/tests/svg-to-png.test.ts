/**
 * D223: the member computer image installs librsvg2-bin (rsvg-convert, SVG to PNG) and the four builders who make
 * images say which tools are really there. Static, like agent-reach-files.test.ts: it reads files, it builds nothing.
 */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const dockerfile = readFileSync(
  join(import.meta.dir, "..", "Dockerfile"),
  "utf8",
);
const agents = readFileSync(
  join(import.meta.dir, "..", "..", "examples", "freeduet", "agents.yaml"),
  "utf8",
);

test("the image installs librsvg2-bin without recommended packages and runs it", () => {
  expect(dockerfile).toMatch(
    /apt-get install -y --no-install-recommends librsvg2-bin/,
  );
  expect(dockerfile).toContain("rsvg-convert -f png");
});

test("Lumi, Kai, Ada and Cam each name the tools that are really there", () => {
  for (const id of ["designer", "gamedev", "webdev", "video"]) {
    const start = agents.indexOf(`  - id: ${id}\n`);
    expect(start).toBeGreaterThan(-1);
    const next = agents.indexOf("\n  - id: ", start + 1);
    const block = agents.slice(start, next === -1 ? undefined : next);
    expect(block).toContain("`rsvg-convert` turns SVG into PNG");
    expect(block).toContain("/opt/office/bin/python");
    expect(block).toContain("python3 -m venv /workspace/<name>");
    expect(block).toContain("do not work around it in a loop");
  }
});
