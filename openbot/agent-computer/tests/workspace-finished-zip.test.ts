import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { zipOf } from "../src/zip";
import {
  createWorkspace,
  DEFAULT_WORKSPACE_LIMITS,
  WorkspaceFileNotFoundError,
  WorkspaceFileTooLargeError,
  WorkspacePathError,
} from "../src/workspace";

/** The finished-work zip (D244): out/ only, no links, no hidden files, caps, a real zip. */

let root: string;
let outside: string;

beforeEach(async () => {
  const base = await mkdtemp(join(tmpdir(), "openbot-workspace-zip-"));
  root = join(base, "workspace");
  outside = join(base, "outside");
  await mkdir(join(root, "out"), { recursive: true });
  await mkdir(outside, { recursive: true });
  await writeFile(join(outside, "secret.txt"), "a private key", "utf8");
});

afterEach(async () => {
  await rm(join(root, ".."), { recursive: true, force: true });
});

/** Reads a zip through its central directory, the way an unzip tool does. */
function unzip(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  expect(end).toBeGreaterThanOrEqual(0);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out: Record<string, string> = {};
  for (let i = 0; i < count; i += 1) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(
      bytes.subarray(at + 46, at + 46 + nameLength),
    );
    const start =
      local +
      30 +
      view.getUint16(local + 26, true) +
      view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + size);
    out[name] = new TextDecoder().decode(
      method === 8 ? inflateRawSync(data) : data,
    );
    at += 46 + nameLength;
  }
  return out;
}

async function zipped(folder?: string, only?: string[]) {
  const zip = await createWorkspace(root).zipFinished(folder, only);
  return {
    ...zip,
    files: unzip(new Uint8Array(await zip.body.arrayBuffer())),
  };
}

describe("zipping the finished work", () => {
  test("zips out/ with names relative to it, as a real archive", async () => {
    await mkdir(join(root, "out", "site"), { recursive: true });
    await writeFile(join(root, "out", "a.txt"), "hello hello hello hello");
    await writeFile(join(root, "out", "site", "index.html"), "<p>x</p>");
    const zip = await zipped();
    expect(zip.name).toBe("out.zip");
    expect(zip.count).toBe(2);
    expect(zip.bytes).toBe(zip.body.size);
    expect(zip.files).toEqual({
      "a.txt": "hello hello hello hello",
      "site/index.html": "<p>x</p>",
    });
  });

  test("a subfolder zips alone, named after it", async () => {
    await mkdir(join(root, "out", "game"), { recursive: true });
    await writeFile(join(root, "out", "top.txt"), "top");
    await writeFile(join(root, "out", "game", "g.html"), "<p>g</p>");
    const zip = await zipped("out/game");
    expect(zip.name).toBe("game.zip");
    expect(zip.files).toEqual({ "g.html": "<p>g</p>" });
  });

  test("never follows a link, and leaves hidden files and folders out", async () => {
    await writeFile(join(root, "out", "ok.txt"), "ok");
    await writeFile(join(root, "out", ".env"), "SECRET=1");
    await mkdir(join(root, "out", ".git"), { recursive: true });
    await writeFile(join(root, "out", ".git", "config"), "x");
    await symlink(join(outside, "secret.txt"), join(root, "out", "link.txt"));
    await symlink(outside, join(root, "out", "dir"));
    const zip = await zipped();
    expect(Object.keys(zip.files)).toEqual(["ok.txt"]);
  });

  test("refuses an out folder or a subfolder that is a link, and anything outside out/", async () => {
    await mkdir(join(root, "out", "real"), { recursive: true });
    await symlink(outside, join(root, "out", "sneak"));
    const workspace = createWorkspace(root);
    await expect(workspace.zipFinished("out/sneak")).rejects.toBeInstanceOf(
      WorkspacePathError,
    );
    for (const bad of [
      "..",
      "out/..",
      "out/../..",
      "out/.hidden",
      "/etc",
      "other",
      "other/out",
      "out//x",
      "out/real/../..",
    ]) {
      await expect(workspace.zipFinished(bad)).rejects.toBeInstanceOf(
        WorkspacePathError,
      );
    }
    await expect(workspace.zipFinished("out/nope")).rejects.toBeInstanceOf(
      WorkspaceFileNotFoundError,
    );
  });

  test("an out that is a link is refused", async () => {
    await rm(join(root, "out"), { recursive: true });
    await symlink(outside, join(root, "out"));
    await expect(createWorkspace(root).zipFinished()).rejects.toBeInstanceOf(
      WorkspacePathError,
    );
  });

  test("nothing to zip is a not-found answer, never an empty archive", async () => {
    await expect(createWorkspace(root).zipFinished()).rejects.toBeInstanceOf(
      WorkspaceFileNotFoundError,
    );
    await rm(join(root, "out"), { recursive: true });
    await expect(createWorkspace(root).zipFinished()).rejects.toBeInstanceOf(
      WorkspaceFileNotFoundError,
    );
  });

  test("more files than the cap is refused, not cut", async () => {
    for (const n of [1, 2, 3])
      await writeFile(join(root, "out", `f${n}.txt`), "x");
    const workspace = createWorkspace(root, {
      ...DEFAULT_WORKSPACE_LIMITS,
      listEntries: 2,
    });
    await expect(workspace.zipFinished()).rejects.toBeInstanceOf(
      WorkspaceFileTooLargeError,
    );
  });

  test("files that together pass the byte cap are refused", async () => {
    await writeFile(join(root, "out", "a.bin"), "x".repeat(60));
    await writeFile(join(root, "out", "b.bin"), "y".repeat(60));
    const workspace = createWorkspace(root, {
      ...DEFAULT_WORKSPACE_LIMITS,
      downloadBytes: 100,
    });
    await expect(workspace.zipFinished()).rejects.toBeInstanceOf(
      WorkspaceFileTooLargeError,
    );
  });

  test("`only` keeps just the listed paths (what the policy let through)", async () => {
    await writeFile(join(root, "out", "a.txt"), "a");
    await writeFile(join(root, "out", "b.pdf"), "b");
    const zip = await zipped(undefined, [
      "out/a.txt",
      "../etc/passwd",
      "out/.x",
    ]);
    expect(Object.keys(zip.files)).toEqual(["a.txt"]);
    await expect(
      createWorkspace(root).zipFinished(undefined, ["out/none"]),
    ).rejects.toBeInstanceOf(WorkspaceFileNotFoundError);
  });
});

describe("names and links that would be a way out (review of D244)", () => {
  test("a name with a backslash, a drive colon or a control character is in neither the zip nor the listing", async () => {
    await writeFile(join(root, "out", "ok.txt"), "ok");
    await writeFile(join(root, "out", "a\\..\\..\\evil.bat"), "x");
    await writeFile(join(root, "out", "C:x.txt"), "x");
    await writeFile(join(root, "out", "tab\there.txt"), "x");
    await mkdir(join(root, "out", "d\\..\\e"), { recursive: true });
    await writeFile(join(root, "out", "d\\..\\e", "f.txt"), "x");
    const workspace = createWorkspace(root);
    expect(Object.keys((await zipped()).files)).toEqual(["ok.txt"]);
    expect((await workspace.listFinished()).files.map((f) => f.name)).toEqual([
      "ok.txt",
    ]);
  });

  test("the writer refuses a name with .., a backslash, a colon, a leading slash or a control character", () => {
    for (const name of [
      "../x",
      "a/../x",
      "..\\x",
      "/abs",
      "C:x",
      "a\u0000b",
      "a//b",
      "./x",
      "",
    ]) {
      expect(() =>
        zipOf([{ name, bytes: new Uint8Array(1), modifiedMs: 0 }]),
      ).toThrow();
    }
  });
});
