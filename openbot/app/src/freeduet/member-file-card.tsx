import { useRenderTool } from "@copilotkit/react-core/v2";
import {
  OFFER_FILE_TOOL,
  type OfferedCheck,
  type OfferedFile,
  offeredFileUrl,
  readOfferedFile,
  savedFileName,
} from "@openbot/shared/member-file";
import type { PageRenderResult, RenderSize } from "@openbot/shared/page-render";
import { useState } from "react";
import { z } from "zod";
import { ToolLine } from "@/components/channels/tool-line";
import { DuetCard, Tile } from "@/components/duet/kit";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { client } from "@/lib/client";
import {
  FilePreview,
  OpenPreviewLink,
  PreviewButton,
  previewTypeOf,
} from "./file-preview";
import type { CardLanguage } from "./person-language/cards";
import { useCardLanguage, useCardText } from "./person-language/use-card-text";

/*
 * Draws the server's `offer_file` tool (server/src/freeduet/member-files.ts) as the card a member
 * leaves under its words when it has made a file on its own computer: the file's name, its size and a
 * Download button (docs/M1_PLAN.md, D38). The contract with the tool is shared/member-file.ts.
 *
 * THE FILE IS FETCHED WHEN THE BUTTON IS PRESSED, and only then. The card holds the member, the path
 * and the size, never the bytes and never a link: the request goes to the computer download route
 * (`GET /api/computers/:botId/files/download`) as the signed-in person, and that route decides again
 * who may use that Bot's computer, what the deployment's policy allows and where the path lands.
 *
 * AND IT IS SAVED, NEVER SHOWN. The answer is read as a blob whose type is forced to opaque bytes
 * whatever the server said, and handed to the browser as a download under a name made safe to save.
 * A page, a script or a drawing a member made is a file on the person's device, never a document
 * opened in this app's origin: the card has no link to follow. D244 adds Preview beside Download for
 * the types `file-preview.tsx` can show: the same bytes from the same route, drawn in a sandboxed
 * frame with no way to this origin (a page), an `<img>`, a media player or plain text. Download is
 * unchanged.
 *
 * AN HTML PAGE CARRIES THE SERVER'S CHECK (D420): a line with what the check found at computer and
 * phone width, or "not checked". The line is drawn from the tool's result, which the server wrote. The
 * two pictures are not in it: "Show pictures" renders the file as it is now, through
 * `POST /api/computers/:botId/files/render`, as the signed-in person, decided and audited as a download.
 * A session the computer routes refuse (remote) sees neither, as before.
 */

const parameters = z.object({ path: z.string().optional() });

const OPAQUE = "application/octet-stream";

/** "512 B", "1.2 MB", "340 KB": one decimal below ten of a unit, none above, in the language's own digits. */
export function fileSizeText(
  bytes: number,
  language: CardLanguage | null,
): string {
  const number = (value: number) =>
    new Intl.NumberFormat(language ?? undefined, {
      maximumFractionDigits: value < 10 ? 1 : 0,
    }).format(value);
  if (bytes < 1024) return `${number(bytes)} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  // 1023.6 KB is shown as 1 MB, not as "1,024 KB".
  while (Math.round(value) >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${number(value)} ${units[unit]}`;
}

/** Hands the bytes to the browser as a file to save, and nothing else: no link, no tab, no frame. */
export function save(bytes: Blob, name: string) {
  const url = URL.createObjectURL(bytes.slice(0, bytes.size, OPAQUE));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/** The file as it is now, rendered at both widths, asked with the person's own session. */
function PagePictures({ botId, path }: { botId: string; path: string }) {
  const t = useCardText();
  const [state, setState] = useState<"closed" | "busy" | "open">("closed");
  const [pictures, setPictures] = useState<
    { size: RenderSize; source: string }[]
  >([]);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    if (state === "open") {
      setState("closed");
      setPictures([]);
      return;
    }
    setState("busy");
    setFailed(false);
    try {
      const response = await client(
        `/api/computers/${encodeURIComponent(botId)}/files/render`,
        { method: "POST", body: { path } },
      );
      const result = (await response.json()) as PageRenderResult;
      const taken = result.sizes.flatMap((report) =>
        report.screenshot?.mimeType === "image/jpeg"
          ? [
              {
                size: report.size,
                source: `data:image/jpeg;base64,${report.screenshot.base64}`,
              },
            ]
          : [],
      );
      if (taken.length === 0) throw new Error("no picture");
      setPictures(taken);
      setState("open");
    } catch {
      setFailed(true);
      setState("closed");
    }
  }

  return (
    <>
      <button
        aria-expanded={state === "open"}
        className="type-label inline-flex min-h-11 items-center font-semibold text-duet-ink underline underline-offset-2 disabled:opacity-50"
        disabled={state === "busy"}
        onClick={toggle}
        type="button"
      >
        {state === "busy"
          ? t("file.check.taking")
          : state === "open"
            ? t("file.check.hide")
            : t("file.check.show")}
      </button>
      {failed ? (
        <p className="type-label w-full text-duet-red" role="alert">
          {t("file.check.noPictures")}
        </p>
      ) : null}
      {state === "open" ? (
        <div className="flex w-full flex-wrap items-start gap-3">
          {pictures.map(({ size, source }) => (
            <img
              alt={
                size === "phone"
                  ? t("file.check.phonePicture")
                  : t("file.check.computerPicture")
              }
              className={`h-auto rounded-lg shadow-[inset_0_0_0_1px_var(--duet-hair)] ${size === "phone" ? "w-32" : "w-full max-w-md"}`}
              key={size}
              src={source}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

/** What the server's check found, and the way to the pictures. */
function CheckLine({
  check,
  botId,
  path,
}: {
  check: OfferedCheck;
  botId: string;
  path: string;
}) {
  const t = useCardText();
  const user = useCurrentUser();
  // The computer routes refuse a remote session, and its card stays as it was.
  if (!user.data || user.data.remote === true) return null;
  const found =
    check.status !== "checked"
      ? t("file.check.not")
      : [
          check.errors === 0
            ? t("file.check.clean")
            : t("file.check.errors", { count: check.errors }),
          check.points > 0
            ? t("file.check.points", { count: check.points })
            : null,
        ]
          .filter(Boolean)
          .join(", ");
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3">
      <p
        className={`type-label ${check.status === "checked" && check.errors > 0 ? "font-semibold text-duet-red" : "text-duet-ink-3"}`}
        data-page-check={check.status}
      >
        {check.status === "checked"
          ? `${t("file.check.done")}: ${found}`
          : found}
      </p>
      <PagePictures botId={botId} path={path} />
    </div>
  );
}

/** The card for one offered file. */
export function MemberFileCard({ file }: { file: OfferedFile }) {
  const t = useCardText();
  const language = useCardLanguage();
  const [state, setState] = useState<"idle" | "busy" | "started">("idle");
  const [error, setError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const name = savedFileName(file.name);
  const previewable = previewTypeOf(name) !== null;

  async function download() {
    setState("busy");
    setError(null);
    try {
      const response = await client(offeredFileUrl(file), {
        fallback: t("file.couldNot"),
      });
      save(await response.blob(), name);
      setState("started");
    } catch (failure) {
      // The route's own sentence says what is wrong (a file that is gone, a computer that is not
      // running); a network failure has only the browser's, which says nothing to this person.
      setError(
        failure instanceof Error && !(failure instanceof TypeError)
          ? failure.message
          : t("file.couldNot"),
      );
      setState("idle");
    }
  }

  return (
    <DuetCard aria-label={name} className="px-4 py-3" role="region">
      <div className="flex flex-wrap items-center gap-3">
        <Tile icon="file" />
        <div className="min-w-[10rem] flex-1">
          <p className="type-row font-semibold [overflow-wrap:anywhere]">
            {name}
          </p>
          <p className="type-label text-duet-ink-3">
            {fileSizeText(file.bytes, language)}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <OpenPreviewLink botId={file.botId} path={file.path} />
          {previewable ? (
            <PreviewButton
              onClick={() => setPreviewing((open) => !open)}
              open={previewing}
            />
          ) : null}
          <button
            className="type-label min-h-11 shrink-0 rounded-full bg-duet-black px-4 py-2 font-semibold text-duet-on-black transition-[filter,transform,opacity] hover:brightness-125 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50"
            disabled={state === "busy"}
            onClick={download}
            type="button"
          >
            {state === "busy" ? t("file.downloading") : t("file.download")}
          </button>
        </div>
      </div>
      {file.check ? (
        <CheckLine botId={file.botId} check={file.check} path={file.path} />
      ) : null}
      {error ? (
        <p className="type-label mt-2 text-duet-red" role="alert">
          {error}
        </p>
      ) : null}
      {state === "started" ? (
        <p
          className="type-label mt-2 font-semibold text-duet-green"
          role="status"
        >
          {t("file.started")}
        </p>
      ) : null}
      {previewing && previewable ? (
        <FilePreview
          botId={file.botId}
          bytes={file.bytes}
          name={name}
          onClose={() => setPreviewing(false)}
          path={file.path}
        />
      ) : null}
    </DuetCard>
  );
}

/** The tool's line while the server looks at the file: its own component, so it can read the card language. */
function GettingFileLine() {
  const t = useCardText();
  return <ToolLine label={t("file.running")} running />;
}

export function MemberFileTool() {
  useRenderTool({
    name: OFFER_FILE_TOOL,
    parameters,
    render: ({ result, status }) => {
      if (status !== "complete" && result === undefined)
        return <GettingFileLine />;
      const file = readOfferedFile(result);
      // Nothing for a refusal: the member is told what to fix and says so in its own words.
      return file ? <MemberFileCard file={file} /> : null;
    },
  });
  return null;
}
