/**
 * D421, D422: the starters (examples/freeduet/starters/) are one file each, ask nothing of the network
 * and are in the computer image at /opt/starters, read only. Static, like lumi-inkscape-files.test.ts:
 * it reads the files, it builds nothing. What they do in a browser is in starters-browser.test.ts.
 */
import { expect, test } from "bun:test";
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const openbot = join(import.meta.dir, "..", "..");
const starters = join(openbot, "examples", "freeduet", "starters");
const NAMES = ["bookings", "game", "shop", "shop-window"];

const page = (name: string) =>
  readFileSync(join(starters, name, "index.html"), "utf8");

test("there are four starters, each one HTML file of under 10 MB and a README", () => {
  const folders = readdirSync(starters, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  expect(folders).toEqual(NAMES);
  for (const name of NAMES) {
    expect(readdirSync(join(starters, name)).sort()).toEqual([
      "README.md",
      "index.html",
    ]);
    expect(statSync(join(starters, name, "index.html")).size).toBeLessThan(
      10 * 1024 * 1024,
    );
  }
});

test.each(NAMES)("%s names no outside address and loads nothing", (name) => {
  // The one address: the message link that the shop and the bookings build from the person's number.
  const text = page(name).replaceAll('"https://wa.me/" + phone', "");
  expect(text).not.toMatch(/\b(https?|wss?|ftp):/i);
  expect(text).not.toMatch(/(src|href|action|srcset)\s*=\s*["']\s*\/\//i);
  expect(text).not.toMatch(/url\(|@import|@font-face/i);
  expect(text).not.toMatch(/<link\b|<iframe\b|<object\b|<embed\b|<script\s/i);
  expect(text).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
  expect(readFileSync(join(starters, name, "README.md"), "utf8")).not.toContain(
    "://",
  );
});

test.each(NAMES)("%s works in the preview's closed box", (name) => {
  const text = page(name);
  expect(text).not.toMatch(/<form\b|type=["']submit|\.submit\(/i);
  expect(text).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
  for (const [tag] of text.matchAll(/<button\b[^>]*>/g)) {
    expect(tag).toContain('type="button"');
  }
});

test.each(NAMES)("%s keeps its content on top and names its parts", (name) => {
  const text = page(name);
  expect(text.split("const CONTENT = {").length).toBe(2);
  expect(text.indexOf("const CONTENT = {")).toBeLessThan(
    text.indexOf("<style>"),
  );
  expect(text).toContain("color-scheme: light");
  const parts = [...text.matchAll(/<(header|section|footer)\b[^>]*>/g)];
  expect(parts.length).toBeGreaterThan(1);
  for (const [tag] of parts) expect(tag).toMatch(/data-part="[a-z]+"/);
});

test("the image copies the starters to /opt/starters, checks them and makes them read-only", () => {
  const dockerfile = readFileSync(
    join(openbot, "agent-computer", "Dockerfile"),
    "utf8",
  );
  expect(dockerfile).toContain("COPY examples/freeduet/starters /opt/starters");
  expect(dockerfile).toContain("for s in shop-window game shop bookings");
  expect(dockerfile).toContain('test -s "/opt/starters/$s/index.html"');
  expect(dockerfile).toContain("find /opt/starters -type f -exec chmod 0444");
  expect(dockerfile).toContain("find /opt/starters -type d -exec chmod 0555");
  expect(readFileSync(join(openbot, ".dockerignore"), "utf8")).not.toMatch(
    /starters|examples|\.html/,
  );
});

test("the README's copy command makes out/, gives an editable copy and never copies into a copy", () => {
  const command = readFileSync(join(starters, "README.md"), "utf8")
    .split("\n")
    .find((line) => line.startsWith("mkdir -p out && "));
  expect(command).toBeDefined();
  const work = mkdtempSync(join(tmpdir(), "starters-copy-"));
  try {
    // The originals as the image has them: files 0444, folders 0555.
    const opt = join(work, "opt");
    cpSync(starters, opt, { recursive: true });
    for (const name of NAMES) {
      chmodSync(join(opt, name, "index.html"), 0o444);
      chmodSync(join(opt, name, "README.md"), 0o444);
      chmodSync(join(opt, name), 0o555);
    }
    const workspace = join(work, "workspace");
    mkdirSync(workspace);
    const run = () =>
      Bun.spawnSync(
        ["sh", "-c", String(command).replaceAll("/opt/starters", opt)],
        { cwd: workspace },
      );
    expect(run().exitCode).toBe(0);
    const copy = join(workspace, "out", "my-page");
    expect(statSync(join(copy, "index.html")).mode & 0o200).toBe(0o200);
    expect(statSync(copy).mode & 0o200).toBe(0o200);
    // A second run stops: the new copy never lands inside the first one.
    expect(run().exitCode).not.toBe(0);
    expect(readdirSync(copy).sort()).toEqual(["README.md", "index.html"]);
  } finally {
    for (const name of NAMES) chmodSync(join(work, "opt", name), 0o755);
    rmSync(work, { recursive: true, force: true });
  }
});

test("the shop window links only a full web address", () => {
  // A CONTENT link that is not http or https (javascript:, a bare host) is shown as text, never as a link.
  expect(page("shop-window")).toContain("/^https?:\\/\\//i.test(link.url)");
});
