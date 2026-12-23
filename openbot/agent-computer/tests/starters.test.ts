/**
 * D421, D422: the starters (examples/freeduet/starters/) are one file each, ask nothing of the network
 * and are in the computer image at /opt/starters, read only. Static, like lumi-inkscape-files.test.ts:
 * it reads the files, it builds nothing. What they do in a browser is in starters-browser.test.ts.
 */
import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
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
