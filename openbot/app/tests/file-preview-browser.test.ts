import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium } from "playwright-core";
import {
  PREVIEW_CSP,
  PREVIEW_SANDBOX,
  previewDocument,
} from "../src/freeduet/file-preview";

/**
 * D244, in a real browser: a previewed page, framed exactly as the app frames it (sandbox, `csp`
 * attribute, srcdoc with the policy first), cannot reach the app. The page tries to read the app's
 * cookie and its DOM, to use storage, to fetch the app's own origin, to navigate the top window, to
 * open a window and to submit a form, and reports what happened.
 *
 * Skipped when the machine has no Chromium for Playwright (the happy-dom tests pin the attributes);
 * `PREVIEW_TEST_CHROMIUM` names a Chromium binary when Playwright's own is not installed.
 */

const PROBE = `<!doctype html><title>probe</title><canvas id="c" width="20" height="20"></canvas><script>
const out = {};
const attempt = (name, run) => { try { out[name] = run(); } catch (error) { out[name] = "blocked:" + error.name; } };
attempt("cookie", () => document.cookie);
attempt("parentDom", () => parent.document.title);
attempt("storage", () => String(localStorage.length));
attempt("topNavigation", () => { top.location.href = "/stolen"; return "no-error"; });
attempt("popup", () => String(window.open("/popup")));
attempt("canvas", () => { const g = document.getElementById("c").getContext("2d"); g.fillRect(0,0,5,5); return "drawn"; });
attempt("origin", () => location.origin);
const form = document.createElement("form"); form.action = "/form-post"; form.method = "post";
document.body.appendChild(form);
attempt("form", () => { form.submit(); return "submitted"; });
fetch("/secret").then(
  (response) => (out.fetchApp = "got:" + response.status),
  () => (out.fetchApp = "blocked"),
).finally(() => parent.postMessage(JSON.stringify(out), "*"));
</script>`;

let server: ReturnType<typeof Bun.serve>;
const hits: string[] = [];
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
    fetch(request) {
      const url = new URL(request.url);
      hits.push(`${request.method} ${url.pathname}`);
      if (url.pathname === "/")
        return new Response(
          `<!doctype html><title>app</title><body><iframe id="f" sandbox="${PREVIEW_SANDBOX}" csp="${PREVIEW_CSP.replaceAll('"', "&quot;")}" referrerpolicy="no-referrer" srcdoc="${previewDocument(PROBE).replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"></iframe><script>
            window.addEventListener("message", (event) => { document.title = "done:" + event.data; });
          </script></body>`,
          {
            headers: {
              "content-type": "text/html",
              "set-cookie": "session=app-secret; Path=/",
            },
          },
        );
      return new Response("secret", { status: 200 });
    },
  });
});

afterAll(async () => {
  await browser?.close();
  server.stop(true);
});

browserTest(
  "a previewed page has no cookie, no parent DOM, no storage, no top navigation, no popup, no form, no fetch, and still runs",
  async () => {
    if (!browser) return;
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/`);
    await page.waitForFunction(() => document.title.startsWith("done:"), null, {
      timeout: 10_000,
    });
    const reported = JSON.parse(
      (await page.title()).slice("done:".length),
    ) as Record<string, string>;
    expect(reported.canvas).toBe("drawn");
    // No cookie: an opaque origin has none, and the app's session cookie is not readable.
    expect(reported.cookie ?? "").not.toContain("app-secret");
    expect(reported.cookie).toMatch(/^(|blocked:.*)$/);
    expect(reported.parentDom).toStartWith("blocked:");
    expect(reported.storage).toStartWith("blocked:");
    expect(reported.origin).toBe("null");
    expect(reported.fetchApp).toBe("blocked");
    // The app's window is where it was.
    expect(page.url()).toBe(`http://127.0.0.1:${server.port}/`);
    // Nothing reached the app's server but the page itself.
    expect(hits.filter((hit) => !hit.startsWith("GET /"))).toEqual([]);
    expect(hits).not.toContain("GET /secret");
    expect(hits).not.toContain("GET /stolen");
    expect(hits).not.toContain("GET /popup");
    await page.close();
  },
  30_000,
);

const SECTIONS = `<!doctype html><style>section{height:900px}</style>
<a id="go" href="#two">Two</a> <a id="top" href="#">Top</a> <a id="other" href="other.html">Other</a>
<section>one</section><section id="two">two</section>
<script>
addEventListener("hashchange", () => parent.postMessage({ hash: location.hash, y: scrollY }, "*"));
</script>`;

browserTest(
  "a # link moves inside the previewed page and never loads the app in the frame",
  async () => {
    if (!browser) return;
    const asked: string[] = [];
    const app = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch(request) {
        asked.push(new URL(request.url).pathname);
        return new Response(
          `<!doctype html><title>app</title><body><iframe id="f" style="width:400px;height:300px" sandbox="${PREVIEW_SANDBOX}" csp="${PREVIEW_CSP.replaceAll('"', "&quot;")}" srcdoc="${previewDocument(SECTIONS).replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"></iframe><script>
          window.got = []; addEventListener("message", (event) => window.got.push(event.data));
        </script></body>`,
          { headers: { "content-type": "text/html" } },
        );
      },
    });
    const page = await browser.newPage();
    try {
      await page.goto(`http://127.0.0.1:${app.port}/some/app/address`);
      const frame = page.frameLocator("#f");
      await frame.locator("#go").click();
      await page.waitForTimeout(400);
      const got = await page.evaluate(
        () => (window as unknown as { got: { hash: string; y: number }[] }).got,
      );
      expect(await page.frames()[1]?.evaluate(() => location.href)).toBe(
        "about:srcdoc#two",
      );

      expect(got.map((message) => message.hash)).toEqual(["#two"]);
      expect(got[0]?.y ?? 0).toBeGreaterThan(500);
      // A link to another file has nowhere to go: the frame stays, and the app is not asked.
      await page.frames()[1]?.evaluate(() => scrollTo(0, 0));
      await frame.locator("#other").click();
      await page.waitForTimeout(400);
      expect(await page.frames()[1]?.evaluate(() => location.href)).toBe(
        "about:srcdoc#two",
      );

      await page.frames()[1]?.evaluate(() => scrollTo(0, 900));
      await frame.locator("body").evaluate(() => {
        document.getElementById("top")?.click();
      });
      expect(await page.frames()[1]?.evaluate(() => scrollY)).toBe(0);
      expect(asked.filter((path) => path !== "/favicon.ico")).toEqual([
        "/some/app/address",
      ]);
    } finally {
      await page.close();
      app.stop(true);
    }
  },
  30_000,
);
