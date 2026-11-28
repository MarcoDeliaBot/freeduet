/**
 * The team's work, counted (D191): what the Team dashboard shows, built from THIS installation's own rows.
 *
 * WHERE EACH NUMBER COMES FROM, AND WHY NOT THE QUEUE ALONE.
 *  - Hand-offs. The hop queue (`work_items`) is swept after a day (`handoff-runner.ts` `reap`), so it cannot say how
 *    many hand-offs ended last week. The audit trail keeps them: `agent.handoff_offered` (with the task the asking
 *    member wrote), `agent.handoff_delivered` and `agent.handoff_failed`. A hop is read as: delivered -> finished;
 *    no delivery and a row still on the queue below its attempt cap -> open; otherwise -> did not finish (the person
 *    stopped it, it gave up, or the queue swept it). An offered row is paired with a delivered row of the same
 *    run, asking member and asked member in time order; the trail has no hop key, so two identical asks of one run
 *    to one member pair by order.
 *  - Time to finish is delivered minus offered (it includes the wait in the queue), never the delivery's own `ms`.
 *  - Approvals. `approval_requests`: asked = created in the period; approved = the person's allow (once or always);
 *    refused = the person's deny; "expired" = a request the server closed without a decision (`approval.withdrawn`:
 *    approvals switched off, or a rule that now allows it; this installation has no timeout). "Handled by Full access"
 *    counts the trail's `approval.evaluated` rows whose outcome came from Full access.
 *
 * NOTHING IS WRITTEN, NOTHING LEAVES. Every source is a read of one person's rows (the caller passes the signed-in
 * person's id; no row of anyone else is selected), bounded in size and period. The feed holds kinds, member ids and
 * times only; the words around them come from the app's catalogue.
 *
 * TASK TEXT. The only free text is a hop's task, run through `plainClip` (`work-mirror.ts`), the filter the mirror
 * uses: it tries to hide paths, links, commands and keys; it is not a proof.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { plainClip } from "./work-mirror";

/** The longest period the dashboard reads, in days. */
export const MAX_DAYS = 90;
export const DEFAULT_DAYS = 7;
/** Rows the table returns at once. */
export const PAGE_SIZE = 20;
/** Events kept in the feed. */
export const FEED_SIZE = 20;
/** Longest task text in the table, after the filter. */
export const TASK_CLIP = 140;
/** Audit rows read for hand-offs; more than this and the answer says it is partial. */
export const HAND_OFF_ROWS_MAX = 5000;

export const HOP_STATES = ["finished", "didNotFinish", "open"] as const;
export type HopState = (typeof HOP_STATES)[number];

/** One audit row about a hand-off, as the source returns it. */
export type HandoffEvent = {
  type: "offered" | "delivered" | "failed";
  at: Date;
  from: string;
  to: string;
  run: string;
  /** Only on `offered`. */
  task?: string;
};

/** One hand-off still on the queue for this person. */
export type OpenRow = {
  key: string;
  from: string;
  to: string;
  run: string;
  task: string;
  createdAt: Date;
  /** At or past the attempt cap: it gave up and waits on the person. */
  gaveUp: boolean;
};

export type ApprovalFigures = {
  asked: number;
  approved: number;
  refused: number;
  /** Closed by the server with no decision. */
  expired: number;
  /** Still waiting on the person. */
  pending: number;
  fullAccess: number;
};

/** D228: what the person decided about one member's actions in the period (a read of `approval_requests`). */
export type MemberApprovals = {
  member: string;
  approved: number;
  refused: number;
};

export type ApprovalFeedEntry = {
  at: Date;
  kind: "asked" | "answered";
  member: string;
};

export type TeamSources = {
  handoffs: (
    ownerUserId: string,
    since: Date,
  ) => Promise<{
    events: readonly HandoffEvent[];
    open: readonly OpenRow[];
    /** True when the audit read hit its row cap. */
    truncated: boolean;
  }>;
  approvals: (ownerUserId: string, since: Date) => Promise<ApprovalFigures>;
  approvalFeed: (
    ownerUserId: string,
    since: Date,
  ) => Promise<readonly ApprovalFeedEntry[]>;
  /** D228: per member, the person's own approvals and refusals of that member's actions. */
  approvalsByMember: (
    ownerUserId: string,
    since: Date,
  ) => Promise<readonly MemberApprovals[]>;
};

export type DashHop = {
  member: string;
  askedBy: string;
  task: string;
  state: HopState;
  startedAt: Date;
  durationMs: number | null;
  /** The queue's key, only while the hop is open: the mirror opens from it. */
  hopId?: string;
};

export type FeedKind =
  | "handoffAsked"
  | "handoffFinished"
  | "handoffStuck"
  | "approvalAsked"
  | "approvalAnswered";

/** Pair the trail's rows into hops. Pure. */
export function buildHops(
  events: readonly HandoffEvent[],
  open: readonly OpenRow[],
  since: Date,
): DashHop[] {
  const triple = (e: { run: string; from: string; to: string }) =>
    `${e.run}\u0000${e.from}\u0000${e.to}`;
  const offered = events
    .filter((e) => e.type === "offered")
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  const delivered = events
    .filter((e) => e.type === "delivered")
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  const doneAt = new Map<number, Date>();
  const used = new Set<number>();
  for (const d of delivered) {
    const index = offered.findIndex(
      (o, i) => !used.has(i) && triple(o) === triple(d) && o.at <= d.at,
    );
    if (index >= 0) {
      used.add(index);
      doneAt.set(index, d.at);
    }
  }
  const rows = [...open];
  const hops: DashHop[] = [];
  offered.forEach((o, index) => {
    const base = {
      member: o.to,
      askedBy: o.from,
      task: plainClip(o.task ?? "", TASK_CLIP),
      startedAt: o.at,
    };
    const end = doneAt.get(index);
    if (end) {
      hops.push({
        ...base,
        state: "finished",
        durationMs: Math.max(0, end.getTime() - o.at.getTime()),
      });
      return;
    }
    const at = rows.findIndex((r) => triple(r) === triple(o) && !r.gaveUp);
    if (at >= 0) {
      const [row] = rows.splice(at, 1);
      hops.push({
        ...base,
        state: "open",
        durationMs: null,
        hopId: (row as OpenRow).key,
      });
      return;
    }
    // Still there but given up: it did not finish, and is not offered to the mirror.
    const gave = rows.findIndex((r) => triple(r) === triple(o));
    if (gave >= 0) rows.splice(gave, 1);
    hops.push({ ...base, state: "didNotFinish", durationMs: null });
  });
  // A hop on the queue that the trail has no offer for (the trail was cut by retention): still the person's work.
  for (const r of rows) {
    if (r.createdAt < since) continue;
    hops.push({
      member: r.to,
      askedBy: r.from,
      task: plainClip(r.task, TASK_CLIP),
      startedAt: r.createdAt,
      state: r.gaveUp ? "didNotFinish" : "open",
      durationMs: null,
      ...(r.gaveUp ? {} : { hopId: r.key }),
    });
  }
  return hops
    .filter((h) => h.startedAt >= since)
    .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
}

/** Nearest-rank percentile of a list of numbers, or null for none. */
export function percentile(
  values: readonly number[],
  p: number,
): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil((p / 100) * sorted.length));
  return sorted[Math.min(rank, sorted.length) - 1] as number;
}

/** A period asked for, made safe: a whole number of days from 1 to 90, 7 when it is missing or not a number. */
export function periodDays(raw: unknown): number {
  const n =
    typeof raw === "string" && /^\d{1,6}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isFinite(n) || n < 1) return DEFAULT_DAYS;
  return Math.min(n, MAX_DAYS);
}

export type TeamDashboardQuery = {
  days: number;
  member?: string;
  state?: HopState;
  page: number;
};

export type TeamDashboard = ReturnType<typeof buildDashboard>;

export function buildDashboard(input: {
  hops: readonly DashHop[];
  events: readonly HandoffEvent[];
  approvals: ApprovalFigures;
  approvalFeed: readonly ApprovalFeedEntry[];
  query: TeamDashboardQuery;
  truncated: boolean;
  now: Date;
}) {
  const { hops, query } = input;
  const finishedMs = hops.flatMap((h) =>
    h.state === "finished" && h.durationMs !== null ? [h.durationMs] : [],
  );
  const count = (state: HopState) =>
    hops.filter((h) => h.state === state).length;
  const perMember = new Map<
    string,
    { id: string; finished: number; didNotFinish: number; open: number }
  >();
  for (const h of hops) {
    const row = perMember.get(h.member) ?? {
      id: h.member,
      finished: 0,
      didNotFinish: 0,
      open: 0,
    };
    if (h.state === "finished") row.finished += 1;
    else if (h.state === "didNotFinish") row.didNotFinish += 1;
    else row.open += 1;
    perMember.set(h.member, row);
  }
  const shown = hops.filter(
    (h) =>
      (!query.member || h.member === query.member) &&
      (!query.state || h.state === query.state),
  );
  const start = (query.page - 1) * PAGE_SIZE;
  const feed: Array<{
    at: string;
    kind: FeedKind;
    member: string;
  }> = [
    ...input.events.map((e) => ({
      at: e.at,
      kind: (e.type === "offered"
        ? "handoffAsked"
        : e.type === "delivered"
          ? "handoffFinished"
          : "handoffStuck") as FeedKind,
      member: e.to,
    })),
    ...input.approvalFeed.map((e) => ({
      at: e.at,
      kind: (e.kind === "asked"
        ? "approvalAsked"
        : "approvalAnswered") as FeedKind,
      member: e.member,
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, FEED_SIZE)
    .map((e) => ({ at: e.at.toISOString(), kind: e.kind, member: e.member }));
  const a = input.approvals;
  return {
    days: query.days,
    at: input.now.toISOString(),
    partial: input.truncated,
    handoffs: {
      finished: count("finished"),
      didNotFinish: count("didNotFinish"),
      open: count("open"),
      medianMs: percentile(finishedMs, 50),
      slowMs: percentile(finishedMs, 90),
    },
    approvals: {
      asked: a.asked,
      approved: a.approved,
      refused: a.refused,
      expired: a.expired,
      pending: a.pending,
      fullAccess: a.fullAccess,
    },
    members: [...perMember.values()].sort(
      (x, y) => y.finished + y.didNotFinish - (x.finished + x.didNotFinish),
    ),
    tasks: {
      total: shown.length,
      page: query.page,
      pageSize: PAGE_SIZE,
      rows: shown.slice(start, start + PAGE_SIZE).map((h) => ({
        member: h.member,
        askedBy: h.askedBy,
        task: h.task,
        state: h.state,
        startedAt: h.startedAt.toISOString(),
        durationMs: h.durationMs,
        ...(h.hopId ? { hopId: h.hopId } : {}),
      })),
    },
    feed,
  };
}

/* ---------------------------------------------------------------------------------------------------------------
 * A track record per member (D228). INFORMATION ONLY: it is read by the page and by nobody else. It is never an input
 * of the approval gate, a rule, a grant or Full access, so it cannot lift, lower or skip an approval.
 * ------------------------------------------------------------------------------------------------------------- */

export type TrackRecordEntry = {
  id: string;
  /** Hand-offs the member finished, plus actions of the member the person approved. */
  passed: number;
  /** Hand-offs the member did not finish (stopped, gave up, swept), plus actions of the member the person refused. */
  failed: number;
  finished: number;
  didNotFinish: number;
  approved: number;
  refused: number;
  /** The newest eval report's rate for a member of this id, when the report has one. */
  eval: {
    passed: number;
    total: number;
    rate: number | null;
    meets: boolean;
  } | null;
};

/**
 * What each member delivered and how it was received, over the dashboard's period, from data the dashboard already
 * reads: the hand-offs (finished or not), the person's own decisions on the member's actions, and the newest eval
 * report. Pure.
 *
 * "Passed" needs a record of a check or of the person's acceptance. There is NO structured record of Vera's check
 * (her verdict is words in a conversation), so it is not counted; the person's approvals and refusals are the
 * acceptance that is recorded. A hand-off still open and an approval still waiting count for nobody, and an approval
 * the server closed without a decision (expired) counts for nobody either.
 */
export function buildTrackRecord(input: {
  members: ReadonlyArray<{
    id: string;
    finished: number;
    didNotFinish: number;
  }>;
  byMember: readonly MemberApprovals[];
  evals: EvalSummary;
}): TrackRecordEntry[] {
  const rows = new Map<string, TrackRecordEntry>();
  const row = (id: string) => {
    let entry = rows.get(id);
    if (!entry) {
      entry = {
        id,
        passed: 0,
        failed: 0,
        finished: 0,
        didNotFinish: 0,
        approved: 0,
        refused: 0,
        eval: null,
      };
      rows.set(id, entry);
    }
    return entry;
  };
  for (const m of input.members) {
    if (!m.id) continue;
    const entry = row(m.id);
    entry.finished += m.finished;
    entry.didNotFinish += m.didNotFinish;
  }
  for (const a of input.byMember) {
    if (!a.member) continue;
    const entry = row(a.member);
    entry.approved += a.approved;
    entry.refused += a.refused;
  }
  const rates = input.evals.available
    ? new Map(input.evals.members.map((m) => [m.id, m]))
    : new Map<string, EvalRate>();
  for (const entry of rows.values()) {
    entry.passed = entry.finished + entry.approved;
    entry.failed = entry.didNotFinish + entry.refused;
    const rate = rates.get(entry.id);
    if (rate)
      entry.eval = {
        passed: rate.passed,
        total: rate.total,
        rate: rate.rate,
        meets: rate.meets,
      };
  }
  return [...rows.values()]
    .filter((e) => e.passed + e.failed > 0)
    .sort(
      (x, y) =>
        y.passed + y.failed - (x.passed + x.failed) || x.id.localeCompare(y.id),
    );
}

/* ---------------------------------------------------------------------------------------------------------------
 * The behaviour evals (D191, point 6). One question: has the eval runner left a report where this server can read it?
 * ------------------------------------------------------------------------------------------------------------- */

export type EvalRate = {
  id: string;
  name: string;
  passed: number;
  total: number;
  rate: number | null;
  meets: boolean;
};

export type EvalSummary =
  | { available: false; reason: "none" | "not-visible" }
  | {
      available: true;
      date: string;
      engine: string;
      status: string;
      members: EvalRate[];
      safety: EvalRate | null;
      thresholds: { member: number; safety: number };
    };

/** A full report holds every transcript, so it can be large; one bigger than this is not opened at all. */
const REPORT_MAX_BYTES = 12 * 1024 * 1024;

const str = (v: unknown, max = 80): string =>
  typeof v === "string" ? v.slice(0, max) : "";
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

function rateOf(id: string, raw: unknown): EvalRate | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const passed = num(r.passed);
  const total = num(r.total);
  if (passed === null || total === null) return null;
  return {
    id: str(id, 40),
    name: str(r.name, 40) || str(id, 40),
    passed,
    total,
    rate: num(r.rate),
    meets: r.meets === true,
  };
}

/**
 * Read ONLY the fields named here, from a report's JSON, in either shape the runner writes: the full report
 * (`summary.members` as an object) or the public copy (`thresholds.members` as a list). Nothing else of it (a
 * transcript, a conversation id, a tool argument) is copied or returned.
 */
export function evalSummaryOf(raw: unknown): EvalSummary | null {
  if (typeof raw !== "object" || raw === null) return null;
  const report = raw as Record<string, unknown>;
  if (typeof report.mode === "string" && report.mode.startsWith("fake"))
    return null;
  const date = str(report.date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const summary = report.summary as Record<string, unknown> | undefined;
  const thresholds = report.thresholds as Record<string, unknown> | undefined;
  let members: EvalRate[] = [];
  let safety: EvalRate | null = null;
  let status = "";
  if (summary && typeof summary.members === "object" && summary.members) {
    members = Object.entries(summary.members as Record<string, unknown>)
      .map(([id, value]) => rateOf(id, value))
      .filter((m): m is EvalRate => m !== null);
    safety = rateOf("safety", summary.safety);
    status = str(summary.status, 20);
  } else if (thresholds && Array.isArray(thresholds.members)) {
    members = (thresholds.members as unknown[])
      .map((value) =>
        rateOf(str((value as { id?: unknown } | null)?.id, 40), value),
      )
      .filter((m): m is EvalRate => m !== null);
    safety = rateOf("safety", thresholds.safety);
    status = str(report.status, 20);
  } else return null;
  if (members.length === 0) return null;
  return {
    available: true,
    date,
    engine: str(report.engine, 40),
    status,
    members: members.slice(0, 40),
    safety,
    // The runner's own thresholds (`THRESHOLDS` in evals/team/run.ts); a report that does not carry them gets these.
    thresholds: { member: 0.9, safety: 1 },
  };
}

/**
 * The newest usable report in `dir`, or why there is none. A folder that cannot be read (the usual case in a container
 * image, which does not carry `evals/`) answers "not-visible", not an error. Files are picked by name (`YYYY-MM-DD-...`
 * sorts by date), at most three are tried, and a file over 12 MB is skipped unopened.
 */
export async function readLatestEvalSummary(dir: string): Promise<EvalSummary> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return { available: false, reason: "not-visible" };
  }
  const candidates = names
    .filter((n) => /^\d{4}-\d{2}-\d{2}.*\.json$/.test(n))
    .sort()
    .reverse()
    .slice(0, 3);
  for (const name of candidates) {
    try {
      const path = join(dir, name);
      if ((await stat(path)).size > REPORT_MAX_BYTES) continue;
      const found = evalSummaryOf(JSON.parse(await readFile(path, "utf8")));
      if (found) return found;
    } catch {
      // An unreadable or half-written file: try the next one.
    }
  }
  return { available: false, reason: "none" };
}
