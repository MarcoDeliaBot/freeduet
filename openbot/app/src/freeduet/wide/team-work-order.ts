import type { WorkStatus } from "@/freeduet/work-status/status";

/*
 * D213: the team column follows who is working. Iris stays first; every member with open work
 * follows, in the order his work started; everyone else keeps the usual order. The working group
 * only grows while any work is open (a member who just finished keeps his place, so the list does
 * not jump), and is emptied when no hop is open for anyone. Pure: the hook in team-column.tsx only
 * holds the previous group between renders.
 */

/** Members with open work (a hop that is not done, or a member the server says is not idle), earliest start first. */
export function openWorkers(data: WorkStatus | undefined): string[] {
  const start = new Map<string, number>();
  const note = (id: string, iso: string | null) => {
    const at = iso ? new Date(iso).getTime() : Number.POSITIVE_INFINITY;
    const time = Number.isNaN(at) ? Number.POSITIVE_INFINITY : at;
    const old = start.get(id);
    if (old === undefined || time < old) start.set(id, time);
  };
  for (const hop of data?.handoffs ?? [])
    if (hop.state !== "done") note(hop.toBotId, hop.since);
  for (const member of data?.members ?? [])
    if (member.state !== "idle") note(member.agentId, member.since);
  return [...start.entries()]
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
    .map(([id]) => id);
}

/**
 * The working group after this reading: empty when nobody has open work; otherwise the previous group
 * (kept even for a member who finished) with any new worker added below. Without a reading yet, unchanged.
 */
export function nextWorkingGroup(
  previous: readonly string[],
  data: WorkStatus | undefined,
): string[] {
  if (!data) return [...previous];
  const open = openWorkers(data);
  if (open.length === 0) return [];
  return [...previous, ...open.filter((id) => !previous.includes(id))];
}

/** The team in the column's order: the head first, then the working group, then everyone else as given. */
export function orderByWork<T extends { id: string }>(
  team: readonly T[],
  headId: string | undefined,
  group: readonly string[],
): T[] {
  if (group.length === 0) return [...team];
  const head = team.filter((member) => member.id === headId);
  const working = group
    .map((id) => team.find((member) => member.id === id))
    .filter((member): member is T => !!member && member.id !== headId);
  const placed = new Set([...head, ...working].map((member) => member.id));
  return [...head, ...working, ...team.filter((m) => !placed.has(m.id))];
}
