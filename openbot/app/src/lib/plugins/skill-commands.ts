import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { CommandOption } from "@/components/channels/composer";
import { useT } from "@/freeduet/i18n/provider";
import { learnedSkillCommandsQueryOptions } from "@/lib/plugins/learned-skills";
import { agentPluginsQueryOptions } from "@/lib/plugins/queries";

/**
 * Granted skills as `/` menu commands. Each one inserts a chip, not composer text.
 *
 * D455: with `learned`, this person's approved learned skills for this member come after them, marked as learned.
 * Their ids are their slugs (`learned-...`); a granted skill with the same id keeps it, and the learned one gets a
 * prefix, so both stay usable. Only a direct chat asks for them: a task's reply and the new-conversation screen do
 * not take them.
 */
export function useSkillCommands(
  agentId: string,
  { learned = false }: { learned?: boolean } = {},
): CommandOption[] {
  const t = useT();
  const { data } = useQuery(agentPluginsQueryOptions(agentId));
  const { data: own } = useQuery({
    ...learnedSkillCommandsQueryOptions(agentId),
    enabled: learned && agentId.length > 0,
  });

  return useMemo(() => {
    const granted: CommandOption[] = (data?.skills ?? []).map((skill) => ({
      id: skill.slug,
      name: skill.slug,
      description: skill.summary || skill.title,
      /*
       * A CHIP, NOT AN EXPANSION. `prompt` used to paste the skill's whole instruction into the
       * box, which meant a person watched a paragraph they did not write appear over the message
       * they were typing, and had to scroll past it to reach their own words.
       *
       * The chip stays, one token wide, and `channel-chat` reads `draft.commandIds` on send and
       * puts the instruction in front of the run. Nothing is hidden by this that was not already:
       * the instruction is the skill's own text, visible on the skills page, and a skill is an
       * instruction rather than a capability — it can only ask for tools the Bot already holds.
       */
      kind: "chip" as const,
      /*
       * Carried on the option rather than looked up again at send time. `applyCommandChips` only
       * substitutes `prompt` for `kind: "prompt"`, so on a chip this is inert payload, and the
       * alternative is a second query racing the first for the same rows.
       */
      prompt: skill.instructions,
    }));
    const taken = new Set(granted.map((command) => command.id));
    const added: CommandOption[] = (learned ? (own ?? []) : []).map(
      (skill) => ({
        id: taken.has(skill.slug) ? `learned:${skill.slug}` : skill.slug,
        name: skill.slug,
        description: t("learnedSkills.commandNote", { title: skill.title }),
        kind: "chip" as const,
        prompt: skill.instructions,
      }),
    );
    return [...granted, ...added];
  }, [data, own, learned, t]);
}
