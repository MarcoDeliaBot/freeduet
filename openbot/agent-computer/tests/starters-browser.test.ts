/**
 * D421, D422: the starters in a real Chromium. Each one goes through the renderer of D416 at both
 * sizes, then is used inside a frame like the preview's (`sandbox="allow-scripts"`, `srcdoc`).
 *
 *   cd agent-computer && OPENBOT_COMPUTER_BROWSER=1 bun test tests/starters-browser.test.ts
 *
 * In this sandbox: PLAYWRIGHT_BROWSERS_PATH=/tmp/pn-pw-browsers.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Browser, chromium, type Frame, type Page } from "playwright";
import { createPageRenderer } from "../src/render-page";
import { createWorkspace } from "../src/workspace";
import { BROWSER_HOOK_TIMEOUT_MS } from "./browser-hook-timeout";

const asked = process.env.OPENBOT_COMPUTER_BROWSER === "1";
const starters = join(
  import.meta.dir,
  "..",
  "..",
  "examples",
  "freeduet",
  "starters",
);
const NAMES = ["shop-window", "game", "shop", "bookings"];
const PHONE = { width: 390, height: 844 };
const source = (name: string) =>
  readFileSync(join(starters, name, "index.html"), "utf8");

describe.skipIf(!asked)("the starters in a real browser", () => {
  let browser: Browser;
  let workspace = "";
  const errors: string[] = [];
  const pages: Page[] = [];

  beforeAll(async () => {
    workspace = await mkdtemp(join(tmpdir(), "starters-"));
    await cp(starters, workspace, { recursive: true });
    browser = await chromium.launch();
  }, BROWSER_HOOK_TIMEOUT_MS);
  afterAll(async () => {
    await browser?.close();
    await rm(workspace, { recursive: true, force: true });
  }, BROWSER_HOOK_TIMEOUT_MS);

  test.each(NAMES)(
    "%s passes the renderer's checks at computer and phone width",
    async (name) => {
      const renderer = createPageRenderer({
        workspace: createWorkspace(workspace),
        channel: "chromium",
        limits: { totalMs: 90_000, sizeMs: 45_000, loadMs: 30_000 },
      });
      const result = await renderer.render({ path: `${name}/index.html` });
      expect(result.sizes.map((size) => size.size)).toEqual([
        "computer",
        "phone",
      ]);
      for (const size of result.sizes) {
        expect({ ...size, screenshot: undefined }).toMatchObject({
          checked: true,
          pageErrors: [],
          consoleErrors: [],
          requests: [],
          horizontalScroll: false,
          brokenPictures: [],
          unlabelledControls: [],
          smallTouchTargets: [],
        });
      }
    },
    120_000,
  );

  /** The page as the preview shows it: a closed frame that holds the document. */
  async function open(html: string): Promise<{ page: Page; frame: Frame }> {
    const page = await browser.newPage({ viewport: PHONE, hasTouch: true });
    pages.push(page);
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setContent(
      '<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:390px;height:844px"></iframe></body>',
    );
    await page.evaluate((text) => {
      const frame = document.querySelector("iframe");
      if (frame) frame.srcdoc = text;
    }, html);
    const handle = await page.waitForSelector("iframe");
    const frame = await handle.contentFrame();
    if (!frame) throw new Error("no frame");
    await frame.waitForFunction(() => document.title !== "");
    return { page, frame };
  }
  const done = async () => {
    for (const page of pages.splice(0)) await page.close();
    expect(errors.splice(0)).toEqual([]);
  };
  const stillThere = (frame: Frame) => expect(frame.url()).toBe("about:srcdoc");

  test("shop window: menu links scroll, and a link that cannot open says so", async () => {
    const { frame } = await open(source("shop-window"));
    await frame.click('nav a[href="#contact"]');
    await frame.waitForFunction(() => window.scrollY > 200);
    await frame.click('a[href^="mailto:"]');
    await frame.waitForSelector("#note:not([hidden])");
    stillThere(frame);
    await done();
  }, 60_000);

  test("shop: the basket writes an order in a message, and takes no money", async () => {
    const { frame } = await open(source("shop"));
    await frame.click("#write");
    expect(await frame.textContent("#status")).toContain("Add at least one");
    const add = frame.locator("#cards button");
    await add.nth(0).click();
    await add.nth(0).click();
    await add.nth(1).click();
    expect(await frame.textContent("#total")).toBe("32.50 EUR");
    await frame.click('button[aria-label="Remove one: First product"]');
    expect(await frame.textContent("#total")).toBe("22.50 EUR");
    await frame.fill("#name", "A & B");
    await frame.click("#write");
    const text = await frame.inputValue("#text");
    expect(text).toContain("1 x First product = 10.00 EUR");
    expect(text).toContain("Total: 22.50 EUR");
    expect(text).toContain("Your name: A & B");
    const mail = (await frame.getAttribute("#by-email", "href")) ?? "";
    expect(mail.startsWith("mailto:orders@example.com?subject=")).toBe(true);
    expect(decodeURIComponent(mail.split("&body=")[1] ?? "")).toBe(text);
    const message = (await frame.getAttribute("#by-message", "href")) ?? "";
    expect(message.startsWith("https://wa.me/000000000000?text=")).toBe(true);
    expect(await frame.textContent("body")).toContain("takes no payment");
    await frame.click("#by-message");
    await frame.click("#by-email");
    expect(await frame.textContent("#status")).toContain("do not open");
    stillThere(frame);
    await done();
  }, 60_000);

  test("shop: an empty number hides the message button", async () => {
    const html = source("shop").replace('"000000000000"', '""');
    const { frame } = await open(html);
    await frame.locator("#cards button").first().click();
    await frame.click("#write");
    expect(await frame.isVisible("#by-email")).toBe(true);
    expect(await frame.isVisible("#by-message")).toBe(false);
    await done();
  }, 60_000);

  test("bookings: the request is a message, and the page says nothing is booked", async () => {
    const { frame } = await open(source("bookings"));
    await frame.click("#write");
    expect(await frame.textContent("#status")).toContain(
      "Still to fill in: Service, Time, Your name, Phone or email",
    );
    await frame.getByRole("radio", { name: /Second service/ }).check();
    await frame.getByRole("radio", { name: "Friday" }).check();
    expect(await frame.locator("#times input").count()).toBe(3);
    await frame.getByRole("radio", { name: "14:00" }).check();
    await frame.fill("#name", "Person");
    await frame.fill("#contact", "0000");
    await frame.press("#contact", "Enter");
    await frame.click("#write");
    const text = await frame.inputValue("#text");
    expect(text).toContain("Service: Second service");
    expect(text).toContain("Day: Friday");
    expect(text).toContain("Time: 14:00");
    expect(await frame.textContent("#status")).toContain("Nothing is booked");
    const mail = (await frame.getAttribute("#by-email", "href")) ?? "";
    expect(mail.startsWith("mailto:bookings@example.com?subject=")).toBe(true);
    await frame.click("#by-message");
    stillThere(frame);
    // A change makes the written request old, so it is put away.
    await frame.getByRole("radio", { name: "Tuesday" }).check();
    expect(await frame.isVisible("#result")).toBe(false);
    await done();
  }, 60_000);

  /** Where the basket is across the board, 0 to 1, read from the picture. */
  const basketAt = (frame: Frame) =>
    frame.evaluate(() => {
      const canvas = document.querySelector("canvas") as HTMLCanvasElement;
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      const y = Math.round(canvas.height * 0.9) + 8;
      const row = context.getImageData(0, y, canvas.width, 1).data;
      let sum = 0;
      let count = 0;
      for (let x = 0; x < canvas.width; x += 1) {
        if (row[x * 4] === 0 && row[x * 4 + 2] > 150) {
          sum += x;
          count += 1;
        }
      }
      return count ? sum / count / canvas.width : -1;
    });

  test("game: keyboard, touch and buttons move, and it pauses", async () => {
    const calm = source("game").replace("speed: 1,", "speed: 0.05,");
    const { page, frame } = await open(calm);
    expect(await basketAt(frame)).toBeCloseTo(0.5, 1);
    await frame.click("#start");
    expect(await frame.textContent("#start")).toBe("Pause");
    await frame.focus("#start");
    await page.keyboard.down("ArrowLeft");
    await page.waitForTimeout(300);
    await page.keyboard.up("ArrowLeft");
    const afterKey = await basketAt(frame);
    expect(afterKey).toBeLessThan(0.4);
    const board = await frame.locator("#board").boundingBox();
    if (!board) throw new Error("no board");
    await page.touchscreen.tap(board.x + board.width * 0.8, board.y + 40);
    expect(await basketAt(frame)).toBeCloseTo(0.8, 1);
    await frame.locator("#left").tap();
    expect(await basketAt(frame)).toBeLessThan(0.78);
    await frame.click("#start");
    expect(await frame.textContent("#message")).toBe("Paused");
    stillThere(frame);
    await done();
  }, 60_000);

  test("game: score or lives change, the game ends, restarts, and can be muted", async () => {
    // Fast, one life and no rocks: the first missed star ends it.
    const fast = source("game")
      .replace("lives: 3,", "lives: 1,")
      .replace("speed: 1,", "speed: 6,")
      .replace("rockShare: 0.25", "rockShare: 0")
      .replace(
        "<style>",
        "<script>window.tones = 0; const play = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (at) { window.tones += 1; play.call(this, at); };</script><style>",
      );
    const { frame } = await open(fast);
    const tones = () =>
      frame.evaluate(() => (window as unknown as { tones: number }).tones);
    const lose = () =>
      frame.waitForFunction(
        () => document.getElementById("message")?.textContent === "Game over",
        undefined,
        { timeout: 30_000 },
      );
    await frame.click("#start");
    await lose();
    expect(await frame.textContent("#lives")).toBe("0");
    expect(await tones()).toBeGreaterThan(0);
    await frame.click("#mute");
    expect(await frame.getAttribute("#mute", "aria-pressed")).toBe("true");
    expect(await frame.textContent("#mute")).toBe("Sound: off");
    const before = await tones();
    await frame.click("#restart");
    expect(await frame.textContent("#lives")).toBe("1");
    expect(await frame.textContent("#score")).toBe("0");
    await lose();
    expect(await tones()).toBe(before);
    await done();
  }, 90_000);
});
