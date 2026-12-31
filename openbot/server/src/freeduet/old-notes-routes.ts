/**
 * D480: the person's routes at `/api/freeduet/old-notes` (old-notes.ts).
 *
 *   GET  /                      the feature is there
 *   POST /check                 start a check: its number, and the members it will ask
 *   POST /check/:botId          { walk, after? } one page of one member: the old notes that may hold a password, cleaned
 *   GET  /:botId/:id/stored     the stored text of one, on the person's press
 *   POST /:botId/:id/keep       { version }
 *   POST /:botId/:id/delete     { confirm: true, version }
 *
 * The person's session only, refused to a remote session (auth/remote-limits.ts; a browser or phone paired with the
 * computer is not one), offered to no tool, member, routine, hand-off or messaging app. Where FreeDuet cannot tell the
 * person from a member's computer (single-user mode with no installation secret, D62), every one is refused. No answer
 * is cached, and no error carries a note's text.
 *
 * TIME. A computer may have to start, so these paths may stay silent longer than Bun's ten seconds
 * (`OLD_NOTES_IDLE_SECONDS`, set in http-server.ts). A check is one request per member and page, and a page answers
 * within `CHECK_DEADLINE_MS` whatever the computer does.
 *
 * ONE CHECK. A person has one check at a time, held in this process's memory: a second start while one is going is
 * refused. A check with no request for `WALK_IDLE_MS` is taken as left (a closed page), and another may start.
 */
import { randomUUID } from "node:crypto";
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import type { BotAccessCheck } from "../agents/profile-policy";
import type { AgentActor } from "../agents/profile-types";
import type { AppVariables } from "../auth/guards";
import type { OldNotes, OldNotesMember, OldNotesPage } from "./old-notes";

const DEV_ACTOR_EMAIL = "dev@openbot.local";

/** Bun takes at most 255 seconds. */
export const OLD_NOTES_IDLE_SECONDS = 255;
export const CHECK_DEADLINE_MS = 200_000;
export const WALK_IDLE_MS = 30_000;

export function isOldNotesPath(pathname: string): boolean {
  return pathname.startsWith("/api/freeduet/old-notes/");
}

const VERSION = z.string().regex(/^[0-9a-f]{64}$/);
const KEEP = z.object({ version: VERSION });
const DELETE = z.object({ confirm: z.literal(true), version: VERSION });
const PAGE = z.object({
  walk: z.string().max(100),
  after: z.string().max(100).optional(),
});

type Walk = {
  id: string;
  /** The members not yet done. Only these are asked. */
  left: Map<string, OldNotesMember>;
  busy: boolean;
  at: number;
};

export function createOldNotesRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  service: OldNotes,
  options: {
    /** The members whose computer this person may use. */
    members: (actor: AgentActor) => Promise<OldNotesMember[]>;
    canUseBot: BotAccessCheck;
    singleUserWithoutSecret?: boolean;
    /** For tests: the clock, the time a page reads for, and the time a page may take in all. */
    now?: () => number;
    pageBudgetMs?: number;
    deadlineMs?: number;
  },
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  const actorOf = (record: AppVariables["actor"]) => ({
    id: record.id,
    ...(record.email === DEV_ACTOR_EMAIL ? {} : { userId: record.id }),
  });
  const gone = { error: "There is no such note." };
  const now = options.now ?? Date.now;
  const walks = new Map<string, Walk>();
  const busy = {
    code: "busy",
    error: "A check of the notes is already going. Try again in a moment.",
  };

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
    const before = walks.get(actor.id);
    if (
      before &&
      (before.busy ||
        (before.left.size > 0 && now() - before.at < WALK_IDLE_MS))
    )
      return context.json(busy, 409);
    // Held before the first wait, so two presses at once cannot both start.
    const walk: Walk = {
      id: randomUUID(),
      left: new Map(),
      busy: true,
      at: now(),
    };
    walks.set(actor.id, walk);
    try {
      const members = await service.membersToCheck(
        await options.members(actor),
        actor.id,
      );
      for (const member of members) walk.left.set(member.id, member);
      return context.json({ walk: walk.id, members });
    } finally {
      walk.busy = false;
      walk.at = now();
    }
  });
  routes.post("/check/:botId", async (context) => {
    const actor = context.var.actor;
    const botId = context.req.param("botId");
    const body = PAGE.safeParse(await context.req.json().catch(() => null));
    if (!body.success) return context.json({ error: "Bad request." }, 400);
    const walk = walks.get(actor.id);
    if (!walk || walk.id !== body.data.walk || walk.busy)
      return context.json(busy, 409);
    const member = walk.left.get(botId);
    if (!member || !(await options.canUseBot(actor, botId)))
      return context.json(gone, 404);
    walk.busy = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const page = await Promise.race([
        service.checkMember(member, actorOf(actor), actor.id, {
          after: body.data.after,
          budgetMs: options.pageBudgetMs,
        }),
        new Promise<OldNotesPage>((resolve) => {
          timer = setTimeout(
            () =>
              resolve({
                notes: [],
                kept: 0,
                unreadable: 0,
                unreached: true,
                partial: false,
                next: null,
              }),
            options.deadlineMs ?? CHECK_DEADLINE_MS,
          );
        }),
      ]);
      if (page.next === null) walk.left.delete(botId);
      return context.json(page);
    } finally {
      clearTimeout(timer);
      walk.busy = false;
      walk.at = now();
    }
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
  routes.post("/:botId/:id/delete", async (context) => {
    const actor = context.var.actor;
    const botId = context.req.param("botId");
    if (!(await options.canUseBot(actor, botId)))
      return context.json(gone, 404);
    const body = DELETE.safeParse(await context.req.json().catch(() => null));
    if (!body.success)
      return context.json({ error: "Confirm which note to delete." }, 400);
    return context.json({
      outcome: await service.remove(
        botId,
        actorOf(actor),
        actor.id,
        context.req.param("id"),
        body.data.version,
      ),
    });
  });
  return routes;
}
