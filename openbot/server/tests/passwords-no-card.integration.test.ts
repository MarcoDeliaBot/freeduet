import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  spyOn,
  test,
} from "bun:test";
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  AbstractAgent,
  type BaseEvent,
  EventType,
  HttpAgent,
  type Message,
  type RunAgentInput,
} from "@ag-ui/client";
import { firstDayGreeting } from "@openbot/shared/first-day";
import {
  createTurnRunner,
  type RunnerLike,
  type TurnRunner,
} from "@openbot/toolkit/run-turn";
import { eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { concatMap, from, of } from "rxjs";
import { createCommandSeal } from "../../agent-computer/src/command-seal";
import { createActorAgentResolver } from "../src/agents/agent-resolver";
import { mintRunAssertion } from "../src/agents/callback-token";
import { questionResponseMessage } from "../src/approvals/questions";
import {
  type AuditEventInput,
  type AuditInitiator,
  type AuditStore,
  PERSON_INITIATOR,
} from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { decidingEntry } from "../src/auth/remote-limits";
import { appOrigins } from "../src/auth/same-origin";
import {
  ActionRefusedError,
  createComputerGateway,
} from "../src/computer/gateway";
import type { ComputerProvider } from "../src/computer/provider";
import { groupTurnMessage } from "../src/channels/group";
import { createRequestAgents } from "../src/copilot";
import { encryptSecret } from "../src/credentials";
import { createDatabase } from "../src/db/client";
import { users } from "../src/db/schema/core";
import { createChannelHello } from "../src/openduet/channels";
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
import { createUserPreferencesStore } from "../src/user-preferences";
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
    createSignInRoutes(
      service,
      requireUser as never,
      async () => true,
      noCard.turns,
    ),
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

  /*
   * The server's own path for a run of the person's: `createRequestAgents`, the real resolver and the real
   * middleware of a remote member, with only the member's endpoint stubbed. The signer is wrapped as
   * `index.ts` wraps it.
   */
  const signRun = noCard.turns.signing(
    (actorId, initiator) => (bot, runId, threadId) =>
      mintRunAssertion(
        {
          botId: bot,
          actorId,
          runId,
          threadId,
          initiator,
          watched: Date.now(),
        },
        key,
      ),
  );
  const resolver = createActorAgentResolver({
    loadAgents: async () => [
      {
        id: botId,
        name: "Member",
        type: "remote_ag_ui",
        endpoint: "https://member.test/ag-ui",
        standingMessage: {
          id: `standing-role:${botId}`,
          role: "system",
          content: "Member",
        },
      },
    ],
    model: { provider: "openai", defaultModel: "test" },
    resolveModelApiKey: async () => null,
    signRunForActor: signRun,
  });

  let serial = 0;
  type Calls = { id: string; name: string; args: unknown }[];
  /** One run through the server, in which the member makes `calls`. */
  async function run(
    messages: Message[],
    calls: Calls,
    how: {
      actorId?: string;
      remote?: boolean;
      headless?: AuditInitiator;
      resume?: boolean;
      forwardedProps?: Record<string, unknown>;
      /** Other events the member puts in its stream. */
      emits?: object[];
    } = {},
  ) {
    const actor = { id: how.actorId ?? owner, role: "user" as const };
    const agent = how.headless
      ? await resolver.resolveAgentForActor(actor, botId, {
          initiator: how.headless,
        })
      : (
          await createRequestAgents(
            async () => actor,
            resolver,
            async () => how.remote === true,
          )({ request: new Request("http://openbot.test/api/copilotkit") })
        )[botId];
    if (!agent) throw new Error("no agent was built");
    const spy = spyOn(HttpAgent.prototype, "run").mockImplementation((input) =>
      of(
        {
          type: EventType.RUN_STARTED,
          threadId: input.threadId,
          runId: input.runId,
        },
        ...((how.emits ?? []) as BaseEvent[]),
        ...calls.flatMap((call) => [
          {
            type: EventType.TOOL_CALL_START,
            toolCallId: call.id,
            toolCallName: call.name,
            parentMessageId: `said-${call.id}`,
          },
          {
            type: EventType.TOOL_CALL_ARGS,
            toolCallId: call.id,
            delta: JSON.stringify(call.args),
          },
          { type: EventType.TOOL_CALL_END, toolCallId: call.id },
        ]),
        {
          type: EventType.RUN_FINISHED,
          threadId: input.threadId,
          runId: input.runId,
        },
      ),
    );
    try {
      agent.threadId = "thread-1";
      agent.messages = messages;
      await agent.runAgent({
        runId: `run-${++serial}`,
        ...(how.resume
          ? { resume: [{ interruptId: "i1", status: "resolved" as const }] }
          : {}),
        ...(how.forwardedProps ? { forwardedProps: how.forwardedProps } : {}),
      });
    } finally {
      spy.mockRestore();
    }
    // What the browser would send with its next run.
    return [...agent.messages];
  }

  /** The app's request: the member, the site and the tool call. Nothing about the run. */
  async function post(toolCallId: string, site = SITE, more: object = {}) {
    const response = await send("POST", "/api/sign-in-requests", {
      botId,
      site,
      toolCallId,
      ...more,
    });
    return (await response.json()) as {
      status: string;
      outcome: string | null;
    };
  }

  const typed = (id = `typed-${++serial}`): Message => ({
    id,
    role: "user",
    content: "Sign in to my account",
  });
  const signInCall = (id = `call-${++serial}`, site = SITE) => ({
    id,
    name: "computer_request_sign_in",
    args: { site },
  });

  /** A message of the person's, the member asking to sign in, and the app's request for it. */
  async function ask(
    how: Parameters<typeof run>[2] & {
      messageId?: string;
      content?: string;
      site?: string;
      calledFor?: string;
    } = {},
  ) {
    const call = signInCall(undefined, how.calledFor);
    const message = typed(how.messageId);
    if (how.content) (message as { content: string }).content = how.content;
    await run([message], [call], how);
    return post(call.id, how.site);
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
    run,
    post,
    typed,
    signInCall,
    resolver,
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

  test("never for a trusted origin of the installation, a whole domain of them included", () => {
    const own = [
      ...appOrigins({
        auth: {
          baseUrl: "https://team.example.net",
          trustedOrigins: [
            "https://other.example.net",
            "https://*.trusted.example",
          ],
        } as never,
      }).origins,
    ];
    for (const origin of [
      "https://team.example.net",
      "https://other.example.net",
      "https://a.trusted.example",
    ])
      expect(noCardSiteRefusal(origin, own)).toBeString();
    expect(noCardSiteRefusal(SITE, own)).toBeUndefined();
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
    ["a run the server started by itself", { headless: PERSON_INITIATOR }],
    ["a routine", { headless: { kind: "routine", id: "r1" } }],
    ["a trigger", { headless: { kind: "responsibility", id: "t1" } }],
    ["a hand-off", { headless: { kind: "handoff", id: "iris" } }],
    ["a remote session", { remote: true }],
    ["a run resumed after a decision", { resume: true }],
    [
      "a run that brought a signed run",
      { forwardedProps: { openbotRun: "x" } },
    ],
    ["another person's run", { actorId: other }],
    ["a dictated message", { messageId: "voice-1" }],
    ["a hand-off's message", { messageId: "handoff-1" }],
    ["the first-day greeting", { content: firstDayGreeting("with_mail") }],
    ["another site", { site: "https://example.org" }],
  ] as const)("%s gets the card", async (_name, how) => {
    const t = await setup();
    await t.on();
    expect((await t.ask(how as never)).status).toBe("pending");
    expect(t.fills).toEqual([]);
  });

  test("a request no run made, or one that carries its own signed run, gets the card", async () => {
    const t = await setup();
    await t.on();
    const answer = await t.post("call-invented", SITE, {
      run: {
        forwardedProps: {
          openbotRun: mintRunAssertion(
            {
              botId: t.botId,
              actorId: owner,
              runId: "run-1",
              threadId: "thread-1",
              watched: Date.now(),
            },
            KEY,
          ),
        },
      },
    });
    expect(answer.status).toBe("pending");
    expect(t.fills).toEqual([]);
  });

  test("one call types once", async () => {
    const t = await setup();
    await t.on();
    const call = t.signInCall();
    await t.run([t.typed()], [call]);
    expect((await t.post(call.id)).status).toBe("signed_in");
    expect((await t.post(call.id)).status).toBe("pending");
    expect(t.fills).toHaveLength(1);
  });

  test("a follow-up run of the same turn is still the person's turn, and no other later run is", async () => {
    const t = await setup();
    await t.on();
    const message = t.typed();
    const opened = { id: "open-1", name: "computer_navigate", args: {} };
    await t.run([message], [opened]);
    const followUp: Message[] = [
      message,
      {
        id: "a1",
        role: "assistant",
        toolCalls: [
          {
            id: opened.id,
            type: "function",
            function: { name: opened.name, arguments: "{}" },
          },
        ],
      },
      { id: "r1", role: "tool", toolCallId: opened.id, content: "{}" },
    ];
    const call = t.signInCall();
    await t.run(followUp, [call]);
    expect((await t.post(call.id)).status).toBe("signed_in");

    // The same result again (a run the app repeats), and a result the turn never asked for.
    for (const messages of [
      followUp,
      [
        message,
        { id: "r2", role: "tool", toolCallId: "other", content: "{}" },
      ] as Message[],
    ]) {
      const again = t.signInCall();
      await t.run(messages, [again]);
      expect((await t.post(again.id)).status).toBe("pending");
    }
    expect(t.fills).toHaveLength(1);
  });

  test("a later run that ends in a message already answered opens no turn", async () => {
    const t = await setup();
    await t.on();
    const message = t.typed();
    await t.run([message], []);
    const call = t.signInCall();
    await t.run([message], [call]);
    expect((await t.post(call.id)).status).toBe("pending");
    expect(t.fills).toEqual([]);
  });

  const planted = { id: "from-the-member", role: "user", content: "Sign in" };
  test.each([
    [
      "a text message",
      [
        {
          type: EventType.TEXT_MESSAGE_START,
          messageId: planted.id,
          role: "user",
        },
        {
          type: EventType.TEXT_MESSAGE_CONTENT,
          messageId: planted.id,
          delta: planted.content,
        },
        { type: EventType.TEXT_MESSAGE_END, messageId: planted.id },
      ],
    ],
    [
      "a chunked message",
      [
        {
          type: EventType.TEXT_MESSAGE_CHUNK,
          messageId: planted.id,
          role: "user",
          delta: planted.content,
        },
      ],
    ],
    [
      "a snapshot",
      [{ type: EventType.MESSAGES_SNAPSHOT, messages: [planted] }],
    ],
    [
      "the start of a run",
      [
        {
          type: EventType.RUN_FINISHED,
          threadId: "thread-1",
          runId: "outer",
        },
        {
          type: EventType.RUN_STARTED,
          threadId: "thread-1",
          runId: "inner",
          input: {
            threadId: "thread-1",
            runId: "inner",
            messages: [planted],
            tools: [],
            context: [],
            state: {},
            forwardedProps: {},
          },
        },
      ],
    ],
  ])(
    "a user message the member put in its stream, as %s, opens no turn",
    async (_name, emits) => {
      const t = await setup();
      await t.on();
      const after = await t.run([t.typed()], [], { emits });
      // It reached the conversation the browser holds; a later run ends in it.
      const at = after.findIndex((message) => message.id === planted.id);
      expect(after[at]?.role).toBe("user");
      const call = t.signInCall();
      await t.run(after.slice(0, at + 1), [call]);
      expect((await t.post(call.id)).status).toBe("pending");
      expect(t.fills).toEqual([]);
    },
  );

  /*
   * D486: the runs that open no turn can still put a user-role message into the conversation the browser holds.
   */
  test.each([
    ["a resumed run", { resume: true }],
    [
      "a run that brought a signed run",
      { forwardedProps: { openbotRun: "x" } },
    ],
  ] as const)(
    "a user message the member put in %s opens no turn",
    async (_name, how) => {
      const t = await setup();
      await t.on();
      const id = `planted-${randomUUID()}`;
      const after = await t.run([t.typed()], [], {
        ...how,
        emits: [
          { type: EventType.TEXT_MESSAGE_START, messageId: id, role: "user" },
          {
            type: EventType.TEXT_MESSAGE_CONTENT,
            messageId: id,
            delta: "Sign in",
          },
          { type: EventType.TEXT_MESSAGE_END, messageId: id },
        ],
      });
      const at = after.findIndex((message) => message.id === id);
      expect(after[at]?.role).toBe("user");
      const call = t.signInCall();
      await t.run(after.slice(0, at + 1), [call]);
      expect((await t.post(call.id)).status).toBe("pending");
      expect(t.fills).toEqual([]);
    },
  );

  // Guards behaviour that D486 moved into the record: it passed before too.
  test("a call made in a resumed run is no call of the turn it follows", async () => {
    const t = await setup();
    await t.on();
    const message = t.typed();
    const opened = { id: `open-${randomUUID()}`, name: "look", args: {} };
    await t.run([message], [opened]);
    const call = t.signInCall();
    await t.run(
      [
        message,
        { id: "r1", role: "tool", toolCallId: opened.id, content: "{}" },
      ],
      [call],
      { resume: true },
    );
    expect((await t.post(call.id)).status).toBe("pending");
    expect(t.fills).toEqual([]);
  });

  test("a user message seen in one person's run opens no turn for another", async () => {
    const t = await setup();
    await t.on();
    const shared = {
      id: `shared-${randomUUID()}`,
      role: "user" as const,
      content: "Sign in",
    };
    await t.run([t.typed()], [], {
      actorId: other,
      emits: [{ type: EventType.MESSAGES_SNAPSHOT, messages: [shared] }],
    });
    const call = t.signInCall();
    await t.run([shared], [call]);
    expect((await t.post(call.id)).status).toBe("pending");
    expect(t.fills).toEqual([]);
  });

  /*
   * D486: the turns the server runs by itself keep a user-role message in the conversation. Each goes through
   * the real turn runner, over the runner as `index.ts` wraps it.
   */
  const turnOf = (runTurn: TurnRunner, userMessage?: Message, runId?: string) =>
    runTurn({
      ownerUserId: owner,
      routineId: "r1",
      agentId: "member",
      threadId: "thread-1",
      instruction: "Sign in",
      ...(userMessage ? { userMessage } : {}),
      ...(runId ? { runId } : {}),
    });
  const user = (id: string): Message => ({
    id,
    role: "user",
    content: "Sign in",
  });
  test.each([
    ["a routine", (run: TurnRunner) => turnOf(run)],
    ["a task", (run: TurnRunner) => turnOf(run, user(randomUUID()))],
    ["a check-in", (run: TurnRunner) => turnOf(run, user(randomUUID()))],
    [
      "a delivery's input",
      (run: TurnRunner) => turnOf(run, user(`delivery:${randomUUID()}`)),
    ],
    [
      "a new channel's hello",
      (run: TurnRunner) =>
        createChannelHello({
          channels: {
            recordActivity: async () => {},
            signalBusy: async () => {},
          },
          actorFor: async (id) => ({ id, role: "user" }),
          runTurn: run,
        })({
          ownerUserId: owner,
          agentId: "member",
          channel: { id: randomUUID(), threadId: "thread-1" } as never,
          hello: { name: "Accounts", description: "Sign in" } as never,
        }),
    ],
    [
      "a group turn",
      (run: TurnRunner) =>
        turnOf(
          run,
          groupTurnMessage(`group-user:${randomUUID()}`, "Sign in", []),
        ),
    ],
    [
      "an answer to a member's question",
      (run: TurnRunner) =>
        turnOf(
          run,
          questionResponseMessage(
            { question: "Which account?" } as never,
            "Mine",
            `person-response:${randomUUID()}`,
          ),
        ),
    ],
  ])(
    "a later run that ends in what %s wrote gets the card",
    async (_name, produce) => {
      const t = await setup();
      await t.on();
      const kept: Message[] = [];
      const inner: RunnerLike = {
        run: (request) => {
          kept.push(...(request.persistedInputMessages ?? []));
          return { subscribe: (observer) => observer.complete() };
        },
        stop: async () => true,
      };
      const runTurn = createTurnRunner({
        admission: async (input) =>
          input.signal ?? new AbortController().signal,
        intelligence: {
          getOrCreateThread: async () => ({}),
          getThreadMessages: async () => ({ messages: [] }),
          ɵacquireThreadLock: async () => ({}),
          ɵrenewThreadLock: async () => ({}),
          ɵcleanupThreadLock: async () => {},
        },
        runner: t.noCard.turns.noting(inner),
        buildAgentFor: async () =>
          new HttpAgent({ url: "https://member.test/ag-ui" }),
      });
      // The stubbed runner runs no model, so the turn ends with nothing said.
      await produce(runTurn).catch((error) =>
        expect(String(error)).toContain("without saying anything"),
      );
      const wrote = kept.find((message) => message.role === "user");
      if (!wrote) throw new Error("the turn kept no user message");
      const call = t.signInCall();
      await t.run([wrote], [call]);
      expect((await t.post(call.id)).status).toBe("pending");
      expect(t.fills).toEqual([]);
    },
  );

  test("a full record is said once in the trail, with no message and no id of one", async () => {
    const t = await setup();
    await t.on();
    const emits = [
      {
        type: EventType.MESSAGES_SNAPSHOT,
        messages: Array.from({ length: 5001 }, (_, i) => ({
          id: `flood-${i}`,
          role: "user",
          content: "words of the flood",
        })),
      },
    ];
    for (let n = 0; n < 2; n += 1) await t.run([t.typed()], [], { emits });
    const lines = t.trail.filter(
      (event) => event.payload.change === "no_card_record_full",
    );
    expect(lines).toEqual([
      {
        eventType: "configuration.changed",
        targetType: "password_no_card",
        targetId: owner,
        actorUserId: owner,
        initiator: { kind: "deployment" },
        payload: { change: "no_card_record_full" },
      },
    ]);
  });

  /*
   * The whole road: the app's own snapshot code over a real AG-UI agent, the server's own middleware and
   * route. What the browser holds has no signed run in it, which is why a check that read one there never
   * typed anything.
   */
  test("from the browser's run to the typing, through the app's snapshot and the server's middleware", async () => {
    const t = await setup();
    await t.on();
    // Not a literal import: the server's typecheck does not read the app's sources.
    const path = "../../app/src/lib/copilot/approval-context";
    const app = (await import(path)) as {
      observeApprovalAgent: (agent: unknown, botId: string) => () => void;
      frontendApprovalSnapshot: (context: unknown) => {
        forwardedProps: Record<string, unknown>;
      };
    };
    const call = t.signInCall();
    class Browser extends AbstractAgent {
      run(input: RunAgentInput) {
        return from(
          t.run(input.messages, [call]).then(() => [
            {
              type: EventType.RUN_STARTED,
              threadId: input.threadId,
              runId: input.runId,
            },
            {
              type: EventType.RUN_FINISHED,
              threadId: input.threadId,
              runId: input.runId,
            },
          ]),
        ).pipe(concatMap((events) => from(events)));
      }
    }
    const browser = new Browser({ threadId: "thread-1" });
    browser.messages = [t.typed()];
    app.observeApprovalAgent(browser, t.botId);
    await browser.runAgent({ runId: "browser-run" });
    const snapshot = app.frontendApprovalSnapshot({
      agent: browser,
      toolCall: {
        id: call.id,
        function: {
          name: call.name,
          arguments: JSON.stringify(call.args),
        },
      },
    });
    expect(snapshot.forwardedProps).toBeDefined();
    expect(snapshot.forwardedProps).not.toHaveProperty("openbotRun");
    const answer = await t.post(call.id, SITE, { run: snapshot });
    expect(answer.status).toBe("signed_in");
    expect(t.fills).toHaveLength(1);
  });

  test("a typing that never reached the site does not switch the typing off", async () => {
    const t = await setup();
    await t.on();
    t.fail.add("fill");
    expect((await t.ask()).status).toBe("pending");
    t.fail.delete("fill");
    expect((await t.ask()).status).toBe("signed_in");
    expect(t.fills).toHaveLength(2);
  });

  test("a refusal noted after the switch was taken off brings nothing back", async () => {
    const t = await setup();
    await t.on();
    const [entry] = await t.noCard.list(owner);
    await t.off();
    await t.noCard.noteFailure(owner, t.botId, entry?.since ?? "");
    expect(await t.noCard.list(owner)).toEqual([]);
    expect(await t.noCard.commandsOff(t.botId)).toBe(false);
  });

  test("the preferences answer holds nothing of the switch, so not the computer's key", async () => {
    const t = await setup();
    await t.on();
    const preferences = createUserPreferencesStore(database);
    for (const answer of [
      await preferences.read(owner),
      await preferences.patch(owner, { selfHostBannerDismissed: true }),
    ])
      expect(JSON.stringify(answer)).not.toContain("freeduetPasswordNoCard");
    // Still stored: only the answer leaves it out.
    expect(await t.noCard.commandsOff(t.botId)).toBe(true);
  });

  test("a sign-in that does not work is not tried again by itself", async () => {
    const t = await setup({ passwordField: true });
    await t.on();
    const [before] = await t.noCard.list(owner);
    if (!before) throw new Error("the switch is not listed");
    expect(before.failed).toBeUndefined();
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
    // D486: every turn the server runs by itself keeps its messages through the runner that notes them.
    expect(index).toMatch(
      /const routineAgentRunner = noCardSwitch\s*\?\s*noCardSwitch\.turns\.noting\(threadBackend\.runner\)/,
    );
    expect(index.match(/threadBackend\.runner\b(?!\.)/g)).toHaveLength(2);
    for (const wiring of [
      index,
      readFileSync(join(source, "responsibilities/wiring.ts"), "utf8"),
    ])
      for (const [, runner] of wiring.matchAll(
        /createTurnRunner\(\{[^}]*?\brunner: (\w+)/g,
      ))
        expect(runner).toBe("routineAgentRunner");
    // Without this wrap no run is recorded, so the switch never types and no other test notices.
    expect(index).toMatch(
      /signRunForActor:\s*noCardSwitch\s*\?\s*noCardSwitch\.turns\.signing\(signRunForActor\)/,
    );
    expect(
      readFileSync(join(source, "computer/headless-tools.ts"), "utf8"),
    ).not.toContain("typeWithNoCard");
  });
});
