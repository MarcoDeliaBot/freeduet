import type { PageMark } from "@openbot/shared/page-mark";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { QrCode } from "@/components/settings/pair-devices";
import { DuetCard } from "@/components/duet/kit";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { createChannelMutationOptions } from "@/lib/channels/mutations";
import { ongoingChannel, ONGOING_SEARCH_LIMIT } from "@/lib/channels/ongoing";
import { channelKeys, channelListQueryOptions } from "@/lib/channels/queries";
import { newId } from "@/lib/new-id";
import { isLocalAddress, pairingsQueryOptions } from "@/lib/pairings";
import { qrFits } from "@/lib/qr";
import {
  fetchPreviewBlob,
  PREVIEW_MAX_BYTES,
  PreviewFrame,
  previewDocument,
  previewPagePath,
  previewTypeOf,
  usesOtherFiles,
} from "../file-preview";
import { useAppLanguage } from "../i18n/provider";
import { fixAttachments, type TakePicture } from "./fix-message";
import { stashOutgoing } from "./outgoing";
import { acceptFrameMessage, markerScript } from "./point-mode";
import "../light/tokens.css";

/*
 * A member's page on its own address, `/preview/<member>?path=out/<file>.html` (docs/M1_PLAN.md,
 * D414 and D415).
 *
 * IT IS THE D244 PREVIEW, NOT A SECOND ONE: the same fetch from the download route (the same person
 * check, decision and audit row), the same document with the policy first, and the same frame with
 * `sandbox="allow-scripts"`. No route serves the file: the address is an address of the app.
 *
 * The address holds no secret. Who may open it is decided where the bytes are asked for.
 */

/** The guide a person follows to reach FreeDuet from a phone. */
export const PHONE_GUIDE_URL =
  "https://github.com/MarcoDeliaBot/freeduet/blob/main/docs/design/phone-and-remote.md";

/** The frame sizes, the same the renderer of slice S4 uses. */
export const PREVIEW_WIDTHS = {
  computer: { width: 1280, height: 800 },
  phone: { width: 390, height: 844 },
} as const;
type Width = keyof typeof PREVIEW_WIDTHS;

const WORDS_MAX = 4000;

/*
 * What the person wrote and has not yet been sent, so a failed send loses nothing. In the tab's session
 * storage too (D418), because "Open preview" in the chat is a plain link that loads the app again; the
 * key names the signed-in person, so another one in the same tab is not shown it. Storage that is off or
 * full leaves the copy in memory.
 */
const keptWords = new Map<string, string>();
const WORDS_STORAGE = "freeduet-preview-words:";

function readWords(key: string): string {
  const held = keptWords.get(key);
  if (held !== undefined) return held;
  try {
    return window.sessionStorage.getItem(WORDS_STORAGE + key) ?? "";
  } catch {
    return "";
  }
}

function keepWords(key: string, text: string): void {
  keptWords.set(key, text);
  try {
    window.sessionStorage.setItem(WORDS_STORAGE + key, text);
  } catch {}
}

function forgetWords(key: string): void {
  keptWords.delete(key);
  try {
    window.sessionStorage.removeItem(WORDS_STORAGE + key);
  } catch {}
}

/**
 * The address a phone could open for this preview, or null when there is none: the address the
 * deployment is configured with, else the one this browser used, and never one that only works on
 * this computer.
 */
export function phoneAddress(
  appUrl: string | undefined,
  here: string,
  path: string,
): string | null {
  const base = [appUrl, here].find(
    (address) => address && !isLocalAddress(address),
  );
  return base ? `${base.replace(/\/+$/, "")}${path}` : null;
}

type Loaded =
  | { state: "loading" }
  | { state: "tooBig" }
  | { state: "error"; message: string }
  | { state: "page"; html: string };

const QUIET_BUTTON =
  "type-label min-h-11 shrink-0 rounded-full px-4 py-2 font-semibold text-duet-ink outline-none shadow-[inset_0_0_0_1px_var(--duet-hair)] transition-colors hover:bg-duet-card focus-visible:ring-3 focus-visible:ring-duet-violet/40 disabled:opacity-50 aria-pressed:bg-duet-black aria-pressed:text-duet-on-black";
const MAIN_BUTTON =
  "type-label min-h-11 shrink-0 rounded-full bg-duet-black px-4 py-2 font-semibold text-duet-on-black transition-[filter,opacity] hover:brightness-125 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 disabled:opacity-50";

function GuideLink() {
  const { t } = useAppLanguage();
  return (
    <a
      className="type-label inline-flex min-h-11 items-center font-semibold text-duet-ink underline"
      href={PHONE_GUIDE_URL}
      rel="noreferrer"
      target="_blank"
    >
      {t("preview.guide")}
    </a>
  );
}

export function PreviewPage({
  botId,
  path,
  takePicture,
  openChat,
}: {
  botId: string;
  path: string;
  /** Slice S4's seam; see `fix-message.ts`. */
  takePicture?: TakePicture;
  /** Goes to the conversation that sends the fix message. */
  openChat: (channelId: string) => Promise<void> | void;
}) {
  const { t } = useAppLanguage();
  // A signed-in browser that is not paired is refused every computer route (remote-limits.ts).
  const user = useCurrentUser();
  const remote = user.data?.remote === true;
  const name = path.split("/").pop() ?? path;
  const isPage = previewTypeOf(name)?.kind === "page";

  return (
    <main className="duet-face min-h-svh bg-duet-surface px-4 py-4 text-duet-ink">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-4">
        <header className="flex flex-wrap items-center gap-3">
          <a className={`${QUIET_BUTTON} inline-flex items-center`} href="/">
            {t("preview.back")}
          </a>
          <h1 className="type-title min-w-0 font-semibold [overflow-wrap:anywhere]">
            {t("preview.title", { name })}
          </h1>
        </header>
        {user.isPending ? null : remote ? (
          <DuetCard className="px-4 py-4">
            <p className="type-sub" role="alert">
              {t("preview.notPaired")}
            </p>
            <GuideLink />
          </DuetCard>
        ) : !isPage ? (
          <DuetCard className="px-4 py-4">
            <p className="type-sub" role="alert">
              {t("preview.notPage")}
            </p>
          </DuetCard>
        ) : (
          <Preview
            botId={botId}
            key={`${botId}|${path}`}
            name={name}
            openChat={openChat}
            path={path}
            takePicture={takePicture}
          />
        )}
      </div>
    </main>
  );
}

function Preview({
  botId,
  path,
  name,
  takePicture,
  openChat,
}: {
  botId: string;
  path: string;
  name: string;
  takePicture?: TakePicture;
  openChat: (channelId: string) => Promise<void> | void;
}) {
  const { t } = useAppLanguage();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [version, setVersion] = useState(0);
  const [width, setWidth] = useState<Width>(() =>
    window.innerWidth < 700 ? "phone" : "computer",
  );
  const [marking, setMarking] = useState(false);
  const [mark, setMark] = useState<PageMark | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const words = useRef(t);
  words.current = t;

  // `version` is not read: it is what "Reload" changes to fetch the new copy.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    let cancelled = false;
    setLoaded({ state: "loading" });
    setMark(null);
    void (async () => {
      try {
        const blob = await fetchPreviewBlob(
          botId,
          path,
          words.current("files.previewError"),
        );
        if (blob.size > PREVIEW_MAX_BYTES) {
          if (!cancelled) setLoaded({ state: "tooBig" });
          return;
        }
        const html = await blob.text();
        if (!cancelled) setLoaded({ state: "page", html });
      } catch (failure) {
        if (cancelled) return;
        setLoaded({
          state: "error",
          message:
            failure instanceof Error && !(failure instanceof TypeError)
              ? failure.message
              : words.current("files.previewError"),
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [botId, path, version]);

  const html = loaded.state === "page" ? loaded.html : null;
  // A new word for every load of the marking page, so an earlier load's message counts for nothing.
  const frame = useMemo(() => {
    if (html === null) return null;
    const nonce = marking ? newId() : "";
    return {
      nonce,
      key: nonce || "view",
      srcDoc: previewDocument(html, marking ? markerScript(nonce) : undefined),
      others: usesOtherFiles(html),
    };
  }, [html, marking]);

  const nonce = frame?.nonce;
  useEffect(() => {
    if (!nonce) return;
    function hear(event: MessageEvent) {
      const found = acceptFrameMessage(
        event,
        frameRef.current,
        nonce as string,
      );
      if (found) setMark(found);
    }
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [nonce]);

  // The frame is drawn at its real size and scaled down to fit, so a computer page stays one.
  const holder = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const measure = () => setRoom(element.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const size = PREVIEW_WIDTHS[width];
  const scale = room > 0 ? Math.min(1, room / size.width) : 1;

  const pairings = useQuery(pairingsQueryOptions());
  const address = pairings.isPending
    ? undefined
    : phoneAddress(
        pairings.data?.appUrl,
        window.location.origin,
        previewPagePath(botId, path),
      );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">{t("preview.width")}</legend>
          {(["computer", "phone"] as const).map((choice) => (
            <button
              aria-pressed={width === choice}
              className={QUIET_BUTTON}
              key={choice}
              onClick={() => {
                setWidth(choice);
                setMark(null);
              }}
              type="button"
            >
              {t(choice === "computer" ? "settings.computer" : "preview.phone")}
            </button>
          ))}
        </fieldset>
        <button
          className={QUIET_BUTTON}
          onClick={() => setVersion((current) => current + 1)}
          type="button"
        >
          {t("preview.reload")}
        </button>
        <button
          aria-pressed={marking}
          className={QUIET_BUTTON}
          disabled={html === null}
          onClick={() => {
            setMarking((on) => !on);
            setMark(null);
          }}
          type="button"
        >
          {marking ? t("preview.markStop") : t("preview.mark")}
        </button>
      </div>
      {marking ? (
        <p className="type-sub text-duet-ink-2" role="status">
          {t("preview.markHelp")}
        </p>
      ) : null}
      {frame?.others ? (
        <p className="type-label font-semibold text-duet-ink-2" role="status">
          {t("files.previewOtherFiles")}
        </p>
      ) : null}
      <div className="w-full min-w-0" ref={holder}>
        {loaded.state === "loading" ? (
          <p className="type-sub text-duet-ink-3" role="status">
            {t("files.previewLoading")}
          </p>
        ) : loaded.state === "tooBig" ? (
          <p className="type-sub text-duet-ink-2" role="status">
            {t("files.previewTooBig")}
          </p>
        ) : loaded.state === "error" ? (
          <p className="type-sub text-duet-red" role="alert">
            {loaded.message}
          </p>
        ) : frame ? (
          <div
            className="mx-auto overflow-hidden rounded-xl bg-white shadow-[inset_0_0_0_1px_var(--duet-hair)]"
            style={{
              width: size.width * scale,
              height: size.height * scale,
            }}
          >
            <PreviewFrame
              className="origin-top-left border-0 bg-white"
              key={frame.key}
              ref={frameRef}
              srcDoc={frame.srcDoc}
              style={{
                width: size.width,
                height: size.height,
                transform: `scale(${scale})`,
              }}
              title={t("files.previewFrame", { name })}
            />
          </div>
        ) : null}
      </div>
      <p className="type-label text-duet-ink-3">{t("files.previewNote")}</p>
      {marking && mark ? (
        <FixForm
          botId={botId}
          mark={mark}
          openChat={openChat}
          path={path}
          takePicture={takePicture}
        />
      ) : null}
      {address === undefined ? null : (
        <DuetCard className="flex flex-col items-start gap-2 px-4 py-4">
          {address === null ? (
            <>
              <p className="type-sub">{t("preview.phoneNotSet")}</p>
              <GuideLink />
            </>
          ) : (
            <>
              <p className="type-sub">{t("preview.phoneScan")}</p>
              {qrFits(address) ? (
                <QrCode label={t("preview.qrLabel")} text={address} />
              ) : null}
              <p className="type-label text-duet-ink-3 [overflow-wrap:anywhere]">
                {address}
              </p>
              <GuideLink />
            </>
          )}
        </DuetCard>
      )}
    </>
  );
}

/** The person's words, and everything that goes with them, shown before it goes. */
function FixForm({
  botId,
  path,
  mark,
  takePicture,
  openChat,
}: {
  botId: string;
  path: string;
  mark: PageMark;
  takePicture?: TakePicture;
  openChat: (channelId: string) => Promise<void> | void;
}) {
  const { t, number } = useAppLanguage();
  const person = useCurrentUser().data?.id ?? "";
  const key = `${person}|${botId}|${path}`;
  const [text, setText] = useState(() => readWords(key));
  const queryClient = useQueryClient();
  const agents = useQuery(agentListQueryOptions());
  const member =
    agents.data?.find((agent) => agent.id === botId)?.name ?? botId;
  const channels = useInfiniteQuery(channelListQueryOptions());
  const create = useMutation(createChannelMutationOptions(queryClient));

  /** The member's own conversation: the one Chat and the team column open, or a new one. */
  async function conversation(): Promise<string> {
    // The list may still be on its way (or have failed): read it before deciding there is none.
    const first = channels.data
      ? channels
      : await queryClient
          .fetchInfiniteQuery(channelListQueryOptions())
          .then((read) => ({
            data: read.pages.flatMap((page) => page.channels),
            hasNextPage: Boolean(read.pages.at(-1)?.nextCursor),
          }));
    let result = {
      data: first.data ?? [],
      hasNextPage: Boolean(first.hasNextPage),
    };
    let found = ongoingChannel(result.data, botId);
    while (
      !found &&
      result.hasNextPage &&
      (result.data?.length ?? 0) < ONGOING_SEARCH_LIMIT
    ) {
      const next = await channels.fetchNextPage({ throwOnError: true });
      result = { data: next.data ?? [], hasNextPage: next.hasNextPage };
      found = ongoingChannel(result.data, botId);
    }
    if (found) return found.id;
    const made = await create.mutateAsync([botId]);
    queryClient.setQueryData(channelKeys.detail(made.id), made);
    return made.id;
  }

  const send = useMutation({
    mutationFn: async () => {
      const channelId = await conversation();
      const attachments = await fixAttachments({
        channelId,
        botId,
        path,
        mark,
        takePicture,
      });
      stashOutgoing(channelId, {
        // Exactly what was typed. Nothing of the page is ever added here.
        text: text.trim(),
        attachments,
        sent: () => forgetWords(key),
      });
      await openChat(channelId);
    },
  });

  const rows: [string, string][] = [
    [t("preview.item.element"), mark.tag],
    ...(mark.part
      ? ([[t("preview.item.part"), mark.part]] as [string, string][])
      : []),
    [t("preview.item.text"), mark.text || t("preview.item.noText")],
    [t("preview.item.path"), mark.cssPath],
    [
      t("preview.item.box"),
      t("preview.boxValue", {
        width: number(mark.box.width),
        height: number(mark.box.height),
        x: number(mark.box.x),
        y: number(mark.box.y),
        frameWidth: number(mark.frame.width),
        frameHeight: number(mark.frame.height),
      }),
    ],
  ];

  return (
    <DuetCard className="px-4 py-4">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim() && !send.isPending) send.mutate();
        }}
      >
        <h2 className="type-row font-semibold">{t("preview.chosen")}</h2>
        <dl className="type-label grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          {rows.map(([label, value]) => (
            <div className="contents" key={label}>
              <dt className="text-duet-ink-3">{label}</dt>
              <dd className="[overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="type-label text-duet-ink-3">{t("preview.attachedAs")}</p>
        {takePicture ? null : (
          <p className="type-label text-duet-ink-3">{t("preview.noPicture")}</p>
        )}
        <label className="type-sub flex flex-col gap-1 font-semibold">
          {t("preview.words")}
          <textarea
            className="type-sub min-h-24 rounded-xl bg-duet-surface p-3 font-normal text-duet-ink shadow-[inset_0_0_0_1px_var(--duet-hair)] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40"
            maxLength={WORDS_MAX}
            onChange={(event) => {
              setText(event.target.value);
              keepWords(key, event.target.value);
            }}
            value={text}
          />
        </label>
        <button
          className={`${MAIN_BUTTON} self-start`}
          disabled={!text.trim() || send.isPending}
          type="submit"
        >
          {send.isPending
            ? t("preview.sending")
            : t("preview.send", { name: member })}
        </button>
        {send.error ? (
          <p className="type-label text-duet-red" role="alert">
            {t("preview.sendError")} {send.error.message}
          </p>
        ) : null}
      </form>
    </DuetCard>
  );
}
