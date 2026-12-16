/** D379: `POST /api/freeduet/updates/check`. Administrators only; GitHub, git and the clock are faked. */
import { describe, expect, test } from "bun:test";
import { createMiddleware } from "hono/factory";
import { Hono } from "hono";
import {
  createUpdatesRoutes,
  isLater,
  LATEST_RELEASE_URL,
  UPDATE_COMMAND,
} from "../src/freeduet/updates-routes";

const FOLDER = "/srv/freeduet/openbot/server/src/freeduet";

type Asked = { url: string; init: RequestInit };

/** A small app with the route mounted, the person's role set by the test, and every outside call faked. */
function setup(options: {
  role?: "admin" | "member";
  describe?: string | Error;
  environment?: Record<string, string | undefined>;
  latest?: { status: number; body: string } | Error;
  start?: number;
}) {
  const asked: Asked[] = [];
  const gitCalls: { args: readonly string[]; options: unknown }[] = [];
  let clock = options.start ?? 1_000_000;
  const requireUser = createMiddleware(async (context, next) => {
    context.set("actor", {
      id: "test-person",
      role: options.role ?? "admin",
    } as never);
    await next();
  });
  const fetchStub = async (url: string, init: RequestInit) => {
    asked.push({ url, init });
    const latest = options.latest ?? {
      status: 200,
      body: JSON.stringify({ tag_name: "v0.2.4" }),
    };
    if (latest instanceof Error) throw latest;
    return new Response(latest.body, { status: latest.status });
  };
  const runGit = async (args: readonly string[], opts: unknown) => {
    gitCalls.push({ args, options: opts });
    if (options.describe instanceof Error) throw options.describe;
    return options.describe ?? "v0.2.3-5-gabc1234\n";
  };
  const app = new Hono();
  app.route(
    "/api/freeduet/updates",
    createUpdatesRoutes(requireUser, {
      fetch: fetchStub,
      runGit,
      environment: options.environment ?? {},
      now: () => clock,
      folder: FOLDER,
    }),
  );
  return {
    app,
    asked,
    gitCalls,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

const post = (app: Hono) =>
  app.request("/api/freeduet/updates/check", { method: "POST" });

describe("who may check", () => {
  test("a person who is not an administrator is refused with 403, and nothing is fetched", async () => {
    const { app, asked, gitCalls } = setup({ role: "member" });
    const response = await post(app);
    expect(response.status).toBe(403);
    expect(asked).toHaveLength(0);
    expect(gitCalls).toHaveLength(0);
  });

  test("no GitHub call without the POST: a GET is not a route", async () => {
    const { app, asked } = setup({});
    const response = await app.request("/api/freeduet/updates/check");
    expect(response.status).toBe(404);
    expect(asked).toHaveLength(0);
  });
});

describe("the answer", () => {
  test("a newer release is out: newer is true and the command is given", async () => {
    const { app, asked } = setup({ describe: "v0.2.3-5-gabc1234\n" });
    const response = await post(app);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      current: "v0.2.3",
      latest: "v0.2.4",
      newer: true,
      command: UPDATE_COMMAND,
    });
    expect(UPDATE_COMMAND).toBe("bash scripts/update.sh");
    expect(asked).toHaveLength(1);
  });

  test("the same release: newer is false", async () => {
    const { app } = setup({ describe: "v0.2.4\n" });
    expect(await (await post(app)).json()).toMatchObject({
      ok: true,
      current: "v0.2.4",
      latest: "v0.2.4",
      newer: false,
    });
  });

  test("the current version ahead of the newest release (a later commit of the same tag): newer is false", async () => {
    const { app } = setup({ describe: "v0.2.4-123-gabc\n" });
    expect(await (await post(app)).json()).toMatchObject({
      ok: true,
      current: "v0.2.4",
      latest: "v0.2.4",
      newer: false,
    });
  });

  test("a GitHub 500 gives github_error, and GitHub's own text is not passed on", async () => {
    const { app } = setup({
      latest: { status: 500, body: "<html>internal secret text</html>" },
    });
    const response = await post(app);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: false,
      reason: "github_error",
    });
  });

  test("a network error gives offline", async () => {
    const { app } = setup({ latest: new TypeError("fetch failed") });
    expect(await (await post(app)).json()).toEqual({
      ok: false,
      reason: "offline",
    });
  });

  test("a tag that does not match the pattern gives bad_answer", async () => {
    const { app } = setup({
      latest: {
        status: 200,
        body: JSON.stringify({ tag_name: "v0.2.4<script>" }),
      },
    });
    expect(await (await post(app)).json()).toEqual({
      ok: false,
      reason: "bad_answer",
    });
  });

  test("an answer that is not JSON gives bad_answer", async () => {
    const { app } = setup({ latest: { status: 200, body: "not json" } });
    expect(await (await post(app)).json()).toEqual({
      ok: false,
      reason: "bad_answer",
    });
  });
});

describe("the current version", () => {
  test("with no tag, FREEDUET_VERSION is used", async () => {
    const { app } = setup({
      describe: "abc1234\n",
      environment: { FREEDUET_VERSION: "0.2.3" },
    });
    expect(await (await post(app)).json()).toMatchObject({
      current: "v0.2.3",
      newer: true,
    });
  });

  test("with no git and no FREEDUET_VERSION the current version is unknown, and the newest release is still shown", async () => {
    const { app } = setup({ describe: new Error("git missing") });
    expect(await (await post(app)).json()).toEqual({
      ok: true,
      current: "unknown",
      latest: "v0.2.4",
      newer: true,
      command: UPDATE_COMMAND,
    });
  });
});

describe("git is run with fixed arguments", () => {
  test("execFile-style call: git describe with fixed arguments, a 5 s timeout and the folder of the server", async () => {
    const { app, gitCalls } = setup({});
    await post(app);
    expect(gitCalls).toEqual([
      {
        args: ["describe", "--tags", "--always"],
        options: { cwd: FOLDER, timeout: 5000 },
      },
    ]);
  });
});

describe("GitHub is asked once, in a fixed way", () => {
  test("the URL is the constant release address, and only the fixed User-Agent is sent", async () => {
    const { app, asked } = setup({});
    await post(app);
    expect(asked[0].url).toBe(LATEST_RELEASE_URL);
    expect(LATEST_RELEASE_URL).toBe(
      "https://api.github.com/repos/MarcoDeliaBot/freeduet/releases/latest",
    );
    expect(asked[0].init.headers).toEqual({ "User-Agent": "FreeDuet" });
    expect(asked[0].init.credentials).toBeUndefined();
  });

  test("a second press within 60 seconds gets the kept answer and does not fetch again", async () => {
    const { app, asked, advance } = setup({});
    const first = await (await post(app)).json();
    advance(30_000);
    const second = await (await post(app)).json();
    expect(second).toEqual(first);
    expect(asked).toHaveLength(1);
  });

  test("a press after 60 seconds fetches again", async () => {
    const { app, asked, advance } = setup({});
    await post(app);
    advance(60_000);
    await post(app);
    expect(asked).toHaveLength(2);
  });

  test("two presses at the same moment share one call to GitHub", async () => {
    const { app, asked } = setup({});
    const [a, b] = await Promise.all([post(app), post(app)]);
    expect(await a.json()).toEqual(await b.json());
    expect(asked).toHaveLength(1);
  });
});

describe("isLater compares numbers, not text", () => {
  test("v0.10.0 is later than v0.9.1, and equal releases are not later", () => {
    expect(isLater("v0.10.0", "v0.9.1")).toBe(true);
    expect(isLater("v0.2.4", "v0.2.4")).toBe(false);
    expect(isLater("v0.2", "v0.2.0")).toBe(false);
    expect(isLater("v1.0", "v0.9.9")).toBe(true);
  });
});
