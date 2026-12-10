import { useQuery } from "@tanstack/react-query";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  type ReactNode,
  type RefObject,
  type TouchEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AttentionNotifier } from "@/components/bot-profile/attention";
import { SelfHostBanner } from "@/components/layout/self-host-banner";
import { useWideBand, useWideBandOfWindow } from "@/freeduet/wide/band";
import {
  isSettingsPath,
  SettingsFrameProvider,
  usesSettingsFrame,
} from "@/freeduet/settings-mode";
import { SettingsNav } from "@/freeduet/settings-nav";
import { WideFrame, WideTopBar } from "@/freeduet/wide/frame";
import { currentUserQueryOptions } from "@/lib/auth/queries";
import { useChannelEvents } from "@/lib/channels/use-channel-events";
import { useDuetChannels } from "@/lib/duet-channels/use-channel";
import { ChannelSheet } from "./channel-sheet";
import {
  ChatPresenceProvider,
  useChatServerBusy,
  useServerWork,
} from "./chat-presence";
import { FinishedForYou } from "./finished-for-you";
import { PageHeader, ShellHeader, useBack } from "./header";
import { MenuSheet } from "./menu-sheet";
import { PageChromeProvider, usePageChromeState } from "./page-chrome";
import { TabBar, tabForPath } from "./tab-bar";

/**
 * The signed-in app, as the launch film shows it: one column the width of a phone, centred on a
 * wide screen, with the header floating over it and Chat, Tasks and Make at its foot.
 *
 * Everything that is not a tab is a page pushed over the app, in one chrome (parity-spec 2.9): a
 * back disc, the page's title in a pill, and no menu disc, avatar or tab bar. Bots, Connections,
 * Settings and a conversation opened from the menu all draw it; none draws its own.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const tab = tabForPath(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  // New channel, pressed in the menu: the sheet stands on its own once the menu has closed.
  const [newChannel, setNewChannel] = useState(false);
  const { bot } = useDuetChannels();
  const navigate = useNavigate();
  // Any navigation closes the menu, including a conversation picked from inside it.
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setMenuOpen(false);
  }
  // One socket for the app: it keeps the conversation list and its working dots live.
  useChannelEvents();
  // Work the server runs in Chat that this screen did not start, for the pill and the orb.
  const chat = useChatServerBusy(tab === "chat");
  // D55: 1024 px and wider draws the team column beside the screen; below it nothing changes.
  const band = useWideBandOfWindow();
  const chatServerWork = useServerWork(chat.busy, chat.threadId);
  // D319: on a settings page the members column gives way to the settings navigation (proposal C).
  const settings = isSettingsPath(pathname);
  const { data: user } = useQuery(currentUserQueryOptions());
  const isAdmin = user?.role === "admin";

  return (
    <ChatPresenceProvider serverWork={chatServerWork}>
      <SettingsFrameProvider value={usesSettingsFrame(pathname)}>
        {/* `duet-touch`: every control drawn in the shell is a 44px target (styles.css). */}
        <div className="duet-touch flex h-svh flex-col overflow-hidden bg-duet-surface">
          <AttentionNotifier />
          <FinishedForYou />
          <SelfHostBanner />
          <WideFrame
            band={band}
            onMenu={() => setMenuOpen(true)}
            onNewChannel={() => setNewChannel(true)}
            side={
              settings ? (
                <SettingsNav
                  isAdmin={isAdmin}
                  layout="column"
                  pathname={pathname}
                />
              ) : undefined
            }
            tab={tab}
          >
            {tab ? (
              <TabColumn tab={tab}>
                {band === "off" ? (
                  <ShellHeader
                    floating
                    menuOpen={menuOpen}
                    onMenu={() => setMenuOpen(true)}
                  />
                ) : (
                  <WideTopBar />
                )}
                <main
                  className={
                    band !== "off" && tab !== "chat"
                      ? "mx-auto flex min-h-0 w-full max-w-[920px] flex-1 flex-col"
                      : "flex min-h-0 flex-1 flex-col"
                  }
                >
                  {children}
                </main>
              </TabColumn>
            ) : (
              <PageChromeProvider>
                <PageColumn
                  fold={
                    settings ? (
                      <SettingsNav
                        isAdmin={isAdmin}
                        layout="fold"
                        pathname={pathname}
                      />
                    ) : null
                  }
                  framed={usesSettingsFrame(pathname)}
                  settings={settings}
                >
                  {children}
                </PageColumn>
              </PageChromeProvider>
            )}
          </WideFrame>
          <MenuSheet
            onNewChannel={() => {
              setMenuOpen(false);
              setNewChannel(true);
            }}
            onOpenChange={setMenuOpen}
            open={menuOpen}
          />
          {newChannel && bot ? (
            <ChannelSheet
              botId={bot.id}
              onClose={() => setNewChannel(false)}
              onSaved={(channel) => {
                setNewChannel(false);
                void navigate({
                  to: "/channels/$channelId",
                  params: { channelId: channel.id },
                });
              }}
            />
          ) : null}
        </div>
      </SettingsFrameProvider>
    </ChatPresenceProvider>
  );
}

/** The tab bar's distance from the foot of the screen. */
const TAB_BAR_GAP = 22;

/**
 * A tab's column. The tab bar floats over its foot, frosted, so what scrolls reaches the bottom of
 * the screen. `--duet-tab-space` is the height the bar covers there: a screen pads its end by it,
 * and Chat docks its composer above it.
 */
function TabColumn({
  tab,
  children,
}: {
  tab: NonNullable<ReturnType<typeof tabForPath>>;
  children: ReactNode;
}) {
  const column = useRef<HTMLDivElement>(null);
  useTabSpace(column);
  // D55: on a wide screen the column beside it carries Chat, Tasks and Make, so there is no tab bar.
  const wide = useWideBand() !== "off";
  return (
    <div
      className={
        wide
          ? "duet-face relative flex min-h-0 w-full min-w-0 flex-1 flex-col text-duet-ink [--duet-tab-space:12px]"
          : "duet-face relative mx-auto flex min-h-0 w-full max-w-[430px] flex-1 flex-col text-duet-ink [--duet-tab-space:86px]"
      }
      ref={column}
    >
      {children}
      {wide ? null : <TabBar current={tab} />}
    </div>
  );
}

/**
 * Keep `--duet-tab-space` at the tab bar's real height plus its gap from the edge.
 *
 * MEASURED, NOT WRITTEN DOWN. It was a fixed 86px (a 64px bar and its 22px gap), but the bar's
 * height is in rem and follows the person's text size: at 200% it is 128px tall, and a fixed inset
 * left it lying over Chat's composer, so nobody could type. The 86px in the class is only the first
 * paint, before the bar has been measured.
 */
export function useTabSpace(column: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const host = column.current;
    const bar = host?.querySelector<HTMLElement>('nav[aria-label="Main"]');
    if (!host || !bar) return;
    const apply = () =>
      host.style.setProperty(
        "--duet-tab-space",
        `${Math.ceil(bar.getBoundingClientRect().height) + TAB_BAR_GAP}px`,
      );
    apply();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(apply);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [column]);
}

/**
 * A page under the page chrome. A conversation keeps to Chat's column; a configuration page keeps
 * the width it was built for. `--duet-tab-space` is the bottom inset with no tab bar to clear, so a
 * conversation docks its reply box at the foot of the screen with Chat's margins.
 */
function PageColumn({
  children,
  settings = false,
  framed = false,
  fold = null,
}: {
  children: ReactNode;
  /** D319: a settings page. The members column is the settings navigation (wide) or `fold` (narrow). */
  settings?: boolean;
  /** D319: the page draws its own heading in the shared frame, so the floating header is not drawn over it. */
  framed?: boolean;
  fold?: ReactNode;
}) {
  const chrome = usePageChromeState();
  const swipe = useEdgeSwipeBack();
  const wide = useWideBand() !== "off";
  return (
    <div
      onTouchEnd={swipe.onTouchEnd}
      onTouchStart={swipe.onTouchStart}
      className={
        chrome?.column === "phone" && !wide
          ? "duet-face relative mx-auto flex min-h-0 w-full max-w-[430px] flex-1 flex-col text-duet-ink [--duet-tab-space:max(env(safe-area-inset-bottom),12px)]"
          : "duet-face relative flex min-h-0 w-full flex-1 flex-col text-duet-ink"
      }
    >
      {wide ? null : fold}
      <div className="relative flex min-h-0 flex-1 flex-col">
        {settings && framed ? null : <PageHeader />}
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

/** How near the left edge a swipe has to start, and how far right it has to travel, to go back. */
const EDGE_PX = 24;
const SWIPE_PX = 64;

/**
 * Back on a swipe in from the left edge (parity-spec 2.9), as the back disc does: a touch that starts
 * within 24px of the page's left edge and travels at least 64px right, more across than down.
 */
export function useEdgeSwipeBack() {
  const back = useBack();
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (event: TouchEvent<HTMLElement>) => {
      const touch = event.touches[0];
      const left = event.currentTarget.getBoundingClientRect().left;
      start.current =
        touch && event.touches.length === 1 && touch.clientX - left <= EDGE_PX
          ? { x: touch.clientX, y: touch.clientY }
          : null;
    },
    onTouchEnd: (event: TouchEvent<HTMLElement>) => {
      const from = start.current;
      start.current = null;
      const touch = event.changedTouches[0];
      if (!from || !touch) return;
      const across = touch.clientX - from.x;
      const down = Math.abs(touch.clientY - from.y);
      if (across >= SWIPE_PX && down < across / 2) back();
    },
  };
}
