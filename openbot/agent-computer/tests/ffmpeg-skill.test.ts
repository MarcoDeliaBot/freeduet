/**
 * Cam's editing tools (D423, docs/M1_PLAN.md section 358): kajisho5/ffmpeg-skill (MIT), fetched at one pinned
 * commit into /opt/ffmpeg-skill when the computer image is built. Static, like gamedev-library.test.ts: it
 * reads the Dockerfile and does not build the image.
 */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SHA = "6e452fe4f3f1d15787a02c061e4a7736bf1fa2b6";
const LICENSE_SHA256 =
  "7522b29e4d6e90f2a8fab15f07d224b1064c70692a872be9996ac1a88cf474e9";
const REFERENCES = [
  "scripts",
  "architecture",
  "devices",
  "ci-platform-pitfalls",
  "gotchas",
  "flags",
  "workflow",
  "report",
  "requests",
  "timestamps",
];

const dockerfile = readFileSync(
  join(import.meta.dir, "..", "Dockerfile"),
  "utf8",
);
// The one RUN instruction that builds /opt/ffmpeg-skill, from its first ARG to the blank line that ends it.
const start = dockerfile.indexOf("ARG FFMPEG_SKILL_SHA=");
const block = dockerfile.slice(start, dockerfile.indexOf("\n\n", start));

test("the tools are fetched at the pinned commit, and the build checks the commit and the licence", () => {
  expect(block).toContain(`ARG FFMPEG_SKILL_SHA=${SHA}\n`);
  expect(block).toContain(
    `ARG FFMPEG_SKILL_LICENSE_SHA256=${LICENSE_SHA256}\n`,
  );
  expect(block).toContain(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a shell variable in the Dockerfile, not a template
    'fetch -q --depth 1 https://github.com/kajisho5/ffmpeg-skill "${FFMPEG_SKILL_SHA}"',
  );
  expect(block).toContain(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a shell variable in the Dockerfile, not a template
    'test "$(git -C /tmp/ffmpeg-skill-src rev-parse HEAD)" = "${FFMPEG_SKILL_SHA}"',
  );
  expect(block).toContain(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a shell variable in the Dockerfile, not a template
    'echo "${FFMPEG_SKILL_LICENSE_SHA256}  LICENSE" | sha256sum -c -',
  );
});

test("only the parts that run are copied", () => {
  expect(block).toContain(
    "cp -r scripts templates mcp SKILL.md README.md LICENSE package.json /opt/ffmpeg-skill/",
  );
  const copied = block.match(/references\/[a-z-]+\.md/g) ?? [];
  expect(copied).toEqual(REFERENCES.map((name) => `references/${name}.md`));
  expect(block).toContain("cp docs/contract.md /opt/ffmpeg-skill/docs/");
  // Exactly these three copies, so nothing else of the repository can come in.
  expect(block.match(/\bcp\b/g)).toHaveLength(3);
  expect(block).not.toMatch(
    /benchmarks|demos|fuzz|tests|site|brand|evals|CHANGELOG/,
  );
});

test("the copy is read-only, and the build runs one tool without writing bytecode into it", () => {
  expect(block).toContain("chmod -R a-w /opt/ffmpeg-skill");
  expect(block).toContain(
    "PYTHONDONTWRITEBYTECODE=1 python3 /opt/ffmpeg-skill/scripts/probe.py --help > /dev/null",
  );
  expect(block.indexOf("chmod -R a-w")).toBeLessThan(block.indexOf("probe.py"));
});
