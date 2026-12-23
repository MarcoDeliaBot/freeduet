import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  mkdir,
  mkdtemp,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createPageRenderer,
  parseRenderRequest,
  RENDER_CSP,
} from "../src/render-page";
import { createWorkspace } from "../src/workspace";

/**
 * The renderer (D416) without a browser: what is asked, and which files are refused before any browser
 * starts. The browser's half is render-page-browser.test.ts.
 */
let root = "";
let workspaceDir = "";

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "agent-computer-render-files-"));
  workspaceDir = join(root, "workspace");
  await mkdir(join(workspaceDir, "out"), { recursive: true });
  await writeFile(join(root, "outside.html"), "<p>outside</p>");
  await writeFile(join(workspaceDir, ".env"), "SECRET=1");
  await writeFile(join(workspaceDir, "out", "notes.txt"), "text");
  await writeFile(
    join(workspaceDir, "out", "big.html"),
    "x".repeat(2_000),
  );
  await symlink(
    join(root, "outside.html"),
    join(workspaceDir, "out", "escape.html"),
  );
  await symlink(root, join(workspaceDir, "out", "up"));
  await symlink(
    join(workspaceDir, ".env"),
    join(workspaceDir, "out", "env.html"),
  );
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("what a render may be asked", () => {
  test("a path, and optionally sizes and one selector", () => {
    expect(parseRenderRequest({ path: " out/a.html " })).toEqual({
      path: "out/a.html",
    });
    expect(
      parseRenderRequest({
        path: "a.html",
        sizes: ["phone", "phone"],
        outline: " #x ",
      }),
    ).toEqual({ path: "a.html", sizes: ["phone"], outline: "#x" });
  });

  test.each([
    null,
    {},
    { path: "" },
    { path: 3 },
    { path: "a".repeat(1_025) },
    { path: "a.html", sizes: [] },
    { path: "a.html", sizes: ["tablet"] },
    { path: "a.html", outline: "" },
    { path: "a.html", outline: "a".repeat(1_001) },
  ])("refuses %p", (body) => {
    expect(parseRenderRequest(body)).toHaveProperty("error");
  });

  test("the page's policy is the preview's, in a box that only runs scripts", () => {
    expect(RENDER_CSP).toContain("default-src 'none'");
    expect(RENDER_CSP).toContain("connect-src 'none'");
    expect(RENDER_CSP).toContain("form-action 'none'");
    expect(RENDER_CSP.endsWith("sandbox allow-scripts")).toBe(true);
    expect(RENDER_CSP).not.toContain("allow-same-origin");
  });
});

describe("which files are rendered", () => {
  const renderer = () =>
    createPageRenderer({
      workspace: createWorkspace(workspaceDir),
      channel: "chromium",
      limits: { fileBytes: 1_000 },
    });

  test.each([
    ["../outside.html", "may not contain '..'"],
    ["out/../../outside.html", "may not contain '..'"],
    ["out/escape.html", "outside"],
    ["out/up/outside.html", "outside"],
    ["out/notes.txt", "Only an .html file"],
    ["out/env.html", "Only an .html file"],
    ["out/big.html", "over the 1000 bytes"],
    ["out/missing.html", "There is no file"],
  ])("refuses %s", async (path, why) => {
    await expect(renderer().render({ path })).rejects.toThrow(why);
  });

  test("refuses an absolute path", async () => {
    await expect(
      renderer().render({ path: join(root, "outside.html") }),
    ).rejects.toThrow("not an absolute one");
  });
});
