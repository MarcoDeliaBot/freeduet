import { offeredFileUrl } from "@openbot/shared/member-file";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { client } from "@/lib/client";
import { useAppLanguage } from "./i18n/provider";

/*
 * A preview of a member's finished file (docs/M1_PLAN.md, D244), next to Download on the file card
 * and in the Files panel.
 *
 * WHAT IS SHOWN, BY NAME. The extension decides, never the bytes and never the type the server said:
 * a page (.html .htm) in a sandboxed frame; an image (.png .jpg .jpeg .gif .webp .svg) in an `<img>`;
 * video (.mp4 .webm) and audio (.mp3 .wav .ogg) in the browser's own player; text (.md .txt .json
 * .csv) as plain text. Anything else has no Preview button.
 *
 * THE BYTES come from the download route as they do for Download (`GET /api/computers/:botId/files/
 * download`): the same person check, decision and audit. Each blob is given the type the extension
 * says, not the server's `application/octet-stream`, only so the browser can show it.
 *
 * A PAGE RUNS IN A CLOSED BOX. `sandbox="allow-scripts"` and nothing else: no `allow-same-origin`
 * (the page gets an opaque origin, so it has no cookies, no storage and no reach into this app's
 * DOM), no `allow-top-navigation`, no popups, no forms, no modals. The page is handed over as
 * `srcdoc`, with a Content-Security-Policy `<meta>` put first and the same policy in the frame's
 * `csp` attribute where the browser supports it: the page fetches nothing (no `connect`,
 * no `form-action`, no frames, images/media/fonts only from `data:` and `blob:`). The app hands the
 * page nothing of its own or of the person's.
 *
 * WHERE THE FRAME MAY GO is not this policy's: a document cannot limit its own navigation. The app's
 * own document does (`frame-src 'self' blob:` in `app/index.html`, D418), and the `srcdoc` inherits it,
 * so a request to another web address is not sent: no path, query or form body goes that way.
 *
 * DATA CAN STILL LEAVE, and a page written for it can send what the file holds and what the person
 * types into it: in a host name (the browser still connects for a refused navigation, and follows a
 * `preconnect` or `dns-prefetch` hint added by script), and by WebRTC. What else this does not stop is
 * in SECURITY.md: the page can burn CPU, make noise, fill its own box, and try to fool the person (a
 * fake form drawn inside it).
 *
 * TEXT IS TEXT: `.md`, `.json`, `.csv` are put in a `<pre>` as a React text child, never parsed as
 * HTML or Markdown. An SVG is shown through `<img>`, where a browser runs no script.
 */

export const PREVIEW_MAX_BYTES = 10 * 1024 * 1024;
/** Text longer than this is cut on screen (the file itself is whole in Download). */
export const PREVIEW_TEXT_CHARS = 200_000;

/** Exactly the permission a previewed page gets: scripts, and nothing else. */
export const PREVIEW_SANDBOX = "allow-scripts";

/** The policy of a previewed page: nothing is loaded from the network. A request by navigation is refused by the app's policy (D418). */
export const PREVIEW_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' blob: data:",
  "style-src 'unsafe-inline' data: blob:",
  "img-src data: blob:",
  "media-src data: blob:",
  "font-src data: blob:",
  "connect-src 'none'",
  "form-action 'none'",
  "frame-src 'none'",
].join("; ");

export type PreviewKind = "page" | "image" | "video" | "audio" | "text";

const TYPES: Record<string, { kind: PreviewKind; mime: string }> = {
  html: { kind: "page", mime: "text/html" },
  htm: { kind: "page", mime: "text/html" },
  png: { kind: "image", mime: "image/png" },
  jpg: { kind: "image", mime: "image/jpeg" },
  jpeg: { kind: "image", mime: "image/jpeg" },
  gif: { kind: "image", mime: "image/gif" },
  webp: { kind: "image", mime: "image/webp" },
  svg: { kind: "image", mime: "image/svg+xml" },
  mp4: { kind: "video", mime: "video/mp4" },
  webm: { kind: "video", mime: "video/webm" },
  mp3: { kind: "audio", mime: "audio/mpeg" },
  wav: { kind: "audio", mime: "audio/wav" },
  ogg: { kind: "audio", mime: "audio/ogg" },
  md: { kind: "text", mime: "text/plain" },
  txt: { kind: "text", mime: "text/plain" },
  json: { kind: "text", mime: "text/plain" },
  csv: { kind: "text", mime: "text/plain" },
};

/** What a file name can be previewed as, or null: only the extension is read. */
export function previewTypeOf(
  name: string,
): { kind: PreviewKind; mime: string } | null {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return null;
  return TYPES[name.slice(dot + 1).toLowerCase()] ?? null;
}

/*
 * A `srcdoc` document takes the APP's address as its base, so `href="#two"` would load the app inside
 * the frame instead of moving to the section, and so would a link to another file. This small script
 * takes the click on a relative link: a `#` link moves inside the document, any other relative link
 * leads nowhere. A link the page handles itself (`preventDefault`) is left to the page, and a full web
 * address is left to the app's frame policy, which refuses the request. It needs no permission beyond
 * `allow-scripts`.
 */
const LINKS_SCRIPT = `<script>window.addEventListener("click", function (event) {
var target = event.composedPath()[0];
var link = target && target.closest ? target.closest("a[href], area[href]") : null;
if (!link || event.defaultPrevented) return;
var href = link.getAttribute("href").trim();
if (/^([a-z][a-z0-9+.-]*:|\\/\\/)/i.test(href)) return;
event.preventDefault();
if (href.charAt(0) !== "#") return;
var name = href.slice(1);
try { name = decodeURIComponent(name); } catch (error) {}
location.hash = href.slice(1);
var section = document.getElementById(name) || document.getElementsByName(name)[0];
if (section) section.scrollIntoView();
else if (!name) window.scrollTo(0, 0);
});</script>`;

/**
 * The page as the frame gets it: a fresh doctype and the policy `<meta>` first, then the page. The
 * page's own doctype is dropped (a second one would only be ignored), so the policy always comes
 * before any of the page's scripts, and the page stays in standards mode.
 */
export function previewDocument(html: string, appScript?: string): string {
  const body = html
    .replace(/^\uFEFF?\s*<!doctype[^>]*>/i, "")
    // A refresh and the hints that make the browser look a name up or connect early: the policy does not
    // cover them, so they are taken out of the markup (not out of script).
    .replace(/<meta\b[^>]*\bhttp-equiv\s*=\s*["']?refresh\b[^>]*>/gi, "")
    .replace(
      /<link\b[^>]*\brel\s*=\s*["']?[^"'>]*\b(?:dns-prefetch|preconnect|prefetch|prerender)\b[^>]*>/gi,
      "",
    );
  // The app's own script (point mode, D415) goes after the policy and before anything of the page.
  const first = appScript ? `<script>${appScript}</script>` : "";
  return `<!doctype html><meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">${LINKS_SCRIPT}${first}${body}`;
}

/** The bytes of a previewed file, from the download route: one fetch path for every preview. */
export async function fetchPreviewBlob(
  botId: string,
  path: string,
  fallback: string,
): Promise<Blob> {
  const response = await client(offeredFileUrl({ botId, path }), { fallback });
  return response.blob();
}

/** The closed box: scripts yes, same-origin never. `csp` is the same policy, for browsers that read it. */
export function PreviewFrame(
  props: Pick<
    ComponentProps<"iframe">,
    "className" | "ref" | "srcDoc" | "style" | "title"
  >,
) {
  return (
    <iframe
      {...props}
      {...{ csp: PREVIEW_CSP }}
      referrerPolicy="no-referrer"
      sandbox={PREVIEW_SANDBOX}
      title={props.title}
    />
  );
}

const SELF_CONTAINED = /^(?:data:|blob:|#|about:|javascript:|mailto:)/i;

/**
 * True when the page points at a file next to it (`src="game.js"`, `<link href="style.css">`):
 * the frame has no folder to read them from, so the page would show half-empty. A web address does
 * not count as "next to it": the policy blocks it, and the page is shown as it can be.
 */
export function usesOtherFiles(html: string): boolean {
  const relative = (value: string) => {
    const v = value.trim();
    if (!v || SELF_CONTAINED.test(v)) return false;
    if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith("//")) return false;
    return true;
  };
  for (const match of html.matchAll(
    /<(?:script|img|source|audio|video|iframe|embed)\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
  )) {
    if (relative(match[1] ?? match[2] ?? match[3] ?? "")) return true;
  }
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(
      match[0],
    );
    if (href && relative(href[1] ?? href[2] ?? href[3] ?? "")) return true;
  }
  return false;
}

type Shown =
  | { state: "loading" }
  | { state: "tooBig" }
  | { state: "error"; message: string }
  | { state: "page"; srcDoc: string; others: boolean }
  | { state: "media"; kind: "image" | "video" | "audio"; url: string }
  | { state: "text"; text: string; cut: boolean };

/**
 * The preview of one file, under its row or card. The bytes are asked for when it opens, and every
 * blob URL made is let go when it closes.
 */
export function FilePreview({
  botId,
  path,
  name,
  bytes,
  onClose,
}: {
  botId: string;
  path: string;
  name: string;
  bytes: number;
  onClose: () => void;
}) {
  const { t } = useAppLanguage();
  const [shown, setShown] = useState<Shown>({ state: "loading" });
  const type = previewTypeOf(name);
  // The words are read when needed, not a reason to fetch again when the translator is rebuilt.
  const words = useRef(t);
  words.current = t;

  // The server's own sentence for a refusal (a computer that is not running, a rule); a network failure has
  // only the browser's, which says nothing to this person.
  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    async function run() {
      if (!type)
        return setShown({
          state: "error",
          message: words.current("files.previewError"),
        });
      if (bytes > PREVIEW_MAX_BYTES) return setShown({ state: "tooBig" });
      try {
        const blob = await fetchPreviewBlob(
          botId,
          path,
          words.current("files.previewError"),
        );
        if (cancelled) return;
        // The size said in the list can be old: the bytes that came are the ones that count.
        if (blob.size > PREVIEW_MAX_BYTES) return setShown({ state: "tooBig" });
        if (type.kind === "page") {
          const html = await blob.text();
          if (cancelled) return;
          setShown({
            state: "page",
            srcDoc: previewDocument(html),
            others: usesOtherFiles(html),
          });
        } else if (type.kind === "text") {
          const text = await blob.text();
          if (cancelled) return;
          setShown({
            state: "text",
            text: text.slice(0, PREVIEW_TEXT_CHARS),
            cut: text.length > PREVIEW_TEXT_CHARS,
          });
        } else {
          url = URL.createObjectURL(blob.slice(0, blob.size, type.mime));
          setShown({ state: "media", kind: type.kind, url });
        }
      } catch (failure) {
        if (cancelled) return;
        setShown({
          state: "error",
          message:
            failure instanceof Error && !(failure instanceof TypeError)
              ? failure.message
              : words.current("files.previewError"),
        });
      }
    }
    void run();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [botId, path, bytes, type]);

  return (
    <section
      aria-label={t("files.previewFrame", { name })}
      className="mt-3 rounded-2xl bg-duet-card p-3 shadow-[inset_0_0_0_1px_var(--duet-hair)]"
      data-testid="file-preview"
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="type-label min-w-0 text-duet-ink-3 [overflow-wrap:anywhere]">
          {shown.state === "page" ? t("files.previewNote") : name}
        </p>
        <button
          className="type-label min-h-11 shrink-0 rounded-full px-4 py-2 font-semibold text-duet-ink outline-none shadow-[inset_0_0_0_1px_var(--duet-hair)] transition-colors hover:bg-duet-card focus-visible:ring-3 focus-visible:ring-duet-violet/40"
          onClick={onClose}
          type="button"
        >
          {t("files.previewClose")}
        </button>
      </div>
      {shown.state === "loading" ? (
        <p className="type-sub text-duet-ink-3" role="status">
          {t("files.previewLoading")}
        </p>
      ) : shown.state === "tooBig" ? (
        <p className="type-sub text-duet-ink-2" role="status">
          {t("files.previewTooBig")}
        </p>
      ) : shown.state === "error" ? (
        <p className="type-sub text-duet-red" role="alert">
          {shown.message}
        </p>
      ) : shown.state === "page" ? (
        <>
          {shown.others ? (
            <p
              className="type-label mb-2 font-semibold text-duet-ink-2"
              role="status"
            >
              {t("files.previewOtherFiles")}
            </p>
          ) : null}
          <PreviewFrame
            className="h-[min(70vh,640px)] w-full rounded-xl bg-white"
            srcDoc={shown.srcDoc}
            title={t("files.previewFrame", { name })}
          />
        </>
      ) : shown.state === "media" ? (
        shown.kind === "image" ? (
          <img
            alt={name}
            className="mx-auto max-h-[70vh] max-w-full rounded-xl"
            src={shown.url}
          />
        ) : shown.kind === "video" ? (
          // biome-ignore lint/a11y/useMediaCaption: the person's own file has no captions to offer
          <video
            className="mx-auto max-h-[70vh] max-w-full rounded-xl"
            controls
            src={shown.url}
          />
        ) : (
          // biome-ignore lint/a11y/useMediaCaption: the person's own file has no captions to offer
          <audio className="w-full" controls src={shown.url} />
        )
      ) : (
        <>
          <pre className="type-label max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-xl bg-duet-surface p-3 [overflow-wrap:anywhere]">
            {shown.text}
          </pre>
          {shown.cut ? (
            <p className="type-label mt-2 text-duet-ink-3">
              {t("files.previewTextCut")}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

/** The Preview button, styled as the quiet one beside Download. */
export function PreviewButton({
  open,
  onClick,
}: {
  open: boolean;
  onClick: () => void;
}) {
  const { t } = useAppLanguage();
  return (
    <button
      aria-expanded={open}
      className="type-label min-h-11 shrink-0 rounded-full px-4 py-2 font-semibold text-duet-ink outline-none shadow-[inset_0_0_0_1px_var(--duet-hair)] transition-colors hover:bg-duet-card focus-visible:ring-3 focus-visible:ring-duet-violet/40"
      onClick={onClick}
      type="button"
    >
      {t("files.preview")}
    </button>
  );
}

/** The address of the preview page of one file (D414), inside this app. */
export function previewPagePath(botId: string, path: string): string {
  return `/preview/${encodeURIComponent(botId)}?path=${encodeURIComponent(path)}`;
}

/** "Open preview": the page on its own address, for a `.html` file. A plain link, so it works anywhere. */
export function OpenPreviewLink({
  botId,
  path,
}: {
  botId: string;
  path: string;
}) {
  const { t } = useAppLanguage();
  if (previewTypeOf(path)?.kind !== "page") return null;
  return (
    <a
      className="type-label inline-flex min-h-11 shrink-0 items-center rounded-full px-4 py-2 font-semibold text-duet-ink outline-none shadow-[inset_0_0_0_1px_var(--duet-hair)] transition-colors hover:bg-duet-card focus-visible:ring-3 focus-visible:ring-duet-violet/40"
      href={previewPagePath(botId, path)}
    >
      {t("preview.open")}
    </a>
  );
}
