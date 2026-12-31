/**
 * Who on FreeDuet's team may hand work to whom (docs/M1_PLAN.md, D14).
 *
 * OpenBot lets one Bot address another only through a `plugin_grants` row of kind `bot`
 * (`mayAddress` in index.ts reads them per hop), and a tenant package seeds skill grants only. So on a
 * fresh FreeDuet Iris could address nobody, and a member that failed in its own conversation with the
 * person could not tell her.
 *
 * A HUB, NOT A MESH. Iris may address every other member, and every member may address Iris. No
 * member may address another member: work that needs two specialists goes through Iris, who splits it
 * and brings the answers back, and the handoff depth cap stays at 1 so there are no chains.
 *
 * WRITTEN UNDER ITS OWN MARK. Every row this writes carries `granted_by = freeduet-package`, which no
 * person's id can be. A sync removes only rows with that mark: those the package no longer wants (a
 * member taken out of `agents.yaml`) and those for a pair a person removed (D488). It never removes a
 * grant somebody made by hand, even one for the same pair: that one keeps the admin's credit and
 * survives the member's removal.
 *
 * WHAT A PERSON TOOK AWAY STAYS AWAY (D488). Removing a hand-off permission leaves a row in
 * `removed_handoff_grants`, and the seed does not write that pair while the row is there; a row
 * under the package's mark that stands for such a pair (an older build wrote it) is deleted. Granting
 * the pair again removes the row. Without it, the next start wrote a removed hub grant back, under
 * the package's mark and so pre-approved.
 *
 * The mark is also what makes a hand-off along these grants pre-approved (`hub-handoffs.ts`, D21): a
 * grant an admin made by hand does not carry it, so it keeps the approval gate's behaviour.
 */
import { and, eq } from "drizzle-orm";
import { HANDOFF_GRANT } from "../agents/handoff";
import type { Database } from "../db/client";
import { pluginGrants, removedHandoffGrants } from "../db/schema";
import type { TenantPackage } from "../tenant-package";
import { markFreeDuetPackage } from "./coordination";

/** The tenant id of FreeDuet's own package (`examples/freeduet/brand.yaml`). */
export const FREEDUET_TENANT_ID = "freeduet";

/** The mark a hub grant carries in `plugin_grants.granted_by`. */
export const FREEDUET_GRANT = "freeduet-package";

type TeamPackage = Pick<TenantPackage, "tenantId" | "agents">;

/** Whether the loaded package is FreeDuet's. Nothing here acts on any other package. */
export function isFreeDuetPackage(
  tenantPackage: Pick<TenantPackage, "tenantId">,
) {
  return tenantPackage.tenantId === FREEDUET_TENANT_ID;
}

/** One grant: `agentId` may hand work to `ref`. */
export type HubGrant = { agentId: string; ref: string };

/**
 * The grants the package wants, read from its members rather than from a list kept here.
 *
 * Iris is the member whose id is the tenant id (`brand.yaml` says the two are renamed together). A
 * package without her wants no grants at all: a hub with no centre would be member to member.
 */
export function hubGrants(tenantPackage: TeamPackage): HubGrant[] {
  const iris = tenantPackage.tenantId;
  const ids = tenantPackage.agents.map((agent) => agent.id);
  if (!ids.includes(iris)) return [];
  return ids
    .filter((id) => id !== iris)
    .flatMap((member) => [
      { agentId: iris, ref: member },
      { agentId: member, ref: iris },
    ]);
}

const key = (grant: HubGrant) => `${grant.agentId}\u0000${grant.ref}`;

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Records that a person took this hand-off permission away. Called by the plugin store's `revoke`,
 * in the transaction that deletes the grant, so there is never one without the other.
 */
export async function rememberRemovedHandoff(
  transaction: Transaction,
  grant: HubGrant,
  by: string,
): Promise<void> {
  await transaction
    .insert(removedHandoffGrants)
    .values({ agentId: grant.agentId, ref: grant.ref, removedBy: by })
    .onConflictDoUpdate({
      target: [removedHandoffGrants.agentId, removedHandoffGrants.ref],
      set: { removedBy: by, removedAt: new Date() },
    });
}

/** Forgets the removal, because a person granted the pair again. Called by the store's `grant`. */
export async function forgetRemovedHandoff(
  transaction: Transaction,
  grant: HubGrant,
): Promise<void> {
  await transaction
    .delete(removedHandoffGrants)
    .where(
      and(
        eq(removedHandoffGrants.agentId, grant.agentId),
        eq(removedHandoffGrants.ref, grant.ref),
      ),
    );
}

/**
 * Brings the hub grants in line with the package, in one transaction.
 *
 * Run after `synchronizeTenantPackage`, so every member it names has its agent row. Idempotent: a
 * second run with the same package changes nothing. A pair a person removed is not written, and a row
 * of ours that stands for such a pair is deleted. A row with another mark is never touched.
 */
export async function seedHubGrants(
  database: Database,
  tenantPackage: TeamPackage,
): Promise<{ added: number; removed: number }> {
  const wanted = hubGrants(tenantPackage);
  const wantedKeys = new Set(wanted.map(key));
  return database.transaction(async (transaction) => {
    const ours = await transaction
      .select({ agentId: pluginGrants.agentId, ref: pluginGrants.ref })
      .from(pluginGrants)
      .where(
        and(
          eq(pluginGrants.kind, HANDOFF_GRANT),
          eq(pluginGrants.grantedBy, FREEDUET_GRANT),
        ),
      );
    const removed = new Set(
      (
        await transaction
          .select({
            agentId: removedHandoffGrants.agentId,
            ref: removedHandoffGrants.ref,
          })
          .from(removedHandoffGrants)
      ).map(key),
    );
    // Our own rows that go: a pair the package no longer wants, and one a person removed that stands
    // again under our mark (a build from before D488 wrote it, or another server that was seeding).
    const stale = ours.filter(
      (grant) => !wantedKeys.has(key(grant)) || removed.has(key(grant)),
    );
    for (const grant of stale) {
      await transaction
        .delete(pluginGrants)
        .where(
          and(
            eq(pluginGrants.kind, HANDOFF_GRANT),
            eq(pluginGrants.grantedBy, FREEDUET_GRANT),
            eq(pluginGrants.agentId, grant.agentId),
            eq(pluginGrants.ref, grant.ref),
          ),
        );
    }
    const missing = wanted.filter((grant) => !removed.has(key(grant)));
    const added =
      missing.length === 0
        ? []
        : await transaction
            .insert(pluginGrants)
            .values(
              missing.map((grant) => ({
                kind: HANDOFF_GRANT,
                ref: grant.ref,
                agentId: grant.agentId,
                grantedBy: FREEDUET_GRANT,
              })),
            )
            // A grant an admin already made for the same pair stays theirs, untouched.
            .onConflictDoNothing()
            .returning({ agentId: pluginGrants.agentId });
    return { added: added.length, removed: stale.length };
  });
}

/** What index.ts calls after the package sync: the hub grants, for FreeDuet's package only. */
export async function applyFreeDuetPackage(
  database: Database,
  tenantPackage: TeamPackage,
): Promise<void> {
  // Before the grants, so a database hiccup here cannot leave the members on the callback route.
  markFreeDuetPackage(isFreeDuetPackage(tenantPackage));
  if (!isFreeDuetPackage(tenantPackage)) return;
  const { added, removed } = await seedHubGrants(database, tenantPackage);
  if (added > 0 || removed > 0) {
    console.info(
      JSON.stringify({ type: "freeduet-hub-grants", added, removed }),
    );
  }
}
