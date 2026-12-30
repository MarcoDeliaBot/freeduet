/**
 * D446: the server's note index and the choice of notes, against PostgreSQL.
 *
 * Real: the database and its trigger, the computer gateway (policy, audit rows), the computer's workspace code over a
 * temporary directory, the notebook, the hand-off delivery, the notebook routes and the profile store's delete. No
 * network address is used.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AbstractAgent, BaseEvent } from "@ag-ui/client";
import type { HeadlessTool } from "@openbot/toolkit/headless-tools";
import { eq, inArray } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { Observable } from "rxjs";
import { createWorkspace } from "../../agent-computer/src/workspace";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { createHandoffDelivery } from "../src/agents/handoff-delivery";
import type { HandoffWork } from "../src/agents/handoff-runner";
import { startHandoffDelivery } from "../src/agents/handoff-wiring";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { serverTurnAdmission } from "../src/agents/turn-admission";
import { createApp } from "../src/app";
import type { AuditEventInput, AuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { createComputerGateway } from "../src/computer/gateway";
import type { ComputerProvider } from "../src/computer/provider";
import { loadConfig } from "../src/config";
import { createDatabase } from "../src/db/client";
import { agentProfiles, agents, noteIndex, users } from "../src/db/schema";
import {
  createNotebook,
  createNoteIndex,
  NOTE_TOOL,
  NOTES_FOLDER,
  type NoteIndex,
  notesBrief,
} from "../src/freeduet/notebook";
import { createNotebookRoutes } from "../src/freeduet/notebook-routes";
import { createWhiteboards } from "../src/freeduet/whiteboard";
import {
  type LoadedTenantPackage,
  synchronizeTenantPackage,
} from "../src/tenant-package";
import { UNTRUSTED_TAG } from "../src/untrusted-content";
import * as loopModule from "../src/work/loop";
import { createWorkQueue } from "../src/work/queue";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { testEnvironment } from "./support/environment";
import { createScratchDatabase } from "./support/scratch-database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const index = createNoteIndex(database);
const profileStore = createAgentProfileStore(
  database,
  new URL("https://managed.example.test/ag-ui"),
);
const prefix = `notes-${randomUUID()}`;
const ALICE = `${prefix}-alice`;
const BOB = `${prefix}-bob`;
const PERSON = { id: ALICE, userId: ALICE };
const OTHER = { id: BOB, userId: BOB };

let root = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "fd-ni-"));
  await database.insert(users).values([
    { id: ALICE, email: `${ALICE}@example.test` },
    { id: BOB, email: `${BOB}@example.test` },
  ]);
});
afterAll(async () => {
  // the rows go with their person
  await database.delete(users).where(inArray(users.id, [ALICE, BOB]));
  await rm(root, { recursive: true, force: true });
});

/** The computer's /files/list, /files/read and /files/write over a real workspace directory. */
async function computer(down: { is: boolean } = { is: false }) {
  const dir = await mkdtemp(join(root, "w-"));
  const workspace = createWorkspace(dir);
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    if (down.is) return Response.json({ error: "down" }, { status: 500 });
    const path = new URL(url).pathname;
    const body = JSON.parse(String(init?.body ?? "{}")) as {
      path?: string;
      contents?: string;
    };
    try {
      if (path === "/files/list")
        return Response.json(await workspace.list(body.path));
      if (path === "/files/read")
        return Response.json(await workspace.read(String(body.path)));
      if (path === "/files/write")
        return Response.json(
          await workspace.write(String(body.path), String(body.contents), {}),
        );
    } catch (error) {
      return Response.json(
        { error: error instanceof Error ? error.message : "failed" },
        { status: /no (file|folder)/.test(String(error)) ? 404 : 400 },
      );
    }
    return Response.json({ error: "unknown" }, { status: 404 });
  }) as unknown as typeof fetch;
  const provider: ComputerProvider = {
    name: "test",
    isolation: "per-bot",
    locate: async () => "http://agent-computer:4100",
    status: async (botId) => ({ botId, state: "ready" }),
    stop: async () => ({ wasRunning: false }),
    reset: async () => ({ cleared: false }),
    list: async () => [],
  };
  const rows: AuditEventInput[] = [];
  const auditStore: AuditStore = {
    insert: async (event) => void rows.push(event),
  };
  const gateway = createComputerGateway({
    provider,
    fetchImpl,
    auditStore,
    policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
  });
  return { dir, gateway, rows };
}

const bot = () => `${prefix}-${randomUUID().slice(0, 8)}`;
const whoFor = (botId: string, n: number, ownerId = ALICE) => ({
  key: `iris|${botId}|thread-1|run-${n}`,
  ownerId,
  botId,
});
const texts = (topic: string) => ({
  asked: topic,
  worked: "short answers",
  corrected: "nothing",
});
/** Stamps a minute apart, so names sort by age without waiting. */
const at = (n: number) => new Date(Date.UTC(2026, 11, 1, 10, n));
const rowsFor = (botId: string) =>
  database.select().from(noteIndex).where(eq(noteIndex.memberBotId, botId));
const files = async (dir: string) =>
  (await readdir(join(dir, NOTES_FOLDER))).sort();

function deliver(
  gateway: Awaited<ReturnType<typeof computer>>["gateway"],
  input: Partial<HandoffWork> & { toBotId: string },
  during?: (tools: HeadlessTool[]) => Promise<void>,
  noteStore: NoteIndex = index,
) {
  const work: HandoffWork = {
    fromBotId: "iris",
    actorId: ALICE,
    threadId: "thread-1",
    runId: "run-9",
    depth: 1,
    task: "build a page",
    ...input,
  };
  const used: unknown[] = [];
  const agent = {
    threadId: "",
    messages: [] as Array<{ content?: string }>,
    setMessages(m: Array<{ content?: string }>) {
      agent.messages = m;
    },
    use(...m: unknown[]) {
      used.push(...m);
    },
  };
  const delivery = createHandoffDelivery({
    admission: serverTurnAdmission,
    whiteboards: createWhiteboards(),
    notebookFiles: gateway,
    noteIndex: noteStore,
    agentFor: async () => agent as unknown as AbstractAgent,
    history: async () => [],
    newRunId: () => "run-2",
    mintThreadId: () => "scratch",
    lock: {
      acquire: async () => ({ runId: "platform-run" }),
      renew: async () => undefined,
      release: async () => undefined,
    },
    runner: {
      run: () =>
        new Observable<BaseEvent>((subscriber) => {
          void (async () => {
            await during?.(
              ((used[0] as { tools?: HeadlessTool[] } | undefined)?.tools ??
                []) as HeadlessTool[],
            );
            subscriber.next({ type: "RUN_FINISHED" } as unknown as BaseEvent);
            subscriber.complete();
          })();
        }),
    },
  });
  return {
    brief: async () => {
      await delivery.deliver({
        work,
        message: "the brief",
        shown: "s",
        assertion: "signed",
      });
      return agent.messages.map((each) => each.content ?? "").join("\n");
    },
  };
}

const writeNote =
  (args: Record<string, string>) => async (tools: HeadlessTool[]) => {
    const tool = tools.find((each) => each.definition.name === NOTE_TOOL);
    await tool?.execute(args, {
      toolCallId: "c",
      signal: new AbortController().signal,
    });
  };

function appFor(
  gateway: Awaited<ReturnType<typeof computer>>["gateway"],
  who: AgentActor,
) {
  const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", who as AppVariables["actor"]);
    await next();
  };
  const app = new Hono();
  app.route(
    "/n",
    createNotebookRoutes(
      createNotebook(gateway, index),
      requireUser,
      async () => true,
    ),
  );
  return app;
}
const alice: AgentActor = { id: ALICE, role: "user" };

describe("S1: the index is written with the note", () => {
  test("write_note on a person's task leaves one row of cleaned texts; dropped and look-backs are not indexed", async () => {
    const { gateway, dir } = await computer();
    const member = bot();
    const home = ["", "home", "me"].join("/");
    await deliver(
      gateway,
      { toBotId: member },
      writeNote({
        asked: "mail ana@example.com the list",
        worked: `read ${home}/list.txt and https://shop.example/x`,
        corrected: "call +39 333 123 4567",
        dropped: "a dropped idea",
      }),
    ).brief();
    const rows = await rowsFor(member);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.ownerUserId).toBe(ALICE);
    expect(rows[0]?.kind).toBeNull();
    expect(`${rows[0]?.noteId}.json`).toBe((await files(dir))[0] as string);
    const stored = JSON.stringify(rows);
    for (const raw of [
      "ana@example.com",
      "shop.example",
      home,
      "333 123",
      "dropped idea",
    ])
      expect(stored).not.toContain(raw);
    const file = JSON.parse(
      await readFile(
        join(dir, NOTES_FOLDER, `${rows[0]?.noteId}.json`),
        "utf8",
      ),
    );
    expect({
      asked: rows[0]?.asked,
      worked: rows[0]?.worked,
      corrected: rows[0]?.corrected,
      dropped: file.note.dropped,
    }).toEqual(file.note);
    await createNotebook(gateway, index).saveReview(
      whoFor(member, 2),
      PERSON,
      "a look back",
    );
    expect(await rowsFor(member)).toHaveLength(1);
  });

  test("a note holding NUL and other control characters is cleaned and indexed", async () => {
    const { gateway } = await computer();
    const member = bot();
    const control = (code: number) => String.fromCharCode(code);
    await deliver(
      gateway,
      { toBotId: member },
      writeNote({
        asked: `inv${control(0)}oice\ttotals${control(7)}`,
        worked: `short${control(0x85)} answers\nagain`,
        corrected: `call +39 333${control(0)} 123 4567`,
      }),
    ).brief();
    const [row] = await rowsFor(member);
    expect({ ...row }).toMatchObject({
      // D448: a control character is a space.
      asked: "inv oice totals",
      worked: "short answers again",
    });
    expect(row?.corrected).not.toContain("123");
  });

  test("D448: a password said in a sentence reaches neither the file nor the index", async () => {
    const { gateway, dir } = await computer();
    const member = bot();
    // invented values, put together here so no line reads like a credential
    const italian = ["Segre", "ta1"].join("");
    const english = ["hun", "ter2"].join("");
    const zeroWidth = String.fromCharCode(0x200b);
    const control = String.fromCharCode(1);
    await deliver(
      gateway,
      { toBotId: member },
      writeNote({
        asked: `la password è ${italian}`,
        worked: `my pass${zeroWidth}word for the site is ${english}`,
        corrected: `password${control}${english}`,
      }),
    ).brief();
    const [name] = await files(dir);
    const file = await readFile(join(dir, NOTES_FOLDER, String(name)), "utf8");
    const [row] = await rowsFor(member);
    expect(row).toMatchObject({
      asked: "la password è [hidden]",
      worked: "my password for the site is [hidden]",
      corrected: "password [hidden]",
    });
    for (const secret of [italian, english]) {
      expect(file).not.toContain(secret);
      expect(JSON.stringify(row)).not.toContain(secret);
    }
  });

  test("the same hop writing again rewrites its one row", async () => {
    const { gateway } = await computer();
    const member = bot();
    const notebook = createNotebook(gateway, index);
    await notebook.save(whoFor(member, 1), PERSON, texts("first words"), at(1));
    await notebook.save(
      whoFor(member, 1),
      PERSON,
      texts("second words"),
      at(2),
    );
    expect((await rowsFor(member)).map((row) => row.asked)).toEqual([
      "second words",
    ]);
  });

  test("a routine's hop writes no row", async () => {
    const { gateway } = await computer();
    const member = bot();
    await deliver(
      gateway,
      { toBotId: member, initiator: { kind: "routine", id: "r1" } },
      writeNote(texts("from a routine")),
    ).brief();
    expect(await rowsFor(member)).toEqual([]);
  });

  test("delete one and delete all really remove the rows, and only the person's", async () => {
    const { gateway } = await computer();
    const member = bot();
    const notebook = createNotebook(gateway, index);
    for (let n = 1; n <= 3; n += 1)
      await notebook.save(whoFor(member, n), PERSON, texts(`mine ${n}`), at(n));
    await notebook.save(
      whoFor(member, 4, BOB),
      OTHER,
      texts("bob's own"),
      at(4),
    );
    const app = appFor(gateway, alice);
    const [newest] = await notebook.list(member, PERSON, ALICE);
    const bobs = (await index.recent(BOB, member))[0]?.id as string;
    expect(
      (await app.request(`/n/${member}/${bobs}`, { method: "DELETE" })).status,
    ).toBe(404);
    expect(
      (await app.request(`/n/${member}/${newest?.id}`, { method: "DELETE" }))
        .status,
    ).toBe(200);
    expect((await rowsFor(member)).map((row) => row.asked).sort()).toEqual([
      "bob's own",
      "mine 1",
      "mine 2",
    ]);
    const all = await app.request(`/n/${member}`, { method: "DELETE" });
    expect(await all.json()).toEqual({ deleted: 2 });
    expect((await rowsFor(member)).map((row) => row.asked)).toEqual([
      "bob's own",
    ]);
  });

  test("with the computer down a delete still removes the row, and says the computer did not answer", async () => {
    const down = { is: false };
    const { gateway, dir } = await computer(down);
    const member = bot();
    const notebook = createNotebook(gateway, index);
    await notebook.save(whoFor(member, 1), PERSON, texts("one"), at(1));
    await notebook.save(whoFor(member, 2), PERSON, texts("two"), at(2));
    const app = appFor(gateway, alice);
    const [newest] = await index.recent(ALICE, member);
    down.is = true;
    expect(
      (await app.request(`/n/${member}/${newest?.id}`, { method: "DELETE" }))
        .status,
    ).toBe(502);
    expect(await rowsFor(member)).toHaveLength(1);
    expect(
      (await app.request(`/n/${member}`, { method: "DELETE" })).status,
    ).toBe(502);
    expect(await rowsFor(member)).toEqual([]);
    // the files are still there, and the person can delete them when the computer is back
    down.is = false;
    expect(
      await (await app.request(`/n/${member}`, { method: "DELETE" })).json(),
    ).toEqual({ deleted: 2 });
    for (const file of await files(dir))
      expect(await readFile(join(dir, NOTES_FOLDER, file), "utf8")).toContain(
        "member-note-deleted",
      );
  });

  test("a file removed or edited on the computer: the person sees what the member reads, and can delete it", async () => {
    const { gateway, dir } = await computer();
    const member = bot();
    const notebook = createNotebook(gateway, index);
    await notebook.save(whoFor(member, 1), PERSON, texts("kept words"), at(1));
    await notebook.save(whoFor(member, 2), PERSON, texts("other words"), at(2));
    const [second, first] = await files(dir).then((all) => all.reverse());
    await rm(join(dir, NOTES_FOLDER, first as string));
    await Bun.write(join(dir, NOTES_FOLDER, second as string), "rewritten");
    const listed = await notebook.list(member, PERSON, ALICE);
    expect(listed.map((note) => note.asked)).toEqual([
      "other words",
      "kept words",
    ]);
    expect(
      (await notebook.recent(whoFor(member, 3), PERSON)).map((n) => n.asked),
    ).toEqual(["other words", "kept words"]);
    for (const note of listed)
      expect(await notebook.remove(member, PERSON, ALICE, note.id)).toBe(true);
    expect(await rowsFor(member)).toEqual([]);
    expect(await notebook.list(member, PERSON, ALICE)).toEqual([]);
    expect(
      await readFile(join(dir, NOTES_FOLDER, second as string), "utf8"),
    ).toContain("member-note-deleted");
    expect(await files(dir)).toEqual([second as string]);
  });

  test("an index write that fails keeps the note, drops its older row and logs no text", async () => {
    const { gateway } = await computer();
    const member = bot();
    await createNotebook(gateway, index).save(
      whoFor(member, 1),
      PERSON,
      texts("old text"),
      at(1),
    );
    const failing = createNotebook(gateway, {
      ...index,
      keep: async () => {
        throw new Error("secret detail of the database");
      },
    });
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(
        await failing.save(whoFor(member, 1), PERSON, texts("new text"), at(2)),
      ).toBe(true);
      expect(warn.mock.calls.map((call) => String(call[0]))).toEqual([
        '{"type":"note-index-write-failed"}',
      ]);
    } finally {
      warn.mockRestore();
    }
    expect(await rowsFor(member)).toEqual([]);
    expect(
      (await failing.list(member, PERSON, ALICE)).map((n) => n.asked),
    ).toEqual(["new text"]);
    expect(
      (await failing.recent(whoFor(member, 2), PERSON)).map((n) => n.asked),
    ).toEqual(["new text"]);
  });

  test("an index that cannot be read leaves the files", async () => {
    const { gateway } = await computer();
    const member = bot();
    await createNotebook(gateway).save(
      whoFor(member, 1),
      PERSON,
      texts("on the file"),
    );
    const broken = createNotebook(gateway, {
      ...index,
      recent: async () => {
        throw new Error("down");
      },
    });
    expect(
      (await broken.recent(whoFor(member, 2), PERSON)).map((n) => n.asked),
    ).toEqual(["on the file"]);
  });
});

describe("S1: a deleted member leaves no row", () => {
  test("the person's delete of a member removes its rows, and a note written after it gets none", async () => {
    const { gateway } = await computer();
    const create = (name: string) =>
      profileStore.create(alice, {
        name,
        title: "Writer",
        roleDescription: "Write.",
        visibility: "private",
      });
    const member = (await create("Note member")).id;
    const stays = (await create("Other member")).id;
    const notebook = createNotebook(gateway, index);
    await notebook.save(whoFor(member, 1), PERSON, texts("gone"), at(1));
    await notebook.save(whoFor(stays, 1), PERSON, texts("stays"), at(1));
    await profileStore.softDelete(alice, member);
    expect(await rowsFor(member)).toEqual([]);
    expect(await rowsFor(stays)).toHaveLength(1);
    // a task still running when the member was deleted
    await notebook.save(whoFor(member, 2), PERSON, texts("late"), at(2));
    expect(await rowsFor(member)).toEqual([]);
    await database.delete(agents).where(inArray(agents.id, [member, stays]));
  });

  test("a real delete of the member's row removes its rows", async () => {
    const { gateway } = await computer();
    const member = (
      await profileStore.create(alice, {
        name: "Real delete",
        title: "Writer",
        roleDescription: "Write.",
        visibility: "private",
      })
    ).id;
    await createNotebook(gateway, index).save(
      whoFor(member, 1),
      PERSON,
      texts("gone"),
      at(1),
    );
    expect(await rowsFor(member)).toHaveLength(1);
    await database.delete(agents).where(eq(agents.id, member));
    expect(await rowsFor(member)).toEqual([]);
  });

  test("a delete through the composed app removes the row", async () => {
    const { gateway } = await computer();
    const member = (
      await profileStore.create(alice, {
        name: "App delete",
        title: "Writer",
        roleDescription: "Write.",
        visibility: "private",
      })
    ).id;
    await createNotebook(gateway, index).save(
      whoFor(member, 1),
      PERSON,
      texts("through the app"),
      at(1),
    );
    const args: Parameters<typeof createApp> = [
      loadConfig(testEnvironment({ DATABASE_URL: testDatabaseUrl() })),
    ];
    args[1] = {
      handler: () => new Response(null, { status: 204 }),
      api: {
        getSession: async () => ({
          user: { id: ALICE, email: `${ALICE}@example.test`, name: "Alice" },
        }),
      },
    } as never;
    args[2] = { rolesForUser: async () => ["user"] } as never;
    args[7] = gateway;
    args[9] = profileStore;
    args[34] = { noteIndex: index };
    const [note] = await index.recent(ALICE, member);
    const response = await createApp(...args).request(
      `http://openbot.test/api/freeduet/notebook/${member}/${note?.id}`,
      { method: "DELETE" },
    );
    expect(response.status).toBe(200);
    expect(await rowsFor(member)).toEqual([]);
    await database.delete(agents).where(eq(agents.id, member));
  });
});

/** A database of its own: the package synchronisation and the hand-off runner act on everything in it. */
describe("the composition and the tenant package, on a database of their own", () => {
  let scratch: Awaited<ReturnType<typeof createScratchDatabase>>;
  beforeAll(async () => {
    scratch = await createScratchDatabase({ max: 4 });
    await scratch.database
      .insert(users)
      .values({ id: ALICE, email: `${ALICE}@example.test` });
  }, 60_000);
  afterAll(async () => {
    await scratch.drop();
  }, 60_000);

  test("a member the package retires keeps its rows, and has them when it comes back", async () => {
    const agent = {
      id: bot(),
      name: "Package member",
      title: "Writer",
      roleDescription: "Write.",
      type: "built_in" as const,
      configuration: { systemPrompt: "Write." },
      skills: [],
    };
    const tenantPackage: LoadedTenantPackage = {
      tenantId: randomUUID(),
      productName: "Package Test",
      stylesheet: null,
      agents: [agent],
      omittedAgentIds: [],
      channels: [],
      model: {
        provider: "openai",
        credentialSecretRef: "openai-key",
        defaultModel: "a-model",
      },
      knowledgeSources: [],
      skills: [],
      themeCss: "",
      sourcePath: `/test/${randomUUID()}`,
      checksum: randomUUID(),
    };
    await synchronizeTenantPackage(scratch.database, tenantPackage);
    const { gateway } = await computer();
    const store = createNoteIndex(scratch.database);
    const notebook = createNotebook(gateway, store);
    await notebook.save(whoFor(agent.id, 1), PERSON, texts("kept"), at(1));
    const deleted = async () =>
      (
        await scratch.database
          .select()
          .from(agentProfiles)
          .where(eq(agentProfiles.agentId, agent.id))
      )[0]?.deletedAt ?? null;

    await synchronizeTenantPackage(scratch.database, {
      ...tenantPackage,
      agents: [],
      omittedAgentIds: [agent.id],
    });
    expect(await deleted()).not.toBeNull();
    expect((await store.recent(ALICE, agent.id)).map((n) => n.asked)).toEqual([
      "kept",
    ]);

    await synchronizeTenantPackage(scratch.database, tenantPackage);
    expect(await deleted()).toBeNull();
    expect((await store.recent(ALICE, agent.id)).map((n) => n.asked)).toEqual([
      "kept",
    ]);
  });

  test("the started hand-off delivery gives a member's notebook the index", async () => {
    const member = bot();
    const { gateway } = await computer();
    const store = createNoteIndex(scratch.database);
    // a row with no file: only a delivery that has the index can put it in a brief
    await store.keep(
      { ownerId: ALICE, botId: member },
      `20261201100000-hop-${"a".repeat(24)}`,
      { ...texts("only in the index"), dropped: "" },
    );
    let ran: (brief: string) => void = () => {};
    const brief = new Promise<string>((resolve) => {
      ran = resolve;
    });
    const messages: Array<{ content?: string }> = [];
    const agent = {
      threadId: "",
      setMessages: (m: Array<{ content?: string }>) => {
        messages.splice(0, messages.length, ...m);
      },
      use: () => {},
    };
    // No timer: the queue's own notification is what wakes the one sweep this test needs.
    const loop = spyOn(loopModule, "repeatAfterEach").mockImplementation(
      () => ({ stop: () => {} }),
    );
    const listener = await startHandoffDelivery({
      config: loadConfig(testEnvironment({ DATABASE_URL: scratch.url })),
      database: scratch.database,
      bootAuditStore: { insert: async () => {} },
      actorFor: async (id) => ({ id, role: "user" }),
      copilotRuntime: {
        history: async () => [],
        agentFor: async () => agent as unknown as AbstractAgent,
        threadLock: {
          acquire: async () => ({ runId: "platform-run" }),
          renew: async () => undefined,
          release: async () => undefined,
        },
        handoffRunner: () => ({
          run: () =>
            new Observable<BaseEvent>((subscriber) => {
              ran(messages.map((each) => each.content ?? "").join("\n"));
              subscriber.next({ type: "RUN_FINISHED" } as unknown as BaseEvent);
              subscriber.complete();
            }),
        }),
      } as never,
      threadIdentity: { mint: () => "scratch" } as never,
      groupConversations: { announceHandoff: async () => {} } as never,
      channelStore: {
        recordActivity: async () => {},
        signalBusy: async () => {},
      } as never,
      notebookFiles: gateway,
    });
    try {
      await createWorkQueue(scratch.database).offer({
        kind: HANDOFF_KIND,
        key: `run-1:${member}`,
        payload: {
          fromBotId: "iris",
          toBotId: member,
          actorId: ALICE,
          threadId: "thread-1",
          runId: "run-1",
          depth: 1,
          task: "build a page",
        },
      });
      expect(await brief).toContain("only in the index");
    } finally {
      await listener.stop();
      loop.mockRestore();
    }
  }, 30_000);
});

describe("S2: the notes that match the task are read", () => {
  async function six(member: string) {
    const c = await computer();
    const notebook = createNotebook(c.gateway, index);
    const topics = [
      "invoice totals in euro",
      "garden plan",
      "invoice totals rounded",
      "logo colours",
      "travel dates",
      "newsletter title",
    ];
    for (const [n, topic] of topics.entries())
      await notebook.save(whoFor(member, n), PERSON, texts(topic), at(n));
    return { ...c, notebook };
  }

  test("a matching older note reaches the real brief with the newest, oldest first, as outside data", async () => {
    const member = bot();
    const { gateway } = await six(member);
    const brief = await deliver(gateway, {
      toBotId: member,
      task: "check the invoice totals in euro",
    }).brief();
    expect(brief).toContain(`<${UNTRUSTED_TAG} source="notebook">`);
    for (const topic of [
      "invoice totals in euro",
      "invoice totals rounded",
      "newsletter title",
    ])
      expect(brief).toContain(topic);
    for (const topic of ["garden plan", "logo colours", "travel dates"])
      expect(brief).not.toContain(topic);
    expect(brief.indexOf("invoice totals in euro")).toBeLessThan(
      brief.indexOf("newsletter title"),
    );
  });

  test("with no match, exactly the brief of the last three, as before the index", async () => {
    const member = bot();
    const { gateway } = await six(member);
    const before = notesBrief(
      await createNotebook(gateway).recent(whoFor(member, 9), PERSON),
    );
    const brief = await deliver(gateway, {
      toBotId: member,
      task: "something unrelated entirely",
    }).brief();
    expect(brief).toContain(before);
    expect(before).toContain("logo colours");
    expect(brief).not.toContain("invoice");
  });

  test("choosing from the rows makes no file call", async () => {
    const member = bot();
    const { notebook, rows } = await six(member);
    const before = rows.length;
    const read = await notebook.recent(
      whoFor(member, 9),
      PERSON,
      "invoice totals",
    );
    expect(read).toHaveLength(3);
    expect(rows.length).toBe(before);
  });

  test("notes from before the index still come as newest notes, beside the rows", async () => {
    const { gateway, rows } = await computer();
    const member = bot();
    const before = createNotebook(gateway);
    for (let n = 1; n <= 3; n += 1)
      await before.save(whoFor(member, n), PERSON, texts(`before ${n}`), at(n));
    const notebook = createNotebook(gateway, index);
    await notebook.save(whoFor(member, 4), PERSON, texts("after 4"), at(4));
    const reads = () =>
      rows.filter((row) => JSON.stringify(row).includes("computer_read_file"))
        .length;
    const counted = reads();
    expect(
      (await notebook.recent(whoFor(member, 9), PERSON)).map((n) => n.asked),
    ).toEqual(["after 4", "before 3", "before 2"]);
    // the indexed note is not read from its file
    expect(reads() - counted).toBe(2);
    await notebook.save(whoFor(member, 5), PERSON, texts("after 5"), at(5));
    expect(
      (await notebook.recent(whoFor(member, 9), PERSON)).map((n) => n.asked),
    ).toEqual(["after 5", "after 4", "before 3"]);
  });

  test("two people on one shared member never read each other's notes", async () => {
    const { gateway } = await computer();
    const member = bot();
    const notebook = createNotebook(gateway, index);
    for (let n = 1; n <= 4; n += 1) {
      await notebook.save(
        whoFor(member, n),
        PERSON,
        texts(`alice invoice totals ${n}`),
        at(n),
      );
      await notebook.save(
        whoFor(member, n + 10, BOB),
        OTHER,
        texts(`bob invoice totals ${n}`),
        at(n + 10),
      );
    }
    for (const [actorId, mine, theirs] of [
      [ALICE, "alice", "bob"],
      [BOB, "bob", "alice"],
    ] as const) {
      const brief = await deliver(gateway, {
        toBotId: member,
        actorId,
        task: "invoice totals",
      }).brief();
      expect(brief).toContain(`${mine} invoice`);
      expect(brief).not.toContain(`${theirs} invoice`);
    }
    const listed = await notebook.list(member, PERSON, ALICE);
    expect(listed).toHaveLength(4);
    expect(JSON.stringify(listed)).not.toContain("bob");
  });

  test("Chinese and accented notes are chosen through the database", async () => {
    const { gateway } = await computer();
    const member = bot();
    const notebook = createNotebook(gateway, index);
    const topics = ["更新价格表", "menù del caffè", "one", "two", "three"];
    for (const [n, topic] of topics.entries())
      await notebook.save(whoFor(member, n), PERSON, texts(topic), at(n));
    const read = async (task: string) =>
      (await notebook.recent(whoFor(member, 9), PERSON, task)).map(
        (note) => note.asked,
      );
    expect(await read("价格表")).toContain("更新价格表");
    expect(await read("il menu per il caffe")).toContain("menù del caffè");
  });
});
