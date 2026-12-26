/**
 * Render ONE workspace HTML page and report on it (docs/M1_PLAN.md, D416).
 *
 * The page was made by a model and may be hostile, so it gets a browser of its own and nothing else:
 *
 * - A new browser on a new, empty profile folder for each frame, removed afterwards. It is never the
 *   member's browser: no cookie, no storage, no sign-in of the member is in it.
 * - No network, three ways. The document carries the policy of the app's preview (D244) as a header,
 *   plus `sandbox allow-scripts`. Every request the browser routes is answered here: the one document,
 *   and nothing else. And the browser's proxy is a port of our own that closes every connection, which
 *   also catches what is never routed (preconnect, the browser's background traffic).
 * - The page is never opened as a `file:` address, so it cannot name another file of the computer.
 * - The checks run in an isolated world, so a page that replaces `querySelector` does not write its
 *   own report. The blocked requests and the errors are read from the DevTools protocol.
 * - Bounds on the file, the time, the messages, the lists and the queue. At the deadline the browser
 *   is closed, which ends a script that never does.
 *
 * It reads; it does not act on the member's computer. The same report serves the person's preview
 * page today and the `check_page` tool and the file card later.
 */
import { constants } from "node:fs";
import { mkdtemp, open, rm } from "node:fs/promises";
import { createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type BrowserContext,
  type CDPSession,
  chromium,
  type Route,
} from "playwright";
import type {
  PageRenderResult,
  RenderedRequest,
  RenderRequest,
  RenderSize,
  RenderSizeReport,
} from "../../shared/page-render";
import type { BrowserRuntime } from "./browser-runtime";
import { keepWebRtcInsideProxy, LAUNCH_ARGS } from "./profiles";
import {
  type Workspace,
  WorkspaceFileError,
  WorkspaceFileTooLargeError,
} from "./workspace";

export const RENDER_SIZES: Record<
  RenderSize,
  { width: number; height: number }
> = {
  computer: { width: 1280, height: 800 },
  phone: { width: 390, height: 844 },
};

/** The policy of the app's preview (D244, `PREVIEW_CSP`), and the box its frame is (`allow-scripts`). */
export const RENDER_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' blob: data:",
  "style-src 'unsafe-inline' data: blob:",
  "img-src data: blob:",
  "media-src data: blob:",
  "font-src data: blob:",
  "connect-src 'none'",
  "form-action 'none'",
  "frame-src 'none'",
  "sandbox allow-scripts",
].join("; ");

/** An address that can never exist (`.invalid`). `https`, so the page is a secure context as in the preview. */
const HOST = "render.invalid";
const DOCUMENT_URL = `https://${HOST}/page.html`;

export type RenderLimits = {
  /** The preview's own limit. */
  fileBytes: number;
  /** One whole call, the wait for a turn included. Under the server's 45 s. */
  totalMs: number;
  sizeMs: number;
  loadMs: number;
  /** After `load`, for what the page does next. */
  settleMs: number;
  /** Messages and requests of one frame; past it the frame is given up. */
  events: number;
  /** The characters those messages and addresses may carry together; past it too. */
  eventChars: number;
  waiting: number;
  /** The most bytes of one picture. */
  pictureBytes: number;
  /** How long a browser has to close before its process is killed. */
  closeMs: number;
};

export const RENDER_LIMITS: RenderLimits = {
  fileBytes: 10 * 1024 * 1024,
  totalMs: 35_000,
  sizeMs: 15_000,
  loadMs: 8_000,
  settleMs: 700,
  events: 1_000,
  eventChars: 2_000_000,
  waiting: 3,
  pictureBytes: 3 * 1024 * 1024,
  closeMs: 5_000,
};

const LIST_LIMIT = 20;
const TEXT_LIMIT = 300;
const OUTLINE_LIMIT = 1_000;
/** The second is used when the first gives a picture over the limit. */
const PICTURE_QUALITIES = [80, 40];

export class RenderBusyError extends Error {
  constructor() {
    super("The computer is busy checking other pages. Try again in a moment.");
    this.name = "RenderBusyError";
  }
}

class RenderStopped extends Error {}

export function parseRenderRequest(
  body: unknown,
): RenderRequest | { error: string } {
  const value = (body ?? {}) as Record<string, unknown>;
  const { path, outline, sizes } = value;
  if (typeof path !== "string" || !path.trim() || path.length > 1_024) {
    return { error: "A file path is required." };
  }
  if (
    outline !== undefined &&
    (typeof outline !== "string" ||
      !outline.trim() ||
      outline.length > OUTLINE_LIMIT)
  ) {
    return {
      error: `The element to outline must be a CSS selector of at most ${OUTLINE_LIMIT} characters.`,
    };
  }
  if (
    sizes !== undefined &&
    (!Array.isArray(sizes) ||
      sizes.length === 0 ||
      sizes.length > 2 ||
      !sizes.every((size) => size === "computer" || size === "phone"))
  ) {
    return { error: 'The sizes are "computer", "phone" or both.' };
  }
  return {
    path: path.trim(),
    ...(typeof outline === "string" ? { outline: outline.trim() } : {}),
    ...(sizes ? { sizes: [...new Set(sizes as RenderSize[])] } : {}),
  };
}

/** The bytes of one `.html` file inside the workspace, or a refusal. */
async function readDocument(
  workspace: Workspace,
  requested: string,
  limit: number,
): Promise<Buffer> {
  const full = await workspace.resolvePath(requested, false);
  // Both names: a link called page.html must not show the text of a file the policy knows by another name.
  if (!/\.html?$/i.test(requested) || !/\.html?$/i.test(full)) {
    throw new WorkspaceFileError("Only an .html file can be rendered.");
  }
  // NOFOLLOW: a swap for a link since the check is refused. NONBLOCK: a pipe does not hang the open.
  const handle = await open(
    full,
    constants.O_RDONLY |
      (constants.O_NOFOLLOW ?? 0) |
      (constants.O_NONBLOCK ?? 0),
  ).catch(() => {
    throw new WorkspaceFileError(`${requested} could not be opened.`);
  });
  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      throw new WorkspaceFileError(`${requested} is not a file.`);
    }
    const tooLarge = () =>
      new WorkspaceFileTooLargeError(
        `That page is over the ${limit} bytes that can be rendered.`,
      );
    if (info.size > limit) throw tooLarge();
    const buffer = Buffer.alloc(limit + 1);
    let length = 0;
    while (length <= limit) {
      const { bytesRead } = await handle.read(
        buffer,
        length,
        buffer.length - length,
        length,
      );
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    if (length > limit) throw tooLarge();
    return buffer.subarray(0, length);
  } finally {
    await handle.close();
  }
}

/**
 * The checks, run inside the page's isolated world. It is sent as source text, so it uses nothing from
 * this module.
 */
async function inspectPage(input: {
  phone: boolean;
  outline: string | null;
  limit: number;
}) {
  let truncated = false;
  const add = <T>(list: T[], item: T) => {
    if (list.length < input.limit) list.push(item);
    else truncated = true;
  };
  const clean = (text: string | null | undefined) =>
    (text ?? "").replace(/\s+/g, " ").trim();
  const describe = (element: Element) => {
    const id = element.id ? `#${element.id}` : "";
    const classes = Array.from(element.classList)
      .slice(0, 2)
      .map((name) => `.${name}`)
      .join("");
    const text = clean(element.textContent).slice(0, 40);
    return `${element.tagName.toLowerCase()}${id}${classes}${text ? ` "${text}"` : ""}`.slice(
      0,
      120,
    );
  };

  const root = document.scrollingElement ?? document.documentElement;
  const clips = (element: Element | null) =>
    !!element &&
    ["hidden", "clip"].includes(getComputedStyle(element).overflowX);
  const horizontalScroll =
    root.scrollWidth > root.clientWidth + 1 &&
    !clips(document.documentElement) &&
    !clips(document.body);

  // A static read: the render's phone frame is a narrow window, so it cannot show this by itself.
  const missingViewport = !Array.from(
    document.querySelectorAll('meta[name="viewport" i]'),
  ).some((meta) =>
    /width\s*=\s*device-width|initial-scale\s*=\s*1(\.0*)?(?![\d.])/i.test(
      meta.getAttribute("content") ?? "",
    ),
  );

  const brokenPictures: string[] = [];
  for (const image of Array.from(document.images).slice(0, 200)) {
    if (!image.getAttribute("src") && !image.getAttribute("srcset")) continue;
    if (!image.complete && image.loading === "lazy") continue;
    const decoded = await Promise.race([
      image.decode().then(
        () => true,
        () => false,
      ),
      new Promise<boolean>((done) => setTimeout(() => done(false), 1_000)),
    ]);
    if (!decoded) {
      const source = image.getAttribute("src") ?? "";
      add(
        brokenPictures,
        `${describe(image)} ${source.startsWith("data:") ? "data: picture" : source.slice(0, 120)}`,
      );
    }
  }

  const unlabelledControls: string[] = [];
  const smallTouchTargets: {
    element: string;
    width: number;
    height: number;
  }[] = [];
  const controls = Array.from(
    document.querySelectorAll(
      'a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="button"],[role="link"],[role="checkbox"],[role="switch"],[role="tab"],[role="menuitem"]',
    ),
  ).slice(0, 2_000);
  for (const control of controls) {
    if (control.closest('[aria-hidden="true"],[inert]')) continue;
    if (
      !control.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      })
    )
      continue;
    const box = control.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) continue;
    const field = control as HTMLInputElement;
    const labels = Array.from(field.labels ?? []);
    const named = [
      control.getAttribute("aria-label"),
      ...(control.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .map((id) => (id ? document.getElementById(id)?.textContent : "")),
      ...labels.map((label) => label.textContent),
      control.getAttribute("title"),
      control.getAttribute("placeholder"),
      control.getAttribute("alt"),
      ["submit", "reset"].includes(field.type) && control.tagName === "INPUT"
        ? "default"
        : "",
      field.type === "button" && control.tagName === "INPUT" ? field.value : "",
      ["INPUT", "SELECT", "TEXTAREA"].includes(control.tagName)
        ? ""
        : control.textContent,
      ...Array.from(
        control.querySelectorAll("img[alt],[aria-label],svg title"),
      ).map(
        (child) =>
          child.getAttribute("alt") ??
          child.getAttribute("aria-label") ??
          child.textContent,
      ),
    ].some((text) => clean(text) !== "");
    if (!named) add(unlabelledControls, describe(control));

    if (!input.phone || field.disabled) continue;
    // A link inside a sentence is as tall as its line, and is not a button.
    if (
      control.tagName === "A" &&
      getComputedStyle(control).display === "inline" &&
      clean(control.parentElement?.textContent).length >
        clean(control.textContent).length
    )
      continue;
    // A checkbox is pressed through its label too.
    const boxes = [
      box,
      ...labels.map((label) => label.getBoundingClientRect()),
    ];
    const width = Math.max(...boxes.map((item) => item.width));
    const height = Math.max(...boxes.map((item) => item.height));
    if (width < 43.5 || height < 43.5) {
      add(smallTouchTargets, {
        element: describe(control),
        width: Math.round(width),
        height: Math.round(height),
      });
    }
  }

  let outline:
    | {
        found: boolean;
        box?: { x: number; y: number; width: number; height: number };
      }
    | undefined;
  if (input.outline !== null) {
    let target: Element | null = null;
    try {
      target = document.querySelector(input.outline);
    } catch {
      target = null;
    }
    outline = { found: false };
    if (target) {
      target.scrollIntoView({
        block: "center",
        inline: "nearest",
        behavior: "instant",
      });
      const box = target.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        outline = {
          found: true,
          box: {
            x: Math.round(box.x),
            y: Math.round(box.y),
            width: Math.round(box.width),
            height: Math.round(box.height),
          },
        };
        const mark = document.createElement("div");
        const style: Record<string, string> = {
          position: "fixed",
          left: `${box.x - 3}px`,
          top: `${box.y - 3}px`,
          width: `${box.width + 6}px`,
          height: `${box.height + 6}px`,
          margin: "0",
          padding: "0",
          border: "3px solid #ff0066",
          "box-sizing": "border-box",
          "box-shadow": "0 0 0 2px #ffffff",
          background: "transparent",
          display: "block",
          visibility: "visible",
          opacity: "1",
          transform: "none",
          "pointer-events": "none",
          "z-index": "2147483647",
        };
        for (const [name, value] of Object.entries(style)) {
          mark.style.setProperty(name, value, "important");
        }
        document.documentElement.append(mark);
      }
    }
  }

  return {
    horizontalScroll,
    missingViewport,
    brokenPictures,
    unlabelledControls,
    smallTouchTargets,
    truncated,
    ...(outline ? { outline } : {}),
  };
}

/** A port that closes whatever reaches it: the only way out the render browser is given. */
function startSink(): Promise<{ server: Server; port: number }> {
  return new Promise((resolve, reject) => {
    const server = createServer((socket) => socket.destroy());
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("The dead-end proxy has no port."));
        return;
      }
      server.unref();
      resolve({ server, port: address.port });
    });
  });
}

/** `work`, or a refusal after `ms`. The abandoned promise is still handled. */
function within<T>(work: Promise<T>, ms: number, why: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new RenderStopped(why)),
      Math.max(0, ms),
    );
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function createPageRenderer(options: {
  workspace: Workspace;
  channel: BrowserRuntime["channel"];
  limits?: Partial<RenderLimits>;
}) {
  const limits: RenderLimits = { ...RENDER_LIMITS, ...options.limits };
  let sink: ReturnType<typeof startSink> | undefined;
  /** One frame at a time on this computer: a browser is not small. */
  let tail: Promise<unknown> = Promise.resolve();
  let pending = 0;

  async function renderSize(
    size: RenderSize,
    body: Buffer,
    outline: string | null,
    deadline: number,
    caller?: AbortSignal,
  ): Promise<RenderSizeReport> {
    const frame = RENDER_SIZES[size];
    const report: RenderSizeReport = {
      size,
      ...frame,
      checked: false,
      pageErrors: [],
      consoleErrors: [],
      requests: [],
      horizontalScroll: false,
      brokenPictures: [],
      unlabelledControls: [],
      smallTouchTargets: [],
      truncated: false,
    };
    const end = Math.min(deadline, Date.now() + limits.sizeMs);
    const left = () => end - Date.now();
    if (left() <= 0) {
      return {
        ...report,
        problem: "There was no time left to check this size.",
      };
    }

    let events = 0;
    let characters = 0;
    let gaveUp: string | undefined;
    /** The browser this call started, for a kill. */
    let pid: number | undefined;
    const kill = () => {
      if (!pid) return;
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // Already gone.
      }
    };
    let stop: (error: RenderStopped) => void = () => undefined;
    const stopped = new Promise<never>((_, reject) => {
      stop = reject;
    });
    stopped.catch(() => undefined);
    const step = <T>(work: Promise<T>, why: string) =>
      within(Promise.race([work, stopped]), left(), why);
    /*
     * Every message and request is counted here first, whatever it is, with the length it carries.
     * Past a bound the browser is killed, not closed: closing waits for what the page already queued,
     * and every queued message is memory of this process.
     */
    const counted = (length: number) => {
      if (gaveUp) return false;
      events += 1;
      characters += length;
      if (events > limits.events) {
        gaveUp = `The page produced more than ${limits.events} messages and requests.`;
      } else if (characters > limits.eventChars) {
        gaveUp = `The page produced more than ${limits.eventChars} characters of messages and addresses.`;
      } else return true;
      stop(new RenderStopped(gaveUp));
      kill();
      return false;
    };
    const note = (list: string[], text: string) => {
      if (list.length >= LIST_LIMIT) {
        report.truncated = true;
        return;
      }
      list.push(text.slice(0, TEXT_LIMIT));
    };
    const asked = (kind: RenderedRequest["kind"], address: string) => {
      let found: RenderedRequest = { kind, url: address };
      const own = /^https?:\/\/render\.invalid\/(.*)$/s.exec(address);
      if (own) {
        // The browser asks for an icon by itself.
        if (own[1] === "favicon.ico") return;
        found = {
          kind: kind === "navigation" ? kind : "file",
          url: own[1] ?? "",
        };
      }
      found.url = found.url.slice(0, TEXT_LIMIT);
      if (
        report.requests.some(
          (item) => item.kind === found.kind && item.url === found.url,
        )
      )
        return;
      if (report.requests.length >= LIST_LIMIT) {
        report.truncated = true;
        return;
      }
      report.requests.push(found);
    };

    const onAbort = () => stop(new RenderStopped("The check was stopped."));
    caller?.addEventListener("abort", onAbort, { once: true });

    const profile = await mkdtemp(join(tmpdir(), "freeduet-render-"));
    let launching: Promise<BrowserContext> | undefined;
    try {
      await keepWebRtcInsideProxy(profile);
      sink ??= startSink();
      const { port } = await sink;
      const sandboxed = !LAUNCH_ARGS.includes("--no-sandbox");
      launching = chromium.launchPersistentContext(profile, {
        channel: options.channel,
        headless: true,
        chromiumSandbox: sandboxed,
        args: [
          ...LAUNCH_ARGS,
          `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`,
          "--disable-quic",
          "--js-flags=--max-old-space-size=512",
        ],
        proxy: { server: `http://127.0.0.1:${port}`, bypass: "<-loopback>" },
        viewport: frame,
        hasTouch: size === "phone",
        acceptDownloads: false,
        handleSIGTERM: false,
        handleSIGINT: false,
        handleSIGHUP: false,
        timeout: Math.max(1_000, left()),
      });
      const context = await step(
        launching,
        "The browser did not start in time.",
      );
      const own = await context.browser()?.newBrowserCDPSession();
      pid = (await own?.send("SystemInfo.getProcessInfo"))?.processInfo.find(
        (item) => item.type === "browser",
      )?.id;
      const page = context.pages()[0] ?? (await context.newPage());
      context.on("page", (other) => {
        if (other !== page) void other.close().catch(() => undefined);
      });
      page.on("crash", () => stop(new RenderStopped("The page crashed.")));

      let served = false;
      const answer = async (route: Route) => {
        const request = route.request();
        const address = request.url();
        if (
          !served &&
          address === DOCUMENT_URL &&
          request.isNavigationRequest()
        ) {
          served = true;
          await route.fulfill({
            status: 200,
            body,
            headers: {
              "content-type": "text/html; charset=utf-8",
              "content-security-policy": RENDER_CSP,
              "x-dns-prefetch-control": "off",
            },
          });
          return;
        }
        if (!counted(address.length)) return;
        if (request.isNavigationRequest()) {
          asked("navigation", address);
          // 204 leaves the document where it is, instead of an error page in its place.
          await route.fulfill({ status: 204 });
          return;
        }
        asked("network", address);
        await route.abort("blockedbyclient");
      };
      // A handler still running when the browser is closed must not be an unhandled rejection.
      await context.route("**/*", (route) =>
        answer(route).catch(() => undefined),
      );
      /*
       * No `routeWebSocket`, and no other Playwright binding: one puts a function on the page's `window`
       * whose calls reach this process without being counted. The policy's `connect-src 'none'` refuses a
       * WebSocket, the refusal is read as an issue below, and the dead-end proxy is under it.
       */
      // WebRTC and WebTransport are not requests; the profile and the proxy stop them, this removes them too.
      await context.addInitScript(() => {
        for (const name of [
          "RTCPeerConnection",
          "webkitRTCPeerConnection",
          "WebTransport",
        ]) {
          Object.defineProperty(globalThis, name, {
            value: undefined,
            configurable: false,
          });
        }
      });

      const cdp: CDPSession = await context.newCDPSession(page);
      cdp.on("Runtime.consoleAPICalled", (event) => {
        const parts = event.args.map((arg) =>
          String(arg.value ?? arg.description ?? arg.type),
        );
        // Every level, before the level is looked at: a flood of console.log costs the same.
        if (!counted(parts.reduce((sum, part) => sum + part.length, 0))) return;
        if (event.type !== "error" && event.type !== "assert") return;
        note(report.consoleErrors, parts.join(" "));
      });
      cdp.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
        const text = String(
          exceptionDetails.exception?.description ??
            exceptionDetails.exception?.value ??
            exceptionDetails.text,
        );
        if (!counted(text.length)) return;
        note(report.pageErrors, text.slice(0, TEXT_LIMIT).split("\n")[0] ?? "");
      });
      cdp.on("Audits.issueAdded", ({ issue }) => {
        const blocked =
          issue.details.contentSecurityPolicyIssueDetails?.blockedURL;
        if (!counted(blocked?.length ?? 0)) return;
        if (blocked && !/^(data|blob):/i.test(blocked)) {
          asked("network", blocked);
        }
      });
      cdp.on("Log.entryAdded", ({ entry }) => {
        if (!counted(entry.text.length + (entry.url?.length ?? 0))) return;
        const local = /^Not allowed to load local resource: (.*)$/s.exec(
          entry.text,
        );
        if (local) asked("local", local[1] ?? "");
      });
      // A page that rewrites its own address: not a request, and each one carries the address.
      cdp.on("Page.navigatedWithinDocument", ({ url }) => {
        counted(url.length);
      });
      await cdp.send("Runtime.enable");
      await cdp.send("Log.enable");
      await cdp.send("Audits.enable");

      /*
       * The document's own `load`, not Playwright's: a page that sends itself away while it is still
       * loading (answered 204 above) stops being read by Chromium and never fires it, and `goto` would
       * wait for a navigation that does not happen. That case ends on `frameStoppedLoading` instead.
       */
      await cdp.send("Page.enable");
      const main = (await cdp.send("Page.getFrameTree")).frameTree.frame.id;
      const loaded = new Promise<boolean>((done) => {
        cdp.once("Page.loadEventFired", () => done(true));
        cdp.on("Page.frameStoppedLoading", ({ frameId }) => {
          // Only after our document was asked for: the blank page stops loading too.
          if (served && frameId === main) setTimeout(done, 100, false);
        });
      });
      const complete = await within(
        Promise.race([
          stopped,
          page
            .goto(DOCUMENT_URL, {
              waitUntil: "commit",
              timeout: Math.max(1, Math.min(limits.loadMs, left())),
            })
            .then(() => loaded),
        ]),
        Math.min(limits.loadMs, left()),
        "The page did not finish loading in time. A script may never end.",
      );
      if (!complete && report.requests.some((r) => r.kind === "navigation")) {
        throw new RenderStopped(
          "The page sent itself to another address while it was loading.",
        );
      }
      await step(
        new Promise((done) => setTimeout(done, limits.settleMs)),
        "The page did not finish loading in time.",
      );
      if (page.url().split("#")[0] !== DOCUMENT_URL) {
        asked("navigation", page.url());
        throw new RenderStopped(
          "The page left for another address as it loaded.",
        );
      }

      const stuck = "The page stopped answering. A script may never end.";
      const { frameTree } = await step(cdp.send("Page.getFrameTree"), stuck);
      const world = await step(
        cdp.send("Page.createIsolatedWorld", {
          frameId: frameTree.frame.id,
          worldName: "freeduet-render",
        }),
        stuck,
      );
      const argument = JSON.stringify({
        phone: size === "phone",
        outline,
        limit: LIST_LIMIT,
      });
      const evaluated = await step(
        cdp.send("Runtime.evaluate", {
          expression: `(${inspectPage.toString()})(${argument})`,
          contextId: world.executionContextId,
          awaitPromise: true,
          returnByValue: true,
          timeout: Math.max(1, left()),
        }),
        stuck,
      );
      if (evaluated.exceptionDetails) {
        throw new RenderStopped("The page could not be checked.");
      }
      const found = evaluated.result.value as Awaited<
        ReturnType<typeof inspectPage>
      >;
      let picture: Buffer | undefined;
      for (const quality of PICTURE_QUALITIES) {
        const taken = await step(
          page.screenshot({
            type: "jpeg",
            quality,
            caret: "initial",
            timeout: Math.max(1, left()),
          }),
          "No picture could be taken in time.",
        );
        if (taken.length <= limits.pictureBytes) {
          picture = taken;
          break;
        }
      }

      report.horizontalScroll = found.horizontalScroll;
      report.missingViewport = found.missingViewport;
      report.brokenPictures = found.brokenPictures;
      report.unlabelledControls = found.unlabelledControls;
      report.smallTouchTargets = found.smallTouchTargets;
      report.truncated ||= found.truncated;
      if (found.outline) report.outline = found.outline;
      if (picture) {
        report.screenshot = {
          mimeType: "image/jpeg",
          base64: picture.toString("base64"),
        };
      } else report.problem = "The picture was too large to send.";
      report.checked = true;
    } catch (error) {
      if (caller?.aborted) throw error;
      if (gaveUp) report.problem = gaveUp;
      else if (error instanceof RenderStopped) report.problem = error.message;
      else {
        console.error(
          JSON.stringify({
            type: "computer-render-failed",
            error: String(error),
          }),
        );
        report.problem = "The page could not be rendered.";
      }
    } finally {
      caller?.removeEventListener("abort", onAbort);
      // Also a browser that started after we stopped waiting for it.
      const closed = launching
        ?.then((context) => context.close())
        .catch(() => undefined);
      if (closed) {
        await within(closed, limits.closeMs, "close").catch(() => {
          console.error(JSON.stringify({ type: "computer-render-not-closed" }));
          kill();
        });
      }
      // Retried: a browser on its way out can still be writing in the folder.
      await rm(profile, {
        recursive: true,
        force: true,
        maxRetries: 3,
      }).catch((error: unknown) => {
        console.error(
          JSON.stringify({
            type: "computer-render-profile-left",
            profile,
            error: String(error),
          }),
        );
      });
    }
    // Given up in the last moment, after the picture: the report is not one of a whole check.
    if (gaveUp) {
      delete report.screenshot;
      return { ...report, checked: false, problem: gaveUp };
    }
    return report;
  }

  async function renderNow(
    request: RenderRequest,
    deadline: number,
    caller?: AbortSignal,
  ): Promise<PageRenderResult> {
    caller?.throwIfAborted();
    const body = await readDocument(
      options.workspace,
      request.path,
      limits.fileBytes,
    );
    const sizes: RenderSizeReport[] = [];
    for (const size of request.sizes ?? (["computer", "phone"] as const)) {
      caller?.throwIfAborted();
      sizes.push(
        await renderSize(size, body, request.outline ?? null, deadline, caller),
      );
    }
    return { path: request.path, bytes: body.length, sizes };
  }

  return {
    async render(
      request: RenderRequest,
      caller?: AbortSignal,
    ): Promise<PageRenderResult> {
      caller?.throwIfAborted();
      if (pending > limits.waiting) throw new RenderBusyError();
      pending += 1;
      const deadline = Date.now() + limits.totalMs;
      const before = tail;
      let release: () => void = () => undefined;
      tail = new Promise<void>((done) => {
        release = done;
      });
      // A caller that goes away while waiting gives its place back.
      let leave: () => void = () => undefined;
      const gone = new Promise<never>((_, reject) => {
        leave = () => reject(caller?.reason);
      });
      caller?.addEventListener("abort", leave, { once: true });
      try {
        await within(
          Promise.race([before, gone]),
          limits.totalMs,
          "busy",
        ).catch(() => {
          caller?.throwIfAborted();
          throw new RenderBusyError();
        });
        return await renderNow(request, deadline, caller);
      } finally {
        // A call that gave up waiting must not let the next one start beside the one still running.
        caller?.removeEventListener("abort", leave);
        void before.then(release);
        pending -= 1;
      }
    },
  };
}
