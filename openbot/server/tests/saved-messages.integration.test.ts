import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createGroupStore } from "../src/channels/group";
import { createChannelStore } from "../src/channels/routes";
import { createThreadIdentity } from "../src/channels/thread-identity";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  channelMemberships,
  channels,
  intelligenceChannelMappings,
  savedMessages,
  users,
} from "../src/db/schema";
import type { AppVariables } from "../src/auth/guards";
import {
  createSavedMessageRoutes,
  createSavedMessageStore,
  SAVED_TEXT_MAX,
} from "../src/freeduet/saved-messages";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D262: starred messages ("Salvati"), against PostgreSQL. The person who starred is the only one who can
 * list, add or remove a star (the answer for somebody else's is the answer for a row that is not there),
 * a star needs a seat in the conversation, the text is cut at the cap, and a star goes with its conversation.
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
const store = createSavedMessageStore(database);
const prefix = `saved-${randomUUID()}`;
const owner: AgentActor = { id: `${prefix}-owner`, role: "user" };
const other: AgentActor = { id: `${prefix}-other`, role: "user" };
let member = "";

/** The route as a signed-in `who`: the guard the app mounts is replaced by one that names the actor. */
function appFor(who: AgentActor) {
  const requireUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", who as AppVariables["actor"]);
    await next();
  };
  const app = new Hono();
  app.route("/saved", createSavedMessageRoutes(requireUser, store));
  return app;
}
const send = (who: AgentActor, method: string, path: string, body?: unknown) =>
  appFor(who).request(`/saved${path}`, {
    method,
    ...(body === undefined
      ? {}
      : {
          body: JSON.stringify(body),
          headers: { "content-type": "application/json" },
        }),
  });

beforeAll(async () => {
  await database.insert(users).values([
    { id: owner.id, email: `${owner.id}@example.test` },
    { id: other.id, email: `${other.id}@example.test` },
  ]);
  member = (
    await profileStore.create(owner, {
      name: "Jules",
      title: "Member",
      roleDescription: "Works for one person.",
      visibility: "public",
    })
  ).id;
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
    .where(inArray(agentProfiles.agentId, [member]));
  await database.delete(agents).where(inArray(agents.id, [member]));
  await database.$client.close();
});

describe("starred messages", () => {
  test("star, list and unstar round trip; a second star of the same message keeps one row", async () => {
    const channel = await channelStore.create(owner, [member]);
    const put = await send(owner, "PUT", "", {
      channelId: channel.id,
      messageId: "a-1",
      role: "assistant",
      text: "Two meetings today.\nThe first at nine.",
      messageAt: "2026-11-27T09:00:00.000Z",
    });
    expect(put.status).toBe(201);
    const saved = (await put.json()).saved;
    expect(saved).toMatchObject({
      channelId: channel.id,
      memberId: member,
      messageId: "a-1",
      role: "assistant",
      text: "Two meetings today.\nThe first at nine.",
      cut: false,
      messageAt: "2026-11-27T09:00:00.000Z",
    });
    const again = await send(owner, "PUT", "", {
      channelId: channel.id,
      messageId: "a-1",
      role: "assistant",
      text: "Two meetings today.\nThe first at nine.",
    });
    expect(again.status).toBe(200);
    expect((await again.json()).saved.id).toBe(saved.id);

    const listed = await (await send(owner, "GET", "")).json();
    expect(listed.saved.map((row: { id: string }) => row.id)).toEqual([
      saved.id,
    ]);
    const byChannel = await (
      await send(owner, "GET", `?channel=${channel.id}`)
    ).json();
    expect(byChannel.saved).toHaveLength(1);

    expect((await send(owner, "DELETE", `/${saved.id}`)).status).toBe(200);
    expect((await (await send(owner, "GET", "")).json()).saved).toEqual([]);
    expect((await send(owner, "DELETE", `/${saved.id}`)).status).toBe(404);
  });

  test("another person gets 404 for every route and sees nothing", async () => {
    const channel = await channelStore.create(owner, [member]);
    const saved = (
      await (
        await send(owner, "PUT", "", {
          channelId: channel.id,
          messageId: "u-1",
          role: "user",
          text: "Private.",
        })
      ).json()
    ).saved;
    // They cannot star in a conversation that is not theirs...
    const intruder = await send(other, "PUT", "", {
      channelId: channel.id,
      messageId: "u-2",
      role: "user",
      text: "Hello",
    });
    expect(intruder.status).toBe(404);
    // ...cannot read or remove the owner's star...
    expect((await send(other, "DELETE", `/${saved.id}`)).status).toBe(404);
    expect((await (await send(other, "GET", "")).json()).saved).toEqual([]);
    expect(
      (await (await send(other, "GET", `?channel=${channel.id}`)).json()).saved,
    ).toEqual([]);
    // ...and the owner's star is still there.
    expect((await (await send(owner, "GET", "")).json()).saved).toHaveLength(
      (await store.list(owner.id)).length,
    );
    expect(
      (await store.list(owner.id)).some((row) => row.id === saved.id),
    ).toBe(true);
  });

  test("the text is cut at the cap, and a member outside the conversation is not recorded", async () => {
    const channel = await channelStore.create(owner, [member]);
    const long = "é".repeat(SAVED_TEXT_MAX + 50);
    const put = await send(owner, "PUT", "", {
      channelId: channel.id,
      messageId: "a-long",
      memberId: "somebody-else",
      role: "assistant",
      text: long,
    });
    const saved = (await put.json()).saved;
    expect(Array.from(saved.text)).toHaveLength(SAVED_TEXT_MAX);
    expect(saved.memberId).toBe(member);
    const [row] = await database
      .select()
      .from(savedMessages)
      .where(eq(savedMessages.id, saved.id));
    expect(Array.from(row?.text ?? "")).toHaveLength(SAVED_TEXT_MAX);
  });

  test("a bad body is 400, and a star goes with its conversation", async () => {
    const channel = await channelStore.create(owner, [member]);
    expect(
      (await send(owner, "PUT", "", { channelId: channel.id })).status,
    ).toBe(400);
    expect(
      (
        await send(owner, "PUT", "", {
          channelId: channel.id,
          messageId: "a-9",
          role: "assistant",
          text: "Kept until the conversation goes.",
        })
      ).status,
    ).toBe(201);
    expect(
      (await store.list(owner.id, channel.id)).map((row) => row.messageId),
    ).toEqual(["a-9"]);
    await channelStore.softDelete(owner, channel.id);
    expect(await store.list(owner.id, channel.id)).toEqual([]);
    const left = await database
      .select()
      .from(savedMessages)
      .where(eq(savedMessages.channelId, channel.id));
    expect(left).toEqual([]);
  });

  test("a person removed from a conversation loses their stars there and gets no snapshot; the others keep theirs", async () => {
    const channel = await channelStore.create(owner, [member]);
    await database
      .insert(channelMemberships)
      .values({ channelId: channel.id, userId: other.id });
    const star = (who: AgentActor, messageId: string) =>
      send(who, "PUT", "", {
        channelId: channel.id,
        messageId,
        role: "assistant",
        text: `kept by ${who.id}`,
      });
    expect((await star(owner, "g-1")).status).toBe(201);
    expect((await star(other, "g-2")).status).toBe(201);
    // Membership alone gates the list: with the seat gone and the row still there, nothing is returned.
    await database
      .delete(channelMemberships)
      .where(eq(channelMemberships.userId, other.id));
    expect(await store.list(other.id, channel.id)).toEqual([]);
    expect(await store.list(other.id)).toEqual([]);
    // removeMember deletes the rows themselves, in its transaction.
    await database
      .insert(channelMemberships)
      .values({ channelId: channel.id, userId: other.id });
    await createGroupStore(database, () => `t-${randomUUID()}`).removeMember(
      channel.id,
      other.id,
    );
    const rows = await database
      .select()
      .from(savedMessages)
      .where(eq(savedMessages.channelId, channel.id));
    expect(rows.map((row) => row.ownerUserId)).toEqual([owner.id]);
    expect(
      (await store.list(owner.id, channel.id)).map((r) => r.messageId),
    ).toEqual(["g-1"]);
  });
});
