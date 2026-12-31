/**
 * D479: the person's routes at `/api/freeduet/delete-forever`.
 *
 *   GET  /              how many deleted conversations are still stored, and files still to remove
 *   POST /hidden        remove all of those for good
 *   POST /:channelId    remove one conversation for good
 *
 * Both POSTs need `{ "confirm": true }`. They take the person's session only, are refused to a remote session
 * (auth/remote-limits.ts), and are offered to no tool, member, routine or hand-off. Where FreeDuet cannot
 * tell the person from a member's computer (single-user mode with no installation secret, D62), they are
 * refused.
 */
import { type Context, Hono, type MiddlewareHandler } from "hono";
import type { AppVariables } from "../auth/guards";
import type { DeleteForever } from "./delete-forever";

export function createDeleteForeverRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  service: DeleteForever,
  options: { singleUserWithoutSecret?: boolean } = {},
) {
  const routes = new Hono<{ Variables: AppVariables }>();

  const refused = async (
    context: Context<{ Variables: AppVariables }>,
  ): Promise<Response | null> => {
    if (options.singleUserWithoutSecret)
      return context.json(
        {
          code: "no_pairing",
          error:
            "This installation cannot tell you from a member's computer, so it does not delete conversations for good. Start FreeDuet with its start script, which sets this up.",
        },
        403,
      );
    const body = (await context.req.json().catch(() => null)) as {
      confirm?: unknown;
    } | null;
    if (body?.confirm !== true)
      return context.json(
        { code: "confirm", error: "Confirm that this cannot be undone." },
        400,
      );
    return null;
  };

  routes.get("/", requireUser, async (context) =>
    context.json(await service.status(context.var.actor.id)),
  );
  routes.post("/hidden", requireUser, async (context) => {
    const refusal = await refused(context);
    if (refusal) return refusal;
    return context.json(await service.hidden(context.var.actor.id));
  });
  routes.post("/:channelId", requireUser, async (context) => {
    const refusal = await refused(context);
    if (refusal) return refusal;
    const result = await service.one(
      context.var.actor.id,
      context.req.param("channelId"),
    );
    const reason = result.refused[0]?.reason;
    return context.json(
      result,
      reason === undefined ? 200 : reason === "not_found" ? 404 : 409,
    );
  });
  return routes;
}
