import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BROWSER_HOOK_TIMEOUT_MS } from "./browser-hook-timeout";

/**
 * D427. A click, a type, a select or a key that reaches the page and then runs out of time says its
 * outcome is unknown, against the real process and a real Chromium. Each control below records the
 * event and then keeps the page busy for longer than the action's own limit.
 *
 * D431. An action on an element that never gets ready (a disabled or covered button, a readonly
 * input, a `<select>` with `display: none`) is a plain failure, and the page hears no press.
 *
 *   cd agent-computer && bunx playwright install chromium
 *   OPENBOT_COMPUTER_BROWSER=1 COMPUTER_BROWSER_MODE=headless bun test tests/action-timeout-browser.test.ts
 */
const asked = process.env.OPENBOT_COMPUTER_BROWSER === "1";
const TOKEN = "action-timeout-test-token";
const BOT = "slow";

const SET = [
  "COMPUTER_TOKEN",
  "COMPUTER_BROWSER_MODE",
  "PORT",
  "PROFILES_DIR",
  "WORKSPACE_DIR",
  "EGRESS_POLICY_REQUIRED",
  "ACTION_TIMEOUT_MS",
] as const;
const before: Partial<Record<(typeof SET)[number], string | undefined>> = {};

/** What the pages reported happening on them. */
const happened: string[] = [];

const PAGE = `<!doctype html><html><head><title>Slow</title><script>
// Added before any script of Playwright's, so it hears what a trial click would let through (D431).
for (const type of ['pointerdown', 'mousedown', 'click', 'keydown', 'input', 'change'])
  window.addEventListener(type, (event) => {
    const id = event.target.id;
    if (id) navigator.sendBeacon('/happened?w=' + type + ':' + id);
  }, true);
function slow(what) {
  navigator.sendBeacon('/happened?w=' + what);
  const until = Date.now() + 2500;
  while (Date.now() < until) {}
}
</script></head><body>
<button onclick="slow('click')">Send</button>
<label>Name <input oninput="slow('type')"></label>
<label>Colour <select onchange="slow('select')"><option>Red</option><option>Blue</option></select></label>
<label>Note <input onkeydown="slow('key')"></label>
<button id="off" disabled>Pay</button>
<div style="position:relative;width:200px"><button id="under" style="width:200px">Buy</button>
<div style="position:absolute;inset:0;background:white"></div></div>
<label>Code <input id="ro" readonly></label>
<select id="gone" aria-label="Size"><option>S</option><option>M</option></select>
<button onclick="document.getElementById('gone').style.display = 'none'">Hide</button>
<button id="once">Once</button>
</body></html>`;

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

async function seen() {
  expect((await api("/navigate", { url: `${origin}/` })).status).toBe(200);
  const snapshot = await api("/snapshot");
  expect(snapshot.status).toBe(200);
  const elements = snapshot.body.elements as Element[];
  const ref = (name: string) => {
    const found = elements.find((element) => element.name === name);
    if (!found) throw new Error(`no ${name} in the snapshot`);
    return found.ref;
  };
  return { snapshotId: snapshot.body.snapshotId as number, ref };
}

beforeAll(async () => {
  if (!asked) return;
  root = await mkdtemp(join(tmpdir(), "agent-computer-slow-"));
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  for (const name of SET) before[name] = process.env[name];
  process.env.COMPUTER_TOKEN = TOKEN;
  process.env.COMPUTER_BROWSER_MODE = "headless";
  process.env.PORT = String(port);
  process.env.EGRESS_POLICY_REQUIRED = "0";
  process.env.ACTION_TIMEOUT_MS = "1000";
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
      return new Response(PAGE, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    },
  });
  origin = `http://127.0.0.1:${site.port}`;
  await import(`../src/index?action-timeout=${Date.now()}`);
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

describe.skipIf(!asked)(
  "an action that times out after it was sent (D427)",
  () => {
    for (const [what, route, name, extra] of [
      ["click", "/click", "Send", {}],
      ["type", "/type", "Name", { text: "a value nobody repeats" }],
      ["select", "/select", "Colour", { value: "Blue" }],
      ["key", "/key", "Note", { key: "a" }],
    ] as const) {
      test(`a ${what} that happened says its outcome is unknown`, async () => {
        const at = await seen();
        happened.length = 0;
        const answer = await api(route, {
          ref: at.ref(name),
          snapshotId: at.snapshotId,
          ...extra,
        });
        expect(answer.status).toBe(502);
        expect(answer.body.outcomeUncertain).toBe(true);
        expect(String(answer.body.error)).not.toContain(
          "a value nobody repeats",
        );
        // The page's own record that the event arrived, which is why it is not "not done".
        await Bun.sleep(2500);
        expect(happened).toContain(what);
      }, 30_000);
    }
  },
);

describe.skipIf(!asked)("an action that never started (D431)", () => {
  for (const [what, route, name, extra] of [
    ["click on a disabled button", "/click", "Pay", {}],
    ["click on a covered button", "/click", "Buy", {}],
    ["type in a readonly input", "/type", "Code", { text: "typed" }],
  ] as const) {
    test(`a ${what} is a plain failure and sends nothing`, async () => {
      const at = await seen();
      happened.length = 0;
      const answer = await api(route, {
        ref: at.ref(name),
        snapshotId: at.snapshotId,
        ...extra,
      });
      expect(answer.status).toBe(400);
      expect(answer.body.outcomeUncertain).toBeUndefined();
      expect(String(answer.body.error)).toContain("Nothing was sent");
      await Bun.sleep(300);
      expect(happened).toEqual([]);
    }, 30_000);
  }

  test("a choice in a menu hidden with display: none is a plain failure and sends nothing", async () => {
    const at = await seen();
    expect(
      (
        await api("/click", {
          ref: at.ref("Hide"),
          snapshotId: at.snapshotId,
        })
      ).status,
    ).toBe(200);
    happened.length = 0;
    const answer = await api("/select", {
      ref: at.ref("Size"),
      snapshotId: at.snapshotId,
      value: "M",
    });
    expect(answer.status).toBe(400);
    expect(answer.body.outcomeUncertain).toBeUndefined();
    expect(String(answer.body.error)).toContain("Nothing was sent");
    await Bun.sleep(300);
    expect(happened).toEqual([]);
  }, 30_000);

  test("the trial before a click presses nothing: the page hears one click", async () => {
    const at = await seen();
    happened.length = 0;
    const answer = await api("/click", {
      ref: at.ref("Once"),
      snapshotId: at.snapshotId,
    });
    expect(answer.status).toBe(200);
    await Bun.sleep(300);
    expect([...happened].sort()).toEqual([
      "click:once",
      "mousedown:once",
      "pointerdown:once",
    ]);
  }, 30_000);
});
