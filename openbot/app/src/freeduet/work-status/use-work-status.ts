import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { channelListQueryOptions } from "@/lib/channels/queries";
import {
  WORK_POLL_MS,
  workPollInterval,
  workStatusQueryOptions,
} from "./status";

/**
 * D233: the one read of who is working, for the strip, Iris's ring, the work card and the team column.
 *
 * The server answer (`GET /api/freeduet/work-status`) used to be asked again only while it already held open work, so a
 * hand-off or a turn that began after an idle answer was found only on focus: the strip said "nobody" while the column
 * (which reads the conversation roster's busy flag) said "working". Now a busy conversation in the roster, which the
 * app already holds and refreshes, also makes this ask again at once and every 5 s while it lasts. The roster is read
 * from the cache only (`enabled: false`): this never asks for it.
 */
export function useWorkStatus() {
  const roster = useInfiniteQuery({
    ...channelListQueryOptions(),
    enabled: false,
  });
  const anyBusy = (roster.data ?? []).some((channel) => channel?.busy);
  const status = useQuery({
    ...workStatusQueryOptions(),
    refetchInterval: (query) =>
      workPollInterval(query.state.data) || (anyBusy ? WORK_POLL_MS : false),
  });
  const { refetch } = status;
  useEffect(() => {
    if (anyBusy) void refetch();
  }, [anyBusy, refetch]);
  return status;
}
