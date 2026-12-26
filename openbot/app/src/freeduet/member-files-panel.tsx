import { offeredFileUrl, savedFileName } from "@openbot/shared/member-file";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DuetCard, Tile } from "@/components/duet/kit";
import { client } from "@/lib/client";
import { useAppLanguage } from "./i18n/provider";
import {
  FilePreview,
  OpenPreviewLink,
  PreviewButton,
  previewTypeOf,
} from "./file-preview";
import { save } from "./member-file-card";
import "./light/tokens.css";

/*
 * The Files panel of one member (docs/M1_PLAN.md, D194): the finished work in that member's `out`
 * folder, read only, with Download for each file, so the person never needs a path in a computer
 * they cannot reach.
 *
 * WHAT IT ASKS. `GET /api/computers/:botId/files/finished`: names, sizes and times, no content.
 * That route answers only the person who may use that Bot's computer, under the same decision and
 * audit as a download. The bytes are fetched when Download is pressed, through the download route as
 * it is, and handed to the browser as a file to save, never opened here (as the file card does).
 * A path that is not under `out/` or holds `..` is drawn with no Download at all.
 *
 * D244: Preview next to Download for the types `file-preview.tsx` can show (the bytes come from the same
 * download route, shown in a closed box, never in this app's origin), and "Download all (zip)" for the
 * whole out folder from `GET /api/computers/:botId/files/finished/zip`, saved like a download.
 */

export type FinishedFile = {
  path: string;
  name: string;
  bytes: number;
  modifiedMs: number;
};

type Finished = { files: FinishedFile[]; truncated: boolean };

/** The only paths the panel offers a Download for: inside the out folder, no `..`, no hidden part. */
export function isFinishedPath(path: string): boolean {
  if (!path.startsWith("out/")) return false;
  return !path.split("/").some((part) => part === ".." || part === "");
}

/** The route that zips the whole out folder (D244): out/ only, decided and audited as a download. */
export const zipUrl = (botId: string) =>
  `/api/computers/${encodeURIComponent(botId)}/files/finished/zip`;

export const finishedFilesQueryKey = (botId: string) =>
  ["member-finished-files", botId] as const;

export function finishedFilesQueryOptions(botId: string) {
  return {
    queryKey: finishedFilesQueryKey(botId),
    queryFn: async (): Promise<Finished> => {
      const response = await client(
        `/api/computers/${encodeURIComponent(botId)}/files/finished`,
      );
      const body = (await response.json()) as Partial<Finished>;
      return {
        files: Array.isArray(body.files) ? body.files : [],
        truncated: body.truncated === true,
      };
    },
  };
}

/** "512 B", "1.2 MB": one decimal below ten of a unit, in the app language's own digits. */
function sizeText(
  bytes: number,
  number: (value: number, options?: Intl.NumberFormatOptions) => string,
): string {
  const digits = (value: number) =>
    number(value, { maximumFractionDigits: value < 10 ? 1 : 0 });
  if (bytes < 1024) return `${digits(bytes)} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (Math.round(value) >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${digits(value)} ${units[unit]}`;
}

export function FileRow({
  botId,
  file,
}: {
  botId: string;
  file: FinishedFile;
}) {
  const { t, number, date } = useAppLanguage();
  const [state, setState] = useState<"idle" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const offerable = isFinishedPath(file.path);
  const previewable = offerable && previewTypeOf(file.name) !== null;

  async function download() {
    setState("busy");
    setError(null);
    try {
      const response = await client(
        offeredFileUrl({ botId, path: file.path }),
        { fallback: t("files.downloadError") },
      );
      save(await response.blob(), savedFileName(file.name));
    } catch (failure) {
      setError(
        failure instanceof Error && !(failure instanceof TypeError)
          ? failure.message
          : t("files.downloadError"),
      );
    }
    setState("idle");
  }

  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-3">
        <Tile icon="file" />
        <div className="min-w-[10rem] flex-1">
          <p className="type-row font-semibold [overflow-wrap:anywhere]">
            {file.name}
          </p>
          <p className="type-label text-duet-ink-3">
            {t("files.size", { size: sizeText(file.bytes, number) })}
            {" · "}
            {t("files.modified", {
              when: date(new Date(file.modifiedMs), {
                dateStyle: "medium",
                timeStyle: "short",
              }),
            })}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {offerable ? (
            <OpenPreviewLink botId={botId} path={file.path} />
          ) : null}
          {previewable ? (
            <PreviewButton
              onClick={() => setPreviewing((open) => !open)}
              open={previewing}
            />
          ) : null}
          {offerable ? (
            <button
              className="type-label min-h-11 shrink-0 rounded-full bg-duet-black px-4 py-2 font-semibold text-duet-on-black transition-[filter,transform,opacity] hover:brightness-125 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50"
              disabled={state === "busy"}
              onClick={download}
              type="button"
            >
              {state === "busy" ? t("files.downloading") : t("files.download")}
            </button>
          ) : null}
        </div>
      </div>
      {error ? (
        <p className="type-label mt-2 text-duet-red" role="alert">
          {error}
        </p>
      ) : null}
      {previewing && previewable ? (
        <FilePreview
          botId={botId}
          bytes={file.bytes}
          name={file.name}
          onClose={() => setPreviewing(false)}
          path={file.path}
        />
      ) : null}
    </li>
  );
}

/** The "Download all (zip)" of one member's out folder, saved like any download (shared with the all-members page, D255). */
export function useFilesZip(botId: string) {
  const { t } = useAppLanguage();
  const [zipping, setZipping] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);
  async function downloadZip() {
    setZipping(true);
    setZipError(null);
    try {
      const response = await client(zipUrl(botId), {
        fallback: t("files.zipError"),
      });
      save(await response.blob(), "out.zip");
    } catch (failure) {
      setZipError(
        failure instanceof Error && !(failure instanceof TypeError)
          ? failure.message
          : t("files.zipError"),
      );
    }
    setZipping(false);
  }
  return { zipping, zipError, downloadZip };
}

/** The panel for one member: `botId` is its agent id, `name` the name the words use. */
export function MemberFilesPanel({
  botId,
  name,
}: {
  botId: string;
  name: string;
}) {
  const { t, number } = useAppLanguage();
  const files = useQuery(finishedFilesQueryOptions(botId));
  const { zipping, zipError, downloadZip } = useFilesZip(botId);

  return (
    <div className="mt-6 flex flex-col gap-4" data-testid="member-files">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="type-sub min-w-[12rem] flex-1 text-duet-ink-2">
          {t("files.lead", { name })}
        </p>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {files.data && files.data.files.length > 0 ? (
            <button
              className="type-label min-h-11 shrink-0 rounded-full bg-duet-black px-4 py-2 font-semibold text-duet-on-black transition-[filter,transform,opacity] hover:brightness-125 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50"
              disabled={zipping}
              onClick={() => void downloadZip()}
              type="button"
            >
              {zipping ? t("files.zipping") : t("files.zip")}
            </button>
          ) : null}
          <button
            className="type-label min-h-11 shrink-0 rounded-full px-4 py-2 font-semibold text-duet-ink outline-none shadow-[inset_0_0_0_1px_var(--duet-hair)] transition-colors hover:bg-duet-card focus-visible:ring-3 focus-visible:ring-duet-violet/40 disabled:opacity-50"
            disabled={files.isFetching}
            onClick={() => void files.refetch()}
            type="button"
          >
            {files.isFetching ? t("files.refreshing") : t("files.refresh")}
          </button>
        </div>
      </div>
      {zipError ? (
        <p className="type-label text-duet-red" role="alert">
          {zipError}
        </p>
      ) : null}
      {files.isPending ? (
        <p className="type-sub text-duet-ink-3" role="status">
          {t("files.loading")}
        </p>
      ) : files.error ? (
        <p className="type-sub text-duet-red" role="alert">
          {files.error instanceof Error && !(files.error instanceof TypeError)
            ? files.error.message
            : t("files.loadError")}
        </p>
      ) : files.data.files.length === 0 ? (
        <DuetCard className="px-4 py-4" role="status">
          <p className="type-sub text-duet-ink-2">
            {t("files.empty", { name })}
          </p>
        </DuetCard>
      ) : (
        <DuetCard className="px-4 py-2">
          <ul className="divide-y divide-duet-hair">
            {files.data.files.map((file) => (
              <FileRow botId={botId} file={file} key={file.path} />
            ))}
          </ul>
          {files.data.truncated ? (
            <p className="type-label py-2 text-duet-ink-3">
              {t("files.more", { count: number(files.data.files.length) })}
            </p>
          ) : null}
        </DuetCard>
      )}
    </div>
  );
}
