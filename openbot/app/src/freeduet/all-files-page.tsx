import { useQueries, useQuery } from "@tanstack/react-query";
import { DuetCard } from "@/components/duet/kit";
import { LightPageShell } from "@/freeduet/light/light-page";
import { type AgentProfile, agentListQueryOptions } from "@/lib/agents/queries";
import { useAppLanguage } from "./i18n/provider";
import {
  FileRow,
  finishedFilesQueryOptions,
  useFilesZip,
} from "./member-files-panel";
import "./light/tokens.css";

/*
 * One Files page for all members (D255): the finished work of every member this person may use, grouped
 * by member, each file with the same Preview and Download as the member panel and a "Download all (zip)"
 * per member. No route of its own on the server: it asks `GET /api/agents` (the members this person may use,
 * hidden ones left out) and then the member panel's own listing once per member, so each answer keeps the
 * same person check, decision and audit as the panel. A member whose computer is off or not reachable is
 * one quiet line, never an error page.
 */

const BUTTON =
  "type-label min-h-11 shrink-0 rounded-full bg-duet-black px-4 py-2 font-semibold text-duet-on-black transition-[filter,transform,opacity] hover:brightness-125 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50";

function MemberGroup({ agent }: { agent: AgentProfile }) {
  const { t } = useAppLanguage();
  const files = useQuery(finishedFilesQueryOptions(agent.id));
  const { zipping, zipError, downloadZip } = useFilesZip(agent.id);
  if (files.isPending) {
    return (
      <p className="type-sub text-duet-ink-3" role="status">
        {agent.name}: {t("files.loading")}
      </p>
    );
  }
  if (files.error) {
    return (
      <p
        className="type-sub text-duet-ink-3"
        data-testid="all-files-off"
        role="status"
      >
        {t("files.allOff", { name: agent.name })}
      </p>
    );
  }
  if (files.data.files.length === 0) return null;
  return (
    <section
      aria-label={agent.name}
      className="flex flex-col gap-2"
      data-testid="all-files-member"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-row font-semibold">{agent.name}</h2>
        <button
          className={BUTTON}
          disabled={zipping}
          onClick={() => void downloadZip()}
          type="button"
        >
          {zipping ? t("files.zipping") : t("files.zip")}
        </button>
      </div>
      {zipError ? (
        <p className="type-label text-duet-red" role="alert">
          {zipError}
        </p>
      ) : null}
      <DuetCard className="px-4 py-2">
        <ul className="divide-y divide-duet-hair">
          {files.data.files.map((file) => (
            <FileRow botId={agent.id} file={file} key={file.path} />
          ))}
        </ul>
      </DuetCard>
    </section>
  );
}

export function AllFilesPage() {
  const { t } = useAppLanguage();
  const agents = useQuery(agentListQueryOptions());
  return (
    <LightPageShell purpose={t("files.allPurpose")} title={t("files.title")}>
      <div className="mt-6 flex flex-col gap-6" data-testid="all-files">
        {agents.isPending ? (
          <p className="type-sub text-duet-ink-3" role="status">
            {t("files.loading")}
          </p>
        ) : agents.error ? (
          <p className="type-sub text-duet-red" role="alert">
            {t("files.loadError")}
          </p>
        ) : (
          <AllMembers agents={agents.data} />
        )}
      </div>
    </LightPageShell>
  );
}

function AllMembers({ agents }: { agents: AgentProfile[] }) {
  const { t } = useAppLanguage();
  // Same keys as each group below, so the answers are shared, not asked twice.
  const lists = useQueries({
    queries: agents.map((agent) => finishedFilesQueryOptions(agent.id)),
  });
  const settled = lists.every((l) => !l.isPending);
  const anyFiles = lists.some((l) => (l.data?.files.length ?? 0) > 0);
  return (
    <>
      {agents.map((agent) => (
        <MemberGroup agent={agent} key={agent.id} />
      ))}
      {settled && !anyFiles ? (
        <DuetCard className="px-4 py-4" role="status">
          <p className="type-sub text-duet-ink-2">{t("files.allEmpty")}</p>
        </DuetCard>
      ) : null}
    </>
  );
}
