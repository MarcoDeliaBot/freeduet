/**
 * D260 to D262: the preview screenshots and one measurement. Run by hand (not part of `bun test`):
 *
 *   cd openbot/app
 *   APP_PORT=3411 bun --bun node_modules/vite/bin/vite.js &
 *   PLAYWRIGHT_BROWSERS_PATH=/tmp/pn-pw-browsers bun tests/browser/d260-preview.ts http://127.0.0.1:3411
 *
 * Writes /tmp/d260-preview-*.png (Italian, light, 1440x900 and 390x844): a conversation over two days with
 * its day lines and times, the hover strip (Copia, Salva) and the long-press strip on a phone, the "…" menu
 * with "Copia conversazione", and the page Salvati. It also prints how far the reader at the bottom is from
 * the bottom before and after the times arrive (D237: it must not move). Exit code 1 if it moves.
 */
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(join(import.meta.dir, "../../../package.json"));
const { chromium } =
  require("playwright-core") as typeof import("playwright-core");

const base = process.argv[2] ?? "http://127.0.0.1:3411";
const VIEWPORT = '[data-slot="message-scroller-viewport"]';
const sizes = [
  { name: "1440", width: 1440, height: 900, touch: false },
  { name: "390", width: 390, height: 844, touch: true },
] as const;
let failed = false;

const browser = await chromium.launch();
for (const size of sizes) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    colorScheme: "light",
    locale: "it-IT",
    timezoneId: "Europe/Rome",
    hasTouch: size.touch,
    isMobile: size.touch,
  });
  const page = await context.newPage();
  // The development inspector of the chat library is not part of the app: keep it out of the pictures.
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = "cpk-web-inspector{display:none!important}";
    document.addEventListener("DOMContentLoaded", () =>
      document.head.appendChild(style),
    );
  });
  await page.goto(`${base}/tests/browser/d260-harness.html`);
  await page.waitForSelector('[data-testid="message-clock"]');
  await page.waitForTimeout(900);
  await page.screenshot({
    path: `/tmp/d260-preview-conversation-${size.name}.png`,
  });

  // The reader at the bottom must not be moved when the times arrive (the line's room is already kept).
  const gap = () =>
    page.evaluate((selector) => {
      const view = document.querySelector(selector) as HTMLElement;
      return Math.round(view.scrollHeight - view.clientHeight - view.scrollTop);
    }, VIEWPORT);
  await page.evaluate((selector) => {
    const view = document.querySelector(selector) as HTMLElement;
    view.scrollTop = view.scrollHeight;
  }, VIEWPORT);
  await page.evaluate(() => window.__d260.setTimes(false));
  await page.waitForTimeout(500);
  const before = await gap();
  const heightBefore = await page.evaluate(
    (selector) =>
      (document.querySelector(selector) as HTMLElement).scrollHeight,
    VIEWPORT,
  );
  await page.evaluate(() => window.__d260.setTimes(true));
  await page.waitForTimeout(500);
  const after = await gap();
  const heightAfter = await page.evaluate(
    (selector) =>
      (document.querySelector(selector) as HTMLElement).scrollHeight,
    VIEWPORT,
  );
  // The day lines are new rows' furniture, so the height may grow by them; the reader's distance may not.
  console.log(
    `${size.name}: bottom gap before ${before}, after ${after}; scrollHeight ${heightBefore} -> ${heightAfter}`,
  );
  if (Math.abs(after - before) > 2) failed = true;

  const target = page.locator('[data-star-target="a1"]');
  if (size.touch) {
    await target.dispatchEvent("pointerdown", { pointerType: "touch" });
    await page.waitForTimeout(700);
  } else {
    await target.hover();
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: `/tmp/d260-preview-strip-${size.name}.png` });

  await page.mouse.move(5, 5);
  await page.reload();
  await page.waitForSelector('[data-testid="message-clock"]');
  await page.locator("button[aria-haspopup='menu']").first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `/tmp/d260-preview-menu-${size.name}.png` });

  await page.goto(`${base}/tests/browser/d260-harness.html?view=saved`);
  await page.waitForSelector('[data-testid="saved-row"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `/tmp/d260-preview-saved-${size.name}.png` });
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);

declare global {
  interface Window {
    __d260: { setTimes(on: boolean): void };
  }
}
