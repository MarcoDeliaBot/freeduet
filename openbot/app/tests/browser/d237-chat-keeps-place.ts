/**
 * D237: does the chat keep its place? Run by hand (not part of `bun test`):
 *
 *   cd openbot/app
 *   APP_PORT=3411 bun --bun node_modules/vite/bin/vite.js &        # serves the harness page
 *   PLAYWRIGHT_BROWSERS_PATH=/tmp/pn-pw-browsers bun tests/browser/d237-chat-keeps-place.ts http://127.0.0.1:3411
 *
 * It opens `d237-harness.html` (the real ConversationView in the shell layout, network stubbed) at
 * 1440x900 and, for each change of height under the transcript, prints the distance from the bottom
 * (`scrollHeight - clientHeight - scrollTop`) before and after, and for a reader who scrolled up the
 * movement of one message (the same one, found again by id) from the top of the transcript. Exit code 1 when a reader at the bottom is left further from it
 * (more than 2 px), or a reader who scrolled up sees their message move (more than 2 px).
 */
import { createRequire } from "node:module";
import { join } from "node:path";
import type { Page } from "playwright-core";

const require = createRequire(join(import.meta.dir, "../../../package.json"));
const { chromium } =
  require("playwright-core") as typeof import("playwright-core");

const base = process.argv[2] ?? "http://127.0.0.1:3411";
const VIEWPORT = '[data-slot="message-scroller-viewport"]';
const TOLERANCE = 2;

type Tail = "none" | "asked" | "replied";
type State = { hops: number; pin: boolean; pending: boolean; tail: Tail };
type Control = {
  setHops(count: number): void;
  pin(on: boolean): void;
  setPending(on: boolean): void;
  setTail(tail: "none" | "asked" | "replied"): void;
};
declare const window: { __d237: Control };

const settle = (page: Page) => page.waitForTimeout(700);

async function apply(page: Page, from: State, to: State) {
  await page.evaluate(
    ([a, b]) => {
      if (a.hops !== b.hops) window.__d237.setHops(b.hops);
      if (a.pin !== b.pin) window.__d237.pin(b.pin);
      if (a.pending !== b.pending) window.__d237.setPending(b.pending);
      if (a.tail !== b.tail) window.__d237.setTail(b.tail);
    },
    [from, to] as const,
  );
  await settle(page);
}

const bottomGap = (page: Page) =>
  page.evaluate((selector) => {
    const view = document.querySelector(selector) as HTMLElement;
    return Math.round(view.scrollHeight - view.clientHeight - view.scrollTop);
  }, VIEWPORT);

/** The id of the first message that is on screen, past the top edge by at least 40 px. */
const pick = (page: Page) =>
  page.evaluate((selector) => {
    const view = document.querySelector(selector) as HTMLElement;
    const box = view.getBoundingClientRect();
    const row = [...view.querySelectorAll("[data-message-id]")].find((r) => {
      const rect = r.getBoundingClientRect();
      return rect.top >= box.top + 40 && rect.bottom <= box.bottom - 40;
    });
    return row?.getAttribute("data-message-id") ?? null;
  }, VIEWPORT);

/** That message's top, from the top of the transcript. */
const offsetOf = (page: Page, id: string) =>
  page.evaluate(
    ([selector, wanted]) => {
      const view = document.querySelector(selector) as HTMLElement;
      const row = view.querySelector(`[data-message-id="${wanted}"]`);
      return row
        ? Math.round(
            row.getBoundingClientRect().top - view.getBoundingClientRect().top,
          )
        : null;
    },
    [VIEWPORT, id] as const,
  );

async function scrollTo(page: Page, reader: Reader) {
  await page.evaluate(
    ([selector, from]) => {
      const view = document.querySelector(selector) as HTMLElement;
      const end = view.scrollHeight - view.clientHeight;
      view.scrollTop =
        from === "bottom"
          ? end
          : from === "near the bottom"
            ? end - 120
            : Math.round(end / 2);
    },
    [VIEWPORT, reader] as const,
  );
  await settle(page);
}

type Reader = "bottom" | "near the bottom" | "middle";
const none: State = { hops: 0, pin: false, pending: false, tail: "none" };
const asked: State = { ...none, pending: true, tail: "asked" };
/**
 * Not every reader can be held by every step. A reader a little above the bottom is clamped by the
 * browser when the padding under them shrinks (nothing is left to scroll), and one scrolled far up is
 * brought to a new reply by the scroller on purpose; those rows print and do not fail.
 */
const all: Reader[] = ["bottom", "near the bottom", "middle"];
const steps: { name: string; from: State; to: State; holds: Reader[] }[] = [
  {
    name: "strip grows: 0 to 3 rows",
    from: none,
    to: { ...none, hops: 3 },
    holds: all,
  },
  {
    name: "strip shrinks: 3 to 1 row (a hop ends)",
    from: { ...none, hops: 3 },
    to: { ...none, hops: 1 },
    holds: all,
  },
  {
    name: "strip shrinks: 3 rows to none",
    from: { ...none, hops: 3 },
    to: none,
    holds: ["bottom", "middle"],
  },
  {
    name: "approval card pinned",
    from: none,
    to: { ...none, pin: true },
    holds: all,
  },
  {
    name: "approval card leaves",
    from: { ...none, pin: true },
    to: none,
    holds: ["bottom", "middle"],
  },
  {
    name: "first token: thinking line goes",
    from: asked,
    to: { ...asked, tail: "replied" },
    holds: ["bottom"],
  },
];

const browser = await chromium.launch();
let failed = false;
console.log("step | reader | before | after");
for (const reader of ["bottom", "near the bottom", "middle"] as const) {
  for (const step of steps) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await page.goto(`${base}/tests/browser/d237-harness.html`);
    await page.waitForSelector("[data-message-id]");
    await settle(page);
    await apply(page, none, step.from);
    await scrollTo(page, reader);
    const id = await pick(page);
    const read = async () =>
      reader === "bottom"
        ? await bottomGap(page)
        : await offsetOf(page, id ?? "");
    const before = await read();
    await apply(page, step.from, step.to);
    const after = await read();
    // At the bottom: the gap must not grow. Elsewhere: the same message must not move.
    const bad =
      before === null ||
      after === null ||
      (reader === "bottom"
        ? after - before > TOLERANCE
        : Math.abs(after - before) > TOLERANCE);
    if (bad && step.holds.includes(reader)) failed = true;
    console.log(
      `${step.name} | ${reader} | ${before} | ${after}${bad ? (step.holds.includes(reader) ? "  <-- MOVED" : "  (moved; not held by design)") : ""}`,
    );
    await page.close();
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
