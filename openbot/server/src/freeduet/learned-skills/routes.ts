/**
 * D451: `/api/freeduet/learned-skills`, the person's own routes over their learned skills
 * (docs/design/lessons-to-skills.md 4.3 to 4.7). This is the only way a version becomes active.
 *
 *   GET    /                 the person's skills, the setting, and whether this request may change anything
 *   GET    /for/:agentId      this person's active skills for that member or the team, for its `/` menu (D455)
 *   PUT    /setting          { enabled, confirm? }: "Let me approve a skill that did not pass"; on needs confirm
 *   POST   /:id/approve      { versionId, fingerprint, stamp }: the text and the verdict that were on screen
 *   POST   /:id/refuse       { versionId }
 *   POST   /:id/switch-off
 *   POST   /:id/rollback     { versionId, fingerprint }
 *   POST   /:id/recheck      { versionId }: ask the second model again about a version that got no answer
 *   DELETE /:id              the skill, its versions and quotes
 *
 * WHO. The person's session, and only their own skills (another person's answers 404). A member's token, a tool, a
 * routine, a trigger, a task and a hand-off have no session. A remote session is refused on the whole family, reading
 * included (auth/remote-limits.ts). Every change also needs the person at the computer (`at-the-computer.ts`), so a
 * paired browser that comes through a tunnel changes nothing. Approving, rolling back and switching the setting on are
 * also refused where FreeDuet cannot tell the person from a member's computer (single-user mode with no installation
 * secret, D62). Words in a chat activate nothing: no code reads them.
 *
 * THE TRAIL. No line holds a skill's text or a quote. What activates or widens (approve, rollback, the setting on)
 * writes its request line first and does nothing without it. What only narrows goes ahead when its line cannot be
 * written, and the failure is logged.
 */
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import type { AuditSink } from "../../audit";
import type { AppVariables } from "../../auth/guards";
import type { PairingGate } from "../../auth/install-secret";
import type { Database } from "../../db/client";
import { atTheComputer } from "../at-the-computer";
import { type ActionRefusal, type LearnedSkills, verdictStamp } from "./store";
import { activeSkills, someoneElses } from "./use";
import { skillsFor } from "./view";

const ID = z.string().min(1).max(100);
const activation = z.strictObject({
  versionId: ID,
  fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
});
const approval = activation.extend({
  stamp: z.string().regex(/^[0-9a-f]{64}$/),
});
const one = z.strictObject({ versionId: ID });
const setting = z.strictObject({
  enabled: z.boolean(),
  confirm: z.boolean().optional(),
});

/** The answer of each refusal. The app says it in the person's language from `code`. */
const REFUSALS: Record<ActionRefusal, readonly [403 | 404 | 409, string]> = {
  no_skill: [404, "There is no such skill."],
  no_version: [404, "There is no such version of this skill."],
  state: [409, "This skill has changed. Read it again."],
  fingerprint: [
    409,
    "The text you read is not the text of this version. Read it again.",
  ],
  verdict: [
    409,
    "The check of this version changed after you read it. Read it again. Nothing was activated.",
  ],
  stale: [
    409,
    "The approved text changed after this version was checked. It has to be checked again. Nothing was activated.",
  ],
  setting_off: [
    403,
    "This skill did not pass the check. To approve it, first switch on “Let me approve a skill that did not pass”.",
  ],
};

export function createLearnedSkillRoutes(options: {
  database: Database;
  store: LearnedSkills;
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>;
  pairing?: PairingGate;
  audit?: AuditSink;
  singleUserWithoutSecret?: boolean;
}) {
  const { database, store, audit } = options;
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", options.requireUser);
  const noStore = { "Cache-Control": "no-store" };
  /** Versions being checked in this process, so that one press asks the second model once. */
  const checking = new Set<string>();

  const here = (context: {
    env: unknown;
    req: { raw: Request };
    var: AppVariables;
  }) =>
    atTheComputer(
      context.env,
      context.req.raw,
      options.pairing,
      context.var.actor.id,
    );
  const AWAY = {
    error: "Change this at the computer FreeDuet runs on.",
    code: "away",
  };
  const NO_SECRET = {
    error:
      "This installation cannot tell you apart from a member's computer, so nothing can be activated here.",
    code: "no_secret",
  };
  const NO_TRAIL = {
    error:
      "The audit line could not be written, so nothing was changed. Try again.",
    code: "no_audit",
  };
  const INVALID = { error: "Supply a valid request.", code: "invalid" };
  const bodyOf = async <T>(
    context: { req: { json: () => Promise<unknown> } },
    schema: z.ZodType<T>,
  ): Promise<T | null> => {
    const parsed = schema.safeParse(
      await context.req.json().catch(() => undefined),
    );
    return parsed.success ? parsed.data : null;
  };

  /** One audit line: false when it was not written. Never the skill's text or a quote. */
  async function line(
    actorId: string,
    targetId: string,
    change: string,
    more: Record<string, string | number> = {},
  ): Promise<boolean> {
    try {
      if (!audit) return false;
      await audit.record({
        eventType: "configuration.changed",
        targetType: "learned_skill",
        targetId,
        actorUserId: actorId,
        payload: { change, ...more },
      });
      return true;
    } catch (error) {
      console.warn(
        `[learned skills] the audit line for ${targetId} (${change}) was not written:`,
        error instanceof Error ? error.message : error,
      );
      return false;
    }
  }

  routes.get("/", async (context) => {
    const actorId = context.var.actor.id;
    const canChange = await here(context);
    const canActivate = canChange && !options.singleUserWithoutSecret;
    const skills = await skillsFor(database, store, actorId, canActivate);
    return context.json(
      {
        skills: skills.map((skill) => ({
          ...skill,
          checking: skill.waitingId !== null && checking.has(skill.waitingId),
        })),
        approveFailed: await store.approveFailed(actorId),
        canChange,
        canActivate,
      },
      200,
      noStore,
    );
  });

  // D455: the `/` menu of a direct chat. Own skills only, so nothing about the member or another person is told. On
  // another person's member no team skill, as on a handed-over task.
  routes.get("/for/:agentId", async (context) => {
    const actorId = context.var.actor.id;
    const agentId = context.req.param("agentId");
    const skills = await activeSkills(
      database,
      actorId,
      agentId,
      await someoneElses(database, agentId, actorId),
    );
    return context.json(
      {
        skills: skills.map(({ slug, title, summary, instructions }) => ({
          slug,
          title,
          summary,
          instructions,
        })),
      },
      200,
      noStore,
    );
  });

  routes.put("/setting", async (context) => {
    const actorId = context.var.actor.id;
    if (!(await here(context))) return context.json(AWAY, 403);
    const input = await bodyOf(context, setting);
    if (!input) return context.json(INVALID, 400);
    const target = "approve_failed_setting";
    if (input.enabled) {
      if (options.singleUserWithoutSecret) return context.json(NO_SECRET, 403);
      if (input.confirm !== true)
        return context.json(
          {
            error:
              "Confirm that you may approve skills that did not pass the check.",
            code: "confirm",
          },
          400,
        );
      if (!(await line(actorId, target, "approve_failed_skills_on")))
        return context.json(NO_TRAIL, 503);
      await store.setApproveFailed(actorId, true);
    } else {
      await store.setApproveFailed(actorId, false);
      await line(actorId, target, "approve_failed_skills_off");
    }
    return context.json({ approveFailed: input.enabled }, 200, noStore);
  });

  routes.post("/:id/approve", async (context) => {
    const actorId = context.var.actor.id;
    const skillId = context.req.param("id");
    if (!(await here(context))) return context.json(AWAY, 403);
    if (options.singleUserWithoutSecret) return context.json(NO_SECRET, 403);
    const input = await bodyOf(context, approval);
    if (!input) return context.json(INVALID, 400);
    const refuse = (reason: ActionRefusal) => {
      const [status, error] = REFUSALS[reason];
      return context.json({ error, code: reason }, status);
    };
    // Read once before the trail, to say there whether this is a use of the setting. The store reads it all again.
    const before = await store.version(actorId, skillId, input.versionId);
    if (!before) return refuse("no_version");
    // Nothing to ask for: no request line. The store decides again, with the row locked.
    if (before.state !== "proposed" && before.state !== "did_not_pass")
      return refuse("state");
    // So the override below is only ever for a version the person saw as not passed.
    if (verdictStamp(before) !== input.stamp) return refuse("verdict");
    const override = before.state === "did_not_pass";
    const more = {
      versionId: before.id,
      version: before.number,
      ...(override ? { didNotPass: "approved with the person's setting" } : {}),
    };
    if (override && !(await store.approveFailed(actorId)))
      return refuse("setting_off");
    if (
      !(await line(actorId, skillId, "learned_skill_approval_requested", more))
    )
      return context.json(NO_TRAIL, 503);
    const done = await store.approve(actorId, skillId, { ...input, override });
    if (!done.ok) return refuse(done.reason);
    await line(actorId, skillId, "learned_skill_approved", more);
    return context.json({ number: done.number }, 200, noStore);
  });

  routes.post("/:id/rollback", async (context) => {
    const actorId = context.var.actor.id;
    const skillId = context.req.param("id");
    if (!(await here(context))) return context.json(AWAY, 403);
    if (options.singleUserWithoutSecret) return context.json(NO_SECRET, 403);
    const input = await bodyOf(context, activation);
    if (!input) return context.json(INVALID, 400);
    const refuse = (reason: ActionRefusal) => {
      const [status, error] = REFUSALS[reason];
      return context.json({ error, code: reason }, status);
    };
    const before = await store.version(actorId, skillId, input.versionId);
    if (!before) return refuse("no_version");
    if (before.state !== "superseded") return refuse("state");
    const more = {
      versionId: before.id,
      version: before.number,
      // Its earlier approval was a use of the setting.
      ...(before.reason !== null && before.score !== null
        ? { didNotPass: "approved before with the person's setting" }
        : {}),
    };
    if (
      !(await line(actorId, skillId, "learned_skill_rollback_requested", more))
    )
      return context.json(NO_TRAIL, 503);
    const done = await store.rollback(actorId, skillId, input);
    if (!done.ok) return refuse(done.reason);
    await line(actorId, skillId, "learned_skill_rolled_back", more);
    return context.json({ number: done.number }, 200, noStore);
  });

  routes.post("/:id/refuse", async (context) => {
    const actorId = context.var.actor.id;
    const skillId = context.req.param("id");
    if (!(await here(context))) return context.json(AWAY, 403);
    const input = await bodyOf(context, one);
    if (!input) return context.json(INVALID, 400);
    const done = await store.refuse(actorId, skillId, input.versionId);
    if (!done.ok) {
      const [status, error] = REFUSALS[done.reason];
      return context.json({ error, code: done.reason }, status);
    }
    await line(actorId, skillId, "learned_skill_refused", {
      versionId: input.versionId,
      version: done.number,
    });
    return context.json({ number: done.number }, 200, noStore);
  });

  routes.post("/:id/switch-off", async (context) => {
    const actorId = context.var.actor.id;
    const skillId = context.req.param("id");
    if (!(await here(context))) return context.json(AWAY, 403);
    const done = await store.switchOff(actorId, skillId);
    if (!done.ok) {
      const [status, error] = REFUSALS[done.reason];
      return context.json({ error, code: done.reason }, status);
    }
    await line(actorId, skillId, "learned_skill_switched_off", {
      version: done.number,
    });
    return context.json({ number: done.number }, 200, noStore);
  });

  routes.post("/:id/recheck", async (context) => {
    const actorId = context.var.actor.id;
    const skillId = context.req.param("id");
    if (!(await here(context))) return context.json(AWAY, 403);
    const input = await bodyOf(context, one);
    if (!input) return context.json(INVALID, 400);
    const refuse = (reason: ActionRefusal) => {
      const [status, error] = REFUSALS[reason];
      return context.json({ error, code: reason }, status);
    };
    const { versionId } = input;
    if (!(await store.version(actorId, skillId, versionId)))
      return refuse("no_version");
    // A verdict made against another text than the approved one is dropped here too.
    if ((await store.reopen(actorId, versionId)) !== "not_checked")
      return refuse("state");
    if (!checking.has(versionId)) {
      checking.add(versionId);
      await line(actorId, skillId, "learned_skill_check_requested", {
        versionId,
      });
      // Not awaited: the check takes minutes, longer than a request is held. The list says when it is done.
      void store
        .check(actorId, versionId)
        .catch((error) =>
          console.warn(
            "[learned skills] a check failed:",
            error instanceof Error ? error.message : error,
          ),
        )
        .finally(() => checking.delete(versionId));
    }
    return context.json({ checking: true }, 202, noStore);
  });

  routes.delete("/:id", async (context) => {
    const actorId = context.var.actor.id;
    const skillId = context.req.param("id");
    if (!(await here(context))) return context.json(AWAY, 403);
    if (!(await store.remove(actorId, skillId))) {
      const [status, error] = REFUSALS.no_skill;
      return context.json({ error, code: "no_skill" }, status);
    }
    await line(actorId, skillId, "learned_skill_deleted");
    return context.json({ deleted: 1 }, 200, noStore);
  });

  return routes;
}
