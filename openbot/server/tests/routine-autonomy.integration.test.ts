/**
 * D408 (docs/design/routine-autonomy.md): "Act without asking" for one routine or one trigger, through the
 * real approval gate and a real database. With the setting off every routine write asks exactly as D35 says
 * (`routines-always-ask.integration.test.ts` holds that and is unchanged). With it on, a write on a listed
 * tool goes through with no card and leaves an audit line, and every other case in this file still asks.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { and, eq, inArray, sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { createApprovalRoutes } from "../src/approvals/routes";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import type { ApprovalCandidate } from "../src/approvals/types";
import { type AuditInitiator, createAuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import { approvalTeamRules, auditEvents, users } from "../src/db/schema";
import { workItems } from "../src/db/schema/work";
import { createRoutineAutonomy } from "../src/freeduet/routine-autonomy";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { sourceFiles, stripComments } from "./support/source-scan";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `rau-${randomUUID()}`;
const owner = `${prefix}-owner`;
const other = `${prefix}-other`;
const admin = `${prefix}-admin`;
const people = [owner, other, admin];
const BOT = `${prefix}-jules`;
const R1 = `${prefix}-routine-1`;
const R2 = `${prefix}-routine-2`;
const T1 = `${prefix}-trigger-1`;
const CRM = "mcp/crm/update_contact";
const MAIL = "mcp/crm/add_note";
const store = createApprovalStore(database);
const audit = createAuditStore(database);
const teamRuleIds: string[] = [];
/** Which routines and triggers the stand-in says are the person's. */
const mine = new Set([R1, R2, T1]);
const autonomy = createRoutineAutonomy({
  database,
  audit,
  owns: async (_user, _kind, id) => mine.has(id),
  toolsOf: async (_user, botId) =>
    botId === BOT
      ? [{ ref: CRM, name: "update_contact", description: "x" }]
      : [],
});
const service = createApprovalService(store, undefined, undefined, {
  routineAutonomy: autonomy,
  review: async () =>
    JSON.stringify({
      verdict: "proceed",
      safety: "none",
      preApproved: true,
      reason: "Test reviewer.",
    }),
});

const ROUTINE = (id: string): AuditInitiator => ({ kind: "routine", id });
const TRIGGER: AuditInitiator = { kind: "responsibility", id: T1 };
const hop = (origin: AuditInitiator): AuditInitiator => ({
  kind: "handoff",
  id: `${prefix}-iris`,
  origin,
});

beforeAll(async () => {
  await database
    .insert(users)
    .values(people.map((id) => ({ id, email: `${id}@example.test` })));
  for (const person of [owner, other])
    await service.setPreferences(person, { enabled: false, autoReview: true });
});
afterEach(async () => {
  for (const key of ["routine", "responsibility"] as const)
    for (const id of [R1, R2, T1, "proactive:run1"])
      await autonomy.set(owner, key, id, { enabled: false });
  await autonomy.set(other, "routine", R1, { enabled: false });
  if (teamRuleIds.length)
    await database
      .update(approvalTeamRules)
      .set({ revokedAt: sql`now()` })
      .where(inArray(approvalTeamRules.id, teamRuleIds));
});
afterAll(async () => {
  await database.delete(workItems).where(
    and(
      eq(workItems.kind, "approval.resume"),
      inArray(
        workItems.key,
        (await Promise.all(people.map((p) => store.list(p)))).flatMap((rows) =>
          rows.map((row) => row.id),
        ),
      ),
    ),
  );
  await database
    .delete(approvalTeamRules)
    .where(inArray(approvalTeamRules.id, teamRuleIds));
  await database.delete(users).where(inArray(users.id, people));
  await database.$client.close();
});

function candidate(
  over: Partial<ApprovalCandidate> = {},
  options: { initiator?: AuditInitiator; runId?: string } = {},
): ApprovalCandidate {
  const toolCallId = randomUUID();
  const toolRef = over.toolRef ?? CRM;
  return {
    actorId: owner,
    botId: BOT,
    toolRef,
    effect: "write",
    scope: "crm",
    args: { id: "c1", note: "Called back" },
    continuation: {
      runId: options.runId ?? randomUUID(),
      threadId: `${prefix}-thread-${toolCallId}`,
      toolCallId,
      toolName: toolRef,
      args: { id: "c1", note: "Called back" },
      messages: [],
      state: {},
      context: [],
      forwardedProps: { openbotRun: "signed-assertion" },
      ...(options.initiator ? { initiator: options.initiator } : {}),
    },
    ...over,
  };
}

const requestsFor = async (c: ApprovalCandidate) =>
  (await store.list(c.actorId)).filter(
    (row) => row.action.toolCallId === c.continuation?.toolCallId,
  );

/** "went through" when the gate returned with no card, else the behaviour and source of the one card. */
async function outcomeOf(c: ApprovalCandidate): Promise<string> {
  const paused = await service.gate(c).then(
    () => false,
    (error: unknown) => {
      if (error instanceof HeadlessToolSuspension) return true;
      throw error;
    },
  );
  const requests = await requestsFor(c);
  if (!paused) return requests.length === 0 ? "went through" : "went+card";
  const [request] = requests;
  return requests.length === 1
    ? `${request?.action.policy?.behaviour}/${request?.action.policy?.source}`
    : `${requests.length} cards`;
}

const ALWAYS = "ask/always_ask";
const THROUGH = "went through";
const on = (
  id = R1,
  tools = [CRM],
  limit?: number,
  kind: "routine" | "responsibility" = "routine",
  user = owner,
) =>
  autonomy.set(user, kind, id, {
    enabled: true,
    tools,
    ...(limit !== undefined ? { limit } : {}),
  });

describe("the setting off changes nothing", () => {
  test("a routine's and a trigger's write asks, as D35 says", async () => {
    expect(await outcomeOf(candidate({}, { initiator: ROUTINE(R1) }))).toBe(
      ALWAYS,
    );
    expect(await outcomeOf(candidate({}, { initiator: TRIGGER }))).toBe(ALWAYS);
  });
});

describe("the setting on", () => {
  test("a listed tool's write goes through with no card, and the audit trail names the routine, the tool and the target", async () => {
    await on();
    const runId = randomUUID();
    const write = candidate({}, { initiator: ROUTINE(R1), runId });
    expect(await outcomeOf(write)).toBe(THROUGH);
    const rows = await database
      .select()
      .from(auditEvents)
      .where(
        and(
          eq(auditEvents.actorUserId, owner),
          eq(auditEvents.eventType, "approval.evaluated"),
          sql`${auditEvents.payload} -> 'outcome' ->> 'source' = 'routine_autonomy'`,
          sql`${auditEvents.payload} -> 'outcome' -> 'routineAutonomy' ->> 'runId' = ${runId}`,
        ),
      );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.initiatorKind).toBe("routine");
    expect(rows[0]?.initiatorId).toBe(R1);
    expect(rows[0]?.payload.tool).toBe(CRM);
    expect(JSON.stringify(rows[0]?.payload)).toContain("c1");
    // The body of the write never enters the audit trail: only the target's id and a fingerprint.
    expect(JSON.stringify(rows[0]?.payload)).not.toContain("Called back");
    const audited = rows[0]?.payload as
      | { outcome?: { routineAutonomy?: { targetIds?: unknown } } }
      | undefined;
    expect(JSON.stringify(audited?.outcome?.routineAutonomy?.targetIds)).toBe(
      JSON.stringify({ id: "c1" }),
    );
  });

  test("an event trigger can be switched the same way", async () => {
    await on(T1, [CRM], undefined, "responsibility");
    expect(await outcomeOf(candidate({}, { initiator: TRIGGER }))).toBe(
      THROUGH,
    );
  });

  test("a tool that is not on the list asks", async () => {
    await on();
    expect(
      await outcomeOf(candidate({ toolRef: MAIL }, { initiator: ROUTINE(R1) })),
    ).toBe(ALWAYS);
  });

  test("nothing picked lifts nothing, and a wildcard is refused", async () => {
    await expect(on(R1, [])).rejects.toThrow();
    await expect(on(R1, ["mcp/crm/*"])).rejects.toThrow();
    expect(await autonomy.list(owner)).toEqual({});
  });

  test("the eleventh write of a run with the limit at ten asks; a new run starts again", async () => {
    await on(); // default limit 10
    const runId = randomUUID();
    for (let n = 0; n < 10; n += 1)
      expect(
        await outcomeOf(candidate({}, { initiator: ROUTINE(R1), runId })),
      ).toBe(THROUGH);
    expect(
      await outcomeOf(candidate({}, { initiator: ROUTINE(R1), runId })),
    ).toBe(ALWAYS);
    expect(await outcomeOf(candidate({}, { initiator: ROUTINE(R1) }))).toBe(
      THROUGH,
    );
  });

  test("calls made at once cannot both take the last place", async () => {
    await on(R1, [CRM], 3);
    const runId = randomUUID();
    const results = await Promise.all(
      Array.from({ length: 6 }, () =>
        outcomeOf(candidate({}, { initiator: ROUTINE(R1), runId })),
      ),
    );
    expect(results.filter((r) => r === THROUGH)).toHaveLength(3);
    expect(results.filter((r) => r === ALWAYS)).toHaveLength(3);
  });

  test("the count survives a restart: it is read from the audit trail", async () => {
    await on(R1, [CRM], 2);
    const runId = randomUUID();
    for (let n = 0; n < 2; n += 1)
      expect(
        await outcomeOf(candidate({}, { initiator: ROUTINE(R1), runId })),
      ).toBe(THROUGH);
    // A second service and autonomy object, as after a restart: no reservation in memory.
    const fresh = createRoutineAutonomy({ database, owns: async () => true });
    const again = createApprovalService(store, undefined, undefined, {
      routineAutonomy: fresh,
    });
    const write = candidate({}, { initiator: ROUTINE(R1), runId });
    await expect(again.gate(write)).rejects.toBeInstanceOf(
      HeadlessToolSuspension,
    );
  });

  test("a payment or a purchase still goes to the person", async () => {
    const pay = "mcp/billing/create_payment";
    await on(R1, [pay]);
    const write = candidate(
      { toolRef: pay, args: { amount: 10, note: "pay the invoice" } },
      { initiator: ROUTINE(R1) },
    );
    expect(await outcomeOf(write)).toBe("hand_off/safety");
  });

  test("a credential or a security setting still goes to the person", async () => {
    const reset = "mcp/crm/reset_password";
    await on(R1, [reset]);
    expect(
      await outcomeOf(
        candidate({ toolRef: reset }, { initiator: ROUTINE(R1) }),
      ),
    ).toBe("hand_off/safety");
  });

  test("a deletion or an archive still asks", async () => {
    const remove = "mcp/crm/delete_contact";
    await on(R1, [remove]);
    expect(
      await outcomeOf(
        candidate(
          { toolRef: remove, destructive: true } as Partial<ApprovalCandidate>,
          {
            initiator: ROUTINE(R1),
          },
        ),
      ),
    ).toBe(ALWAYS);
  });

  test("a write on the Routines connector still asks, even when it is on the list", async () => {
    const create = "routines/create_routine";
    await on(R1, [create]);
    const write = candidate(
      { toolRef: create, scope: "routines", configuresAutomation: true },
      { initiator: ROUTINE(R1) },
    );
    expect(await outcomeOf(write)).toBe(ALWAYS);
  });

  test("a change to a setting from chat still asks", async () => {
    const change = "settings/change_setting";
    await on(R1, [change]);
    const write = candidate(
      { toolRef: change, scope: "settings", changesSetting: true },
      { initiator: ROUTINE(R1) },
    );
    expect(await outcomeOf(write)).toBe(ALWAYS);
  });

  test("a program on the person's computer still asks", async () => {
    const program = "programs/open";
    await on(R1, [program]);
    expect(
      await outcomeOf(
        candidate({ toolRef: program }, { initiator: ROUTINE(R1) }),
      ),
    ).toBe(ALWAYS);
  });

  test("a remote session's run still asks", async () => {
    await on();
    expect(
      await outcomeOf(candidate({}, { initiator: { kind: "remote" } })),
    ).toBe(ALWAYS);
    expect(
      await outcomeOf(candidate({}, { initiator: hop({ kind: "remote" }) })),
    ).toBe(ALWAYS);
  });

  test("a hop a routine starts still asks: the receiving member's writes are not lifted", async () => {
    await on();
    expect(
      await outcomeOf(candidate({}, { initiator: hop(ROUTINE(R1)) })),
    ).toBe(ALWAYS);
    // The hop named only by the signed call, with the routine in the run: two facts that differ.
    expect(
      await outcomeOf(
        candidate({ initiator: hop(ROUTINE(R1)) }, { initiator: ROUTINE(R1) }),
      ),
    ).toBe(ALWAYS);
  });

  test("a run the server made up (a check-in, a proactive run) is no routine of the person's", async () => {
    mine.add("proactive:run1");
    await on("proactive:run1");
    expect(
      await outcomeOf(candidate({}, { initiator: ROUTINE("proactive:run1") })),
    ).toBe(ALWAYS);
  });

  test("a call that holds no run id asks", async () => {
    await on();
    const write = candidate({}, { initiator: ROUTINE(R1) });
    if (write.continuation) write.continuation.runId = "";
    // No card can even be opened for it, and nothing went through.
    await expect(service.gate(write)).rejects.toThrow(
      "not started from a conversation",
    );
  });

  test("another routine's setting, and another person's, do not apply", async () => {
    await on(R2);
    expect(await outcomeOf(candidate({}, { initiator: ROUTINE(R1) }))).toBe(
      ALWAYS,
    );
    await on(R1, [CRM], undefined, "routine", other);
    expect(await outcomeOf(candidate({}, { initiator: ROUTINE(R1) }))).toBe(
      ALWAYS,
    );
    // The same routine id under the other person's own account: their setting is theirs.
    expect(
      await outcomeOf(
        candidate({ actorId: other }, { initiator: ROUTINE(R1) }),
      ),
    ).toBe(THROUGH);
  });

  test("a team rule that asks or hands off still wins", async () => {
    await on();
    const rule = await service.createTeamRule(admin, {
      botId: "*",
      toolRef: "mcp/crm/*",
      effect: "write",
      scope: "*",
      behaviour: "hand_off",
    });
    teamRuleIds.push(rule.id);
    expect(await outcomeOf(candidate({}, { initiator: ROUTINE(R1) }))).toBe(
      "hand_off/team_rule",
    );
  });

  test("the person's own live turn is not changed by the setting", async () => {
    await on();
    expect(await outcomeOf(candidate({}))).toBe(THROUGH); // as before: nothing asks in a quiet account
  });
});

describe("the person's route", () => {
  const session =
    (id: string | null): MiddlewareHandler<{ Variables: AppVariables }> =>
    async (context, next) => {
      if (!id) return context.json({ error: "Authentication required." }, 401);
      context.set("actor", { id, email: `${id}@example.test`, role: "user" });
      await next();
    };
  const app = (id: string | null) => {
    const routes = new Hono();
    routes.route("/api/approvals", createApprovalRoutes(service, session(id)));
    return routes;
  };
  const put = (
    id: string | null,
    kind: string,
    target: string,
    body: unknown,
  ) =>
    app(id).request(
      `/api/approvals/routine-autonomy/${kind}/${encodeURIComponent(target)}`,
      {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );

  test("without the person's session nothing is read or written", async () => {
    expect(
      (await app(null).request("/api/approvals/routine-autonomy")).status,
    ).toBe(401);
    expect(
      (
        await put(null, "routine", R1, {
          enabled: true,
          tools: [CRM],
          confirm: true,
        })
      ).status,
    ).toBe(401);
    expect(await autonomy.list(owner)).toEqual({});
  });

  test("turning it on needs the confirm; turning it off does not", async () => {
    expect(
      (await put(owner, "routine", R1, { enabled: true, tools: [CRM] })).status,
    ).toBe(400);
    expect(await autonomy.list(owner)).toEqual({});
    const turnedOn = await put(owner, "routine", R1, {
      enabled: true,
      tools: [CRM],
      limit: 5,
      confirm: true,
    });
    expect(turnedOn.status).toBe(200);
    expect((await autonomy.list(owner))[`routine:${R1}`]?.limit).toBe(5);
    // Narrowing needs no confirm; adding a tool does.
    expect(
      (
        await put(owner, "routine", R1, {
          enabled: true,
          tools: [CRM],
          limit: 3,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await put(owner, "routine", R1, {
          enabled: true,
          tools: [CRM, MAIL],
          limit: 3,
        })
      ).status,
    ).toBe(400);
    expect((await put(owner, "routine", R1, { enabled: false })).status).toBe(
      200,
    );
    expect(await autonomy.list(owner)).toEqual({});
  });

  test("a routine that is not the person's, a bad body and a bad limit are refused", async () => {
    expect(
      (
        await put(owner, "routine", "not-mine", {
          enabled: true,
          tools: [CRM],
          confirm: true,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await put(owner, "other", R1, {
          enabled: true,
          tools: [CRM],
          confirm: true,
        })
      ).status,
    ).toBe(400);
    for (const body of [
      { enabled: true, tools: [CRM], confirm: true, limit: 0 },
      { enabled: true, tools: [CRM], confirm: true, limit: 101 },
      { enabled: true, tools: [CRM], confirm: true, extra: 1 },
      { enabled: true, confirm: true },
    ])
      expect((await put(owner, "routine", R1, body)).status).toBe(400);
    expect(await autonomy.list(owner)).toEqual({});
  });

  test("one person's request never reaches another person's setting; the picker lists the member's tools", async () => {
    await put(other, "routine", R1, {
      enabled: true,
      tools: [CRM],
      confirm: true,
    });
    expect(await autonomy.list(owner)).toEqual({});
    const picker = await app(owner).request(
      `/api/approvals/routine-autonomy/tools/${BOT}`,
    );
    expect(((await picker.json()) as { tools: unknown[] }).tools).toHaveLength(
      1,
    );
    await autonomy.set(other, "routine", R1, { enabled: false });
  });

  test("the generic preference routes refuse the key", async () => {
    const response = await app(owner).request("/api/approvals/preferences", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        freeduetRoutineAutonomy: { [`routine:${R1}`]: {} },
      }),
    });
    expect(response.status).toBe(400);
    expect(await autonomy.list(owner)).toEqual({});
  });

  test("a stored entry the build cannot read is off", async () => {
    await database
      .update(users)
      .set({
        preferences: sql`${users.preferences} || ${JSON.stringify({
          freeduetRoutineAutonomy: {
            [`routine:${R1}`]: { since: "x", tools: [CRM], limit: 0 },
            [`routine:${R2}`]: { since: "x", tools: "all", limit: 5 },
            [`responsibility:${T1}`]: { since: "x", tools: [CRM], limit: 2.5 },
          },
        })}::text::jsonb`,
      })
      .where(eq(users.id, owner));
    expect(await autonomy.list(owner)).toEqual({});
    expect(await outcomeOf(candidate({}, { initiator: ROUTINE(R1) }))).toBe(
      ALWAYS,
    );
    await database
      .update(users)
      .set({ preferences: {} })
      .where(eq(users.id, owner));
  });
});

describe("the source", () => {
  test("only the person's route writes the setting, only one module names it, and nothing a member runs imports it", () => {
    const root = fileURLToPath(new URL("../src", import.meta.url));
    const files = sourceFiles(root, [".ts"]).map((file) => ({
      file: file.slice(root.length + 1),
      text: stripComments(readFileSync(file, "utf8")),
    }));
    const naming = files
      .filter(
        ({ text }) =>
          text.includes("freeduetRoutineAutonomy") ||
          text.includes("ROUTINE_AUTONOMY_PREFERENCE"),
      )
      .map(({ file }) => file);
    expect(naming).toEqual(["freeduet/routine-autonomy.ts"]);
    const writers = files
      .filter(({ text }) =>
        /routineAutonomy\??\.set\(|autonomy\.set\(/.test(text),
      )
      .map(({ file }) => file);
    expect(writers).toEqual(["freeduet/routine-autonomy-routes.ts"]);
    const importing = files
      .filter(({ text }) =>
        /freeduet\/routine-autonomy(?!-routes)["']/.test(text),
      )
      .map(({ file }) => file);
    expect(importing).toEqual([
      "approvals/service.ts",
      "approvals/wiring.ts",
      "index.ts",
    ]);
    const routeImporters = files
      .filter(({ text }) => /routine-autonomy-routes["']/.test(text))
      .map(({ file }) => file);
    expect(routeImporters).toEqual(["approvals/routes.ts"]);
  });
});
