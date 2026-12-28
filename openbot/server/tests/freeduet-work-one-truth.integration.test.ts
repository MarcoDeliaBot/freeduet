/**
 * D233: one truth for who is working, against a real PostgreSQL. The strip and the team column both read
 * `GET /api/freeduet/work-status`, so what that answers is what the person sees. Three ways work is open:
 * a colleague handed a task through `message_bot` (the hand-off desk, the tool's own path), a colleague's
 * hop the queue shows running, and a member's OWN turn (Iris answering the person), which is no hop at all and is
 * recorded only as a busy claim on the person's channel. Each appears while open and goes when done.
 */
import { afterAll, afterEach, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { Hono } from "hono";
import { createActivityStore } from "../src/activity/activity";
import { createHandoffDesk, HANDOFF_KIND } from "../src/agents/handoff";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createAuditStore } from "../src/audit";
import { createChannelStore } from "../src/channels/routes";
import { createThreadIdentity } from "../src/channels/thread-identity";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  channels,
  pluginGrants,
  users,
  workItems,
} from "../src/db/schema";
import { createWorkNotes } from "../src/freeduet/work-status";
import { createWorkStatusRoutes } from "../src/freeduet/work-status-routes";
import { createWorkQueue, DEFAULT_MAX_ATTEMPTS } from "../src/work/queue";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const profiles = createAgentProfileStore(
  database,
  new URL("https://managed.example.test/ag-ui"),
);
const channelStore = createChannelStore(
  database,
  profiles,
  createThreadIdentity("test-deployment"),
);
const queue = createWorkQueue(database);
const activity = createActivityStore(database);
const prefix = `one-truth-${randomUUID()}`;
const userIds: string[] = [];
const agentIds: string[] = [];
const channelIds: string[] = [];

async function person(): Promise<AgentActor> {
  const id = `${prefix}-user-${randomUUID()}`;
  await database
    .insert(users)
    .values({ id, email: `${id}@example.test`, name: "One Truth" });
  userIds.push(id);
  return { id, role: "user" };
}

async function member(owner: AgentActor, name: string) {
  const profile = await profiles.create(owner, {
    name,
    title: "Test",
    roleDescription: "Test.",
    visibility: "private",
  });
  agentIds.push(profile.id);
  return profile.id;
}

afterEach(async () => {
  await database
    .delete(workItems)
    .where(sql`${workItems.payload}->>'actorId' like ${`${prefix}%`}`);
});
afterAll(async () => {
  for (const id of channelIds)
    await database.delete(channels).where(eq(channels.id, id));
  for (const id of agentIds) {
    await database.delete(pluginGrants).where(eq(pluginGrants.agentId, id));
    await database.delete(agentProfiles).where(eq(agentProfiles.agentId, id));
  }
  if (agentIds.length)
    await database.delete(agents).where(inArray(agents.id, agentIds));
  if (userIds.length)
    await database.delete(users).where(inArray(users.id, userIds));
  await database.$client.end({ timeout: 5 });
});

type Member = {
  agentId: string;
  state: string;
  own?: boolean;
  handoffId: string | null;
};
async function members(actorId: string): Promise<Member[]> {
  const root = new Hono();
  root.route(
    "/api/freeduet/work-status",
    createWorkStatusRoutes(
      async (context, next) => {
        context.set("actor", { id: actorId } as never);
        return next();
      },
      {
        hops: activity.workStatusRows,
        attention: activity.attention,
        turns: activity.ownTurns,
      },
      createWorkNotes(),
    ),
  );
  const response = await root.request("/api/freeduet/work-status");
  expect(response.status).toBe(200);
  const body = (await response.json()) as {
    "work-status": { members: Member[] };
  };
  return body["work-status"].members;
}

describe("a colleague's work, by the hand-off desk (message_bot)", () => {
  test("a task handed to a colleague shows him working, and he leaves when it is done", async () => {
    const owner = await person();
    const iris = await member(owner, "Head");
    const helper = await member(owner, "Helper");
    await database
      .insert(pluginGrants)
      .values({ kind: "bot", ref: helper, agentId: iris, grantedBy: "test" });
    const desk = createHandoffDesk({
      queue,
      profiles,
      actorFor: async (id: string) => ({ id, role: "user" as const }),
      mayAddress: async () => true,
      auditStore: createAuditStore(database),
      caps: { maxDepth: 2, maxPerRun: 2 },
    });
    const sent = await desk.send({
      from: {
        botId: iris,
        actorId: owner.id,
        runId: `run-${prefix}`,
        threadId: `thread-${prefix}`,
        depth: 0,
      },
      target: "Helper",
      envelope: { task: "Check the spam folder" },
    });
    expect(sent).toMatchObject({ ok: true, to: helper });

    const open = await members(owner.id);
    expect(open.map((m) => m.agentId)).toEqual([helper]);
    expect(open[0]?.state).toBe("working");

    await database
      .update(workItems)
      .set({ finishedAt: new Date() })
      .where(eq(workItems.kind, HANDOFF_KIND));
    expect(await members(owner.id)).toEqual([]);
  });

  test("a hop the queue shows running is working, and another person never sees it", async () => {
    const owner = await person();
    const other = await person();
    const helper = await member(owner, "Runner");
    await database.insert(workItems).values({
      kind: HANDOFF_KIND,
      key: `${prefix}-running`,
      claimedBy: "worker",
      leaseUntil: new Date(Date.now() + 10 * 60_000),
      payload: {
        fromBotId: "freeduet",
        toBotId: helper,
        toName: "Runner",
        actorId: owner.id,
        threadId: `thread-${prefix}`,
        task: "Read the mail",
      },
    });
    expect((await members(owner.id)).map((m) => m.agentId)).toEqual([helper]);
    expect(await members(other.id)).toEqual([]);
  });
});

describe("a member's own turn (Iris answering the person)", () => {
  test("a running turn is work, and it clears when the turn ends", async () => {
    const owner = await person();
    const iris = await member(owner, "Iris");
    const channel = await channelStore.create(owner, [iris]);
    channelIds.push(channel.id);

    expect(await members(owner.id)).toEqual([]);
    await channelStore.signalChannelBusy(owner, channel.id, true, "run-1");
    const open = await members(owner.id);
    expect(open).toMatchObject([
      { agentId: iris, state: "working", own: true, handoffId: null },
    ]);
    await channelStore.signalChannelBusy(owner, channel.id, false, "run-1");
    expect(await members(owner.id)).toEqual([]);
  });

  test("the claim a hand-off puts on the asking channel is not the asker working", async () => {
    const owner = await person();
    const iris = await member(owner, "Iris");
    const channel = await channelStore.create(owner, [iris]);
    channelIds.push(channel.id);
    await channelStore.signalChannelBusy(
      owner,
      channel.id,
      true,
      `handoff:${randomUUID()}`,
    );
    expect(await members(owner.id)).toEqual([]);
  });

  test("another person's busy channel is not shown", async () => {
    const owner = await person();
    const other = await person();
    const iris = await member(owner, "Iris");
    const channel = await channelStore.create(owner, [iris]);
    channelIds.push(channel.id);
    await channelStore.signalChannelBusy(owner, channel.id, true, "run-2");
    expect(await members(other.id)).toEqual([]);
    expect(await members(owner.id)).toHaveLength(1);
  });
});

describe("a colleague's answer the asking member has not said yet (D457)", () => {
  test("the relay's conversation is listed while it is open, for that person only", async () => {
    const owner = await person();
    const other = await person();
    const offer = (key: string, actorId: string, extra: object) =>
      queue.offer({
        kind: HANDOFF_KIND,
        key: `${prefix}-${key}`,
        payload: { actorId, threadId: "asked", ...extra },
      });
    await offer("forward", owner.id, {});
    await offer("open", owner.id, { answerIn: "asked" });
    await offer("done", owner.id, { answerIn: "told" });
    await offer("spent", owner.id, { answerIn: "lost" });
    await offer("theirs", other.id, { answerIn: "elsewhere" });
    const set = (key: string, values: object) =>
      database
        .update(workItems)
        .set(values)
        .where(eq(workItems.key, `${prefix}-${key}`));
    await set("done", { finishedAt: new Date() });
    await set("spent", { attempts: DEFAULT_MAX_ATTEMPTS });

    expect(await activity.relayThreads(owner.id)).toEqual(["asked"]);
    await set("open", { finishedAt: new Date() });
    expect(await activity.relayThreads(owner.id)).toEqual([]);
  });
});
