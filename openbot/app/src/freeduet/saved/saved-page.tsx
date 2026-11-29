import { IconStarFilled } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { MemberPicture } from "@/freeduet/wide/mascot";
import { agentListQueryOptions } from "@/lib/agents/queries";
import {
  firstLines,
  openSavedTarget,
  removeSavedMessage,
  savedMessagesKey,
  savedMessagesQueryOptions,
} from "@/lib/channels/saved-messages";

/**
 * "Salvati" (docs/M1_PLAN.md D262): the messages this person starred, newest first. Each row shows the
 * member, the date, the first lines, "Apri" (the conversation, with that message brought into view) and
 * "Rimuovi". The server returns only the signed-in person's own; no member reads this page.
 */
export function SavedPage() {
  const { t, date } = useAppLanguage();
  const queryClient = useQueryClient();
  const saved = useQuery(savedMessagesQueryOptions());
  const agents = useQuery(agentListQueryOptions());
  const names = new Map(
    (agents.data ?? []).map((agent) => [agent.id, agent.name]),
  );
  const remove = useMutation({
    mutationFn: removeSavedMessage,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: savedMessagesKey }),
  });
  return (
    <PageShell
      header={<h1 className="sr-only">{t("saved.title")}</h1>}
      title={t("saved.title")}
    >
      <div data-testid="saved-page">
        <h2 className="type-title text-duet-ink">{t("saved.title")}</h2>
        <p className="type-sub max-w-prose pt-1 pb-4 text-duet-ink-2">
          {t("saved.lead")}
        </p>
        {saved.isPending ? (
          <p className="type-sub text-duet-ink-2" role="status">
            {t("saved.loading")}
          </p>
        ) : saved.isError ? (
          <p className="type-sub text-duet-red" role="alert">
            {t("saved.error")}
          </p>
        ) : saved.data.length === 0 ? (
          <p className="type-sub text-duet-ink-2" data-testid="saved-empty">
            {t("saved.empty")}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {saved.data.map((row) => {
              const when = date(new Date(row.messageAt ?? row.createdAt), {
                weekday: "long",
                day: "numeric",
                month: "long",
                hour: "2-digit",
                minute: "2-digit",
              });
              const who =
                row.role === "user"
                  ? t("msg.you")
                  : (names.get(row.memberId) ?? row.memberId);
              return (
                <li
                  className="rounded-[var(--duet-radius-bubble)] border border-duet-hair bg-duet-card p-4"
                  data-testid="saved-row"
                  key={row.id}
                >
                  <div className="flex items-center gap-2 pb-2">
                    <MemberPicture agentId={row.memberId} size={28} />
                    <IconStarFilled
                      aria-hidden
                      className="text-duet-violet"
                      size={14}
                    />
                    <p className="type-label min-w-0 flex-1 truncate text-duet-ink-2">
                      {t("saved.from", { name: who, date: when })}
                    </p>
                  </div>
                  <p
                    className="type-body line-clamp-3 whitespace-pre-wrap break-words text-duet-ink"
                    data-testid="saved-text"
                  >
                    {firstLines(row.text)}
                  </p>
                  {row.cut ? (
                    <p className="type-label pt-1 text-duet-ink-3">
                      {t("saved.cut")}
                    </p>
                  ) : null}
                  <div className="flex gap-2 pt-3">
                    <Link
                      className="type-label inline-flex min-h-9 items-center rounded-full bg-duet-tile px-4 font-semibold text-duet-ink outline-none hover:bg-duet-hair focus-visible:ring-2 focus-visible:ring-duet-violet/40"
                      {...openSavedTarget(row)}
                    >
                      {t("saved.open")}
                    </Link>
                    <button
                      className="type-label inline-flex min-h-9 items-center rounded-full px-4 font-semibold text-duet-ink-2 outline-none hover:bg-duet-tile focus-visible:ring-2 focus-visible:ring-duet-violet/40 disabled:opacity-50"
                      disabled={remove.isPending && remove.variables === row.id}
                      onClick={() => remove.mutate(row.id)}
                      type="button"
                    >
                      {t("saved.remove")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {remove.isError ? (
          <p className="type-label pt-3 text-duet-red" role="alert">
            {t("saved.removeFailed")}
          </p>
        ) : null}
      </div>
    </PageShell>
  );
}
