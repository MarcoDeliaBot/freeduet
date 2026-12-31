/**
 * D480: the person's routes at `/api/freeduet/old-notes` (old-notes.ts).
 *
 *   GET  /                      the feature is there
 *   POST /check                 the old notes that may hold a password, cleaned, of the members the person may use
 *   GET  /:botId/:id/stored     the stored text of one, on the person's press
 *   POST /:botId/:id/keep       { version }
 *   POST /delete                { confirm: true, notes: [{ member, id, version }] }
 *
 * The person's session only, refused to a remote session (auth/remote-limits.ts), offered to no tool, member, routine,
 * hand-off or messaging app. Where FreeDuet cannot tell the person from a member's computer (single-user mode with no
 * installation secret, D62), every one is refused. No answer is cached, and no error carries a note's text.
 */
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import type { BotAccessCheck } from "../agents/profile-policy";
import type { AgentActor } from "../agents/profile-types";
import type { AppVariables } from "../auth/guards";
import type { OldNotes, OldNotesMember } from "./old-notes";

const DEV_ACTOR_EMAIL = "dev@openbot.local";

const VERSION = z.string().regex(/^[0-9a-f]{64}$/);
const KEEP = z.object({ version: VERSION });
const DELETE = z.object({
  confirm: z.literal(true),
  notes: z
    .array(
      z.object({
        member: z.string().max(200),
        id: z.string(),
        version: VERSION,
      }),
    )
    .min(1)
    .max(5_000),
});

export function createOldNotesRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  service: OldNotes,
  options: {
    /** The members whose computer this person may use. */
    members: (actor: AgentActor) => Promise<OldNotesMember[]>;
    canUseBot: BotAccessCheck;
    singleUserWithoutSecret?: boolean;
  },
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  const actorOf = (record: AppVariables["actor"]) => ({
    id: record.id,
    ...(record.email === DEV_ACTOR_EMAIL ? {} : { userId: record.id }),
  });
  const gone = { error: "There is no such note." };

  routes.use("*", requireUser);
  routes.use("*", async (context, next) => {
    context.header("Cache-Control", "no-store");
    if (options.singleUserWithoutSecret)
      return context.json(
        {
          code: "no_pairing",
          error:
            "This installation cannot tell you from a member's computer, so it does not show stored notes. Start FreeDuet with its start script, which sets this up.",
        },
        403,
      );
    await next();
  });
  // A failure's own message can quote what it was working on: neither the answer nor the log gets it.
  routes.onError((_error, context) => {
    console.warn(JSON.stringify({ type: "old-notes-failed" }));
    return context.json({ error: "The notes could not be checked." }, 500);
  });

  routes.get("/", (context) => context.json({ available: true }));
  routes.post("/check", async (context) => {
    const actor = context.var.actor;
    return context.json(
      await service.check(
        await options.members(actor),
        actorOf(actor),
        actor.id,
      ),
    );
  });
  routes.get("/:botId/:id/stored", async (context) => {
    const actor = context.var.actor;
    const botId = context.req.param("botId");
    if (!(await options.canUseBot(actor, botId)))
      return context.json(gone, 404);
    const stored = await service.stored(
      botId,
      actorOf(actor),
      actor.id,
      context.req.param("id"),
    );
    return stored ? context.json(stored) : context.json(gone, 404);
  });
  routes.post("/:botId/:id/keep", async (context) => {
    const actor = context.var.actor;
    const botId = context.req.param("botId");
    if (!(await options.canUseBot(actor, botId)))
      return context.json(gone, 404);
    const body = KEEP.safeParse(await context.req.json().catch(() => null));
    if (!body.success) return context.json({ error: "Bad request." }, 400);
    const outcome = await service.keep(
      botId,
      actorOf(actor),
      actor.id,
      context.req.param("id"),
      body.data.version,
    );
    return context.json(
      { outcome },
      outcome === "kept" ? 200 : outcome === "changed" ? 409 : 502,
    );
  });
  routes.post("/delete", async (context) => {
    const actor = context.var.actor;
    const body = DELETE.safeParse(await context.req.json().catch(() => null));
    if (!body.success)
      return context.json({ error: "Confirm which notes to delete." }, 400);
    const answer = { deleted: 0, changed: 0, gone: 0, failed: 0 };
    for (const note of body.data.notes) {
      const outcome = (await options.canUseBot(actor, note.member))
        ? await service.remove(
            note.member,
            actorOf(actor),
            actor.id,
            note.id,
            note.version,
          )
        : "gone";
      answer[outcome] += 1;
    }
    return context.json(answer);
  });
  return routes;
}
