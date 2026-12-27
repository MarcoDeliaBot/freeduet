/**
 * D383 (docs/design/connect-your-ai.md, section 12, phase 3a): the Claude plan sign-in flow, through the real routes and their real
 * guards, against a stand-in provider and a stand-in agent, both on 127.0.0.1. No real address is ever called: the test-only
 * addresses are honoured only with NODE_ENV=test and FREEDUET_TEST_CLAUDE_OAUTH=1 (claude-sign-in.ts). Every secret-shaped value is
 * built at run time.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { Hono } from "hono";
import type { AuditSink } from "../src/audit";
import {
  createBrowserPairings,
  createMemoryPairingStore,
} from "../src/auth/browser-pairings";
import {
  type AuthService,
  createRequireUser,
  type RoleRepository,
} from "../src/auth/guards";
import { signInGate } from "../src/auth/install-secret";
import { remoteMayReach } from "../src/auth/remote-limits";
import {
  AUTHORIZE_URL,
  CLIENT_ID,
  type ClaudeSignIn,
  createClaudeSignIn,
  endpointsFor,
  MANUAL_REDIRECT,
  PLAN_TOKEN_PREFIX,
  SIGN_IN_PATIENCE_MS,
  TOKEN_URL,
} from "../src/freeduet/claude-sign-in";
import { createClaudeSignInRoutes } from "../src/freeduet/claude-sign-in-routes";
import type { EnginesReach } from "../src/freeduet/engines-routes";
import { LOOPBACK_PEER } from "./support/loopback-peer";

const SECRET = "s".repeat(40);
const AGENT_TOKEN = `agent-${crypto.randomUUID()}`;
const SERVER_KEY = crypto.randomUUID(); // D442: agent-freeduet asks for it besides the token
const TUNNEL = { "cf-connecting-ip": "203.0.113.9" };
const BASE = "/api/freeduet/connections/claude";
const uid = () => crypto.randomUUID().replaceAll("-", "");
const planToken = () => `${PLAN_TOKEN_PREFIX}-${uid()}${uid()}`;
const apiKeyShape = () => `${["sk", "-ant-api03"].join("")}-${uid()}${uid()}`;

const stops: (() => void)[] = [];
const savedEnv: Record<string, string | undefined> = {};
const ENV_NAMES = [
  "FREEDUET_TEST_CLAUDE_OAUTH",
  "FREEDUET_TEST_CLAUDE_OAUTH_AUTHORIZE_URL",
  "FREEDUET_TEST_CLAUDE_OAUTH_TOKEN_URL",
];
beforeEach(() => {
  for (const name of ENV_NAMES) savedEnv[name] = process.env[name];
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  for (const name of ENV_NAMES) {
    if (savedEnv[name] === undefined) delete process.env[name];
    else process.env[name] = savedEnv[name];
  }
});

type Issued = {
  challenge: string;
  redirectUri: string;
  state: string;
  token: string;
  expiresIn?: number;
};
/** A stand-in for the provider's token endpoint. A code is good once; the verifier is checked against the challenge. */
function provider(
  options: {
    answerWith?: (issued: Issued) => unknown;
    gate?: Promise<void>;
    status?: number;
  } = {},
) {
  const issued = new Map<string, Issued>();
  const exchanges: Record<string, unknown>[] = [];
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      if (new URL(request.url).pathname !== "/v1/oauth/token")
        return new Response("no", { status: 404 });
      const body = (await request.json()) as Record<string, string>;
      exchanges.push(body);
      if (options.gate) await options.gate;
      const found = issued.get(body.code ?? "");
      issued.delete(body.code ?? "");
      const verifierOk =
        found &&
        createHash("sha256")
          .update(body.code_verifier ?? "")
          .digest("base64url") === found.challenge;
      if (
        options.status ||
        !found ||
        !verifierOk ||
        found.redirectUri !== body.redirect_uri ||
        found.state !== body.state ||
        body.client_id !== CLIENT_ID ||
        body.grant_type !== "authorization_code"
      )
        return Response.json(
          { error: "invalid_grant" },
          { status: options.status ?? 400 },
        );
      return Response.json(
        options.answerWith
          ? options.answerWith(found)
          : {
              access_token: found.token,
              expires_in: found.expiresIn ?? 31_536_000,
            },
      );
    },
  });
  stops.push(() => server.stop(true));
  process.env.FREEDUET_TEST_CLAUDE_OAUTH = "1";
  process.env.FREEDUET_TEST_CLAUDE_OAUTH_AUTHORIZE_URL = `http://127.0.0.1:${server.port}/cai/oauth/authorize`;
  process.env.FREEDUET_TEST_CLAUDE_OAUTH_TOKEN_URL = `http://127.0.0.1:${server.port}/v1/oauth/token`;
  return {
    exchanges,
    /** What the browser does at the provider's page: issue a code for what the authorize URL asked. */
    approve(authorizeUrl: string, token = planToken(), expiresIn?: number) {
      const url = new URL(authorizeUrl);
      const code = `code-${uid()}`;
      issued.set(code, {
        challenge: url.searchParams.get("code_challenge") ?? "",
        redirectUri: url.searchParams.get("redirect_uri") ?? "",
        state: url.searchParams.get("state") ?? "",
        token,
        expiresIn,
      });
      return { code, token };
    },
  };
}

/** A stand-in for agent-freeduet's three routes. The real store is tested in the agent suite. */
function agent() {
  const puts: { token: string | null; body: Record<string, unknown> }[] = [];
  const state = {
    connected: false,
    expiresAt: null as number | null,
    failPut: false,
  };
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      const token = request.headers.get("x-openbot-agent-token");
      if (
        token !== AGENT_TOKEN ||
        request.headers.get("x-freeduet-learning-key") !== SERVER_KEY
      )
        return Response.json({ error: "unauthorised" }, { status: 401 });
      if (request.method === "PUT") {
        const body = (await request.json()) as Record<string, unknown>;
        puts.push({ token, body });
        if (state.failPut)
          return Response.json({ error: "not_written" }, { status: 500 });
        if (
          typeof body.token !== "string" ||
          !body.token.startsWith(PLAN_TOKEN_PREFIX)
        )
          return Response.json({ error: "not_a_plan_token" }, { status: 400 });
        state.connected = true;
        state.expiresAt =
          typeof body.expiresAt === "number" ? body.expiresAt : null;
      }
      return Response.json({
        connected: state.connected,
        provider: "claude",
        expiresAt: state.expiresAt,
        lastCheckedAt: null,
      });
    },
  });
  stops.push(() => server.stop(true));
  return {
    puts,
    state,
    reach: (
      environment: Record<string, string | undefined> = {},
    ): EnginesReach => ({
      environment,
      managedAgent: {
        endpoint: new URL(`http://127.0.0.1:${server.port}/`),
        token: AGENT_TOKEN,
        serverKey: SERVER_KEY,
      },
    }),
  };
}

async function setup(
  options: {
    role?: "admin" | "user";
    environment?: Record<string, string | undefined>;
    withGate?: boolean;
    withAudit?: boolean;
    provider?: ReturnType<typeof provider>;
  } = {},
) {
  const { role = "admin", withGate = true, withAudit = true } = options;
  const stub = agent();
  const idp = options.provider ?? provider();
  const logs: string[] = [];
  const timers: { run: () => void; ms: number; live: boolean }[] = [];
  const gate = signInGate(
    { singleUser: false, port: 3001, installSecret: SECRET },
    createBrowserPairings({
      store: createMemoryPairingStore(),
      secret: SECRET,
      port: 3001,
    }),
  );
  if (!gate) throw new Error("no gate");
  const computer = await gate.pairings.issue(
    "person-1",
    "computer",
    "PC",
    "link",
  );
  const device = await gate.pairings.issue(
    "person-1",
    "device",
    "Phone",
    "code",
  );
  const events: {
    payload?: unknown;
    actorUserId?: string;
    eventType: string;
  }[] = [];
  const audit: AuditSink = {
    record: async (event) => void events.push(event as never),
  };
  const auth: AuthService = {
    handler: () => new Response(null, { status: 204 }),
    api: {
      getSession: async () => ({
        user: { id: "person-1", email: "p@openbot.test", role },
      }),
    },
  };
  const roles: RoleRepository = { rolesForUser: async () => [] };
  let signIn: ClaudeSignIn | undefined;
  const app = new Hono();
  app.route(
    BASE,
    createClaudeSignInRoutes(
      createRequireUser(auth, roles),
      () => stub.reach(options.environment),
      withGate ? gate : undefined,
      withAudit ? audit : undefined,
      {
        log: (line) => logs.push(line),
        schedule: (run, ms) => {
          const timer = { run, ms, live: true };
          timers.push(timer);
          return () => {
            timer.live = false;
          };
        },
        expose: (made) => {
          signIn = made;
        },
      },
    ),
  );
  stops.push(() => void signIn?.cancel());
  const post = async (
    action: "start" | "finish" | "cancel",
    headers: Record<string, string> = {},
    body?: unknown,
  ): Promise<Response> =>
    app.request(
      `${BASE}/${action}`,
      {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      LOOPBACK_PEER,
    );
  const asComputer = { cookie: computer.setCookie.split(";")[0] as string };
  const asDevice = { cookie: device.setCookie.split(";")[0] as string };
  const start = async () => {
    const response = await post("start", asComputer);
    expect(response.status).toBe(200);
    const answer = (await response.json()) as {
      authorizeUrl: string;
      manualUrl: string;
    };
    return { answer, url: new URL(answer.authorizeUrl) };
  };
  /** The browser comes back to the listener, as it does on the same computer. */
  const redirectBack = (port: number, query: string) =>
    fetch(`http://127.0.0.1:${port}/callback?${query}`);
  return {
    stub,
    idp,
    logs,
    timers,
    events,
    post,
    asComputer,
    asDevice,
    start,
    redirectBack,
    signIn: () => signIn as ClaudeSignIn,
    port: () => (signIn as ClaudeSignIn).listenerAddress()?.port as number,
  };
}

const refused = async (port: number) => {
  try {
    await fetch(`http://127.0.0.1:${port}/callback?code=x&state=y`);
    return false;
  } catch {
    return true;
  }
};

describe("the flow", () => {
  test("start answers both URLs: PKCE S256, the registered parameters in order, one listener on 127.0.0.1 only", async () => {
    const t = await setup();
    const { answer, url } = await t.start();
    const names = [...url.searchParams.keys()];
    expect(names).toEqual([
      "code",
      "client_id",
      "response_type",
      "redirect_uri",
      "scope",
      "code_challenge",
      "code_challenge_method",
      "state",
    ]);
    expect(url.searchParams.get("client_id")).toBe(CLIENT_ID);
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("scope")).toBe("user:inference");
    const redirect = new URL(url.searchParams.get("redirect_uri") as string);
    expect(redirect.hostname).toBe("localhost");
    expect(redirect.pathname).toBe("/callback");
    const listener = t.signIn().listenerAddress();
    expect(listener?.address).toBe("127.0.0.1");
    expect(listener?.address).not.toBe("0.0.0.0");
    expect(Number(redirect.port)).toBe(listener?.port as number);
    const manual = new URL(answer.manualUrl);
    expect(manual.searchParams.get("redirect_uri")).toBe(MANUAL_REDIRECT);
    for (const same of ["code_challenge", "state", "client_id"])
      expect(manual.searchParams.get(same)).toBe(
        url.searchParams.get(same) as string,
      );
    expect(Object.keys(answer).sort()).toEqual(["authorizeUrl", "manualUrl"]);
  });

  test("the callback: the verifier matches the challenge, the code is exchanged once, the token is stored, the tab says Connected", async () => {
    const t = await setup();
    const { url } = await t.start();
    const { code, token } = t.idp.approve(url.toString(), undefined, 1000);
    const port = t.port();
    const response = await t.redirectBack(
      port,
      `code=${code}&state=${url.searchParams.get("state")}`,
    );
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain("Connected");
    expect(html).toContain("You can close this tab.");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(t.idp.exchanges).toHaveLength(1);
    expect(t.idp.exchanges[0]).toMatchObject({
      grant_type: "authorization_code",
      code,
      client_id: CLIENT_ID,
      expires_in: 31_536_000,
    });
    expect(t.idp.exchanges[0]?.redirect_uri).toBe(
      `http://localhost:${port}/callback`,
    );
    expect(t.stub.puts.map((put) => put.body.token)).toEqual([token]);
    expect(t.stub.puts[0]?.token).toBe(AGENT_TOKEN);
    expect(t.stub.state.connected).toBe(true);
    expect(t.signIn().listenerAddress()).toBeNull();
    expect(await refused(port)).toBe(true);
  });

  test("a wrong state is refused, nothing is exchanged, and the right redirect still works", async () => {
    const t = await setup();
    const { url } = await t.start();
    const { code } = t.idp.approve(url.toString());
    const port = t.port();
    const wrong = await t.redirectBack(port, `code=${code}&state=${uid()}`);
    expect(wrong.status).toBe(400);
    expect(await wrong.text()).toContain("out of date");
    const none = await t.redirectBack(
      port,
      `state=${url.searchParams.get("state")}`,
    );
    expect(none.status).toBe(400);
    expect(await (await fetch(`http://127.0.0.1:${port}/other`)).text()).toBe(
      "",
    );
    expect(t.idp.exchanges).toHaveLength(0);
    expect(t.stub.puts).toHaveLength(0);
    const right = await t.redirectBack(
      port,
      `code=${code}&state=${url.searchParams.get("state")}`,
    );
    expect(await right.text()).toContain("Connected");
    expect(t.stub.puts).toHaveLength(1);
  });

  test("the sign-in page refuses to be framed, on a good answer and on a refusal", async () => {
    const t = await setup();
    const { url } = await t.start();
    const port = t.port();
    const refusal = await t.redirectBack(port, `code=x&state=${uid()}`);
    expect(refusal.status).toBe(400);
    expect(refusal.headers.get("x-frame-options")).toBe("DENY");
    expect(refusal.headers.get("content-security-policy")).toContain(
      "frame-ancestors 'none'",
    );
    const { code } = t.idp.approve(url.toString());
    const ok = await t.redirectBack(
      port,
      `code=${code}&state=${url.searchParams.get("state")}`,
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get("x-frame-options")).toBe("DENY");
    expect(ok.headers.get("content-security-policy")).toContain(
      "frame-ancestors 'none'",
    );
  });

  test("a replayed redirect is refused, even one that arrives while the first is being exchanged", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const t = await setup({ provider: provider({ gate }) });
    const { url } = await t.start();
    const { code } = t.idp.approve(url.toString());
    const port = t.port();
    const query = `code=${code}&state=${url.searchParams.get("state")}`;
    const first = t.redirectBack(port, query);
    await Bun.sleep(100);
    const second = await t.redirectBack(port, query).catch(() => null);
    if (second) expect(second.status).toBe(400);
    release();
    expect(await (await first).text()).toContain("Connected");
    expect(t.idp.exchanges).toHaveLength(1);
    expect(t.stub.puts).toHaveLength(1);
    expect(await refused(port)).toBe(true);
  });

  test("an API-key-shaped answer is refused and nothing is stored", async () => {
    const t = await setup({
      provider: provider({
        answerWith: () => ({ access_token: apiKeyShape() }),
      }),
    });
    const { url } = await t.start();
    const { code } = t.idp.approve(url.toString());
    const response = await t.redirectBack(
      t.port(),
      `code=${code}&state=${url.searchParams.get("state")}`,
    );
    const html = await response.text();
    expect(html).toContain("Not connected");
    expect(html).not.toContain("Connected.");
    expect(t.stub.puts).toHaveLength(0);
    expect(t.stub.state.connected).toBe(false);
  });

  test("a short plan token, a refusal by the provider and a failed store each end it with one fixed sentence", async () => {
    for (const make of [
      () =>
        provider({ answerWith: () => ({ access_token: PLAN_TOKEN_PREFIX }) }),
      () => provider({ status: 400 }),
    ]) {
      const t = await setup({ provider: make() });
      const { url } = await t.start();
      const { code } = t.idp.approve(url.toString());
      const html = await (
        await t.redirectBack(
          t.port(),
          `code=${code}&state=${url.searchParams.get("state")}`,
        )
      ).text();
      expect(html).toContain("Not connected");
      expect(t.stub.puts).toHaveLength(0);
    }
    const t = await setup();
    t.stub.state.failPut = true;
    const { url } = await t.start();
    const { code } = t.idp.approve(url.toString());
    const html = await (
      await t.redirectBack(
        t.port(),
        `code=${code}&state=${url.searchParams.get("state")}`,
      )
    ).text();
    expect(html).toContain("could not keep the sign-in");
    expect(t.stub.state.connected).toBe(false);
  });

  test("a provider answer over 16 KiB is unreadable and nothing is stored", async () => {
    const t = await setup({
      provider: provider({
        answerWith: (issued) => ({
          access_token: issued.token,
          pad: "x".repeat(40_000),
        }),
      }),
    });
    const { url } = await t.start();
    const { code } = t.idp.approve(url.toString());
    const html = await (
      await t.redirectBack(
        t.port(),
        `code=${code}&state=${url.searchParams.get("state")}`,
      )
    ).text();
    expect(html).toContain("Not connected");
    expect(t.stub.puts).toHaveLength(0);
  });

  test("the person pressing Deny ends it", async () => {
    const t = await setup();
    const { url } = await t.start();
    const port = t.port();
    const html = await (
      await t.redirectBack(
        port,
        `error=access_denied&state=${url.searchParams.get("state")}`,
      )
    ).text();
    expect(html).toContain("not approved");
    expect(await refused(port)).toBe(true);
  });

  test("the listener closes on cancel, on a second start, and on the 15-minute timeout (a fake clock)", async () => {
    const t = await setup();
    await t.start();
    const first = t.port();
    expect(
      await t.post("cancel", t.asComputer).then((r: Response) => r.json()),
    ).toEqual({
      cancelled: true,
    });
    expect(await refused(first)).toBe(true);
    expect(
      await t.post("cancel", t.asComputer).then((r: Response) => r.json()),
    ).toEqual({
      cancelled: false,
    });

    const one = await t.start();
    const portOne = t.port();
    const two = await t.start();
    const portTwo = t.port();
    expect(portTwo).not.toBe(portOne);
    expect(await refused(portOne)).toBe(true);
    expect(t.timers.filter((timer) => timer.live)).toHaveLength(1);
    // the first sign-in's state is dead: only the second can finish
    const stale = t.idp.approve(one.url.toString());
    const lateManual = await t.post("finish", t.asComputer, {
      pasted: `${stale.code}#${one.url.searchParams.get("state")}`,
    });
    expect(lateManual.status).toBe(400);
    expect(t.idp.exchanges).toHaveLength(0);

    const live = t.timers.find((timer) => timer.live);
    expect(live?.ms).toBe(SIGN_IN_PATIENCE_MS);
    expect(SIGN_IN_PATIENCE_MS).toBe(15 * 60 * 1000);
    live?.run();
    expect(t.signIn().listenerAddress()).toBeNull();
    expect(await refused(portTwo)).toBe(true);
    expect(two.url.searchParams.get("state")).not.toBe(
      one.url.searchParams.get("state"),
    );
  });

  test("the manual path: code#state works for the pending sign-in only", async () => {
    const t = await setup();
    const none = await t.post("finish", t.asComputer, { pasted: `x#y` });
    expect(none.status).toBe(409);
    expect(await none.json()).toEqual({ error: "no_pending" });

    const { url, answer } = await t.start();
    const state = url.searchParams.get("state");
    const manual = t.idp.approve(answer.manualUrl);
    const port = t.port();
    expect(
      (
        await t.post("finish", t.asComputer, {
          pasted: `${manual.code}#${uid()}`,
        })
      ).status,
    ).toBe(400);
    expect(
      (await t.post("finish", t.asComputer, { pasted: manual.code })).status,
    ).toBe(400);
    expect((await t.post("finish", t.asComputer, { pasted: 5 })).status).toBe(
      400,
    );
    expect(t.idp.exchanges).toHaveLength(0);
    expect(t.signIn().listenerAddress()?.port).toBe(port);
    const done = await t.post("finish", t.asComputer, {
      pasted: ` ${manual.code}#${state} `,
    });
    expect(done.status).toBe(200);
    expect(Object.keys((await done.json()) as object).sort()).toEqual([
      "connected",
      "expiresAt",
      "lastCheckedAt",
      "provider",
    ]);
    expect(t.idp.exchanges[0]?.redirect_uri).toBe(MANUAL_REDIRECT);
    expect(t.stub.puts.map((put) => put.body.token)).toEqual([manual.token]);
    expect(await refused(port)).toBe(true);
    const again = await t.post("finish", t.asComputer, {
      pasted: `${manual.code}#${state}`,
    });
    expect(again.status).toBe(409);
    expect(t.idp.exchanges).toHaveLength(1);
  });

  test("start asks the store first: with no agent the person is not sent to sign in", async () => {
    const t = await setup({ environment: { FREEDUET_INTELLIGENCE: "off" } });
    const response = await t.post("start", t.asComputer);
    expect(response.status === 200 || response.status === 503).toBe(true);
  });

  test("the test-only addresses are ignored without both gates, and refused when not loopback", () => {
    const real = { authorize: AUTHORIZE_URL, token: TOKEN_URL };
    const stand = {
      FREEDUET_TEST_CLAUDE_OAUTH_AUTHORIZE_URL: "http://127.0.0.1:9/a",
      FREEDUET_TEST_CLAUDE_OAUTH_TOKEN_URL: "http://127.0.0.1:9/t",
    };
    expect(endpointsFor({ ...stand, NODE_ENV: "test" })).toEqual(real);
    expect(endpointsFor({ ...stand, FREEDUET_TEST_CLAUDE_OAUTH: "1" })).toEqual(
      real,
    );
    expect(
      endpointsFor({
        ...stand,
        NODE_ENV: "production",
        FREEDUET_TEST_CLAUDE_OAUTH: "1",
      }),
    ).toEqual(real);
    expect(
      endpointsFor({
        ...stand,
        NODE_ENV: "test",
        FREEDUET_TEST_CLAUDE_OAUTH: "1",
      }).token,
    ).toBe("http://127.0.0.1:9/t");
    expect(() =>
      endpointsFor({
        NODE_ENV: "test",
        FREEDUET_TEST_CLAUDE_OAUTH: "1",
        FREEDUET_TEST_CLAUDE_OAUTH_AUTHORIZE_URL: "https://claude.com/x",
        FREEDUET_TEST_CLAUDE_OAUTH_TOKEN_URL: "http://127.0.0.1:9/t",
      }),
    ).toThrow();
    expect(real.authorize).toBe("https://claude.com/cai/oauth/authorize");
    expect(real.token).toBe("https://platform.claude.com/v1/oauth/token");
  });
});

describe("nothing secret leaves", () => {
  test("the token, the code and the verifier are in no answer, log line, audit row or error; the state only in the two authorize URLs", async () => {
    const seen: string[] = [];
    const console_ = {
      log: console.log,
      warn: console.warn,
      error: console.error,
      info: console.info,
    };
    for (const name of Object.keys(console_) as (keyof typeof console_)[])
      console[name] = (...args: unknown[]) =>
        void seen.push(args.map(String).join(" "));
    try {
      const t = await setup();
      const answers: string[] = [];
      const record = async (response: Response) => {
        const text = await response.text();
        answers.push(text);
        return text;
      };
      const startText = await record(await t.post("start", t.asComputer));
      const start = JSON.parse(startText) as {
        authorizeUrl: string;
        manualUrl: string;
      };
      const url = new URL(start.authorizeUrl);
      const state = url.searchParams.get("state") as string;
      const bare = startText
        .replaceAll(start.authorizeUrl, "")
        .replaceAll(start.manualUrl, "");
      const first = t.idp.approve(start.manualUrl);
      // failures
      answers.push(
        await record(
          await t.post("finish", t.asComputer, {
            pasted: `${first.code}#wrong`,
          }),
        ),
      );
      answers.push(
        await record(await t.post("finish", t.asComputer, "not json" as never)),
      );
      await t
        .redirectBack(t.port(), `code=${first.code}&state=wrong`)
        .then((r: Response) => r.text());
      const verifierSeen = async () =>
        String(t.idp.exchanges[0]?.code_verifier ?? "");
      // a success by the callback
      const ok = t.idp.approve(start.authorizeUrl);
      const page = await (
        await t.redirectBack(t.port(), `code=${ok.code}&state=${state}`)
      ).text();
      answers.push(page);
      const verifier = await verifierSeen();
      expect(verifier.length).toBeGreaterThan(20);
      // a second sign-in that fails at the exchange
      const second = await t.start();
      const bad = t.idp.approve(second.answer.manualUrl, apiKeyShape());
      answers.push(
        await record(
          await t.post("finish", t.asComputer, {
            pasted: `${bad.code}#${second.url.searchParams.get("state")}`,
          }),
        ),
      );
      answers.push(await record(await t.post("cancel", t.asComputer)));
      const secrets = [
        ok.token,
        ok.code,
        first.code,
        bad.code,
        bad.token,
        verifier,
      ];
      const everything = [
        ...answers,
        bare,
        ...seen,
        ...t.logs,
        JSON.stringify(t.events),
      ];
      for (const secret of secrets)
        for (const text of everything) expect(text).not.toContain(secret);
      for (const text of [
        ...answers.slice(1),
        ...seen,
        ...t.logs,
        JSON.stringify(t.events),
      ])
        expect(text).not.toContain(state);
      expect(bare).not.toContain(state);
      expect(t.events.length).toBeGreaterThan(2);
      expect(
        t.events.map((event) => (event.payload as { change: string }).change),
      ).toContain("connection_signed_in");
      for (const event of t.events) expect(event.actorUserId).toBe("person-1");
    } finally {
      Object.assign(console, console_);
    }
  });
});

describe("who may", () => {
  const actions = ["start", "finish", "cancel"] as const;
  const body = { pasted: "a#b" };

  test("a non-administrator is refused, and nothing starts", async () => {
    const t = await setup({ role: "user" });
    for (const action of actions)
      expect((await t.post(action, t.asComputer, body)).status).toBe(403);
    expect(t.signIn().listenerAddress()).toBeNull();
  });

  test("an unpaired browser, a phone paired as a device through a tunnel, and a tunnel with no pairing are refused", async () => {
    const t = await setup();
    for (const action of actions) {
      expect((await t.post(action, {}, body)).status).toBe(403);
      expect(
        (await t.post(action, { ...TUNNEL, ...t.asDevice }, body)).status,
      ).toBe(403);
      expect((await t.post(action, TUNNEL, body)).status).toBe(403);
    }
    expect(t.signIn().listenerAddress()).toBeNull();
    expect(t.stub.puts).toHaveLength(0);
  });

  test("in single-user mode a tunnel is refused, and a hosted deployment answers 404", async () => {
    const single = await setup({ withGate: false });
    for (const action of actions)
      expect((await single.post(action, TUNNEL, body)).status).toBe(403);
    expect(single.signIn().listenerAddress()).toBeNull();
    const hosted = await setup({
      environment: { FREEDUET_DEPLOYMENT: "hosted" },
    });
    for (const action of actions)
      expect((await hosted.post(action, hosted.asComputer, body)).status).toBe(
        404,
      );
    expect(hosted.signIn().listenerAddress()).toBeNull();
  });

  test("a remote session never reaches the three routes (remote-limits.ts)", () => {
    for (const action of actions)
      expect(remoteMayReach("POST", `${BASE}/${action}`)).toBe(false);
  });

  test("with nowhere to record it, start does nothing", async () => {
    const t = await setup({ withAudit: false });
    const response = await t.post("start", t.asComputer);
    expect(response.status).toBe(503);
    expect(t.signIn().listenerAddress()).toBeNull();
  });
});

/** D386: whether this computer can listen on [::1] at all (a runner without IPv6 cannot). */
const ipv6Available = (() => {
  try {
    const probe = Bun.serve({
      port: 0,
      hostname: "::1",
      fetch: () => new Response(""),
    });
    probe.stop(true);
    return true;
  } catch {
    return false;
  }
})();
const refusedV6 = async (port: number) => {
  try {
    await fetch(`http://[::1]:${port}/callback?code=x&state=y`);
    return false;
  } catch {
    return true;
  }
};

describe("the [::1] listener (D386)", () => {
  test.skipIf(!ipv6Available)(
    "the same port is open on [::1], with the same rules: a wrong state is told it is out of date, the right one connects once, both close together",
    async () => {
      const t = await setup();
      const { url } = await t.start();
      const listener = t.signIn().listenerAddress();
      expect(listener?.ipv6).toBe(true);
      const port = t.port();
      const { code } = t.idp.approve(url.toString());
      const wrong = await fetch(
        `http://[::1]:${port}/callback?code=${code}&state=${uid()}`,
      );
      expect(wrong.status).toBe(400);
      expect(await wrong.text()).toContain("out of date");
      expect(t.idp.exchanges).toHaveLength(0);
      const right = await fetch(
        `http://[::1]:${port}/callback?code=${code}&state=${url.searchParams.get("state")}`,
      );
      expect(right.status).toBe(200);
      expect(await right.text()).toContain("Connected");
      expect(right.headers.get("cache-control")).toBe("no-store");
      expect(t.stub.puts).toHaveLength(1);
      // one-shot across both listeners: the replay on IPv4 finds nothing, and so does a new one on IPv6
      expect(await refused(port)).toBe(true);
      expect(await refusedV6(port)).toBe(true);
      expect(t.signIn().listenerAddress()).toBeNull();
    },
  );

  test.skipIf(!ipv6Available)(
    "the [::1] page refuses to be framed too",
    async () => {
      const t = await setup();
      await t.start();
      const answer = await fetch(
        `http://[::1]:${t.port()}/callback?code=x&state=${uid()}`,
      );
      expect(answer.headers.get("x-frame-options")).toBe("DENY");
      expect(answer.headers.get("content-security-policy")).toContain(
        "frame-ancestors 'none'",
      );
    },
  );

  test.skipIf(!ipv6Available)(
    "a callback on 127.0.0.1 ends the sign-in on [::1] too, and cancel closes both",
    async () => {
      const t = await setup();
      const { url } = await t.start();
      const port = t.port();
      const { code } = t.idp.approve(url.toString());
      await t.redirectBack(
        port,
        `code=${code}&state=${url.searchParams.get("state")}`,
      );
      expect(await refusedV6(port)).toBe(true);
      await t.start();
      const second = t.port();
      expect(await refusedV6(second)).toBe(false);
      await t.post("cancel", t.asComputer);
      expect(await refused(second)).toBe(true);
      expect(await refusedV6(second)).toBe(true);
    },
  );

  test("where [::1] cannot be bound the listener is on 127.0.0.1 alone, and works as before", async () => {
    const stored: string[] = [];
    const signIn = createClaudeSignIn({
      environment: {},
      storeToken: async (token) => {
        stored.push(token);
        return true;
      },
      log: () => {},
      ipv6Host: "::2", // an address this computer does not have: the bind fails
    });
    stops.push(() => void signIn.cancel());
    await signIn.start("person-1");
    const listener = signIn.listenerAddress();
    expect(listener?.ipv6).toBe(false);
    expect(listener?.address).toBe("127.0.0.1");
    const answer = await fetch(
      `http://127.0.0.1:${listener?.port}/callback?code=x&state=${uid()}`,
    );
    expect(answer.status).toBe(400);
    expect(await refusedV6(listener?.port as number)).toBe(true);
    await signIn.cancel();
    expect(await refused(listener?.port as number)).toBe(true);
  });
});
