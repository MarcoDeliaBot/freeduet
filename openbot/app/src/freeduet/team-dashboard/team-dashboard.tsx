import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { MemberPicture } from "@/freeduet/wide/mascot";
import { TakeBackControl } from "@/freeduet/take-back-control/take-back-control";
import { WatchButton } from "@/freeduet/work-status/work-mirror";
import { agentListQueryOptions } from "@/lib/agents/queries";
import {
  type DashboardFilters,
  donutSlices,
  durationParts,
  type EvalSummary,
  type FeedKind,
  type HopState,
  memberColour,
  PERIODS,
  type Slice,
  type TeamDashboard,
  teamDashboardQueryOptions,
} from "./model";
import "./team-dashboard.css";

const FEED_KEY = {
  handoffAsked: "td.feed.handoffAsked",
  handoffFinished: "td.feed.handoffFinished",
  handoffStuck: "td.feed.handoffStuck",
  approvalAsked: "td.feed.approvalAsked",
  approvalAnswered: "td.feed.approvalAnswered",
} as const satisfies Record<FeedKind, string>;

const STATE_KEY = {
  finished: "td.state.finished",
  didNotFinish: "td.state.didNotFinish",
  open: "td.state.open",
} as const satisfies Record<HopState, string>;

const SLICE_KEY = {
  approved: "td.donut.approved",
  refused: "td.donut.refused",
  expired: "td.donut.expired",
  fullAccess: "td.donut.fullAccess",
} as const satisfies Record<Slice["key"], string>;

const SLICE_COLOUR: Record<Slice["key"], string> = {
  approved: "var(--duet-status-done)",
  refused: "var(--duet-status-problem)",
  expired: "var(--duet-status-needs)",
  fullAccess: "var(--duet-accent)",
};

/** The page: the team's work counted from this installation's own rows. Reads one route, writes nothing. */
export function TeamDashboardPage() {
  const { t } = useAppLanguage();
  const [filters, setFilters] = useState<DashboardFilters>({
    days: 7,
    member: "",
    state: "",
    page: 1,
  });
  const agents = useQuery(agentListQueryOptions());
  const dash = useQuery(teamDashboardQueryOptions(filters));
  const names = new Map((agents.data ?? []).map((a) => [a.id, a.name]));
  const nameOf = (id: string) => names.get(id) ?? id;
  return (
    <PageShell
      className="max-w-[1360px]"
      header={<h1 className="sr-only">{t("td.title")}</h1>}
      title={t("td.title")}
      width="wide"
    >
      <div className="fd-td" data-testid="team-dashboard">
        <header className="fd-td-head">
          <div>
            <h2 className="fd-td-title">{t("td.title")}</h2>
            <p className="fd-td-sub">{t("td.purpose")}</p>
          </div>
          <TakeBackControl variant="header" />
          <fieldset aria-label={t("td.period")} className="fd-td-seg">
            {PERIODS.map((days) => (
              <button
                aria-pressed={filters.days === days}
                data-testid={`period-${days}`}
                key={days}
                onClick={() => setFilters({ ...filters, days, page: 1 })}
                type="button"
              >
                {t("td.days", { count: days })}
              </button>
            ))}
          </fieldset>
        </header>
        {dash.isPending ? (
          <p className="fd-td-note" data-testid="td-loading">
            {t("td.loading")}
          </p>
        ) : dash.isError ? (
          <p className="fd-td-note" data-testid="td-error">
            {t("td.loadError")}
          </p>
        ) : (
          <Body
            dash={dash.data}
            filters={filters}
            nameOf={nameOf}
            setFilters={setFilters}
          />
        )}
      </div>
    </PageShell>
  );
}

function Body({
  dash,
  filters,
  setFilters,
  nameOf,
}: {
  dash: TeamDashboard;
  filters: DashboardFilters;
  setFilters: (next: DashboardFilters) => void;
  nameOf: (id: string) => string;
}) {
  const { t } = useAppLanguage();
  return (
    <>
      {dash.partial ? <p className="fd-td-note">{t("td.partial")}</p> : null}
      <Kpis dash={dash} />
      <div className="fd-td-two">
        <MemberBars dash={dash} nameOf={nameOf} />
        <Donut dash={dash} />
      </div>
      <TrackRecord dash={dash} nameOf={nameOf} />
      <Tasks
        dash={dash}
        filters={filters}
        nameOf={nameOf}
        setFilters={setFilters}
      />
      <div className="fd-td-two">
        <Feed dash={dash} nameOf={nameOf} />
        <Evals evals={dash.evals} />
      </div>
    </>
  );
}

function useDuration() {
  const { t } = useAppLanguage();
  return (ms: number | null) => {
    if (ms === null) return "–";
    const { unit, count } = durationParts(ms);
    return t(`td.dur.${unit}`, { count });
  };
}

function Kpi({
  label,
  value,
  tone,
  testId,
}: {
  label: string;
  value: string | number;
  tone?: "done" | "problem" | "working" | "needs";
  testId: string;
}) {
  return (
    <div className="fd-td-kpi" data-testid={testId} data-tone={tone}>
      <span className="fd-td-kpi-label">{label}</span>
      <b className="fd-td-kpi-value">{value}</b>
    </div>
  );
}

function Kpis({ dash }: { dash: TeamDashboard }) {
  const { t, number } = useAppLanguage();
  const duration = useDuration();
  const h = dash.handoffs;
  const a = dash.approvals;
  return (
    <section aria-label={t("td.kpis")} className="fd-td-kpis">
      <div className="fd-td-card">
        <h3>{t("td.k.handoffs")}</h3>
        <div className="fd-td-kpirow">
          <Kpi
            label={t("td.state.finished")}
            testId="kpi-finished"
            tone="done"
            value={number(h.finished)}
          />
          <Kpi
            label={t("td.state.didNotFinish")}
            testId="kpi-did-not-finish"
            tone="problem"
            value={number(h.didNotFinish)}
          />
          <Kpi
            label={t("td.state.open")}
            testId="kpi-open"
            tone="working"
            value={number(h.open)}
          />
        </div>
      </div>
      <div className="fd-td-card">
        <h3>{t("td.k.time")}</h3>
        <div className="fd-td-kpirow">
          <Kpi
            label={t("td.k.median")}
            testId="kpi-median"
            value={duration(h.medianMs)}
          />
          <Kpi
            label={t("td.k.slow")}
            testId="kpi-slow"
            value={duration(h.slowMs)}
          />
        </div>
      </div>
      <div className="fd-td-card">
        <h3>{t("td.k.approvals")}</h3>
        <div className="fd-td-kpirow">
          <Kpi
            label={t("td.k.asked")}
            testId="kpi-asked"
            value={number(a.asked)}
          />
          <Kpi
            label={t("td.donut.approved")}
            testId="kpi-approved"
            tone="done"
            value={number(a.approved)}
          />
          <Kpi
            label={t("td.donut.refused")}
            testId="kpi-refused"
            tone="problem"
            value={number(a.refused)}
          />
          <Kpi
            label={t("td.donut.expired")}
            testId="kpi-expired"
            tone="needs"
            value={number(a.expired)}
          />
        </div>
      </div>
    </section>
  );
}

function MemberBars({
  dash,
  nameOf,
}: {
  dash: TeamDashboard;
  nameOf: (id: string) => string;
}) {
  const { t } = useAppLanguage();
  const widest = Math.max(
    1,
    ...dash.members.map((m) => m.finished + m.didNotFinish),
  );
  return (
    <section
      aria-label={t("td.members")}
      className="fd-td-card"
      data-testid="member-bars"
    >
      <h3>{t("td.members")}</h3>
      {dash.members.length === 0 ? (
        <p className="fd-td-note">{t("td.members.empty")}</p>
      ) : (
        <ul className="fd-td-bars">
          {dash.members.map((m) => {
            const colour = memberColour(m.id);
            return (
              <li
                aria-label={t("td.members.row", {
                  name: nameOf(m.id),
                  finished: m.finished,
                  failed: m.didNotFinish,
                })}
                data-testid={`bar-${m.id}`}
                key={m.id}
              >
                <span className="fd-td-face">
                  <MemberPicture agentId={m.id} size={28} />
                </span>
                <span className="fd-td-bar-name">{nameOf(m.id)}</span>
                <span className="fd-td-bar">
                  <i
                    data-part="finished"
                    style={{
                      width: `${(m.finished / widest) * 100}%`,
                      background: colour,
                    }}
                  />
                  <i
                    data-part="didNotFinish"
                    style={{ width: `${(m.didNotFinish / widest) * 100}%` }}
                  />
                </span>
                <span className="fd-td-bar-num">
                  {m.finished} / {m.didNotFinish}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="fd-td-legend">
        <span data-k="finished">{t("td.state.finished")}</span>
        <span data-k="didNotFinish">{t("td.state.didNotFinish")}</span>
      </p>
    </section>
  );
}

/** D228: per member, what passed and what failed or was refused. Information only: nothing here changes an approval. */
function TrackRecord({
  dash,
  nameOf,
}: {
  dash: TeamDashboard;
  nameOf: (id: string) => string;
}) {
  const { t, number } = useAppLanguage();
  const rows = dash.trackRecord ?? [];
  return (
    <section
      aria-label={t("td.track")}
      className="fd-td-card"
      data-testid="track-record"
    >
      <h3>{t("td.track")}</h3>
      {rows.length === 0 ? (
        <p className="fd-td-note">{t("td.track.empty")}</p>
      ) : (
        <ul className="fd-td-track">
          {rows.map((m) => (
            <li
              aria-label={t("td.track.row", {
                name: nameOf(m.id),
                passed: m.passed,
                failed: m.failed,
              })}
              data-testid={`track-${m.id}`}
              key={m.id}
            >
              <span className="fd-td-face">
                <MemberPicture agentId={m.id} size={28} />
              </span>
              <span className="fd-td-bar-name">{nameOf(m.id)}</span>
              <span
                className="fd-td-track-num"
                data-tone="done"
                title={t("td.track.passed")}
              >
                {number(m.passed)}
              </span>
              <span
                className="fd-td-track-num"
                data-tone="problem"
                title={t("td.track.failed")}
              >
                {number(m.failed)}
              </span>
              <span className="fd-td-track-detail">
                {t("td.track.detail", {
                  finished: m.finished,
                  approved: m.approved,
                  didNotFinish: m.didNotFinish,
                  refused: m.refused,
                })}
                {m.eval
                  ? ` · ${t("td.track.eval", { passed: m.eval.passed, total: m.eval.total })}`
                  : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="fd-td-legend">
        <span data-k="finished">{t("td.track.passed")}</span>
        <span data-k="didNotFinish">{t("td.track.failed")}</span>
      </p>
      <p className="fd-td-note" data-testid="track-note">
        {t("td.track.note")}
      </p>
    </section>
  );
}

const R = 15.9155; // a circle of circumference 100, so a share is a length in percent

function Donut({ dash }: { dash: TeamDashboard }) {
  const { t, number } = useAppLanguage();
  const slices = donutSlices(dash.approvals);
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  return (
    <section
      aria-label={t("td.donut")}
      className="fd-td-card"
      data-testid="approval-donut"
    >
      <h3>{t("td.donut")}</h3>
      {slices.length === 0 ? (
        <p className="fd-td-note">{t("td.donut.empty")}</p>
      ) : (
        <div className="fd-td-donut">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 42 42">
            <circle
              cx="21"
              cy="21"
              fill="none"
              r={R}
              stroke="var(--duet-hair)"
              strokeWidth="5"
            />
            {slices.map((s) => (
              <circle
                cx="21"
                cy="21"
                data-slice={s.key}
                fill="none"
                key={s.key}
                r={R}
                stroke={SLICE_COLOUR[s.key]}
                strokeDasharray={`${s.share * 100} ${100 - s.share * 100}`}
                strokeDashoffset={25 - s.from * 100}
                strokeWidth="5"
              />
            ))}
            <text className="fd-td-donut-n" textAnchor="middle" x="21" y="23.5">
              {number(total)}
            </text>
          </svg>
          <ul>
            {slices.map((s) => (
              <li data-testid={`slice-${s.key}`} key={s.key}>
                <i style={{ background: SLICE_COLOUR[s.key] }} />
                {t(SLICE_KEY[s.key])}
                <b>{number(s.value)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Tasks({
  dash,
  filters,
  setFilters,
  nameOf,
}: {
  dash: TeamDashboard;
  filters: DashboardFilters;
  setFilters: (next: DashboardFilters) => void;
  nameOf: (id: string) => string;
}) {
  const { t, date, number } = useAppLanguage();
  const duration = useDuration();
  const pages = Math.max(1, Math.ceil(dash.tasks.total / dash.tasks.pageSize));
  // Members that can be picked: those with work in the period, and the one chosen even when it has none now.
  const ids = [
    ...new Set([
      ...dash.members.map((m) => m.id),
      ...(filters.member ? [filters.member] : []),
    ]),
  ];
  return (
    <section
      aria-label={t("td.tasks")}
      className="fd-td-card"
      data-testid="task-table"
    >
      <div className="fd-td-tasks-head">
        <h3>{t("td.tasks")}</h3>
        <label>
          <span className="sr-only">{t("td.col.member")}</span>
          <select
            data-testid="filter-member"
            onChange={(event) =>
              setFilters({ ...filters, member: event.target.value, page: 1 })
            }
            value={filters.member}
          >
            <option value="">{t("td.tasks.allMembers")}</option>
            {ids.map((id) => (
              <option key={id} value={id}>
                {nameOf(id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t("td.col.state")}</span>
          <select
            data-testid="filter-state"
            onChange={(event) =>
              setFilters({
                ...filters,
                state: event.target.value as DashboardFilters["state"],
                page: 1,
              })
            }
            value={filters.state}
          >
            <option value="">{t("td.tasks.allStates")}</option>
            {(Object.keys(STATE_KEY) as HopState[]).map((state) => (
              <option key={state} value={state}>
                {t(STATE_KEY[state])}
              </option>
            ))}
          </select>
        </label>
        <span className="fd-td-count" data-testid="task-count">
          {t("td.tasks.count", { count: dash.tasks.total })}
        </span>
      </div>
      {dash.tasks.rows.length === 0 ? (
        <p className="fd-td-note" data-testid="tasks-empty">
          {t("td.tasks.empty")}
        </p>
      ) : (
        <div className="fd-td-table">
          <div aria-hidden="true" className="fd-td-tr fd-td-th">
            <span>{t("td.col.member")}</span>
            <span>{t("td.col.task")}</span>
            <span>{t("td.col.state")}</span>
            <span>{t("td.col.started")}</span>
            <span>{t("td.col.duration")}</span>
            <span />
          </div>
          {dash.tasks.rows.map((row) => (
            <div
              className="fd-td-tr"
              data-testid="task-row"
              key={`${row.startedAt}-${row.member}-${row.task}`}
            >
              <span className="fd-td-who">
                <span className="fd-td-face">
                  <MemberPicture agentId={row.member} size={24} />
                </span>
                {nameOf(row.member)}
              </span>
              <span className="fd-td-task">{row.task || "–"}</span>
              <span>
                <em className="fd-td-pill" data-state={row.state}>
                  {t(STATE_KEY[row.state])}
                </em>
              </span>
              <span>
                {date(new Date(row.startedAt), {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
              <span>{duration(row.durationMs)}</span>
              <span>
                {row.hopId ? (
                  <WatchButton hopId={row.hopId} name={nameOf(row.member)} />
                ) : null}
              </span>
            </div>
          ))}
        </div>
      )}
      {pages > 1 ? (
        <div className="fd-td-pager">
          <button
            disabled={filters.page <= 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
            type="button"
          >
            {t("td.tasks.prev")}
          </button>
          <span>
            {t("td.tasks.page", {
              page: number(dash.tasks.page),
              pages: number(pages),
            })}
          </span>
          <button
            disabled={filters.page >= pages}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
            type="button"
          >
            {t("td.tasks.next")}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function Feed({
  dash,
  nameOf,
}: {
  dash: TeamDashboard;
  nameOf: (id: string) => string;
}) {
  const { t, date } = useAppLanguage();
  return (
    <section
      aria-label={t("td.feed")}
      className="fd-td-card"
      data-testid="ops-feed"
    >
      <h3>{t("td.feed")}</h3>
      {dash.feed.length === 0 ? (
        <p className="fd-td-note">{t("td.feed.empty")}</p>
      ) : (
        <ul className="fd-td-feed">
          {dash.feed.map((event) => (
            <li
              data-kind={event.kind}
              data-testid="feed-item"
              key={`${event.at}-${event.kind}-${event.member}`}
            >
              <span>
                {t(FEED_KEY[event.kind], { name: nameOf(event.member) })}
              </span>
              <time dateTime={event.at}>
                {date(new Date(event.at), {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Evals({ evals }: { evals: EvalSummary }) {
  const { t, number, date } = useAppLanguage();
  const percent = (value: number) => number(Math.round(value * 100));
  return (
    <section
      aria-label={t("td.evals")}
      className="fd-td-card"
      data-testid="evals"
    >
      <h3>{t("td.evals")}</h3>
      {evals.available ? (
        <>
          <p className="fd-td-note" data-testid="evals-date">
            {t("td.evals.run", {
              date: date(new Date(`${evals.date}T12:00:00Z`), {
                dateStyle: "medium",
              }),
              status: evals.status,
            })}
          </p>
          <ul className="fd-td-evals">
            {[
              ...evals.members,
              ...(evals.safety
                ? [{ ...evals.safety, name: t("td.evals.safety") }]
                : []),
            ].map((rate) => (
              <li data-meets={rate.meets} data-testid="eval-row" key={rate.id}>
                <span>{rate.name}</span>
                <span className="fd-td-evals-bar">
                  <i style={{ width: `${(rate.rate ?? 0) * 100}%` }} />
                </span>
                <b>{rate.rate === null ? "–" : `${percent(rate.rate)}%`}</b>
              </li>
            ))}
          </ul>
          <p className="fd-td-note">
            {t("td.evals.thresholds", {
              member: percent(evals.thresholds.member),
              safety: percent(evals.thresholds.safety),
            })}
          </p>
        </>
      ) : (
        <>
          <p className="fd-td-note" data-testid="evals-none">
            {t("td.evals.none")}
          </p>
          {evals.reason === "not-visible" ? (
            <p className="fd-td-note" data-testid="evals-not-visible">
              {t("td.evals.notVisible")}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
