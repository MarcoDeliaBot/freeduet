import { pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/**
 * A hand-off permission a person took away (FreeDuet, docs/M1_PLAN.md, D488): `agent_id` may no
 * longer hand work to `ref`. The seed of FreeDuet's hub grants (`freeduet/hub-grants.ts`) reads it,
 * so a start does not write the pair again. The row goes when a person grants the pair again.
 *
 * No foreign key: what the person decided outlives a member that leaves the package and comes back.
 */
export const removedHandoffGrants = pgTable(
  "removed_handoff_grants",
  {
    agentId: text("agent_id").notNull(),
    ref: text("ref").notNull(),
    removedBy: text("removed_by").notNull(),
    removedAt: timestamp("removed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.agentId, table.ref] })],
);
