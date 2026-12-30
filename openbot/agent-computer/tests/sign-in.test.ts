import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page } from "playwright";
import { parseAriaSnapshot } from "../src/aria-snapshot";
import {
  MASKED_VALUE,
  maskSensitiveValues,
  SECRET_ATTRIBUTE,
  sensitiveRefs,
} from "../src/secret-masking";
import {
  fillSignIn,
  fillSignInCode,
  isPageGone,
  originOfUrl,
  parseSignInCode,
  parseSignInFill,
  withoutTypedAddresses,
} from "../src/sign-in";
import { BROWSER_HOOK_TIMEOUT_MS } from "./browser-hook-timeout";

/**
 * The computer's half of the private sign-in, against a real Chromium and a real login page served
 * on 127.0.0.1: the login is typed by this process, only on the origin it was meant for, and neither
 * the snapshot nor the answer ever shows the password back.
 *
 * The browser half is asked for by name, like `follows-popup.test.ts`: it launches a real Chromium,
 * which the machine running `bun test` is not required to have, so Playwright is imported only then.
 *
 *   cd agent-computer && bunx playwright install chromium
 *   OPENBOT_COMPUTER_BROWSER=1 bun test tests/sign-in.test.ts
 */
const asked = process.env.OPENBOT_COMPUTER_BROWSER === "1";
const PASSWORD = "hunter2-not-for-the-model";
const CODE = "482913";
let browser: Browser;
let server: ReturnType<typeof Bun.serve>;
let origin = "";

const page = (body: string) =>
  new Response(`<!doctype html><html><body>${body}</body></html>`, {
    headers: { "content-type": "text/html" },
  });

beforeAll(async () => {
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === "/login")
        return page(`<form method="post" action="/session">
          <label>Email <input name="email" type="email"></label>
          <label>Password <input name="password" type="password"></label>
          <button>Sign in</button></form>`);
      if (url.pathname === "/session" && request.method === "POST") {
        const form = await request.formData();
        return form.get("password") === PASSWORD &&
          form.get("email") === "a@example.test"
          ? Response.redirect(`${origin}/home`, 303)
          : page(`<p>Wrong password</p><form method="post" action="/session">
              <input name="email" type="email"><input name="password" type="password"></form>`);
      }
      if (url.pathname === "/step-one")
        return page(`<form method="get" action="/step-two">
          <input name="username" autocomplete="username"><button>Next</button></form>`);
      if (url.pathname === "/step-two")
        return page(`<form method="post" action="/session">
          <input name="email" type="email" value="${url.searchParams.get("username") ?? ""}">
          <input name="password" type="password"></form>`);
      // A site that asks for a one-time code only once the password is accepted, the way MFA works.
      if (url.pathname === "/mfa-login")
        return page(`<form method="post" action="/mfa-session">
          <label>Email <input name="email" type="email"></label>
          <label>Password <input name="password" type="password"></label>
          <button>Sign in</button></form>`);
      if (url.pathname === "/mfa-session" && request.method === "POST") {
        const form = await request.formData();
        return form.get("password") === PASSWORD
          ? Response.redirect(`${origin}/mfa-code`, 303)
          : Response.redirect(`${origin}/mfa-login`, 303);
      }
      if (url.pathname === "/mfa-code")
        return page(`<p>We sent a code to your phone.</p>
          <form method="post" action="/mfa-verify">
          <label>Verification code <input name="otp" autocomplete="one-time-code" inputmode="numeric"></label>
          <button>Verify</button></form>`);
      // The same, with the code field drawn as a password input, as some sites do.
      if (url.pathname === "/masked-login")
        return page(`<form method="post" action="/masked-session">
          <input name="email" type="email"><input name="password" type="password">
          <button>Sign in</button></form>`);
      if (url.pathname === "/masked-session" && request.method === "POST")
        return page(`<form method="post" action="/mfa-verify">
          <input name="otp" type="password" autocomplete="one-time-code">
          <button>Verify</button></form>`);
      if (url.pathname === "/mfa-verify" && request.method === "POST") {
        const form = await request.formData();
        return form.get("otp") === CODE
          ? Response.redirect(`${origin}/home`, 303)
          : page(`<p>That code is not right.</p>
              <form method="post" action="/mfa-verify">
              <input name="otp" autocomplete="one-time-code"><button>Verify</button></form>`);
      }
      if (url.pathname === "/home") return page("<h1>Welcome back</h1>");
      return new Response("not found", { status: 404 });
    },
  });
  origin = `http://127.0.0.1:${server.port}`;
  if (!asked) return;
  const { chromium } = await import("playwright");
  browser = await chromium.launch();
}, BROWSER_HOOK_TIMEOUT_MS);

afterAll(async () => {
  await browser?.close();
  server?.stop(true);
}, BROWSER_HOOK_TIMEOUT_MS);

async function open(path: string): Promise<Page> {
  const tab = await browser.newPage();
  await tab.goto(`${origin}${path}`);
  return tab;
}

describe("parsing what the server sends", () => {
  test("refuses a body without an origin or password, and never quotes a value", () => {
    expect(parseSignInFill({ origin: "nope", password: PASSWORD })).toBe(
      "A sign-in names the website's origin.",
    );
    expect(parseSignInFill({ origin, password: "" })).toBe(
      "A sign-in needs a password.",
    );
    expect(
      parseSignInFill({ origin: `${origin}/login`, password: PASSWORD }),
    ).toEqual({
      origin,
      password: PASSWORD,
    });
    expect(originOfUrl("about:blank")).toBe("");
  });

  test("a code is never part of the login, and comes on its own once the site asks", () => {
    // Sent with the password by an older client: dropped, so it can never be typed early.
    expect(parseSignInFill({ origin, password: PASSWORD, code: CODE })).toEqual(
      { origin, password: PASSWORD },
    );
    expect(parseSignInCode({ origin, code: "" })).toBe(
      "A verification code is required.",
    );
    expect(parseSignInCode({ origin: "nope", code: CODE })).toBe(
      "A sign-in names the website's origin.",
    );
    expect(parseSignInCode({ origin: `${origin}/x`, code: CODE })).toEqual({
      origin,
      code: CODE,
    });
  });
});

describe.skipIf(!asked)("typing a login", () => {
  test("fills and submits a one-step form, and reports only the outcome", async () => {
    const tab = await open("/login");
    const result = await fillSignIn(tab, {
      origin,
      username: "a@example.test",
      password: PASSWORD,
    });
    expect(result).toEqual({
      submitted: true,
      passwordFieldVisible: false,
      codeRequested: false,
      url: `${origin}/home`,
    });
    expect(JSON.stringify(result)).not.toContain(PASSWORD);
    await tab.close();
  });

  test("a rejected password leaves a password field showing, which is the failure signal", async () => {
    const tab = await open("/login");
    const result = await fillSignIn(tab, {
      origin,
      username: "a@example.test",
      password: "wrong-one",
    });
    expect(result.submitted).toBe(true);
    expect(result.passwordFieldVisible).toBe(true);
    await tab.close();
  });

  test("follows a two-step login on the same origin", async () => {
    const tab = await open("/step-one");
    const result = await fillSignIn(tab, {
      origin,
      username: "a@example.test",
      password: PASSWORD,
    });
    expect(result).toMatchObject({
      submitted: true,
      passwordFieldVisible: false,
    });
    expect(result.url).toBe(`${origin}/home`);
    await tab.close();
  });

  test("types nothing when the page is on another origin", async () => {
    const tab = await open("/login");
    const result = await fillSignIn(tab, {
      origin: "https://example.com",
      username: "a@example.test",
      password: PASSWORD,
    });
    expect(result.submitted).toBe(false);
    expect(result.error).toContain("not on https://example.com");
    expect(await tab.locator("input[type=password]").inputValue()).toBe("");
    await tab.close();
  });
});

describe.skipIf(!asked)(
  "a site that asks for a code after the password",
  () => {
    test("stops at the code page and says so, then types the code it is given and finishes", async () => {
      const tab = await open("/mfa-login");
      const login = await fillSignIn(tab, {
        origin,
        username: "a@example.test",
        password: PASSWORD,
      });
      // The password went in and the site moved on to ask for a code. Nothing was guessed at it.
      expect(login).toEqual({
        submitted: true,
        passwordFieldVisible: false,
        codeRequested: true,
        url: `${origin}/mfa-code`,
      });
      expect(await tab.locator("input[name=otp]").inputValue()).toBe("");

      const finished = await fillSignInCode(tab, { origin, code: CODE });
      expect(finished).toEqual({
        submitted: true,
        codeFieldVisible: false,
        passwordFieldVisible: false,
        url: `${origin}/home`,
      });
      expect(JSON.stringify([login, finished])).not.toContain(PASSWORD);
      expect(JSON.stringify([login, finished])).not.toContain(CODE);
      await tab.close();
    });

    test("a code field drawn as a password input is the code step, not a refused login", async () => {
      const tab = await open("/masked-login");
      const login = await fillSignIn(tab, {
        origin,
        username: "a@example.test",
        password: PASSWORD,
      });
      expect(login).toMatchObject({
        submitted: true,
        passwordFieldVisible: false,
        codeRequested: true,
      });
      const finished = await fillSignInCode(tab, { origin, code: CODE });
      expect(finished.url).toBe(`${origin}/home`);
      await tab.close();
    });

    test("a code the site refuses leaves its code field showing, which is the failure signal", async () => {
      const tab = await open("/mfa-login");
      await fillSignIn(tab, {
        origin,
        username: "a@example.test",
        password: PASSWORD,
      });
      const refused = await fillSignInCode(tab, { origin, code: "000000" });
      expect(refused).toMatchObject({
        submitted: true,
        codeFieldVisible: true,
      });
      // And the right one still finishes from there.
      const finished = await fillSignInCode(tab, { origin, code: CODE });
      expect(finished).toMatchObject({ codeFieldVisible: false });
      expect(finished.url).toBe(`${origin}/home`);
      await tab.close();
    });

    test("types no code when the page is not asking for one, or is on another origin", async () => {
      const tab = await open("/home");
      expect(await fillSignInCode(tab, { origin, code: CODE })).toMatchObject({
        submitted: false,
        error: "The site is not asking for a verification code any more.",
      });
      const elsewhere = await fillSignInCode(tab, {
        origin: "https://example.com",
        code: CODE,
      });
      expect(elsewhere.submitted).toBe(false);
      expect(elsewhere.error).toContain("not on https://example.com");
      await tab.close();
    });
  },
);

describe.skipIf(!asked)("secrets typed into the page are not read back", () => {
  test("the aria snapshot shows a password's value, and the masked snapshot does not", async () => {
    const tab = await browser.newPage();
    await tab.setContent(`<form>
      <input aria-label="User" value="alice">
      <input aria-label="Password" type="password" value="${PASSWORD}">
      <input aria-label="API token" id="token" value="tok_live_abc123">
    </form>`);
    // Mark the token field the way a supplied secret is marked.
    await tab
      .locator("#token")
      .evaluate(
        (element, attribute) => element.setAttribute(attribute, "true"),
        SECRET_ATTRIBUTE,
      );
    const yaml = await tab.ariaSnapshot({ mode: "ai" });
    // The leak this guards against, confirmed rather than assumed.
    expect(yaml).toContain(PASSWORD);
    const { elements } = parseAriaSnapshot(yaml);
    const masked = maskSensitiveValues(
      elements,
      await sensitiveRefs(tab, elements),
    );
    const text = JSON.stringify(masked);
    expect(text).not.toContain(PASSWORD);
    expect(text).not.toContain("tok_live_abc123");
    expect(text).toContain("alice");
    expect(
      masked.filter((element) => element.value === MASKED_VALUE),
    ).toHaveLength(2);
    await tab.close();
  });
});

/*
 * D474: the page's origin, the field and where the form posts are asked again immediately before each value
 * is typed. Two local servers on 127.0.0.1 are two origins; nothing leaves the machine.
 */
describe("where a login is about to be sent", () => {
  const USERNAME = "a@example.test";
  let site: ReturnType<typeof Bun.serve>;
  let other: ReturnType<typeof Bun.serve>;
  let origin = "";
  let elsewhere = "";
  /** Every body or query either server was sent that holds a value typed by the computer. */
  let received: { server: "site" | "other"; text: string }[] = [];

  const html = (body: string) =>
    new Response(`<!doctype html><html><body>${body}</body></html>`, {
      headers: { "content-type": "text/html" },
    });
  const fields = `<input name="email" type="email"><input name="password" type="password">`;

  async function note(server: "site" | "other", request: Request) {
    const text = `${request.url} ${request.method === "POST" ? await request.text() : ""}`;
    received.push({ server, text });
  }

  function pages(path: string): string | undefined {
    const away = `${elsewhere}/take`;
    switch (path) {
      case "/posts-away":
        return `<form method="post" action="${away}">${fields}<button>Sign in</button></form>`;
      case "/button-posts-away":
        return `<form method="post" action="/done">${fields}<button formaction="${away}">Sign in</button></form>`;
      case "/step-one":
        return `<form method="get" action="/step-two-away"><input name="username" autocomplete="username"><button>Next</button></form>`;
      case "/step-two-away":
        return `<form method="post" action="${away}">${fields}</form>`;
      // The page changes while the first value is being typed, before the second one is.
      case "/action-changes":
        return `<form method="post" action="/done">${fields}<button>Sign in</button></form>
          <script>document.querySelector("[name=email]").addEventListener("input", () => { document.querySelector("form").action = ${JSON.stringify(away)}; });</script>`;
      case "/field-changes":
        return `<form method="post" action="/done">${fields}<button>Sign in</button></form>
          <script>document.querySelector("[name=email]").addEventListener("input", () => { document.querySelector("[name=password]").type = "text"; });</script>`;
      // Changes where it posts only after the password is in.
      case "/changes-after-password":
        return `<form method="post" action="/done">${fields}<button>Sign in</button></form>
          <script>document.querySelector("[name=password]").addEventListener("input", (e) => { if (e.target.value) document.querySelector("form").action = ${JSON.stringify(away)}; });</script>`;
      case "/code-posts-away":
        return `<form method="post" action="${away}"><input name="otp" autocomplete="one-time-code"><button>Verify</button></form>`;
      // These work today and must go on working.
      case "/script-action":
        return `<form action="javascript:void(0)">${fields}<button>Sign in</button></form>
          <script>document.querySelector("form").addEventListener("submit", () => { location.href = "/done"; });</script>`;
      case "/no-action":
        return `<form method="post">${fields}<button>Sign in</button></form>`;
      case "/absolute-same-origin":
        return `<form method="post" action="${origin}/done">${fields}<button>Sign in</button></form>`;
      case "/get-form":
        return `<form method="get" action="/got">${fields}<button>Sign in</button></form>`;
      case "/get-code":
        return `<form method="get" action="/got#seen"><input name="otp" autocomplete="one-time-code"><button>Verify</button></form>`;
      case "/busy-disabled":
      case "/busy-readonly": {
        const lock = path === "/busy-disabled" ? "disabled" : "readOnly";
        return `<form method="post" action="/done">${fields}<button>Sign in</button></form>
          <script>document.querySelector("[name=email]").addEventListener("input", () => {
            const password = document.querySelector("[name=password]");
            password.${lock} = true;
            setTimeout(() => { password.${lock} = false; }, 600);
          });</script>`;
      }
      // Makes the second question fail, for a reason that is neither a page that moved nor a field that went.
      case "/breaks-the-check":
        return `<form method="post" action="/done">${fields}<button>Sign in</button></form>
          <script>document.querySelector("[name=password]").addEventListener("input", (e) => {
            if (e.target.value) window.getComputedStyle = () => { throw new Error("broken"); };
          });</script>`;
      case "/lands/hash":
      case "/lands/page":
      case "/lands/tab":
      case "/lands/user":
        return `<form method="post" action="${path.replace("lands", "redirect")}">${fields}<button>Sign in</button></form>`;
      case "/no-form":
        return `${fields}<script>document.querySelector("[name=password]").addEventListener("keydown", (e) => { if (e.key === "Enter") location.href = "/done"; });</script>`;
      default:
        return undefined;
    }
  }

  beforeAll(async () => {
    other = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        await note("other", request);
        return html("<h1>Elsewhere</h1>");
      },
    });
    site = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const path = new URL(request.url).pathname;
        await note("site", request);
        // A form's POST answered with a redirect to an ordinary address.
        const landing = (
          {
            "/redirect/hash": "/#/",
            "/redirect/page": "/?p=1",
            "/redirect/tab": "/home?tab=a",
            "/redirect/user": "/welcome?user=owner1@example.test",
          } as Record<string, string>
        )[path];
        if (request.method === "POST" && landing)
          return Response.redirect(`${origin}${landing}`, 303);
        return html(pages(path) ?? "<h1>Welcome back</h1>");
      },
    });
    origin = `http://127.0.0.1:${site.port}`;
    elsewhere = `http://127.0.0.1:${other.port}`;
  }, BROWSER_HOOK_TIMEOUT_MS);

  afterAll(async () => {
    site?.stop(true);
    other?.stop(true);
  }, BROWSER_HOOK_TIMEOUT_MS);

  async function open(path: string): Promise<Page> {
    received = [];
    const tab = await browser.newPage();
    await tab.goto(`${origin}${path}`);
    return tab;
  }

  const sent = (server: "site" | "other", value: string) =>
    received.some(
      (entry) =>
        entry.server === server &&
        decodeURIComponent(entry.text).includes(value),
    );

  const login = (tab: Page) =>
    fillSignIn(tab, { origin, username: USERNAME, password: PASSWORD });

  describe.skipIf(!asked)("in a real page", () => {
    for (const path of ["/posts-away", "/button-posts-away"])
      test(`${path}: nothing is typed, and the person is told where it would go`, async () => {
        const tab = await open(path);
        const result = await login(tab);
        expect(result.submitted).toBe(false);
        expect(result.error).toContain(elsewhere);
        expect(await tab.locator("[name=email]").inputValue()).toBe("");
        expect(await tab.locator("[name=password]").inputValue()).toBe("");
        expect(received.some((entry) => entry.server === "other")).toBe(false);
        await tab.close();
      });

    test("a second step that posts to another origin never gets the password", async () => {
      const tab = await open("/step-one");
      const result = await login(tab);
      expect(result.error).toContain(elsewhere);
      expect(await tab.locator("[name=password]").inputValue()).toBe("");
      expect(sent("other", PASSWORD)).toBe(false);
      await tab.close();
    });

    test("on a one-page form the destination is asked again before the password", async () => {
      const tab = await open("/action-changes");
      const result = await login(tab);
      expect(result.error).toContain(elsewhere);
      expect(await tab.locator("[name=password]").inputValue()).toBe("");
      expect(sent("other", PASSWORD)).toBe(false);
      await tab.close();
    });

    test("a password field that stopped being one is not typed into", async () => {
      const tab = await open("/field-changes");
      const result = await login(tab);
      expect(result.submitted).toBe(false);
      expect(await tab.locator("[name=password]").inputValue()).toBe("");
      expect(sent("site", PASSWORD)).toBe(false);
      await tab.close();
    });

    test("a destination changed after typing empties the field and sends nothing", async () => {
      const tab = await open("/changes-after-password");
      const result = await login(tab);
      expect(result.submitted).toBe(false);
      expect(result.error).toContain(elsewhere);
      expect(await tab.locator("[name=password]").inputValue()).toBe("");
      expect(sent("other", PASSWORD)).toBe(false);
      await tab.close();
    });

    test("a verification code is not typed into a form that posts elsewhere", async () => {
      const tab = await open("/code-posts-away");
      const result = await fillSignInCode(tab, { origin, code: CODE });
      expect(result.submitted).toBe(false);
      expect(result.error).toContain(elsewhere);
      expect(await tab.locator("[name=otp]").inputValue()).toBe("");
      await tab.close();
    });

    for (const path of [
      "/script-action",
      "/no-action",
      "/absolute-same-origin",
      "/no-form",
    ])
      test(`${path} still signs in (unchanged behaviour)`, async () => {
        const tab = await open(path);
        const result = await login(tab);
        expect(result.error).toBeUndefined();
        expect(result.submitted).toBe(true);
        expect(result.passwordFieldVisible).toBe(path === "/no-action");
        await tab.close();
      });

    test("what a form puts in the address never comes back from the computer", async () => {
      const secret = "p@ss word&1/x";
      const tab = await open("/get-form");
      const result = await fillSignIn(tab, {
        origin,
        username: USERNAME,
        password: secret,
      });
      expect(result.submitted).toBe(true);
      // The site did get it in its query: that is the case being guarded.
      expect(tab.url()).toContain("password=");
      expect(result.url).toBe(`${origin}/got`);
      await tab.close();

      const code = await open("/get-code");
      const finished = await fillSignInCode(code, { origin, code: CODE });
      expect(finished.url).toBe(`${origin}/got`);
      await code.close();
    });

    /** Two https hosts made up inside the browser: every request is answered here, none leaves. */
    async function between(from: string, to: string) {
      const posted: string[] = [];
      const tab = await browser.newPage();
      await tab.route("**/*", async (route) => {
        const request = route.request();
        if (request.method() === "POST")
          posted.push(`${request.url()} ${request.postData()}`);
        await route.fulfill({
          contentType: "text/html",
          body: request.url().endsWith("/login")
            ? `<form method="post" action="${to}/done">${fields}<button>Sign in</button></form>`
            : "<h1>Welcome back</h1>",
        });
      });
      await tab.goto(`${from}/login`);
      const result = await fillSignIn(tab, {
        origin: from,
        username: USERNAME,
        password: PASSWORD,
        alsoPostsTo: to,
      });
      await tab.close();
      return { result, posted };
    }

    for (const [from, to] of [
      ["https://example.test", "https://www.example.test"],
      ["https://www.example.test", "https://example.test"],
    ] as const)
      test(`a form on ${from} posting to ${to} is filled in`, async () => {
        const { result, posted } = await between(from, to);
        expect(result.error).toBeUndefined();
        expect(result.submitted).toBe(true);
        expect(posted).toHaveLength(1);
      });

    for (const [from, to] of [
      ["https://example.test", "https://login.example.test"],
      ["https://example.test", "https://wwwexample.test"],
      ["https://example.test", "http://www.example.test"],
      ["https://example.test", "https://www.example.test:8443"],
    ] as const)
      test(`a form on ${from} posting to ${to} is not, whatever it was told`, async () => {
        const { result, posted } = await between(from, to);
        expect(result.submitted).toBe(false);
        expect(result.error).toContain("take over the browser");
        expect(posted).toEqual([]);
      });

    /** A page whose form has this action, served at a made-up https host: no request leaves the browser. */
    async function withAction(action: string) {
      const host = "https://example.test";
      const tab = await browser.newPage();
      await tab.route("**/*", (route) =>
        route.fulfill({ contentType: "text/html", body: "<h1>ok</h1>" }),
      );
      await tab.goto(`${host}/login`);
      // Set as an attribute, so the spelling reaches the computer as written. The script keeps the page.
      await tab.setContent(`<form>${fields}<button>Sign in</button></form>`);
      await tab.evaluate((value) => {
        const form = document.querySelector("form") as HTMLFormElement;
        form.setAttribute("action", value);
        form.addEventListener("submit", (event) => event.preventDefault());
      }, action);
      const result = await fillSignIn(tab, {
        origin: host,
        username: USERNAME,
        password: PASSWORD,
      });
      const typed = await tab.locator("[name=password]").inputValue();
      await tab.close();
      return { result, typed };
    }

    for (const [action, scheme] of [
      ["data:text/html,taken", "data:"],
      ["DaTa:text/html,taken", "data:"],
      ["  data:text/html,taken  ", "data:"],
      ["vbscript:msgbox(1)", "vbscript:"],
      [" VBScript:msgbox(1)", "vbscript:"],
      ["blob:https://example.test/1234", "blob:"],
      ["BLOB:https://example.test/1234", "blob:"],
      ["about:blank", "about:"],
      ["\tAbout:blank", "about:"],
      ["mailto:someone@example.test", "mailto:"],
    ] as const)
      test(`a form whose action is ${JSON.stringify(action)} is not filled in`, async () => {
        const { result, typed } = await withAction(action);
        expect(result.submitted).toBe(false);
        expect(result.error).toContain(`"${scheme}" address`);
        expect(typed).toBe("");
      });

    for (const action of [
      "javascript:void(0)",
      "  JaVaScRiPt:void(0)",
      "HTTPS://EXAMPLE.TEST/session",
    ])
      test(`a form whose action is ${JSON.stringify(action)} is filled in (unchanged behaviour)`, async () => {
        const { result, typed } = await withAction(action);
        expect(result.error).toBeUndefined();
        expect(typed).toBe(PASSWORD);
      });

    for (const path of ["/busy-disabled", "/busy-readonly"])
      test(`${path}: a field locked for a moment is waited for, as before`, async () => {
        const tab = await open(path);
        const result = await login(tab);
        expect(result.error).toBeUndefined();
        expect(result.submitted).toBe(true);
        expect(sent("site", PASSWORD)).toBe(true);
        await tab.close();
      });

    test("what was typed and then refused is said to be cleared, not to have been left out", async () => {
      const tab = await open("/changes-after-password");
      const result = await login(tab);
      expect(result.error).toContain("cleared and not sent");
      expect(result.error).not.toContain("was not filled in");
      await tab.close();
    });

    test("a second check that fails for another reason stops the send", async () => {
      const tab = await open("/breaks-the-check");
      const result = await login(tab);
      expect(result.submitted).toBe(false);
      expect(result.error).toContain("cleared and not sent");
      expect(await tab.locator("[name=password]").inputValue()).toBe("");
      expect(sent("site", PASSWORD)).toBe(false);
      await tab.close();
    });

    test("only a page that moved or a field that went lets the second check pass", async () => {
      // Playwright's own words for both, asked of a real browser.
      const tab = await open("/no-action");
      const field = await tab.locator("[name=password]").elementHandle();
      await tab.goto(`${origin}/done`);
      const moved = await field?.evaluate(() => 1).catch((error) => error);
      expect(isPageGone(moved)).toBe(true);
      for (const other of [new Error("broken"), "no", undefined])
        expect(isPageGone(other)).toBe(false);
      await tab.close();
    });

    test("after a sign-in the address that holds a typed value is cut wherever it is written", async () => {
      const secret = "p@ss word&1/x";
      const tab = await open("/get-form");
      await fillSignIn(tab, { origin, username: USERNAME, password: secret });
      const full = new URL(tab.url());
      const answer = withoutTypedAddresses(
        JSON.stringify({
          url: tab.url(),
          elements: [{ link: `${full.pathname}${full.search}` }],
        }),
      );
      expect(JSON.parse(answer)).toEqual({
        url: `${origin}/got`,
        elements: [{ link: "/got" }],
      });
      // An address the sign-in did not land on keeps its query.
      const other = JSON.stringify({ url: `${origin}/search?q=chairs` });
      expect(withoutTypedAddresses(other)).toBe(other);
      await tab.close();
    });

    /** Sign in on a page whose POST redirects, so the address it lands on is the site's own choice. */
    async function landedOn(path: string, username = USERNAME) {
      const tab = await open(path);
      await fillSignIn(tab, { origin, username, password: PASSWORD });
      const url = tab.url();
      await tab.close();
      return url;
    }
    const unchanged = (value: unknown) => {
      const body = JSON.stringify(value);
      expect(withoutTypedAddresses(body)).toBe(body);
    };

    test("an ordinary address a POST redirects to is not remembered", async () => {
      expect(await landedOn("/lands/hash")).toBe(`${origin}/#/`);
      unchanged({ url: "https://docs.example.org/#/guide/install" });
      unchanged({ content: "router: /#/admin\n" });
      unchanged({ url: `${origin}/#/` });

      expect(await landedOn("/lands/page")).toBe(`${origin}/?p=1`);
      unchanged({ url: "https://news.example.org/?p=1234" });
      unchanged({ text: "GET /?p=17&x=2" });
      unchanged({ url: `${origin}/?p=1` });

      expect(await landedOn("/lands/tab")).toBe(`${origin}/home?tab=a`);
      unchanged({ url: `${origin}/home?tab=all` });
      unchanged({ url: `${origin}/home?tab=a` });
    });

    test("an address that does hold a typed value is cut only whole", async () => {
      expect(await landedOn("/lands/user", "owner1@example.test")).toBe(
        `${origin}/welcome?user=owner1@example.test`,
      );
      unchanged({ url: `${origin}/welcome?user=owner1@example.tests` });
      unchanged({ url: `${origin}/welcome?user=owner1@example.test&x=2` });
      unchanged({
        url: "https://docs.example.org/welcome?user=owner1@example.test",
      });
      unchanged({ text: "see/welcome?user=owner1@example.test" });
      const cut = (value: string) =>
        JSON.parse(withoutTypedAddresses(JSON.stringify(value))) as string;
      expect(cut(`${origin}/welcome?user=owner1@example.test`)).toBe(
        `${origin}/welcome`,
      );
      expect(cut(`at ${origin}/welcome?user=owner1@example.test\nnext`)).toBe(
        `at ${origin}/welcome\nnext`,
      );
      expect(cut('<a href="/welcome?user=owner1@example.test">')).toBe(
        '<a href="/welcome">',
      );
      expect(cut("/welcome?user=owner1@example.test ")).toBe("/welcome ");
    });

    test("every answer about a page passes through that cut, and a file's or a command's own words do not", () => {
      const index = readFileSync(
        join(import.meta.dir, "../src/index.ts"),
        "utf8",
      );
      const part = (from: string, to: string) =>
        index.slice(
          index.indexOf(from),
          index.indexOf(to, index.indexOf(from)),
        );
      expect(part("function json(body", "\n}\n")).toContain(
        "withoutTypedAddresses(",
      );
      expect(part("function verbatim(body", "\n}\n")).not.toContain(
        "withoutTypedAddresses",
      );
      expect(
        part('url.pathname === "/files/read"', "fileStatus(error)"),
      ).toContain("return verbatim(await workspace.read(");
      expect(part('url.pathname === "/exec"', "shell.run")).toContain(
        "return verbatim(",
      );
    });
  });
});
