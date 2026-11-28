/**
 * `GET /api/freeduet/team-dashboard` (D191): the Team dashboard's figures for the signed-in person, in a `team-dashboard`
 * envelope. ONE aggregate route, READ-ONLY (nothing is written, nothing is sent anywhere).
 *
 *  - Query: `days` (1 to 90, capped; 7 when missing), `member` (a member id), `state` (`finished`, `didNotFinish`,
 *    `open`) and `page` (from 1). `member`, `state` and `page` narrow the TABLE only; the cards, the bars, the donut and
 *    the feed always cover the whole period.
 *  - Who: the signed-in person's own rows only (`context.var.actor.id` goes into every source; no id comes from the
 *    client). Another signed-in person gets THEIR OWN figures, never this person's. No sign-in and a member's token
 *    (it is not a session) get ONE 404, as the mirror does, so the route cannot be probed. An earlier layer (the app's
 *    session or remote-access middleware) may still answer 401 or 403 before this guard runs.
 *  - Nothing in the answer is a tool argument, a page, an address or a secret: hop task texts pass `plainClip`.
 *  - D228 `trackRecord`: per member, hand-offs finished or not plus the person's own approvals and refusals of the
 *    member's actions, and the eval rate of the same id when the newest report has one. INFORMATION ONLY: nothing here
 *    is read by the approval gate, a rule, a grant or Full access.
 *  - Evals: the newest report the eval runner left in `evals/team/reports` next to this checkout, only if this server can
 *    read that folder (a container image does not carry it: then `evals.reason` is `not-visible`).
 */
import { fileURLToPath } from "node:url";
import { Hono, type MiddlewareHandler } from "hono";
import type { AppVariables } from "../auth/guards";
import {
  buildDashboard,
  buildHops,
  buildTrackRecord,
  HOP_STATES,
  type HopState,
  periodDays,
  readLatestEvalSummary,
  type TeamSources,
} from "./team-dashboard";

const MEMBER_ID = /^[A-Za-z0-9_.:-]{1,80}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export function createTeamDashboardRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  sources: TeamSources,
  options: {
    now?: () => number;
    /** The folder of the eval runner's reports; tests point it at a temporary folder. */
    evalReportsDir?: string;
  } = {},
) {
  const now = options.now ?? Date.now;
  const reportsDir =
    options.evalReportsDir ??
    fileURLToPath(new URL("../../../../evals/team/reports", import.meta.url));
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.get(
    "/",
    async (context, next) => {
      let signedIn = false;
      const refused = await requireUser(context, async () => {
        signedIn = true;
        await next();
      });
      return signedIn ? refused : context.json({ error: "Not found." }, 404);
    },
    async (context) => {
      const owner = context.var.actor.id;
      const days = periodDays(context.req.query("days"));
      const rawMember = context.req.query("member");
      const rawState = context.req.query("state");
      const rawPage = context.req.query("page");
      const member =
        rawMember && MEMBER_ID.test(rawMember) ? rawMember : undefined;
      const state = HOP_STATES.includes(rawState as HopState)
        ? (rawState as HopState)
        : undefined;
      const page =
        rawPage && /^\d{1,4}$/.test(rawPage) ? Math.max(1, Number(rawPage)) : 1;
      const at = new Date(now());
      const since = new Date(at.getTime() - days * DAY_MS);
      const [hand, approvals, approvalFeed, byMember, evals] =
        await Promise.all([
          sources.handoffs(owner, since),
          sources.approvals(owner, since),
          sources.approvalFeed(owner, since),
          sources.approvalsByMember(owner, since),
          readLatestEvalSummary(reportsDir),
        ]);
      const hops = buildHops(hand.events, hand.open, since);
      context.header("Cache-Control", "private, no-store");
      const dashboard = buildDashboard({
        hops,
        events: hand.events,
        approvals,
        approvalFeed,
        query: {
          days,
          ...(member ? { member } : {}),
          ...(state ? { state } : {}),
          page,
        },
        truncated: hand.truncated,
        now: at,
      });
      return context.json({
        "team-dashboard": {
          ...dashboard,
          // D228: information only; nothing in it reaches the approval gate.
          trackRecord: buildTrackRecord({
            members: dashboard.members,
            byMember,
            evals,
          }),
          evals,
        },
      });
    },
  );
  return routes;
}
