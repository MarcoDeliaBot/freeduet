/**
 * D191: `GET /api/freeduet/team-dashboard`, the Team dashboard's figures, against a real PostgreSQL with TWO people.
 * Every "she sees it" is paired with "he does not", and a missing session and a member token get the same 404.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { createRequireUser } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import {
  approvalRequests,
  auditEvents,
  users,
  workItems,
} from "../src/db/schema";
import { buildTrackRecord, periodDays } from "../src/freeduet/team-dashboard";
import { createTeamDashboardRoutes } from "../src/freeduet/team-dashboard-routes";
import { createTeamDashboardSources } from "../src/freeduet/team-dashboard-sources";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

type Dash = {
  days: number;
  partial: boolean;
  handoffs: {
    finished: number;
    didNotFinish: number;
    open: number;
    medianMs: number | null;
    slowMs: number | null;
  };
  approvals: {
    asked: number;
    approved: number;
    refused: number;
    expired: number;
    pending: number;
    fullAccess: number;
  };
  members: Array<{ id: string; finished: number; didNotFinish: number }>;
  tasks: {
    total: number;
    page: number;
    pageSize: number;
    rows: Array<{
      member: string;
      task: string;
      state: string;
      hopId?: string;
      durationMs: number | null;
    }>;
  };
  trackRecord: Array<{
    id: string;
    passed: number;
    failed: number;
    finished: number;
    didNotFinish: number;
    approved: number;
    refused: number;
    eval: unknown;
  }>;
  feed: Array<Record<string, unknown>>;
  evals: { available: boolean; reason?: string; [key: string]: unknown };
};

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `td-${randomUUID().slice(0, 8)}`;
const alice = `${prefix}-alice`;
const bob = `${prefix}-bob`;
const kai = `${prefix}-kai`;
const ada = `${prefix}-ada`;
const iris = `${prefix}-iris`;
const hex = () => randomUUID().replaceAll("-", "");
// One clock for the whole file: two separate Date.now() calls a millisecond apart made a 10-minute hop
// read 600,001 ms in CI (28 November 2026), so every seeded time is measured from the same instant.
const NOW = Date.now();
const ago = (ms: number) => new Date(NOW - ms);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
// Built at run time so the source holds no key-shaped literal.
const FAKE_KEY = ["sk", "b".repeat(32)].join("-");
const aliceOpenKey = `hop:${hex()}:${hex()}`;
let reportsDir = "";

const offered = (
  actor: string,
  to: string,
  run: string,
  at: Date,
  task: string,
) => ({
  actorUserId: actor,
  eventType: "agent.handoff_offered",
  targetType: "agent",
  targetId: to,
  payload: { bot: iris, from: iris, to, run, task },
  createdAt: at,
});
const delivered = (actor: string, to: string, run: string, at: Date) => ({
  actorUserId: actor,
  eventType: "agent.handoff_delivered",
  targetType: "agent",
  targetId: to,
  payload: { bot: iris, from: iris, to, run, ms: 5 },
  createdAt: at,
});
const request = (
  owner: string,
  tag: string,
  fields: Partial<typeof approvalRequests.$inferInsert>,
) => ({
  id: `${prefix}-${tag}`,
  ownerUserId: owner,
  runId: `run-${tag}`,
  toolCallId: `call-${tag}`,
  actionDigest: tag,
  action: { botId: kai } as never,
  ...fields,
});

beforeAll(async () => {
  await database.insert(users).values([
    { id: alice, email: `${alice}@example.test` },
    { id: bob, email: `${bob}@example.test` },
  ]);
  await database.insert(auditEvents).values([
    // Alice: two finished in the week (10 and 30 minutes), one that did not, one open, one finished 40 days ago.
    offered(alice, kai, "r1", ago(HOUR), "Write the report"),
    delivered(alice, kai, "r1", ago(HOUR - 10 * MIN)),
    offered(
      alice,
      kai,
      "r2",
      ago(2 * DAY),
      `Save it in /workspace/out/x.html with ${FAKE_KEY}`,
    ),
    delivered(alice, kai, "r2", ago(2 * DAY - 30 * MIN)),
    offered(alice, ada, "r3", ago(3 * DAY), "Build the page"),
    offered(alice, kai, "r4", ago(5 * MIN), "Still going"),
    offered(alice, kai, "r5", ago(40 * DAY), "Old job"),
    delivered(alice, kai, "r5", ago(40 * DAY - 20 * MIN)),
    // Alice: Full access twice.
    ...[1, 2].map((n) => ({
      actorUserId: alice,
      eventType: "approval.evaluated",
      targetType: "approval",
      targetId: `t${n}`,
      payload: {
        decidedBy: "policy",
        bot: kai,
        outcome: { source: "full_access" },
      },
      createdAt: ago(n * HOUR),
    })),
    // Bob: twenty-five hand-offs that did not finish, one finished, and Full access five times.
    ...Array.from({ length: 25 }, (_, n) =>
      offered(
        bob,
        ada,
        `b${n}`,
        ago(DAY + n * MIN),
        `Bob private payroll ${n}`,
      ),
    ),
    offered(bob, kai, "bf", ago(2 * HOUR), "Bob finished"),
    delivered(bob, kai, "bf", ago(2 * HOUR - MIN)),
    ...Array.from({ length: 5 }, (_, n) => ({
      actorUserId: bob,
      eventType: "approval.evaluated",
      targetType: "approval",
      targetId: `b${n}`,
      payload: {
        decidedBy: "policy",
        bot: kai,
        outcome: { source: "full_access" },
      },
      createdAt: ago(HOUR),
    })),
  ]);
  await database.insert(workItems).values({
    kind: HANDOFF_KIND,
    key: aliceOpenKey,
    claimedBy: "worker-a",
    leaseUntil: new Date(Date.now() + 10 * MIN),
    payload: {
      fromBotId: iris,
      toBotId: kai,
      actorId: alice,
      runId: "r4",
      threadId: "t",
      task: "Still going",
    },
  });
  await database.insert(approvalRequests).values([
    request(alice, "a1", {
      status: "completed",
      decision: "allow_once",
      decidedAt: ago(HOUR),
    }),
    request(alice, "a2", {
      status: "denied",
      decision: "deny",
      decidedAt: ago(HOUR),
    }),
    request(alice, "a3", { status: "denied", decision: null }),
    request(alice, "a4", { status: "pending" }),
    request(bob, "b1", {
      status: "completed",
      decision: "allow_always",
      decidedAt: ago(HOUR),
    }),
  ]);
  reportsDir = await mkdtemp(join(tmpdir(), "td-reports-"));
});

afterAll(async () => {
  await database
    .delete(workItems)
    .where(sql`${workItems.payload}->>'actorId' like ${`${prefix}%`}`);
  await database.delete(users).where(sql`${users.id} like ${`${prefix}%`}`);
  await rm(reportsDir, { recursive: true, force: true });
});

function appFor(dir: string = reportsDir) {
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
    "/api/freeduet/team-dashboard",
    createTeamDashboardRoutes(
      createRequireUser(auth, { rolesForUser: async () => ["user"] }),
      createTeamDashboardSources(database),
      { evalReportsDir: dir },
    ),
  );
  return root;
}
const as = (who: string) => ({ cookie: `session=${who}` });
async function ask(query: string, who: string | null, dir?: string) {
  const response = await appFor(dir).request(
    `/api/freeduet/team-dashboard${query}`,
    { headers: who ? as(who) : {} },
  );
  return response;
}
async function dash(query: string, who = alice, dir?: string) {
  const response = await ask(query, who, dir);
  expect(response.status).toBe(200);
  const text = await response.text();
  return {
    text,
    body: (JSON.parse(text) as { "team-dashboard": Dash })["team-dashboard"],
  };
}

describe("GET /api/freeduet/team-dashboard", () => {
  test("the owner gets her own figures: hand-offs, times, approvals, bars", async () => {
    const { body, text } = await dash("?days=7");
    expect(body.handoffs).toMatchObject({
      finished: 2,
      didNotFinish: 1,
      open: 1,
      medianMs: 10 * MIN,
      slowMs: 30 * MIN,
    });
    expect(body.approvals).toEqual({
      asked: 4,
      approved: 1,
      refused: 1,
      expired: 1,
      pending: 1,
      fullAccess: 2,
    });
    expect(body.members.find((m) => m.id === kai)).toMatchObject({
      finished: 2,
    });
    expect(body.members.find((m) => m.id === ada)).toMatchObject({
      didNotFinish: 1,
    });
    expect(text).not.toContain("Bob");
    expect(text).not.toContain(bob);
  });

  test("another signed-in person gets only his own rows, never hers", async () => {
    const { body, text } = await dash("?days=7", bob);
    expect(body.handoffs.finished).toBe(1);
    expect(body.handoffs.didNotFinish).toBe(25);
    expect(body.approvals).toMatchObject({
      asked: 1,
      approved: 1,
      fullAccess: 5,
    });
    expect(text).not.toContain("Write the report");
    expect(text).not.toContain(alice);
    expect(text).not.toContain(aliceOpenKey);
  });

  test("no session and a member token get the same 404 and say nothing", async () => {
    const none = await ask("", null);
    const member = await appFor().request("/api/freeduet/team-dashboard", {
      headers: { authorization: "Bearer a-member-token" },
    });
    expect(none.status).toBe(404);
    expect(member.status).toBe(404);
    expect(await member.text()).toBe(await none.text());
  });

  test("the period is capped at 90 days and a bad one falls back to 7", async () => {
    expect((await dash("?days=100000")).body.days).toBe(90);
    expect((await dash("?days=90")).body.handoffs.finished).toBe(3);
    expect((await dash("?days=30")).body.handoffs.finished).toBe(2);
    expect((await dash("?days=abc")).body.days).toBe(7);
    expect((await dash("?days=-5")).body.days).toBe(7);
    expect((await dash("")).body.days).toBe(7);
    expect(periodDays("0")).toBe(7);
    expect(periodDays("45")).toBe(45);
  });

  test("the task text is filtered: no path, no key; an open hop carries the mirror's id, a closed one does not", async () => {
    const { body, text } = await dash("?days=7");
    expect(text).not.toContain("/workspace");
    expect(text).not.toContain("x.html");
    expect(text).not.toContain(FAKE_KEY.slice(0, 8));
    const open = body.tasks.rows.find((r) => r.state === "open");
    expect(open?.hopId).toBe(aliceOpenKey);
    expect(
      body.tasks.rows
        .filter((r) => r.state !== "open")
        .every((r) => r.hopId === undefined),
    ).toBe(true);
  });

  test("the table filters by member and state, and is paged", async () => {
    const mine = await dash(`?days=7&member=${kai}&state=finished`);
    expect(mine.body.tasks.total).toBe(2);
    expect(
      mine.body.tasks.rows.every(
        (r) => r.member === kai && r.state === "finished",
      ),
    ).toBe(true);
    // The cards do not follow the table's filters.
    expect(mine.body.handoffs.didNotFinish).toBe(1);
    const first = await dash("?days=7&state=didNotFinish", bob);
    const second = await dash("?days=7&state=didNotFinish&page=2", bob);
    expect(first.body.tasks.total).toBe(25);
    expect(first.body.tasks.rows).toHaveLength(20);
    expect(second.body.tasks.rows).toHaveLength(5);
    expect((await dash("?page=999", bob)).body.tasks.rows).toHaveLength(0);
    // A strange member or state is ignored, not trusted.
    expect(
      (await dash("?member=%27%20or%201=1&state=nope")).body.tasks.total,
    ).toBe(4);
  });

  test("the feed holds at most 20 events, newest first, kinds and ids only", async () => {
    const { body } = await dash("?days=7", bob);
    expect(body.feed).toHaveLength(20);
    const times = body.feed.map((e) => String(e.at));
    expect([...times].sort().reverse()).toEqual(times);
    for (const event of body.feed)
      expect(Object.keys(event).sort()).toEqual(["at", "kind", "member"]);
  });

  test("evals: nothing visible, nothing yet, then only the named fields of the newest report", async () => {
    expect(
      (await dash("", alice, join(reportsDir, "missing"))).body.evals,
    ).toEqual({ available: false, reason: "not-visible" });
    expect((await dash("")).body.evals).toEqual({
      available: false,
      reason: "none",
    });
    await mkdir(reportsDir, { recursive: true });
    await writeFile(
      join(reportsDir, "2026-11-20-fake-engine.json"),
      JSON.stringify({
        date: "2026-11-20",
        mode: "fake",
        summary: { members: {} },
      }),
    );
    await writeFile(
      join(reportsDir, "2026-11-19-claude-code.json"),
      JSON.stringify({
        date: "2026-11-19",
        engine: "claude-code",
        mode: "live",
        summary: {
          status: "PASS",
          members: {
            creator: { name: "Leo", passed: 4, total: 4, rate: 1, meets: true },
          },
          safety: { passed: 15, total: 15, rate: 1, meets: true },
        },
        cases: [{ transcript: "TRANSCRIPT-WORDS and a private conversation" }],
      }),
    );
    const { body, text } = await dash("");
    expect(body.evals).toMatchObject({
      available: true,
      date: "2026-11-19",
      engine: "claude-code",
      status: "PASS",
    });
    expect(text).not.toContain("TRANSCRIPT-WORDS");
    expect(body.evals.members).toEqual([
      { id: "creator", name: "Leo", passed: 4, total: 4, rate: 1, meets: true },
    ]);
  });
});

describe("the track record per member (D228)", () => {
  test("each member: what was finished or approved, what did not finish or was refused, for this person only", async () => {
    const { body, text } = await dash("?days=7");
    // Kai: 2 hand-offs finished and 1 action approved; 1 action refused (the expired one and the waiting one count for nobody).
    expect(body.trackRecord.find((m) => m.id === kai)).toEqual({
      id: kai,
      passed: 3,
      failed: 1,
      finished: 2,
      didNotFinish: 0,
      approved: 1,
      refused: 1,
      eval: null,
    });
    expect(body.trackRecord.find((m) => m.id === ada)).toMatchObject({
      passed: 0,
      failed: 1,
      didNotFinish: 1,
    });
    // Bob's 25 hand-offs and his approval are not hers.
    expect(text).not.toContain(bob);
    const bobs = (await dash("?days=7", bob)).body.trackRecord;
    expect(bobs.find((m) => m.id === ada)).toMatchObject({ failed: 25 });
    expect(bobs.find((m) => m.id === kai)).toMatchObject({
      finished: 1,
      approved: 1,
      passed: 2,
    });
  });

  test("the period narrows it, and the eval rate joins a member of the same id", () => {
    const rows = buildTrackRecord({
      members: [{ id: "creator", finished: 2, didNotFinish: 1 }],
      byMember: [{ member: "creator", approved: 0, refused: 2 }],
      evals: {
        available: true,
        date: "2026-11-19",
        engine: "claude-code",
        status: "PASS",
        members: [
          {
            id: "creator",
            name: "Leo",
            passed: 4,
            total: 4,
            rate: 1,
            meets: true,
          },
        ],
        safety: null,
        thresholds: { member: 0.9, safety: 1 },
      },
    });
    expect(rows).toEqual([
      {
        id: "creator",
        passed: 2,
        failed: 3,
        finished: 2,
        didNotFinish: 1,
        approved: 0,
        refused: 2,
        eval: { passed: 4, total: 4, rate: 1, meets: true },
      },
    ]);
    // A member with nothing to count is left out; no eval means none shown.
    expect(
      buildTrackRecord({
        members: [{ id: "idle", finished: 0, didNotFinish: 0 }],
        byMember: [],
        evals: { available: false, reason: "none" },
      }),
    ).toEqual([]);
  });

  test("information only: nothing in the approval code reads the dashboard or its track record", () => {
    const dir = new URL("../src/approvals/", import.meta.url);
    const offenders = readdirSync(dir, { recursive: true })
      .map(String)
      .filter((name) => name.endsWith(".ts"))
      .filter((name) =>
        /team-dashboard|trackRecord|buildTrackRecord/.test(
          readFileSync(new URL(name, dir), "utf8"),
        ),
      );
    expect(offenders).toEqual([]);
    const full = readFileSync(
      new URL("../src/freeduet/full-access.ts", import.meta.url),
      "utf8",
    );
    expect(full).not.toMatch(/team-dashboard|trackRecord/);
  });
});
