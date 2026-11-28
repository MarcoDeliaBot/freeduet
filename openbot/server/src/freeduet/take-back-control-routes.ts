/**
 * "Take back control" (D227): one control that stops, at once, every member's work for the SIGNED-IN person.
 *
 *  - `GET /api/freeduet/take-back-control` answers `{ "take-back-control": { paused, pausedAt } }`.
 *  - `POST` with `{ "action": "stop" }` pauses the whole team for this person (`pauseAll`, one row of their own;
 *    their single-Bot pauses are untouched), then stops what is running, THROUGH THE EXISTING PATHS and no new kill
 *    path: the thread runner's own `stop` (the Stop button's) for every run on this person's threads, the pause
 *    guard's abort of headless turns (`lifecycle.pauseAll`), and the hand-off stop's own rewrite of the queue row
 *    (`activity.stopAllHandoffs`, "Stopped by the person"). The answer is `{ stopped: N, paused: true }`; if one of the two
 *    stops throws, the pause stays, the error is logged and the answer adds `failed: ["runs" | "handoffs"]`.
 *  - `POST` with `{ "action": "resume" }` lifts the pause (`{ paused: false }`).
 *  - Only the signed-in person's rows and runs are read or touched: every call takes `context.var.actor.id`, and no id
 *    comes from the client. No sign-in and a member's token are refused by `requireUser`.
 *  - Nothing is deleted and no member's computer is reset or stopped. A real account action still meets its card.
 *  - One audit record per press (`bot.work_taken_back`, `bot.work_resumed`).
 */
import { Hono, type MiddlewareHandler } from "hono";
import type { ActivityStore } from "../activity/activity";
import type { BotLifecycleStore } from "../agents/lifecycle";
import type { AuditStore } from "../audit";
import { recordAuditEvent } from "../audit";
import type { AppVariables } from "../auth/guards";

/** The single-user developer's placeholder account, which has no users row to reference. */
const DEV_ACTOR_EMAIL = "dev@openbot.local";

export type TakeBackControlServices = {
  lifecycle: Pick<BotLifecycleStore, "pauseAll" | "resumeAll" | "allPausedAt">;
  activity: Pick<ActivityStore, "stopAllHandoffs">;
  /** Stops this process's runs on the person's threads, the way Stop does. Zero when threads are not local. */
  stopRunsOf: (ownerUserId: string) => Promise<number>;
  auditStore?: AuditStore;
};

export function createTakeBackControlRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  services: TakeBackControlServices,
) {
  const { lifecycle, activity, stopRunsOf, auditStore } = services;
  const routes = new Hono<{ Variables: AppVariables }>();

  routes.get("/", requireUser, async (context) => {
    const pausedAt = await lifecycle.allPausedAt(context.var.actor.id);
    context.header("Cache-Control", "private, no-store");
    return context.json({
      "take-back-control": {
        paused: pausedAt !== null,
        pausedAt: pausedAt ? pausedAt.toISOString() : null,
      },
    });
  });

  routes.post("/", requireUser, async (context) => {
    const actor = context.var.actor;
    const owner = actor.id;
    const body = (await context.req.json().catch(() => null)) as {
      action?: unknown;
    } | null;
    const action = body?.action;
    if (action !== "stop" && action !== "resume")
      return context.json({ error: "Say stop or resume." }, 400);

    const record = async (
      eventType: "bot.work_taken_back" | "bot.work_resumed",
      payload: Record<string, unknown>,
    ) => {
      if (!auditStore) return;
      try {
        await recordAuditEvent(auditStore, {
          eventType,
          targetType: "person",
          targetId: owner,
          ...(actor.email !== DEV_ACTOR_EMAIL ? { actorUserId: owner } : {}),
          payload: { actor: actor.email ?? "unknown", ...payload },
        });
      } catch (error) {
        console.error(
          JSON.stringify({
            type: "take-back-control-audit-write-failed",
            eventType,
            error: String(error),
          }),
        );
      }
    };

    context.header("Cache-Control", "private, no-store");
    if (action === "resume") {
      await lifecycle.resumeAll(owner);
      await record("bot.work_resumed", {});
      return context.json({ paused: false });
    }

    // Paused FIRST, so nothing starts between the stops below; then what is running is stopped.
    const { stoppedTurns } = await lifecycle.pauseAll(owner);
    // The pause is already set. A part that throws is logged and reported; it never undoes the pause or hides what was stopped.
    const failed: string[] = [];
    const attempt = async <T>(
      part: string,
      work: () => Promise<T>,
      none: T,
    ) => {
      try {
        return await work();
      } catch (error) {
        failed.push(part);
        console.error(
          JSON.stringify({
            type: "take-back-control-part-failed",
            part,
            error: error instanceof Error ? error.message : String(error),
          }),
        );
        return none;
      }
    };
    const runs = await attempt("runs", () => stopRunsOf(owner), 0);
    const hops = await attempt(
      "handoffs",
      () => activity.stopAllHandoffs(owner),
      { stopped: 0, queued: 0 },
    );
    // A running hand-off is also a run on its scratch thread, so only the hops that were merely queued add to it.
    const stopped = runs + hops.queued;
    await record("bot.work_taken_back", {
      stopped,
      runs,
      handoffs: hops.stopped,
      queuedHandoffs: hops.queued,
      stoppedTurns,
      ...(failed.length > 0 ? { failed } : {}),
    });
    if (failed.length > 0)
      return context.json({ stopped, paused: true, failed });
    return context.json({ stopped, paused: true });
  });

  return routes;
}
