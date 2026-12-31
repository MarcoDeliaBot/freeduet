/**
 * D451: the person's routes over their learned skills (docs/design/lessons-to-skills.md 4.4 to 4.7), through the real
 * app of a sign-in deployment (same-origin guard, remote limits, pairing) over PostgreSQL. The second model is a
 * function here, the session is `x-test-session` (support/signin-app.ts); no network address is used.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray, like, sql } from "drizzle-orm";
import { Hono } from "hono";
import { type AuditStore, createAuditStore } from "../src/audit";
import { createRequireUser } from "../src/auth/guards";
import { remoteMayReach } from "../src/auth/remote-limits";
import { createDatabase } from "../src/db/client";
import {
  agents,
  auditEvents,
  learnedSkills,
  learnedSkillVersions,
  users,
} from "../src/db/schema";
import type { SkillCheckCompleter } from "../src/freeduet/learned-skills/check";
import { createLearnedSkillRoutes } from "../src/freeduet/learned-skills/routes";
import { createLearnedSkills } from "../src/freeduet/learned-skills/store";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import {
  assembleSignIn,
  PEOPLE,
  pairedCookie,
  peerAt,
  seedPairings,
  signInConfig,
  stubAuth,
  stubRoles,
} from "./support/signin-app";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
/** Enough connections for calls that really run at the same time. */
const many = createDatabase(testDatabaseUrl(), { max: 8 });
/** Letters only: eight digits in a row would be refused as a long number. */
const prefix = `learned-routes-${randomUUID()
  .slice(0, 8)
  .replace(/\d/g, (digit) => "ghijklmnop"[Number(digit)] as string)}`;
const ADMIN = PEOPLE.admin.id;
const USER = PEOPLE.user.id;
const MEMBER = `${prefix}-member`;
const TITLE = `${prefix} price table`;
const QUOTE = "put the changes first";
const BASE = "/api/freeduet/learned-skills";

let quiet: ReturnType<typeof spyOn>[] = [];
beforeAll(async () => {
  quiet = [
    spyOn(console, "warn").mockImplementation(() => {}),
    spyOn(console, "info").mockImplementation(() => {}),
  ];
  for (const [id, email] of [
    [ADMIN, `${prefix}-admin@example.test`],
    [USER, `${prefix}-user@example.test`],
  ] as const)
    await database.insert(users).values({ id, email }).onConflictDoNothing();
  await database
    .insert(agents)
    .values({
      id: MEMBER,
      name: "Penny",
      type: "remote_ag_ui",
      configuration: {},
    })
    .onConflictDoNothing();
});
afterAll(async () => {
  await database
    .delete(learnedSkills)
    .where(inArray(learnedSkills.ownerUserId, [ADMIN, USER]));
  await database.execute(
    sql`delete from note_index where member_bot_id = ${MEMBER}`,
  );
  await database.execute(
    sql`update users set preferences = preferences - 'freeduetApproveFailedSkills' where id in (${ADMIN}, ${USER})`,
  );
  await database.delete(agents).where(eq(agents.id, MEMBER));
  for (const spy of quiet) spy.mockRestore();
  await many.$client.close();
  await database.$client.close();
});

type Marks = { labels?: string[]; clear?: number; silent?: boolean };
/** A second model that answers as told, with the call's own nonce and one label per step. */
const completer = (marks: () => Marks): SkillCheckCompleter => {
  return async (system, user) => {
    const { labels, clear, silent } = marks();
    if (silent) return null;
    const nonce = /"check":"([0-9a-f]+)"/.exec(system)?.[1];
    const material = JSON.parse(user.split("\n")[2] ?? "{}") as {
      draft: { steps: unknown[] };
    };
    const revision = system.includes('"old"');
    return {
      engine: "claude-code",
      model: "sonnet",
      text: JSON.stringify({
        check: nonce,
        steps: material.draft.steps.map((_, at) => ({
          step: at + 1,
          label: labels?.[at] ?? "grounded",
        })),
        new: {
          clear: clear ?? 0.8,
          reusable: 0.8,
          ...(revision ? { keeps: 1 } : {}),
        },
        ...(revision ? { old: { clear: 0.5, reusable: 0.5 } } : {}),
      }),
    };
  };
};
let marks: Marks = {};
const answering = completer(() => marks);
let asked = 0;
/** Held by a test that wants a check still running. */
let hold: Promise<void> | undefined;
const model: SkillCheckCompleter = async (system, user) => {
  asked += 1;
  await hold;
  return answering(system, user);
};
const store = createLearnedSkills(many, model);

let minute = 0;
async function note(owner: string, words = QUOTE) {
  minute += 1;
  const noteId = `20261201${String(minute).padStart(6, "0")}-hop-${randomUUID().replace(/-/g, "").slice(0, 24)}`;
  await database.execute(sql`
    insert into note_index (owner_user_id, member_bot_id, note_id, asked, worked, corrected, noted_at)
    values (${owner}, ${MEMBER}, ${noteId}, 'weekly price table', 'one row each', ${words}, '2026-12-01T10:00:00Z')`);
  return { member: MEMBER, noteId };
}

/** A draft of this person, checked by the second model with `how`. */
async function propose(
  owner: string,
  how: Marks = {},
  revisionOf?: string,
  title = TITLE,
) {
  marks = how;
  const steps = [];
  for (let at = 0; at < 3; at += 1)
    steps.push({
      text: `Do part ${at} of ${title} with care.`,
      quote: QUOTE,
      ...(await note(owner)),
    });
  const made = await store.propose(owner, {
    scope: "member",
    member: MEMBER,
    ...(revisionOf ? { skillId: revisionOf } : {}),
    draft: {
      title,
      summary: "When the person asks for the weekly price table",
      ifFails: "Say which step failed and ask.",
      steps,
    },
  });
  if (!made.ok) throw new Error(made.reason);
  return made;
}

const config = signInConfig({ AGENT_COMPUTER_URL: "http://127.0.0.1:9" });
const audit = createAuditStore(database);
const assemble = (auditStore: AuditStore | undefined) =>
  assembleSignIn(config, {
    12: auditStore,
    34: {
      pairings: seedPairings(config).service,
      learnedSkills: { database: many, store },
    },
  }).app;
const app = assemble(audit);

type Who = "admin" | "user" | "nobody";
type How = {
  who?: Who;
  /** "computer": paired and straight from this machine. "tunnel": a paired phone behind a proxy. "remote": unpaired. */
  from?: "computer" | "tunnel" | "remote";
  headers?: Record<string, string>;
  app?: typeof app;
};
async function call(
  method: string,
  path: string,
  body?: unknown,
  how: How = {},
) {
  const { who = "admin", from = "computer" } = how;
  const headers: Record<string, string> = {
    ...(who === "nobody" ? {} : { "x-test-session": who }),
    ...(body === undefined ? {} : { "content-type": "application/json" }),
  };
  if (from !== "remote" && who !== "nobody")
    headers.cookie = pairedCookie(
      config,
      who,
      from === "tunnel" ? "device" : "computer",
    );
  if (from === "tunnel") headers["x-forwarded-for"] = "203.0.113.7";
  const response = await (how.app ?? app).request(
    `${BASE}${path}`,
    {
      method,
      headers: { ...headers, ...how.headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    peerAt("127.0.0.1"),
  );
  return {
    status: response.status,
    body: (await response.json().catch(() => ({}))) as Record<string, unknown>,
  };
}

const rows = (skillId: string) =>
  database
    .select()
    .from(learnedSkillVersions)
    .where(eq(learnedSkillVersions.skillId, skillId))
    .orderBy(learnedSkillVersions.number);
const states = async (skillId: string) =>
  (await rows(skillId)).map((each) => each.state);
type Shown = {
  id: string;
  fingerprint: string;
  stamp: string;
  [key: string]: unknown;
};
type ShownSkill = { id: string; versions: Shown[]; [key: string]: unknown };
const listed = async (skillId: string, how: How = {}) => {
  const { body } = await call("GET", "", undefined, how);
  return (body.skills as ShownSkill[]).find(
    (skill) => skill.id === skillId,
  ) as ShownSkill;
};
/** The version and the fingerprint as the person's page shows them. */
async function shown(skillId: string, versionId: string, how: How = {}) {
  const skill = await listed(skillId, how);
  const version = skill.versions.find((each) => each.id === versionId);
  if (!version) throw new Error("not on the page");
  return {
    versionId,
    fingerprint: version.fingerprint,
    stamp: version.stamp,
  };
}
const approve = async (skillId: string, versionId: string, how: How = {}) =>
  call("POST", `/${skillId}/approve`, await shown(skillId, versionId), how);
const trailOf = async (skillId: string) =>
  (
    await database
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.targetId, skillId))
      .orderBy(auditEvents.createdAt)
  ).map((event) => event.payload as Record<string, unknown>);
/** What a rollback sends: the text on screen. */
const read = async (skillId: string, versionId: string, how: How = {}) => {
  const { fingerprint } = await shown(skillId, versionId, how);
  return { versionId, fingerprint };
};
const setting = (enabled: boolean, how: How = {}) =>
  call("PUT", "/setting", { enabled, confirm: true }, how);

/** A skill with two approved versions, the second active. */
async function twoVersions(title = TITLE) {
  const one = await propose(ADMIN, {}, undefined, title);
  expect((await approve(one.skillId, one.versionId)).status).toBe(200);
  const two = await propose(ADMIN, { clear: 0.9 }, one.skillId, `${title} two`);
  expect((await approve(one.skillId, two.versionId)).status).toBe(200);
  return { skillId: one.skillId, one: one.versionId, two: two.versionId };
}

describe("who may ask", () => {
  test("no session, a member's token, a remote session, a phone through a tunnel, another person and another page change nothing", async () => {
    const made = await propose(ADMIN);
    const input = await shown(made.skillId, made.versionId);
    const approveWith = (how: How) =>
      call("POST", `/${made.skillId}/approve`, input, how);

    // A tool, a routine, a task, a trigger and a hand-off have no session; neither has a Bot's token.
    const doors: Record<string, string>[] = [
      {},
      { "x-openbot-agent-token": "a-member-token" },
      { authorization: "Bearer a-run-assertion" },
    ];
    for (const headers of doors)
      expect((await approveWith({ who: "nobody", headers })).status).toBe(401);

    const remote = await approveWith({ from: "remote" });
    expect(remote.status).toBe(403);
    expect(remote.body.code).toBe("remote_session_limited");
    const phone = await approveWith({ from: "tunnel" });
    expect(phone).toMatchObject({ status: 403, body: { code: "away" } });
    const other = await approveWith({ who: "user" });
    expect(other).toMatchObject({ status: 404 });
    const page = await approveWith({
      headers: { origin: "https://evil.example" },
    });
    expect(page.status).toBe(403);
    expect(await states(made.skillId)).toEqual(["proposed"]);

    // The same for every other change.
    const changes: [string, string, unknown][] = [
      ["POST", `/${made.skillId}/refuse`, { versionId: made.versionId }],
      ["POST", `/${made.skillId}/switch-off`, undefined],
      [
        "POST",
        `/${made.skillId}/rollback`,
        { versionId: input.versionId, fingerprint: input.fingerprint },
      ],
      ["POST", `/${made.skillId}/recheck`, { versionId: made.versionId }],
      ["DELETE", `/${made.skillId}`, undefined],
      ["PUT", "/setting", { enabled: true, confirm: true }],
    ];
    for (const [method, path, body] of changes) {
      expect((await call(method, path, body, { who: "nobody" })).status).toBe(
        401,
      );
      expect((await call(method, path, body, { from: "remote" })).status).toBe(
        403,
      );
      expect(
        (await call(method, path, body, { from: "tunnel" })).body.code,
      ).toBe("away");
      if (path !== "/setting")
        expect((await call(method, path, body, { who: "user" })).status).toBe(
          404,
        );
    }
    expect(await states(made.skillId)).toEqual(["proposed"]);
    expect(await store.approveFailed(ADMIN)).toBe(false);

    // Another person reads none of it, and a remote session reads nothing at all.
    expect(await listed(made.skillId, { who: "user" })).toBeUndefined();
    expect((await call("GET", "", undefined, { from: "remote" })).status).toBe(
      403,
    );
    for (const path of [BASE, `${BASE}/x/approve`, `${BASE}/setting`])
      expect(remoteMayReach("GET", path)).toBe(false);
    // A paired browser elsewhere reads, and is told that it changes nothing.
    const fromPhone = await call("GET", "", undefined, { from: "tunnel" });
    expect(fromPhone.body).toMatchObject({
      canChange: false,
      canActivate: false,
    });
    expect(
      (await listed(made.skillId, { from: "tunnel" })).versions[0],
    ).toMatchObject({ canApprove: false });
  });

  test("where the person cannot be told from a member's computer, nothing is activated", async () => {
    const made = await propose(ADMIN);
    const input = await shown(made.skillId, made.versionId);
    const bare = new Hono();
    bare.route(
      "/",
      createLearnedSkillRoutes({
        database: many,
        store,
        requireUser: createRequireUser(stubAuth, stubRoles),
        audit: { record: async () => {} },
        singleUserWithoutSecret: true,
      }),
    );
    const send = (method: string, path: string, body: unknown) =>
      bare.request(
        path,
        {
          method,
          headers: {
            "x-test-session": "admin",
            "content-type": "application/json",
          },
          body: JSON.stringify(body),
        },
        peerAt("127.0.0.1"),
      );
    for (const response of [
      await send("POST", `/${made.skillId}/approve`, input),
      await send("POST", `/${made.skillId}/rollback`, {
        versionId: input.versionId,
        fingerprint: input.fingerprint,
      }),
      await send("PUT", "/setting", { enabled: true, confirm: true }),
    ])
      expect(await response.json()).toMatchObject({ code: "no_secret" });
    expect(await states(made.skillId)).toEqual(["proposed"]);
    expect(await store.approveFailed(ADMIN)).toBe(false);
    // Refusing only narrows, and works.
    const no = await send("POST", `/${made.skillId}/refuse`, {
      versionId: made.versionId,
    });
    expect(no.status).toBe(200);
  });

  test("a person who is not an administrator approves their own skill", async () => {
    const made = await propose(USER);
    const input = await shown(made.skillId, made.versionId, { who: "user" });
    expect(
      (await call("POST", `/${made.skillId}/approve`, input, { who: "user" }))
        .status,
    ).toBe(200);
    expect(await states(made.skillId)).toEqual(["active"]);
  });
});

describe("approve", () => {
  test("the card's facts come from the server; the right fingerprint activates, with an audit line and no text", async () => {
    const made = await propose(ADMIN);
    const skill = await listed(made.skillId);
    expect(skill).toMatchObject({
      status: "waiting",
      member: { id: MEMBER, name: "Penny" },
      mainId: made.versionId,
      waitingId: made.versionId,
    });
    expect(skill.versions[0]).toMatchObject({
      canApprove: true,
      didNotPass: false,
      previous: null,
      check: {
        engine: "claude-code",
        model: "sonnet",
        grounded: 3,
        total: 3,
        percent: 100,
        score: 0.86,
      },
      ifFails: "Say which step failed and ask.",
    });
    const [front] = skill.versions as unknown as { steps: unknown[] }[];
    expect(front?.steps[0]).toEqual({
      text: `Do part 0 of ${TITLE} with care.`,
      member: { id: MEMBER, name: "Penny" },
      date: "2026-12-01T10:00:00.000Z",
      quote: QUOTE,
      unavailable: false,
      label: "grounded",
    });
    expect((await approve(made.skillId, made.versionId)).status).toBe(200);
    expect(await states(made.skillId)).toEqual(["active"]);
    const trail = await trailOf(made.skillId);
    expect(trail.map((line) => line.change)).toEqual([
      "learned_skill_approval_requested",
      "learned_skill_approved",
    ]);
    const written = JSON.stringify(trail);
    expect(written).not.toContain(TITLE);
    expect(written).not.toContain(QUOTE);
  });

  test("a wrong fingerprint activates nothing", async () => {
    const made = await propose(ADMIN);
    const other = await propose(ADMIN, {}, undefined, `${prefix} other`);
    const { fingerprint } = await shown(other.skillId, other.versionId);
    const answer = await call("POST", `/${made.skillId}/approve`, {
      ...(await shown(made.skillId, made.versionId)),
      fingerprint,
    });
    expect(answer).toMatchObject({
      status: 409,
      body: { code: "fingerprint" },
    });
    expect(await states(made.skillId)).toEqual(["proposed"]);
    // A version of one skill is not reached through another.
    const crossed = await call(
      "POST",
      `/${made.skillId}/approve`,
      await shown(other.skillId, other.versionId),
    );
    expect(crossed.status).toBe(404);
    expect(await states(other.skillId)).toEqual(["proposed"]);
  });

  test("refused, not checked and withdrawn versions are not approved", async () => {
    const no = await propose(ADMIN);
    const input = await shown(no.skillId, no.versionId);
    expect(
      (
        await call("POST", `/${no.skillId}/refuse`, {
          versionId: no.versionId,
        })
      ).status,
    ).toBe(200);
    expect(await states(no.skillId)).toEqual(["refused"]);
    expect(
      (await call("POST", `/${no.skillId}/approve`, input)).body.code,
    ).toBe("state");
    expect((await trailOf(no.skillId)).at(-1)?.change).toBe(
      "learned_skill_refused",
    );

    const silent = await propose(ADMIN, { silent: true });
    expect((await approve(silent.skillId, silent.versionId)).body.code).toBe(
      "state",
    );
    expect(await states(silent.skillId)).toEqual(["not_checked"]);

    const gone = await propose(ADMIN);
    const before = await shown(gone.skillId, gone.versionId);
    const [version] = await rows(gone.skillId);
    await database.execute(
      sql`delete from note_index where note_id = ${version?.noteRefs[0]?.noteId}`,
    );
    expect(
      (await call("POST", `/${gone.skillId}/approve`, before)).body.code,
    ).toBe("state");
    expect(await states(gone.skillId)).toEqual(["withdrawn"]);
  });

  test("a verdict made against a text that is no longer the approved one activates nothing", async () => {
    const skill = await twoVersions();
    const three = await propose(
      ADMIN,
      { clear: 0.95 },
      skill.skillId,
      `${prefix} three`,
    );
    const input = await shown(skill.skillId, three.versionId);
    const view = await listed(skill.skillId);
    expect(
      view.versions.find((each) => each.id === three.versionId)?.previous,
    ).toMatchObject({ number: 2, title: `${TITLE} two` });

    // The person goes back to version 1: version 3 was compared with version 2.
    expect(
      (
        await call(
          "POST",
          `/${skill.skillId}/rollback`,
          await read(skill.skillId, skill.one),
        )
      ).status,
    ).toBe(200);
    const answer = await call("POST", `/${skill.skillId}/approve`, input);
    expect(answer).toMatchObject({ status: 409, body: { code: "stale" } });
    expect(await states(skill.skillId)).toEqual([
      "active",
      "superseded",
      "not_checked",
    ]);
    const [, , after] = await rows(skill.skillId);
    expect(after).toMatchObject({ verdict: null, score: null });
  });

  test("the base is read inside the locked transaction, not before it", async () => {
    const skill = await twoVersions();
    const three = await propose(
      ADMIN,
      { clear: 0.95 },
      skill.skillId,
      `${prefix} three`,
    );
    const input = await shown(skill.skillId, three.versionId);
    let answer: ReturnType<typeof call> | undefined;
    // Another action holds the skill's row, the approval waits for it, and the approved text changes meanwhile.
    await many.transaction(async (holder) => {
      await holder.execute(
        sql`select 1 from learned_skills where id = ${skill.skillId} for update`,
      );
      answer = call("POST", `/${skill.skillId}/approve`, input);
      await Bun.sleep(300);
      await holder
        .update(learnedSkillVersions)
        .set({ state: "superseded" })
        .where(eq(learnedSkillVersions.id, skill.two));
      await holder
        .update(learnedSkillVersions)
        .set({ state: "active" })
        .where(eq(learnedSkillVersions.id, skill.one));
    });
    expect(await answer).toMatchObject({
      status: 409,
      body: { code: "stale" },
    });
    expect(await states(skill.skillId)).toEqual([
      "active",
      "superseded",
      "not_checked",
    ]);
  });

  test("the page opens a stale verdict again before it shows a score", async () => {
    const skill = await twoVersions();
    const three = await propose(
      ADMIN,
      { clear: 0.95 },
      skill.skillId,
      `${prefix} three`,
    );
    await call(
      "POST",
      `/${skill.skillId}/rollback`,
      await read(skill.skillId, skill.one),
    );
    const view = await listed(skill.skillId);
    expect(
      view.versions.find((each) => each.id === three.versionId),
    ).toMatchObject({
      state: "not_checked",
      reason: "base_changed",
      check: null,
      canApprove: false,
      previous: { number: 1 },
    });
  });

  test("without the audit line nothing is activated", async () => {
    const made = await propose(ADMIN);
    const input = await shown(made.skillId, made.versionId);
    const dead = {
      ...audit,
      insert: async () => {
        throw new Error("the trail is down");
      },
    } as AuditStore;
    for (const without of [dead, undefined]) {
      const answer = await call("POST", `/${made.skillId}/approve`, input, {
        app: assemble(without),
      });
      expect(answer).toMatchObject({
        status: 503,
        body: { code: "no_audit" },
      });
    }
    expect(await states(made.skillId)).toEqual(["proposed"]);
    // What only narrows goes ahead.
    const no = await call(
      "POST",
      `/${made.skillId}/refuse`,
      { versionId: made.versionId },
      { app: assemble(dead) },
    );
    expect(no.status).toBe(200);
  });
});

describe("a skill that did not pass", () => {
  test("the setting is off by default, needs its warning's yes, and each use is on the trail", async () => {
    const page = await call("GET", "");
    expect(page.body.approveFailed).toBe(false);
    const made = await propose(ADMIN, { labels: ["hallucinated"] });
    expect(await states(made.skillId)).toEqual(["did_not_pass"]);
    let view = await listed(made.skillId);
    expect(view.versions[0]).toMatchObject({
      canApprove: false,
      didNotPass: true,
      reason: "not_grounded",
      check: { grounded: 2, total: 3, percent: 66 },
    });
    expect((await approve(made.skillId, made.versionId)).body.code).toBe(
      "setting_off",
    );

    const bare = await call("PUT", "/setting", { enabled: true });
    expect(bare).toMatchObject({ status: 400, body: { code: "confirm" } });
    expect(await store.approveFailed(ADMIN)).toBe(false);
    expect((await setting(true)).status).toBe(200);
    // One person's setting.
    expect(
      (await call("GET", "", undefined, { who: "user" })).body.approveFailed,
    ).toBe(false);
    view = await listed(made.skillId);
    expect(view.versions[0].canApprove).toBe(true);
    expect((await approve(made.skillId, made.versionId)).status).toBe(200);
    expect(await states(made.skillId)).toEqual(["active"]);
    for (const line of await trailOf(made.skillId))
      expect(line.didNotPass).toBe("approved with the person's setting");
    expect((await setting(false)).status).toBe(200);
    expect(await store.approveFailed(ADMIN)).toBe(false);
    const switched = (await trailOf("approve_failed_setting")).map(
      (line) => line.change,
    );
    expect(switched.slice(-2)).toEqual([
      "approve_failed_skills_on",
      "approve_failed_skills_off",
    ]);
  });

  test("the store refuses it too when the setting went off between the page and the press", async () => {
    const made = await propose(ADMIN, { labels: ["contradicted"] });
    const { fingerprint, stamp } = await shown(made.skillId, made.versionId);
    expect(
      await store.approve(ADMIN, made.skillId, {
        versionId: made.versionId,
        fingerprint,
        stamp,
        override: true,
      }),
    ).toEqual({ ok: false, reason: "setting_off" });
    expect(
      await store.approve(ADMIN, made.skillId, {
        versionId: made.versionId,
        fingerprint,
        stamp,
        override: false,
      }),
    ).toEqual({ ok: false, reason: "state" });
    expect(await states(made.skillId)).toEqual(["did_not_pass"]);
  });
});

/** Elsewhere the version is opened again and checked again: the person's page still shows the old verdict. */
async function checkedAgain(versionId: string, how: Marks) {
  await database
    .update(learnedSkillVersions)
    .set({
      state: "not_checked",
      reason: "base_changed",
      verdict: null,
      score: null,
      previousScore: null,
      checkedAt: null,
      baseVersionId: null,
    })
    .where(eq(learnedSkillVersions.id, versionId));
  marks = how;
  return store.check(ADMIN, versionId);
}

describe("the verdict that was on screen", () => {
  test("a press on a page that showed a pass activates nothing once the version has failed", async () => {
    const made = await propose(ADMIN);
    const input = await shown(made.skillId, made.versionId);
    expect(
      await checkedAgain(made.versionId, { labels: ["hallucinated"] }),
    ).toBe("did_not_pass");
    expect((await setting(true)).status).toBe(200);
    const answer = await call("POST", `/${made.skillId}/approve`, input);
    await setting(false);
    expect(answer).toMatchObject({ status: 409, body: { code: "verdict" } });
    expect(await states(made.skillId)).toEqual(["did_not_pass"]);
    expect(await trailOf(made.skillId)).toEqual([]);
  });

  test("a new verdict of the same kind is another verdict, for the route and for the store", async () => {
    const made = await propose(ADMIN);
    const input = await shown(made.skillId, made.versionId);
    expect(await checkedAgain(made.versionId, { clear: 0.3 })).toBe("proposed");
    expect(
      (await call("POST", `/${made.skillId}/approve`, input)).body.code,
    ).toBe("verdict");
    expect(
      await store.approve(ADMIN, made.skillId, { ...input, override: false }),
    ).toEqual({ ok: false, reason: "verdict" });
    expect(await states(made.skillId)).toEqual(["proposed"]);
    const { stamp: _, ...without } = await shown(made.skillId, made.versionId);
    expect(
      (await call("POST", `/${made.skillId}/approve`, without)).body.code,
    ).toBe("invalid");
    expect((await approve(made.skillId, made.versionId)).status).toBe(200);
  });
});

describe("one lock order: the skill's row first", () => {
  test("opening a stale verdict again beside other actions never deadlocks", async () => {
    const skill = await twoVersions();
    const three = await propose(
      ADMIN,
      { clear: 0.95 },
      skill.skillId,
      `${prefix} three`,
    );
    const failures: string[] = [];
    for (let round = 0; round < 100; round += 1) {
      // Stale again: a verdict against version 1 while version 2 is the approved one.
      await database
        .update(learnedSkillVersions)
        .set({ state: "proposed", baseVersionId: skill.one })
        .where(eq(learnedSkillVersions.id, three.versionId));
      const done = await Promise.allSettled([
        store.reopen(ADMIN, three.versionId),
        store.refuse(ADMIN, skill.skillId, three.versionId),
      ]);
      for (const each of done)
        if (each.status === "rejected")
          failures.push(String(each.reason?.cause ?? each.reason));
    }
    expect(failures).toEqual([]);
  }, 60_000);

  test("reading the list takes no write lock while the base is unchanged", async () => {
    const made = await propose(ADMIN);
    await many.transaction(async (holder) => {
      await holder.execute(
        sql`select 1 from learned_skills where id = ${made.skillId} for update`,
      );
      await holder.execute(
        sql`select 1 from learned_skill_versions where id = ${made.versionId} for update`,
      );
      const answer = await Promise.race([
        store.reopen(ADMIN, made.versionId),
        Bun.sleep(1_500).then(() => "waited for a lock"),
      ]);
      expect(answer).toBe("proposed");
    });
  });
});

describe("switch off, roll back, delete, check again", () => {
  test("a revision that did not pass is waiting: no second one stands beside it", async () => {
    const skill = await twoVersions();
    const failed = await propose(
      ADMIN,
      { labels: ["hallucinated"] },
      skill.skillId,
      `${prefix} failed`,
    );
    expect(failed.state).toBe("did_not_pass");
    await expect(
      propose(ADMIN, { clear: 0.95 }, skill.skillId, `${prefix} second`),
    ).rejects.toThrow("waiting");
    expect(await states(skill.skillId)).toEqual([
      "superseded",
      "active",
      "did_not_pass",
    ]);
  });

  test("without the audit line a rollback and switching the setting on change nothing", async () => {
    const skill = await twoVersions();
    const input = await read(skill.skillId, skill.one);
    const dead = {
      ...audit,
      insert: async () => {
        throw new Error("the trail is down");
      },
    } as AuditStore;
    for (const without of [dead, undefined]) {
      const how = { app: assemble(without) };
      for (const answer of [
        await call("POST", `/${skill.skillId}/rollback`, input, how),
        await setting(true, how),
      ])
        expect(answer).toMatchObject({
          status: 503,
          body: { code: "no_audit" },
        });
    }
    expect(await states(skill.skillId)).toEqual(["superseded", "active"]);
    expect(await store.approveFailed(ADMIN)).toBe(false);
  });

  test("two presses of Check again while the model is slow ask it once", async () => {
    const made = await propose(ADMIN, { silent: true });
    marks = {};
    let release = () => {};
    hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    const before = asked;
    const press = () =>
      call("POST", `/${made.skillId}/recheck`, { versionId: made.versionId });
    const both = await Promise.all([press(), press()]);
    expect(both.map((each) => each.status)).toEqual([202, 202]);
    expect((await press()).status).toBe(202);
    expect((await listed(made.skillId)).checking).toBe(true);
    release();
    hold = undefined;
    for (let at = 0; at < 50; at += 1) {
      if ((await states(made.skillId))[0] === "proposed") break;
      await Bun.sleep(50);
    }
    expect(await states(made.skillId)).toEqual(["proposed"]);
    expect(asked - before).toBe(1);
    expect(await trailOf(made.skillId)).toHaveLength(1);
  });

  test("the store itself activates only a waiting version and goes back only to an approved one", async () => {
    const skill = await twoVersions();
    const three = await propose(
      ADMIN,
      { clear: 0.95 },
      skill.skillId,
      `${prefix} three`,
    );
    const { fingerprint } = await shown(skill.skillId, three.versionId);
    const back = () =>
      store.rollback(ADMIN, skill.skillId, {
        versionId: three.versionId,
        fingerprint,
      });
    expect(await back()).toEqual({ ok: false, reason: "state" });
    await store.refuse(ADMIN, skill.skillId, three.versionId);
    expect(await back()).toEqual({ ok: false, reason: "state" });
    for (const versionId of [three.versionId, skill.one, skill.two])
      expect(
        await store.approve(ADMIN, skill.skillId, {
          versionId,
          fingerprint: (await shown(skill.skillId, versionId)).fingerprint,
          stamp: (await shown(skill.skillId, versionId)).stamp,
          override: false,
        }),
      ).toEqual({ ok: false, reason: "state" });
    // Another person's call reaches nothing.
    for (const done of [
      await store.rollback(USER, skill.skillId, {
        versionId: skill.one,
        fingerprint,
      }),
      await store.switchOff(USER, skill.skillId),
      await store.refuse(USER, skill.skillId, three.versionId),
    ])
      expect(done).toEqual({ ok: false, reason: "no_skill" });
    expect(await store.remove(USER, skill.skillId)).toBe(false);
    expect(await states(skill.skillId)).toEqual([
      "superseded",
      "active",
      "refused",
    ]);
  });

  test("rollback gives the exact earlier text, asks no model, and only takes an approved version", async () => {
    const skill = await twoVersions();
    const [one] = await rows(skill.skillId);
    const off = await call("POST", `/${skill.skillId}/switch-off`);
    expect(off.status).toBe(200);
    expect(await states(skill.skillId)).toEqual(["superseded", "superseded"]);
    expect(await listed(skill.skillId)).toMatchObject({
      status: "off",
      activeId: null,
      mainId: skill.two,
    });
    expect((await call("POST", `/${skill.skillId}/switch-off`)).body.code).toBe(
      "state",
    );

    marks = { silent: true };
    const input = await read(skill.skillId, skill.one);
    const wrong = await call("POST", `/${skill.skillId}/rollback`, {
      ...input,
      fingerprint: "0".repeat(64),
    });
    expect(wrong.body.code).toBe("fingerprint");
    expect(await states(skill.skillId)).toEqual(["superseded", "superseded"]);
    expect(
      (await call("POST", `/${skill.skillId}/rollback`, input)).status,
    ).toBe(200);
    expect(await states(skill.skillId)).toEqual(["active", "superseded"]);
    const [back] = await rows(skill.skillId);
    expect([back?.title, back?.summary, back?.instructions]).toEqual([
      one?.title,
      one?.summary,
      one?.instructions,
    ]);
    expect(back?.fingerprint).toBe(one?.fingerprint as string);
    const changes = (await trailOf(skill.skillId)).map((line) => line.change);
    expect(changes).toContain("learned_skill_switched_off");
    expect(changes).toContain("learned_skill_rolled_back");

    // A version that was never approved is no place to go back to.
    const refused = await propose(
      ADMIN,
      { clear: 0.95 },
      skill.skillId,
      `${prefix} never`,
    );
    const never = await read(skill.skillId, refused.versionId);
    await call("POST", `/${skill.skillId}/refuse`, {
      versionId: refused.versionId,
    });
    expect(
      (await call("POST", `/${skill.skillId}/rollback`, never)).body.code,
    ).toBe("state");
    expect(await states(skill.skillId)).toEqual([
      "active",
      "superseded",
      "refused",
    ]);
  });

  test("delete removes the skill, its versions and quotes", async () => {
    const skill = await twoVersions();
    expect((await call("DELETE", `/${skill.skillId}`)).status).toBe(200);
    expect(await rows(skill.skillId)).toEqual([]);
    expect(
      await database
        .select()
        .from(learnedSkills)
        .where(eq(learnedSkills.id, skill.skillId)),
    ).toEqual([]);
    expect(await listed(skill.skillId)).toBeUndefined();
    expect((await call("DELETE", `/${skill.skillId}`)).status).toBe(404);
    const trail = await trailOf(skill.skillId);
    expect(trail.at(-1)?.change).toBe("learned_skill_deleted");
    expect(JSON.stringify(trail)).not.toContain(QUOTE);
  });

  test("a version with no answer is checked again, once per press, without holding the request", async () => {
    const made = await propose(ADMIN, { silent: true });
    marks = {};
    const answer = await call("POST", `/${made.skillId}/recheck`, {
      versionId: made.versionId,
    });
    expect(answer).toMatchObject({ status: 202, body: { checking: true } });
    for (let at = 0; at < 50; at += 1) {
      if ((await states(made.skillId))[0] === "proposed") break;
      await Bun.sleep(50);
    }
    expect(await states(made.skillId)).toEqual(["proposed"]);
    expect((await trailOf(made.skillId)).map((line) => line.change)).toEqual([
      "learned_skill_check_requested",
    ]);
    expect(
      (
        await call("POST", `/${made.skillId}/recheck`, {
          versionId: made.versionId,
        })
      ).body.code,
    ).toBe("state");
  });

  test("calls at the same time leave at most one active version", async () => {
    const skill = await twoVersions();
    const three = await propose(
      ADMIN,
      { clear: 0.95 },
      skill.skillId,
      `${prefix} three`,
    );
    expect((await approve(skill.skillId, three.versionId)).status).toBe(200);
    for (let round = 0; round < 8; round += 1) {
      const active = (await rows(skill.skillId)).find(
        (each) => each.state === "active",
      );
      const others = (await rows(skill.skillId)).filter(
        (each) => each.id !== active?.id,
      );
      const results = await Promise.all(
        others.map((each) =>
          store.rollback(ADMIN, skill.skillId, {
            versionId: each.id,
            fingerprint: each.fingerprint,
          }),
        ),
      );
      expect(results.map((each) => each.ok)).toEqual([true, true]);
      expect(
        (await states(skill.skillId)).filter((state) => state === "active"),
      ).toHaveLength(1);
    }
    // Two presses of Approve on one version: one activates.
    const four = await propose(
      ADMIN,
      { clear: 0.99 },
      skill.skillId,
      `${prefix} four`,
    );
    const input = await shown(skill.skillId, four.versionId);
    const both = await Promise.all([
      call("POST", `/${skill.skillId}/approve`, input),
      call("POST", `/${skill.skillId}/approve`, input),
    ]);
    expect(both.map((each) => each.status).sort()).toEqual([200, 409]);
    expect(
      (await states(skill.skillId)).filter((state) => state === "active"),
    ).toHaveLength(1);
  });

  test("a fresh person's list is empty and says what may be done", async () => {
    await database
      .delete(learnedSkills)
      .where(like(learnedSkills.slug, "learned-%"));
    expect((await call("GET", "")).body).toEqual({
      skills: [],
      approveFailed: false,
      canChange: true,
      canActivate: true,
    });
  });
});

test("the server's composition gives the app the learned skills", async () => {
  const composition = await Bun.file(
    new URL("../src/index.ts", import.meta.url).pathname,
  ).text();
  // D454: one store, for the person's routes and for Iris's two tools.
  expect(composition).toMatch(/learnedSkillStore = createLearnedSkills\(/);
  expect(composition).toMatch(
    /learnedSkills: \{\s*database,\s*store: learnedSkillStore,/,
  );
  expect(composition).toMatch(
    /createSkillDays\(\{\s*database,\s*store: learnedSkillStore,/,
  );
});
