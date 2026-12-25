import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BROWSER_HOOK_TIMEOUT_MS } from "./browser-hook-timeout";

/**
 * D425. An action on a ref must say which snapshot the ref came from, against the real process and a
 * real Chromium: without it, a ref is resolved on whatever the page shows now, which may not be what
 * the Bot saw.
 *
 *   cd agent-computer && bunx playwright install chromium
 *   OPENBOT_COMPUTER_BROWSER=1 COMPUTER_BROWSER_MODE=headless bun test tests/cited-snapshot-browser.test.ts
 */
const asked = process.env.OPENBOT_COMPUTER_BROWSER === "1";
const TOKEN = "cited-snapshot-test-token";
const BOT = "cited";

const SET = [
  "COMPUTER_TOKEN",
  "COMPUTER_BROWSER_MODE",
  "PORT",
  "PROFILES_DIR",
  "WORKSPACE_DIR",
  "EGRESS_POLICY_REQUIRED",
] as const;
const before: Partial<Record<(typeof SET)[number], string | undefined>> = {};

/** What the pages reported happening on them. A refused action must leave no entry. */
const happened: string[] = [];

const page = (title: string, name: string) =>
  new Response(
    `<!doctype html><html><head><title>${title}</title></head><body>
<button onclick="fetch('/happened?w=${name}-click')">${title} button</button>
<label>Name <input oninput="fetch('/happened?w=${name}-type')" onkeydown="fetch('/happened?w=${name}-key')"></label>
<label>Colour <select onchange="fetch('/happened?w=${name}-select')"><option>Red</option><option>Blue</option></select></label>
</body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );

let base = "";
let root = "";
let origin = "";
let site: ReturnType<typeof Bun.serve> | undefined;

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (!address || typeof address === "string") {
        reject(new Error("The port probe did not return a TCP address."));
        return;
      }
      probe.close(() => resolve(address.port));
    });
  });
}

async function api(path: string, body?: unknown) {
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-openbot-bot-id": BOT,
      "x-openbot-computer-token": TOKEN,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return {
    status: response.status,
    body: (await response.json()) as Record<string, unknown>,
  };
}

type Element = { ref: string; role: string; name: string };

/** Opens a page and snapshots it: the refs of its button, field and menu. */
async function seen(path: string) {
  expect((await api("/navigate", { url: `${origin}${path}` })).status).toBe(
    200,
  );
  const snapshot = await api("/snapshot");
  expect(snapshot.status).toBe(200);
  const elements = snapshot.body.elements as Element[];
  const ref = (role: string) => {
    const found = elements.find((element) => element.role === role);
    if (!found) throw new Error(`no ${role} in the snapshot`);
    return found.ref;
  };
  return {
    snapshotId: snapshot.body.snapshotId as number,
    button: ref("button"),
    field: ref("textbox"),
    menu: ref("combobox"),
  };
}

const settle = () => Bun.sleep(300);

beforeAll(async () => {
  if (!asked) return;
  root = await mkdtemp(join(tmpdir(), "agent-computer-cited-"));
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  for (const name of SET) before[name] = process.env[name];
  process.env.COMPUTER_TOKEN = TOKEN;
  process.env.COMPUTER_BROWSER_MODE = "headless";
  process.env.PORT = String(port);
  process.env.EGRESS_POLICY_REQUIRED = "0";
  process.env.PROFILES_DIR = join(root, "profiles");
  process.env.WORKSPACE_DIR = join(root, "workspace");
  await mkdir(process.env.PROFILES_DIR, { recursive: true });
  site = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === "/happened") {
        happened.push(url.searchParams.get("w") ?? "");
        return new Response("");
      }
      if (url.pathname === "/first") return page("First", "first");
      if (url.pathname === "/second") return page("Second", "second");
      // One click of "Next" turns the order into another one, under the same "Confirm" button.
      if (url.pathname === "/order")
        return new Response(
          `<!doctype html><html><head><title>Order</title></head><body>
<button onclick="document.querySelector('h1').textContent = 'Pay 500 EUR'">Next</button>
<h1>Pay 5 EUR</h1><button onclick="fetch('/happened?w=confirm')">Confirm</button>
<label>Name <input></label><label>Colour <select><option>Red</option></select></label>
</body></html>`,
          { headers: { "content-type": "text/html; charset=utf-8" } },
        );
      return new Response("", { status: 404 });
    },
  });
  origin = `http://127.0.0.1:${site.port}`;
  await import(`../src/index?cited-snapshot=${Date.now()}`);
}, BROWSER_HOOK_TIMEOUT_MS);

afterAll(async () => {
  if (!asked) return;
  await api("/computers/stop").catch(() => undefined);
  site?.stop(true);
  for (const name of SET) {
    if (before[name] === undefined) delete process.env[name];
    else process.env[name] = before[name];
  }
  await rm(root, { recursive: true, force: true });
}, 30_000);

const REQUIRED = /take a new snapshot and use its refs/i;

describe.skipIf(!asked)("an action on a ref names its snapshot (D425)", () => {
  test("a click, a type, a select and a key on a ref are refused without a snapshotId", async () => {
    const at = await seen("/first");
    happened.length = 0;
    for (const [route, body] of [
      ["/click", { ref: at.button }],
      ["/click", { ref: at.button, snapshotId: String(at.snapshotId) }],
      ["/type", { ref: at.field, text: "x" }],
      ["/select", { ref: at.menu, value: "Blue" }],
      ["/key", { ref: at.field, key: "a" }],
    ] as const) {
      const answer = await api(route, body);
      expect([route, answer.status]).toEqual([route, 409]);
      expect(answer.body.stale).toBe(true);
      expect(String(answer.body.error)).toMatch(REQUIRED);
    }
    await settle();
    expect(happened).toEqual([]);
  }, 30_000);

  test("guard: a key with no ref and a scroll need no snapshotId", async () => {
    await seen("/first");
    expect((await api("/key", { key: "Tab" })).status).toBe(200);
    expect((await api("/scroll", { deltaY: 100 })).status).toBe(200);
  }, 30_000);

  test("the page changes between the snapshot and the click: nothing is clicked", async () => {
    // Changed in place, as a single-page app does: the same button, and it now confirms something
    // else. Playwright keeps its ref, so only the snapshot id can say the Bot saw an earlier page.
    const old = await seen("/order");
    expect(
      (await api("/click", { ref: old.button, snapshotId: old.snapshotId }))
        .status,
    ).toBe(200);
    const now = await api("/snapshot");
    const confirm = (now.body.elements as Element[]).filter(
      (element) => element.name === "Confirm",
    );
    expect(confirm).toHaveLength(1);
    const button = confirm[0]?.ref as string;
    happened.length = 0;

    const cited = await api("/click", {
      ref: button,
      snapshotId: old.snapshotId,
    });
    expect(cited.status).toBe(409);
    expect(String(cited.body.error)).toMatch(/Take a new snapshot/);

    const uncited = await api("/click", { ref: button });
    expect(uncited.status).toBe(409);
    expect(String(uncited.body.error)).toMatch(REQUIRED);

    await settle();
    expect(happened).toEqual([]);
  }, 30_000);

  test("a navigation between the two is refused too, and says to take a new snapshot", async () => {
    const old = await seen("/first");
    await seen("/second");
    happened.length = 0;
    const uncited = await api("/click", { ref: old.button });
    expect(uncited.status).toBe(409);
    expect(String(uncited.body.error)).toMatch(REQUIRED);
    await settle();
    expect(happened).toEqual([]);
  }, 30_000);

  test("guard: with the current snapshotId the same click lands", async () => {
    const at = await seen("/second");
    happened.length = 0;
    const answer = await api("/click", {
      ref: at.button,
      snapshotId: at.snapshotId,
    });
    expect(answer.status).toBe(200);
    await settle();
    expect(happened).toEqual(["second-click"]);
  }, 30_000);
});
