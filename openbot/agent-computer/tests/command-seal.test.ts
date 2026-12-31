import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { actsOnTheComputer } from "../src/authorisation";
import { createCommandSeal, SEAL_FILE } from "../src/command-seal";
import { takesATurn } from "../src/turns";

/** The seal that switches a computer's commands off for typing a saved password with no card (D481). */
const KEY = "k".repeat(64);
const roots: string[] = [];
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true });
});

async function setup(ownContainer = true, closeBrowsers = async () => {}) {
  const root = await mkdtemp(join(tmpdir(), "seal-"));
  roots.push(root);
  await mkdir(join(root, "bot", "Default"), { recursive: true });
  await writeFile(join(root, "bot", "Default", "Cookies"), "session");
  const make = () =>
    createCommandSeal({
      profilesDirectory: root,
      ownContainer,
      closeBrowsers,
    });
  return { root, make, seal: make() };
}

describe("the seal", () => {
  test("deletes the profiles, and stays after the process starts again", async () => {
    const { root, make, seal } = await setup();
    expect(seal.sealed()).toBe(false);
    expect(await seal.seal(KEY)).toEqual({ ok: true });
    expect(await readdir(root)).toEqual([SEAL_FILE]);
    expect(make().sealed()).toBe(true);
    expect(make().holds(KEY)).toBe(true);
    expect(make().holds("x".repeat(64))).toBe(false);
  });

  test("is refused once a command has run, and on a computer that is not one member's own", async () => {
    const { seal } = await setup();
    seal.noteCommand();
    expect((await seal.seal(KEY)).ok).toBe(false);
    expect(seal.sealed()).toBe(false);
    const shared = await setup(false);
    expect((await shared.seal.seal(KEY)).ok).toBe(false);
    expect(shared.seal.status()).toEqual({ supported: false, sealed: false });
  });

  test("only its key lifts it", async () => {
    const { seal } = await setup();
    await seal.seal(KEY);
    expect((await seal.unseal("x".repeat(64))).ok).toBe(false);
    expect((await seal.seal("x".repeat(64))).ok).toBe(false);
    expect(seal.sealed()).toBe(true);
    expect((await seal.unseal(KEY)).ok).toBe(true);
    expect(seal.sealed()).toBe(false);
  });

  test("a crash while the profiles are deleted leaves commands off", async () => {
    let broken = false;
    const { root, make, seal } = await setup(true, async () => {
      if (broken) throw new Error("killed here");
    });
    await seal.seal(KEY);
    await writeFile(join(root, "password-was-here"), "x");
    broken = true;
    await expect(make().unseal(KEY)).rejects.toThrow("killed here");
    expect(make().sealed()).toBe(true);
    expect(existsSync(join(root, "password-was-here"))).toBe(true);
    broken = false;
    await make().unseal(KEY);
    expect(await readdir(root)).toEqual([]);
  });

  test("typing with no card is an action on the page that waits its turn", () => {
    expect(actsOnTheComputer("/sign-in/fill-sealed")).toBe(true);
    expect(takesATurn("POST", "/sign-in/fill-sealed")).toBe(true);
  });
});
