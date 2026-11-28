/**
 * D190: a whiteboard per task. The tool writes only its own open hop's board; the brief carries the paragraph; the
 * route returns the filtered board to the owner and 404 to anyone else (against a real PostgreSQL with TWO people).
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import type { AbstractAgent, BaseEvent } from "@ag-ui/client";
import type { HeadlessTool } from "@openbot/toolkit/headless-tools";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { Observable } from "rxjs";
import { createActivityStore } from "../src/activity/activity";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { createHandoffDelivery } from "../src/agents/handoff-delivery";
import {
  type HandoffWork,
  WHITEBOARD_NOTE,
} from "../src/agents/handoff-runner";
import { serverTurnAdmission } from "../src/agents/turn-admission";
import { createRequireUser } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import { users } from "../src/db/schema/core";
import { workItems } from "../src/db/schema/work";
import {
  createWhiteboards,
  KEEP_AFTER_END_MS,
  KEEP_AFTER_WRITE_MS,
  PARTS_MAX,
  WHITEBOARD_TOOL,
  whiteboardTool,
} from "../src/freeduet/whiteboard";
import {
  createWorkNotes,
  DONE_VISIBLE_MS,
  handoffNoteKey,
} from "../src/freeduet/work-status";
import { createWorkStatusRoutes } from "../src/freeduet/work-status-routes";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

// Built at run time so the source holds no key-shaped literal.
const FAKE_KEY = ["sk", "b".repeat(32)].join("-");

const run = (tool: HeadlessTool, args: unknown) =>
  tool.execute(args, { toolCallId: "c", signal: new AbortController().signal });

describe("the whiteboard tool writes only its own open hop's board", () => {
  test("its own board, while the hop is open; the progress is counted", async () => {
    const boards = createWhiteboards();
    boards.open("k1", "alice", "kai");
    const tool = whiteboardTool({
      key: "k1",
      ownerId: "alice",
      botId: "kai",
      boards,
    });
    const said = await run(tool, {
      understand: "Make a small game; done when it opens and plays",
      plan: "Draw, code, test",
      parts: [
        { text: "page", state: "tested" },
        { text: "score", state: "doing" },
      ],
    });
    expect(said).toBe("Whiteboard saved: 1 of 2 parts tested.");
    expect(boards.get("k1", "alice")?.parts).toHaveLength(2);
    // A later call that leaves `parts` out keeps them; `deliver` is added.
    await run(tool, { deliver: "Tested the page by opening it" });
    expect(boards.get("k1", "alice")?.parts).toHaveLength(2);
    expect(boards.get("k1", "alice")?.deliver).toContain("opening it");
  });

  test("another member, another person, an unknown hop and an ended hop are refused and nothing is saved", async () => {
    const boards = createWhiteboards();
    boards.open("k1", "alice", "kai");
    const write = { understand: "x" };
    // the store, asked with the wrong member or the wrong person
    expect(boards.write("k1", "alice", "ada", write)).toMatchObject({
      ok: false,
    });
    expect(boards.write("k1", "bob", "kai", write)).toMatchObject({
      ok: false,
    });
    expect(boards.write("nope", "alice", "kai", write)).toMatchObject({
      ok: false,
    });
    // the tool built for a hop that was never opened
    const stranger = whiteboardTool({
      key: "other",
      ownerId: "alice",
      botId: "kai",
      boards,
    });
    expect(String(await run(stranger, write))).toStartWith("Refused.");
    // the tool of an open hop, built with the wrong member for that hop
    const wrongMember = whiteboardTool({
      key: "k1",
      ownerId: "alice",
      botId: "ada",
      boards,
    });
    expect(String(await run(wrongMember, write))).toStartWith("Refused.");
    const wrongPerson = whiteboardTool({
      key: "k1",
      ownerId: "bob",
      botId: "kai",
      boards,
    });
    expect(String(await run(wrongPerson, write))).toStartWith("Refused.");
    expect(boards.get("k1", "alice")).toBeNull();
    // once the hop ends the same tool is refused
    const own = whiteboardTool({
      key: "k1",
      ownerId: "alice",
      botId: "kai",
      boards,
    });
    expect(String(await run(own, write))).toBe("Whiteboard saved.");
    boards.close("k1");
    expect(String(await run(own, { understand: "late" }))).toStartWith(
      "Refused.",
    );
    expect(boards.get("k1", "alice")?.understand).toBe("x");
    // a board is read by its owner only
    expect(boards.get("k1", "bob")).toBeNull();
  });

  test("a model cannot name a hop, a member or a person; more than 12 parts or an odd state is refused", async () => {
    const boards = createWhiteboards();
    boards.open("k1", "alice", "kai");
    const tool = whiteboardTool({
      key: "k1",
      ownerId: "alice",
      botId: "kai",
      boards,
    });
    expect(tool.definition.name).toBe(WHITEBOARD_TOOL);
    const properties = Object.keys(
      (tool.definition.parameters as { properties: object }).properties,
    );
    expect(properties).not.toContain("hop");
    expect(properties).not.toContain("member");
    expect(properties).not.toContain("user");
    for (const bad of [
      { hop: "k2" },
      { member: "ada" },
      {
        parts: Array.from({ length: PARTS_MAX + 1 }, () => ({
          text: "p",
          state: "to do",
        })),
      },
      { parts: [{ text: "p", state: "finished" }] },
      { join: "maybe" },
    ])
      expect(String(await run(tool, bad))).toStartWith("Refused.");
    expect(boards.get("k1", "alice")).toBeNull();
  });

  test("texts are filtered when written and bounded", async () => {
    const boards = createWhiteboards();
    boards.open("k1", "alice", "kai");
    const tool = whiteboardTool({
      key: "k1",
      ownerId: "alice",
      botId: "kai",
      boards,
    });
    await run(tool, {
      understand: `Read ${FAKE_KEY} then open https://example.com/a?x=1 and /workspace/out/game.html`,
      plan: "word ".repeat(1000),
      deliver: "```rm -rf everything```",
    });
    const board = boards.get("k1", "alice");
    expect(JSON.stringify(board)).not.toContain(FAKE_KEY);
    expect(board?.understand).not.toContain("example.com");
    expect(board?.understand).not.toContain("/workspace");
    expect(board?.deliver).not.toContain("rm -rf");
    expect(Array.from(board?.plan ?? "").length).toBeLessThanOrEqual(600);
  });

  test("a board goes 30 minutes after the hop ends, and 6 hours after the last write at the latest", () => {
    expect(KEEP_AFTER_END_MS).toBe(DONE_VISIBLE_MS);
    let clock = 0;
    const boards = createWhiteboards(() => clock);
    boards.open("a", "alice", "kai");
    boards.write("a", "alice", "kai", { understand: "u" });
    boards.open("b", "alice", "kai");
    boards.write("b", "alice", "kai", { understand: "u" });
    boards.close("a");
    clock = KEEP_AFTER_END_MS - 1;
    expect(boards.get("a", "alice")).not.toBeNull();
    clock = KEEP_AFTER_END_MS + 1;
    expect(boards.get("a", "alice")).toBeNull();
    expect(boards.get("b", "alice")).not.toBeNull();
    clock = KEEP_AFTER_WRITE_MS + 1;
    expect(boards.get("b", "alice")).toBeNull();
  });
});

describe("the hand-off delivery", () => {
  const FORWARD: HandoffWork = {
    fromBotId: "freeduet",
    toBotId: "gamedev",
    actorId: "user-1",
    threadId: "thread-1",
    runId: "run-1",
    depth: 1,
    task: "build a game",
  };
  function deliver(
    work: HandoffWork,
    boards?: ReturnType<typeof createWhiteboards>,
    during?: (tools: HeadlessTool[]) => Promise<void>,
  ) {
    const used: unknown[] = [];
    const agent = {
      threadId: "",
      messages: [] as unknown[],
      setMessages(m: unknown[]) {
        agent.messages = m;
      },
      use(...m: unknown[]) {
        used.push(...m);
      },
    };
    const delivery = createHandoffDelivery({
      admission: serverTurnAdmission,
      ...(boards ? { whiteboards: boards } : {}),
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
              await during?.(toolsOf(used));
              subscriber.next({ type: "RUN_FINISHED" } as unknown as BaseEvent);
              subscriber.complete();
            })();
          }),
      },
    });
    return {
      used,
      run: () =>
        delivery.deliver({
          work,
          message: "m",
          shown: "s",
          assertion: "signed",
        }),
    };
  }
  const toolsOf = (used: unknown[]) =>
    ((used[0] as { tools?: HeadlessTool[] } | undefined)?.tools ??
      []) as HeadlessTool[];

  test("a forward hop is offered the tool, it writes while the hop runs, and it is refused once the hop ended", async () => {
    const boards = createWhiteboards();
    let held: HeadlessTool | undefined;
    const turn = deliver(FORWARD, boards, async (tools) => {
      held = tools.find((tool) => tool.definition.name === WHITEBOARD_TOOL);
      expect(
        String(
          await run(held as HeadlessTool, {
            understand: "u",
            parts: [{ text: "a", state: "tested" }],
          }),
        ),
      ).toContain("1 of 1");
      expect(boards.get(handoffNoteKey(FORWARD), "user-1")?.understand).toBe(
        "u",
      );
      expect(boards.get(handoffNoteKey(FORWARD), "someone-else")).toBeNull();
    });
    await turn.run();
    expect(held).toBeDefined();
    expect(
      String(await run(held as HeadlessTool, { understand: "late" })),
    ).toStartWith("Refused.");
  });

  test("a relay (the answer coming back) and a deployment with no store get no tool", async () => {
    const boards = createWhiteboards();
    const relay = deliver({ ...FORWARD, answerIn: "thread-1" }, boards);
    await relay.run();
    expect(relay.used).toHaveLength(0);
    const none = deliver(FORWARD);
    await none.run();
    expect(none.used).toHaveLength(0);
  });

  test("the brief carries one short fixed paragraph that names the tool, and it is not in a member's prompt", () => {
    expect(WHITEBOARD_NOTE).toContain(WHITEBOARD_TOOL);
    expect(WHITEBOARD_NOTE.length).toBeLessThan(700);
    expect(WHITEBOARD_NOTE).toContain("think before");
    expect(WHITEBOARD_NOTE).toContain("deliver only if everything works");
  });
});

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const hex = () => randomUUID().replaceAll("-", "");
const prefix = `wb-${randomUUID().slice(0, 8)}`;
const alice = `${prefix}-alice`;
const bob = `${prefix}-bob`;
const aliceHop = `hop:${hex()}:${hex()}`;
const bobHop = `hop:${hex()}:${hex()}`;
const aliceBot = `${prefix}-kai`;
const payloadOf = (owner: string, bot: string, task: string) => ({
  fromBotId: `${prefix}-iris`,
  toBotId: bot,
  toName: "Kai",
  actorId: owner,
  threadId: `${prefix}-thread-${owner}`,
  runId: `run-${owner}`,
  task,
});

beforeAll(async () => {
  await database.insert(users).values([
    { id: alice, email: `${alice}@example.test` },
    { id: bob, email: `${bob}@example.test` },
  ]);
  await database.insert(workItems).values([
    {
      kind: HANDOFF_KIND,
      key: aliceHop,
      claimedBy: "w",
      leaseUntil: new Date(Date.now() + 600_000),
      payload: payloadOf(alice, aliceBot, "Build the game"),
    },
    {
      kind: HANDOFF_KIND,
      key: bobHop,
      claimedBy: "w",
      leaseUntil: new Date(Date.now() + 600_000),
      payload: payloadOf(bob, `${prefix}-ada`, "Bob private sheet"),
    },
  ]);
});
afterAll(async () => {
  await database
    .delete(workItems)
    .where(
      sql`${workItems.key} like ${"hop:%"} and ${workItems.payload}->>'actorId' like ${`${prefix}%`}`,
    );
  await database.delete(users).where(sql`${users.id} like ${`%${prefix}%`}`);
});

const notes = createWorkNotes();
const boards = createWhiteboards();
const keyOf = (owner: string, bot: string) =>
  handoffNoteKey(payloadOf(owner, bot, ""));

function appFor() {
  const activity = createActivityStore(database);
  const auth = {
    handler: () => new Response("no"),
    api: {
      getSession: async ({ headers }: { headers: Headers }) => {
        const match = /session=([^;]+)/.exec(headers.get("cookie") ?? "");
        return match
          ? {
              user: {
                id: match[1] as string,
                email: `${match[1]}@example.test`,
                role: "user" as const,
              },
            }
          : null;
      },
    },
  };
  const root = new Hono();
  root.route(
    "/api/freeduet/work-status",
    createWorkStatusRoutes(
      createRequireUser(auth, { rolesForUser: async () => ["user"] }),
      { hops: activity.workStatusRows, attention: activity.attention },
      notes,
      () => Date.now(),
      boards,
    ),
  );
  return root;
}
const list = (who: string) =>
  appFor().request("/api/freeduet/work-status", {
    headers: { cookie: `session=${who}` },
  });
const ask = (path: string, who?: string) =>
  appFor().request(`/api/freeduet/work-status/${path}`, {
    headers: who ? { cookie: `session=${who}` } : {},
  });

describe("the whiteboard on the mirror route", () => {
  test("the owner gets the filtered board and the plan line; nobody else gets anything", async () => {
    boards.open(keyOf(alice, aliceBot), alice, aliceBot);
    boards.write(keyOf(alice, aliceBot), alice, aliceBot, {
      understand: `Open it. ${FAKE_KEY}`,
      parts: [
        { text: "page", state: "tested" },
        { text: "score", state: "tested" },
        { text: "sound", state: "doing" },
      ],
      deliver: "tested at https://example.com/x",
    });
    const mine = await ask(encodeURIComponent(aliceHop), alice);
    expect(mine.status).toBe(200);
    expect(mine.headers.get("cache-control")).toBe("private, no-store");
    const body = (
      (await mine.json()) as {
        "work-mirror": {
          whiteboard: { understand: string; deliver: string; parts: unknown[] };
          plan: { tested: number; total: number };
        };
      }
    )["work-mirror"];
    expect(body.plan).toEqual({ tested: 2, total: 3 });
    expect(body.whiteboard.parts).toHaveLength(3);
    expect(JSON.stringify(body)).not.toContain(FAKE_KEY);
    expect(body.whiteboard.deliver).not.toContain("example.com");
    // the list carries the plan line as numbers only
    const listed = (await (await list(alice)).json()) as {
      "work-status": { handoffs: Array<{ id: string; plan: unknown }> };
    };
    expect(
      listed["work-status"].handoffs.find((hop) => hop.id === aliceHop)?.plan,
    ).toEqual({ tested: 2, total: 3 });
    // Bob and a stranger get the same 404, and Bob's list shows no plan of Alice's
    for (const who of [bob, undefined]) {
      const res = await ask(encodeURIComponent(aliceHop), who);
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: "Not found." });
    }
    const bobList = JSON.stringify(await (await list(bob)).json());
    expect(bobList).not.toContain(aliceHop);
  });

  test("a hop with no board answers whiteboard null and plan null", async () => {
    const res = await ask(encodeURIComponent(bobHop), bob);
    const body = (
      (await res.json()) as {
        "work-mirror": { whiteboard: unknown; plan: unknown };
      }
    )["work-mirror"];
    expect(body.whiteboard).toBeNull();
    expect(body.plan).toBeNull();
  });
});
