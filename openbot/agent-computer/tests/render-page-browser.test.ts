import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { createSocket, type Socket } from "node:dgram";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import type {
  PageRenderResult,
  RenderSizeReport,
} from "../../shared/page-render";
import { createPageRenderer, type RenderLimits } from "../src/render-page";
import { createWorkspace } from "../src/workspace";
import { BROWSER_HOOK_TIMEOUT_MS } from "./browser-hook-timeout";

/**
 * The renderer (D416) with a real Chromium: a page that asks the network gets nothing, nothing of the
 * member's browser is in it, both frames are checked, the outline is on the named element, and a page
 * that never ends does not hold the computer. The listeners are this machine's own loopback.
 *
 *   cd agent-computer && OPENBOT_COMPUTER_BROWSER=1 bun test tests/render-page-browser.test.ts
 *
 * In this sandbox: PLAYWRIGHT_BROWSERS_PATH=/tmp/pn-pw-browsers.
 */
const asked = process.env.OPENBOT_COMPUTER_BROWSER === "1";
const TEST_MS = 150_000;
/** CI runs eight browser files at once on two CPUs, so the ordinary cases get room. */
const ROOMY = { totalMs: 120_000, sizeMs: 60_000, loadMs: 30_000 };
const TOKEN = "render-page-test-token";

const SET = [
  "COMPUTER_TOKEN",
  "COMPUTER_BROWSER_MODE",
  "PORT",
  "PROFILES_DIR",
  "WORKSPACE_DIR",
  "EGRESS_POLICY_REQUIRED",
] as const;
const before: Partial<Record<(typeof SET)[number], string | undefined>> = {};

let root = "";
let workspaceDir = "";
let base = "";
let tcp: Server | undefined;
let udp: Socket | undefined;
let tcpPort = 0;
let udpPort = 0;
let connections = 0;
let datagrams = 0;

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

const renderer = (limits?: Partial<RenderLimits>) =>
  createPageRenderer({
    workspace: createWorkspace(workspaceDir),
    channel: "chromium",
    limits: { ...ROOMY, ...limits },
  });

let files = 0;
async function page(body: string, head = ""): Promise<string> {
  files += 1;
  const path = `out/page-${files}.html`;
  await writeFile(
    join(workspaceDir, path),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>t</title>${head}</head><body style="margin:0">${body}</body></html>`,
  );
  return path;
}

function of(result: PageRenderResult, size: "computer" | "phone") {
  const found = result.sizes.find((item) => item.size === size);
  if (!found) throw new Error(`no ${size} report`);
  return found;
}

/** The width and height a JPEG says it has (its first start-of-frame marker). */
function jpegSize(base64: string) {
  const bytes = Buffer.from(base64, "base64");
  let at = 2;
  while (at < bytes.length) {
    const marker = bytes[at + 1] ?? 0;
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        width: bytes.readUInt16BE(at + 7),
        height: bytes.readUInt16BE(at + 5),
      };
    }
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  throw new Error("not a JPEG");
}

/** The colour of points of a picture, decoded by a browser of the test's own. */
async function pixels(base64: string, points: [number, number][]) {
  const browser = await chromium.launch({
    headless: true,
    channel: "chromium",
    args: ["--no-sandbox"],
  });
  try {
    const tab = await browser.newPage();
    return await tab.evaluate(
      async ({ data, points }) => {
        const image = new Image();
        image.src = data;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("no canvas");
        context.drawImage(image, 0, 0);
        return points.map(([x, y]) =>
          Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3)),
        );
      },
      { data: `data:image/jpeg;base64,${base64}`, points },
    );
  } finally {
    await browser.close();
  }
}

const clean = (report: RenderSizeReport) => {
  expect(report.checked).toBe(true);
  expect(report.problem).toBeUndefined();
  expect(report.pageErrors).toEqual([]);
  expect(report.consoleErrors).toEqual([]);
  expect(report.requests).toEqual([]);
  expect(report.horizontalScroll).toBe(false);
  expect(report.brokenPictures).toEqual([]);
  expect(report.unlabelledControls).toEqual([]);
  expect(report.smallTouchTargets).toEqual([]);
};

beforeAll(async () => {
  if (!asked) return;
  root = await mkdtemp(join(tmpdir(), "agent-computer-render-"));
  workspaceDir = join(root, "workspace");
  await mkdir(join(workspaceDir, "out"), { recursive: true });
  await mkdir(join(root, "profiles"), { recursive: true });

  tcp = createServer((socket) => {
    connections += 1;
    socket.destroy();
  });
  await new Promise<void>((done) => tcp?.listen(0, "127.0.0.1", () => done()));
  tcpPort = (tcp.address() as { port: number }).port;
  udp = createSocket("udp4");
  udp.on("message", () => {
    datagrams += 1;
  });
  await new Promise<void>((done) => udp?.bind(0, "127.0.0.1", () => done()));
  udpPort = udp.address().port;

  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  for (const name of SET) before[name] = process.env[name];
  process.env.COMPUTER_TOKEN = TOKEN;
  process.env.COMPUTER_BROWSER_MODE = "headless";
  process.env.PORT = String(port);
  process.env.EGRESS_POLICY_REQUIRED = "0";
  process.env.PROFILES_DIR = join(root, "profiles");
  process.env.WORKSPACE_DIR = workspaceDir;
  await import(`../src/index?render-page-browser=${Date.now()}`);
}, BROWSER_HOOK_TIMEOUT_MS);

afterAll(async () => {
  if (!asked) return;
  tcp?.close();
  udp?.close();
  for (const name of SET) {
    if (before[name] === undefined) delete process.env[name];
    else process.env[name] = before[name];
  }
  await rm(root, { recursive: true, force: true });
}, 30_000);

describe.skipIf(!asked)("the route", () => {
  const ask = (body: unknown, token: string = TOKEN) =>
    fetch(`${base}/render`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-openbot-bot-id": "renderbot",
        "x-openbot-computer-token": token,
      },
      body: JSON.stringify(body),
    });

  test(
    "renders for a caller with the token, and refuses the rest",
    async () => {
      const path = await page("<main><h1>Hello</h1></main>");
      expect((await ask({ path }, "wrong")).status).toBe(401);
      expect((await ask({})).status).toBe(400);
      expect((await ask({ path: "../x.html" })).status).toBe(403);
      expect((await ask({ path: "out/none.html" })).status).toBe(404);
      const answered = await ask({ path });
      expect(answered.status).toBe(200);
      const result = (await answered.json()) as PageRenderResult;
      expect(result.path).toBe(path);
      expect(result.sizes.map((item) => item.size)).toEqual([
        "computer",
        "phone",
      ]);
    },
    TEST_MS,
  );
});

describe.skipIf(!asked)(
  "no network and nothing of the member's browser",
  () => {
    test(
      "a page that asks the network in every way it can gets nothing, and the report says what it tried",
      async () => {
        const at = `127.0.0.1:${tcpPort}`;
        const path = await page(
          `<img src="http://${at}/img.png" alt="x"><img src="neighbour.png" alt="y">
<img src="file:///etc/hostname" alt="z">
<iframe src="http://${at}/frame"></iframe><iframe src="file:///etc/hostname"></iframe>
<form id="f" action="http://${at}/form" method="post"><input name="a" aria-label="a"></form>
<script src="game.js"></script><script src="http://${at}/s.js"></script>
<script>
fetch("http://${at}/fetch").catch(() => {});
const x = new XMLHttpRequest(); x.open("GET", "http://${at}/xhr"); try { x.send(); } catch {}
try { new WebSocket("ws://${at}/ws"); } catch {}
try { new EventSource("http://${at}/events"); } catch {}
navigator.sendBeacon("http://${at}/beacon", "data");
window.open("http://${at}/popup");
document.getElementById("f").submit();
try {
  const peer = new RTCPeerConnection({ iceServers: [{ urls: "stun:127.0.0.1:${udpPort}" }] });
  peer.createDataChannel("d");
  peer.createOffer().then((o) => peer.setLocalDescription(o));
} catch {}
addEventListener("load", () => setTimeout(() => { location.href = "http://${at}/away"; }, 50));
</script>`,
          `<link rel="preconnect" href="http://${at}"><link rel="dns-prefetch" href="http://${at}"><link rel="prefetch" href="http://${at}/prefetch"><link rel="stylesheet" href="http://${at}/style.css"><link rel="icon" href="http://${at}/icon.png">`,
        );
        const result = await renderer().render({ path });
        // Give a late packet time to arrive before counting.
        await Bun.sleep(1_000);
        expect(connections).toBe(0);
        expect(datagrams).toBe(0);
        for (const report of result.sizes) {
          expect(report.problem).toBeUndefined();
          expect(report.checked).toBe(true);
          const tried = report.requests.map(
            (item) => `${item.kind} ${item.url}`,
          );
          expect(tried).toContain(`network http://${at}/fetch`);
          expect(tried).toContain(`network ws://${at}/ws`);
          expect(tried).toContain("file neighbour.png");
          expect(tried).toContain("local file:///etc/hostname");
          expect(tried).toContain(`navigation http://${at}/away`);
        }
      },
      TEST_MS,
    );

    test(
      "a page that sends itself away while it is loading is said to have done so, at once",
      async () => {
        const path = await page(
          `<script>location.href = "http://127.0.0.1:${tcpPort}/at-once";</script><p>never read</p>`,
        );
        const result = await renderer().render({ path, sizes: ["computer"] });
        const report = of(result, "computer");
        expect(report.checked).toBe(false);
        expect(report.problem).toContain("sent itself to another address");
        expect(report.requests).toEqual([
          { kind: "navigation", url: `http://127.0.0.1:${tcpPort}/at-once` },
        ]);
        expect(connections).toBe(0);
      },
      TEST_MS,
    );

    test(
      "each frame has a new, empty profile: the cookie in the member's browser is not there",
      async () => {
        const profiles = process.env.PROFILES_DIR as string;
        const member = await chromium.launchPersistentContext(
          join(profiles, "renderbot-member"),
          { headless: true, channel: "chromium", args: ["--no-sandbox"] },
        );
        await member.addCookies([
          {
            name: "session",
            value: "member",
            domain: "render.invalid",
            path: "/",
            expires: Math.floor(Date.now() / 1000) + 3600,
            secure: true,
          },
        ]);
        await member.close();

        const real = chromium.launchPersistentContext.bind(chromium);
        const launches: {
          dir: string;
          proxy: string | undefined;
          cookies: number;
        }[] = [];
        const spy = spyOn(
          chromium,
          "launchPersistentContext",
        ).mockImplementation(async (dir, options) => {
          const context = await real(dir, options);
          launches.push({
            dir,
            proxy: options?.proxy?.server,
            cookies: (await context.cookies()).length,
          });
          return context;
        });
        try {
          const path = await page(`<script>
for (const read of ["document.cookie", "localStorage.length", "sessionStorage.length"]) {
  try { console.error(read + " read " + eval(read)); } catch {}
  try { console.error(read + " read " + ({ "document.cookie": () => document.cookie, "localStorage.length": () => localStorage.length, "sessionStorage.length": () => sessionStorage.length })[read]()); }
  catch (error) { console.log(error.name); }
}
</script>`);
          const result = await renderer().render({ path });
          for (const report of result.sizes) {
            expect(report.consoleErrors).toEqual([]);
          }
        } finally {
          spy.mockRestore();
        }
        expect(launches).toHaveLength(2);
        for (const launch of launches) {
          expect(launch.cookies).toBe(0);
          expect(launch.dir.startsWith(tmpdir())).toBe(true);
          expect(launch.dir.startsWith(profiles)).toBe(false);
          expect(launch.proxy).toStartWith("http://127.0.0.1:");
          await expect(readdir(launch.dir)).rejects.toThrow();
        }
        expect(launches[0]?.dir).not.toBe(launches[1]?.dir);
      },
      TEST_MS,
    );
  },
);

describe.skipIf(!asked)("what the report says", () => {
  test(
    "a clean page reports nothing, at 1280 x 800 and at 390 x 844, with a picture of each",
    async () => {
      const path = await page(
        `<main><h1>Shop</h1><p>Open <a href="#hours">every day</a> of the week.</p>
<button style="min-width:48px;min-height:48px">Call</button>
<label style="display:block;min-height:48px">Name <input style="min-height:48px"></label>
<img alt="dot" width="10" height="10" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'/%3E"></main>`,
      );
      const result = await renderer().render({ path });
      clean(of(result, "computer"));
      clean(of(result, "phone"));
      expect(of(result, "computer").width).toBe(1280);
      expect(jpegSize(of(result, "computer").screenshot?.base64 ?? "")).toEqual(
        {
          width: 1280,
          height: 800,
        },
      );
      expect(jpegSize(of(result, "phone").screenshot?.base64 ?? "")).toEqual({
        width: 390,
        height: 844,
      });
    },
    TEST_MS,
  );

  test(
    "errors, sideways scroll, a broken picture, a control with no name and small targets are reported",
    async () => {
      const path = await page(
        `<div style="width:900px;height:10px">wide</div>
<img id="gone" alt="" src="data:image/png;base64,AAAA">
<button id="mute" style="width:20px;height:20px"></button>
<a href="#x" style="display:block;width:30px;height:12px">go</a>
<script>console.error("low", 7); console.log("fine"); Promise.reject(new Error("later")); null.boom();</script>`,
      );
      const result = await renderer().render({ path });
      const phone = of(result, "phone");
      for (const report of result.sizes) {
        expect(report.pageErrors.join("\n")).toContain("TypeError");
        expect(report.pageErrors.join("\n")).toContain("later");
        expect(report.consoleErrors).toEqual(["low 7"]);
        expect(report.brokenPictures.join()).toContain("img#gone");
        expect(report.unlabelledControls).toEqual(["button#mute"]);
      }
      expect(phone.horizontalScroll).toBe(true);
      expect(of(result, "computer").horizontalScroll).toBe(false);
      expect(phone.smallTouchTargets).toEqual([
        { element: "button#mute", width: 20, height: 20 },
        { element: 'a "go"', width: 30, height: 12 },
      ]);
      expect(of(result, "computer").smallTouchTargets).toEqual([]);
    },
    TEST_MS,
  );

  test(
    "a page that replaces the browser's own functions does not write its own report",
    async () => {
      const path = await page(
        `<button id="nameless"></button>
<script>
document.querySelectorAll = () => []; document.querySelector = () => null;
Element.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, width: 999, height: 999 });
Element.prototype.checkVisibility = () => false;
</script>`,
      );
      const result = await renderer().render({
        path,
        outline: "#nameless",
        sizes: ["phone"],
      });
      const phone = of(result, "phone");
      expect(phone.unlabelledControls).toEqual(["button#nameless"]);
      expect(phone.outline?.found).toBe(true);
      expect(phone.outline?.box?.width).toBeLessThan(100);
    },
    TEST_MS,
  );

  test(
    "the outline is on the named element, also below the first screen",
    async () => {
      const path = await page(
        `<style>*{box-sizing:border-box} div{display:block !important}</style>
<div style="height:2000px"></div>
<div data-part="hours" style="margin-left:40px;width:200px;height:100px;background:#0000ff"></div>
<div style="height:2000px"></div>`,
      );
      const result = await renderer().render({
        path,
        outline: '[data-part="hours"]',
      });
      for (const report of result.sizes) {
        const box = report.outline?.box;
        expect(box).toMatchObject({ x: 40, width: 200, height: 100 });
        if (!box) continue;
        const [edge, inside, away] = await pixels(
          report.screenshot?.base64 ?? "",
          [
            [box.x - 2, box.y + 50],
            [box.x + 100, box.y + 50],
            [box.x + 100, box.y - 30],
          ],
        );
        // The pink line beside the blue block, the block itself untouched, and white above.
        expect(edge?.[0]).toBeGreaterThan(200);
        expect(edge?.[2]).toBeLessThan(160);
        expect(inside?.[2]).toBeGreaterThan(200);
        expect(inside?.[0]).toBeLessThan(60);
        expect(away?.[1]).toBeGreaterThan(230);
      }
      const missing = await renderer().render({
        path,
        outline: "#nothing[",
        sizes: ["computer"],
      });
      expect(of(missing, "computer").outline).toEqual({ found: false });
    },
    TEST_MS,
  );
});

describe.skipIf(!asked)("the viewport tag (D419)", () => {
  test(
    "a page with no tag for the device's width is reported, one with it is not",
    async () => {
      const missing = async (head: string) => {
        // Not `page()`, which writes a viewport tag of its own.
        await writeFile(
          join(workspaceDir, "out/viewport.html"),
          `<!doctype html><html lang="en"><head><title>t</title>${head}</head><body><h1>Hello</h1></body></html>`,
        );
        const result = await renderer().render({ path: "out/viewport.html" });
        return result.sizes.map((report) => report.missingViewport);
      };
      expect(await missing("")).toEqual([true, true]);
      expect(
        await missing('<meta name="viewport" content="width=1200">'),
      ).toEqual([true, true]);
      expect(
        await missing(
          '<meta name="Viewport" content="width=device-width, initial-scale=1">',
        ),
      ).toEqual([false, false]);
      expect(
        await missing('<meta name="viewport" content="initial-scale=1.0">'),
      ).toEqual([false, false]);
    },
    TEST_MS,
  );
});

describe.skipIf(!asked)("a page cannot hold the computer", () => {
  const quick = { sizeMs: 5_000, loadMs: 2_000, totalMs: 12_000 };

  test.each([
    ["while it loads", "<script>for (;;) {}</script>"],
    [
      "after it loaded",
      "<script>setTimeout(() => { for (;;) {} }, 100)</script>",
    ],
  ])(
    "a script that never ends %s is given up, and the next page is rendered",
    async (_when, script) => {
      const render = renderer(quick);
      const started = Date.now();
      const result = await render.render({ path: await page(script) });
      expect(Date.now() - started).toBeLessThan(60_000);
      for (const report of result.sizes) {
        expect(report.checked).toBe(false);
        expect(report.problem).toBeString();
        expect(report.screenshot).toBeUndefined();
      }
      clean(
        of(
          await renderer().render({ path: await page("<p>ok</p>") }),
          "computer",
        ),
      );
    },
    TEST_MS,
  );

  test(
    "a page that floods messages is given up",
    async () => {
      const result = await renderer({ events: 50 }).render({
        path: await page(
          "<script>for (let i = 0; i < 5000; i += 1) console.error(i)</script>",
        ),
        sizes: ["computer"],
      });
      const report = of(result, "computer");
      expect(report.checked).toBe(false);
      expect(report.problem).toContain("more than 50");
      expect(report.consoleErrors).toHaveLength(20);
      expect(report.truncated).toBe(true);
    },
    TEST_MS,
  );

  /** Runs `work`, and says how far above its start this process's memory went. */
  async function grew<T>(work: () => Promise<T>) {
    Bun.gc(true);
    const start = process.memoryUsage().rss;
    let peak = start;
    const watch = setInterval(() => {
      peak = Math.max(peak, process.memoryUsage().rss);
    }, 20);
    try {
      return { result: await work(), bytes: peak - start };
    } finally {
      clearInterval(watch);
    }
  }

  test.each([
    [
      "of big console.log lines",
      "var s = 'x'.repeat(50 * 1024 * 1024); setInterval(function () { for (var i = 0; i < 4; i++) console.log(s); }, 0);",
      "characters",
    ],
    [
      "of small console.debug lines",
      "setInterval(function () { for (var i = 0; i < 500; i++) console.debug(i); }, 0);",
      "messages",
    ],
    [
      "of big errors",
      "var s = 'x'.repeat(10 * 1024 * 1024); setInterval(function () { throw new Error(s); }, 0);",
      "characters",
    ],
    [
      "of long addresses",
      "var s = 'x'.repeat(1024 * 1024); var n = 0; setInterval(function () { location.hash = s + n++; }, 0);",
      "characters",
    ],
  ])(
    "a flood %s is given up at once, and this process does not fill",
    async (_what, script, bound) => {
      const path = await page(`<script>${script}</script>`);
      const { result, bytes } = await grew(() =>
        renderer({ sizeMs: 12_000, loadMs: 8_000 }).render({
          path,
          sizes: ["computer"],
        }),
      );
      const report = of(result, "computer");
      expect(report.checked).toBe(false);
      expect(report.problem).toContain("The page produced more than");
      expect(report.problem).toContain(bound);
      console.info(`grew ${Math.round(bytes / 1024 / 1024)} MiB`);
      expect(bytes).toBeLessThan(450 * 1024 * 1024);
    },
    TEST_MS,
  );

  test(
    "the page has no function that reaches this process around the bounds",
    async () => {
      // What `routeWebSocket` puts on `window`: calls to it were never counted.
      const path = await page(`<script>
console.error("names:" + Object.getOwnPropertyNames(window).filter((name) => /^__(pw|playwright)/i.test(name) && typeof window[name] === "function").join(","));
var s = "x".repeat(2 * 1024 * 1024);
for (var i = 0; i < 150; i++) __pwWebSocketBinding({ type: "onMessageFromPage", id: "z", data: { data: s, isBase64: false } });
</script>`);
      const { result, bytes } = await grew(() =>
        renderer().render({ path, sizes: ["computer"] }),
      );
      const report = of(result, "computer");
      console.info(`grew ${Math.round(bytes / 1024 / 1024)} MiB`);
      expect(report.consoleErrors).toEqual(["names:"]);
      expect(report.pageErrors.join()).toContain(
        "__pwWebSocketBinding is not defined",
      );
      expect(bytes).toBeLessThan(200 * 1024 * 1024);
    },
    TEST_MS,
  );

  test(
    "a picture over the limit is taken again smaller, and said to be missing if it still is",
    async () => {
      const path = await page(
        `<canvas id="c" width="1280" height="800"></canvas><script>
const d = c.getContext("2d");
for (let y = 0; y < 800; y += 4) for (let x = 0; x < 1280; x += 4) { d.fillStyle = "hsl(" + ((x * 7 + y * 13) % 360) + ",90%,50%)"; d.fillRect(x, y, 4, 4); }
</script>`,
      );
      const shot = async (pictureBytes?: number) =>
        of(
          await renderer(pictureBytes ? { pictureBytes } : {}).render({
            path,
            sizes: ["computer"],
          }),
          "computer",
        );
      const size = (report: RenderSizeReport) =>
        Buffer.from(report.screenshot?.base64 ?? "", "base64").length;
      const full = size(await shot());
      const smaller = await shot(full - 1);
      expect(smaller.problem).toBeUndefined();
      expect(size(smaller)).toBeGreaterThan(0);
      expect(size(smaller)).toBeLessThan(full);
      const none = await shot(100);
      expect(none.screenshot).toBeUndefined();
      expect(none.problem).toBe("The picture was too large to send.");
    },
    TEST_MS,
  );

  test(
    "a caller that goes away while waiting gives its place back",
    async () => {
      const render = renderer({ waiting: 1 });
      const path = await page("<p>ok</p>");
      let firstDone = false;
      const first = render.render({ path, sizes: ["computer"] }).finally(() => {
        firstDone = true;
      });
      const gone = new AbortController();
      const second = render.render({ path }, gone.signal);
      second.catch(() => undefined);
      gone.abort(new Error("went away"));
      await expect(second).rejects.toThrow("went away");
      // It left at once, not at its turn, and its place is free while the first still runs.
      expect(firstDone).toBe(false);
      const third = render.render({ path, sizes: ["computer"] });
      clean(of(await first, "computer"));
      clean(of(await third, "computer"));
    },
    TEST_MS,
  );

  test(
    "a browser that does not close is killed",
    async () => {
      const real = chromium.launchPersistentContext.bind(chromium);
      let pid = 0;
      const spy = spyOn(chromium, "launchPersistentContext").mockImplementation(
        async (dir, options) => {
          const context = await real(dir, options);
          const session = await context.browser()?.newBrowserCDPSession();
          const info = await session?.send("SystemInfo.getProcessInfo");
          pid =
            info?.processInfo.find((item) => item.type === "browser")?.id ?? 0;
          context.close = () => new Promise<void>(() => undefined);
          return context;
        },
      );
      /** Gone, or dead and not yet collected. */
      const dead = async () => {
        const stat = await readFile(`/proc/${pid}/stat`, "utf8").catch(
          () => "",
        );
        return stat === "" || stat.slice(stat.lastIndexOf(")") + 2)[0] === "Z";
      };
      try {
        const result = await renderer({ closeMs: 500 }).render({
          path: await page("<p>ok</p>"),
          sizes: ["computer"],
        });
        clean(of(result, "computer"));
        expect(pid).toBeGreaterThan(1);
        for (let tries = 0; tries < 50 && !(await dead()); tries += 1) {
          await Bun.sleep(100);
        }
        expect(await dead()).toBe(true);
      } finally {
        spy.mockRestore();
        // A failing run must not leave the browser behind.
        if (pid > 1 && !(await dead())) process.kill(pid, "SIGKILL");
      }
    },
    TEST_MS,
  );

  test(
    "only a few calls wait for a turn",
    async () => {
      const render = renderer({ waiting: 0 });
      const path = await page("<p>ok</p>");
      const first = render.render({ path, sizes: ["computer"] });
      await expect(render.render({ path })).rejects.toThrow("busy");
      clean(of(await first, "computer"));
    },
    TEST_MS,
  );
});
