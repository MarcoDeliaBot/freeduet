/**
 * The person's own "Act without asking" settings (D408, docs/design/routine-autonomy.md), mounted at
 * `/api/approvals/routine-autonomy` by `approvals/routes.ts`. Behind `requireUser`, so only the signed-in
 * person's own session reaches it, behind the app's same-origin guard like every other change, and
 * refused to a remote session (`auth/remote-limits.ts`). Nothing a member runs can make this request as
 * the person.
 *
 *   GET /                   the routines and triggers that have it, each with its tools and limit
 *   GET /tools/:botId       the tools one of the person's members holds, for the picker
 *   PUT /:kind/:id          { enabled, tools?, limit?, confirm? }: `kind` is `routine` or `responsibility`.
 *                           Turning it on needs `confirm: true` (the warning accepted) and at least one tool.
 *                           Turning it off, and changing nothing but narrowing, never need a confirm: a
 *                           change that adds a tool or raises the limit does.
 */
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import { ApprovalRefusedError } from "../approvals/types";
import type { AppVariables } from "../auth/guards";
import {
  keyOf,
  MAX_LIMIT,
  type RoutineAutonomy,
  type RoutineAutonomySetting,
} from "./routine-autonomy";

const change = z.discriminatedUnion("enabled", [
  z.strictObject({ enabled: z.literal(false) }),
  z.strictObject({
    enabled: z.literal(true),
    tools: z.array(z.string().min(1).max(200)).max(50),
    limit: z.number().int().min(1).max(MAX_LIMIT).optional(),
    confirm: z.boolean().optional(),
  }),
]);

const CONFIRM =
  "Confirm that this routine may write with no card on the tools you picked. Nobody watches a routine.";

export function createRoutineAutonomyRoutes(
  autonomy: RoutineAutonomy,
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);
  routes.onError((error, context) =>
    error instanceof SyntaxError
      ? context.json({ error: "Supply a valid request." }, 400)
      : context.json(
          { error: error.message },
          error instanceof ApprovalRefusedError || error instanceof z.ZodError
            ? 400
            : 500,
        ),
  );
  const shown = (setting: RoutineAutonomySetting) => ({ ...setting });
  routes.get("/", async (context) =>
    context.json({ entries: shown(await autonomy.list(context.var.actor.id)) }),
  );
  routes.get("/tools/:botId", async (context) =>
    context.json({
      tools: await autonomy.tools(
        context.var.actor.id,
        context.req.param("botId"),
      ),
    }),
  );
  routes.put("/:kind/:id", async (context) => {
    const kind = context.req.param("kind");
    if (kind !== "routine" && kind !== "responsibility")
      throw new ApprovalRefusedError("Choose a routine or a trigger.");
    const id = context.req.param("id");
    const input = change.parse(await context.req.json());
    const actorId = context.var.actor.id;
    if (!input.enabled)
      return context.json({
        entries: shown(await autonomy.set(actorId, kind, id, input)),
      });
    // What the person allows is only ever raised with the warning accepted: on, a tool added, a higher limit.
    const current = (await autonomy.list(actorId))[keyOf(kind, id)];
    const chosen = new Set(input.tools);
    const raises =
      current === undefined ||
      [...chosen].some((tool) => !current.tools.includes(tool)) ||
      (input.limit ?? 10) > current.limit;
    if (raises && input.confirm !== true)
      throw new ApprovalRefusedError(CONFIRM);
    return context.json({
      entries: shown(
        await autonomy.set(actorId, kind, id, {
          enabled: true,
          tools: input.tools,
          ...(input.limit !== undefined ? { limit: input.limit } : {}),
        }),
      ),
    });
  });
  return routes;
}
