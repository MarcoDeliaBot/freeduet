/**
 * Switch 9 of "The person decides" (D435): whether members learn from their mistakes off, with proposals
 * only (the default), or with lessons applied alone. The files live with agent-freeduet (its data folder);
 * this module is the server's side: the person's routes at `/api/freeduet/learning`, and the pass that
 * records and then activates each lesson the rule allows.
 *
 *   GET    /                the setting, the cap, and the lessons applied alone (administrators); only
 *                           { reason: "off" } when FREEDUET_ROUTER=off, so there is no agent-freeduet (D444)
 *   PUT    /                { mode, confirm? }: an administrator at the computer; "apply" needs confirm
 *   DELETE /lessons/:code   the one action that switches off a lesson applied alone (administrators)
 *
 * WHO MAY ASK THE AGENT. agent-freeduet's learning routes need `FREEDUET_LEARNING_KEY` besides the managed
 * agent's token: other agent containers hold that token, and only this server and agent-freeduet hold the key.
 *
 * WHO. These take the person's session and are refused to a remote session (auth/remote-limits.ts). No tool of
 * a member, no routine and no hand-off reaches them, and agent-freeduet's own routes need the server's token.
 * "apply" is also refused where FreeDuet cannot tell the person from a member's computer (single-user mode
 * with no installation secret, D62).
 *
 * THE TRAIL. Every change writes what is asked first and what happened after. An answer that is lost is never
 * taken for a no: the real state is read again, and when it cannot be read nothing more is claimed.
 *
 * A lesson switched off takes with it a change that waited to replace it (D447): the answer and the audit line
 * name that change (D450).
 *
 * NARROWING (to "propose" or "off", or switching one lesson off) goes ahead when its audit line cannot be written,
 * and the failure is logged. Turning "apply" on needs the line first.
 *
 * THE PASS. agent-freeduet only FLAGS a lesson. This server writes the request line and asks for the activation
 * after, so no lesson is in effect without a line. What took effect stays listed by the agent until this server
 * has written its line and told the person, in the conversation where the lesson was proposed, so a lost answer
 * or a restart loses neither. No line holds the lesson's text, only its SHA-256.
 */
import { createHash } from "node:crypto";
import type { BaseEvent } from "@ag-ui/client";
import { EventType } from "@ag-ui/client";
import { sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import { managedHeaders } from "../agents/managed-endpoint";
import type { AuditSink } from "../audit";
import { type AppVariables, requireAdmin } from "../auth/guards";
import type { PairingGate } from "../auth/install-secret";
import type { ManagedAgentConfig } from "../config";
import type { Database } from "../db/client";
import { atTheComputer } from "./at-the-computer";
import { routerOn } from "./model-base";
import { englishName, personLanguageFrom, personText } from "./person-language";
import { readLanguageChoice } from "./person-language-choice";
import { storedEvents } from "./threads/events";
import { latestRunId, rowsOf, touchThread } from "./threads/runs";

export const LEARNING_MODES = ["off", "propose", "apply"] as const;
export type LearningMode = (typeof LEARNING_MODES)[number];

const CODE = /^L-[A-Z0-9]{4}$/;
const MEMBER = /^[a-z0-9][a-z0-9_-]{0,127}$/i; // the agent's own member ids
const TIMEOUT_MS = 5_000;

export type LearningReach = {
  managedAgent: ManagedAgentConfig | undefined;
  /** Injected by tests only; absent, `managedAgent.serverKey` (FREEDUET_LEARNING_KEY) is used. */
  key?: string;
  /** Injected by tests only. */
  fetch?: typeof fetch;
  /** Injected by tests only; absent, the process environment. */
  environment?: Record<string, string | undefined>;
};

export type AppliedLesson = {
  code: string;
  member: string;
  lesson: string;
  days: number;
  appliedAt: string | null;
};

type Flagged = AppliedLesson & {
  thread: string | null;
  status: string;
  /** Its "applied without approval" audit line is written. */
  recorded: boolean;
};

/** Said once per agent address and per lesson, never every pass. */
const warnedNoKey = new Set<string>();
const warnedNotice = new Set<string>();

/** One call to agent-freeduet; null when it cannot be had, for whatever reason. */
async function agent(
  reach: LearningReach,
  method: string,
  path: string,
  body?: unknown,
): Promise<Record<string, unknown> | null> {
  const managed = reach.managedAgent;
  if (!managed?.endpoint || !managed.token) return null;
  // D442: config.ts sets `serverKey` only when the managed endpoint is agent-freeduet.
  const key = reach.key ?? managed.serverKey;
  if (!key) {
    const environment = reach.environment ?? process.env;
    // D444: with the router off there is no agent-freeduet, and no key to speak of.
    if (routerOn(environment) && !warnedNoKey.has(managed.endpoint.href)) {
      warnedNoKey.add(managed.endpoint.href);
      console.warn(
        environment.FREEDUET_LEARNING_KEY?.trim()
          ? `[lessons] FREEDUET_LEARNING_KEY is set, but it is not sent to ${managed.endpoint.host}, so the learning setting is unavailable. It goes only to agent-freeduet on FREEDUET_PORT, on this computer or under its Compose name.`
          : "[lessons] FREEDUET_LEARNING_KEY is not set, so the learning setting is unavailable. Start FreeDuet with scripts/start.sh (Windows: its launcher), which makes it.",
      );
    }
    return null;
  }
  try {
    const response = await (reach.fetch ?? fetch)(
      new URL(path, managed.endpoint),
      {
        method,
        headers: {
          ...managedHeaders({ token: managed.token, serverKey: key }),
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (response.status !== 200) return null;
    const answer = (await response.json()) as unknown;
    return answer && typeof answer === "object"
      ? (answer as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** A lesson row from the agent, or nothing when it is not one. */
function lessonOf(row: unknown): Flagged | null {
  if (!row || typeof row !== "object") return null;
  const raw = row as Record<string, unknown>;
  if (
    typeof raw.code !== "string" ||
    !CODE.test(raw.code) ||
    typeof raw.member !== "string" ||
    !MEMBER.test(raw.member) ||
    typeof raw.lesson !== "string" ||
    typeof raw.days !== "number"
  )
    return null;
  return {
    code: raw.code,
    member: raw.member,
    // Whole: the person sees exactly what the member reads (the agent limits the length).
    lesson: raw.lesson,
    days: raw.days,
    appliedAt: typeof raw.applied_at === "string" ? raw.applied_at : null,
    thread: typeof raw.thread === "string" ? raw.thread : null,
    status: typeof raw.status === "string" ? raw.status : "",
    recorded: raw.recorded === true,
  };
}

const textHash = (text: string) =>
  createHash("sha256").update(text, "utf8").digest("hex");

/**
 * What the agent says one lesson is now. `alone`: it was applied without approval. `null`: there is no such
 * lesson. `undefined`: it cannot be read, so nothing may be claimed about it.
 */
async function stateOf(reach: LearningReach, code: string) {
  const answer = await agent(reach, "GET", `/learning/lessons/${code}`);
  if (!answer || !("lesson" in answer)) return undefined;
  const raw = answer.lesson as Record<string, unknown> | null;
  if (!raw) return null;
  return {
    status: String(raw.status),
    alone: raw.alone === true,
    hash: typeof raw.lesson === "string" ? textHash(raw.lesson) : undefined,
  };
}

/** The codes of the waiting changes that the agent withdrew with a lesson (`withdrawn` in its answer). */
const withdrawnOf = (removed: unknown): string[] => {
  const list = (removed as { withdrawn?: unknown } | null | undefined)
    ?.withdrawn;
  return Array.isArray(list)
    ? list.filter(
        (code): code is string => typeof code === "string" && CODE.test(code),
      )
    : [];
};

const lessonsOf = (list: unknown) =>
  (Array.isArray(list) ? list : []).flatMap((row) => lessonOf(row) ?? []);

const modeOf = (value: unknown): LearningMode | null =>
  LEARNING_MODES.find((mode) => mode === value) ?? null;

/** D454: the setting as the server's own code reads it, or null when it cannot be read (router off, no answer). */
export async function learningMode(
  reach: LearningReach,
): Promise<LearningMode | null> {
  return modeOf((await agent(reach, "GET", "/learning"))?.mode);
}

/** One audit line. For a change that only narrows, a failure is logged and the change goes ahead. */
async function record(
  audit: AuditSink | undefined,
  narrows: boolean,
  event: Parameters<AuditSink["record"]>[0],
) {
  try {
    if (!audit) throw new Error("this installation keeps no audit trail");
    await audit.record(event);
  } catch (error) {
    if (!narrows) throw error;
    console.warn(
      `[lessons] the audit line for ${event.targetId} (${String(event.payload.change)}) was not written:`,
      error instanceof Error ? error.message : error,
    );
  }
}

export function createLearningSettingRoutes(options: {
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>;
  reach: LearningReach;
  pairing?: PairingGate;
  audit?: AuditSink;
  singleUserWithoutSecret?: boolean;
}) {
  const { reach, audit } = options;
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", options.requireUser);
  const noStore = { "Cache-Control": "no-store" };
  const unreachable = {
    error: "FreeDuet could not reach the service that keeps this setting.",
    code: "unreachable",
  };

  routes.get("/", async (context) => {
    const denied = requireAdmin(context);
    if (denied) return denied;
    // D444: no agent-freeduet on this installation, so the app draws no section (starting again would not help).
    if (!routerOn(reach.environment ?? process.env))
      return context.json({ reason: "off" }, 200, noStore);
    const state = await agent(reach, "GET", "/learning");
    const mode = modeOf(state?.mode);
    if (!state || !mode) return context.json(unreachable, 502, noStore);
    return context.json(
      {
        mode,
        capPerDay: Number(state.capPerDay),
        appliedToday: Number(state.appliedToday),
        applied: lessonsOf(state.applied).map(
          ({ thread: _, status: __, recorded: ___, ...lesson }) => lesson,
        ),
        canChange: await atTheComputer(
          context.env,
          context.req.raw,
          options.pairing,
          context.var.actor.id,
        ),
        canApply: !options.singleUserWithoutSecret,
      },
      200,
      noStore,
    );
  });

  routes.put("/", async (context) => {
    const denied = requireAdmin(context);
    if (denied) return denied;
    if (
      !(await atTheComputer(
        context.env,
        context.req.raw,
        options.pairing,
        context.var.actor.id,
      ))
    )
      return context.json(
        { error: "Change this at the computer FreeDuet runs on." },
        403,
      );
    let sent: Partial<Record<"mode" | "confirm", unknown>> = {};
    try {
      sent = Object(await context.req.json());
    } catch {
      // Not JSON: there is no mode in it.
    }
    const mode = modeOf(sent.mode);
    if (!mode)
      return context.json({ error: "Choose off, propose or apply." }, 400);
    // Turning it on needs the trail first; narrowing goes ahead without it.
    if (mode === "apply") {
      if (!audit)
        return context.json(
          { error: "This installation keeps no audit trail." },
          503,
        );
      if (options.singleUserWithoutSecret)
        return context.json(
          {
            error:
              "This installation cannot tell you apart from a member's computer, so lessons cannot be applied alone here.",
          },
          403,
        );
      if (sent.confirm !== true)
        return context.json(
          {
            error:
              "Confirm that lessons may take effect before anyone reads them.",
          },
          400,
        );
    }
    const line = (change: string, more: Record<string, string> = {}) =>
      record(audit, mode !== "apply", {
        eventType: "configuration.changed",
        targetType: "lesson_learning",
        targetId: "mode",
        actorUserId: context.var.actor.id,
        payload: { change, newValue: mode, ...more },
      });
    await line("learning_mode_change_requested");
    const answer = await agent(reach, "PUT", "/learning", { mode });
    let current = modeOf(answer?.mode);
    // A lost answer is not a no: ask what the setting is now.
    if (current !== mode)
      current = modeOf((await agent(reach, "GET", "/learning"))?.mode);
    if (current !== mode) {
      if (current)
        await line("learning_mode_change_unconfirmed", {
          currentValue: current,
        });
      return context.json(unreachable, 502, noStore);
    }
    await line("learning_mode_changed");
    return context.json({ mode }, 200, noStore);
  });

  routes.delete("/lessons/:code", async (context) => {
    const denied = requireAdmin(context);
    if (denied) return denied;
    const code = context.req.param("code");
    if (!CODE.test(code))
      return context.json({ error: "There is no such lesson." }, 404);
    const missing = () =>
      context.json({ error: "There is no such lesson." }, 404);
    const before = await stateOf(reach, code);
    if (before === undefined) return context.json(unreachable, 502, noStore);
    if (!before?.alone || before.status !== "active") return missing();
    // Switching a lesson off only narrows: a trail that cannot be written does not keep it on.
    const line = (change: string, more: Record<string, string> = {}) =>
      record(audit, true, {
        eventType: "configuration.changed",
        targetType: "lesson_learning",
        targetId: code,
        actorUserId: context.var.actor.id,
        payload: {
          change,
          ...(before.hash ? { lessonSha256: before.hash } : {}),
          ...more,
        },
      });
    await line("lesson_switch_off_requested");
    const answer = await agent(reach, "DELETE", `/learning/lessons/${code}`);
    const after = answer?.removed ? null : await stateOf(reach, code);
    if (!answer?.removed && after?.status !== "removed") {
      if (after) await line("lesson_not_switched_off");
      return context.json(unreachable, 502, noStore);
    }
    // D450: a change that waited to replace this lesson is withdrawn with it, and both are told. A lost
    // answer carries no codes, so then none is named.
    const withdrawn = withdrawnOf(answer?.removed);
    await line(
      "lesson_switched_off",
      withdrawn.length ? { withdrawn: withdrawn.join(", ") } : {},
    );
    return context.json(
      { code, ...(withdrawn.length ? { withdrawn } : {}) },
      200,
      noStore,
    );
  });

  return routes;
}

/** Writes the fixed line into the conversation where the lesson was proposed, when that thread is kept here. */
export function createLessonNotice(database: Database) {
  return async (lesson: {
    code: string;
    member: string;
    days: number;
    thread: string | null;
  }): Promise<void> => {
    if (!lesson.thread) return;
    const [thread] = await rowsOf<{ user_id: string }>(
      database,
      sql`select user_id from freeduet_threads where thread_id = ${lesson.thread}`,
    );
    if (!thread) return;
    const [known] = await rowsOf<{ name: string }>(
      database,
      sql`select name from agents where id = ${lesson.member}`,
    );
    const chosen = await readLanguageChoice(database, thread.user_id).catch(
      () => null,
    );
    let language = chosen ? { code: chosen, name: englishName(chosen) } : null;
    if (!language) {
      try {
        language = personLanguageFrom();
      } catch {
        language = null;
      }
    }
    const runId = `lesson-applied:${lesson.code}`;
    const messageId = `${runId}:message`;
    const events = storedEvents([
      { type: EventType.RUN_STARTED, threadId: lesson.thread, runId },
      { type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" },
      {
        type: EventType.TEXT_MESSAGE_CONTENT,
        messageId,
        delta: personText("lesson.appliedAlone", language, {
          name: known?.name ?? lesson.member,
          code: lesson.code,
          days: lesson.days,
        }),
      },
      { type: EventType.TEXT_MESSAGE_END, messageId },
      { type: EventType.RUN_FINISHED, threadId: lesson.thread, runId },
    ] as BaseEvent[]);
    const parent = await latestRunId(database, lesson.thread);
    const inserted = await rowsOf<{ run_id: string }>(
      database,
      sql`insert into freeduet_thread_runs
            (thread_id, run_id, parent_run_id, agent_id, status, events, runner_id, finished_at)
          values
            (${lesson.thread}, ${runId}, ${parent}, null, 'finished',
             ${JSON.stringify(events)}::text::jsonb, 'lesson-notice', now())
          on conflict (run_id) do nothing
          returning run_id`,
    );
    if (inserted.length > 0) await touchThread(database, lesson.thread);
  };
}

/**
 * One pass: ask for what the rule allows, each after its request line, then record and tell what really took
 * effect. A lesson whose request line cannot be written is not activated. Returns the codes now in effect that
 * were recorded in this pass. Two API processes may write the same true line twice, never a false one.
 */
export async function applyFlaggedLessons(deps: {
  reach: LearningReach;
  audit: AuditSink;
  /** Absent where this server keeps no conversations (Intelligence on): the lesson is only recorded. */
  notify?: ReturnType<typeof createLessonNotice>;
}): Promise<string[]> {
  const line = (change: string, lesson: Flagged) =>
    deps.audit.record({
      eventType: "configuration.changed",
      targetType: "lesson_learning",
      targetId: lesson.code,
      initiator: { kind: "deployment" },
      payload: {
        change,
        member: lesson.member,
        days: lesson.days,
        lessonSha256: textHash(lesson.lesson),
      },
    });
  const flagged = await agent(deps.reach, "GET", "/learning/candidates");
  for (const lesson of lessonsOf(flagged?.candidates)) {
    await line("lesson_apply_requested", lesson);
    const result = await agent(
      deps.reach,
      "POST",
      `/learning/lessons/${lesson.code}/apply`,
    );
    if (result?.applied) continue;
    const now = await stateOf(deps.reach, lesson.code);
    if (now === undefined || now?.alone) continue;
    // With no answer the request may still be on its way, so it is only said to be unconfirmed.
    await line(
      result ? "lesson_not_applied" : "lesson_apply_unconfirmed",
      lesson,
    );
  }

  const done: string[] = [];
  const listed = await agent(deps.reach, "GET", "/learning/candidates");
  for (const lesson of lessonsOf(listed?.unreported)) {
    // The line is written once; a notice that keeps failing is retried without writing it again.
    if (!lesson.recorded) {
      await line("lesson_applied_without_approval", lesson);
      await agent(
        deps.reach,
        "POST",
        `/learning/lessons/${lesson.code}/reported`,
      );
      done.push(lesson.code);
    }
    if (lesson.status !== "active") continue;
    try {
      await deps.notify?.(lesson);
    } catch (error) {
      if (!warnedNotice.has(lesson.code)) {
        warnedNotice.add(lesson.code);
        console.warn(
          "[lesson-notice] the line could not be written:",
          error instanceof Error ? error.message : error,
        );
      }
      continue;
    }
    await agent(deps.reach, "POST", `/learning/lessons/${lesson.code}/told`);
  }
  return done;
}
