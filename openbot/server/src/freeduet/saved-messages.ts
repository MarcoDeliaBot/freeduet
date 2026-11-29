/**
 * Starred messages, "Salva" (docs/M1_PLAN.md D262): a message the person keeps, listed on the page "Salvati".
 *
 * WHO CAN SEE THEM. Only the person who starred them. Every statement here names `owner_user_id`, so a row
 * of somebody else is never read, written or deleted, and the answer for it is the answer for a row that is
 * not there (404). Starring needs a seat in the conversation (a `channel_memberships` row) in a conversation
 * that is not deleted, the same test the conversation routes make.
 *
 * NEVER GIVEN TO A MEMBER. Nothing that builds a member's turn, a tool, a hand-off or a routine reads this
 * table: a star reaches a member only if the person pastes it into a message. The list is not in any tool.
 *
 * WHAT IS KEPT. A snapshot of the text up to `SAVED_TEXT_MAX` characters (so the page still reads when the
 * thread is long), the member and the conversation, the message's own time when the app sent it (never
 * invented: null when it did not), and the time it was starred. Deleted with the person, with the
 * conversation (`softDelete` in channels/routes.ts deletes them in the same transaction; the foreign key covers a hard
 * delete) and when the person removes the star. Stars and removals are written to the audit trail, with
 * ids and never the text.
 */
import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import { type AuditStore, recordAuditEvent } from "../audit";
import type { AppVariables } from "../auth/guards";
import type { Database } from "../db/client";
import {
  channelAgents,
  channelMemberships,
  channels,
  savedMessages,
} from "../db/schema";

/** The longest text kept for one star, in characters. A longer message is cut and the page says so. */
export const SAVED_TEXT_MAX = 4_000;
/** The most stars one list answers. */
export const SAVED_LIST_MAX = 200;

export type SavedMessageRow = {
  id: string;
  channelId: string;
  memberId: string;
  messageId: string;
  role: "user" | "assistant";
  text: string;
  /** True when the snapshot was cut at `SAVED_TEXT_MAX`. */
  cut: boolean;
  /** When the message was said, if the app knew; null otherwise. */
  messageAt: string | null;
  createdAt: string;
};

export class SavedMessageNotFoundError extends Error {
  override name = "SavedMessageNotFoundError";
}

function clip(text: string): { text: string; cut: boolean } {
  const points = Array.from(text);
  if (points.length <= SAVED_TEXT_MAX) return { text, cut: false };
  return { text: points.slice(0, SAVED_TEXT_MAX).join(""), cut: true };
}

type Row = typeof savedMessages.$inferSelect;

function toRow(row: Row): SavedMessageRow {
  const kept = clip(row.text);
  return {
    id: row.id,
    channelId: row.channelId,
    memberId: row.memberId,
    messageId: row.messageId,
    role: row.role === "user" ? "user" : "assistant",
    text: kept.text,
    cut: kept.cut,
    messageAt: row.messageAt ? row.messageAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function createSavedMessageStore(database: Database) {
  return {
    /**
     * Stars one message. Idempotent: a message already starred keeps its row. Throws
     * `SavedMessageNotFoundError` for a conversation the person is not in (or that is deleted).
     */
    async save(
      ownerUserId: string,
      input: {
        channelId: string;
        messageId: string;
        memberId?: string;
        role: "user" | "assistant";
        text: string;
        messageAt?: Date | null;
      },
    ): Promise<{ row: SavedMessageRow; created: boolean }> {
      const [seat] = await database
        .select({ id: channels.id })
        .from(channels)
        .innerJoin(
          channelMemberships,
          and(
            eq(channelMemberships.channelId, channels.id),
            eq(channelMemberships.userId, ownerUserId),
          ),
        )
        .where(
          and(eq(channels.id, input.channelId), isNull(channels.deletedAt)),
        );
      if (!seat) throw new SavedMessageNotFoundError(input.channelId);
      const members = (
        await database
          .select({ agentId: channelAgents.agentId })
          .from(channelAgents)
          .where(eq(channelAgents.channelId, input.channelId))
      ).map((row) => row.agentId);
      const memberId =
        input.memberId && members.includes(input.memberId)
          ? input.memberId
          : (members[0] ?? input.memberId ?? "");
      const kept = clip(input.text);
      const [inserted] = await database
        .insert(savedMessages)
        .values({
          id: randomUUID(),
          ownerUserId,
          channelId: input.channelId,
          memberId,
          messageId: input.messageId,
          role: input.role,
          text: kept.text,
          messageAt: input.messageAt ?? null,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) return { row: toRow(inserted), created: true };
      const [existing] = await database
        .select()
        .from(savedMessages)
        .where(
          and(
            eq(savedMessages.ownerUserId, ownerUserId),
            eq(savedMessages.channelId, input.channelId),
            eq(savedMessages.messageId, input.messageId),
          ),
        );
      if (!existing) throw new SavedMessageNotFoundError(input.channelId);
      return { row: toRow(existing), created: false };
    },
    /** The person's own stars, newest first, in conversations that are not deleted. Nobody else's. */
    async list(
      ownerUserId: string,
      channelId?: string,
    ): Promise<SavedMessageRow[]> {
      const rows = await database
        .select({ saved: savedMessages })
        .from(savedMessages)
        .innerJoin(channels, eq(channels.id, savedMessages.channelId))
        // Current membership: a person who left or was removed gets no snapshot, whatever a row says.
        .innerJoin(
          channelMemberships,
          and(
            eq(channelMemberships.channelId, savedMessages.channelId),
            eq(channelMemberships.userId, ownerUserId),
          ),
        )
        .where(
          and(
            eq(savedMessages.ownerUserId, ownerUserId),
            isNull(channels.deletedAt),
            ...(channelId ? [eq(savedMessages.channelId, channelId)] : []),
          ),
        )
        .orderBy(desc(savedMessages.createdAt), desc(savedMessages.id))
        .limit(SAVED_LIST_MAX);
      return rows.map((row) => toRow(row.saved));
    },
    /** Removes one of the person's own stars. Throws `SavedMessageNotFoundError` for any other id. */
    async remove(
      ownerUserId: string,
      id: string,
    ): Promise<{ channelId: string; messageId: string }> {
      const [gone] = await database
        .delete(savedMessages)
        .where(
          and(
            eq(savedMessages.id, id),
            eq(savedMessages.ownerUserId, ownerUserId),
          ),
        )
        .returning({
          channelId: savedMessages.channelId,
          messageId: savedMessages.messageId,
        });
      if (!gone) throw new SavedMessageNotFoundError(id);
      return gone;
    },
  };
}

export type SavedMessageStore = ReturnType<typeof createSavedMessageStore>;

const star = z.strictObject({
  channelId: z.string().min(1).max(200),
  messageId: z.string().min(1).max(300),
  memberId: z.string().min(1).max(200).optional(),
  role: z.enum(["user", "assistant"]),
  text: z.string().min(1).max(200_000),
  messageAt: z.string().max(40).optional(),
});

/**
 * `GET /` (optional `?channel=`), `PUT /` and `DELETE /:id`, behind `requireUser`. The caller is always the
 * signed-in person: the owner is never taken from the request.
 */
export function createSavedMessageRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  store: Pick<SavedMessageStore, "save" | "list" | "remove">,
  auditStore?: AuditStore,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);
  const audit = async (
    eventType: "saved_message.starred" | "saved_message.removed",
    actorId: string,
    id: string,
    channelId: string,
  ) => {
    if (!auditStore) return;
    try {
      await recordAuditEvent(auditStore, {
        eventType,
        targetType: "saved_message",
        targetId: id,
        actorUserId: actorId,
        payload: { channelId },
      });
    } catch (error) {
      // The star is already written; a trail that is briefly unavailable is not a failed star.
      console.error(
        JSON.stringify({
          type: "saved-message-audit-failed",
          error: String(error),
        }),
      );
    }
  };
  routes.get("/", async (context) => {
    context.header("Cache-Control", "private, no-store");
    const channel = context.req.query("channel")?.trim();
    if (channel !== undefined && (channel === "" || channel.length > 200))
      return context.json({ saved: [] });
    return context.json({
      saved: await store.list(context.var.actor.id, channel),
    });
  });
  routes.put("/", async (context) => {
    context.header("Cache-Control", "private, no-store");
    const parsed = star.safeParse(await context.req.json().catch(() => null));
    if (!parsed.success) return context.json({ error: "invalid_request" }, 400);
    const body = parsed.data;
    const at = body.messageAt ? new Date(body.messageAt) : null;
    try {
      const { row, created } = await store.save(context.var.actor.id, {
        channelId: body.channelId,
        messageId: body.messageId,
        role: body.role,
        text: body.text,
        ...(body.memberId ? { memberId: body.memberId } : {}),
        messageAt: at && !Number.isNaN(at.getTime()) ? at : null,
      });
      if (created)
        await audit(
          "saved_message.starred",
          context.var.actor.id,
          row.id,
          row.channelId,
        );
      return context.json({ saved: row }, created ? 201 : 200);
    } catch (error) {
      if (error instanceof SavedMessageNotFoundError)
        return context.json({ error: "not_found" }, 404);
      throw error;
    }
  });
  routes.delete("/:id", async (context) => {
    context.header("Cache-Control", "private, no-store");
    const id = context.req.param("id");
    if (id.length > 200) return context.json({ error: "not_found" }, 404);
    try {
      const gone = await store.remove(context.var.actor.id, id);
      await audit(
        "saved_message.removed",
        context.var.actor.id,
        id,
        gone.channelId,
      );
      return context.json({ removed: true });
    } catch (error) {
      if (error instanceof SavedMessageNotFoundError)
        return context.json({ error: "not_found" }, 404);
      throw error;
    }
  });
  return routes;
}
