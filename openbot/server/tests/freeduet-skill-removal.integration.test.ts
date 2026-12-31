/**
 * A package skill a person took from a member stays taken (D492), against PostgreSQL.
 *
 * The removal, the gift back and the uninstall go through the real routes, and a restart is the
 * package sync that runs at every start.
 */
import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { createAuditReader, createAuditStore } from "../src/audit";
import type { AppVariables } from "../src/auth/guards";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  auditEvents,
  deploymentPackages,
  pluginGrants,
  removedSkillGrants,
  skills,
  users,
} from "../src/db/schema";
import { createPluginRoutes } from "../src/plugins/routes";
import { createPluginStore } from "../src/plugins/store";
import { createSettingChanges } from "../src/settings-in-chat/changes";
import {
  type LoadedTenantPackage,
  synchronizeTenantPackage,
} from "../src/tenant-package";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { stubBroker } from "./support/stub-broker";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const auditStore = createAuditStore(database);
const { broker } = stubBroker({ grantIsLocal: true, authorizations: null });
const store = createPluginStore({
  brokerProvider: "composio",
  database,
  auditStore,
  credentials: {} as never,
  encryptionKey: "x".repeat(44),
  policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
  broker,
});

/** A new package, members, Bots and skills for each case, so no case reads another's rows. */
let tenant = "";
let ANNA = "";
let BRUNO = "";
let OWN = "";
let RESEARCH = "";
let BRIEF = "";
let person = "";
const used = {
  tenants: [] as string[],
  bots: [] as string[],
  skills: [] as string[],
  people: [] as string[],
};

beforeEach(async () => {
  const suite = randomUUID().slice(0, 8);
  tenant = `skrm-${suite}`;
  ANNA = `skrm-anna-${suite}`;
  BRUNO = `skrm-bruno-${suite}`;
  OWN = `skrm-own-${suite}`;
  RESEARCH = `research-${suite}`;
  BRIEF = `brief-${suite}`;
  person = `skrm-person-${suite}`;
  used.tenants.push(tenant);
  used.bots.push(ANNA, BRUNO, OWN);
  used.skills.push(RESEARCH, BRIEF);
  used.people.push(person);
  await database
    .insert(users)
    .values({ id: person, email: `${person}@example.test` });
  // A Bot of the person's own: no package.
  await database
    .insert(agents)
    .values({ id: OWN, name: OWN, type: "built_in", configuration: {} });
  await database.insert(agentProfiles).values({
    agentId: OWN,
    ownerUserId: person,
    title: OWN,
    roleDescription: "For a test.",
    avatarSeed: OWN,
    visibility: "private",
  });
  await restart();
});

afterAll(async () => {
  await database.delete(agents).where(inArray(agents.id, used.bots));
  await database.delete(skills).where(inArray(skills.slug, used.skills));
  await database
    .delete(deploymentPackages)
    .where(inArray(deploymentPackages.tenantId, used.tenants));
  await database.delete(users).where(inArray(users.id, used.people));
  await database.$client.close();
});

type Shipped = { skills?: string[]; wants?: Record<string, string[]> };

function packageOf(shipped: Shipped = {}): LoadedTenantPackage {
  const wants = shipped.wants ?? {
    [ANNA]: [RESEARCH, BRIEF],
    [BRUNO]: [RESEARCH],
  };
  return {
    tenantId: tenant,
    sourcePath: "test",
    checksum: "test",
    omittedAgentIds: [],
    channels: [],
    agents: [ANNA, BRUNO].map((id) => ({
      id,
      name: id,
      type: "built_in",
      title: id,
      roleDescription: "For a test.",
      configuration: {},
      skills: wants[id] ?? [],
    })),
    skills: (shipped.skills ?? [RESEARCH, BRIEF]).map((slug) => ({
      slug,
      title: slug,
      summary: "For a test.",
      instructions: "Do it.",
      tools: [],
    })),
  } as unknown as LoadedTenantPackage;
}

/** What a start does with the package. */
async function restart(shipped: Shipped = {}) {
  await synchronizeTenantPackage(database, packageOf(shipped));
}

const admin = () => `admin-${tenant}@example.test`;

function routes() {
  const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", {
      id: person,
      email: admin(),
      role: "admin",
    } as AppVariables["actor"]);
    await next();
  };
  return createPluginRoutes(store, requireUser, async () => true);
}

async function take(agentId: string, ref: string) {
  const query = new URLSearchParams({ kind: "skill", ref, agentId });
  const response = await routes().request(`/grants?${query}`, {
    method: "DELETE",
  });
  expect(response.status).toBe(200);
}

async function give(agentId: string, ref: string) {
  const response = await routes().request("/grants", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "skill", ref, agentId }),
  });
  expect(response.status).toBe(200);
}

async function uninstall(slug: string) {
  const response = await routes().request(`/skills/${slug}`, {
    method: "DELETE",
  });
  expect(response.status).toBe(200);
}

/** The skill grants this case's Bots hold, as `bot>skill` and who made each. */
async function grants() {
  const rows = await database
    .select()
    .from(pluginGrants)
    .where(
      and(
        eq(pluginGrants.kind, "skill"),
        inArray(pluginGrants.agentId, [ANNA, BRUNO, OWN]),
      ),
    );
  return Object.fromEntries(
    rows.map((row) => [`${row.agentId}>${row.ref}`, row.grantedBy]),
  );
}

async function records() {
  const rows = await database
    .select()
    .from(removedSkillGrants)
    .where(inArray(removedSkillGrants.agentId, [ANNA, BRUNO, OWN]));
  return rows.map((row) => `${row.agentId}>${row.skillSlug}`).sort();
}

async function auditLines(targetId: string, change: string) {
  const rows = await database
    .select()
    .from(auditEvents)
    .where(
      and(
        eq(auditEvents.eventType, "configuration.changed"),
        eq(auditEvents.targetId, targetId),
      ),
    );
  return rows
    .map((row) => row.payload as Record<string, unknown>)
    .filter((payload) => payload.change === change);
}

const packaged = () => ({
  [`${ANNA}>${RESEARCH}`]: "tenant-package",
  [`${ANNA}>${BRIEF}`]: "tenant-package",
  [`${BRUNO}>${RESEARCH}`]: "tenant-package",
});

const withoutAnnasResearch = () => ({
  [`${ANNA}>${BRIEF}`]: "tenant-package",
  [`${BRUNO}>${RESEARCH}`]: "tenant-package",
});

describe("a package skill taken from a member", () => {
  test("stays taken after two starts, and the trail says it stays", async () => {
    expect(await grants()).toEqual(packaged());
    await take(ANNA, RESEARCH);

    await restart();
    await restart();

    expect(await grants()).toEqual(withoutAnnasResearch());
    expect(await records()).toEqual([`${ANNA}>${RESEARCH}`]);
    const lines = await auditLines(RESEARCH, "plugin_revoked");
    expect(lines).toEqual([
      expect.objectContaining({
        bot: ANNA,
        actor: admin(),
        staysRemoved: true,
      }),
    ]);
  });

  test("given back by hand it stays, under the person's mark, and the record is gone", async () => {
    await take(ANNA, RESEARCH);
    expect(await records()).toEqual([`${ANNA}>${RESEARCH}`]);
    await give(ANNA, RESEARCH);
    expect(await records()).toEqual([]);

    await restart();

    expect(await grants()).toEqual({
      ...packaged(),
      [`${ANNA}>${RESEARCH}`]: admin(),
    });
  });

  test("giving one back keeps the other removals", async () => {
    await take(ANNA, RESEARCH);
    await take(ANNA, BRIEF);
    await take(BRUNO, RESEARCH);
    await give(ANNA, BRIEF);

    await restart();

    expect(await records()).toEqual(
      [`${ANNA}>${RESEARCH}`, `${BRUNO}>${RESEARCH}`].sort(),
    );
    expect(await grants()).toEqual({ [`${ANNA}>${BRIEF}`]: admin() });
  });

  test("a package grant that stands beside a record is removed at a start", async () => {
    await take(ANNA, RESEARCH);
    // What an older build writes when it starts on this database.
    await database.insert(pluginGrants).values({
      kind: "skill",
      ref: RESEARCH,
      agentId: ANNA,
      grantedBy: "tenant-package",
    });

    await restart();

    expect(await grants()).toEqual(withoutAnnasResearch());
  });

  test("a grant an administrator made by hand is not touched", async () => {
    await give(BRUNO, BRIEF);
    await take(ANNA, RESEARCH);

    await restart();
    await restart();

    expect(await grants()).toEqual({
      ...withoutAnnasResearch(),
      [`${BRUNO}>${BRIEF}`]: admin(),
    });
    expect(await records()).toEqual([`${ANNA}>${RESEARCH}`]);
  });

  test("stays taken when the package stops shipping the skill and ships it again", async () => {
    await take(ANNA, RESEARCH);
    await restart({ skills: [BRIEF], wants: { [ANNA]: [BRIEF] } });
    expect(await grants()).toEqual({ [`${ANNA}>${BRIEF}`]: "tenant-package" });
    expect(await records()).toEqual([`${ANNA}>${RESEARCH}`]);

    await restart();

    expect(await grants()).toEqual(withoutAnnasResearch());
  });

  test("its record goes with the member's row", async () => {
    await take(ANNA, RESEARCH);
    expect(await records()).toEqual([`${ANNA}>${RESEARCH}`]);

    await database.delete(agents).where(eq(agents.id, ANNA));

    expect(await records()).toEqual([]);
  });

  test("a Bot that is in no package gets no record", async () => {
    await give(OWN, RESEARCH);
    await take(OWN, RESEARCH);
    await take(ANNA, RESEARCH);

    expect(await records()).toEqual([`${ANNA}>${RESEARCH}`]);
    const lines = await auditLines(RESEARCH, "plugin_revoked");
    expect(lines.filter((line) => line.bot === OWN)).toHaveLength(1);
    expect(lines.filter((line) => "staysRemoved" in line)).toHaveLength(1);
  });

  test("uninstalled, it comes back to the catalogue at a start and to none of its holders", async () => {
    await give(OWN, RESEARCH);
    await uninstall(RESEARCH);

    expect(await records()).toEqual(
      [`${ANNA}>${RESEARCH}`, `${BRUNO}>${RESEARCH}`].sort(),
    );
    expect(await auditLines(RESEARCH, "skill_uninstalled")).toEqual([
      expect.objectContaining({ takenFrom: [ANNA, BRUNO].sort() }),
    ]);

    await restart();

    const [back] = await database
      .select()
      .from(skills)
      .where(eq(skills.slug, RESEARCH));
    expect(back?.origin).toBe("catalogue");
    expect(await grants()).toEqual({ [`${ANNA}>${BRIEF}`]: "tenant-package" });

    await give(BRUNO, RESEARCH);
    await restart();
    expect(await grants()).toEqual({
      [`${ANNA}>${BRIEF}`]: "tenant-package",
      [`${BRUNO}>${RESEARCH}`]: admin(),
    });
  });

  // Guards unchanged behaviour: Undo in chat removes only a member the person added there.
  test("Undo of a member added from chat writes no record and keeps the package's grants", async () => {
    await take(ANNA, RESEARCH);
    await give(OWN, BRIEF);
    const changes = createSettingChanges({
      database,
      audit: auditStore,
      reader: createAuditReader(database),
    });
    const { changeId } = await changes.memberAdded({
      ownerUserId: person,
      agentId: OWN,
    });

    await changes.undo({ ownerUserId: person, changeId });
    await restart();

    expect(await records()).toEqual([`${ANNA}>${RESEARCH}`]);
    expect(await grants()).toEqual(withoutAnnasResearch());
  });
});
