import {
  OUTSIDE_TOOL_GROUPS,
  type OutsideToolGroup,
} from "@openbot/shared/outside-tools";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { useT } from "@/freeduet/i18n/provider";
import { setCallbackToolsMutationOptions } from "@/lib/agents/mutations";

const GROUPS = Object.keys(OUTSIDE_TOOL_GROUPS) as OutsideToolGroup[];

/**
 * D482: which of the server's own built-in tools an outside agent may use. One box per group; every box ticked
 * stores no list. An outside agent connected since D493 starts with the memory boxes unticked. A box can only
 * take a tool away: what the Bot may call at all is decided where it always was.
 */
export function OutsideToolsPanel({
  agentId,
  tools,
}: {
  agentId: string;
  tools: string[] | null;
}) {
  const t = useT();
  const queryClient = useQueryClient();
  const save = useMutation(setCallbackToolsMutationOptions(queryClient));
  const on = (group: OutsideToolGroup) =>
    tools === null ||
    OUTSIDE_TOOL_GROUPS[group].every((name) => tools.includes(name));

  const toggle = (changed: OutsideToolGroup, checked: boolean) => {
    const kept = GROUPS.filter((group) =>
      group === changed ? checked : on(group),
    );
    save.mutate({
      agentId,
      tools:
        kept.length === GROUPS.length
          ? null
          : kept.flatMap((group) => [...OUTSIDE_TOOL_GROUPS[group]]),
    });
  };

  return (
    <section className="mt-6 grid gap-2">
      <h2 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {t("bot.tools.title")}
      </h2>
      <p className="text-muted-foreground text-sm">{t("bot.tools.lead")}</p>
      {GROUPS.map((group) => (
        <div className="flex items-center gap-2 text-sm" key={group}>
          <Checkbox
            aria-labelledby={`outside-tools-${group}`}
            checked={on(group)}
            disabled={save.isPending}
            onCheckedChange={(checked) => toggle(group, checked === true)}
          />
          <span id={`outside-tools-${group}`}>{t(`bot.tools.${group}`)}</span>
        </div>
      ))}
      {save.error ? (
        <p className="text-destructive text-sm" role="alert">
          {t("bot.tools.error")}
        </p>
      ) : null}
    </section>
  );
}
