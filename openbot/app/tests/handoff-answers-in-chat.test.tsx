import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import type { Message } from "@ag-ui/core";
import { CopilotChatConfigurationProvider } from "@copilotkit/react-core/v2";
import { CopilotKitContext } from "@copilotkit/react-core/v2/context";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import { ChatTranscript } from "@/components/channels/chat-transcript";
import type { HandoffAnswerRow } from "@/freeduet/handoff-answers";
import type { HandoffFileRow } from "@/freeduet/handoff-files";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { HANDED_OVER } from "@/lib/copilot/markers";
import { settleReactWork } from "./settle-react-work";

/**
 * D330: what the colleague said in a hand-off is drawn under the hand-off line as that colleague's own message
 * (its face, its name, its words), and a file it offered is the same Download card beside it.
 */

const ASK_THREAD = "ask-thread";
let realFetch: typeof fetch;
let answers: HandoffAnswerRow[] = [];
let files: HandoffFileRow[] = [];
let seen: string[] = [];

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
  realFetch = globalThis.fetch;
});
afterEach(() => {
  cleanup();
  globalThis.fetch = realFetch;
  answers = [];
  files = [];
  seen = [];
});
afterAll(async () => {
  await settleReactWork();
  globalThis.fetch = realFetch;
  GlobalRegistrator.unregister();
});

const roster = [
  { id: "sofia-id", name: "Sofia" },
  { id: "cam-id", name: "Cam" },
  { id: "freeduet", name: "Iris" },
];

const answer = (over: Partial<HandoffAnswerRow> = {}): HandoffAnswerRow => ({
  id: "a-1",
  askerBotId: "freeduet",
  memberBotId: "sofia-id",
  answer: "A GPU runs **thousands** of small threads at once.",
  createdAt: new Date().toISOString(),
  ...over,
});

function serving(): void {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = String(input);
      seen.push(url);
      if (url.includes("/api/freeduet/handoff-answers"))
        return Response.json({ answers });
      if (url.includes("/api/freeduet/handoff-files"))
        return Response.json({ files });
      if (url.startsWith("/api/agents"))
        return Response.json({ agents: roster });
      if (url.includes("/api/freeduet/work-status"))
        return Response.json({
          "work-status": { handoffs: [], members: [], at: "" },
        });
      return Response.json({});
    },
    { preconnect: realFetch.preconnect },
  );
}

const handoff = (bot: string): Message[] => [
  {
    id: "hand-1-assistant",
    role: "assistant",
    content: "",
    toolCalls: [
      {
        id: "hand-1",
        type: "function",
        function: {
          name: "message_bot",
          arguments: JSON.stringify({ bot, task: "Explain how a GPU works." }),
        },
      },
    ],
  },
  {
    id: "hand-1-result",
    role: "tool",
    toolCallId: "hand-1",
    content: JSON.stringify(`${HANDED_OVER} Sofia will answer.`),
  },
];

const noRenderers = {
  copilotkit: {
    renderToolCalls: [
      {
        name: "message_bot",
        agentId: undefined,
        args: undefined,
        render: () => <p>hand-off line</p>,
      },
    ],
    subscribe: () => ({ unsubscribe() {} }),
    registerOpenThread: () => ({ unregister() {}, update() {} }),
  },
  executingToolCallIds: new Set<string>(),
} as never;

function draw(messages: Message[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <CopilotKitContext.Provider value={noRenderers}>
      <CopilotChatConfigurationProvider
        agentId="freeduet"
        threadId={ASK_THREAD}
      >
        <QueryClientProvider client={client}>
          <ChatTranscript
            messages={[{ id: "u1", role: "user", content: "go" }, ...messages]}
          />
        </QueryClientProvider>
      </CopilotChatConfigurationProvider>
    </CopilotKitContext.Provider>,
  );
}

test("the colleague's answer is drawn as that colleague's message, with its name, under the hand-off line", async () => {
  answers = [answer()];
  serving();
  const view = draw(handoff("Sofia"));
  await waitFor(() =>
    expect(view.container.querySelector("[data-handoff-answer]")).toBeTruthy(),
  );
  const message = view.container.querySelector("[data-handoff-answer]");
  expect(message?.querySelector("[data-answer-from]")?.textContent).toBe(
    "Sofia",
  );
  // The words are drawn as markdown, like any Bot's message: the bold is a real element.
  expect(message?.textContent).toContain("A GPU runs thousands of small");
  expect(
    message?.querySelector("strong, [data-streamdown='strong']"),
  ).toBeTruthy();
  // A face is drawn beside it.
  expect(message?.querySelector("[data-colour] canvas")).toBeTruthy();
  // It is asked for this conversation only.
  expect(
    seen.some((url) => url.includes(`handoff-answers?thread=${ASK_THREAD}`)),
  ).toBe(true);
});

test("a file the colleague offered is the same Download card beside its message", async () => {
  answers = [answer({ memberBotId: "cam-id" })];
  files = [
    {
      id: "f-1",
      askerBotId: "freeduet",
      memberBotId: "cam-id",
      path: "out/reel.mp4",
      name: "reel.mp4",
      bytes: 4096,
      copyPath: null,
      copyNote: null,
      createdAt: new Date().toISOString(),
    },
  ];
  serving();
  const view = draw(handoff("Cam"));
  await waitFor(() => expect(view.getByText("Download")).toBeTruthy());
  expect(view.getByText("reel.mp4")).toBeTruthy();
  expect(view.container.querySelector("[data-handoff-answer]")).toBeTruthy();
});

test("the answer of another member, or none at all, draws nothing", async () => {
  answers = [answer({ memberBotId: "cam-id" })];
  serving();
  const view = draw(handoff("Sofia"));
  await waitFor(() =>
    expect(seen.some((url) => url.includes("handoff-answers"))).toBe(true),
  );
  await settleReactWork();
  expect(view.container.querySelector("[data-handoff-answer]")).toBeNull();
});

test("a person who reads Italian meets the name and words of the colleague as they are", async () => {
  answers = [answer({ answer: "Una GPU esegue migliaia di thread." })];
  serving();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <AppLanguageValue language="it">
      <CopilotKitContext.Provider value={noRenderers}>
        <CopilotChatConfigurationProvider
          agentId="freeduet"
          threadId={ASK_THREAD}
        >
          <QueryClientProvider client={client}>
            <ChatTranscript
              messages={[
                { id: "u1", role: "user", content: "go" },
                ...handoff("Sofia"),
              ]}
            />
          </QueryClientProvider>
        </CopilotChatConfigurationProvider>
      </CopilotKitContext.Provider>
    </AppLanguageValue>,
  );
  await waitFor(() =>
    expect(view.container.querySelector("[data-handoff-answer]")).toBeTruthy(),
  );
  expect(view.container.textContent).toContain("Una GPU esegue migliaia");
});
