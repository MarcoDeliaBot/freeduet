/**
 * The plan sign-in's store, server side (D382, docs/design/connect-your-ai.md, section 13.5). Phase 2 has two routes and no
 * way to store a sign-in through the app:
 *
 *   GET    /api/freeduet/connections/:provider   { connected, provider, expiresAt, lastCheckedAt } and nothing else
 *   DELETE /api/freeduet/connections/:provider   { removed }; one audit row "removed" (who, when, provider; no token)
 *
 * The provider list is closed (`CONNECTION_PROVIDERS`: `claude`). The file and its key are in agent-freeduet's volume and
 * environment (connection_store.py); no server code names the key (the crawl of the installation's secret stays as it is; on Linux and macOS the server process still carries it in its environment through `bun --env-file`, docs/M1_PLAN.md section 317) and the token never
 * reaches it, so nothing here can return it. The deployment token goes to agent-freeduet's address and nowhere else.
 *
 * WHO MAY: the same two guards as every Engines change: an administrator (`requireAdmin`), at the computer or, since D106, signed
 * in from a browser holding a live `computer` pairing of the same person (`mayChangeEngines`). A remote session, a phone paired
 * as a `device`, an unpaired browser, a tunnel in single-user mode and a non-administrator are refused and nothing is deleted;
 * remote-limits.ts refuses the whole prefix for a remote session as well. Hosted FreeDuet does not offer a plan sign-in (D6): the
 * routes are not there (404), for everybody. A member reaches this server only through `/api/agent-tools/call` on a fixed list of
 * tools, none of which is one of these routes (tests/freeduet-connections-routes.test.ts).
 *
 * Every answer is `Cache-Control: no-store`.
 */
import { Hono, type MiddlewareHandler } from "hono";
import { managedHeaders } from "../agents/managed-endpoint";
import type { AuditSink } from "../audit";
import { type AppVariables, requireAdmin } from "../auth/guards";
import { mayChangeEngines } from "./at-the-computer";
import { isHosted } from "./deployment";
import {
  CHECK_TIMEOUT_MS,
  type EnginesReach,
} from "./engines-routes";
import { routerOn } from "./model-base";

/** The installation's pairing gate, as `mayChangeEngines` takes it. Taken from there, so this file names no secret. */
type PairingGate = Parameters<typeof mayChangeEngines>[2];

/** The providers a sign-in may be kept for. Phase 2: one. */
export const CONNECTION_PROVIDERS = ["claude"] as const;
export type ConnectionProvider = (typeof CONNECTION_PROVIDERS)[number];
const AGENT_CONNECTIONS_PATH = "/connections";
const MAX_REPLY_CHARACTERS = 4_096;
const NO_STORE = { "Cache-Control": "no-store" };

const NOT_AT_THE_COMPUTER =
  "Change this on the computer FreeDuet runs on. Nothing was changed.";
const NOT_PAIRED_WITH_THE_COMPUTER =
  "Pair this browser with the computer FreeDuet runs on first (run `bash scripts/open.sh` there and open the link in this browser), or change this on that computer. Nothing was changed.";
const NO_AUDIT =
  "This installation cannot record the change, so nothing was changed.";

/** What the page is told when the store cannot answer, in one word of a closed list. */
export type ConnectionProblem = "not_set_up" | "unreachable";

export type ConnectionStatus = {
  connected: boolean;
  provider: ConnectionProvider;
  expiresAt: number | null;
  lastCheckedAt: number | null;
};

export function isConnectionProvider(
  value: string,
): value is ConnectionProvider {
  return (CONNECTION_PROVIDERS as readonly string[]).includes(value);
}

/** One request to agent-freeduet. Never throws; null is "no agent set up", status 0 is "no usable answer". */
async function callAgent(
  reach: EnginesReach,
  method: "GET" | "DELETE",
  provider: ConnectionProvider,
): Promise<{ status: number; body: unknown } | null> {
  try {
    if (!routerOn(reach.environment)) return null;
    const agent = reach.managedAgent;
    if (!agent?.endpoint || !agent.token) return null;
    const response = await (reach.fetch ?? fetch)(
      new URL(`${AGENT_CONNECTIONS_PATH}/${provider}`, agent.endpoint),
      {
        method,
        headers: managedHeaders(agent),
        redirect: "error",
        signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
      },
    );
    const text = await response.text();
    if (text.length > MAX_REPLY_CHARACTERS) return { status: 0, body: null };
    return { status: response.status, body: JSON.parse(text) };
  } catch {
    return { status: 0, body: null };
  }
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

/** The four fields and nothing else, whatever the agent sent. */
export function statusOf(
  provider: ConnectionProvider,
  body: unknown,
): ConnectionStatus | null {
  if (!body || typeof body !== "object") return null;
  const raw = body as Record<string, unknown>;
  if (typeof raw.connected !== "boolean") return null;
  return {
    connected: raw.connected,
    provider,
    expiresAt: numberOrNull(raw.expiresAt),
    lastCheckedAt: numberOrNull(raw.lastCheckedAt),
  };
}

function problemOf(
  answer: { status: number; body: unknown } | null,
): ConnectionProblem {
  const code =
    answer && typeof answer.body === "object" && answer.body
      ? (answer.body as { error?: unknown }).error
      : undefined;
  return answer?.status === 503 && code === "not_set_up"
    ? "not_set_up"
    : answer === null
      ? "not_set_up"
      : "unreachable";
}

/** The routes of the sub-app, mounted at `/api/freeduet/connections`. */
export function createConnectionsRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  reach: () => EnginesReach,
  pairing?: PairingGate,
  /** Where the removal is recorded. Without it the removal is refused: a change with no record is not made. */
  audit?: AuditSink,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);

  const guard = async (context: Parameters<typeof requireAdmin>[0]) => {
    // Hosted FreeDuet has no plan sign-in: not there, for everybody, before any other question.
    if (isHosted(reach().environment))
      return { refused: context.json({ error: "Not found" }, 404) };
    const denied = requireAdmin(context);
    if (denied) return { refused: denied };
    const verdict = await mayChangeEngines(
      context.env,
      context.req.raw,
      pairing,
      context.var.actor.id,
    );
    if (!verdict.allowed)
      return {
        refused: context.json(
          {
            error: pairing ? NOT_PAIRED_WITH_THE_COMPUTER : NOT_AT_THE_COMPUTER,
          },
          403,
        ),
      };
    const provider = context.req.param("provider") ?? "";
    if (!isConnectionProvider(provider))
      return {
        refused: context.json(
          { error: "There is no such provider.", code: "unknown_provider" },
          404,
        ),
      };
    return { refused: undefined, provider, viaTunnel: verdict.viaTunnel };
  };

  routes.get("/:provider", async (context) => {
    const checked = await guard(context);
    if (checked.refused || !checked.provider)
      return checked.refused as Response;
    const answer = await callAgent(reach(), "GET", checked.provider);
    const status =
      answer?.status === 200 ? statusOf(checked.provider, answer.body) : null;
    if (!status)
      return context.json({ error: problemOf(answer) }, 503, NO_STORE);
    return context.json(status, 200, NO_STORE);
  });

  routes.delete("/:provider", async (context) => {
    const checked = await guard(context);
    if (checked.refused || !checked.provider)
      return checked.refused as Response;
    if (!audit) return context.json({ error: NO_AUDIT, code: "no_audit" }, 503);
    const answer = await callAgent(reach(), "DELETE", checked.provider);
    const removed =
      answer?.status === 200 && answer.body && typeof answer.body === "object"
        ? (answer.body as { removed?: unknown }).removed
        : undefined;
    if (typeof removed !== "boolean")
      return context.json({ error: problemOf(answer) }, 503, NO_STORE);
    if (removed) {
      // The file is already gone: a failed record is said in one line (no token, no error text) and does not undo or hide it.
      try {
        await audit.record({
          eventType: "configuration.changed",
          targetType: "connection",
          targetId: checked.provider,
          actorUserId: context.var.actor.id,
          payload: {
            change: "connection_removed",
            provider: checked.provider,
            ...(checked.viaTunnel ? { via: "tunnel" } : {}),
          },
        });
      } catch {
        console.error(
          "connections: the audit record of a removed sign-in could not be written",
        );
      }
    }
    return context.json({ removed }, 200, NO_STORE);
  });

  return routes;
}
