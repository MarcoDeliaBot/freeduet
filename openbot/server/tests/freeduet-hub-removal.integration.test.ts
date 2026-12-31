/**
 * A hub grant a person removed stays removed (D488), against PostgreSQL.
 *
 * The removal and the restore go through the real routes (`DELETE` and `POST /grants`), the restart
 * is the seed that runs at every start, and the hand-off goes through the coordination tools as
 * `index.ts` wires them.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import type { RunAssertion } from "../src/agents/callback-token";
import { wireCoordination } from "../src/agents/coordination-wiring";
import { createHandoffDesk } from "../src/agents/handoff";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import { withApprovalContext } from "../src/approvals/types";
import { createAuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  auditEvents,
  pluginGrants,
  users,
  workItems,
} from "../src/db/schema";
import { markFreeDuetPackage } from "../src/freeduet/coordination";
import { seedHubGrants } from "../src/freeduet/hub-grants";
import { createPluginRoutes } from "../src/plugins/routes";
import { createPluginStore } from "../src/plugins/store";
import type { TenantPackage } from "../src/tenant-package";
import { createWorkQueue } from "../src/work/queue";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { stubBroker } from "./support/stub-broker";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const suite = randomUUID().slice(0, 8);

const IRIS = `rm-iris-${suite}`;
const PENNY = `rm-penny-${suite}`;
const OTTO = `rm-otto-${suite}`;
/** In the database from the start, in the package only when a test adds it. */
const NEWCOMER = `rm-newcomer-${suite}`;
const BOTS = [IRIS, PENNY, OTTO, NEWCOMER];
const PERSON = `rm-person-${suite}`;
const ADMIN = `rm-admin-${suite}`;
const ADMIN_EMAIL = `${ADMIN}@example.test`;

function packageOf(...ids: string[]) {
  return {
    tenantId: IRIS,
    agents: ids.map((id) => ({ id, name: id })),
    channels: [],
  } as unknown as TenantPackage;
}
const TEAM = packageOf(IRIS, PENNY, OTTO);
/** What a start does (`applyFreeDuetPackage`), for this suite's own tenant id. */
const restart = (team = TEAM) => seedHubGrants(database, team);

const { broker } = stubBroker({ grantIsLocal: true, authorizations: null });
const auditStore = createAuditStore(database);
const pluginStore = createPluginStore({
  brokerProvider: "composio",
  database,
  auditStore,
  credentials: {} as never,
  encryptionKey: "x".repeat(44),
  policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
  broker,
});

function routesFor(role: "admin" | "user") {
  const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", {
      id: ADMIN,
      email: ADMIN_EMAIL,
      role,
    } as AppVariables["actor"]);
    await next();
  };
  return createPluginRoutes(pluginStore, requireUser, async () => true);
}

async function remove(agentId: string, ref: string, role = "admin" as const) {
  const query = new URLSearchParams({ kind: "bot", ref, agentId });
  return routesFor(role).request(`/grants?${query}`, { method: "DELETE" });
}

async function restore(
  agentId: string,
  ref: string,
  role: "admin" | "user" = "admin",
) {
  return routesFor(role).request("/grants", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "bot", ref, agentId }),
  });
}

/** The grants this suite's Bots hold, as `holder>target` and who made each. */
async function grants() {
  const rows = await database
    .select()
    .from(pluginGrants)
    .where(
      and(eq(pluginGrants.kind, "bot"), inArray(pluginGrants.agentId, BOTS)),
    );
  return new Map(
    rows.map((row) => [`${row.agentId}>${row.ref}`, row.grantedBy]),
  );
}

const profiles = createAgentProfileStore(database, undefined);
const actorFor = async (id: string): Promise<AgentActor> => ({
  id,
  role: "user",
});

let runs = 0;
/** A member's `message_bot` call, with the reviewer answering "proceed" for what reaches it. */
async function handOff(from: string, to: string) {
  const prompts: string[] = [];
  const service = createApprovalService(
    createApprovalStore(database),
    undefined,
    undefined,
    {
      review: async (prompt: string) => {
        prompts.push(prompt);
        return JSON.stringify({
          verdict: "proceed",
          preApproved: true,
          safety: "none",
          reason: "The person asked for this.",
        });
      },
    },
  );
  const { coordination } = wireCoordination({
    handoffDesk: createHandoffDesk({
      queue: createWorkQueue(database),
      profiles,
      actorFor,
      mayAddress: async (fromBotId, toBotId) =>
        (await pluginStore.botsReachableFrom(fromBotId)).includes(toBotId),
      auditStore,
      caps: { maxDepth: 1, maxPerRun: 3 },
    }),
    config: { handoff: { maxDepth: 1, maxPerRun: 3 } } as never,
    approvalService: service,
    agentProfileStore: profiles,
    actorFor,
    channelSourceForRun: async () => null,
    database,
    pluginStore,
    bootAuditStore: auditStore,
    peopleStore: { find: async () => ({ revoked: false }) } as never,
    sourceForCoordinationRun: async (run: RunAssertion) => ({
      channelId: `channel-${suite}`,
      botId: run.botId,
    }),
    channelStore: {} as never,
    notify: async () => undefined,
  });
  runs += 1;
  const run: RunAssertion = {
    botId: from,
    actorId: PERSON,
    runId: `rm-run-${suite}-${runs}`,
    threadId: `rm-thread-${suite}-${runs}`,
    depth: 0,
  };
  const args = { bot: to, task: "Report what is left to do." };
  const result = await withApprovalContext(
    {
      runId: run.runId,
      threadId: run.threadId as string,
      toolCallId: `call-${run.runId}`,
      toolName: "message_bot",
      args,
      messages: [{ id: `m-${run.runId}`, role: "user", content: "Go on." }],
      state: {},
      context: [],
      forwardedProps: {},
      initiator: { kind: "person" },
    },
    () => coordination.call({ name: "message_bot", args, run }),
  );
  const hops = await database
    .select()
    .from(workItems)
    .where(sql`${workItems.payload}->>'runId' = ${run.runId}`);
  const verdicts = await database
    .select()
    .from(auditEvents)
    .where(
      and(
        eq(auditEvents.eventType, "approval.evaluated"),
        sql`${auditEvents.payload}->>'run' = ${run.runId}`,
      ),
    );
  return {
    result,
    hops: hops.length,
    reviewed: prompts.length,
    sources: verdicts.map(
      (row) =>
        (row.payload as { outcome?: { source?: string } }).outcome?.source,
    ),
  };
}

async function clean() {
  await database
    .delete(workItems)
    .where(sql`${workItems.payload}->>'actorId' = ${PERSON}`);
  await database.delete(users).where(inArray(users.id, [PERSON, ADMIN]));
  await database
    .delete(pluginGrants)
    .where(inArray(pluginGrants.agentId, BOTS));
  await database
    .delete(agentProfiles)
    .where(inArray(agentProfiles.agentId, BOTS));
  await database.delete(agents).where(inArray(agents.id, BOTS));
}

beforeAll(async () => {
  await clean();
  for (const id of BOTS) {
    await database.insert(agents).values({
      id,
      name: id,
      type: "built_in",
      configuration: { systemPrompt: "Help." },
    });
    await database.insert(agentProfiles).values({
      agentId: id,
      title: id,
      roleDescription: id,
      avatarSeed: id,
      visibility: "public",
    });
  }
  await database
    .insert(users)
    .values([PERSON, ADMIN].map((id) => ({ id, email: `${id}@example.test` })));
  markFreeDuetPackage(true);
});

/** Each test starts from a fresh team: every grant there, and every earlier removal taken back. */
beforeEach(async () => {
  for (const [from, to] of [
    [IRIS, PENNY],
    [IRIS, OTTO],
    [PENNY, IRIS],
    [OTTO, IRIS],
    [IRIS, NEWCOMER],
    [NEWCOMER, IRIS],
  ] as const) {
    expect((await restore(from, to)).status).toBe(200);
  }
  await database
    .delete(pluginGrants)
    .where(inArray(pluginGrants.agentId, BOTS));
  await restart();
});

afterAll(async () => {
  markFreeDuetPackage(false);
  await clean();
  await database.$client.end({ timeout: 5 });
});

describe("a hub grant a person removed (D488)", () => {
  test("stays removed across restarts, and the other grants are untouched", async () => {
    expect((await remove(IRIS, PENNY)).status).toBe(200);

    expect(await restart()).toEqual({ added: 0, removed: 0 });
    expect(await restart()).toEqual({ added: 0, removed: 0 });

    const now = await grants();
    expect(now.has(`${IRIS}>${PENNY}`)).toBe(false);
    // One direction of one pair: the way back and the other member stand.
    expect([...now.keys()].sort()).toEqual(
      [`${IRIS}>${OTTO}`, `${PENNY}>${IRIS}`, `${OTTO}>${IRIS}`].sort(),
    );
  });

  test("refuses the hand-off after a restart, as with no grant", async () => {
    await remove(IRIS, PENNY);
    await restart();

    const called = await handOff(IRIS, PENNY);

    expect(called.result?.text).toContain("You have not been given");
    expect(called.hops).toBe(0);
    expect(called.sources).not.toContain("freeduet_hub");
  });

  test("leaves a new member its grants", async () => {
    await remove(IRIS, PENNY);

    expect(await restart(packageOf(IRIS, PENNY, OTTO, NEWCOMER))).toEqual({
      added: 2,
      removed: 0,
    });
    const now = await grants();
    expect(now.get(`${IRIS}>${NEWCOMER}`)).toBe("freeduet-package");
    expect(now.get(`${NEWCOMER}>${IRIS}`)).toBe("freeduet-package");
    expect(now.has(`${IRIS}>${PENNY}`)).toBe(false);
  });

  test("is still removed when its member leaves the package and comes back", async () => {
    await remove(IRIS, PENNY);

    // The member leaves: the package takes its own grants back.
    await restart(packageOf(IRIS, OTTO));
    expect([...(await grants()).keys()].sort()).toEqual(
      [`${IRIS}>${OTTO}`, `${OTTO}>${IRIS}`].sort(),
    );

    // And comes back: the pair the person never touched returns, the removed one does not.
    await restart();
    const now = await grants();
    expect(now.get(`${PENNY}>${IRIS}`)).toBe("freeduet-package");
    expect(now.has(`${IRIS}>${PENNY}`)).toBe(false);
  });

  test("comes back when the person grants it, under their mark, so the hand-off meets the gate", async () => {
    await remove(IRIS, PENNY);
    await restart();
    expect((await grants()).has(`${IRIS}>${PENNY}`)).toBe(false);

    expect((await restore(IRIS, PENNY)).status).toBe(200);
    await restart();

    expect((await grants()).get(`${IRIS}>${PENNY}`)).toBe(ADMIN_EMAIL);
    const called = await handOff(IRIS, PENNY);
    expect(called.hops).toBe(1);
    expect(called.reviewed).toBe(1);
    expect(called.sources).not.toContain("freeduet_hub");

    // The removal is forgotten: were the row to go by no person's act, a start would write it.
    await database
      .delete(pluginGrants)
      .where(and(eq(pluginGrants.agentId, IRIS), eq(pluginGrants.ref, PENNY)));
    await restart();
    expect((await grants()).get(`${IRIS}>${PENNY}`)).toBe("freeduet-package");
  });

  test("stays removed when the grant removed was one the person had made again", async () => {
    await remove(IRIS, PENNY);
    await restore(IRIS, PENNY);
    await remove(IRIS, PENNY);

    await restart();

    expect((await grants()).has(`${IRIS}>${PENNY}`)).toBe(false);
  });

  test("restoring one pair keeps another removal of the same member", async () => {
    await remove(IRIS, PENNY);
    await remove(IRIS, OTTO);
    await restore(IRIS, PENNY);

    await restart();

    const now = await grants();
    expect(now.get(`${IRIS}>${PENNY}`)).toBe(ADMIN_EMAIL);
    expect(now.has(`${IRIS}>${OTTO}`)).toBe(false);
  });

  test("a grant under the package's mark that stands beside a removal is taken out at the next start", async () => {
    await remove(IRIS, PENNY);
    // What the start of a build from before D488 does, or a second server that was seeding: it writes the pair.
    await database.insert(pluginGrants).values({
      kind: "bot",
      ref: PENNY,
      agentId: IRIS,
      grantedBy: "freeduet-package",
    });
    // A pair the person removed and made again is theirs: no record, and their own mark.
    await remove(IRIS, OTTO);
    await restore(IRIS, OTTO);
    const lines = async () =>
      (
        await database
          .select({ id: auditEvents.id })
          .from(auditEvents)
          .where(
            and(
              eq(auditEvents.eventType, "configuration.changed"),
              sql`${auditEvents.payload}->>'bot' = ${IRIS}`,
            ),
          )
      ).length;
    const before = await lines();

    expect(await restart()).toEqual({ added: 0, removed: 1 });
    expect(await restart()).toEqual({ added: 0, removed: 0 });

    const now = await grants();
    expect(now.has(`${IRIS}>${PENNY}`)).toBe(false);
    expect(now.get(`${IRIS}>${OTTO}`)).toBe(ADMIN_EMAIL);
    expect((await handOff(IRIS, PENNY)).hops).toBe(0);
    // A start says nothing in the audit trail, as before.
    expect(await lines()).toBe(before);
  });

  test("a grant with a person's mark is never taken out by a start, even beside a removal record", async () => {
    await remove(IRIS, PENNY);
    // Not reachable through this build's routes, where granting forgets the record. A build from before D488
    // can leave such a row (it grants without reading the table), so the row is planted.
    await database.insert(pluginGrants).values({
      kind: "bot",
      ref: PENNY,
      agentId: IRIS,
      grantedBy: ADMIN_EMAIL,
    });

    expect(await restart()).toEqual({ added: 0, removed: 0 });

    expect((await grants()).get(`${IRIS}>${PENNY}`)).toBe(ADMIN_EMAIL);
  });

  test("leaves one audit line for the removal, one for the restore, none for a start", async () => {
    // Counted by kind: the rows come back in no promised order, so nothing here reads "the last two".
    const lines = async () => {
      const changes = (
        await database
          .select()
          .from(auditEvents)
          .where(
            and(
              eq(auditEvents.eventType, "configuration.changed"),
              eq(auditEvents.targetId, PENNY),
              sql`${auditEvents.payload}->>'bot' = ${IRIS}`,
            ),
          )
      ).map((row) => (row.payload as { change: string }).change);
      return {
        granted: changes.filter((change) => change === "plugin_granted").length,
        revoked: changes.filter((change) => change === "plugin_revoked").length,
        all: changes.length,
      };
    };
    const before = await lines();

    await remove(IRIS, PENNY);
    await restart();
    await restart();
    await restore(IRIS, PENNY);

    const after = await lines();
    expect({
      granted: after.granted - before.granted,
      revoked: after.revoked - before.revoked,
      all: after.all - before.all,
    }).toEqual({ granted: 1, revoked: 1, all: 2 });
  });
});

describe("who may (unchanged)", () => {
  test("somebody who is not an administrator can neither remove nor restore", async () => {
    const query = new URLSearchParams({
      kind: "bot",
      ref: PENNY,
      agentId: IRIS,
    });
    const removed = await routesFor("user").request(`/grants?${query}`, {
      method: "DELETE",
    });
    expect(removed.status).toBe(403);
    expect((await grants()).get(`${IRIS}>${PENNY}`)).toBe("freeduet-package");

    await remove(IRIS, PENNY);
    expect((await restore(IRIS, PENNY, "user")).status).toBe(403);
    await restart();
    expect((await grants()).has(`${IRIS}>${PENNY}`)).toBe(false);
  });
});
