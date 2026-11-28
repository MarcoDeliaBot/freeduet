import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { createActivityStore } from "../src/activity/activity";
import { HANDOFF_KIND } from "../src/agents/handoff";
import {
  configureBotLifecycle,
  createBotLifecycleStore,
  guardBotTurn,
  isAllWorkPaused,
  isBotPaused,
  resetBotLifecycleForTests,
} from "../src/agents/lifecycle";
import type { AuditEventInput } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { agents, users } from "../src/db/schema/core";
import { workItems } from "../src/db/schema/work";
import { createTakeBackControlRoutes } from "../src/freeduet/take-back-control-routes";
import { createRoutineRunner } from "../src/routines/runner";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D227 "Take back control" against a real PostgreSQL, with two people. The property is "only the person who
 * pressed it": every stop is paired with an assertion that the other person's identical work was not touched.
 */
const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `tbc-${randomUUID()}`;
const ada = `${prefix}-ada`;
const bob = `${prefix}-bob`;
const iris = `${prefix}-iris`;
const kai = `${prefix}-kai`;
const keys = {
  adaQueued: `${prefix}-hop-ada-queued`,
  adaRunning: `${prefix}-hop-ada-running`,
  adaRelay: `${prefix}-hop-ada-relay`,
  bobQueued: `${prefix}-hop-bob-queued`,
};

const lifecycle = createBotLifecycleStore(database);
const activity = createActivityStore(database);
const audit: AuditEventInput[] = [];
const runnerCalls: string[] = [];

const hono = new Hono().route(
  "/api/freeduet/take-back-control",
  createTakeBackControlRoutes(
    async (context, next) => {
      const id = context.req.header("x-test-user");
      if (!id) return context.json({ error: "no" }, 401);
      context.set("actor", { id, email: `${id}@example.test`, role: "user" });
      await next();
    },
    {
      lifecycle,
      activity,
      stopRunsOf: async (owner) => {
        runnerCalls.push(owner);
        return owner === ada ? 2 : 0;
      },
      auditStore: {
        insert: async (event: AuditEventInput) => void audit.push(event),
      } as never,
    },
  ),
);

const call = (user: string, body?: unknown) =>
  hono.request("http://t/api/freeduet/take-back-control", {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", "x-test-user": user },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

const hop = (key: string, actorId: string, extra: object = {}) => ({
  kind: HANDOFF_KIND,
  key,
  payload: {
    fromBotId: iris,
    toBotId: kai,
    actorId,
    threadId: `${prefix}-t-${actorId}`,
    task: "Find the invoice",
    ...extra,
  },
});

beforeAll(async () => {
  configureBotLifecycle({ database });
  await database.insert(users).values([
    { id: ada, email: `${ada}@example.test` },
    { id: bob, email: `${bob}@example.test` },
  ]);
  await database.insert(agents).values([
    { id: iris, name: "Iris", type: "built_in", configuration: {} },
    { id: kai, name: "Kai", type: "built_in", configuration: {} },
  ]);
  await database.insert(workItems).values([
    hop(keys.adaQueued, ada),
    {
      ...hop(keys.adaRunning, ada),
      claimedBy: "worker",
      leaseUntil: new Date(Date.now() + 60_000),
    },
    hop(keys.adaRelay, ada, { answerIn: "a-thread" }),
    hop(keys.bobQueued, bob),
  ]);
});

afterAll(async () => {
  await database
    .delete(workItems)
    .where(inArray(workItems.key, Object.values(keys)));
  await database.delete(users).where(inArray(users.id, [ada, bob]));
  await database.delete(agents).where(inArray(agents.id, [iris, kai]));
  resetBotLifecycleForTests();
  await database.$client.close();
});

const finishedAt = async (key: string) =>
  (await database.select().from(workItems).where(eq(workItems.key, key)))[0]
    ?.finishedAt;

describe("Take back control (D227)", () => {
  test("a person who is not signed in gets nothing, and nothing is stopped", async () => {
    const response = await hono.request(
      "http://t/api/freeduet/take-back-control",
      { method: "POST", body: JSON.stringify({ action: "stop" }) },
    );
    expect(response.status).toBe(401);
    expect(audit).toHaveLength(0);
    expect(await isBotPaused(ada, iris)).toBe(false);
  });

  test("a bad action is refused and changes nothing", async () => {
    expect((await call(ada, { action: "explode" })).status).toBe(400);
    expect((await call(ada, {})).status).toBe(400);
    expect(await isBotPaused(ada, iris)).toBe(false);
  });

  test("stop cancels Ada's running turns and hand-offs and leaves Bob's alone", async () => {
    const adaTurn = await guardBotTurn({ ownerUserId: ada, agentId: iris });
    const adaOtherBot = await guardBotTurn({ ownerUserId: ada, agentId: kai });
    const bobTurn = await guardBotTurn({ ownerUserId: bob, agentId: iris });

    const response = await call(ada, { action: "stop" });
    expect(response.status).toBe(200);
    // 2 runs the runner stopped + 1 hand-off that was only queued; the running hand-off is one of the runs.
    expect(await response.json()).toEqual({ stopped: 3, paused: true });
    expect(runnerCalls).toEqual([ada]);

    expect(adaTurn.aborted).toBe(true);
    expect(adaOtherBot.aborted).toBe(true);
    expect(bobTurn.aborted).toBe(false);

    expect(await finishedAt(keys.adaQueued)).toBeTruthy();
    expect(await finishedAt(keys.adaRunning)).toBeTruthy();
    const [stoppedRow] = await database
      .select()
      .from(workItems)
      .where(eq(workItems.key, keys.adaRunning));
    expect(stoppedRow?.lastError).toBe("Stopped by the person");
    expect(stoppedRow?.claimedBy).toBeNull();
    // A relay is the tail of a hop, not a task of its own; and Bob's hop is his.
    expect(await finishedAt(keys.adaRelay)).toBeNull();
    expect(await finishedAt(keys.bobQueued)).toBeNull();
  });

  test("one audit record per press, for the person who pressed", () => {
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      eventType: "bot.work_taken_back",
      targetType: "person",
      targetId: ada,
      actorUserId: ada,
    });
    expect(audit[0]?.payload).toMatchObject({
      stopped: 3,
      runs: 2,
      handoffs: 2,
      queuedHandoffs: 1,
    });
  });

  test("while paused nothing of Ada's starts, and Bob's work still does", async () => {
    expect(await isBotPaused(ada, iris)).toBe(true);
    expect(await isBotPaused(ada, kai)).toBe(true);
    expect(await isBotPaused(bob, iris)).toBe(false);
    // The hand-off refusal chooses its words from this: all work paused, not one Bot.
    expect(await isAllWorkPaused(ada)).toBe(true);
    expect(await isAllWorkPaused(bob)).toBe(false);
    await expect(
      guardBotTurn({ ownerUserId: ada, agentId: iris }),
    ).rejects.toThrow("paused");
    await guardBotTurn({ ownerUserId: bob, agentId: kai });

    // A routine of hers fires and is skipped, not run.
    const finished: [string, string][] = [];
    let ran = false;
    const runner = createRoutineRunner({
      routineStore: {
        runContext: async () => ({
          routineId: "r",
          ownerUserId: ada,
          agentId: iris,
          channelId: "c",
          instruction: "x",
          enabled: true,
        }),
        recordRunChannel: async () => {},
        finishRun: async (id: string, status: string) =>
          void finished.push([id, status]),
      } as never,
      channelStore: {
        get: async () => ({ id: "c", threadId: "t" }),
        recordActivity: async () => {},
      } as never,
      runTurn: async () => {
        ran = true;
        return { replyText: "no" };
      },
    });
    await runner.run("run-1");
    expect(ran).toBe(false);
    expect(finished[0]?.[1]).toBe("skipped");

    expect(await (await call(ada)).json()).toMatchObject({
      "take-back-control": { paused: true },
    });
    expect(await (await call(bob)).json()).toMatchObject({
      "take-back-control": { paused: false, pausedAt: null },
    });
  });

  test("resume lifts the pause for Ada only, is audited, and keeps a single-Bot pause", async () => {
    await lifecycle.pause(ada, kai);
    const response = await call(ada, { action: "resume" });
    expect(await response.json()).toEqual({ paused: false });
    expect(audit.map((row) => row.eventType)).toEqual([
      "bot.work_taken_back",
      "bot.work_resumed",
    ]);
    expect(await isBotPaused(ada, iris)).toBe(false);
    // Kai was paused by her on his own before: the whole-team resume does not wake him.
    expect(await isBotPaused(ada, kai)).toBe(true);
    await lifecycle.resume(ada, kai);
    expect(await isBotPaused(ada, kai)).toBe(false);
    // Hand-offs stopped are not brought back.
    expect(await finishedAt(keys.adaQueued)).toBeTruthy();
  });

  test("a second stop is harmless and stops nothing more", async () => {
    await call(ada, { action: "stop" });
    const again = await call(ada, { action: "stop" });
    expect(await again.json()).toEqual({ stopped: 2, paused: true });
    await call(ada, { action: "resume" });
  });
});

describe("a part of the stop that throws (D227)", () => {
  test("the pause stays, what was stopped is reported, the failed part is named and audited", async () => {
    await call(ada, { action: "resume" });
    const before = audit.length;
    const failing = new Hono().route(
      "/api/freeduet/take-back-control",
      createTakeBackControlRoutes(
        async (context, next) => {
          context.set("actor", {
            id: ada,
            email: `${ada}@example.test`,
            role: "user",
          });
          await next();
        },
        {
          lifecycle,
          activity: {
            stopAllHandoffs: async () => {
              throw new Error("database blip");
            },
          },
          stopRunsOf: async () => 2,
          auditStore: {
            insert: async (event: AuditEventInput) => void audit.push(event),
          } as never,
        },
      ),
    );
    const response = await failing.request(
      "http://t/api/freeduet/take-back-control",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "stop" }),
      },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      stopped: 2,
      paused: true,
      failed: ["handoffs"],
    });
    expect(await isBotPaused(ada, iris)).toBe(true);
    expect(audit.length).toBe(before + 1);
    expect(audit.at(-1)?.payload).toMatchObject({ failed: ["handoffs"] });
    await call(ada, { action: "resume" });
  });
});
