/**
 * "Act without asking" for ONE routine or ONE event trigger (D408, docs/design/routine-autonomy.md). An
 * optional setting the person gives a routine (or a responsibility's trigger run), and that run then writes
 * with no approval card for the tools the person picked, up to a limit per run. Off by default: off is the
 * absence of an entry. It lifts exactly one thing, D35 case 1 (`freeduet/always-ask.ts`), for the tools
 * on the list. Nothing else.
 *
 * WHAT IT NEVER LIFTS. Setting up, changing or deleting a routine or a trigger (D35 case 2), a setting
 * changed from chat (case 3), a write in a remote session's run (case 4), a program on the person's
 * computer (D60), a payment, a purchase, a credential or a security setting (the safety floor), a deletion
 * or archive, a rule of the team that asks or hands off, a standing rule, a change to a mailbox, and any
 * run that is a hop another member received from a routine: the receiving member's writes still ask.
 *
 * WHERE IT IS KEPT. `users.preferences.freeduetRoutineAutonomy`, a map from `routine:<id>` or
 * `responsibility:<id>` to `{ since, tools, limit }`. The routine's own row has no settings field, so the
 * least invasive place is the same one Full access uses: no table, no migration, and a deleted person
 * takes it with them. Nothing else reads or writes that key: the generic preferences route is a strict
 * object that refuses it. A stored entry this build cannot read (a tool list that is not a list of
 * strings, a limit that is not a whole number from 1 to 100) is off for that routine and for no other.
 *
 * WHO CAN CHANGE IT. Only `set`, and the only caller of `set` is the route in `routine-autonomy-routes.ts`,
 * behind the person's own session. No member tool, routine, hand-off, skill, connector or Settings-in-chat
 * tool reaches it, and `routine-autonomy.integration.test.ts` reads the source to hold that.
 *
 * WHO DECIDES AT THE GATE. `grant` is asked by the approval gate (`approvals/service.ts`) with facts the
 * server holds: the owner of the action, the run's initiator and its run id from the signed approval
 * context, and the tool the call resolved to. Never a word of the model. The entry is read from the
 * acting person's own preferences, so another person's setting, or another routine's, does not apply.
 *
 * THE LIMIT. Writes let through for one run are counted by the run's id: from the audit trail
 * (`approval.evaluated` rows whose outcome is `routine_autonomy`) and from a reservation held in this
 * process, so two calls made at once in one run cannot both take the last place. A write over the limit
 * asks, as it does with the switch off.
 */
import { and, eq, sql } from "drizzle-orm";
import { ApprovalRefusedError } from "../approvals/types";
import { type AuditStore, recordAuditEvent } from "../audit";
import type { Database } from "../db/client";
import { auditEvents, users } from "../db/schema";

export const ROUTINE_AUTONOMY_PREFERENCE = "freeduetRoutineAutonomy";
/** `outcome.source` of the `approval.evaluated` row a write let through by this setting leaves. */
export const ROUTINE_AUTONOMY_SOURCE = "routine_autonomy";
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;
const MAX_TOOLS = 50;
const MAX_ID = 200;
const MAX_ENTRIES = 200;
/** How many runs the in-process reservation remembers before it forgets the oldest. */
const MAX_RESERVED_RUNS = 2000;

export type AutomationKind = "routine" | "responsibility";
export type RoutineAutonomyEntry = {
  since: string;
  /** Exact tool refs the run may write with, no wildcard. Nothing picked is nothing lifted. */
  tools: string[];
  /** Most writes let through in one run. */
  limit: number;
};
export type RoutineAutonomySetting = Record<string, RoutineAutonomyEntry>;

export type RoutineAutonomy = ReturnType<typeof createRoutineAutonomy>;

/** The key of one routine or one trigger's run in the stored map. */
export const keyOf = (kind: AutomationKind, id: string) => `${kind}:${id}`;

/** A stored value read strictly: only well-formed entries count, anything else is off. No prototype. */
export function parseSetting(value: unknown): RoutineAutonomySetting {
  const setting: RoutineAutonomySetting = Object.create(null);
  if (!value || typeof value !== "object" || Array.isArray(value))
    return setting;
  for (const [key, entry] of Object.entries(value)) {
    if (!/^(routine|responsibility):./.test(key)) continue;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const { since, tools, limit } = entry as {
      since?: unknown;
      tools?: unknown;
      limit?: unknown;
    };
    if (typeof since !== "string") continue;
    if (
      !Array.isArray(tools) ||
      tools.length > MAX_TOOLS ||
      !tools.every((tool) => typeof tool === "string" && tool.length > 0)
    )
      continue;
    if (
      typeof limit !== "number" ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > MAX_LIMIT
    )
      continue;
    setting[key] = { since, tools: [...tools], limit };
  }
  return setting;
}

export function createRoutineAutonomy(deps: {
  database: Database;
  /** Whether this routine or responsibility is this person's. Asked only when turning it on. */
  owns: (userId: string, kind: AutomationKind, id: string) => Promise<boolean>;
  /**
   * The tools this member holds, for the picker: only for a member that is this person's. Absent, the
   * picker is empty and nothing can be picked.
   */
  toolsOf?: (
    userId: string,
    botId: string,
  ) => Promise<{ ref: string; name: string; description: string }[]>;
  audit?: AuditStore;
}) {
  const { database } = deps;
  /** Writes let through so far in a run, held here so two calls at once cannot both take the last place. */
  const reserved = new Map<string, number>();

  async function list(userId: string): Promise<RoutineAutonomySetting> {
    const [row] = await database
      .select({
        setting: sql<unknown>`${users.preferences} -> ${ROUTINE_AUTONOMY_PREFERENCE}`,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return parseSetting(row?.setting);
  }

  async function usedInRun(userId: string, runId: string): Promise<number> {
    const [row] = await database
      .select({ count: sql<number>`count(*)::int` })
      .from(auditEvents)
      .where(
        and(
          eq(auditEvents.actorUserId, userId),
          eq(auditEvents.eventType, "approval.evaluated"),
          sql`${auditEvents.payload} -> 'outcome' ->> 'source' = ${ROUTINE_AUTONOMY_SOURCE}`,
          sql`${auditEvents.payload} -> 'outcome' -> 'routineAutonomy' ->> 'runId' = ${runId}`,
        ),
      );
    return row?.count ?? 0;
  }

  return {
    list,

    /** What the person can pick from for one member (the member's granted tools). */
    async tools(userId: string, botId: string) {
      return (await deps.toolsOf?.(userId, botId)) ?? [];
    },

    /**
     * Whether this write may go without a card, and if so the place it took in the run. Undefined is
     * "no": the gate goes on exactly as it did before. The caller has already checked that the only
     * reason to ask is D35 case 1 (`liftableUnattended` in `always-ask.ts`).
     */
    async grant(input: {
      actorId: string;
      kind: AutomationKind;
      id: string;
      toolRef: string;
      runId: string;
    }): Promise<
      { limit: number; used: number; release: () => void } | undefined
    > {
      if (!input.runId) return undefined;
      const entry = (await list(input.actorId))[keyOf(input.kind, input.id)];
      if (!entry || !entry.tools.includes(input.toolRef)) return undefined;
      const slot = `${input.actorId}\u0000${input.kind}:${input.id}\u0000${input.runId}`;
      let used = reserved.get(slot);
      if (used === undefined) {
        const counted = await usedInRun(input.actorId, input.runId);
        // Read again after the wait: another call of this run may have reserved a place meanwhile.
        used = Math.max(counted, reserved.get(slot) ?? 0);
      } else {
        used = Math.max(used, reserved.get(slot) ?? 0);
      }
      if (used >= entry.limit) return undefined;
      reserved.delete(slot);
      reserved.set(slot, used + 1);
      if (reserved.size > MAX_RESERVED_RUNS) {
        const oldest = reserved.keys().next().value;
        if (oldest !== undefined) reserved.delete(oldest);
      }
      return {
        limit: entry.limit,
        used: used + 1,
        release: () => {
          const now = reserved.get(slot);
          if (now !== undefined && now > 0) reserved.set(slot, now - 1);
        },
      };
    },

    /**
     * Turns it on for one routine or trigger, with the tools the person picked and a limit, or off.
     * Replaces the entry whole, so a change leaves nothing of the old one. Called by the person's route
     * only.
     */
    async set(
      userId: string,
      kind: AutomationKind,
      id: string,
      change:
        | { enabled: false }
        | { enabled: true; tools: string[]; limit?: number },
    ) {
      if (kind !== "routine" && kind !== "responsibility")
        throw new ApprovalRefusedError("Choose a routine or a trigger.");
      if (!id || id.length > MAX_ID)
        throw new ApprovalRefusedError("Choose one of your routines.");
      const key = keyOf(kind, id);
      const prefKey = ROUTINE_AUTONOMY_PREFERENCE;
      let entry: string | undefined;
      let stored: RoutineAutonomyEntry | undefined;
      if (change.enabled) {
        const tools = [...new Set(change.tools.map((tool) => tool.trim()))];
        if (
          tools.length === 0 ||
          tools.length > MAX_TOOLS ||
          tools.some(
            (tool) => !tool || tool.length > MAX_ID || /[*?]/.test(tool),
          )
        )
          throw new ApprovalRefusedError(
            "Pick at least one tool, and no more than 50. A tool is named in full, with no wildcard.",
          );
        const limit = change.limit ?? DEFAULT_LIMIT;
        if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT)
          throw new ApprovalRefusedError(
            "The limit is a whole number from 1 to 100.",
          );
        if (!(await deps.owns(userId, kind, id)))
          throw new ApprovalRefusedError(
            kind === "routine"
              ? "That routine is not one of yours."
              : "That trigger is not one of yours.",
          );
        const current = await list(userId);
        if (!(key in current) && Object.keys(current).length >= MAX_ENTRIES)
          throw new ApprovalRefusedError(
            "Too many routines act without asking. Turn some off first.",
          );
        stored = { since: new Date().toISOString(), tools, limit };
        entry = JSON.stringify({ [key]: stored });
      }
      const [saved] = await database
        .update(users)
        .set({
          preferences: entry
            ? sql`${users.preferences} || jsonb_build_object(${prefKey}::text, coalesce(${users.preferences} -> ${prefKey}, '{}'::jsonb) || ${entry}::text::jsonb)`
            : sql`${users.preferences} || jsonb_build_object(${prefKey}::text, coalesce(${users.preferences} -> ${prefKey}, '{}'::jsonb) - ${key}::text)`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning({ id: users.id });
      if (!saved) throw new ApprovalRefusedError("That person was not found.");
      if (deps.audit)
        await recordAuditEvent(deps.audit, {
          eventType: "configuration.changed",
          targetType: "routine_autonomy",
          targetId: id,
          actorUserId: userId,
          payload: {
            change: change.enabled
              ? "routine_autonomy_on"
              : "routine_autonomy_off",
            kind,
            ...(stored ? { tools: stored.tools, limit: stored.limit } : {}),
          },
        });
      return list(userId);
    },
  };
}
