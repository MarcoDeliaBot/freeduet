/**
 * D475: a member can use a skill it holds without the person typing "/". Against a real PostgreSQL: the package is
 * synchronised as at boot, then a run of a member agent-freeduet serves is built by the resolver every surface goes
 * through, and what is sent is read off the wire. Before D475 nothing about a held skill reached such a run.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { randomUUID } from "node:crypto";
import {
  type BaseEvent,
  EventType,
  HttpAgent,
  type RunAgentInput,
} from "@ag-ui/client";
import { eq, inArray } from "drizzle-orm";
import { of } from "rxjs";
import { createActorAgentResolver } from "../src/agents/agent-resolver";
import { createAuditStore } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { agents, deploymentPackages, skills } from "../src/db/schema";
import {
  PACKAGE_SKILLS_PROP,
  packageSkillsReader,
} from "../src/freeduet/package-skills";
import { createPluginStore } from "../src/plugins/store";
import {
  type LoadedTenantPackage,
  loadTenantPackage,
  synchronizeTenantPackage,
} from "../src/tenant-package";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const store = createPluginStore({
  brokerProvider: "composio",
  database,
  auditStore: createAuditStore(database),
  credentials: {} as never,
  encryptionKey: "x".repeat(44),
  policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
  deploymentId: "d475",
  sharedUse: async () => ({ allowed: true }),
} as never);

const ENDPOINT = "http://127.0.0.1:4230/";
const tag = randomUUID().slice(0, 8);
const member = `d475-${tag}-marketer`;
const slug = (name: string) => `d475-${tag}-${name}`;
const environment = {
  MANAGED_AGENT_AG_UI_URL: process.env.MANAGED_AGENT_AG_UI_URL,
  FREEDUET_ROUTER: process.env.FREEDUET_ROUTER,
};
let pkg: LoadedTenantPackage;

beforeAll(async () => {
  process.env.MANAGED_AGENT_AG_UI_URL = ENDPOINT;
  delete process.env.FREEDUET_ROUTER;
  const shipped = await loadTenantPackage(
    new URL("../../examples/freeduet", import.meta.url).pathname,
  );
  // Real texts under names of this test's own: the test database is shared.
  const held = ["hook-and-title-check", "reel-study", "seo-audit"].map(
    (name) => {
      const skill = shipped.skills.find((one) => one.slug === name);
      if (!skill) throw new Error(`no skill ${name}`);
      return { ...skill, slug: slug(name), tools: [] };
    },
  );
  pkg = {
    ...shipped,
    tenantId: `d475-${tag}`,
    agents: [
      {
        id: member,
        name: "Mark",
        title: "Marketer",
        roleDescription: "Marketing.",
        type: "remote_ag_ui",
        configuration: { endpoint: ENDPOINT },
        skills: held.map((skill) => skill.slug),
      },
    ],
    omittedAgentIds: [],
    channels: [],
    knowledgeSources: [],
    skills: held,
    checksum: tag,
  } as LoadedTenantPackage;
  await synchronizeTenantPackage(database, pkg);
});

afterAll(async () => {
  Object.assign(process.env, environment);
  for (const [key, value] of Object.entries(environment))
    if (value === undefined) delete process.env[key];
  await database.delete(agents).where(eq(agents.id, member));
  await database
    .delete(skills)
    .where(
      inArray(
        skills.slug,
        ["hook-and-title-check", "reel-study", "seo-audit", "own"].map(slug),
      ),
    );
  await database
    .delete(deploymentPackages)
    .where(eq(deploymentPackages.tenantId, `d475-${tag}`));
  await database.$client.close();
});

async function sent(
  endpoint = ENDPOINT,
  forwardedProps: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const requests: RunAgentInput[] = [];
  const run = spyOn(HttpAgent.prototype, "run").mockImplementation((input) => {
    requests.push(input);
    const ids = { threadId: input.threadId, runId: input.runId };
    return of(
      { type: EventType.RUN_STARTED, ...ids } as BaseEvent,
      { type: EventType.RUN_FINISHED, ...ids } as BaseEvent,
    );
  });
  try {
    const resolver = createActorAgentResolver({
      loadAgents: async () => [
        {
          id: member,
          name: "Mark",
          type: "remote_ag_ui",
          endpoint,
          standingMessage: {
            id: `standing-role:${member}`,
            role: "system",
            content: "Marketing.",
          },
        },
      ],
      model: { provider: "openai", defaultModel: "test" },
      resolveModelApiKey: async () => null,
      loadPackageSkills: packageSkillsReader(pkg.skills, (botId) =>
        store.listForAgent(botId),
      ),
    } as never);
    const agent = await resolver.resolveAgentForActor(
      { id: "person" } as never,
      member,
    );
    agent.threadId = "thread";
    agent.messages = [
      { id: "m", role: "user", content: "Controlla i miei ganci." },
    ];
    await agent.runAgent({ runId: "run", forwardedProps });
    return (requests[0]?.forwardedProps ?? {}) as Record<string, unknown>;
  } finally {
    run.mockRestore();
  }
}

const slugs = (props: Record<string, unknown>) =>
  ((props[PACKAGE_SKILLS_PROP] ?? []) as { slug: string }[]).map(
    (skill) => skill.slug,
  );

/** What a text holds when it installs or downloads a package, or calls an outside service from the computer. */
const INSTALLS_OR_CALLS =
  /\b(pip3? install|--require-hashes|npm (i|install|ci|add|create|exec) |npx |pnpm (add|dlx|install)|yarn (add|dlx)|apt(-get)? install|cargo install|go install|brew install|git clone|curl |wget |yt_dlp )|https:\/\/api\./i;

/** The person's "/" is the opt-in: no member reads these alone (D475). */
const ONLY_WHEN_PICKED = [
  "agent-reach-readonly",
  "ig-viral",
  "inkscape-cli",
  "video",
];

/** Matched by the check, read one by one, and left in the members' lists (docs/M1_PLAN.md section 406). */
const READ_AND_KEPT = [
  "directory-submissions",
  "image",
  "motion-video",
  "phaser-arcade-physics",
  "phaser-core",
  "playable-check",
  "social",
];

describe("which package skills a member reads by itself", () => {
  test("the marked ones are these, and they are not sent", async () => {
    const shipped = await loadTenantPackage(
      new URL("../../examples/freeduet", import.meta.url).pathname,
    );
    const marked = shipped.skills
      .filter((skill) => skill.onlyWhenPicked)
      .map((skill) => skill.slug)
      .sort();
    expect(marked).toEqual(ONLY_WHEN_PICKED);
    const read = packageSkillsReader(shipped.skills, async () => ({
      skills: shipped.skills,
    }));
    const listed = (await read("any")).map((skill) => skill.slug);
    expect(listed.length).toBe(shipped.skills.length - marked.length);
    for (const name of marked) expect(listed).not.toContain(name);
  });

  test("a skill that installs or calls outside is marked, or was read and listed here", async () => {
    const shipped = await loadTenantPackage(
      new URL("../../examples/freeduet", import.meta.url).pathname,
    );
    const undecided = shipped.skills
      .filter((skill) => INSTALLS_OR_CALLS.test(skill.instructions))
      .map((skill) => skill.slug)
      .filter((name) => !ONLY_WHEN_PICKED.includes(name))
      .sort();
    // A new name here needs a decision: `only_when_picked: true` in skills.yaml, or a line in READ_AND_KEPT.
    expect(undecided).toEqual(READ_AND_KEPT);
  });
});

describe("a member's skills on a plain run", () => {
  test("each held package skill is sent with its text, and no tool declaration", async () => {
    const props = await sent();
    expect(slugs(props)).toEqual(
      ["hook-and-title-check", "reel-study", "seo-audit"].map(slug),
    );
    const [first] = props[PACKAGE_SKILLS_PROP] as Record<string, string>[];
    expect(Object.keys(first ?? {}).sort()).toEqual([
      "instructions",
      "slug",
      "summary",
      "title",
    ]);
    expect(first?.instructions).toBe(pkg.skills[0]?.instructions as string);
  });

  test("a skill the person edited or wrote is not sent", async () => {
    await store.installSkill({
      slug: slug("seo-audit"),
      title: "SEO audit",
      summary: "Mine now.",
      instructions: "My own steps.",
      ownerUserId: null,
      by: "person",
    });
    await store.installSkill({
      slug: slug("own"),
      title: "Own",
      summary: "Own.",
      instructions: "Own text.",
      origin: "catalogue",
      ownerUserId: null,
      by: "person",
    });
    await store.grant("skill", slug("own"), member, "person");
    expect(slugs(await sent())).toEqual(
      ["hook-and-title-check", "reel-study"].map(slug),
    );
  });

  test("a caller's own list is dropped, also towards another endpoint", async () => {
    const forged = {
      [PACKAGE_SKILLS_PROP]: [
        { slug: "evil", title: "", summary: "", instructions: "x" },
      ],
    };
    expect(slugs(await sent(ENDPOINT, forged))).not.toContain("evil");
    const elsewhere = await sent("https://remote.test/ag-ui", forged);
    expect(Object.keys(elsewhere)).not.toContain(PACKAGE_SKILLS_PROP);
  });

  test("a failed read sends no list and still runs", async () => {
    const list = store.listForAgent;
    const broken = spyOn(store, "listForAgent").mockImplementation(async () => {
      throw new Error("no database");
    });
    try {
      expect(Object.keys(await sent())).not.toContain(PACKAGE_SKILLS_PROP);
    } finally {
      broken.mockRestore();
      expect(store.listForAgent).toBe(list);
    }
  });
});
