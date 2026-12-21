/**
 * `/api/freeduet/notebook/:botId` (D267): the person's own notes of one member, read only, with a delete for each note and
 * for all of them. Behind `requireUser`, and a member the person may not use answers 404, the same as one that does not
 * exist. A weekly look-back (D405) is listed and deleted the same way. A note that is not the person's own answers 404 too, so nobody can tell whether it exists. The reads and the
 * deletes go through the computer gateway as the person (`notebook.ts`), so each is a file call with its own policy
 * decision and audit row.
 */
import { Hono, type MiddlewareHandler } from "hono";
import type { BotAccessCheck } from "../agents/profile-policy";
import type { AppVariables } from "../auth/guards";
import {
  isNoteId,
  isReviewId,
  type Notebook,
  NotebookUnreachable,
} from "./notebook";

const DEV_ACTOR_EMAIL = "dev@openbot.local";

export function createNotebookRoutes(
  notebook: Notebook,
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  canUseBot: BotAccessCheck,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  const actorOf = (record: AppVariables["actor"]) => ({
    id: record.id,
    ...(record.email === DEV_ACTOR_EMAIL ? {} : { userId: record.id }),
  });
  const gone = { error: "There is no such Bot." };

  routes.use("/:botId", requireUser);
  routes.use("/:botId/:id", requireUser);

  routes.get("/:botId", async (context) => {
    const botId = context.req.param("botId");
    const actor = context.var.actor;
    if (!(await canUseBot(actor, botId))) return context.json(gone, 404);
    try {
      return context.json({
        notes: await notebook.list(botId, actorOf(actor), actor.id),
        // D405: the weekly look-backs, read only, deleted like a note.
        reviews: await notebook.listReviews(botId, actorOf(actor), actor.id),
      });
    } catch (error) {
      if (error instanceof NotebookUnreachable)
        return context.json({ error: error.message }, 502);
      throw error;
    }
  });

  routes.delete("/:botId/:id", async (context) => {
    const botId = context.req.param("botId");
    const actor = context.var.actor;
    if (!(await canUseBot(actor, botId))) return context.json(gone, 404);
    const id = context.req.param("id");
    try {
      if (
        (!isNoteId(id) && !isReviewId(id)) ||
        !(await notebook.remove(botId, actorOf(actor), actor.id, id))
      )
        return context.json({ error: "There is no such note." }, 404);
      return context.json({ deleted: 1 });
    } catch (error) {
      if (error instanceof NotebookUnreachable)
        return context.json({ error: error.message }, 502);
      throw error;
    }
  });

  routes.delete("/:botId", async (context) => {
    const botId = context.req.param("botId");
    const actor = context.var.actor;
    if (!(await canUseBot(actor, botId))) return context.json(gone, 404);
    try {
      return context.json({
        deleted: await notebook.removeAll(botId, actorOf(actor), actor.id),
      });
    } catch (error) {
      if (error instanceof NotebookUnreachable)
        return context.json({ error: error.message }, 502);
      throw error;
    }
  });

  return routes;
}
