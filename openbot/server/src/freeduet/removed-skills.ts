/**
 * A package skill a person took from a member stays taken (docs/M1_PLAN.md, D492).
 *
 * The package sync (`tenant-package.ts`) takes back the skill grants it made and writes them again at
 * every start, from the list in the package (not those of a package skill a person edited, D507, see
 * `grantThePackageMayTakeBack`). Without a record it cannot tell a grant it never wrote
 * from one a person removed, so the skill came back. The plugin store writes the record in the
 * transaction that removes the grant, and the sync leaves out the members that have one.
 *
 * Recorded for members of a package only (`agents.package_id` set), whatever the skill: a slug is
 * what the package seeds by, and a person may have edited a package skill before taking it away.
 */
import {
  and,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  ne,
  notInArray,
  or,
} from "drizzle-orm";
import type { Database } from "../db/client";
import { agents, pluginGrants, removedSkillGrants, skills } from "../db/schema";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Records that a person took this skill from these Bots. Answers with those it recorded. */
export async function rememberRemovedSkill(
  transaction: Transaction,
  slug: string,
  agentIds: string[],
  by: string,
): Promise<string[]> {
  if (agentIds.length === 0) return [];
  const members = await transaction
    .select({ id: agents.id })
    .from(agents)
    .where(and(inArray(agents.id, agentIds), isNotNull(agents.packageId)));
  if (members.length === 0) return [];
  await transaction
    .insert(removedSkillGrants)
    .values(
      members.map(({ id }) => ({
        agentId: id,
        skillSlug: slug,
        removedBy: by,
      })),
    )
    .onConflictDoUpdate({
      target: [removedSkillGrants.agentId, removedSkillGrants.skillSlug],
      set: { removedBy: by, removedAt: new Date() },
    });
  return members.map(({ id }) => id).sort();
}

/** Forgets the removal, because a person gave the skill to the Bot again. */
export async function forgetRemovedSkill(
  transaction: Transaction,
  slug: string,
  agentId: string,
): Promise<void> {
  await transaction
    .delete(removedSkillGrants)
    .where(
      and(
        eq(removedSkillGrants.agentId, agentId),
        eq(removedSkillGrants.skillSlug, slug),
      ),
    );
}

/** The members the package lists for a skill, without those a person took it from. */
export async function withoutRemovedSkill(
  transaction: Transaction,
  slug: string,
  agentIds: string[],
): Promise<string[]> {
  if (agentIds.length === 0) return [];
  const removed = await transaction
    .select({ agentId: removedSkillGrants.agentId })
    .from(removedSkillGrants)
    .where(eq(removedSkillGrants.skillSlug, slug));
  const taken = new Set(removed.map((row) => row.agentId));
  return agentIds.filter((id) => !taken.has(id));
}

/**
 * Which of the package's own skill grants a start may take back (docs/M1_PLAN.md, D507).
 *
 * Not one of a skill with no owner whose row is no longer `catalogue`, which is what an edit of a
 * package skill leaves: the sync skips that skill, so a grant taken back would not be written again
 * and the member would lose it. A grant on a skill that has an owner is taken back. So is one that
 * stands beside a removal record (D492).
 */
export function grantThePackageMayTakeBack(transaction: Transaction) {
  return or(
    notInArray(
      pluginGrants.ref,
      transaction
        .select({ slug: skills.slug })
        .from(skills)
        .where(and(isNull(skills.ownerUserId), ne(skills.origin, "catalogue"))),
    ),
    exists(
      transaction
        .select({ agentId: removedSkillGrants.agentId })
        .from(removedSkillGrants)
        .where(
          and(
            eq(removedSkillGrants.agentId, pluginGrants.agentId),
            eq(removedSkillGrants.skillSlug, pluginGrants.ref),
          ),
        ),
    ),
  );
}
