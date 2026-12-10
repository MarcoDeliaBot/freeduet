import { queryOptions } from "@tanstack/react-query";
import { mascotKeyOf } from "@/freeduet/wide/mascot";
import { client } from "@/lib/client";

/*
 * The Team dashboard (D191): the server counts (`server/src/freeduet/team-dashboard.ts`), this file only reads the
 * answer and does the sums a picture needs (a donut's arcs, a bar's widths, a duration in words).
 */

export type HopState = "finished" | "didNotFinish" | "open";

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

export type FeedKind =
  | "handoffAsked"
  | "handoffFinished"
  | "handoffStuck"
  | "approvalAsked"
  | "approvalAnswered";

/** D228: one member's record over the period. Information only; the server never reads it for an approval. */
export type TrackRecordEntry = {
  id: string;
  passed: number;
  failed: number;
  finished: number;
  didNotFinish: number;
  approved: number;
  refused: number;
  eval: {
    passed: number;
    total: number;
    rate: number | null;
    meets: boolean;
  } | null;
};

export type TeamDashboard = {
  days: number;
  at: string;
  partial: boolean;
  handoffs: {
    finished: number;
    didNotFinish: number;
    open: number;
    medianMs: number | null;
    slowMs: number | null;
  };
  approvals: {
    asked: number;
    approved: number;
    refused: number;
    expired: number;
    pending: number;
    fullAccess: number;
  };
  members: Array<{
    id: string;
    finished: number;
    didNotFinish: number;
    open: number;
  }>;
  tasks: {
    total: number;
    page: number;
    pageSize: number;
    rows: Array<{
      member: string;
      askedBy: string;
      task: string;
      state: HopState;
      startedAt: string;
      durationMs: number | null;
      hopId?: string;
    }>;
  };
  feed: Array<{ at: string; kind: FeedKind; member: string }>;
  trackRecord: TrackRecordEntry[];
  evals: EvalSummary;
};

export type DashboardFilters = {
  days: 7 | 30 | 90;
  member: string;
  state: "" | HopState;
  page: number;
};

export const PERIODS = [7, 30, 90] as const;

export const teamDashboardQueryOptions = (filters: DashboardFilters) =>
  queryOptions({
    queryKey: ["freeduet", "team-dashboard", filters],
    queryFn: () => {
      const query = new URLSearchParams({ days: String(filters.days) });
      if (filters.member) query.set("member", filters.member);
      if (filters.state) query.set("state", filters.state);
      if (filters.page > 1) query.set("page", String(filters.page));
      return client<TeamDashboard>(
        `/api/freeduet/team-dashboard?${query}`,
        "team-dashboard",
        { fallback: "Could not read the team's work." },
      );
    },
    retry: false,
    // A count of the past: a minute is fresh enough, and nothing polls.
    staleTime: 60_000,
  });

/** A colour for each drawn member: the accessory's hue (the bubbles are all the same blue). Others get the accent. */
const MEMBER_COLOUR: Readonly<Record<string, string>> = {
  iris: "#6430ab",
  leo: "#d9822b",
  otto: "#2f7fb8",
  portia: "#8a4a2d",
  penny: "#3f9a5b",
  jules: "#c2417d",
  wren: "#7a8a2f",
  gus: "#6b7280",
  basil: "#2f8f83",
  vera: "#b3382c",
  mark: "#d4a017",
  video: "#7c3aed",
  rex: "#4b5fc9",
  ada: "#0f8aa8",
  kai: "#e0603a",
  lumi: "#c04fb0",
  dax: "#3a4a6b",
  sofia: "#9c3f6e",
};

export function memberColour(agentId: string): string {
  const key = mascotKeyOf(agentId);
  return (key && MEMBER_COLOUR[key]) || "var(--duet-accent)";
}

/** The word-free parts of a duration: the catalogue says the units. */
export function durationParts(ms: number): {
  unit: "s" | "m" | "h" | "d";
  count: number;
} {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return { unit: "s", count: seconds };
  const minutes = Math.round(seconds / 60);
  if (minutes < 180) return { unit: "m", count: minutes };
  const hours = Math.round(minutes / 60);
  if (hours < 48) return { unit: "h", count: hours };
  return { unit: "d", count: Math.round(hours / 24) };
}

export type Slice = {
  key: "approved" | "refused" | "expired" | "fullAccess";
  value: number;
  /** Arc start and length as a share of the circle (0 to 1). */
  from: number;
  share: number;
};

/** The donut's slices from the approval figures; empty when nothing was resolved. */
export function donutSlices(a: TeamDashboard["approvals"]): Slice[] {
  const parts: Array<[Slice["key"], number]> = [
    ["approved", a.approved],
    ["refused", a.refused],
    ["expired", a.expired],
    ["fullAccess", a.fullAccess],
  ];
  const total = parts.reduce((sum, [, v]) => sum + v, 0);
  if (total === 0) return [];
  let from = 0;
  return parts
    .filter(([, v]) => v > 0)
    .map(([key, value]) => {
      const share = value / total;
      const slice = { key, value, from, share };
      from += share;
      return slice;
    });
}
