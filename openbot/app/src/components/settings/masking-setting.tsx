import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageSection } from "@/components/layout/page-shell";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/freeduet/i18n/provider";
import { client } from "@/lib/client";

const MASKING_URL = "/api/freeduet/engines/masking";
const maskingKey = ["freeduet", "engines", "masking"] as const;

/**
 * The masking switch in Settings (D400). On unless turned off: before a prompt goes to an engine that is not on this computer,
 * keys, passwords, email addresses and card numbers are replaced, and put back in the reply. It reads and writes the Engines
 * route of the server, so only an administrator at the computer can change it; for anyone else, or when FreeDuet's agent does not
 * answer, the row is not drawn.
 */
export function MaskingSetting() {
  const t = useT();
  const queryClient = useQueryClient();
  const reading = useQuery({
    queryKey: maskingKey,
    retry: false,
    queryFn: async (): Promise<{ enabled: boolean | null }> =>
      (
        await client(MASKING_URL, { fallback: t("settings.maskingSaveError") })
      ).json(),
  });
  const change = useMutation({
    mutationFn: async (enabled: boolean) =>
      (
        await client(MASKING_URL, {
          method: "PUT",
          body: { enabled },
          fallback: t("settings.maskingSaveError"),
        })
      ).json() as Promise<{ enabled: boolean }>,
    onSuccess: (answer) =>
      queryClient.setQueryData(maskingKey, { enabled: answer.enabled }),
  });
  const enabled = reading.data?.enabled;
  if (typeof enabled !== "boolean") return null;
  return (
    <PageSection title={t("settings.privacy")}>
      <Item>
        <ItemContent>
          <ItemTitle>{t("settings.maskingTitle")}</ItemTitle>
          <ItemDescription>
            {change.isError
              ? t("settings.maskingSaveError")
              : t("settings.maskingDescription")}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <Switch
            aria-label={t("settings.maskingTitle")}
            checked={enabled}
            disabled={change.isPending}
            onCheckedChange={(on) => change.mutate(on)}
          />
        </ItemActions>
      </Item>
    </PageSection>
  );
}
