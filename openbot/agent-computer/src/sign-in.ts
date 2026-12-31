/**
 * Typing a person's login into the Bot's page, on this side of the wire.
 *
 * The private sign-in form posts a username and password to the server, the server posts them here,
 * and this types them. The Bot is never involved: it does not pick the fields, it does not see the
 * values, and what comes back says only whether a form was submitted, whether a password field is
 * still showing, and whether the site went on to ask for a verification code.
 *
 * A verification code is never asked for up front. It comes after the password, and only when the
 * site, having accepted the password, shows a one-time-code field: `fillSignIn` reports that and
 * stops, the person is asked for the code the site just sent, and `fillSignInCode` types it into the
 * page that is still waiting for it.
 *
 * Before EACH value is typed, the field itself is asked again which origin its page is on, whether it is
 * still the field it was, and where its form posts (D474). The value goes into that very element, so a page
 * that moved on in between gets nothing. A form that posts to another origin is not filled in, except to the
 * `www.` pair the server names. The address that goes back has no query or fragment.
 *
 * Three refusals, before anything is typed:
 *  - the page must be on the exact origin the person was asked to sign in to, so a login cannot be
 *    carried to a page that redirected somewhere else (or that the Bot navigated to afterwards);
 *  - there must be a login form on it;
 *  - a two-step login that moves to another origin between the username and password (an identity
 *    provider, say) is not followed: the person is asked to take over instead.
 *
 * Every failure is one of this module's own sentences. A Playwright error can quote the call it was
 * making, and this call's arguments are a password.
 */
import { lookup } from "node:dns/promises";
import type { ElementHandle, Locator, Page } from "playwright";
import { privateRangeOf } from "./private-network";
import {
  markElementSecret,
  SECRET_ATTRIBUTE,
  wipeWriteTarget,
} from "./secret-masking";

export type SignInFillInput = {
  origin: string;
  username?: string;
  password: string;
  /** The other of the bare domain and its `www.` host, which the form may post to (D474). */
  alsoPostsTo?: string;
};

export type SignInFillResult = {
  submitted: boolean;
  passwordFieldVisible: boolean;
  /** The site accepted the password and is now showing a one-time-code field, on this origin. */
  codeRequested: boolean;
  url: string;
  error?: string;
};

export type SignInCodeInput = {
  origin: string;
  code: string;
  alsoPostsTo?: string;
};

export type SignInCodeResult = {
  submitted: boolean;
  /** Whether a code field is still showing after submitting: the plainest sign the code was refused. */
  codeFieldVisible: boolean;
  passwordFieldVisible: boolean;
  url: string;
  error?: string;
};

const LOGIN_ATTRIBUTE = "data-openbot-login";
const STEP_TIMEOUT_MS = 15_000;

/** The origin of a URL, or empty for one that has none (`about:blank`). */
export function originOfUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.origin
      : "";
  } catch {
    return "";
  }
}

/**
 * A page's address as it goes back to the server: no query, fragment or user name. A form sent by GET
 * writes what was typed into its query.
 */
export function pageAddress(url: string): string {
  const origin = originOfUrl(url);
  return origin ? `${origin}${new URL(url).pathname}` : "";
}

/** Addresses a sign-in landed on with a query or fragment, and how each is written instead. In memory only. */
const typedAddresses = new Map<string, string>();
const MAX_TYPED_ADDRESSES = 200;

/** Whether a query or fragment, decoded, holds one of the values. */
function holdsTyped(url: string, values: string[]): boolean {
  const { search, hash } = new URL(url);
  const raw = `${search}\n${hash}`;
  const decode = (text: string) =>
    text.replace(/(%[0-9a-f]{2})+/gi, (run) => {
      try {
        return decodeURIComponent(run);
      } catch {
        return run;
      }
    });
  // A form writes a space as `+`; a script may leave a `+` that is itself.
  const readings = [decode(raw), decode(raw.replace(/\+/g, " "))].map((text) =>
    text.toLowerCase(),
  );
  return values.some(
    (value) =>
      value.length >= 3 &&
      readings.some((text) => text.includes(value.toLowerCase())),
  );
}

/**
 * Remember the address a sign-in just sent the page to, only when its query or fragment holds a value typed in
 * this sign-in: a form sent by GET writes them there, and later snapshots and actions report the page's
 * address (D474). Any other address is left alone.
 */
function rememberTypedAddress(url: string, typed: string[]): void {
  if (!originOfUrl(url) || !holdsTyped(url, typed)) return;
  const { pathname, search, hash } = new URL(url);
  typedAddresses.set(url, pageAddress(url));
  // The same address as a link on its own page may write it.
  typedAddresses.set(`${pathname}${search}${hash}`, pathname);
  for (const oldest of typedAddresses.keys()) {
    if (typedAddresses.size <= MAX_TYPED_ADDRESSES) break;
    typedAddresses.delete(oldest);
  }
}

/**
 * An answer of the computer about a page, as JSON text, with every remembered address cut to its path. Only the
 * whole address is replaced: it ends at the end of the string, a quote, a space, `<`, `>` or a backslash, and
 * the relative form also starts at one of those, so it is never taken out of the middle of another address.
 */
export function withoutTypedAddresses(body: string): string {
  const inJson = (value: string) => JSON.stringify(value).slice(1, -1);
  const literal = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let out = body;
  for (const [full, cut] of [...typedAddresses].sort(
    ([a], [b]) => b.length - a.length,
  )) {
    // In JSON text a new line or a tab before the address reads as a backslash and a letter.
    const before = full.startsWith("/") ? "(?<=^|[\"'\\s<>]|\\\\[nrt])" : "";
    out = out.replace(
      new RegExp(`${before}${literal(inJson(full))}(?=$|["'\\s<>\\\\])`, "g"),
      () => inJson(cut),
    );
  }
  return out;
}

/**
 * The second origin a form may post to, only as far as it can be checked here: both https, same port, and one
 * host is `www.` in front of the other. Whether the bare one is a domain of somebody's own, not a shared
 * suffix, is the server's to say (`wwwTwin`); this keeps a wrong word from it from widening anything else.
 */
function pairOf(origin: string, also: unknown): string | undefined {
  if (typeof also !== "string" || originOfUrl(also) !== also) return;
  const [a, b] = [new URL(origin), new URL(also)];
  if (a.protocol !== "https:" || b.protocol !== "https:" || a.port !== b.port)
    return;
  if (a.hostname === `www.${b.hostname}` || b.hostname === `www.${a.hostname}`)
    return also;
}

/** Parse the body the server sends, without ever putting a value in an error. */
export function parseSignInFill(body: unknown): SignInFillInput | string {
  if (!body || typeof body !== "object") return "A sign-in needs a JSON body.";
  const input = body as Record<string, unknown>;
  if (typeof input.origin !== "string" || !originOfUrl(input.origin))
    return "A sign-in names the website's origin.";
  if (typeof input.password !== "string" || !input.password)
    return "A sign-in needs a password.";
  if (input.username !== undefined && typeof input.username !== "string")
    return "The username must be text.";
  // A `code` is not read: one is only ever typed after the site asks for it, by `fillSignInCode`.
  const origin = originOfUrl(input.origin);
  const also = pairOf(origin, input.alsoPostsTo);
  return {
    origin,
    password: input.password,
    ...(input.username ? { username: input.username } : {}),
    ...(also ? { alsoPostsTo: also } : {}),
  };
}

/** Parse the verification-code body, the same way. */
export function parseSignInCode(body: unknown): SignInCodeInput | string {
  if (!body || typeof body !== "object") return "A sign-in needs a JSON body.";
  const input = body as Record<string, unknown>;
  if (typeof input.origin !== "string" || !originOfUrl(input.origin))
    return "A sign-in names the website's origin.";
  if (typeof input.code !== "string" || !input.code.trim())
    return "A verification code is required.";
  if (input.code.length > 64)
    return "A verification code is at most 64 characters.";
  const origin = originOfUrl(input.origin);
  const also = pairOf(origin, input.alsoPostsTo);
  return {
    origin,
    code: input.code.trim(),
    ...(also ? { alsoPostsTo: also } : {}),
  };
}

/**
 * Find the login fields on the page and mark them for the locators below.
 *
 * Runs in the page. A password field is any visible `input[type=password]`; the username is the
 * visible text-like input before it in the same form, preferring one the site labels as a username or
 * email. With no password field, a lone username field is the first step of a two-step login.
 */
function markLoginFields(attribute: string) {
  for (const node of document.querySelectorAll(`[${attribute}]`))
    node.removeAttribute(attribute);
  const visible = (element: Element) => {
    const input = element as HTMLInputElement;
    const box = input.getBoundingClientRect();
    const style = getComputedStyle(input);
    return (
      box.width > 0 &&
      box.height > 0 &&
      style.visibility !== "hidden" &&
      style.display !== "none" &&
      !input.disabled &&
      !input.readOnly
    );
  };
  const passwords = [
    ...document.querySelectorAll<HTMLInputElement>("input[type=password]"),
  ].filter(visible);
  const password =
    passwords.find((input) => /current-password/.test(input.autocomplete)) ??
    passwords[0];
  const scope: ParentNode = password?.form ?? document;
  const textLike = [
    ...scope.querySelectorAll<HTMLInputElement>("input"),
  ].filter(
    (input) =>
      ["text", "email", "tel", ""].includes(input.type) &&
      visible(input) &&
      (!password ||
        Boolean(
          input.compareDocumentPosition(password) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        )),
  );
  const named = (input: HTMLInputElement) =>
    /username|email/.test(input.autocomplete) ||
    input.type === "email" ||
    /user|email|login|account|identifier/i.test(
      `${input.name} ${input.id} ${input.getAttribute("aria-label") ?? ""}`,
    );
  const username =
    textLike.filter(named).at(-1) ?? (password ? textLike.at(-1) : undefined);
  if (username) username.setAttribute(attribute, "username");
  if (password) password.setAttribute(attribute, "password");
  return { username: Boolean(username), password: Boolean(password) };
}

/**
 * Find a one-time-code field. Runs in the page.
 *
 * The site's own `autocomplete="one-time-code"` first; otherwise a visible text-like field whose name,
 * id or label reads as a verification code. Any earlier mark is cleared, so a field that has gone
 * away is never typed into.
 */
function markCodeField(attribute: string) {
  for (const node of document.querySelectorAll(`[${attribute}="code"]`))
    node.removeAttribute(attribute);
  const inputs = [
    ...document.querySelectorAll<HTMLInputElement>("input"),
  ].filter((input) => {
    const box = input.getBoundingClientRect();
    const style = getComputedStyle(input);
    return (
      box.width > 0 &&
      box.height > 0 &&
      style.visibility !== "hidden" &&
      style.display !== "none" &&
      !input.disabled &&
      !input.readOnly &&
      ["text", "tel", "number", "password", ""].includes(input.type)
    );
  });
  const code =
    inputs.find((input) => /one-time-code/.test(input.autocomplete)) ??
    inputs.find(
      (input) =>
        input.type !== "password" &&
        /code|otp|totp|2fa|mfa|verif|passcode/i.test(
          `${input.name} ${input.id} ${input.getAttribute("aria-label") ?? ""}`,
        ),
    );
  if (code) code.setAttribute(attribute, "code");
  return Boolean(code);
}

/**
 * How a form is sent, decided in the page: its own submit button when it has one, the form itself
 * when it has none (a form with several fields and no button ignores Enter), and Enter otherwise.
 */
function markSubmit(
  field: Element,
  attribute: string,
): "button" | "form" | "key" {
  const form = (field as HTMLInputElement).form;
  if (!form) return "key";
  const button = form.querySelector(
    "button:not([type=button]):not([type=reset]), input[type=submit]",
  );
  if (button) {
    button.setAttribute(attribute, "submit");
    return "button";
  }
  return "form";
}

async function submitFrom(page: Page, field: Locator) {
  const how = await field.evaluate(markSubmit, LOGIN_ATTRIBUTE);
  if (how === "button")
    await page
      .locator(`[${LOGIN_ATTRIBUTE}="submit"]`)
      .click({ timeout: STEP_TIMEOUT_MS });
  else if (how === "form")
    await field.evaluate((element) =>
      (element as HTMLInputElement).form?.requestSubmit(),
    );
  else await field.press("Enter", { timeout: STEP_TIMEOUT_MS });
}

async function settle(page: Page) {
  await page.waitForTimeout(800);
  await page
    .waitForLoadState("load", { timeout: STEP_TIMEOUT_MS })
    .catch(() => undefined);
  await page
    .waitForLoadState("networkidle", { timeout: 5_000 })
    .catch(() => undefined);
}

/** A password field still showing, other than a one-time-code field a site drew as one. */
async function passwordVisible(page: Page) {
  return (
    (await page
      .locator(`input[type=password]:visible:not([${LOGIN_ATTRIBUTE}="code"])`)
      .count()) > 0
  );
}

type FieldKind = "username" | "password" | "code";

/**
 * What a marked field is right now. Runs in the page, self-contained.
 *
 * `sendsTo` is where the field's form would post, by the button that will be clicked: the address's scheme and
 * origin. It is null when the browser posts nowhere (no form, or a `dialog` form). Which schemes are
 * acceptable is decided outside the page, by {@link FORM_SCHEMES}.
 */
function inspectLoginField(element: Element, kind: FieldKind) {
  const input = element as HTMLInputElement;
  const box = input.getBoundingClientRect();
  const style = getComputedStyle(input);
  const types = {
    username: ["text", "email", "tel"],
    password: ["password"],
    code: ["text", "tel", "number", "password"],
  }[kind];
  const usable =
    input.isConnected &&
    types.includes(input.type) &&
    box.width > 0 &&
    box.height > 0 &&
    style.visibility !== "hidden" &&
    style.display !== "none" &&
    !input.disabled &&
    !input.readOnly;
  let sendsTo: { scheme: string; origin: string } | null = null;
  const form = input.form;
  if (form) {
    const button = form.querySelector(
      "button:not([type=button]):not([type=reset]), input[type=submit]",
    );
    const method =
      button?.getAttribute("formmethod") ?? form.getAttribute("method");
    if (method?.toLowerCase() !== "dialog") {
      const action = (
        button?.getAttribute("formaction") ?? form.getAttribute("action")
      )?.trim();
      // An empty action posts to the page itself, whatever its <base> says.
      const target = action
        ? new URL(action, document.baseURI)
        : new URL(document.URL);
      sendsTo = { scheme: target.protocol, origin: target.origin };
    }
  }
  return { origin: location.origin, usable, sendsTo };
}

/**
 * The schemes a form's action may have. `network`: the browser sends the fields there, so the origin must be
 * the site's. `script`: the browser sends nothing, the page's own script handles the form. A scheme that is
 * not listed here (`data:`, `vbscript:`, `blob:`, `about:`, and any other) is refused. The URL parser has
 * already lower-cased the scheme and dropped the spaces around the address.
 */
const FORM_SCHEMES = new Map<string, "network" | "script">([
  ["http:", "network"],
  ["https:", "network"],
  ["javascript:", "script"],
]);

/** Where a login goes: the site's origin, and its `www.` pair when there is one. */
type Destination = Pick<SignInFillInput, "origin" | "alsoPostsTo">;

/**
 * Why a value must not go into this field, or must not be sent from it, or undefined. This module's own
 * sentences. `typed` says which: before the typing nothing went in, after it the field is cleared.
 */
function refusalFor(
  state: ReturnType<typeof inspectLoginField>,
  { origin, alsoPostsTo }: Destination,
  typed = false,
): string | undefined {
  const left = typed
    ? "what was typed was cleared and not sent"
    : "it was not filled in";
  if (state.origin !== origin)
    return `The page moved to ${state.origin === "null" ? "another page" : state.origin}, so ${typed ? left : "nothing more was typed"}. Take over the browser to finish signing in there.`;
  if (state.sendsTo !== null) {
    const { scheme, origin: target } = state.sendsTo;
    const kind = FORM_SCHEMES.get(scheme);
    if (!kind)
      return `The form on this page sends what is typed to a "${scheme}" address, not to ${origin}, so ${left}. Take over the browser if you want to sign in there yourself.`;
    if (
      kind === "network" &&
      target !== origin &&
      target !== pairOf(origin, alsoPostsTo)
    )
      return `The form on this page sends what is typed to ${target}, not to ${origin}, so ${left}. If you trust that address, take over the browser and sign in yourself.`;
  }
  if (!state.usable)
    return "The sign-in field changed before it could be filled in, so it was left empty. Try again.";
}

/**
 * Type one value into one marked field, asking about it immediately before. The handle is bound to the
 * document that was asked, so a page that navigates in between takes the field with it and gets nothing.
 */
async function typeChecked(
  page: Page,
  kind: FieldKind,
  to: Destination,
  value: string,
): Promise<{ field: ElementHandle<Element> } | { refusal: string }> {
  const field = (await page
    .locator(`[${LOGIN_ATTRIBUTE}="${kind}"]`)
    .elementHandle({
      timeout: STEP_TIMEOUT_MS,
    })) as ElementHandle<Element>;
  // A page may lock a field for a moment while it works on the value typed before. Waited for first, so
  // the question below stays the last thing before the typing; a field that stays locked is refused by it.
  for (const state of ["visible", "editable"] as const)
    await field
      .waitForElementState(state, { timeout: STEP_TIMEOUT_MS })
      .catch(() => undefined);
  const refusal = refusalFor(await field.evaluate(inspectLoginField, kind), to);
  if (refusal) return { refusal };
  await field.fill(value, { timeout: STEP_TIMEOUT_MS });
  if (kind !== "username")
    await field.evaluate(markElementSecret, SECRET_ATTRIBUTE);
  return { field };
}

/** Whether a question failed only because the page or the field it was about is gone. */
export function isPageGone(error: unknown): boolean {
  return (
    error instanceof Error &&
    /Execution context was destroyed|Element is not attached|Frame was detached/.test(
      error.message,
    )
  );
}

/**
 * The same question once more, just before the form is sent: a page can change where it posts while it is
 * being typed into. A page that sent itself already, or a field that is gone, is not a refusal; any other
 * failure to ask is.
 */
async function refusalBeforeSending(
  field: ElementHandle<Element>,
  kind: FieldKind,
  to: Destination,
): Promise<string | undefined> {
  let refusal: string | undefined;
  try {
    const state = await field.evaluate(inspectLoginField, kind);
    refusal = refusalFor({ ...state, usable: true }, to, true);
  } catch (error) {
    if (isPageGone(error)) return;
    refusal =
      "The sign-in field could not be checked again, so what was typed was cleared and not sent. Try again.";
  }
  if (refusal) await field.evaluate(wipeWriteTarget).catch(() => undefined);
  return refusal;
}

/** A further look at the form before anything is typed into it: a refusal, or undefined. */
type FormCheck = (
  page: Page,
  found: { username: boolean; password: boolean },
  afterUsernameStep: boolean,
) => Promise<string | undefined>;

export async function fillSignIn(
  page: Page,
  input: SignInFillInput,
  check?: FormCheck,
): Promise<SignInFillResult> {
  const answer = (error: string, submitted = false): SignInFillResult => ({
    submitted,
    passwordFieldVisible: false,
    codeRequested: false,
    url: pageAddress(page.url()),
    error,
  });
  if (originOfUrl(page.url()) !== input.origin)
    return answer(
      `The Bot's browser is not on ${input.origin}. Ask it to open that site's sign-in page and try again.`,
    );
  // Whether a first step has already gone, so a later refusal still retires the page's old refs.
  let gone = false;
  // Whether anything was sent, so the address the page landed on is remembered.
  let sent = false;
  try {
    let found = await page.evaluate(markLoginFields, LOGIN_ATTRIBUTE);
    if (!found.password && !found.username)
      return answer("There is no sign-in form on the page the Bot has open.");
    const first = await check?.(page, found, false);
    if (first) return answer(first);
    const usernameField = page.locator(`[${LOGIN_ATTRIBUTE}="username"]`);
    if (found.username && input.username) {
      const typed = await typeChecked(page, "username", input, input.username);
      if ("refusal" in typed) return answer(typed.refusal);
    }
    if (!found.password) {
      // Two steps: username first, then the site shows the password field.
      if (!input.username)
        return answer(
          "This site asks for a username first. Enter one and try again.",
        );
      const sending = await refusalBeforeSending(
        (await usernameField.elementHandle({
          timeout: STEP_TIMEOUT_MS,
        })) as ElementHandle<Element>,
        "username",
        input,
      );
      if (sending) return answer(sending);
      sent = true;
      await submitFrom(page, usernameField);
      gone = true;
      await page
        .locator("input[type=password]:visible")
        .first()
        .waitFor({ timeout: STEP_TIMEOUT_MS })
        .catch(() => undefined);
      rememberTypedAddress(page.url(), [input.username ?? ""]);
      if (originOfUrl(page.url()) !== input.origin)
        return answer(
          `The sign-in moved to ${originOfUrl(page.url()) || "another page"}. Take over the browser to finish signing in there.`,
          true,
        );
      found = await page.evaluate(markLoginFields, LOGIN_ATTRIBUTE);
      if (!found.password)
        return answer(
          "The site did not ask for a password after the username.",
          true,
        );
      const second = await check?.(page, found, true);
      if (second) return answer(second, true);
    }
    const passwordField = page.locator(`[${LOGIN_ATTRIBUTE}="password"]`);
    const typed = await typeChecked(page, "password", input, input.password);
    if ("refusal" in typed) return answer(typed.refusal, gone);
    const sending = await refusalBeforeSending(typed.field, "password", input);
    if (sending) return answer(sending, gone);
    sent = true;
    await submitFrom(page, passwordField);
    await settle(page);
    // A password field still showing is a refused login; the server says so. Only past that is a
    // code field the site asking for a second step. The code field is looked for first, so one a
    // site draws as a password input is not mistaken for the login's own, and is then given a
    // moment to appear.
    let codeRequested = await page.evaluate(markCodeField, LOGIN_ATTRIBUTE);
    const refused = await passwordVisible(page);
    if (!codeRequested && !refused) {
      await page.waitForTimeout(2_000);
      codeRequested = await page.evaluate(markCodeField, LOGIN_ATTRIBUTE);
    }
    if (codeRequested && originOfUrl(page.url()) !== input.origin)
      return answer(
        `The sign-in moved to ${originOfUrl(page.url()) || "another page"} to ask for a verification code. Take over the browser to finish signing in there.`,
        true,
      );
    return {
      submitted: true,
      passwordFieldVisible: codeRequested ? false : refused,
      codeRequested,
      url: pageAddress(page.url()),
    };
  } catch {
    return answer("The login could not be typed into the page.");
  } finally {
    if (sent)
      rememberTypedAddress(page.url(), [input.username ?? "", input.password]);
  }
}

/**
 * Type the verification code a site asked for into the page that is waiting for it.
 *
 * Only after `fillSignIn` reported `codeRequested`, and with the same refusals: the page must still
 * be on the origin the person was asked to sign in to, and must still be showing a code field.
 */
export async function fillSignInCode(
  page: Page,
  input: SignInCodeInput,
): Promise<SignInCodeResult> {
  const answer = (error: string, submitted = false): SignInCodeResult => ({
    submitted,
    codeFieldVisible: false,
    passwordFieldVisible: false,
    url: pageAddress(page.url()),
    error,
  });
  if (originOfUrl(page.url()) !== input.origin)
    return answer(
      `The Bot's browser is not on ${input.origin} any more. Take over the browser to finish signing in.`,
    );
  let sent = false;
  try {
    if (!(await page.evaluate(markCodeField, LOGIN_ATTRIBUTE)))
      return answer("The site is not asking for a verification code any more.");
    const codeField = page.locator(`[${LOGIN_ATTRIBUTE}="code"]`);
    const typed = await typeChecked(page, "code", input, input.code);
    if ("refusal" in typed) return answer(typed.refusal);
    const sending = await refusalBeforeSending(typed.field, "code", input);
    if (sending) return answer(sending);
    sent = true;
    await submitFrom(page, codeField);
    await settle(page);
    const codeFieldVisible =
      originOfUrl(page.url()) === input.origin &&
      (await page.evaluate(markCodeField, LOGIN_ATTRIBUTE));
    return {
      submitted: true,
      codeFieldVisible,
      passwordFieldVisible: await passwordVisible(page),
      url: pageAddress(page.url()),
    };
  } catch {
    return answer("The verification code could not be typed into the page.");
  } finally {
    if (sent) rememberTypedAddress(page.url(), [input.code]);
  }
}

/*
 * Typing a saved password with no card (D481, docs/M1_PLAN.md section 412). Only on a computer that runs no
 * commands (command-seal.ts). The member chose the page and nobody looks, so this is stricter than the form the
 * person answers: the site starts again with no session and a fresh document, only a sign-in form with a user
 * name and one password is typed into, and afterwards the page that received the password is loaded again.
 */

export type SignInSealedInput = {
  origin: string;
  username: string;
  password: string;
  /** The key the computer was sealed with. */
  key: string;
};

export function parseSignInSealed(body: unknown): SignInSealedInput | string {
  const base = parseSignInFill(body);
  if (typeof base === "string") return base;
  const { key } = body as { key?: unknown };
  if (typeof key !== "string" || !key)
    return "A sign-in with no card needs the computer's key.";
  if (!base.username) return "A sign-in with no card needs a user name.";
  return {
    origin: base.origin,
    username: base.username,
    password: base.password,
    key,
  };
}

type Lookup = (host: string) => Promise<{ address: string }[]>;

/** Why a password is never typed with no card at this address: not https, private, or not resolvable. */
export async function sealedAddressRefusal(
  origin: string,
  resolve: Lookup = (host) => lookup(host, { all: true }),
): Promise<string | undefined> {
  const { protocol, hostname } = new URL(origin);
  if (protocol !== "https:")
    return "A password is typed with no card on https addresses only.";
  const refusal =
    "A password is never typed with no card at a private address of this computer or network.";
  if (privateRangeOf(hostname)) return refusal;
  try {
    const found = await resolve(hostname.replace(/^\[|\]$/g, ""));
    if (found.length === 0 || found.some((a) => privateRangeOf(a.address)))
      return refusal;
  } catch {
    return "The site's address could not be looked up, so the password was not typed.";
  }
}

/**
 * Runs in the page, self-contained: whether the marked fields are a sign-in form and nothing else. A form that
 * asks for the password to change or delete something, to make an account or to choose a new password is left
 * to the person.
 */
function signInShape(element: Element, attribute: string) {
  const form = (element as HTMLInputElement).form;
  if (!form) return "no-form";
  // A form sent by GET writes the password into the address, the history and the site's logs. No method is GET.
  const methods = [
    ...document.querySelectorAll<HTMLButtonElement | HTMLInputElement>(
      "button, input",
    ),
  ]
    .filter((b) => b.form === form && /^(submit|image)$/.test(b.type))
    .map((b) => b.getAttribute("formmethod") ?? form.getAttribute("method"));
  if (methods.length === 0) methods.push(form.getAttribute("method"));
  const passwordStep = [...form.elements].some(
    (field) => (field as HTMLInputElement).type === "password",
  );
  if (passwordStep && methods.some((m) => m?.toLowerCase() !== "post"))
    return "not-posted";
  const passwords = [
    ...document.querySelectorAll<HTMLInputElement>("input[type=password]"),
  ].filter((input) => input.getClientRects().length > 0);
  if (passwords.length > 1) return "more-passwords";
  if (passwords.some((input) => /new-password/.test(input.autocomplete)))
    return "new-password";
  const others = [...form.elements].filter((field) => {
    if (field.hasAttribute(attribute)) return false;
    if (!/^(INPUT|SELECT|TEXTAREA)$/.test(field.tagName)) return false;
    const type = (field as HTMLInputElement).type;
    if (/^(hidden|submit|button|checkbox|image|reset)$/.test(type))
      return false;
    return field.getClientRects().length > 0;
  });
  return others.length > 0 ? "other-fields" : "ok";
}

const NOT_A_SIGN_IN =
  "This page does not show a plain sign-in form (one user name and one password), so the password was not typed with no card. Ask the person to sign in with the private form.";

const checkShape: FormCheck = async (page, found, afterUsernameStep) => {
  // A password alone is what a "confirm it is you" question looks like, unless this call typed the name first.
  if (found.password && !found.username && !afterUsernameStep)
    return NOT_A_SIGN_IN;
  const field = page
    .locator(
      `[${LOGIN_ATTRIBUTE}="${found.password ? "password" : "username"}"]`,
    )
    .first();
  const shape = await field.evaluate(signInShape, LOGIN_ATTRIBUTE, {
    timeout: STEP_TIMEOUT_MS,
  });
  return shape === "ok" ? undefined : NOT_A_SIGN_IN;
};

/** Forget the site in this browser: its cookies and its storage, so a sign-in starts from nothing. */
async function forgetSite(page: Page, origin: string): Promise<void> {
  const context = page.context();
  for (const { name, domain, path } of await context.cookies(origin))
    await context.clearCookies({ name, domain, path });
  const session = await context.newCDPSession(page);
  try {
    await session.send("Storage.clearDataForOrigin", {
      origin,
      storageTypes: "all",
    });
  } finally {
    await session.detach().catch(() => undefined);
  }
}

/** Runs in every frame: empty every password field and every field that holds the value. */
function wipeValue(value: string) {
  const roots: (Document | ShadowRoot)[] = [document];
  for (const root of roots)
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot) roots.push(element.shadowRoot);
      if (
        !(element instanceof HTMLInputElement) &&
        !(element instanceof HTMLTextAreaElement)
      )
        continue;
      if (element.type !== "password" && !element.value.includes(value))
        continue;
      const proto =
        element instanceof HTMLInputElement
          ? HTMLInputElement.prototype
          : HTMLTextAreaElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(element, "");
      element.dispatchEvent(new Event("input", { bubbles: true }));
    }
}

/** Runs in every frame: whether the value stands anywhere a member's reading of the page could show it. */
function pageHolds(value: string): boolean {
  let address = location.href;
  try {
    address += ` ${decodeURIComponent(address.replace(/\+/g, " "))}`;
  } catch {}
  if (address.includes(value) || document.title.includes(value)) return true;
  const roots: (Document | ShadowRoot)[] = [document];
  for (const root of roots) {
    if ((root.textContent ?? "").includes(value)) return true;
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot) roots.push(element.shadowRoot);
      if ((element as HTMLInputElement).value?.toString().includes(value))
        return true;
      for (const attribute of element.attributes)
        if (attribute.value.includes(value)) return true;
    }
  }
  return false;
}

async function wipeEverywhere(page: Page, password: string): Promise<void> {
  for (const open of page.context().pages())
    for (const frame of open.frames())
      await frame.evaluate(wipeValue, password).catch(() => undefined);
}

/**
 * After a password was typed with no card: empty the fields, load the page's address again (a new document, so
 * nothing the old one kept is left), close any window the sign-in opened, and look for the password in every
 * window that is left, older ones too. A window that holds it, or that cannot be asked, is closed; the current
 * page is replaced by an empty one instead. While a verification code is being asked for, the current page is
 * kept, or the code could not be entered.
 */
async function leaveNothingTyped(
  page: Page,
  before: Set<Page>,
  password: string,
  keepPage: boolean,
): Promise<boolean> {
  try {
    await wipeEverywhere(page, password);
    for (const open of page.context().pages())
      if (open !== page && !before.has(open)) await open.close();
    if (!keepPage) {
      await page.goto(pageAddress(page.url()) || "about:blank", {
        waitUntil: "load",
        timeout: STEP_TIMEOUT_MS,
      });
      await settle(page);
    }
  } catch {
    // Fail closed, below.
    await page.goto("about:blank").catch(() => page.close().catch(() => {}));
    return false;
  }
  let clean = true;
  for (const open of page.context().pages()) {
    let held = false;
    try {
      for (const frame of open.frames())
        held ||= await frame.evaluate(pageHolds, password);
    } catch {
      held = true;
    }
    if (!held) continue;
    clean = false;
    if (open === page)
      await page.goto("about:blank").catch(() => page.close().catch(() => {}));
    else await open.close().catch(() => undefined);
  }
  return clean;
}

export async function fillSignInSealed(
  page: Page,
  input: SignInSealedInput,
  addressRefusal: (
    origin: string,
  ) => Promise<string | undefined> = sealedAddressRefusal,
): Promise<SignInFillResult> {
  const answer = (error: string): SignInFillResult => ({
    submitted: false,
    passwordFieldVisible: false,
    codeRequested: false,
    url: pageAddress(page.url()),
    error,
  });
  const refused = await addressRefusal(input.origin);
  if (refused) return answer(refused);
  if (originOfUrl(page.url()) !== input.origin)
    return answer(
      `The Bot's browser is not on ${input.origin}. Ask it to open that site's sign-in page and try again.`,
    );
  try {
    // No session and a fresh document: whatever the member left on this page, or signed in to, is gone.
    const address = pageAddress(page.url());
    await forgetSite(page, input.origin);
    await page.goto(address, { waitUntil: "load", timeout: STEP_TIMEOUT_MS });
    await settle(page);
  } catch {
    return answer("The sign-in page could not be loaded again.");
  }
  const before = new Set(page.context().pages());
  let result: SignInFillResult | undefined;
  try {
    result = await fillSignIn(
      page,
      {
        origin: input.origin,
        username: input.username,
        password: input.password,
      },
      checkShape,
    );
  } finally {
    const clean = await leaveNothingTyped(
      page,
      before,
      input.password,
      result?.codeRequested === true,
    );
    if (result && !clean) {
      result.url = "";
      result.codeRequested = false;
      result.error ??=
        "The page showed the password back, or could not be checked, so it was closed. Take a new look at the site.";
    } else if (result) result.url = pageAddress(page.url());
  }
  return result;
}
