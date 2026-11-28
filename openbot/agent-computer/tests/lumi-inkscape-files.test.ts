/**
 * D229: Lumi's Inkscape pilot. The image has `inkscape` from the distribution and the pilot's one pinned file at
 * /opt/lumi-inkscape (read-only), copied from the one source in the repository. Static, like agent-reach-files.test.ts:
 * it reads the Dockerfile, it builds nothing.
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
  "lumi-inkscape",
);

test("the image installs inkscape without recommended packages and runs it once", () => {
  expect(dockerfile).toContain(
    "apt-get install -y --no-install-recommends inkscape",
  );
  expect(dockerfile).toContain("inkscape --version | grep -q Inkscape");
});

test("the image copies the pinned file to /opt/lumi-inkscape and makes it read-only", () => {
  expect(dockerfile).toContain(
    "COPY examples/freeduet/lumi-inkscape/requirements.txt /opt/lumi-inkscape/",
  );
  expect(dockerfile).toContain(
    "chmod 0444 /opt/lumi-inkscape/*.txt && chmod 0555 /opt/lumi-inkscape",
  );
});

test("the source file exists, every requirement has hashes, and the build context does not exclude it", () => {
  const file = join(sourceDir, "requirements.txt");
  expect(existsSync(file)).toBe(true);
  const text = readFileSync(file, "utf8");
  expect(text).toContain("cli-anything-inkscape==1.0.0");
  expect(text).not.toMatch(/^[^#\n]*(>=|~=|latest)/m);
  const hashes = text.match(/--hash=sha256:[0-9a-f]{64}/g) ?? [];
  expect(hashes.length).toBeGreaterThanOrEqual(4);
  const ignore = readFileSync(
    join(import.meta.dir, "..", "..", ".dockerignore"),
    "utf8",
  );
  expect(ignore).not.toMatch(/lumi-inkscape|examples|\.txt/);
});
