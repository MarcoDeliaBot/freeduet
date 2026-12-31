/** D479: the calls behind "Delete for good" (server: channels/delete-forever-routes.ts). */
import { queryOptions } from "@tanstack/react-query";
import { client, tryClient } from "@/lib/client";
import type { MessageId } from "../i18n/catalogs";
import type { DeleteForeverTarget } from "./store";

export type DeleteForeverAnswer = {
  deleted: string[];
  refused: { channelId: string; reason: string }[];
  filesRemoved: boolean;
  /** False where no service is set up that could remove the files left. */
  filesRemovable: boolean;
  unclear: number;
};

export type DeleteForeverStatus = {
  hidden: number;
  filesPending: number;
  /** False where no service is set up that could remove the pending files. */
  filesRemovable: boolean;
};

export const deleteForeverKeys = { status: ["delete-forever"] as const };

export function deleteForeverStatusOptions() {
  return queryOptions({
    queryKey: deleteForeverKeys.status,
    queryFn: async (): Promise<DeleteForeverStatus> => {
      const response = await client("/api/freeduet/delete-forever", {
        fallback: "Couldn't check the deleted conversations.",
      });
      return (await response.json()) as DeleteForeverStatus;
    },
    // Absent with CopilotKit Intelligence on: the section then draws nothing.
    retry: false,
  });
}

const REASONS: Record<string, MessageId> = {
  not_found: "roster.deleteForever.why.notFound",
  package: "roster.deleteForever.why.package",
  shared: "roster.deleteForever.why.shared",
  running: "roster.deleteForever.why.running",
  approval: "roster.deleteForever.why.approval",
  routine: "roster.deleteForever.why.routine",
  standing_job: "roster.deleteForever.why.standingJob",
  check_in: "roster.deleteForever.why.checkIn",
  connection: "roster.deleteForever.why.connection",
  no_pairing: "roster.deleteForever.why.noPairing",
};

/** Whether this app has a sentence of its own for the code. */
export const knowsReason = (reason: string | undefined): boolean =>
  Boolean(reason && REASONS[reason]);

/** The sentence for a refusal, or the general one for a code this app does not know. */
export const refusalMessage = (reason: string | undefined): MessageId =>
  (reason && REASONS[reason]) || "roster.deleteForever.failed";

/** A refused single deletion is an answer too: only an answer without the lists is a failure. */
export async function deleteForever(
  target: DeleteForeverTarget,
): Promise<
  DeleteForeverAnswer | { code: string | undefined; error: string | undefined }
> {
  const path =
    target.kind === "one"
      ? `/api/freeduet/delete-forever/${encodeURIComponent(target.channelId)}`
      : "/api/freeduet/delete-forever/hidden";
  const response = await tryClient(path, {
    method: "POST",
    body: { confirm: true },
  });
  const body = (await response.json().catch(() => null)) as
    | (Partial<DeleteForeverAnswer> & { code?: string; error?: string })
    | null;
  if (body && Array.isArray(body.deleted)) return body as DeleteForeverAnswer;
  return { code: body?.code, error: body?.error };
}
