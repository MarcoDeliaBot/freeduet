import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createChannelStore } from "../src/channels/routes";
import { createThreadIdentity } from "../src/channels/thread-identity";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  channels,
  intelligenceChannelMappings,
  users,
} from "../src/db/schema";
import {
  createDuetChannelStore,
  DuetChannelNotFoundError,
} from "../src/openduet/channels";
import { createMemoryStore } from "../src/memory/store";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D240 (ROADMAP row 99): a new conversation with a member. Nothing here is a new route: the app's
 * blank composer makes the conversation at its first message with the channel store's `create`, and
 * these pin what the person is promised. The new conversation is the member's newest one, so Chat
 * and the team column open it; it belongs to that person and that member alone; the one before it
 * stays whole and readable (listed as an earlier conversation, which the app files under Archived);
 * and the member's memories are not touched, because a memory belongs to the person, not to a
 * conversation. Run against PostgreSQL, as the channels' own suite is.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const profileStore = createAgentProfileStore(
  database,
  new URL("https://managed.example.test/ag-ui"),
);
const channelStore = createChannelStore(
  database,
  profileStore,
  createThreadIdentity("test-deployment"),
);
const duet = createDuetChannelStore({ database, channels: channelStore });
const memory = createMemoryStore(database);
const prefix = `new-conversation-${randomUUID()}`;
const owner: AgentActor = { id: `${prefix}-owner`, role: "user" };
const other: AgentActor = { id: `${prefix}-other`, role: "user" };
let member = "";
let colleague = "";

/** The app's blank composer, at its first message: one more conversation, said in at `at`. */
async function startFresh(actor: AgentActor, agentId: string, at: Date) {
  const created = await channelStore.create(actor, [agentId]);
  await channelStore.recordActivity(actor, created.id, {
    text: "First message",
    agentId: null,
    at,
  });
  return created;
}

beforeAll(async () => {
  await database.insert(users).values([
    { id: owner.id, email: `${owner.id}@example.test` },
    { id: other.id, email: `${other.id}@example.test` },
  ]);
  const make = async (name: string) =>
    (
      await profileStore.create(owner, {
        name,
        title: "Member",
        roleDescription: "Works for one person.",
        visibility: "public",
      })
    ).id;
  member = await make("Jules");
  colleague = await make("Leo");
});

afterAll(async () => {
  const mine = await database
    .select({ id: channels.id })
    .from(channels)
    .innerJoin(
      intelligenceChannelMappings,
      eq(intelligenceChannelMappings.channelId, channels.id),
    )
    .where(inArray(intelligenceChannelMappings.userId, [owner.id, other.id]));
  if (mine.length > 0)
    await database.delete(channels).where(
      inArray(
        channels.id,
        mine.map((row) => row.id),
      ),
    );
  await database.delete(users).where(inArray(users.id, [owner.id, other.id]));
  await database
    .delete(agentProfiles)
    .where(inArray(agentProfiles.agentId, [member, colleague]));
  await database.delete(agents).where(inArray(agents.id, [member, colleague]));
  await database.$client.close();
});

describe("a new conversation with a member", () => {
  test("is the member's newest conversation, and the old one stays whole, readable and listed as earlier", async () => {
    const old = await startFresh(owner, member, new Date(Date.now() + 60_000));
    const fresh = await startFresh(
      owner,
      member,
      new Date(Date.now() + 120_000),
    );
    expect(fresh.id).not.toBe(old.id);
    expect(fresh.threadId).not.toBe(old.threadId);
    // What Chat and a hop open is the newest one.
    expect((await channelStore.direct(owner, member)).id).toBe(fresh.id);
    // The old one is read as it was: the same thread, its messages untouched, and it is listed as an
    // earlier conversation (undressed, with something said in it), which the app files under Archived.
    const record = await duet.get(owner.id, old.id);
    expect(record).toMatchObject({
      id: old.id,
      threadId: old.threadId,
      dressed: false,
      archivedAt: null,
      agentIds: [member],
    });
    expect(record.lastMessageAt).not.toBeNull();
    const listed = await duet.list(owner.id, member);
    expect(listed.everythingId).toBe(fresh.id);
    expect(listed.channels.map((row) => row.id)).toContain(old.id);
    expect(listed.channels.map((row) => row.id)).not.toContain(fresh.id);
  });

  test("keeps the member's memories: nothing is deleted by starting another conversation", async () => {
    await memory.create(owner.id, { content: "Prefers Friday reports" });
    const before = (await memory.list(owner.id)).map((row) => row.id).sort();
    expect(before.length).toBeGreaterThan(0);
    await startFresh(owner, member, new Date(Date.now() + 180_000));
    const after = (await memory.list(owner.id)).map((row) => row.id).sort();
    expect(after).toEqual(before);
  });

  test("is that person's and that member's alone: another member's and another person's conversations do not move", async () => {
    const theirs = await startFresh(other, member, new Date());
    const leos = await startFresh(owner, colleague, new Date());
    const before = (await channelStore.direct(owner, colleague)).id;
    await startFresh(owner, member, new Date(Date.now() + 240_000));
    // The colleague's conversation is still the colleague's newest.
    expect((await channelStore.direct(owner, colleague)).id).toBe(before);
    expect(before).toBe(leos.id);
    // The other person's is untouched, and the owner cannot read it.
    expect((await channelStore.direct(other, member)).id).toBe(theirs.id);
    await expect(duet.get(owner.id, theirs.id)).rejects.toBeInstanceOf(
      DuetChannelNotFoundError,
    );
    await expect(duet.get(other.id, leos.id)).rejects.toBeInstanceOf(
      DuetChannelNotFoundError,
    );
    expect((await duet.list(other.id, member)).everythingId).toBe(theirs.id);
  });

  test("a conversation made and never spoken in is not an earlier conversation to go back to", async () => {
    const quiet = await channelStore.create(owner, [colleague]);
    const record = await duet.get(owner.id, quiet.id);
    expect(record.lastMessageAt).toBeNull();
  });
});
