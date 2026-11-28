/**
 * D189: `GET /api/freeduet/work-status/:id`, the one-way mirror, against a real PostgreSQL with TWO people.
 * Every "she can read it" is paired with "he cannot", and every refusal is the same 404.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { createActivityStore } from "../src/activity/activity";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { createRequireUser } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import { users } from "../src/db/schema/core";
import { workItems } from "../src/db/schema/work";
import {
  plainClip,
  STEPS_KEPT,
  STEPS_SERVED,
} from "../src/freeduet/work-mirror";
import { createWorkNotes, handoffNoteKey } from "../src/freeduet/work-status";
import { createWorkStatusRoutes } from "../src/freeduet/work-status-routes";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

type Mirror = {
  state: string;
  toName: string;
  task: string;
  more: boolean;
  steps: Array<{ role: string; text?: string; tool?: string; label?: string }>;
};

// Built at run time so the source holds no key-shaped literal.
const FAKE_KEY = ["sk", "a".repeat(32)].join("-");

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const hex = () => randomUUID().replaceAll("-", "");
const prefix = `wm-${randomUUID().slice(0, 8)}`;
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
      claimedBy: "worker-a",
      leaseUntil: new Date(Date.now() + 10 * 60_000),
      payload: payloadOf(
        alice,
        aliceBot,
        "Build the game. Save it in /workspace/out/game.html and see https://example.com/spec?token=abc123",
      ),
    },
    {
      kind: HANDOFF_KIND,
      key: bobHop,
      claimedBy: "worker-b",
      leaseUntil: new Date(Date.now() + 10 * 60_000),
      payload: payloadOf(bob, `${prefix}-ada`, "Bob private payroll sheet"),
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

const notes = createWorkNotes(() => Date.now());
const keyOf = (owner: string, bot: string) =>
  handoffNoteKey(payloadOf(owner, bot, ""));

/** A real `requireUser` over a fake session service: the cookie "session=<id>" is that person; anything else has none. */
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
    ),
  );
  return root;
}
const ask = (path: string, headers: Record<string, string> = {}) =>
  appFor().request(`/api/freeduet/work-status/${path}`, { headers });
const as = (who: string) => ({ cookie: `session=${who}` });

describe("GET /api/freeduet/work-status/:id (the mirror)", () => {
  test("the owner gets the task, the state and the steps; no path, link, command or secret", async () => {
    notes.begin(keyOf(alice, aliceBot));
    notes.event(
      keyOf(alice, aliceBot),
      "TOOL_CALL_START",
      "mcp__freeduet__computer_write_file",
    );
    notes.say(
      keyOf(alice, aliceBot),
      `I saved it to /workspace/out/game.html and checked https://example.com/x.\n$ rm -rf /workspace\nThe key is ${FAKE_KEY} done.`,
    );
    const response = await ask(encodeURIComponent(aliceHop), as(alice));
    expect(response.status).toBe(200);
    const text = await response.text();
    const body = (JSON.parse(text) as { "work-mirror": Mirror })[
      "work-mirror"
    ] as Mirror;
    expect(body.state).toBe("working");
    expect(body.toName).toBe("Kai");
    expect(body.task).toContain("Build the game");
    expect(body.steps.map((step: { role: string }) => step.role)).toEqual([
      "tool",
      "assistant",
    ]);
    expect(body.steps[0]).toMatchObject({
      tool: "computer_write_file",
      label: "writing a file",
    });
    for (const leak of [
      "/workspace",
      "game.html",
      "example.com",
      "https://",
      "rm -rf",
      FAKE_KEY.slice(0, 6),
      "abc123",
      "mcp__freeduet",
    ])
      expect(text).not.toContain(leak);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  test("another user, no sign-in, a member token, an unknown id and malformed ids all get the same 404", async () => {
    const same = async (response: Response) => {
      expect(response.status).toBe(404);
      return response.text();
    };
    const bodies = [
      await same(await ask(encodeURIComponent(aliceHop), as(bob))),
      await same(await ask(encodeURIComponent(aliceHop))),
      await same(
        await ask(encodeURIComponent(aliceHop), {
          authorization: "Bearer a-member-token",
        }),
      ),
      await same(
        await ask(encodeURIComponent(`hop:${hex()}:${hex()}`), as(alice)),
      ),
      await same(await ask("..%2F..%2Fetc", as(alice))),
      await same(await ask(encodeURIComponent("hop:x y;drop"), as(alice))),
      await same(await ask("a".repeat(500), as(alice))),
    ];
    expect(new Set(bodies).size).toBe(1);
    // Bob's own hop is his; Alice cannot read it either.
    expect(await same(await ask(encodeURIComponent(bobHop), as(alice)))).toBe(
      bodies[0] as string,
    );
    expect((await ask(encodeURIComponent(bobHop), as(bob))).status).toBe(200);
  });

  test("a long run is capped at the newest steps and says that more exist", async () => {
    const key = keyOf(alice, aliceBot);
    notes.begin(key);
    for (let index = 0; index < STEPS_KEPT + 20; index += 1)
      notes.say(key, `step number ${index}`);
    const response = await ask(encodeURIComponent(aliceHop), as(alice));
    const body = ((await response.json()) as { "work-mirror": Mirror })[
      "work-mirror"
    ];
    expect(body.steps).toHaveLength(STEPS_SERVED);
    expect(body.more).toBe(true);
    expect(body.steps.at(-1)?.text).toBe(`step number ${STEPS_KEPT + 19}`);
  });

  test("a hop with no steps yet says so, and `more` is false", async () => {
    notes.begin(keyOf(alice, aliceBot));
    const body = (
      (await (await ask(encodeURIComponent(aliceHop), as(alice))).json()) as {
        "work-mirror": Mirror;
      }
    )["work-mirror"];
    expect(body.steps).toEqual([]);
    expect(body.more).toBe(false);
  });
});

describe("plainClip", () => {
  test("replaces paths, links, domains, addresses, commands, code and keys, and clips", () => {
    const cases: Array<[string, string]> = [
      ["open C:\\Users\\me\\a.txt now", "C:\\Users"],
      ["see ./src/app.ts please", "src/app.ts"],
      ["go to www.example.org/page", "example.org"],
      ["mail me at me@example.com", "me@example"],
      ["run `npm install foo` then", "npm install"],
      // Built at run time so the source holds no key-shaped literal for the secret scan.
      [
        ["token:", ["abcdefghijklmnop", "1234567890"].join("")].join(" "),
        "abcdefghij",
      ],
    ];
    for (const [input, leak] of cases)
      expect(plainClip(input, 200)).not.toContain(leak);
    for (const [input, leak] of [
      ["the password is hunter2", "hunter2"],
      ["Authorization: Bearer abc", "abc"],
      ["pw hunter2", "hunter2"],
      ["my pin = 4821", "4821"],
      ["passcode was 998877", "998877"],
    ] as const)
      expect(plainClip(input, 200)).not.toContain(leak);
    expect(plainClip("and/or fine", 200)).toBe("and/or fine");
    expect(plainClip("x".repeat(50), 10)).toHaveLength(10);
  });
});
