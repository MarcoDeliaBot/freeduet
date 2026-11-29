/**
 * D237 harness: the real ConversationView in the shell layout, with the network stubbed, so
 * `d237-chat-keeps-place.ts` can measure where the transcript sits while the dock, a pinned card
 * and the thinking line change height. Served by Vite; never part of the app build.
 */
import type { Message } from "@ag-ui/core";
import {
  CopilotChatConfigurationProvider,
  CopilotKitProvider,
} from "@copilotkit/react-core/v2";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { ConversationView } from "@/components/channels/conversation-view";
import { WideProvider } from "@/freeduet/wide/band";
import {
  PinnedApprovalsProvider,
  usePinnedSlot,
} from "@/freeduet/wide/pinned";
import "@copilotkit/react-core/v2/styles.css";
import "@/styles.css";

type Hop = {
  id: string;
  fromBotId: string;
  toBotId: string;
  toName: string;
  threadId: string;
  state: "working";
  since: string;
  title: string;
  lastStep: null;
  lastEventAt: null;
};

const hops: Hop[] = [];
function status() {
  return { handoffs: hops, members: [], at: new Date().toISOString() };
}

const realFetch = window.fetch.bind(window);
window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (url.includes("/api/freeduet/work-status"))
    return Promise.resolve(Response.json({ "work-status": status() }));
  if (url.includes("/api/agents"))
    return Promise.resolve(Response.json({ agents: [] }));
  if (url.startsWith("/api/") || url.includes("/api/"))
    return Promise.resolve(Response.json({}, { status: 404 }));
  return realFetch(input, init);
}) as typeof fetch;

const client = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const seed: Message[] = Array.from({ length: 60 }, (_, index) =>
  index % 2 === 0
    ? { id: `u${index}`, role: "user", content: `Question number ${index}` }
    : {
        id: `a${index}`,
        role: "assistant",
        content: `Answer number ${index}. ${"A line of the reply that is long enough to wrap. ".repeat(4)}`,
      },
);

type Control = {
  setHops(count: number): void;
  pin(on: boolean): void;
  setPending(on: boolean): void;
  setTail(tail: "none" | "asked" | "replied"): void;
};
declare global {
  interface Window {
    __d237: Control;
  }
}

function PinnedCard({ on }: { on: boolean }) {
  const slot = usePinnedSlot();
  if (!on || !slot) return null;
  return createPortal(
    <div
      data-testid="pinned-card"
      style={{ height: 180, background: "#fde" }}
    >
      Waiting for your approval
    </div>,
    slot,
  );
}

function App() {
  const [pinned, setPinned] = useState(false);
  const [pending, setPending] = useState(false);
  const [tail, setTail] = useState<"none" | "asked" | "replied">("none");
  const messages: Message[] =
    tail === "none"
      ? seed
      : [
          ...seed,
          { id: "u-new", role: "user", content: "A question just asked" },
          ...(tail === "replied"
            ? ([
                {
                  id: "a-new",
                  role: "assistant",
                  content: "The first words of the reply.",
                },
              ] as Message[])
            : []),
        ];
  window.__d237 = {
    setHops(count) {
      hops.length = 0;
      for (let i = 0; i < count; i++)
        hops.push({
          id: `h${i}`,
          fromBotId: "openduet",
          toBotId: `m${i}`,
          toName: `Member ${i}`,
          threadId: "t1",
          state: "working",
          since: new Date().toISOString(),
          title: `Task ${i}`,
          lastStep: null,
          lastEventAt: null,
        });
      void client.invalidateQueries({ queryKey: ["freeduet", "work-status"] });
    },
    pin: setPinned,
    setPending,
    setTail,
  };
  return (
    <QueryClientProvider client={client}>
      <CopilotKitProvider>
        <CopilotChatConfigurationProvider threadId="t1">
          <WideProvider value="full">
            <PinnedApprovalsProvider>
              <ConversationView
                busy={pending}
                inShell
                messages={messages}
                onSubmit={() => {}}
                pending={pending}
              />
              <PinnedCard on={pinned} />
            </PinnedApprovalsProvider>
          </WideProvider>
        </CopilotChatConfigurationProvider>
      </CopilotKitProvider>
    </QueryClientProvider>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
