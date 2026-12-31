import { useQuery } from "@tanstack/react-query";
import { PageSection } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { useT } from "../i18n/provider";
import { deleteForeverStatusOptions } from "./api";
import { askDeleteForever } from "./store";

/** D479: the conversations deleted from the list whose words are still stored, with their count. */
export function DeletedConversationsSetting() {
  const t = useT();
  const { data } = useQuery(deleteForeverStatusOptions());
  if (!data || (!data.hidden && !data.filesPending)) return null;
  return (
    <PageSection title={t("roster.deleteForever.section")}>
      <div className="mt-3 flex flex-col items-start gap-2 text-sm">
        {data.hidden ? (
          <>
            <p>{t("roster.deleteForever.stored", { count: data.hidden })}</p>
            <Button
              onClick={() =>
                askDeleteForever({ kind: "hidden", count: data.hidden })
              }
              size="sm"
              variant="destructive"
            >
              {t("roster.deleteForever.menu")}
            </Button>
          </>
        ) : null}
        {data.filesPending ? (
          <p role="status">
            {t(
              data.filesRemovable
                ? "roster.deleteForever.filesLeft"
                : "roster.deleteForever.filesNoService",
            )}
          </p>
        ) : null}
      </div>
    </PageSection>
  );
}
