import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import type { Message } from "@ag-ui/core";
import { CopilotKitProvider } from "@copilotkit/react-core/v2";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { type InfiniteData, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import { ChannelChat } from "@/components/channels/channel-chat";
import { deploymentKeys } from "@/lib/deployment/queries";
import {
  type AgentChannel,
  type ChannelPage,
  type ChannelSummary,
  channelKeys,
} from "@/lib/channels/queries";
import { queryClient } from "@/query-client";
import { settleReactWork } from "./settle-react-work";

/** D455: a direct chat asks for the person's learned skills; a task whose reply is handed to the task does not. */

const NativeResponse = globalThis.Response;

const channel: AgentChannel = {
  id: "learned-chat-channel",
  name: "Learned skills",
  agentIds: ["learned-chat-bot"],
  threadId: "learned-chat-thread",
  active: true,
  lastMessageAt: "2026-09-09T00:00:00.000Z",
};

const opening = {
  id: "opening",
  role: "assistant",
  content: "Stored opening",
} satisfies Message;

/** The paths the page asked for. */
let read: string[];
let originalFetch: typeof fetch;

function sse(events: unknown[]) {
  return new NativeResponse(
    events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""),
    { headers: { "content-type": "text/event-stream" } },
  );
}

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
  originalFetch = globalThis.fetch;
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0]) => {
      const url = new URL(
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url,
        "http://localhost",
      );
      read.push(url.pathname);
      if (url.pathname.startsWith("/api/freeduet/learned-skills/for/"))
        return NativeResponse.json({ skills: [] });
      if (url.pathname === "/api/agents")
        return NativeResponse.json({ agents: [] });
      if (url.pathname === "/api/voice/sessions")
        return NativeResponse.json({ sessions: [], nextCursor: null });
      if (url.pathname === "/api/plugins/for/learned-chat-bot")
        return NativeResponse.json({ skills: [], tools: [] });
      if (url.pathname.endsWith("/info"))
        return NativeResponse.json({
          version: "fixture",
          agents: {
            "learned-chat-bot": { description: "Fixture", capabilities: {} },
          },
          mode: "sse",
          telemetryDisabled: true,
        });
      if (url.pathname.endsWith("/connect"))
        return sse([
          { type: "RUN_STARTED", threadId: channel.threadId, runId: "join" },
          { type: "MESSAGES_SNAPSHOT", messages: [opening] },
          { type: "RUN_FINISHED", threadId: channel.threadId, runId: "join" },
        ]);
      if (/\/api\/channels\/[^/]+\/(activity|busy)$/.test(url.pathname))
        return new NativeResponse(null, { status: 204 });
      if (/\/threads\/[^/]+\/messages$/.test(url.pathname))
        return NativeResponse.json({ messages: [opening] });
      throw new Error(`Unexpected fixture request: ${url.pathname}`);
    },
    {
      preconnect() {
        throw new Error("Unexpected fixture preconnect");
      },
    },
  );
});

beforeEach(() => {
  read = [];
  queryClient.setQueryData(deploymentKeys.capabilities(), {
    generativeUi: true,
    transcription: false,
    voice: false,
  });
});

afterEach(() => {
  cleanup();
  queryClient.clear();
});

afterAll(async () => {
  await settleReactWork();
  globalThis.fetch = originalFetch;
  GlobalRegistrator.unregister();
});

function cacheChannel(on: AgentChannel = channel) {
  const summary: ChannelSummary = {
    ...on,
    summary: null,
    lastMessage: null,
    lastMessageAgentId: "learned-chat-bot",
    lastMessageAt: on.lastMessageAt,
    createdAt: "2026-09-09T00:00:00.000Z",
    pinned: false,
    lastReadAt: null,
  };
  queryClient.setQueryData<InfiniteData<ChannelPage>>(channelKeys.list(), {
    pages: [{ channels: [summary], nextCursor: null }],
    pageParams: [""],
  });
}

function tree(
  on: AgentChannel,
  task?: Parameters<typeof ChannelChat>[0]["task"],
) {
  return (
    <QueryClientProvider client={queryClient}>
      <CopilotKitProvider runtimeUrl="http://localhost/api/copilotkit">
        <ChannelChat
          channel={on}
          runtimeAgentId="learned-chat-bot"
          {...(task ? { task } : {})}
        />
      </CopilotKitProvider>
    </QueryClientProvider>
  );
}

async function mounted(task?: Parameters<typeof ChannelChat>[0]["task"]) {
  cacheChannel();
  const view = render(tree(channel, task));
  await view.findByText(opening.content);
  return view;
}

const LEARNED = "/api/freeduet/learned-skills/for/learned-chat-bot";

test("a direct chat asks for the person's learned skills of its member", async () => {
  await mounted();
  await waitFor(() => expect(read).toContain(LEARNED));
});

test("a task's page does not: its reply cannot take them", async () => {
  await mounted({ busy: false, durable: true, send: async () => {} });
  await waitFor(() =>
    expect(read).toContain("/api/plugins/for/learned-chat-bot"),
  );
  await settleReactWork();
  expect(read).not.toContain(LEARNED);
});
