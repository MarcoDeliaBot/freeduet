import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { createCommandSeal } from "../../agent-computer/src/command-seal";
import { mintRunAssertion } from "../src/agents/callback-token";
import type { AuditEventInput, AuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { decidingEntry } from "../src/auth/remote-limits";
import {
  ActionRefusedError,
  createComputerGateway,
} from "../src/computer/gateway";
import type { ComputerProvider } from "../src/computer/provider";
import { encryptSecret } from "../src/credentials";
import { createDatabase } from "../src/db/client";
import { users } from "../src/db/schema/core";
import {
  createNoCardSwitch,
  noCardSiteRefusal,
} from "../src/passwords/no-card";
import {
  createPasswordRoutes,
  createSignInRoutes,
} from "../src/passwords/routes";
import { createSignInService } from "../src/passwords/service";
import { createPasswordStore } from "../src/passwords/store";
import { PUBLIC_EXAMPLE_KEY } from "../src/programs/switch";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * "Type with no card" (D481), from the person's route to the computer, against a real database, the real
 * computer gateway and the computer's own seal (`agent-computer/src/command-seal.ts`) over a temporary folder.
 * Only the browser is faked. A "reset" removes the container: the profiles folder and the seal's memory.
 */
const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `no-card-${randomUUID()}`;
const owner = `${prefix}-owner`;
const other = `${prefix}-other`;
const KEY = Buffer.alloc(32, 9).toString("base64");
const PASSWORD = "Tr0ub4dor&3-never-in-the-trail";
const USERNAME = "alice.private@example.test";
const SITE = "https://accounts.example.com";
const store = createPasswordStore(database);
const roots: string[] = [];

beforeAll(async () => {
  await database.insert(users).values([
    { id: owner, email: `${owner}@example.test` },
    { id: other, email: `${other}@example.test` },
  ]);
});
afterEach(async () => {
  await database
    .update(users)
    .set({ preferences: {} })
    .where(inArray(users.id, [owner, other]));
});
afterAll(async () => {
  await database.delete(users).where(inArray(users.id, [owner, other]));
  await database.$client.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

type Options = {
  /** Steps that fail, once switched on. */
  fail?: Set<"reset" | "seal" | "unseal" | "fill">;
  /** The reset removes the container but not the profile volume. */
  volumeStays?: boolean;
  containerPerMember?: boolean;
  encryptionKey?: string;
  passwordField?: boolean;
};

async function setup(options: Options = {}) {
  const root = await mkdtemp(join(tmpdir(), "no-card-"));
  roots.push(root);
  const profiles = join(root, "profiles");
  await mkdir(profiles);
  const botId = `bot-${randomUUID()}`;
  const fail = options.fail ?? new Set();
  const key = options.encryptionKey ?? KEY;
  const calls: string[] = [];
  const fills: Record<string, string>[] = [];
  const newSeal = () =>
    createCommandSeal({
      profilesDirectory: profiles,
      ownContainer: true,
      closeBrowsers: async () => {},
    });
  let seal = newSeal();

  const provider: ComputerProvider = {
    name: "Docker supervisor",
    isolation: "per-bot",
    locate: async () => "http://agent-computer:4100",
    status: async (id) => ({ botId: id, state: "ready" }),
    stop: async () => ({ wasRunning: true }),
    reset: async () => {
      calls.push("reset");
      if (fail.has("reset")) throw new Error("supervisor down");
      if (!options.volumeStays) {
        await rm(profiles, { recursive: true, force: true });
        await mkdir(profiles);
      }
      seal = newSeal();
      return { cleared: true };
    },
    list: async () => [],
  };
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    const step = path.split("/").at(-1) as "seal" | "unseal";
    calls.push(`${init?.method ?? "GET"} ${path}`);
    if (path === "/computers/seal" && (init?.method ?? "GET") === "GET")
      return Response.json(seal.status());
    if (path === "/computers/seal" || path === "/computers/unseal") {
      if (fail.has(step))
        return Response.json({ error: "no" }, { status: 500 });
      const done = await seal[step](body.key);
      return done.ok
        ? Response.json(done)
        : Response.json({ error: done.error }, { status: 409 });
    }
    if (path === "/exec") {
      if (seal.sealed())
        return Response.json({ error: "sealed" }, { status: 403 });
      seal.noteCommand();
      return Response.json({ exitCode: 0, stdout: "ran", stderr: "" });
    }
    if (path === "/sign-in/fill-sealed" || path === "/sign-in/fill") {
      if (path.endsWith("sealed") && !seal.holds(body.key))
        return Response.json({ error: "not sealed" }, { status: 409 });
      fills.push({ path, ...body });
      await writeFile(join(profiles, "session"), "signed in");
      return Response.json({
        submitted: !fail.has("fill"),
        passwordFieldVisible: options.passwordField === true,
        codeRequested: false,
        url: `${SITE}/home`,
      });
    }
    return Response.json({ error: "Not found." }, { status: 404 });
  }) as unknown as typeof fetch;

  const trail: AuditEventInput[] = [];
  const audit: AuditStore = { insert: async (e) => void trail.push(e) };
  const switches: { current?: ReturnType<typeof createNoCardSwitch> } = {};
  const gateway = createComputerGateway({
    provider,
    fetchImpl,
    auditStore: audit,
    policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
    commandsOff: async (id) =>
      (await switches.current?.commandsOff(id)) ?? true,
  });
  const noCard = createNoCardSwitch({
    database,
    logins: store,
    computer: gateway,
    containerPerMember: options.containerPerMember ?? true,
    encryptionKey: key,
    ownAddresses: ["https://freeduet.example.net"],
    audit,
  });
  switches.current = noCard;
  const service = createSignInService({
    store,
    gateway,
    noCard,
    encryptionKey: key,
    auditStore: audit,
  });
  const login = await store.saveLogin({
    ownerUserId: owner,
    origin: SITE,
    username: `${botId}-${USERNAME}`,
    encryptedPassword: await encryptSecret(key, PASSWORD),
  });

  const requireUser = async (
    context: { set: (k: "actor", v: unknown) => void },
    next: () => Promise<void>,
  ) => {
    context.set("actor", { id: owner, email: `${owner}@example.test` });
    await next();
  };
  const app = new Hono<{ Variables: AppVariables }>();
  app.route(
    "/api/sign-in-requests",
    createSignInRoutes(service, requireUser as never, async () => true, key),
  );
  app.route(
    "/api/passwords",
    createPasswordRoutes(service, requireUser as never, {
      switch: noCard,
      canUseBot: async () => true,
    }),
  );
  const send = (method: string, path: string, body?: unknown) =>
    app.request(path, {
      method,
      ...(body
        ? {
            body: JSON.stringify(body),
            headers: { "content-type": "application/json" },
          }
        : {}),
    });
  const on = () =>
    send("PUT", `/api/passwords/no-card/${botId}`, {
      loginId: login.id,
      confirm: true,
    });
  const off = () => send("DELETE", `/api/passwords/no-card/${botId}`);
  const actor = { id: owner, userId: owner };
  const command = () => gateway.runCommand(botId, actor, { command: "id" });

  /** The open chat asking to be signed in, with the run it holds; `change` spoils one thing about it. */
  async function ask(
    change: {
      assertion?: Record<string, unknown>;
      messageId?: string;
      site?: string;
      run?: null;
      answered?: boolean;
    } = {},
  ) {
    const site = change.site ?? SITE;
    const threadId = "thread-1";
    const run = {
      threadId,
      runId: "run-1",
      toolCallId: "call-1",
      toolName: "computer_request_sign_in",
      args: { site },
      messages: [
        {
          id: change.messageId ?? "typed-1",
          role: "user",
          content: "Sign in to my account",
        },
        {
          id: "a1",
          role: "assistant",
          toolCalls: [
            {
              id: "call-1",
              type: "function",
              function: {
                name: "computer_request_sign_in",
                arguments: JSON.stringify({ site }),
              },
            },
          ],
        },
        ...(change.answered
          ? [{ id: "t1", role: "tool", toolCallId: "call-1", content: "{}" }]
          : []),
      ],
      state: {},
      context: [],
      forwardedProps: {
        openbotRun: mintRunAssertion(
          {
            botId,
            actorId: owner,
            runId: "run-1",
            threadId,
            watched: Date.now(),
            ...change.assertion,
          } as never,
          key,
        ),
      },
    };
    const response = await send("POST", "/api/sign-in-requests", {
      botId,
      site,
      toolCallId: "call-1",
      ...(change.run === null ? {} : { run }),
    });
    return (await response.json()) as {
      status: string;
      outcome: string | null;
    };
  }

  return {
    botId,
    login,
    noCard,
    gateway,
    service,
    calls,
    fills,
    trail,
    fail,
    send,
    on,
    off,
    ask,
    command,
    profiles,
    seal: () => seal,
  };
}

describe("off by default", () => {
  test("commands run and a sign-in waits for the person's form", async () => {
    const t = await setup();
    expect((await t.command()).stdout).toContain("ran");
    expect((await t.ask()).status).toBe("pending");
    expect(t.fills).toEqual([]);
  });
});

describe("switching it on", () => {
  test("needs the person's confirmation", async () => {
    const t = await setup();
    const response = await t.send("PUT", `/api/passwords/no-card/${t.botId}`, {
      loginId: t.login.id,
    });
    expect(response.status).toBe(400);
    expect(await t.noCard.list(owner)).toEqual([]);
    expect(t.calls).toEqual([]);
  });

  test("resets the computer and seals it before the state is on, and commands stop", async () => {
    const t = await setup();
    expect((await t.on()).status).toBe(200);
    expect(t.calls).toEqual([
      "GET /computers/seal",
      "reset",
      "POST /computers/seal",
    ]);
    expect(t.seal().sealed()).toBe(true);
    const [view] = await t.noCard.list(owner);
    expect(view?.state).toBe("on");
    expect(JSON.stringify(view)).not.toContain('"key"');
    await expect(t.command()).rejects.toThrow(ActionRefusedError);
    await expect(
      t.gateway.renderPage(t.botId, { id: owner }, { path: "out/a.html" }),
    ).rejects.toThrow(ActionRefusedError);
    expect(t.calls.filter((c) => c.includes("/exec"))).toEqual([]);
    expect(t.calls.filter((c) => c.includes("/render"))).toEqual([]);
    expect(
      t.trail.some(
        (row) =>
          row.eventType === "configuration.changed" &&
          row.payload.change === "no_card_on",
      ),
    ).toBe(true);
  });

  test("a failure between the reset and the seal leaves commands off and types nothing", async () => {
    for (const step of ["reset", "seal"] as const) {
      const t = await setup({ fail: new Set([step]) });
      expect((await t.on()).status).toBe(409);
      expect((await t.noCard.list(owner))[0]?.state).toBe("turning_on");
      await expect(t.command()).rejects.toThrow(ActionRefusedError);
      expect((await t.ask()).status).toBe("pending");
      expect(t.fills).toEqual([]);
      // Pressing again finishes it.
      t.fail.clear();
      expect((await t.on()).status).toBe(200);
      await database
        .update(users)
        .set({ preferences: {} })
        .where(eq(users.id, owner));
    }
  });

  test.each([
    ["a computer shared by members", { containerPerMember: false }],
    ["the public example key", { encryptionKey: PUBLIC_EXAMPLE_KEY }],
  ] as const)("is refused with %s", async (_name, options) => {
    const t = await setup(options);
    const response = await t.on();
    expect(response.ok).toBe(false);
    expect(await t.noCard.list(owner)).toEqual([]);
    expect(t.calls).not.toContain("reset");
  });

  test("one login goes to one member, and one member to one person", async () => {
    const t = await setup();
    await t.on();
    const second = await t.send("PUT", "/api/passwords/no-card/another-bot", {
      loginId: t.login.id,
      confirm: true,
    });
    expect(second.status).toBe(409);
    await expect(
      t.noCard.turnOn(
        other,
        { id: other },
        {
          botId: t.botId,
          loginId: (
            await store.saveLogin({
              ownerUserId: other,
              origin: SITE,
              username: "bob",
              encryptedPassword: await encryptSecret(KEY, PASSWORD),
            })
          ).id,
        },
      ),
    ).rejects.toThrow(/Another person/);
    // Somebody else's saved login is not found.
    await expect(
      t.noCard.turnOn(
        other,
        { id: other },
        {
          botId: "x",
          loginId: t.login.id,
        },
      ),
    ).rejects.toThrow(/no such saved login/);
  });

  test.each([
    "http://accounts.example.com",
    "https://localhost",
    "https://127.0.0.1",
    "https://192.168.1.10",
    "https://[::1]",
    "https://router",
    "https://nas.local",
    "https://freeduet.example.net",
    "https://www.freeduet.example.net",
  ])("never for %s", (origin) => {
    expect(
      noCardSiteRefusal(origin, ["https://freeduet.example.net"]),
    ).toBeString();
  });
});

describe("switching it off", () => {
  test("resets and unseals before commands come back", async () => {
    const t = await setup();
    await t.on();
    await t.ask();
    t.calls.length = 0;
    expect((await t.off()).status).toBe(200);
    expect(t.calls).toEqual(["reset", "POST /computers/unseal"]);
    expect(await t.noCard.list(owner)).toEqual([]);
    expect(existsSync(join(t.profiles, "session"))).toBe(false);
    expect((await t.command()).stdout).toContain("ran");
  });

  test("a failure at either step leaves commands off", async () => {
    for (const step of ["reset", "unseal"] as const) {
      const t = await setup();
      await t.on();
      await t.ask();
      t.fail.add(step);
      expect((await t.off()).status).toBe(409);
      expect((await t.noCard.list(owner))[0]?.state).toBe("turning_off");
      await expect(t.command()).rejects.toThrow(ActionRefusedError);
      // Nothing is typed while it is being switched off.
      const before = t.fills.length;
      await t.ask();
      expect(t.fills.length).toBe(before);
      t.fail.clear();
      expect((await t.off()).status).toBe(200);
      await database
        .update(users)
        .set({ preferences: {} })
        .where(eq(users.id, owner));
    }
  });

  test("a profile volume the reset left behind is emptied before the seal is lifted", async () => {
    const t = await setup({ volumeStays: true });
    await t.on();
    await t.ask();
    expect(existsSync(join(t.profiles, "session"))).toBe(true);
    await t.off();
    expect(existsSync(join(t.profiles, "session"))).toBe(false);
    expect(t.seal().sealed()).toBe(false);
  });

  test("a preference lost by another road leaves the computer itself refusing commands", async () => {
    const t = await setup();
    await t.on();
    await database
      .update(users)
      .set({ preferences: {} })
      .where(eq(users.id, owner));
    await expect(t.command()).rejects.toThrow(/sealed/);
  });
});

describe("typing with no card", () => {
  test("in the person's own live turn the login is typed, and the trail names member and site only", async () => {
    const t = await setup();
    await t.on();
    const answer = await t.ask();
    expect(answer.status).toBe("signed_in");
    expect(answer.outcome).toContain("with no card");
    expect(t.fills).toHaveLength(1);
    expect(t.fills[0]).toMatchObject({
      path: "/sign-in/fill-sealed",
      origin: SITE,
      password: PASSWORD,
    });
    expect(t.fills[0]).not.toHaveProperty("alsoPostsTo");
    const used = t.trail.find(
      (row) => row.eventType === "computer.sign_in_completed",
    );
    expect(used?.payload).toMatchObject({
      bot: t.botId,
      site: SITE,
      noCard: true,
    });
    expect(JSON.stringify(t.trail)).not.toContain(PASSWORD);
    expect(JSON.stringify(t.trail)).not.toContain(USERNAME);
    expect(JSON.stringify(answer.outcome)).not.toContain(PASSWORD);
  });

  test.each([
    ["no run at all", { run: null }],
    ["a turn nobody is watching", { assertion: { watched: undefined } }],
    ["a routine", { assertion: { initiator: { kind: "routine", id: "r1" } } }],
    [
      "a trigger",
      { assertion: { initiator: { kind: "responsibility", id: "t1" } } },
    ],
    ["a remote session", { assertion: { initiator: { kind: "remote" } } }],
    [
      "a hand-off",
      {
        assertion: {
          initiator: { kind: "handoff", id: "iris" },
          depth: 1,
          handoff: { key: "k", owner: "o" },
        },
      },
    ],
    ["another member's run", { assertion: { botId: "someone-else" } }],
    ["another person's run", { assertion: { actorId: "someone-else" } }],
    ["another conversation", { assertion: { threadId: "thread-2" } }],
    ["a dictated message", { messageId: "voice-1" }],
    ["a call already answered", { answered: true }],
    ["another site", { site: "https://example.org" }],
  ])("%s gets the card", async (_name, change) => {
    const t = await setup();
    await t.on();
    expect((await t.ask(change as never)).status).toBe("pending");
    expect(t.fills).toEqual([]);
  });

  test("a sign-in that does not work is not tried again by itself", async () => {
    const t = await setup({ passwordField: true });
    await t.on();
    expect((await t.ask()).status).toBe("pending");
    expect((await t.ask()).status).toBe("pending");
    expect(t.fills).toHaveLength(1);
    expect(
      t.trail.find((row) => row.eventType === "computer.sign_in_failed")
        ?.payload,
    ).toMatchObject({ bot: t.botId, site: SITE, noCard: true });
  });
});

describe("saving under the public example key", () => {
  test("is refused, and says how to replace the key", async () => {
    const t = await setup({ encryptionKey: PUBLIC_EXAMPLE_KEY });
    const request = await t.service.request({
      ownerUserId: owner,
      botId: t.botId,
      site: "https://new.example.com",
      actor: { id: owner },
    });
    await expect(
      t.service.submit(
        owner,
        request.id,
        { id: owner },
        {
          username: "a",
          password: PASSWORD,
          save: true,
        },
      ),
    ).rejects.toThrow(/rekey-vault/);
    expect(await store.logins(owner, "https://new.example.com")).toEqual([]);
  });
});

describe("who can reach the switch", () => {
  test.each([
    ["GET", "api/passwords/no-card"],
    ["PUT", "api/passwords/no-card/bot"],
    ["DELETE", "api/passwords/no-card/bot"],
    ["POST", "api/sign-in-requests"],
  ])("a remote session is refused %s %s", (method, path) => {
    expect(decidingEntry(method, path.split("/"))?.verdict).toBe("refuse");
  });

  test("only the person's route calls turnOn and turnOff: no tool, routine or connector", () => {
    const source = join(import.meta.dir, "../src");
    const callers = readdirSync(source, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .filter((file) =>
        /\.(turnOn|turnOff)\(/.test(readFileSync(join(source, file), "utf8")),
      );
    expect(callers).toEqual(["passwords/routes.ts"]);
  });

  test("the server is wired to refuse commands, and the headless tool types nothing", () => {
    const source = join(import.meta.dir, "../src");
    const index = readFileSync(join(source, "index.ts"), "utf8");
    expect(index).toContain("noCardSwitch ? noCardSwitch.commandsOff(botId)");
    expect(
      readFileSync(join(source, "computer/headless-tools.ts"), "utf8"),
    ).not.toContain("typeWithNoCard");
  });
});
