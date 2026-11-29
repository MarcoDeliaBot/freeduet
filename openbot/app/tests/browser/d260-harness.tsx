/**
 * D260 to D262 harness: the real ConversationView with the message tools (times, Copia, star), the real
 * "…" menu of a conversation and the real page "Salvati", network stubbed. Served by Vite for
 * `d260-preview.ts`; never part of the app build.
 */
import type { Message } from "@ag-ui/core";
import {
  CopilotChatConfigurationProvider,
  CopilotKitProvider,
} from "@copilotkit/react-core/v2";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { ConversationView } from "@/components/channels/conversation-view";
import {
  MessageToolsProvider,
  type MessageTools,
} from "@/components/channels/message-tools";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { SavedPage } from "@/freeduet/saved/saved-page";
import { WideProvider } from "@/freeduet/wide/band";
import { PinnedApprovalsProvider } from "@/freeduet/wide/pinned";
import { ConversationMore } from "@/routes/_authed/_app/channel/$channelId";
import "@copilotkit/react-core/v2/styles.css";
import "@/styles.css";

function at(daysAgo: number, hour: number, minute: number): string {
  const day = new Date();
  day.setDate(day.getDate() - daysAgo);
  day.setHours(hour, minute, 0, 0);
  return day.toISOString();
}

const conversation: Message[] = [
  {
    id: "u1",
    role: "user",
    content:
      "Puoi preparare l'elenco delle cose da fare per la riunione di domani?",
  },
  {
    id: "a1",
    role: "assistant",
    content:
      "Certo. Ecco una bozza:\n\n- Rivedere i numeri di novembre\n- Preparare tre domande per il cliente\n- Stampare l'ordine del giorno",
  },
  {
    id: "a2",
    role: "assistant",
    content: "Vuoi che la metta anche nel calendario?",
  },
  {
    id: "u2",
    role: "user",
    content: "Sì, grazie. E ricordami di chiamare Marta.",
  },
  {
    id: "a3",
    role: "assistant",
    content:
      "Fatto: la riunione è nel calendario alle 10:00 e la chiamata a Marta è in elenco per le 9:30.",
  },
  { id: "u3", role: "user", content: "Perfetto, a domani." },
];
const times: Record<string, string> = {
  u1: at(1, 17, 40),
  a1: at(1, 17, 42),
  a2: at(1, 17, 42),
  u2: at(0, 8, 55),
  a3: at(0, 8, 56),
  u3: at(0, 9, 3),
};

const realFetch = window.fetch.bind(window);
const saved: unknown[] = [
  {
    id: "s1",
    channelId: "c1",
    memberId: "iris",
    messageId: "a1",
    role: "assistant",
    text: "Certo. Ecco una bozza:\n\n- Rivedere i numeri di novembre\n- Preparare tre domande per il cliente\n- Stampare l'ordine del giorno",
    cut: false,
    messageAt: at(1, 17, 42),
    createdAt: at(0, 9, 5),
  },
  {
    id: "s2",
    channelId: "c1",
    memberId: "iris",
    messageId: "a3",
    role: "assistant",
    text: "Fatto: la riunione è nel calendario alle 10:00 e la chiamata a Marta è in elenco per le 9:30.",
    cut: false,
    messageAt: at(0, 8, 56),
    createdAt: at(0, 9, 6),
  },
];
window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (url.includes("/api/freeduet/saved-messages"))
    return Promise.resolve(Response.json({ saved }));
  if (url.includes("/api/freeduet/work-status"))
    return Promise.resolve(
      Response.json({
        "work-status": {
          handoffs: [],
          members: [],
          at: new Date().toISOString(),
        },
      }),
    );
  if (url.includes("/api/agents"))
    return Promise.resolve(
      Response.json({
        agents: [
          {
            id: "iris",
            name: "Iris",
            avatarSeed: "iris",
            builtIn: true,
            active: true,
          },
        ],
      }),
    );
  if (url.includes("/api/"))
    return Promise.resolve(Response.json({}, { status: 404 }));
  return realFetch(input, init);
}) as typeof fetch;

const client = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

declare global {
  interface Window {
    __d260: { setTimes(on: boolean): void };
  }
}

function Chat() {
  const [known, setKnown] = useState(true);
  const [starred, setStarred] = useState(
    new Map<string, string>([["a3", "s2"]]),
  );
  window.__d260 = { setTimes: setKnown };
  const tools: MessageTools = {
    times: known ? times : {},
    names: { user: "Tu", assistant: "Iris" },
    starred,
    toggleStar: async ({ messageId }) => {
      setStarred((current) => {
        const next = new Map(current);
        if (next.has(messageId)) next.delete(messageId);
        else next.set(messageId, `s-${messageId}`);
        return next;
      });
    },
    jumpTo: null,
    format: { language: "it", clockLocale: "it-IT" },
  };
  return (
    <div
      style={{ display: "flex", flex: 1, minHeight: 0, position: "relative" }}
    >
      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 40 }}>
        <ConversationMore agentId="iris" />
      </div>
      <MessageToolsProvider value={tools}>
        <ConversationView inShell messages={conversation} onSubmit={() => {}} />
      </MessageToolsProvider>
    </div>
  );
}

const root = createRootRoute({
  component: () => (
    <QueryClientProvider client={client}>
      <CopilotKitProvider>
        <CopilotChatConfigurationProvider threadId="t1">
          <AppLanguageValue language="it">
            <WideProvider value="full">
              <PinnedApprovalsProvider>
                <Outlet />
              </PinnedApprovalsProvider>
            </WideProvider>
          </AppLanguageValue>
        </CopilotChatConfigurationProvider>
      </CopilotKitProvider>
    </QueryClientProvider>
  ),
});
const chat = createRoute({
  getParentRoute: () => root,
  path: "/",
  component: Chat,
});
const savedRoute = createRoute({
  getParentRoute: () => root,
  path: "/saved",
  component: SavedPage,
});
const channel = createRoute({
  getParentRoute: () => root,
  path: "/channel/$channelId",
  component: () => <p>conversazione</p>,
});
const botRoute = createRoute({
  getParentRoute: () => root,
  path: "/bots/$agentId",
  component: () => <p>membro</p>,
});
const fresh = createRoute({
  getParentRoute: () => root,
  path: "/channel/new",
  component: () => <p>nuova</p>,
});
const router = createRouter({
  routeTree: root.addChildren([chat, savedRoute, channel, botRoute, fresh]),
  history: createMemoryHistory({
    initialEntries: [
      new URL(location.href).searchParams.get("view") === "saved"
        ? "/saved"
        : "/",
    ],
  }),
});

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <RouterProvider router={router as never} />
  </StrictMode>,
);
