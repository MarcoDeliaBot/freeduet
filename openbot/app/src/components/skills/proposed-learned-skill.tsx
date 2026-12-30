import { useQuery } from "@tanstack/react-query";
import { LearnedSkillCard } from "@/components/skills/learned-skill-card";
import { useT } from "@/freeduet/i18n/provider";
import { learnedSkillsQueryOptions } from "@/lib/plugins/learned-skills";

/** The skill a `propose_skill` result names, or null for any other call or result. */
export function proposedSkillId(name: string, result?: string): string | null {
  if (name !== "propose_skill" || !result) return null;
  try {
    // A tool's text may arrive as itself or as the JSON string of it.
    let read: unknown = JSON.parse(result);
    if (typeof read === "string") read = JSON.parse(read);
    const id = (read as { proposal?: { skillId?: unknown } } | null)?.proposal
      ?.skillId;
    return typeof id === "string" && id ? id : null;
  } catch {
    return null;
  }
}

/**
 * The card of a skill Iris drafted, in her conversation (D454, design 4.4). The result gives only the skill's id: what
 * is drawn is read from the person's own list, as on the Skills page, and every button is the same person-only route.
 * A skill that is no longer there, or a browser that may not read the list, draws nothing.
 */
export function ProposedLearnedSkill({
  name,
  result,
}: {
  name: string;
  result?: string;
}) {
  const skillId = proposedSkillId(name, result);
  return skillId === null ? null : <Card skillId={skillId} />;
}

function Card({ skillId }: { skillId: string }) {
  const t = useT();
  const page = useQuery(
    learnedSkillsQueryOptions(t("learnedSkills.loadError")),
  ).data;
  const skill = page?.skills?.find((each) => each.id === skillId);
  return page && skill ? (
    <LearnedSkillCard
      canActivate={page.canActivate}
      canChange={page.canChange}
      skill={skill}
    />
  ) : null;
}
