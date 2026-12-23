import { afterAll, beforeAll, expect, test } from "bun:test";
import { PAGE_MARK_MESSAGE, readPageMark } from "@openbot/shared/page-mark";
import { chromium } from "playwright-core";
import {
  PREVIEW_CSP,
  PREVIEW_SANDBOX,
  previewDocument,
} from "../src/freeduet/file-preview";
import { markerScript } from "../src/freeduet/preview/point-mode";

/**
 * D415, in a real browser: point mode's script in the closed frame. A click selects and draws an
 * outline and the page does not act on it; the page's own scripts find neither the script nor its
 * word; a click the page makes by itself selects nothing.
 *
 * Skipped when the machine has no Chromium for Playwright; `PREVIEW_TEST_CHROMIUM` names a binary.
 * CI runs it in the `computer (real browser)` job, where a missing browser is a failure.
 */

const NONCE = "nonce-of-this-load";

const PAGE = `<!doctype html><style>body{margin:0}button{display:block;width:200px;height:50px}</style>
<section data-part="hero"><button id="buy">Buy ${"now ".repeat(60)}</button></section>
<a href="https://example.invalid/away" style="display:block;height:40px">Away</a>
<script>
const seen = { clicks: 0, downs: 0 };
window.addEventListener("click", () => seen.clicks++, true);
window.addEventListener("pointerdown", () => seen.downs++, true);
document.getElementById("buy").onclick = () => seen.clicks++;
setTimeout(() => document.getElementById("buy").click(), 0);
window.addEventListener("message", (event) => {
  if (event.data === "report")
    parent.postMessage({ type: "report", seen, scripts: [...document.scripts].map((s) => s.textContent).join("") }, "*");
});
</script>`;

const attribute = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

let server: ReturnType<typeof Bun.serve>;
const executablePath = process.env.PREVIEW_TEST_CHROMIUM;
const browser = await chromium
  .launch(executablePath ? { executablePath } : {})
  .catch((error) => {
    // The CI job that installs a browser must run these, never skip them.
    if (process.env.OPENBOT_COMPUTER_BROWSER === "1") throw error;
    return null;
  });
const browserTest = test.skipIf(!browser);

beforeAll(async () => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: () =>
      new Response(
        `<!doctype html><body style="margin:0"><iframe id="f" style="width:600px;height:400px;border:0" sandbox="${PREVIEW_SANDBOX}" csp="${attribute(PREVIEW_CSP)}" srcdoc="${attribute(previewDocument(PAGE, markerScript(NONCE)))}"></iframe><script>
          window.got = [];
          window.addEventListener("message", (event) => window.got.push({ data: event.data, origin: event.origin, fromFrame: event.source === document.getElementById("f").contentWindow }));
        </script></body>`,
        { headers: { "content-type": "text/html" } },
      ),
  });
});

afterAll(async () => {
  await browser?.close();
  server.stop(true);
});

type Got = {
  data: {
    type: string;
    seen?: { clicks: number; downs: number };
    scripts?: string;
  };
  origin: string;
  fromFrame: boolean;
};

browserTest(
  "a click selects the element and the page does not act",
  async () => {
    if (!browser) return;
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/`);
    await page.waitForTimeout(300);
    const messages = () =>
      page.evaluate(() => (window as unknown as { got: Got[] }).got);
    // The page clicked its own button: nothing was selected.
    expect(await messages()).toEqual([]);

    await page.mouse.click(50, 25);
    await page.mouse.click(10, 70);
    await page.waitForFunction(
      () => (window as unknown as { got: Got[] }).got.length === 2,
    );
    await page.evaluate(() =>
      (
        document.getElementById("f") as HTMLIFrameElement
      ).contentWindow?.postMessage("report", "*"),
    );
    await page.waitForFunction(
      () => (window as unknown as { got: Got[] }).got.length === 3,
    );
    const [button, link, report] = await messages();
    expect(button?.fromFrame).toBe(true);
    expect(button?.origin).toBe("null");
    const mark = readPageMark(button?.data, NONCE);
    expect(mark?.tag).toBe("button");
    expect(mark?.part).toBe("hero");
    expect(mark?.cssPath).toBe("button#buy");
    expect(mark?.text.startsWith("Buy now now")).toBe(true);
    expect(mark?.text.length).toBe(120);
    expect(mark?.box).toEqual({ x: 0, y: 0, width: 200, height: 50 });
    expect(mark?.frame).toEqual({ width: 600, height: 400 });
    expect(readPageMark(link?.data, NONCE)?.tag).toBe("a");
    // The one click the page saw is the one it made itself, and even that stopped at the app's script.
    expect(report?.data.seen).toEqual({ clicks: 0, downs: 0 });
    // The link was not followed, and the script and its word are not there to be read.
    // `frame.url()` is empty for a srcdoc frame in some Chrome builds: ask the document itself.
    expect(await page.frames()[1]?.evaluate(() => location.href)).toBe(
      "about:srcdoc",
    );
    expect(report?.data.scripts).not.toContain(NONCE);
    expect(report?.data.scripts).not.toContain(PAGE_MARK_MESSAGE);
    await page.close();
  },
  30_000,
);
