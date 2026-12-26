/**
 * Switch 9 of "The person decides" (D435): whether members learn from their mistakes off, with proposals
 * only (the default), or with lessons applied alone. The files live with agent-freeduet (its data folder);
 * this module is the server's side: the person's routes at `/api/freeduet/learning`, and the pass that
 * records and then activates each lesson the rule allows.
 *
 *   GET    /                the setting, the cap, and the lessons applied alone (administrators)
 *   PUT    /                { mode, confirm? }: an administrator at the computer; "apply" needs confirm
 *   DELETE /lessons/:code   the one action that switches off a lesson applied alone (administrators)
 *
 * WHO. These take the person's session and are refused to a remote session (auth/remote-limits.ts). No tool of
 * a member, no routine and no hand-off reaches them, and agent-freeduet's own routes need the server's token.
 * "apply" is also refused where FreeDuet cannot tell the person from a member's computer (single-user mode
 * with no installation secret, D62).
 *
 * THE PASS. agent-freeduet only FLAGS a lesson. This server writes the audit line first and asks for the
 * activation after, so no lesson is in effect without its line. It then writes one fixed line into the
 * conversation where the lesson was proposed. Neither line holds the lesson's text.
 */
import type { BaseEvent } from "@ag-ui/client";
import { EventType } from "@ag-ui/client";
import { sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import type { AuditSink } from "../audit";
import { type AppVariables, requireAdmin } from "../auth/guards";
import type { PairingGate } from "../auth/install-secret";
import type { ManagedAgentConfig } from "../config";
import type { Database } from "../db/client";
import { atTheComputer } from "./at-the-computer";
import { englishName, personLanguageFrom, personText } from "./person-language";
import { readLanguageChoice } from "./person-language-choice";
import { storedEvents } from "./threads/events";
import { latestRunId, rowsOf, touchThread } from "./threads/runs";

export const LEARNING_MODES = ["off", "propose", "apply"] as const;
export type LearningMode = (typeof LEARNING_MODES)[number];

const CODE = /^L-[A-Z0-9]{4}$/;
const MEMBER = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const TIMEOUT_MS = 5_000;

export type LearningReach = {
  managedAgent: ManagedAgentConfig | undefined;
  /** Injected by tests only. */
  fetch?: typeof fetch;
};

export type AppliedLesson = {
  code: string;
  member: string;
  lesson: string;
  days: number;
  appliedAt: string | null;
};

type Flagged = AppliedLesson & { thread: string | null };

/** One call to agent-freeduet; null when it cannot be had, for whatever reason. */
async function agent(
  reach: LearningReach,
  method: string,
  path: string,
  body?: unknown,
): Promise<Record<string, unknown> | null> {
  const managed = reach.managedAgent;
  if (!managed?.endpoint || !managed.token) return null;
  try {
    const response = await (reach.fetch ?? fetch)(
      new URL(path, managed.endpoint),
      {
        method,
        headers: {
          "x-openbot-agent-token": managed.token,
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
    lesson: raw.lesson.slice(0, 300),
    days: raw.days,
    appliedAt: typeof raw.applied_at === "string" ? raw.applied_at : null,
    thread: typeof raw.thread === "string" ? raw.thread : null,
  };
}

const lessonsOf = (list: unknown) =>
  (Array.isArray(list) ? list : []).flatMap((row) => lessonOf(row) ?? []);

const modeOf = (value: unknown): LearningMode | null =>
  LEARNING_MODES.find((mode) => mode === value) ?? null;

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
    const state = await agent(reach, "GET", "/learning");
    const mode = modeOf(state?.mode);
    if (!state || !mode) return context.json(unreachable, 502, noStore);
    return context.json(
      {
        mode,
        capPerDay: Number(state.capPerDay),
        appliedToday: Number(state.appliedToday),
        applied: lessonsOf(state.applied).map(
          ({ thread: _, ...lesson }) => lesson,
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
    if (!audit)
      return context.json(
        { error: "This installation keeps no audit trail." },
        503,
      );
    let sent: { mode?: unknown; confirm?: unknown } | null = null;
    try {
      sent = (await context.req.json()) as typeof sent;
    } catch {
      // Not JSON: there is no mode in it.
    }
    const mode = modeOf(sent?.mode);
    if (!mode)
      return context.json({ error: "Choose off, propose or apply." }, 400);
    if (mode === "apply") {
      if (options.singleUserWithoutSecret)
        return context.json(
          {
            error:
              "This installation cannot tell you apart from a member's computer, so lessons cannot be applied alone here.",
          },
          403,
        );
      if (sent?.confirm !== true)
        return context.json(
          {
            error:
              "Confirm that lessons may take effect before anyone reads them.",
          },
          400,
        );
    }
    const answer = await agent(reach, "PUT", "/learning", { mode });
    if (modeOf(answer?.mode) !== mode)
      return context.json(unreachable, 502, noStore);
    await audit.record({
      eventType: "configuration.changed",
      targetType: "lesson_learning",
      targetId: "mode",
      actorUserId: context.var.actor.id,
      payload: { change: "learning_mode_changed", newValue: mode },
    });
    return context.json({ mode }, 200, noStore);
  });

  routes.delete("/lessons/:code", async (context) => {
    const denied = requireAdmin(context);
    if (denied) return denied;
    if (!audit)
      return context.json(
        { error: "This installation keeps no audit trail." },
        503,
      );
    const code = context.req.param("code");
    if (!CODE.test(code))
      return context.json({ error: "There is no such lesson." }, 404);
    const answer = await agent(reach, "DELETE", `/learning/lessons/${code}`);
    if (!answer) return context.json(unreachable, 502, noStore);
    if (!answer.removed)
      return context.json({ error: "There is no such lesson." }, 404);
    await audit.record({
      eventType: "configuration.changed",
      targetType: "lesson_learning",
      targetId: code,
      actorUserId: context.var.actor.id,
      payload: { change: "lesson_switched_off" },
    });
    return context.json({ code }, 200, noStore);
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
 * One pass: record, then activate, then tell. A lesson whose audit line cannot be written is not activated;
 * a line that cannot be followed by an activation says so in a second one. Returns the codes now in effect.
 */
export async function applyFlaggedLessons(deps: {
  reach: LearningReach;
  audit: AuditSink;
  notify: ReturnType<typeof createLessonNotice>;
}): Promise<string[]> {
  const answer = await agent(deps.reach, "GET", "/learning/candidates");
  const done: string[] = [];
  for (const lesson of lessonsOf(answer?.candidates)) {
    const line = (change: string) =>
      deps.audit.record({
        eventType: "configuration.changed",
        targetType: "lesson_learning",
        targetId: lesson.code,
        initiator: { kind: "deployment" },
        payload: { change, member: lesson.member, days: lesson.days },
      });
    await line("lesson_applied_without_approval");
    const result = await agent(
      deps.reach,
      "POST",
      `/learning/lessons/${lesson.code}/apply`,
    );
    if (!result?.applied) {
      await line("lesson_not_applied");
      continue;
    }
    done.push(lesson.code);
    await deps.notify(lesson).catch((error) => {
      console.warn(
        "[lesson-notice] the line could not be written:",
        error instanceof Error ? error.message : error,
      );
    });
  }
  return done;
}
