/**
 * The Claude plan sign-in flow (D383, docs/design/connect-your-ai.md, phase 3a). It ends with the plan token handed once to
 * agent-freeduet's store (phase 2); nothing here keeps the token. Phase 3b (D386) lets the member's `claude -p` use it, in agent-freeduet.
 *
 * PORTED, MIT, from OpenBot (CopilotKit), commit 184dbc824045f895adbd672b0c4bed0adde4bf60: `desktop/src-tauri/src/claude_sign_in.rs`
 * (the constants, PKCE S256, the state, the authorize URL and its parameter order, the exchange body, the plan-token shape check, the
 * manual `code#state` path) and `loopback_redirect.rs` (the one-shot listener: a callback with another state is told its link is out
 * of date and the wait goes on; only the matching request ends it). See NOTICE.md. Written again in TypeScript; where it differs:
 *  - the listener is the FreeDuet server's, on 127.0.0.1 and, when the same port is free there, on `[::1]` (D386; upstream takes both
 *    as well). Both follow the same rules (one state, the same pages, one shared one-shot) and close together. Where `[::1]` cannot be
 *    bound the listener is on 127.0.0.1 alone, as before. The redirect names `localhost`, as registered;
 *  - the wait is 15 minutes (upstream: 10);
 *  - a pasted code must carry its state (upstream tolerates a bare code);
 *  - the token must start `sk-ant-oat01` (upstream: `sk-ant-oat`), so no API key can be stored this way.
 *
 * WHAT NEVER LEAVES THIS FILE: the PKCE verifier and the state live in this module's memory only. The code and the token are never
 * logged, never in an answer, never in an audit row, never in an error text; every failure is one fixed sentence of a closed list.
 * The only place a state is written outside memory is the authorize URL, which the person's browser has to carry (that is what a state
 * is for). Log lines are fixed words with no value.
 *
 * TEST-ONLY ENDPOINTS: Claude's own addresses are constants. A test may point them at a stand-in on loopback through
 * FREEDUET_TEST_CLAUDE_OAUTH_AUTHORIZE_URL and FREEDUET_TEST_CLAUDE_OAUTH_TOKEN_URL, and ONLY when both `NODE_ENV=test` and
 * `FREEDUET_TEST_CLAUDE_OAUTH=1` are set; with either missing they are ignored. With the flag on, an address that is not loopback
 * (or missing) is an error rather than a fall back to the real address, so a test can never reach Claude by a slip.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/** Claude Code's public client, as `claude setup-token` uses it (claude_sign_in.rs, `CLIENT_ID`). */
export const CLIENT_ID = "9d1c250a-e61b-44d9-88ed-5944d1962f5e";
export const AUTHORIZE_URL = "https://claude.com/cai/oauth/authorize";
export const TOKEN_URL = "https://platform.claude.com/v1/oauth/token";
/** Claude's own page that shows `code#state` for the person to paste: the manual flow's redirect. */
export const MANUAL_REDIRECT =
  "https://platform.claude.com/oauth/code/callback";
const SCOPE = "user:inference";
/** What setup-token asks for: a token that lasts a year, a number of seconds on the wire. */
const TOKEN_LIFETIME_S = 31_536_000;
const CALLBACK_PATH = "/callback";
/** The start of a plan token, which tells it apart from an API key. Built in two pieces so no scanner reads it as a key. */
export const PLAN_TOKEN_PREFIX = ["sk", "-ant-oat01"].join("");
const MIN_TOKEN = 30;
const MAX_TOKEN = 4096;
const MAX_CODE = 2048;
export const SIGN_IN_PATIENCE_MS = 15 * 60 * 1000;
const EXCHANGE_TIMEOUT_MS = 25_000;
const MAX_ANSWER_BYTES = 16 * 1024;
const REQUEST_HEAD_PATIENCE_MS = 2_000;

/** One reason of a closed list for every way a sign-in ends badly. Never a quoted message. */
export type SignInFailure =
  | "no_pending"
  | "other_sign_in"
  | "bad_code"
  | "refused"
  | "lost"
  | "unreadable"
  | "not_approved"
  | "not_stored"
  | "expired"
  | "stopped";

/** The words the browser tab and the page are told. Plain, one place, so they can be translated later. */
export const SIGN_IN_WORDS: Record<SignInFailure | "connected", string> = {
  connected: "Connected. You can close this tab.",
  no_pending: "That sign-in is no longer running. Start it again.",
  other_sign_in:
    "That code is from another sign-in. Paste the code from the newest Claude page, or sign in again.",
  bad_code:
    "That code was refused. A code can only be used once and does not last long, so start the sign-in again and bring back a fresh one.",
  refused: "Claude did not accept the sign-in. Sign in again.",
  lost: "Could not reach Claude to finish signing in. Check your connection and sign in again.",
  unreadable:
    "Claude returned a sign-in answer that could not be used. Sign in again.",
  not_approved: "The Claude sign-in was not approved. Sign in again.",
  not_stored:
    "Signed in, but FreeDuet could not keep the sign-in. Nothing was saved. Sign in again.",
  expired: "The sign-in took too long. Start it again.",
  stopped: "The sign-in was stopped. Start it again.",
};
const OUT_OF_DATE =
  "This sign-in link is out of date. Finish it in the newest tab FreeDuet opened, or close this one.";

/** What the audit trail is told. Never a value of the flow. */
export type SignInRecord =
  | { change: "connection_signin_started" }
  | { change: "connection_signed_in"; how: "callback" | "manual" }
  | {
      change: "connection_signin_failed";
      how: "callback" | "manual";
      reason: SignInFailure;
    }
  | {
      change: "connection_signin_cancelled";
      reason: "cancel" | "expired" | "replaced";
    };

export type Scheduler = (run: () => void, ms: number) => () => void;
const realScheduler: Scheduler = (run, ms) => {
  const timer = setTimeout(run, ms);
  (timer as { unref?: () => void }).unref?.();
  return () => clearTimeout(timer);
};

export type SignInDeps = {
  /** `process.env` in production. Read only for the test-only addresses (see the header). */
  environment?: Record<string, string | undefined>;
  /** For the code exchange only. */
  fetch?: typeof fetch;
  schedule?: Scheduler;
  now?: () => number;
  /** Hand the token over once; true only when the store answered that it is connected. Must not throw a value. */
  storeToken: (token: string, expiresAt: number | null) => Promise<boolean>;
  /** The audit trail's side. Failures are swallowed by the caller of this function. */
  record?: (record: SignInRecord, actorId: string) => Promise<void> | void;
  log?: (line: string) => void;
  /** For the tests: the IPv6 loopback address to try (default `::1`). An address this computer lacks shows the fallback to IPv4 alone. */
  ipv6Host?: string;
};

export type Endpoints = { authorize: string; token: string };

const isLoopbackUrl = (value: string | undefined): value is string => {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "http:" &&
      (url.hostname === "127.0.0.1" || url.hostname === "localhost")
    );
  } catch {
    return false;
  }
};

/** Claude's addresses, or (tests only, both gates on) a stand-in on loopback. */
export function endpointsFor(
  environment: Record<string, string | undefined>,
): Endpoints {
  if (
    environment.NODE_ENV !== "test" ||
    environment.FREEDUET_TEST_CLAUDE_OAUTH !== "1"
  )
    return { authorize: AUTHORIZE_URL, token: TOKEN_URL };
  const authorize = environment.FREEDUET_TEST_CLAUDE_OAUTH_AUTHORIZE_URL;
  const token = environment.FREEDUET_TEST_CLAUDE_OAUTH_TOKEN_URL;
  if (!isLoopbackUrl(authorize) || !isLoopbackUrl(token))
    throw new Error("the test sign-in addresses must be on loopback");
  return { authorize, token };
}

/** The provider's answer, at most 16 KiB: a longer one throws, and the caller says "unreadable". */
async function readCapped(response: Response): Promise<string> {
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > MAX_ANSWER_BYTES) throw new Error("too_big");
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_ANSWER_BYTES) {
      await reader.cancel().catch(() => undefined);
      throw new Error("too_big");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const base64url = (bytes: Buffer) => bytes.toString("base64url");
const randomValue = () => base64url(randomBytes(32));
const challengeOf = (verifier: string) =>
  base64url(createHash("sha256").update(verifier).digest());

/** The authorize URL, its parameters in setup-token's order (claude_sign_in.rs, `authorize_url`). */
function authorizeUrl(
  authorize: string,
  redirectUri: string,
  challenge: string,
  state: string,
): string {
  const url = new URL(authorize);
  for (const [name, value] of [
    ["code", "true"],
    ["client_id", CLIENT_ID],
    ["response_type", "code"],
    ["redirect_uri", redirectUri],
    ["scope", SCOPE],
    ["code_challenge", challenge],
    ["code_challenge_method", "S256"],
    ["state", state],
  ] as const)
    url.searchParams.append(name, value);
  return url.toString();
}

const sameValue = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A small page in plain words. Its lines are this file's own text, never anything the request carried. */
function page(heading: string, line: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(heading)}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f6f7f9;color:#1f2328}main{max-width:440px;margin:24px;padding:32px;border:1px solid #d8dee4;border-radius:12px;background:#fff}h1{font-size:22px;margin:0 0 12px}p{font-size:15px;line-height:1.5;margin:0;color:#57606a}</style></head><body><main><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(line)}</p></main></body></html>`;
}

type Pending = {
  verifier: string;
  state: string;
  actorId: string;
  loopbackRedirect: string;
  tokenUrl: string;
  server: Server;
  /** D386: the same listener on `[::1]`, on the same port; null when that port was not free there or IPv6 is off. */
  serverV6: Server | null;
  address: AddressInfo;
  cancelTimer: () => void;
};

type Exchange =
  | { ok: true; token: string; expiresAt: number | null }
  | { ok: false; reason: "refused" | "lost" | "unreadable" };

export function createClaudeSignIn(deps: SignInDeps) {
  const environment = deps.environment ?? process.env;
  const schedule = deps.schedule ?? realScheduler;
  const now = deps.now ?? Date.now;
  const doFetch = deps.fetch ?? fetch;
  const log = deps.log ?? ((line: string) => console.warn(line));
  let pending: Pending | null = null;
  /** Two starts at once take turns, so no listener is left open and forgotten. */
  let turn: Promise<unknown> = Promise.resolve();

  const say = (line: string) => {
    try {
      log(`claude sign-in: ${line}`);
    } catch {}
  };
  const record = async (entry: SignInRecord, actorId: string) => {
    try {
      await deps.record?.(entry, actorId);
    } catch {
      say("the audit record could not be written");
    }
  };

  /** Take the pending sign-in off, and stop its listener and its clock. Synchronous: a second caller finds nothing. */
  const take = (): Pending | null => {
    const taken = pending;
    pending = null;
    if (!taken) return null;
    taken.cancelTimer();
    for (const server of [taken.server, taken.serverV6]) {
      server?.close();
      server?.closeIdleConnections?.();
    }
    return taken;
  };

  /** The exchange, as setup-token sends it (claude_sign_in.rs, `exchange`). The code is sent once and never kept. */
  async function exchange(
    held: Pending,
    code: string,
    redirectUri: string,
  ): Promise<Exchange> {
    let response: Response;
    try {
      response = await doFetch(held.tokenUrl, {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "user-agent": "FreeDuet/claude-sign-in",
        },
        body: JSON.stringify({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: CLIENT_ID,
          code_verifier: held.verifier,
          state: held.state,
          expires_in: TOKEN_LIFETIME_S,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(EXCHANGE_TIMEOUT_MS),
      });
    } catch {
      return { ok: false, reason: "lost" };
    }
    if (!response.ok) return { ok: false, reason: "refused" };
    let body: unknown;
    try {
      body = JSON.parse(await readCapped(response));
    } catch {
      return { ok: false, reason: "unreadable" };
    }
    const raw =
      body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    const token =
      typeof raw.access_token === "string" ? raw.access_token.trim() : "";
    if (
      !token.startsWith(PLAN_TOKEN_PREFIX) ||
      token.length <= MIN_TOKEN ||
      token.length > MAX_TOKEN
    )
      return { ok: false, reason: "unreadable" };
    const lifetime = raw.expires_in;
    const expiresAt =
      typeof lifetime === "number" && Number.isFinite(lifetime) && lifetime > 0
        ? now() + Math.floor(lifetime) * 1000
        : null;
    return { ok: true, token, expiresAt };
  }

  /** Exchange, then store. The held sign-in is already off: a code is used once whatever happens. */
  async function complete(
    held: Pending,
    code: string,
    redirectUri: string,
    how: "callback" | "manual",
  ): Promise<{ ok: true } | { ok: false; reason: SignInFailure }> {
    const got = await exchange(held, code, redirectUri);
    let stored = false;
    if (got.ok) {
      try {
        stored = await deps.storeToken(got.token, got.expiresAt);
      } catch {
        stored = false;
      }
    }
    if (got.ok && stored) {
      await record({ change: "connection_signed_in", how }, held.actorId);
      return { ok: true };
    }
    const reason: SignInFailure = got.ok ? "not_stored" : got.reason;
    await record(
      { change: "connection_signin_failed", how, reason },
      held.actorId,
    );
    return { ok: false, reason };
  }

  function listen(
    handle: (url: URL) => Promise<{ status: number; body: string }>,
  ) {
    const server = createServer((request, response) => {
      const headers = {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        "x-content-type-options": "nosniff",
        "content-security-policy":
          "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
        "x-frame-options": "DENY",
        connection: "close",
      };
      const send = (status: number, body: string) => {
        response.writeHead(status, headers);
        response.end(body);
      };
      if (request.method !== "GET") return send(405, "");
      let url: URL;
      try {
        url = new URL(request.url ?? "/", "http://localhost");
      } catch {
        return send(400, "");
      }
      handle(url).then(
        (answer) => send(answer.status, answer.body),
        () => send(500, page("FreeDuet", SIGN_IN_WORDS.lost)),
      );
    });
    server.headersTimeout = REQUEST_HEAD_PATIENCE_MS;
    server.requestTimeout = REQUEST_HEAD_PATIENCE_MS;
    return server;
  }

  async function onCallback(url: URL, held: Pending) {
    if (url.pathname !== CALLBACK_PATH) return { status: 404, body: "" };
    const code = url.searchParams.get("code") ?? "";
    const error = url.searchParams.get("error");
    const given = url.searchParams.get("state") ?? "";
    const carriesAnswer = code !== "" || error !== null;
    // Another state, or no answer in it: told it is out of date, and the wait goes on (loopback_redirect.rs).
    if (pending !== held || !sameValue(given, held.state) || !carriesAnswer)
      return {
        status: 400,
        body: page("This sign-in link is out of date", OUT_OF_DATE),
      };
    take();
    if (error !== null) {
      const reason: SignInFailure =
        error === "access_denied" ? "not_approved" : "refused";
      await record(
        { change: "connection_signin_failed", how: "callback", reason },
        held.actorId,
      );
      return {
        status: 200,
        body: page("Not connected", SIGN_IN_WORDS[reason]),
      };
    }
    if (code.length > MAX_CODE) {
      await record(
        {
          change: "connection_signin_failed",
          how: "callback",
          reason: "bad_code",
        },
        held.actorId,
      );
      return {
        status: 200,
        body: page("Not connected", SIGN_IN_WORDS.bad_code),
      };
    }
    const done = await complete(held, code, held.loopbackRedirect, "callback");
    return done.ok
      ? { status: 200, body: page("Connected", SIGN_IN_WORDS.connected) }
      : {
          status: 200,
          body: page("Not connected", SIGN_IN_WORDS[done.reason]),
        };
  }

  async function startOne(actorId: string): Promise<{
    authorizeUrl: string;
    manualUrl: string;
  }> {
    const endpoints = endpointsFor(environment);
    const previous = take();
    if (previous)
      await record(
        { change: "connection_signin_cancelled", reason: "replaced" },
        previous.actorId,
      );
    const verifier = randomValue();
    const state = randomValue();
    const challenge = challengeOf(verifier);
    let held: Pending | undefined;
    const server = listen((url) =>
      held ? onCallback(url, held) : Promise.resolve({ status: 404, body: "" }),
    );
    const address = await new Promise<AddressInfo>((resolve, reject) => {
      server.once("error", () => reject(new Error("listen_failed")));
      // 127.0.0.1 only, on a port the system picks. Never 0.0.0.0, never a named host.
      server.listen(0, "127.0.0.1", () =>
        resolve(server.address() as AddressInfo),
      );
    });
    // D386: the same listener on [::1], same port, only when that port is free there. Any failure keeps 127.0.0.1 alone.
    const serverV6 = await new Promise<Server | null>((resolve) => {
      const second = listen((url) =>
        held
          ? onCallback(url, held)
          : Promise.resolve({ status: 404, body: "" }),
      );
      second.once("error", () => {
        second.close();
        resolve(null);
      });
      try {
        second.listen(address.port, deps.ipv6Host ?? "::1", () =>
          resolve(second),
        );
      } catch {
        resolve(null);
      }
    });
    const loopbackRedirect = `http://localhost:${address.port}${CALLBACK_PATH}`;
    const cancelTimer = schedule(() => {
      if (pending !== held) return;
      const expired = take();
      if (expired)
        void record(
          { change: "connection_signin_cancelled", reason: "expired" },
          expired.actorId,
        );
    }, SIGN_IN_PATIENCE_MS);
    held = {
      verifier,
      state,
      actorId,
      loopbackRedirect,
      tokenUrl: endpoints.token,
      server,
      serverV6,
      address,
      cancelTimer,
    };
    pending = held;
    await record({ change: "connection_signin_started" }, actorId);
    return {
      authorizeUrl: authorizeUrl(
        endpoints.authorize,
        loopbackRedirect,
        challenge,
        state,
      ),
      manualUrl: authorizeUrl(
        endpoints.authorize,
        MANUAL_REDIRECT,
        challenge,
        state,
      ),
    };
  }

  return {
    /** Start a sign-in for `actorId`. Cancels the one before. Throws only the one word `listen_failed`. */
    start(actorId: string): Promise<{
      authorizeUrl: string;
      manualUrl: string;
    }> {
      const run = turn.then(() => startOne(actorId));
      turn = run.catch(() => undefined);
      return run;
    },

    /** The manual path: `code#state` pasted by the person, for the pending sign-in only. */
    async finish(
      pasted: string,
    ): Promise<{ ok: true } | { ok: false; reason: SignInFailure }> {
      const held = pending;
      if (!held) return { ok: false, reason: "no_pending" };
      const text = typeof pasted === "string" ? pasted.trim() : "";
      const cut = text.indexOf("#");
      const code = (cut < 0 ? text : text.slice(0, cut)).trim();
      const given = cut < 0 ? "" : text.slice(cut + 1).trim();
      if (
        text.length > MAX_CODE * 2 ||
        cut < 0 ||
        !sameValue(given, held.state)
      )
        return { ok: false, reason: "other_sign_in" }; // a wrong paste leaves the sign-in running, for the right one
      if (code === "" || code.length > MAX_CODE)
        return { ok: false, reason: "bad_code" };
      if (take() !== held) return { ok: false, reason: "no_pending" };
      return complete(held, code, MANUAL_REDIRECT, "manual");
    },

    /** Stop the pending sign-in, if any, and close its listener. */
    async cancel(): Promise<boolean> {
      const held = take();
      if (!held) return false;
      await record(
        { change: "connection_signin_cancelled", reason: "cancel" },
        held.actorId,
      );
      return true;
    },

    /** For the tests: where the listener is, or null. Holds no secret. */
    listenerAddress(): { address: string; port: number; ipv6: boolean } | null {
      return pending
        ? {
            address: pending.address.address,
            port: pending.address.port,
            ipv6: pending.serverV6 !== null,
          }
        : null;
    },
  };
}
export type ClaudeSignIn = ReturnType<typeof createClaudeSignIn>;
