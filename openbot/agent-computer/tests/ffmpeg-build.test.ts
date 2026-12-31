/**
 * The computer's FFmpeg (D478, docs/M1_PLAN.md section 409): built from the official source at one pinned commit, with
 * no `libavcodec` of the distribution left beside it, because that one has CVE-2026-8461. The first tests read the
 * Dockerfile and do not build the image (the `component dockerfiles` job does). The last ones run the image's build
 * check, `image-check/ffmpeg-ready.sh`, against stand-ins for `ffmpeg` and `ffprobe`.
 */
import { afterAll, expect, test } from "bun:test";
import {
  chmodSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const VERSION = "8.1.4";
const SHA = "b591b1fc0f69af869a2462963b96ef8aeeb456b6";

const dockerfile = readFileSync(
  join(import.meta.dir, "..", "Dockerfile"),
  "utf8",
);
// Instructions only: a comment may name what the image must not hold.
const code = dockerfile
  .split("\n")
  .filter((line) => !line.startsWith("#"))
  .join("\n");
const buildStage = code.slice(
  code.indexOf("FROM ubuntu:24.04 AS ffmpeg-build"),
  code.indexOf("\nFROM ubuntu:24.04\n"),
);
const finalStage = code.slice(code.indexOf("\nFROM ubuntu:24.04\n"));

test("the release and its commit are pinned, and the build checks both", () => {
  expect(code).toContain(`ARG FFMPEG_VERSION=${VERSION}\n`);
  expect(buildStage).toContain(`ARG FFMPEG_SHA=${SHA}\n`);
  expect(buildStage).toContain(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a shell variable in the Dockerfile, not a template
    'fetch -q --depth 1 https://github.com/FFmpeg/FFmpeg "${FFMPEG_SHA}"',
  );
  expect(buildStage).toContain(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a shell variable in the Dockerfile, not a template
    'test "$(git -C /tmp/ffmpeg-src rev-parse HEAD)" = "${FFMPEG_SHA}"',
  );
  expect(buildStage).toContain(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a shell variable in the Dockerfile, not a template
    'test "$(cat RELEASE)" = "${FFMPEG_VERSION}"',
  );
});

test("the build links only what is listed, and nothing nonfree", () => {
  expect(buildStage).toContain("--disable-autodetect");
  expect(buildStage).toContain("--enable-gpl");
  expect(code).not.toContain("--enable-nonfree");
  expect(finalStage).toContain(
    "COPY --from=ffmpeg-build /out/usr/local /usr/local",
  );
  expect(finalStage).not.toContain("build-essential");
});

test("the distribution's ffmpeg is not installed, and its libavcodec is removed and kept out", () => {
  const installs = finalStage.match(/apt-get install[^&]*/g) ?? [];
  expect(installs.length).toBeGreaterThan(0);
  for (const install of installs) {
    expect(install).not.toMatch(
      /\s(ffmpeg|libavcodec\S*|gstreamer1\.0-libav)\s/,
    );
  }
  expect(finalStage).toContain(
    "apt-get purge -y gstreamer1.0-libav libavcodec60",
  );
  expect(finalStage).toContain(
    "Package: ffmpeg gstreamer1.0-libav libavcodec60 libavcodec-extra60\\nPin: release *\\nPin-Priority: -1",
  );
  // The purge comes after the step that brings the packages.
  expect(finalStage.indexOf("apt-get purge")).toBeGreaterThan(
    finalStage.indexOf("install --with-deps"),
  );
});

test("the image is checked after its last package is installed", () => {
  const check = finalStage.indexOf(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a shell variable in the Dockerfile, not a template
    'sh /opt/image-check/ffmpeg-ready.sh "${FFMPEG_VERSION}"',
  );
  expect(check).toBeGreaterThan(finalStage.lastIndexOf("apt-get install"));
  // Each check is joined with `&&` and tested, so a failing one fails the build. Whole lines: a check that is
  // commented out, or followed by `|| true`, is another line.
  const lines = finalStage.slice(check).split("\n");
  expect(lines).toContain(
    '  && test "$(command -v ffmpeg)" = /usr/local/bin/ffmpeg \\',
  );
  expect(lines).toContain(
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a dpkg-query format in the Dockerfile, not a template
    "  && ! dpkg-query -W -f='${Status}\\n' libavcodec60 libavcodec-extra60 gstreamer1.0-libav 2>/dev/null | grep -q 'ok installed' \\",
  );
  expect(lines).toContain(
    "  && test -z \"$(find / -xdev -name 'libavcodec*.so*' ! -path '/usr/local/lib/libavcodec.so*')\"",
  );
});

test("the check script stops at a failing step and reads the test clip back", () => {
  const script = readFileSync(
    join(import.meta.dir, "..", "image-check", "ffmpeg-ready.sh"),
    "utf8",
  ).split("\n");
  expect(script).toContain("set -eu");
  expect(script.some((line) => /^\s*set \+/.test(line))).toBe(false);
  expect(script).toContain(
    '[ "$codecs" = "h264 aac " ] || fail "the test clip holds \'$codecs\', not \'h264 aac \'"',
  );
});

const stubs: string[] = [];
afterAll(() => {
  for (const dir of stubs) rmSync(dir, { recursive: true, force: true });
});

/** Runs the check with an `ffmpeg` and an `ffprobe` that only answer what is asked before the first test clip. */
function check(version: string, buildconf = "--enable-gpl", encoders = "") {
  const dir = mkdtempSync(join(tmpdir(), "ffmpeg-ready-"));
  stubs.push(dir);
  const stub = `#!/bin/sh
case "$*" in
  -version) echo "ffmpeg version ${version} Copyright" ;;
  *-buildconf) echo "    ${buildconf}" ;;
  *-encoders) printf '${encoders}' ;;
esac
`;
  for (const tool of ["ffmpeg", "ffprobe"]) {
    writeFileSync(join(dir, tool), stub);
    chmodSync(join(dir, tool), 0o755);
  }
  const done = Bun.spawnSync(
    [
      "sh",
      join(import.meta.dir, "..", "image-check", "ffmpeg-ready.sh"),
      VERSION,
    ],
    { env: { PATH: `${dir}:/usr/bin:/bin` } },
  );
  return { code: done.exitCode, error: done.stderr.toString() };
}

test("the check refuses another version", () => {
  const distro = check("6.1.1-3ubuntu5");
  expect(distro.code).toBe(1);
  expect(distro.error).toContain("not the pinned '8.1.4'");
});

test("the check refuses a nonfree build", () => {
  const nonfree = check(VERSION, "--enable-nonfree");
  expect(nonfree.code).toBe(1);
  expect(nonfree.error).toContain("nonfree");
});

test("the check refuses a build with a missing encoder", () => {
  const partial = check(
    VERSION,
    "--enable-gpl",
    " V....D libx264 x264\\n V....D libx264rgb x264\\n",
  );
  expect(partial.code).toBe(1);
  expect(partial.error).toContain("missing from -encoders: libx265");
});
