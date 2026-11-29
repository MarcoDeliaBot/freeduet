/**
 * "Modalità automatica" (D239): one place to set Full access for every member of this person at once.
 * It writes the same per-member values as the per-member route, for this person only, and changes no
 * rule. Against a real database, the real route and the real approval gate:
 *   - every member the person sees gets the chosen setting, each of the three values;
 *   - another person's setting is untouched, and so is a member the person does not see;
 *   - the confirm of the per-member route is required for anything that raises what a member may do;
 *   - credentials and security settings, routines and check-ins still ask, in both settings;
 *   - one audit record lists the members changed;
 *   - a member added later starts off.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { createApprovalRoutes } from "../src/approvals/routes";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import type { ApprovalCandidate } from "../src/approvals/types";
import { type AuditInitiator, createAuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import { approvalRules, auditEvents, users } from "../src/db/schema";
import { workItems } from "../src/db/schema/work";
import { createFullAccess } from "../src/freeduet/full-access";
import { Hono, type MiddlewareHandler } from "hono";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `fall-${randomUUID()}`;
const owner = `${prefix}-owner`;
const other = `${prefix}-other`;
const people = [owner, other];
/** The members this person sees, and one it does not (hidden, or somebody else's). */
const seen = ["iris", "leo", "penny"].map((name) => `${prefix}-${name}`);
const unseen = `${prefix}-hidden`;
const store = createApprovalStore(database);
const audit = createAuditStore(database);
let listed = [...seen];
const fullAccess = createFullAccess({
  database,
  known: async () => true,
  members: async () => listed,
  audit,
});
const service = createApprovalService(store, undefined, undefined, {
  fullAccess,
});

beforeAll(async () => {
  await database
    .insert(users)
    .values(people.map((id) => ({ id, email: `${id}@example.test` })));
  for (const person of people)
    await service.setPreferences(person, { enabled: true, autoReview: false });
});
afterAll(async () => {
  await database
    .delete(approvalRules)
    .where(inArray(approvalRules.ownerUserId, people));
  await database.delete(workItems).where(
    and(
      eq(workItems.kind, "approval.resume"),
      inArray(
        workItems.key,
        (await Promise.all(people.map((person) => store.list(person)))).flatMap(
          (requests) => requests.map((request) => request.id),
        ),
      ),
    ),
  );
  await database.delete(users).where(inArray(users.id, people));
  await database.$client.close();
});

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
const putAll = (body: unknown, id: string | null = owner) =>
  app(id).request("/api/approvals/full-access", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const read = async (id = owner) =>
  (
    (await (await app(id).request("/api/approvals/full-access")).json()) as {
      bots: Record<string, { since: string; mode: string }>;
    }
  ).bots;
const modesOf = async (id = owner) =>
  Object.fromEntries(
    Object.entries(await read(id)).map(([bot, entry]) => [bot, entry.mode]),
  );
const auditRows = async () =>
  (
    await database
      .select({ payload: auditEvents.payload })
      .from(auditEvents)
      .where(
        and(
          eq(auditEvents.actorUserId, owner),
          eq(auditEvents.eventType, "configuration.changed"),
          eq(auditEvents.targetType, "full_access"),
          eq(auditEvents.targetId, "all_members"),
        ),
      )
      .orderBy(auditEvents.createdAt)
  ).map((row) => row.payload);
const reset = async () => {
  listed = [...seen];
  await putAll({ mode: "off" });
  await putAll({ mode: "off" }, other);
};

function candidate(
  botId: string,
  toolRef: string,
  args: Record<string, unknown>,
  scope: string,
  initiator?: AuditInitiator,
): ApprovalCandidate {
  const toolCallId = randomUUID();
  return {
    actorId: owner,
    botId,
    toolRef,
    effect: "write",
    scope,
    args,
    continuation: {
      runId: randomUUID(),
      threadId: `${prefix}-thread-${toolCallId}`,
      toolCallId,
      toolName: toolRef,
      args,
      messages: [],
      state: {},
      context: [],
      forwardedProps: {},
      ...(initiator ? { initiator } : {}),
    },
  };
}
/** "allowed" when the real gate let it through with no card, else the one card's behaviour and source. */
async function outcomeOf(c: ApprovalCandidate) {
  const paused = await service.gate(c).then(
    () => false,
    (error: unknown) => {
      if (error instanceof HeadlessToolSuspension) return true;
      throw error;
    },
  );
  const cards = (await store.list(c.actorId)).filter(
    (row) => row.action.toolCallId === c.continuation?.toolCallId,
  );
  if (!paused) return "allowed";
  return `${cards[0]?.action.policy?.behaviour}/${cards[0]?.action.policy?.source}`;
}
const email = (bot: string, initiator?: AuditInitiator) =>
  candidate(
    bot,
    "mcp/gmail/send_email",
    { to: "sam@example.com" },
    "gmail",
    initiator,
  );
const payment = (bot: string) =>
  candidate(bot, "computer_click", { element: "Pay now" }, "shop.example");
const credentialChange = (bot: string) =>
  candidate(
    bot,
    "computer_type",
    { text: "change my account password to hunter2" },
    "bank.example",
  );
const security = (bot: string) =>
  candidate(bot, "mcp/drive/update", { change: "make public" }, "drive");

describe("the route sets every member of this person, each of the three values", () => {
  test("Automatica completa: every member listed gets plain Full access, with the confirm", async () => {
    await reset();
    const response = await putAll({ mode: "full", confirm: true });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { changed: string[] };
    expect(body.changed.sort()).toEqual([...seen].sort());
    expect(await modesOf()).toEqual(
      Object.fromEntries(seen.map((bot) => [bot, "full"])),
    );
    for (const bot of seen)
      expect(await outcomeOf(payment(bot))).toBe("allowed");
  });

  test("Automatica senza pagamenti: every member gets it, and a payment still asks", async () => {
    await reset();
    expect((await putAll({ mode: "no_payments", confirm: true })).status).toBe(
      200,
    );
    expect(await modesOf()).toEqual(
      Object.fromEntries(seen.map((bot) => [bot, "no_payments"])),
    );
    for (const bot of seen) {
      expect(await outcomeOf(email(bot))).toBe("allowed");
      expect(await outcomeOf(payment(bot))).toBe("hand_off/safety");
    }
  });

  test("Disattivata: every member is off again, and an email asks", async () => {
    await reset();
    await putAll({ mode: "full", confirm: true });
    expect((await putAll({ mode: "off" })).status).toBe(200);
    expect(await read()).toEqual({});
    for (const bot of seen)
      expect(await outcomeOf(email(bot))).toBe("ask/default");
  });

  test("it writes exactly the entries the per-member route writes", async () => {
    await reset();
    await putAll({ mode: "no_payments", confirm: true });
    const entries = await read();
    await app(owner).request(`/api/approvals/full-access/${seen[0]}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        enabled: true,
        mode: "no_payments",
        confirm: true,
      }),
    });
    expect(Object.keys((await read())[seen[0] as string] ?? {}).sort()).toEqual(
      Object.keys(entries[seen[0] as string] ?? {}).sort(),
    );
  });
});

describe("only this person, only the members they see", () => {
  test("another person's setting is not touched, in either direction", async () => {
    await reset();
    await app(other).request(`/api/approvals/full-access/${seen[0]}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled: true, mode: "full", confirm: true }),
    });
    await putAll({ mode: "no_payments", confirm: true });
    expect(await modesOf(other)).toEqual({ [seen[0] as string]: "full" });
    await putAll({ mode: "off" });
    expect(await modesOf(other)).toEqual({ [seen[0] as string]: "full" });
    await putAll({ mode: "full", confirm: true }, other);
    expect(await modesOf()).toEqual({});
  });

  test("a member the person does not see is not given anything", async () => {
    await reset();
    await putAll({ mode: "full", confirm: true });
    expect((await read())[unseen]).toBeUndefined();
  });

  test("a member added later starts off, until the person sets it", async () => {
    await reset();
    await putAll({ mode: "full", confirm: true });
    const added = `${prefix}-added`;
    listed = [...seen, added];
    expect((await read())[added]).toBeUndefined();
    expect(await outcomeOf(email(added))).toBe("ask/default");
    expect(await outcomeOf(email(seen[0] as string))).toBe("allowed");
  });

  test("a member already at the chosen setting keeps its entry and its date", async () => {
    await reset();
    await putAll({ mode: "full", confirm: true });
    const before = await read();
    await new Promise((resolve) => setTimeout(resolve, 5));
    listed = [...seen, `${prefix}-new`];
    const response = await putAll({ mode: "full", confirm: true });
    const body = (await response.json()) as { changed: string[] };
    expect(body.changed).toEqual([`${prefix}-new`]);
    const after = await read();
    for (const bot of seen) expect(after[bot]).toEqual(before[bot]);
  });

  test("a stranger without a session is refused", async () => {
    expect((await putAll({ mode: "off" }, null)).status).toBe(401);
  });
});

describe("the confirm of the per-member route is required", () => {
  test("Automatica completa without the confirm is refused and nothing is written", async () => {
    await reset();
    const recorded = (await auditRows()).length;
    for (const body of [{ mode: "full" }, { mode: "full", confirm: false }]) {
      const response = await putAll(body);
      expect(response.status).toBe(400);
      expect(((await response.json()) as { error: string }).error).toContain(
        "Confirm",
      );
    }
    expect(await read()).toEqual({});
    expect((await auditRows()).length).toBe(recorded);
  });

  test("senza pagamenti without the confirm is refused from off, like the per-member route", async () => {
    await reset();
    expect((await putAll({ mode: "no_payments" })).status).toBe(400);
    expect(await read()).toEqual({});
  });

  test("going from senza pagamenti to completa needs a fresh confirm; going down and off need none", async () => {
    await reset();
    await putAll({ mode: "no_payments", confirm: true });
    expect((await putAll({ mode: "full" })).status).toBe(400);
    expect(await modesOf()).toEqual(
      Object.fromEntries(seen.map((bot) => [bot, "no_payments"])),
    );
    await putAll({ mode: "full", confirm: true });
    expect((await putAll({ mode: "no_payments" })).status).toBe(200);
    expect(Object.values(await modesOf())).toEqual(
      seen.map(() => "no_payments"),
    );
    expect((await putAll({ mode: "off" })).status).toBe(200);
  });

  test("a body that is not one of the three values, or has extra keys, is refused", async () => {
    await reset();
    for (const body of [
      { mode: "all" },
      {},
      { mode: "full", confirm: true, bots: ["x"] },
      { enabled: true, confirm: true },
    ])
      expect((await putAll(body)).status).toBe(400);
    expect(await read()).toEqual({});
  });
});

describe("nothing else changes", () => {
  test("a password and a security setting still go to the person, in both settings", async () => {
    await reset();
    for (const mode of ["full", "no_payments"] as const) {
      await putAll({ mode, confirm: true });
      for (const bot of seen) {
        expect(await outcomeOf(credentialChange(bot))).not.toBe("allowed");
        expect(await outcomeOf(security(bot))).not.toBe("allowed");
      }
    }
  });

  test("a routine and a check-in still ask, whatever was set for all", async () => {
    await reset();
    await putAll({ mode: "full", confirm: true });
    for (const initiator of [
      { kind: "routine", id: "r1" },
      { kind: "check_in", id: "c1" },
    ] as unknown as AuditInitiator[])
      expect(await outcomeOf(email(seen[0] as string, initiator))).not.toBe(
        "allowed",
      );
  });
});

describe("the trail", () => {
  test("one record per change lists the members changed, and none when nothing changed", async () => {
    await reset();
    const base = (await auditRows()).length;
    await putAll({ mode: "no_payments", confirm: true });
    await putAll({ mode: "no_payments", confirm: true });
    await putAll({ mode: "full", confirm: true });
    await putAll({ mode: "off" });
    await putAll({ mode: "off" });
    const rows = (await auditRows()).slice(base);
    expect(rows.map((row) => row.change)).toEqual([
      "full_access_all_no_payments_on",
      "full_access_all_on",
      "full_access_all_off",
    ]);
    for (const row of rows)
      expect([...(row.bots as string[])].sort()).toEqual([...seen].sort());
  });

  test("a refused request leaves no record", async () => {
    await reset();
    const base = (await auditRows()).length;
    await putAll({ mode: "full" });
    expect((await auditRows()).length).toBe(base);
  });
});
