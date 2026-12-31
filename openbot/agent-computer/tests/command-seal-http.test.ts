import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import * as dns from "node:dns/promises";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { freePort } from "./free-port";

/**
 * A sealed computer over HTTP, against the real process (D481): no command, no page render, and no typing
 * with no card on a computer that is not sealed, and no screenshot during a typing (the one case that launches a
 * browser). Asked for by name, like `reset-run.test.ts`, which explains why.
 */
const asked = process.env.OPENBOT_LIVE_SCREEN === "1";
/** The screenshot case needs the browser too. */
const browser = process.env.OPENBOT_COMPUTER_BROWSER === "1";
/** A site name whose lookup waits until the test lets it go, so a typing stays in progress. No network. */
const HELD = "held.example.test";
const lookup = dns.lookup;
let reached: () => void = () => {};
let release: () => void = () => {};
const TOKEN = "test-computer-token";
const KEY = "k".repeat(64);
const BOT = "seal-bot";

let BASE = "";
let root = "";
const SET = [
  "COMPUTER_TOKEN",
  "COMPUTER_BOT_ID",
  "COMPUTER_BROWSER_MODE",
  "PORT",
  "PROFILES_DIR",
  "WORKSPACE_DIR",
] as const;
const before: Partial<Record<(typeof SET)[number], string | undefined>> = {};

async function call(path: string, body?: unknown) {
  const response = await fetch(`${BASE}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "x-openbot-bot-id": BOT,
      "x-openbot-computer-token": TOKEN,
      "content-type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return {
    status: response.status,
    body: (await response.json()) as Record<string, unknown>,
  };
}

const fill = (key: string) =>
  call("/sign-in/fill-sealed", {
    origin: "https://example.com",
    username: "a",
    password: "b",
    key,
  });

beforeAll(async () => {
  if (!asked) return;
  root = await mkdtemp(join(tmpdir(), "agent-computer-seal-"));
  for (const name of SET) before[name] = process.env[name];
  process.env.COMPUTER_TOKEN = TOKEN;
  process.env.COMPUTER_BOT_ID = BOT;
  process.env.COMPUTER_BROWSER_MODE = "headless";
  process.env.PORT = String(await freePort());
  BASE = `http://127.0.0.1:${process.env.PORT}`;
  process.env.PROFILES_DIR = join(root, "profiles");
  process.env.WORKSPACE_DIR = join(root, "workspace");
  mock.module("node:dns/promises", () => ({
    ...dns,
    lookup: async (host: string, options: never) => {
      if (host !== HELD) return lookup(host, options);
      reached();
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return [];
    },
  }));
  await import("../src/index?command-seal");
});

afterAll(async () => {
  if (!asked) return;
  for (const name of SET) {
    const original = before[name];
    if (original === undefined) delete process.env[name];
    else process.env[name] = original;
  }
  await rm(root, { recursive: true, force: true });
});

describe.skipIf(!asked)("a sealed computer", () => {
  test.skipIf(!browser)(
    "takes no screenshot while a password is being typed",
    async () => {
      expect((await call("/computers/seal", { key: KEY })).status).toBe(200);
      const held = new Promise<void>((resolve) => {
        reached = resolve;
      });
      const typing = call("/sign-in/fill-sealed", {
        origin: `https://${HELD}`,
        username: "a",
        password: "b",
        key: KEY,
      });
      await held;
      expect((await call("/screenshot")).status).toBe(503);
      release();
      expect((await typing).status).toBe(200);
      expect((await call("/screenshot")).status).toBe(200);
      expect((await call("/computers/unseal", { key: KEY })).status).toBe(200);
    },
    60_000,
  );

  test("runs no command and renders no page until it is unsealed with its key", async () => {
    expect((await call("/computers/seal")).body).toEqual({
      supported: true,
      sealed: false,
    });
    expect((await fill(KEY)).status).toBe(409);
    expect((await call("/computers/seal", { key: KEY })).status).toBe(200);
    const exec = await call("/exec", { command: "echo ran" });
    expect(exec.status).toBe(403);
    expect(JSON.stringify(exec.body)).not.toContain('"stdout"');
    expect((await call("/render", { path: "out/a.html" })).status).toBe(403);
    expect((await fill("x".repeat(64))).status).toBe(409);
    // A reset of the browser profile alone does not lift it.
    await call("/computers/reset", {});
    expect((await call("/exec", { command: "echo ran" })).status).toBe(403);
    expect(
      (await call("/computers/unseal", { key: "x".repeat(64) })).status,
    ).toBe(409);
    expect((await call("/computers/unseal", { key: KEY })).status).toBe(200);
    expect((await call("/exec", { command: "echo ran" })).body.stdout).toBe(
      "ran\n",
    );
    // And a computer that has run a command is not sealed again without a new container.
    expect((await call("/computers/seal", { key: KEY })).status).toBe(409);
  });
});
