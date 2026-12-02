/**
 * D286: the preview screenshots of the Engines page. Run by hand (not part of `bun test`):
 *
 *   cd openbot/app
 *   TENANT_PACKAGE_DIR=../examples/freeduet bun run generate:app-config   # from openbot/
 *   APP_PORT=3412 bun --bun node_modules/vite/bin/vite.js &
 *   PLAYWRIGHT_BROWSERS_PATH=/tmp/pn-pw-browsers bun tests/browser/d286-preview.ts http://127.0.0.1:3412
 *
 * Writes /tmp/d286-preview-*.png (Italian, light, 1440x900 and 390x844).
 */
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(join(import.meta.dir, "../../../package.json"));
const { chromium } =
  require("playwright-core") as typeof import("playwright-core");

const base = process.argv[2] ?? "http://127.0.0.1:3412";
const browser = await chromium.launch();
for (const [width, height, name, touch] of [
  [1440, 900, "1440", false],
  [390, 844, "390", true],
] as const) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: "light",
    locale: "it-IT",
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = "cpk-web-inspector{display:none!important}";
    document.addEventListener("DOMContentLoaded", () =>
      document.head.appendChild(style),
    );
  });
  await page.goto(`${base}/tests/browser/d286-harness.html`);
  await page.waitForSelector('[data-slot="provider"]');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `/tmp/d286-preview-top-${name}.png` });
  await page.screenshot({
    path: `/tmp/d286-preview-full-${name}.png`,
    fullPage: true,
  });
  // A card turned on: Turn on, then the key box.
  await page
    .locator('[data-provider="google"]')
    .getByRole("button", { name: "Accendi" })
    .click();
  await page.waitForTimeout(300);
  await page.locator('[data-provider="google"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `/tmp/d286-preview-key-${name}.png` });
  await page
    .locator('[data-testid="member-today"], .fde-order, [data-member]')
    .first()
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: `/tmp/d286-preview-order-${name}.png` });
  await context.close();
}
await browser.close();
