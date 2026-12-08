/**
 * The browser-only computer of the Windows launcher, as the real process (D310): `local-chrome`, headless, started
 * as the native supervisor starts it. Its shell route is closed (`allowExec: false`) with a sentence that tells a
 * member there is no shell and not to try another command, its filter proxy is up, and its health says which
 * backend it is. No request reaches a browser. Needs this directory's own dependencies, as the other files that
 * start the real process do, and skips without them.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const installed = (() => {
  try {
    Bun.resolveSync("playwright", root);
    return true;
  } catch {
    return false;
  }
})();

const TOKEN = "b".repeat(64);
let port = 0;
let directory = "";
let child: ReturnType<typeof Bun.spawn> | undefined;
const headers = {
  "x-openbot-computer-token": TOKEN,
  "x-openbot-bot-id": "writer",
};

beforeAll(async () => {
  if (!installed) return;
  directory = await mkdtemp(join(tmpdir(), "browser-only-computer-"));
  const probe = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: () => new Response(),
  });
  port = probe.port as number;
  await probe.stop(true);
  child = Bun.spawn([process.execPath, "--no-env-file", "src/index.ts"], {
    cwd: root,
    env: {
      PATH: process.env.PATH ?? "",
      COMPUTER_BROWSER_BACKEND: "local-chrome",
      COMPUTER_BROWSER_MODE: "headless",
      COMPUTER_SANDBOX: "on",
      COMPUTER_BOT_ID: "writer",
      COMPUTER_TOKEN: TOKEN,
      PORT: String(port),
      PROFILES_DIR: join(directory, "profiles"),
      WORKSPACE_DIR: join(directory, "workspace"),
    },
    stdout: "ignore",
    stderr: "ignore",
  });
  const end = Date.now() + 20_000;
  for (;;) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/health`)).ok) break;
    } catch {}
    if (Date.now() > end) throw new Error("the computer never answered");
    await Bun.sleep(50);
  }
}, 40_000);

afterAll(async () => {
  child?.kill();
  await child?.exited;
  if (directory) await rm(directory, { recursive: true, force: true });
});

describe.skipIf(!installed)("the browser-only computer process", () => {
  test("says it is a headless local Chrome", async () => {
    const health = (await (
      await fetch(`http://127.0.0.1:${port}/health`)
    ).json()) as Record<string, unknown>;
    expect(health.browserBackend).toBe("local-chrome");
    expect(health.browserMode).toBe("headless");
  });

  test("has no shell: /exec is refused with a sentence that says so, and runs nothing", async () => {
    const marker = join(directory, "ran.txt");
    const response = await fetch(`http://127.0.0.1:${port}/exec`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ command: `echo x > "${marker}"` }),
    });
    expect(response.status).toBe(403);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain("no shell");
    expect(body.error).toContain("Do not try another command");
    expect(await Bun.file(marker).exists()).toBe(false);
  });

  test("a call without its token is refused", async () => {
    const response = await fetch(`http://127.0.0.1:${port}/exec`, {
      method: "POST",
      body: "{}",
    });
    expect(response.status).toBe(401);
  });

  test("is for its own member alone: a header naming another member is refused, with the right token", async () => {
    const other = await fetch(`http://127.0.0.1:${port}/files/list`, {
      method: "POST",
      headers: {
        ...headers,
        "x-openbot-bot-id": "bookkeeper",
        "content-type": "application/json",
      },
      body: "{}",
    });
    expect(other.status).toBe(400);
    expect(((await other.json()) as { error: string }).error).toContain(
      "another member",
    );
    const own = await fetch(`http://127.0.0.1:${port}/files/list`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: "{}",
    });
    expect(own.status).not.toBe(400);
    // /health is open to anyone and names no member.
    expect((await fetch(`http://127.0.0.1:${port}/health`)).status).toBe(200);
  });
});
