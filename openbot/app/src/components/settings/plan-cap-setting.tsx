import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageSection } from "@/components/layout/page-shell";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { client } from "@/lib/client";

const PLAN_CAP_URL = "/api/freeduet/engines/plan-cap";
const planCapKey = ["freeduet", "engines", "plan-cap"] as const;
const CHOICES = [25, 50, 75, 90] as const;
const WHEN = {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
} as const;

type PlanCap = {
  percent: number | null;
  used?: number | null;
  resetsAt?: string | null;
  held?: boolean;
  inForce?: boolean;
  unknown?: boolean;
};

/**
 * The cap on the Claude plan's weekly use (D403), in Settings. Off unless the person picks a share: when the plan's weekly use, as the
 * Claude Code login reports it, reaches that share, FreeDuet stops using the login until the week ends and members move to the next
 * engine of their chain. The plan reports one figure for the whole login (the person's own work included), so the text says so. It reads
 * and writes the Engines route of the server, so only an administrator at the computer can change it; for anyone else, or when
 * FreeDuet's agent does not answer, the row is not drawn.
 */
export function PlanCapSetting() {
  const { t, date } = useAppLanguage();
  const queryClient = useQueryClient();
  const reading = useQuery({
    queryKey: planCapKey,
    retry: false,
    queryFn: async (): Promise<PlanCap> =>
      (
        await client(PLAN_CAP_URL, { fallback: t("settings.planCapSaveError") })
      ).json(),
  });
  const change = useMutation({
    mutationFn: async (percent: number | null) =>
      (
        await client(PLAN_CAP_URL, {
          method: "PUT",
          body: { percent },
          fallback: t("settings.planCapSaveError"),
        })
      ).json() as Promise<PlanCap>,
    onSuccess: (answer) => queryClient.setQueryData(planCapKey, answer),
  });
  const cap = reading.data;
  if (!cap || cap.unknown || cap.percent === undefined) return null;
  const used =
    typeof cap.used === "number" ? `${Math.round(cap.used * 100)}%` : null;
  const resets = cap.resetsAt ? date(new Date(cap.resetsAt), WHEN) : null;
  const status =
    cap.percent === null
      ? null
      : cap.inForce === false
        ? t("settings.planCapNotInForce")
        : cap.held && resets
          ? t("settings.planCapHeld", { time: resets })
          : used && resets
            ? t("settings.planCapUse", { percent: used, time: resets })
            : t("settings.planCapNoReading");
  const options = [...CHOICES] as number[];
  if (cap.percent !== null && !options.includes(cap.percent))
    options.push(cap.percent);
  return (
    <PageSection title={t("settings.planCapSection")}>
      <Item>
        <ItemContent>
          <ItemTitle>{t("settings.planCapTitle")}</ItemTitle>
          <ItemDescription>
            {change.isError
              ? t("settings.planCapSaveError")
              : t("settings.planCapDescription")}
          </ItemDescription>
          {status ? <ItemDescription>{status}</ItemDescription> : null}
        </ItemContent>
        <ItemActions>
          <select
            aria-label={t("settings.planCapTitle")}
            value={cap.percent === null ? "off" : String(cap.percent)}
            disabled={change.isPending}
            onChange={(event) =>
              change.mutate(
                event.target.value === "off"
                  ? null
                  : Number(event.target.value),
              )
            }
          >
            <option value="off">{t("settings.planCapOff")}</option>
            {options
              .sort((a, b) => a - b)
              .map((percent) => (
                <option key={percent} value={String(percent)}>
                  {percent}%
                </option>
              ))}
          </select>
        </ItemActions>
      </Item>
    </PageSection>
  );
}
