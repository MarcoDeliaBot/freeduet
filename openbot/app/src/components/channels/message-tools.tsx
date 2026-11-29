import {
  IconCheck,
  IconCopy,
  IconDots,
  IconStar,
  IconStarFilled,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAppLanguage, useT } from "@/freeduet/i18n/provider";
import {
  removeSavedMessage,
  type SavedMessage,
  saveMessage,
  savedInChannelQueryOptions,
  savedMessagesKey,
} from "@/lib/channels/saved-messages";
import { tryClient } from "@/lib/client";
import { searchText } from "@/lib/search-text";
import { cn } from "@/lib/utils";

/**
 * What a conversation's messages need to draw their small time, their "Copia" and their star (docs/M1_PLAN.md
 * D260, D261, D262). Provided by the channel page; a transcript drawn without it (a task report, a test)
 * draws exactly what it drew before.
 */
export type MessageTools = {
  /** When each message was said, ISO, by message id, from the thread store. A message missing here has no time. */
  times: Readonly<Record<string, string>>;
  /** Who speaks in the "Name — HH:MM" headers of "Copia conversazione". */
  names: { user: string; assistant: string };
  /** The star's row id, by message id, for the messages this person starred in this conversation. */
  starred: ReadonlyMap<string, string>;
  /** Star a message, or take the star off. Resolves when the server has answered; throws its sentence. */
  toggleStar: (message: {
    messageId: string;
    role: "user" | "assistant";
    text: string;
  }) => Promise<void>;
  /** A message to bring into view once it is drawn, from "Apri" on the page Salvati. */
  jumpTo: string | null;
  /** Hour and day formatting: the browser's own zone and clock, the app's language for the words. */
  format: { language: string; clockLocale: string | undefined };
};

const MessageToolsContext = createContext<MessageTools | null>(null);
export const MessageToolsProvider = MessageToolsContext.Provider;
export function useMessageTools(): MessageTools | null {
  return useContext(MessageToolsContext);
}

/** Puts plain text on the clipboard. False when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the older way, which works without the clipboard permission.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  } catch {
    return false;
  }
}

/** True for a moment after `flash()`: the short "Copiato" confirmation. */
export function useFlash(ms = 1600): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const flash = useCallback(() => {
    setOn(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), ms);
  }, [ms]);
  return [on, flash];
}

/*
 * "Copia conversazione" lives in the page's "…" menu, which is a sibling of the conversation and not its
 * parent, so the visible conversation registers how to read itself here. One conversation is open at a
 * time; a later registration replaces the earlier and only the owner of the current one can remove it.
 */
let conversationReader: (() => string) | null = null;
export function registerConversationText(reader: () => string): () => void {
  conversationReader = reader;
  return () => {
    if (conversationReader === reader) conversationReader = null;
  };
}
/** The visible conversation as plain text, or null when none is open. */
export function readConversationText(): string | null {
  return conversationReader ? conversationReader() : null;
}

type TimesAnswer = { times?: Record<string, string> };

/**
 * The tools of one conversation: its message times, its stars and where to jump. Called by the channel page.
 * `settled` changes when a turn ends or a message arrives, which is when the times are read again.
 */
export function useConversationTools(input: {
  channelId: string;
  threadId: string;
  agentId: string;
  assistantName: string;
  busy: boolean;
  messageCount: number;
}): MessageTools {
  const t = useT();
  const { language } = useAppLanguage();
  const queryClient = useQueryClient();
  const { channelId, threadId, agentId, busy, messageCount } = input;
  const timesQuery = useQuery({
    queryKey: ["freeduet", "message-times", threadId],
    queryFn: async (): Promise<Record<string, string>> => {
      const response = await tryClient(
        `/api/copilotkit/threads/${encodeURIComponent(threadId)}/message-times`,
      ).catch(() => null);
      if (!response?.ok) return {};
      const body = (await response
        .json()
        .catch(() => null)) as TimesAnswer | null;
      return body?.times && typeof body.times === "object" ? body.times : {};
    },
    // Read again below when a turn ends; never on a timer.
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
  const refetchTimes = timesQuery.refetch;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `messageCount` is the trigger, not a value read inside.
  useEffect(() => {
    if (!busy) void refetchTimes();
  }, [busy, messageCount, refetchTimes]);

  const savedQuery = useQuery(savedInChannelQueryOptions(channelId));
  const starred = useMemo(
    () =>
      new Map<string, string>(
        (savedQuery.data ?? []).map((row) => [row.messageId, row.id]),
      ),
    [savedQuery.data],
  );
  const star = useMutation({
    mutationFn: async (message: {
      messageId: string;
      role: "user" | "assistant";
      text: string;
      existing: string | undefined;
      at: string | undefined;
    }): Promise<SavedMessage | null> => {
      if (message.existing) {
        await removeSavedMessage(message.existing);
        return null;
      }
      return saveMessage({
        channelId,
        messageId: message.messageId,
        memberId: agentId,
        role: message.role,
        text: message.text,
        ...(message.at ? { messageAt: message.at } : {}),
      });
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: savedMessagesKey }),
  });
  const timesRef = useRef<Record<string, string>>({});
  timesRef.current = timesQuery.data ?? {};
  const starredRef = useRef(starred);
  starredRef.current = starred;
  const { mutateAsync } = star;
  const toggleStar = useCallback<MessageTools["toggleStar"]>(
    async (message) => {
      await mutateAsync({
        ...message,
        existing: starredRef.current.get(message.messageId),
        at: timesRef.current[message.messageId],
      });
    },
    [mutateAsync],
  );

  // The message "Apri" names, read where there is a router; a conversation drawn without one has none.
  const router = useRouter({ warn: false });
  const jumpTo =
    searchText(
      (router?.state.location.search as { message?: unknown } | undefined)
        ?.message,
    ) ?? null;
  const clockLocale =
    typeof navigator === "undefined" ? undefined : navigator.language;

  return useMemo(
    () => ({
      times: timesQuery.data ?? {},
      names: { user: t("msg.you"), assistant: input.assistantName },
      starred,
      toggleStar,
      jumpTo,
      format: { language, clockLocale },
    }),
    [
      timesQuery.data,
      t,
      input.assistantName,
      starred,
      toggleStar,
      jumpTo,
      language,
      clockLocale,
    ],
  );
}

/**
 * The quiet strip of one message: "Copia" and the star. On a computer it appears on hover or keyboard
 * focus; on a phone it opens with a long press, or with the small "…" that is always there. It floats over
 * the bubble's corner, so showing it moves nothing in the column.
 */
export function MessageActions({
  messageId,
  role,
  text,
  open,
  onOpen,
}: {
  messageId: string;
  role: "user" | "assistant";
  text: string;
  open: boolean;
  onOpen: (open: boolean) => void;
}) {
  const t = useT();
  const tools = useMessageTools();
  const [copied, flashCopied] = useFlash();
  const [failed, setFailed] = useState(false);
  if (!tools) return null;
  const isStarred = tools.starred.has(messageId);
  const side = role === "user" ? "right-3" : "left-3";
  return (
    <>
      {/* The star stays visible on a saved message, in the place the strip opens. */}
      {isStarred && !open ? (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-3 z-10 text-duet-violet group-focus-within/msg:hidden group-hover/msg:hidden",
            side,
          )}
          data-testid="message-saved-mark"
        >
          <IconStarFilled size={14} />
        </span>
      ) : null}
      <div
        className={cn(
          "absolute -top-6 z-10 flex items-center gap-0.5 rounded-full border border-duet-hair bg-duet-card px-1 py-0.5 text-duet-ink shadow-duet-float transition-opacity motion-reduce:transition-none",
          side,
          open
            ? "opacity-100"
            : "pointer-events-none opacity-0 group-focus-within/msg:pointer-events-auto group-focus-within/msg:opacity-100 group-hover/msg:pointer-events-auto group-hover/msg:opacity-100",
        )}
        data-testid="message-actions"
      >
        <button
          className="type-label inline-flex items-center gap-1 rounded-full px-2.5 py-1 outline-none hover:bg-duet-tile focus-visible:ring-2 focus-visible:ring-duet-violet/40"
          onClick={async () => {
            setFailed(false);
            if (await copyText(text)) flashCopied();
            else setFailed(true);
            onOpen(false);
          }}
          type="button"
        >
          {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
          <span aria-live="polite">
            {copied ? t("msg.copied") : t("msg.copy")}
          </span>
        </button>
        <button
          aria-pressed={isStarred}
          className="type-label inline-flex items-center gap-1 rounded-full px-2.5 py-1 outline-none hover:bg-duet-tile focus-visible:ring-2 focus-visible:ring-duet-violet/40"
          onClick={async () => {
            setFailed(false);
            try {
              await tools.toggleStar({ messageId, role, text });
            } catch {
              setFailed(true);
            }
            onOpen(false);
          }}
          type="button"
        >
          {isStarred ? (
            <IconStarFilled className="text-duet-violet" size={14} />
          ) : (
            <IconStar size={14} />
          )}
          {isStarred ? t("msg.saved") : t("msg.save")}
        </button>
        {failed ? (
          <span className="type-label px-1 text-duet-red" role="alert">
            {t("msg.saveFailed")}
          </span>
        ) : null}
      </div>
      {/* A phone has no hover: a small "…" opens the same strip. */}
      <button
        aria-expanded={open}
        aria-label={t("msg.more")}
        className={cn(
          "absolute -top-5 z-10 hidden size-6 place-items-center rounded-full text-duet-ink-3 outline-none focus-visible:ring-2 focus-visible:ring-duet-violet/40 [@media(hover:none)]:grid",
          open && "[@media(hover:none)]:hidden",
          isStarred && "[@media(hover:none)]:hidden",
          side,
        )}
        onClick={() => onOpen(!open)}
        type="button"
      >
        <IconDots size={16} />
      </button>
    </>
  );
}

/** The small day line between two days. */
export function DaySeparator({ label }: { label: string }) {
  return (
    <div
      className="type-label flex items-center gap-3 py-1 text-duet-ink-3"
      data-testid="day-separator"
    >
      <span aria-hidden className="h-px flex-1 bg-duet-hair" />
      <span>{label}</span>
      <span aria-hidden className="h-px flex-1 bg-duet-hair" />
    </div>
  );
}

/** The small time under the last message of a run. The room is kept while the time is unknown. */
export function MessageClock({
  clock,
  full,
  align,
}: {
  clock: string | null;
  full: string | null;
  align: "start" | "end";
}) {
  return (
    <p
      className={cn(
        "type-label min-h-[18px] px-1 pt-0.5 text-duet-ink-3",
        align === "end" ? "text-end" : "text-start",
      )}
      data-testid="message-clock"
      title={full ?? undefined}
    >
      {clock ? (
        <time {...(full ? { "aria-label": full } : {})}>{clock}</time>
      ) : (
        " "
      )}
    </p>
  );
}

/** Lets a parent hold the strip's open state for the long press. */
export function useLongPress(onLongPress: () => void, ms = 450) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => cancel, [cancel]);
  return {
    onPointerDown: (event: { pointerType: string }) => {
      if (event.pointerType !== "touch") return;
      cancel();
      timer.current = setTimeout(onLongPress, ms);
    },
    onPointerUp: cancel,
    onPointerMove: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event: {
      preventDefault: () => void;
      nativeEvent?: unknown;
    }) => {
      // A long press on a phone also asks for the browser's menu; the strip replaces it on a message.
      if (timer.current) event.preventDefault();
    },
  };
}

export type { ReactNode };
