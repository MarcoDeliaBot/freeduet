/**
 * D383 (docs/design/connect-your-ai.md, section 12, phase 3a): the Claude plan sign-in's three routes. They sit beside the phase 2
 * status and removal and share their guards; the flow itself is claude-sign-in.ts.
 *
 *   POST /api/freeduet/connections/claude/start    -> { authorizeUrl, manualUrl }
 *   POST /api/freeduet/connections/claude/finish   { pasted: "code#state" } -> { connected, ...status } or { error }
 *   POST /api/freeduet/connections/claude/cancel   -> { cancelled }
 *
 * WHO MAY: exactly as the phase 2 routes (connections-routes.ts): hosted FreeDuet answers 404 (D6); an administrator (`requireAdmin`);
 * at the computer, or paired as a `computer` (D106, `mayChangeEngines`). A phone, a remote session, an unpaired browser, a tunnel in
 * single-user mode and a non-administrator are refused and nothing starts. remote-limits.ts already refuses the whole
 * `/api/freeduet/connections/*` prefix to a remote session. A member reaches the server only through `/api/agent-tools/call` on a
 * fixed list of tools, none of which is one of these routes. The browser's redirect to the listener carries no session: the one-shot
 * `state` is its proof, and it is checked in claude-sign-in.ts.
 *
 * The token goes once, to agent-freeduet's `PUT /connections/claude` with the deployment token, and is in no answer, log line,
 * audit row or error text. Every answer is `Cache-Control: no-store`, and every failure is a word of a closed list.
 */
import { Hono, type MiddlewareHandler } from "hono";
import { managedHeaders } from "../agents/managed-endpoint";
import type { AuditSink } from "../audit";
import { type AppVariables, requireAdmin } from "../auth/guards";
import { mayChangeEngines } from "./at-the-computer";
import {
  type ClaudeSignIn,
  createClaudeSignIn,
  type Scheduler,
  type SignInRecord,
} from "./claude-sign-in";
import { statusOf } from "./connections-routes";
import { isHosted } from "./deployment";
import {
  CHECK_TIMEOUT_MS,
  type EnginesReach,
} from "./engines-routes";
import { routerOn } from "./model-base";

type PairingGate = Parameters<typeof mayChangeEngines>[2];
const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_CHARACTERS = 8_192;
const NOT_AT_THE_COMPUTER =
  "Change this on the computer FreeDuet runs on. Nothing was changed.";
const NOT_PAIRED_WITH_THE_COMPUTER =
  "Pair this browser with the computer FreeDuet runs on first (run `bash scripts/open.sh` there and open the link in this browser), or change this on that computer. Nothing was changed.";
const NO_AUDIT =
  "This installation cannot record the change, so nothing was changed.";

/** Test hooks only: the production app passes none of them. */
export type ClaudeSignInOptions = {
  fetch?: typeof fetch;
  schedule?: Scheduler;
  now?: () => number;
  log?: (line: string) => void;
  /** Receives the sign-in object, so a test can ask where its listener is. */
  expose?: (signIn: ClaudeSignIn) => void;
};

async function agentCall(
  reach: EnginesReach,
  method: "GET" | "PUT",
  body?: unknown,
): Promise<{ status: number; body: unknown } | null> {
  try {
    if (!routerOn(reach.environment)) return null;
    const agent = reach.managedAgent;
    if (!agent?.endpoint || !agent.token) return null;
    const response = await (reach.fetch ?? fetch)(
      new URL("/connections/claude", agent.endpoint),
      {
        method,
        headers: {
          ...managedHeaders(agent),
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
      },
    );
    const text = await response.text();
    if (text.length > 4_096) return { status: 0, body: null };
    return { status: response.status, body: JSON.parse(text) };
  } catch {
    return { status: 0, body: null };
  }
}

export function createClaudeSignInRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  reach: () => EnginesReach,
  pairing?: PairingGate,
  audit?: AuditSink,
  options: ClaudeSignInOptions = {},
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);

  const signIn = createClaudeSignIn({
    environment: process.env,
    fetch: options.fetch,
    schedule: options.schedule,
    now: options.now,
    log: options.log,
    // The token leaves this server here, once, and nowhere else.
    storeToken: async (token, expiresAt) => {
      const answer = await agentCall(reach(), "PUT", {
        token,
        ...(expiresAt === null ? {} : { expiresAt }),
      });
      return (
        answer?.status === 200 &&
        statusOf("claude", answer.body)?.connected === true
      );
    },
    record: async (entry: SignInRecord, actorId: string) => {
      if (!audit) return;
      await audit.record({
        eventType: "configuration.changed",
        targetType: "connection",
        targetId: "claude",
        actorUserId: actorId,
        payload: { ...entry, provider: "claude" },
      });
    },
  });
  options.expose?.(signIn);

  const guard = async (context: Parameters<typeof requireAdmin>[0]) => {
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
    return { refused: undefined };
  };

  routes.post("/start", async (context) => {
    const checked = await guard(context);
    if (checked.refused) return checked.refused as Response;
    if (!audit) return context.json({ error: NO_AUDIT, code: "no_audit" }, 503);
    // Do not make a person sign in when the store cannot keep the result (no key, no agent).
    const before = await agentCall(reach(), "GET");
    if (before?.status !== 200 || statusOf("claude", before.body) === null)
      return context.json(
        { error: before === null ? "not_set_up" : "unreachable" },
        503,
        NO_STORE,
      );
    try {
      const started = await signIn.start(context.var.actor.id);
      return context.json(
        { authorizeUrl: started.authorizeUrl, manualUrl: started.manualUrl },
        200,
        NO_STORE,
      );
    } catch {
      return context.json({ error: "could_not_listen" }, 503, NO_STORE);
    }
  });

  routes.post("/finish", async (context) => {
    const checked = await guard(context);
    if (checked.refused) return checked.refused as Response;
    let pasted: unknown;
    try {
      const text = await context.req.text();
      if (text.length > MAX_BODY_CHARACTERS) throw new Error("big");
      pasted = (JSON.parse(text) as { pasted?: unknown } | null)?.pasted;
    } catch {
      return context.json({ error: "bad_request" }, 400, NO_STORE);
    }
    if (typeof pasted !== "string")
      return context.json({ error: "bad_request" }, 400, NO_STORE);
    const done = await signIn.finish(pasted);
    if (!done.ok) {
      const status =
        done.reason === "no_pending"
          ? 409
          : done.reason === "lost"
            ? 502
            : done.reason === "unreadable" || done.reason === "not_stored"
              ? 502
              : 400;
      return context.json({ error: done.reason }, status, NO_STORE);
    }
    const after = await agentCall(reach(), "GET");
    const status =
      after?.status === 200 ? statusOf("claude", after.body) : null;
    return context.json(
      status ?? {
        connected: true,
        provider: "claude",
        expiresAt: null,
        lastCheckedAt: null,
      },
      200,
      NO_STORE,
    );
  });

  routes.post("/cancel", async (context) => {
    const checked = await guard(context);
    if (checked.refused) return checked.refused as Response;
    return context.json({ cancelled: await signIn.cancel() }, 200, NO_STORE);
  });

  return routes;
}
