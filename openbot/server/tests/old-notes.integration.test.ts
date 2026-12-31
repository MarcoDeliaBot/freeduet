import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { createWorkspace } from "../../agent-computer/src/workspace";
import { createAuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import {
  REMOTE_SESSION_LIMITED,
  remoteMayReach,
} from "../src/auth/remote-limits";
import { createComputerGateway } from "../src/computer/gateway";
import type { ComputerProvider } from "../src/computer/provider";
import { auditEvents, noteIndex, oldNoteKeeps } from "../src/db/schema";
import {
  deletedText,
  NOTES_FOLDER,
  noteText,
  reviewText,
} from "../src/freeduet/notebook";
import { createOldNotes, isCandidateText } from "../src/freeduet/old-notes";
import { createOldNotesRoutes } from "../src/freeduet/old-notes-routes";
import {
  createScratchDatabase,
  type ScratchDatabase,
} from "./support/scratch-database";
import {
  assembleSignIn,
  pairedCookie,
  seedPairings,
  signInConfig,
} from "./support/signin-app";

/**
 * D480: the old notes that may hold a password, against PostgreSQL (a database of this file's own) and the
 * computer's real workspace code over a real folder.
 */
let scratch: ScratchDatabase;
let database: ScratchDatabase["database"];
let root = "";
const OWNER = "old-notes-owner";
const OTHER = "old-notes-other";
const PERSON = { id: OWNER, userId: OWNER };

beforeAll(async () => {
  scratch = await createScratchDatabase();
  database = scratch.database;
  root = await mkdtemp(join(tmpdir(), "fd-on-"));
  await database.execute(sql`
    insert into users (id, email) values
      (${OWNER}, 'owner@example.test'), (${OTHER}, 'other@example.test')
  `);
});
afterAll(async () => {
  await scratch?.drop();
  if (root) await rm(root, { recursive: true, force: true });
});

const marker = () => `Zq9${randomUUID().replaceAll("-", "").slice(0, 12)}`;
const bot = () => `bot-${randomUUID().slice(0, 8)}`;
const noteId = (minute: number, review = false) =>
  `2026120110${String(minute).padStart(2, "0")}00-${review ? "review-" : ""}hop-${randomUUID().replaceAll("-", "").slice(0, 24)}`;

/** The computer's list, read and write over a real workspace folder, behind the real gateway. */
async function computer() {
  const dir = await mkdtemp(join(root, "w-"));
  await mkdir(join(dir, NOTES_FOLDER), { recursive: true });
  const workspace = createWorkspace(dir);
  const switches = { down: false, failWrites: false };
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    if (switches.down || (switches.failWrites && path === "/files/write"))
      return Response.json({ error: "down" }, { status: 500 });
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
  const gateway = createComputerGateway({
    provider,
    fetchImpl,
    auditStore: createAuditStore(database),
    policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
  });
  return { dir, gateway, switches };
}

type Texts = {
  asked: string;
  worked: string;
  corrected: string;
  dropped?: string;
};
const texts = (asked: string, corrected = "nothing"): Texts => ({
  asked,
  worked: "short answers",
  corrected,
});

/** A note written as it lies on disk and in the index: nothing is cleaned on the way in, as an old rule left it. */
async function seed(
  dir: string,
  member: string,
  note: Texts,
  options: {
    owner?: string;
    id?: string;
    file?: boolean;
    row?: boolean;
  } = {},
) {
  const owner = options.owner ?? OWNER;
  const id = options.id ?? noteId(1);
  if (options.file !== false)
    await writeFile(
      join(dir, NOTES_FOLDER, `${id}.json`),
      noteText(
        { key: "k", ownerId: owner, botId: member },
        { dropped: "", ...note },
      ),
    );
  if (options.row !== false)
    await database.insert(noteIndex).values({
      ownerUserId: owner,
      memberBotId: member,
      noteId: id,
      asked: note.asked,
      worked: note.worked,
      corrected: note.corrected,
      notedAt: new Date("2026-12-01T10:00:00Z"),
    });
  return id;
}

function app(
  who: string,
  gateway: Awaited<ReturnType<typeof computer>>["gateway"],
  members: string[],
  options: { singleUserWithoutSecret?: boolean } = {},
) {
  const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", {
      id: who,
      role: "user",
      email: `${who}@example.test`,
    } as AppVariables["actor"]);
    await next();
  };
  // A member belongs to the owner: the same question `computerAccessCheck` answers in the app.
  const may = async (actor: { id: string }, botId: string) =>
    actor.id === OWNER && members.includes(botId);
  const routes = new Hono();
  routes.route(
    "/old",
    createOldNotesRoutes(requireUser, createOldNotes(database, gateway), {
      members: async (actor) =>
        actor.id === OWNER
          ? members.map((id) => ({ id, name: `name of ${id}` }))
          : [],
      canUseBot: may,
      ...options,
    }),
  );
  const send = (path: string, method = "GET", body?: unknown) =>
    routes.request(`/old${path}`, {
      method,
      ...(body
        ? {
            body: JSON.stringify(body),
            headers: { "content-type": "application/json" },
          }
        : {}),
    });
  type Check = Awaited<ReturnType<ReturnType<typeof createOldNotes>["check"]>>;
  return {
    send,
    check: async () => (await (await send("/check", "POST")).json()) as Check,
    remove: async (notes: { member: string; id: string; version: string }[]) =>
      (
        await send("/delete", "POST", {
          confirm: true,
          notes: notes.map(({ member, id, version }) => ({
            member,
            id,
            version,
          })),
        })
      ).json(),
  };
}

/** `table.column` of every text or JSON column the marker is in. */
async function whereIs(value: string): Promise<string[]> {
  const columns = [
    ...(await database.execute(sql`
      select table_name, column_name from information_schema.columns
      where table_schema = 'public'
        and data_type in ('text', 'jsonb', 'json', 'ARRAY', 'USER-DEFINED', 'character varying')
    `)),
  ] as { table_name: string; column_name: string }[];
  expect(columns.length).toBeGreaterThan(300);
  const found: string[] = [];
  for (const { table_name, column_name } of columns) {
    const [hit] = [
      ...(await database.execute(sql`
        select 1 from ${sql.identifier(table_name)}
        where position(${value}::text in ${sql.identifier(column_name)}::text) > 0 limit 1
      `)),
    ];
    if (hit) found.push(`${table_name}.${column_name}`);
  }
  return found.sort();
}

async function folderText(dir: string) {
  const names = await readdir(join(dir, NOTES_FOLDER));
  const all = await Promise.all(
    names.map((name) => readFile(join(dir, NOTES_FOLDER, name), "utf8")),
  );
  return all.join("\n");
}

const rowsOf = (member: string) =>
  database.select().from(noteIndex).where(eq(noteIndex.memberBotId, member));
const linesFor = async (id: string) =>
  (
    await database
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.targetId, id))
  ).filter((line) => line.eventType === "note.old_deleted");

describe("which notes are shown", () => {
  test("what the old rule left and what is still in the clear; not a clean note", async () => {
    const { dir, gateway } = await computer();
    const member = bot();
    const value = marker();
    // The three shapes of section 379.
    const changed = await seed(dir, member, texts(`la [hidden] ${value}`), {
      id: noteId(1),
    });
    const kept = await seed(
      dir,
      member,
      texts(`my [hidden] the site is ${value}`),
      { id: noteId(2) },
    );
    const clear = await seed(
      dir,
      member,
      texts("the login", `le mot de passe est ${value}`),
      { id: noteId(3) },
    );
    const invisible = await seed(dir, member, texts(`pass​word ${value}`), {
      id: noteId(4),
    });
    await seed(dir, member, texts("a page about gardens"), { id: noteId(5) });
    const fileOnly = await seed(dir, member, texts(`la [hidden] ${value}`), {
      id: noteId(6),
      row: false,
    });
    const rowOnly = await seed(dir, member, texts(`la [hidden] ${value}`), {
      id: noteId(7),
      file: false,
    });
    const droppedOnly = await seed(
      dir,
      member,
      { ...texts("clean"), dropped: `la [hidden] ${value}` },
      { id: noteId(8) },
    );
    const review = noteId(9, true);
    await writeFile(
      join(dir, NOTES_FOLDER, `${review}.json`),
      reviewText(
        { key: "k", ownerId: OWNER, botId: member },
        `la [hidden] ${value}`,
      ),
    );

    const found = await app(OWNER, gateway, [member]).check();
    expect(found.notes.map((note) => note.id).sort()).toEqual(
      [
        changed,
        kept,
        clear,
        invisible,
        fileOnly,
        rowOnly,
        droppedOnly,
        review,
      ].sort(),
    );
    // The list shows the text as cleaned now: what the present rule hides is not in it.
    const shown = found.notes.find((note) => note.id === clear);
    expect(JSON.stringify(shown?.clean)).not.toContain(value);
    expect(shown?.memberName).toBe(`name of ${member}`);
    expect(isCandidateText("asked", "a page about gardens")).toBe(false);
  });

  test("a file is data: another owner's, unparseable, linked and deleted ones", async () => {
    const { dir, gateway } = await computer();
    const member = bot();
    const value = marker();
    await seed(dir, member, texts(`la [hidden] ${value}`), {
      owner: OTHER,
      row: false,
      id: noteId(1),
    });
    await writeFile(
      join(dir, NOTES_FOLDER, `${noteId(2)}.json`),
      `not json ${value}`,
    );
    await writeFile(
      join(dir, NOTES_FOLDER, `${noteId(3)}.json`),
      deletedText(),
    );
    // A name that is not a note's is not read, whatever it holds.
    await writeFile(join(dir, NOTES_FOLDER, "other.json"), `[hidden] ${value}`);
    const outside = await mkdtemp(join(root, "out-"));
    await writeFile(join(outside, "secret.json"), `[hidden] ${value}`);
    await symlink(
      join(outside, "secret.json"),
      join(dir, NOTES_FOLDER, `${noteId(4)}.json`),
    );

    const response = await app(OWNER, gateway, [member]).send("/check", "POST");
    const body = await response.text();
    expect(body).not.toContain(value);
    expect(JSON.parse(body)).toMatchObject({
      notes: [],
      unreadable: 1,
      unreached: [],
    });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  test("a computer that does not answer is named, and no note of it is listed", async () => {
    const { dir, gateway, switches } = await computer();
    const member = bot();
    await seed(dir, member, texts(`la [hidden] ${marker()}`));
    switches.down = true;
    const found = await app(OWNER, gateway, [member]).check();
    expect(found.unreached).toEqual([`name of ${member}`]);
    expect(found.notes).toEqual([]);
  });
});

describe("delete", () => {
  test("the file and the index row, with the marker nowhere but where section 411 says", async () => {
    const { dir, gateway } = await computer();
    const member = bot();
    const value = marker();
    const id = await seed(dir, member, texts(`la [hidden] ${value}`));
    const neighbour = await seed(dir, member, texts("a clean note"), {
      id: noteId(2),
    });
    // A learned skill that quotes the note, waiting for the person, and the conversation that wrote it.
    const skill = randomUUID();
    await database.execute(sql`
      insert into learned_skills (id, owner_user_id, scope, member_bot_id, slug)
      values (${skill}, ${OWNER}, 'member', ${member}, ${`learned-${skill}`})
    `);
    await database.execute(sql`
      insert into learned_skill_versions
        (id, skill_id, number, title, summary, instructions, fingerprint, evidence, note_refs, state)
      values (${randomUUID()}, ${skill}, 1, 't', 's', ${`log in with ${value}`}, 'f',
        ${JSON.stringify([{ member, noteId: id, step: 1, quote: value }])}::text::jsonb,
        ${JSON.stringify([{ member, noteId: id }])}::text::jsonb, 'proposed')
    `);
    const thread = randomUUID();
    await database.execute(sql`
      insert into freeduet_threads (thread_id, user_id, agent_id, name)
      values (${thread}, ${OWNER}, ${member}, 'a task')
    `);
    await database.execute(sql`
      insert into freeduet_thread_runs (thread_id, run_id, status, events, input)
      values (${thread}, ${randomUUID()}, 'finished',
        ${JSON.stringify([{ type: "TOOL_CALL_ARGS", delta: value }])}::text::jsonb,
        ${JSON.stringify({ messages: [{ content: value }] })}::text::jsonb)
    `);
    expect(await whereIs(value)).toContain("note_index.asked");

    const person = app(OWNER, gateway, [member]);
    const found = await person.check();
    expect(found.notes.map((note) => note.id)).toEqual([id]);
    expect(await person.remove(found.notes)).toEqual({
      deleted: 1,
      changed: 0,
      gone: 0,
      failed: 0,
    });

    expect(await folderText(dir)).not.toContain(value);
    expect((await rowsOf(member)).map((row) => row.noteId)).toEqual([
      neighbour,
    ]);
    // Section 411, "What stays": the conversation, and a learned skill's own words.
    expect(await whereIs(value)).toEqual([
      "freeduet_thread_runs.events",
      "freeduet_thread_runs.input",
      "learned_skill_versions.instructions",
    ]);
    const [version] = [
      ...(await database.execute(
        sql`select state from learned_skill_versions where skill_id = ${skill}`,
      )),
    ] as { state: string }[];
    expect(version?.state).toBe("withdrawn");

    const lines = await linesFor(id);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.actorUserId).toBe(OWNER);
    expect(lines[0]?.payload).toEqual({
      member,
      kind: "note",
      files: 1,
      rows: 1,
    });
    expect(JSON.stringify(lines)).not.toContain(value);
    expect((await person.check()).notes).toEqual([]);
  });

  test("a write that fails leaves the row, no audit line, and the note listed", async () => {
    const { dir, gateway, switches } = await computer();
    const member = bot();
    const value = marker();
    const id = await seed(dir, member, texts(`la [hidden] ${value}`));
    const person = app(OWNER, gateway, [member]);
    const found = await person.check();
    switches.failWrites = true;
    expect(await person.remove(found.notes)).toMatchObject({
      deleted: 0,
      failed: 1,
    });
    expect(await rowsOf(member)).toHaveLength(1);
    expect(await folderText(dir)).toContain(value);
    expect(await linesFor(id)).toEqual([]);
    switches.failWrites = false;
    expect(await person.remove(found.notes)).toMatchObject({ deleted: 1 });
    expect(await rowsOf(member)).toHaveLength(0);
  });

  test("a note changed since it was shown is left, and nothing goes without confirm", async () => {
    const { dir, gateway } = await computer();
    const member = bot();
    const id = await seed(dir, member, texts(`la [hidden] ${marker()}`));
    const person = app(OWNER, gateway, [member]);
    const found = await person.check();
    const unconfirmed = await person.send("/delete", "POST", {
      notes: found.notes,
    });
    expect(unconfirmed.status).toBe(400);
    await seed(dir, member, texts(`la [hidden] ${marker()}`), {
      id,
      row: false,
    });
    expect(await person.remove(found.notes)).toMatchObject({
      deleted: 0,
      changed: 1,
    });
    expect(await rowsOf(member)).toHaveLength(1);
  });
});

describe("keep", () => {
  test("hidden until the stored text changes, and the mark goes with the note", async () => {
    const { dir, gateway } = await computer();
    const member = bot();
    const id = await seed(dir, member, texts(`la [hidden] ${marker()}`));
    const person = app(OWNER, gateway, [member]);
    const [note] = (await person.check()).notes;
    const keep = await person.send(`/${member}/${id}/keep`, "POST", {
      version: note?.version,
    });
    expect(keep.status).toBe(200);
    expect(await person.check()).toMatchObject({ notes: [], kept: 1 });
    await database
      .update(noteIndex)
      .set({ asked: `la [hidden] ${marker()}` })
      .where(eq(noteIndex.noteId, id));
    const again = await person.check();
    expect(again.notes.map((each) => each.id)).toEqual([id]);
    // The old version is not accepted for the new text.
    const stale = await person.send(`/${member}/${id}/keep`, "POST", {
      version: note?.version,
    });
    expect(stale.status).toBe(409);
    await database.delete(noteIndex).where(eq(noteIndex.noteId, id));
    expect(
      await database
        .select()
        .from(oldNoteKeeps)
        .where(eq(oldNoteKeeps.noteId, id)),
    ).toEqual([]);
  });
});

describe("who may read the stored text", () => {
  test("the person; not another person, not where the person cannot be told from a member", async () => {
    const { dir, gateway } = await computer();
    const member = bot();
    const value = marker();
    const id = await seed(dir, member, texts(`le mot de passe est ${value}`));
    const logged = [
      spyOn(console, "log"),
      spyOn(console, "warn"),
      spyOn(console, "error"),
    ];
    try {
      const mine = await app(OWNER, gateway, [member]).send(
        `/${member}/${id}/stored`,
      );
      expect(mine.status).toBe(200);
      expect(mine.headers.get("cache-control")).toBe("no-store");
      const body = (await mine.json()) as { file: Texts; row: Texts };
      expect(body.file.asked).toContain(value);
      expect(body.row.asked).toContain(value);

      const other = app(OTHER, gateway, [member]);
      const refused = await other.send(`/${member}/${id}/stored`);
      expect(refused.status).toBe(404);
      expect(await refused.text()).not.toContain(value);
      expect((await other.check()).notes).toEqual([]);
      expect(
        await other.remove([{ member, id, version: "0".repeat(64) }]),
      ).toMatchObject({ deleted: 0, gone: 1 });

      const unsure = app(OWNER, gateway, [member], {
        singleUserWithoutSecret: true,
      });
      const no = await unsure.send(`/${member}/${id}/stored`);
      expect(no.status).toBe(403);
      expect(await no.text()).not.toContain(value);
      expect(
        JSON.stringify(logged.flatMap((spy) => spy.mock.calls)),
      ).not.toContain(value);
    } finally {
      for (const spy of logged) spy.mockRestore();
    }
    expect(await rowsOf(member)).toHaveLength(1);
    // The gateway's own lines for the reads name the file, never its text.
    expect(await whereIs(value)).toEqual(["note_index.asked"]);
  });

  test("a failure's answer and log carry no text", async () => {
    const value = marker();
    const routes = createOldNotesRoutes(
      async (context, next) => {
        context.set("actor", { id: OWNER } as AppVariables["actor"]);
        await next();
      },
      {
        check: async () => {
          throw new Error(`broke on ${value}`);
        },
      } as never,
      { members: async () => [], canUseBot: async () => true },
    );
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    try {
      const response = await routes.request("/check", { method: "POST" });
      expect(response.status).toBe(500);
      expect(await response.text()).not.toContain(value);
      expect(JSON.stringify(warn.mock.calls)).not.toContain(value);
    } finally {
      warn.mockRestore();
    }
  });

  test("through the real app: a paired browser yes, a remote session no", async () => {
    const config = signInConfig();
    const { gateway } = await computer();
    const profiles = { list: async () => [], get: async () => null };
    // Index 34 is `coworker`, which holds the pairings the sign-in limits read.
    const { service } = seedPairings(config);
    const { app: wired } = assembleSignIn(config, {
      7: gateway,
      9: profiles,
      34: { approvals: {}, pairings: service, oldNotesDatabase: database },
    });
    const ask = (path: string, method: string, cookie: string) =>
      wired.request(`/api/freeduet/old-notes${path}`, {
        method,
        headers: {
          "x-test-session": "admin",
          ...(cookie ? { cookie } : {}),
        },
      });
    const paired = await ask("", "GET", pairedCookie(config));
    expect(paired.status).toBe(200);
    expect(await paired.json()).toEqual({ available: true });
    for (const [method, path] of [
      ["GET", ""],
      ["POST", "/check"],
      ["GET", "/some-bot/some-id/stored"],
      ["POST", "/some-bot/some-id/keep"],
      ["POST", "/delete"],
    ] as const) {
      const remote = await ask(path, method, "");
      expect(remote.status).toBe(403);
      expect(((await remote.json()) as { code: string }).code).toBe(
        REMOTE_SESSION_LIMITED,
      );
      expect(remoteMayReach(method, `/api/freeduet/old-notes${path}`)).toBe(
        false,
      );
    }
  });

  test("no tool, member, routine or hand-off reaches it", async () => {
    const source = join(import.meta.dir, "../src");
    const naming: string[] = [];
    for await (const file of new Bun.Glob("**/*.ts").scan(source)) {
      const text = await Bun.file(join(source, file)).text();
      if (/old-notes|createOldNotes|oldNotesDatabase/.test(text))
        naming.push(file);
    }
    // The routes, their mounting, the remote refusal: no tool list, agent, worker or delivery names them.
    expect(naming.sort()).toEqual([
      "app.ts",
      "auth/remote-limits.ts",
      "db/schema/note-index.ts",
      "freeduet/old-notes-routes.ts",
      "freeduet/old-notes.ts",
      "index.ts",
    ]);
  });
});
