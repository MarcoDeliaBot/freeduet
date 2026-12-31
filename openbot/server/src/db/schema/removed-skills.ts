import { pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { agents } from "./core";

/**
 * A skill a person took from a package member (FreeDuet, docs/M1_PLAN.md, D492). The package sync
 * reads it (`freeduet/removed-skills.ts`), so a start does not give the skill to that member again.
 * The row goes when a person gives the skill back, and with the member's `agents` row.
 *
 * No foreign key to `skills`: what the person decided outlives an uninstall, after which the next
 * start writes a package skill again.
 */
export const removedSkillGrants = pgTable(
  "removed_skill_grants",
  {
    agentId: text("agent_id")
      .notNull()
      .references(() => agents.id, { onDelete: "cascade" }),
    skillSlug: text("skill_slug").notNull(),
    removedBy: text("removed_by").notNull(),
    removedAt: timestamp("removed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.agentId, table.skillSlug] })],
);
