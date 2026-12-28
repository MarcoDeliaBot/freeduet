import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  type Mock,
  spyOn,
  test,
} from "bun:test";
import type { Message, RunAgentInput } from "@ag-ui/core";
import { RunAgentInputSchema } from "@ag-ui/core/schemas";
import { CopilotKitProvider } from "@copilotkit/react-core/v2";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { ChannelChat } from "@/components/channels/channel-chat";
import { stashFirstMessage } from "@/components/channels/transcript-messages";
import type { FullAccessData } from "@/freeduet/full-access-section";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import type { WorkStatus } from "@/freeduet/work-status/status";
import type { ApprovalInboxData, ApprovalRequest } from "@/lib/approvals";
import { type AgentChannel, channelKeys } from "@/lib/channels/queries";
import { forgetSeedClaims } from "@/lib/channels/run-lifecycle";
import { queryClient } from "@/query-client";

/**
 * D457: the Continue button under a turn that stopped (docs/design/continue-and-ask-the-person.md section 4), through
 * the real provider, `ChannelChat`, the composer and its queue. Only the HTTP boundary is synthetic.
 */

const NativeResponse = globalThis.Response;
const NativeReadableStream = globalThis.ReadableStream;
const BOT = "continue-bot";

const PLAIN = SOURCE["chat.continue.message"];
const CHECKED = SOURCE["chat.continue.messageChecked"];
const STOPPED = "The engine stopped here.";

let runRequests: RunAgentInput[] = [];
let connects = 0;
let onRun: (input: RunAgentInput) => Response;
let onConnect: (call: number) => Response;
let stored: Message[] | "unreadable" = [];
/** How late the store answers: a real one takes long enough for the screen to be drawn in between. */
let storeMs = 0;
let inbox: ApprovalInboxData | "fails";
let work: WorkStatus | "fails";
let access: FullAccessData | "fails";

function sse(events: unknown[]) {
  return new NativeResponse(
    events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""),
    { headers: { "content-type": "text/event-stream" } },
  );
}

/** A run held open until the test says how it ends. */
function held() {
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  const encoder = new TextEncoder();
  const body = new NativeReadableStream<Uint8Array>({
    start(opened) {
      controller = opened;
    },
  });
  return {
    response: new NativeResponse(body, {
      headers: { "content-type": "text/event-stream" },
    }),
    push(events: unknown[]) {
      for (const event of events)
        controller?.enqueue(
          encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
        );
    },
    end() {
      controller?.close();
    },
  };
}

const idleJoin = (messages: Message[]) =>
  sse([
    { type: "RUN_STARTED", threadId: "t", runId: `join-${connects}` },
    { type: "MESSAGES_SNAPSHOT", messages },
    { type: "RUN_FINISHED", threadId: "t", runId: `join-${connects}` },
  ]);

type Call = { id: string; name: string; result?: boolean };

/** A turn that says something, makes `calls`, and stops with `code`. */
function failed(
  input: RunAgentInput,
  code: string | undefined,
  calls: Call[] = [],
  turn = runRequests.length,
) {
  return [
    { type: "RUN_STARTED", threadId: input.threadId, runId: input.runId },
    {
      type: "TEXT_MESSAGE_START",
      messageId: `half-${turn}`,
      role: "assistant",
    },
    {
      type: "TEXT_MESSAGE_CONTENT",
      messageId: `half-${turn}`,
      delta: `Half an answer ${turn}.`,
    },
    { type: "TEXT_MESSAGE_END", messageId: `half-${turn}` },
    ...calls.flatMap((call) => [
      {
        type: "TOOL_CALL_START",
        toolCallId: `${call.id}-${turn}`,
        toolCallName: call.name,
        parentMessageId: `half-${turn}`,
      },
      {
        type: "TOOL_CALL_ARGS",
        toolCallId: `${call.id}-${turn}`,
        delta: '{"to":"secret-argument@example.com"}',
      },
      { type: "TOOL_CALL_END", toolCallId: `${call.id}-${turn}` },
      ...(call.result
        ? [
            {
              type: "TOOL_CALL_RESULT",
              messageId: `result-${call.id}-${turn}`,
              toolCallId: `${call.id}-${turn}`,
              content: "secret-result",
            },
          ]
        : []),
    ]),
    { type: "RUN_ERROR", message: STOPPED, ...(code ? { code } : {}) },
  ];
}

function answered(input: RunAgentInput) {
  const id = `reply-${runRequests.length}`;
  return sse([
    { type: "RUN_STARTED", threadId: input.threadId, runId: input.runId },
    { type: "TEXT_MESSAGE_START", messageId: id, role: "assistant" },
    { type: "TEXT_MESSAGE_CONTENT", messageId: id, delta: "Done now." },
    { type: "TEXT_MESSAGE_END", messageId: id },
    { type: "RUN_FINISHED", threadId: input.threadId, runId: input.runId },
  ]);
}

/** The first turn stops as told; whatever comes after is answered. */
function firstFails(code: string | undefined, calls: Call[] = []) {
  onRun = (input) =>
    runRequests.length === 1
      ? sse(failed(input, code, calls))
      : answered(input);
}

const MAIL: Call = { id: "mail", name: "mcp__google-imap__gmail_send_message" };
const SEARCH: Call = {
  id: "search",
  name: "mcp__google-imap__gmail_search_messages",
  result: true,
};
const HANDOFF: Call = { id: "hop", name: "message_bot", result: true };

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = new URL(
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url,
        "http://localhost",
      );
      const request = () =>
        input instanceof Request ? input : new Request(url, init);
      const served = (value: unknown) =>
        value === "fails"
          ? new NativeResponse(null, { status: 500 })
          : NativeResponse.json(value);
      if (url.pathname === "/api/agents")
        return NativeResponse.json({ agents: [] });
      if (url.pathname.startsWith("/api/freeduet/learned-skills/for/"))
        return NativeResponse.json({ skills: [] });
      if (url.pathname.startsWith("/api/plugins/for/"))
        return NativeResponse.json({ skills: [], tools: [] });
      if (url.pathname === "/api/approvals") return served(inbox);
      if (url.pathname === "/api/approvals/full-access") return served(access);
      if (url.pathname === "/api/freeduet/work-status")
        return served(work === "fails" ? work : { "work-status": work });
      if (url.pathname.endsWith("/info"))
        return NativeResponse.json({
          version: "fixture",
          agents: { [BOT]: { description: "Fixture", capabilities: {} } },
          mode: "sse",
          telemetryDisabled: true,
        });
      if (url.pathname.endsWith("/connect")) {
        const body = (await request()
          .json()
          .catch(() => ({}))) as {
          forwardedProps?: { openbotAsk?: string };
        };
        if (body.forwardedProps?.openbotAsk === "live-run")
          return NativeResponse.json({ threadId: "t", joinToken: "token" });
        connects += 1;
        return onConnect(connects);
      }
      if (url.pathname.endsWith("/run")) {
        const body = RunAgentInputSchema.parse(await request().json());
        runRequests.push(body);
        return onRun(body);
      }
      if (/\/api\/channels\/[^/]+\/(busy|activity)$/.test(url.pathname))
        return new NativeResponse(null, { status: 204 });
      if (url.pathname === "/api/voice/sessions")
        return NativeResponse.json({ sessions: [], nextCursor: null });
      if (/\/threads\/[^/]+\/messages$/.test(url.pathname)) {
        await new Promise((resolve) => setTimeout(resolve, storeMs));
        return stored === "unreadable"
          ? new NativeResponse(null, { status: 500 })
          : NativeResponse.json({ messages: stored });
      }
      throw new Error(`Unexpected fixture request: ${url.pathname}`);
    },
    { preconnect: originalFetch.preconnect },
  );
});
let muted: Mock<typeof console.error> | undefined;
let warned: Mock<typeof console.warn> | undefined;
afterEach(() => {
  cleanup();
  queryClient.clear();
  forgetSeedClaims();
  window.sessionStorage.clear();
  muted?.mockRestore();
  warned?.mockRestore();
});
afterAll(() => {
  GlobalRegistrator.unregister();
});

const NOBODY_BUSY: WorkStatus = { handoffs: [], members: [], at: "" };
const NO_CARDS: ApprovalInboxData = {
  enabled: true,
  requests: [],
  rules: [],
  teamRules: [],
  questions: [],
};
const NO_ACCESS: FullAccessData = { bots: {}, recent: [] };

let channels = 0;
function fresh(): AgentChannel {
  channels += 1;
  muted = spyOn(console, "error").mockImplementation(() => {});
  warned = spyOn(console, "warn").mockImplementation(() => {});
  runRequests = [];
  connects = 0;
  stored = [];
  storeMs = 0;
  inbox = NO_CARDS;
  work = NOBODY_BUSY;
  access = NO_ACCESS;
  onConnect = (call) =>
    idleJoin(call === 1 && stored !== "unreadable" ? stored : []);
  onRun = answered;
  return {
    id: `continue-channel-${channels}`,
    name: "Continue",
    agentIds: [BOT],
    threadId: `continue-thread-${channels}`,
    active: true,
    lastMessageAt: null,
  };
}

function tree(channel: AgentChannel, taskPage = false) {
  queryClient.setQueryData(channelKeys.list(), {
    pages: [
      {
        channels: [
          {
            ...channel,
            summary: null,
            lastMessage: null,
            lastMessageAgentId: null,
            createdAt: "2026-12-28T00:00:00.000Z",
            pinned: false,
            lastReadAt: null,
          },
        ],
        nextCursor: null,
      },
    ],
    pageParams: [""],
  });
  return (
    <QueryClientProvider client={queryClient}>
      <CopilotKitProvider runtimeUrl="http://localhost/api/copilotkit">
        <ChannelChat
          channel={channel}
          runtimeAgentId={BOT}
          {...(taskPage ? { task: { busy: false, send: async () => {} } } : {})}
        />
      </CopilotKitProvider>
    </QueryClientProvider>
  );
}

type View = ReturnType<typeof render>;

const user = (view: View) =>
  userEvent.setup({ document: view.container.ownerDocument });
const box = (view: View) => view.getByRole("textbox", { name: "Message" });

async function type(view: View, text: string) {
  const person = user(view);
  await person.type(box(view), text);
  await person.keyboard("{Enter}");
}

async function opened(channel: AgentChannel) {
  const view = render(tree(channel));
  await waitFor(() => expect(connects).toBe(1));
  return view;
}

const button = (view: View) =>
  view.queryByRole("button", { name: /^(Continue|Check, then continue)$/ });

/** The turn stopped, and everything that could still offer a button has had time to. */
async function settled(view: View) {
  await view.findByText(STOPPED);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
  });
}

async function stoppedWith(code: string | undefined, calls: Call[] = []) {
  const channel = fresh();
  firstFails(code, calls);
  const view = await opened(channel);
  return { channel, view, send: () => type(view, "Do the report.") };
}

const userMessages = (input: RunAgentInput | undefined) =>
  (input?.messages ?? []).filter((message) => message.role === "user");

describe("when it shows", () => {
  test.each([
    "FREEDUET_ENGINE_LIMITED",
    "AGENT_STREAM_STALLED",
    "FREEDUET_TURN_TIMEOUT",
    "FREEDUET_ENGINE_UNAVAILABLE",
  ])("%s: one press sends one visible message of the person", async (code) => {
    const { view, send } = await stoppedWith(code);
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    expect(found.getAttribute("type")).toBe("button");
    // Named by its visible words, not by a label of its own, and nothing moved the focus to it.
    expect(found.getAttribute("aria-label")).toBeNull();
    expect(view.container.ownerDocument.activeElement).not.toBe(found);
    expect(found.closest('[role="status"]')).not.toBeNull();
    expect(view.queryByText(SOURCE["chat.continue.warning"])).toBeNull();
    expect(runRequests).toHaveLength(1);

    await user(view).click(found);
    await view.findByText("Done now.");
    expect(runRequests).toHaveLength(2);
    const sent = userMessages(runRequests[1]).at(-1)!;
    expect(sent.content).toBe(PLAIN);
    expect(sent.id.startsWith("voice-")).toBe(false);
    expect(userMessages(runRequests[1])).toHaveLength(2);
    expect(view.getByText(PLAIN)).toBeTruthy();
    expect(button(view)).toBeNull();
  });

  test("after tool calls: the warning, the steps by name, the ones with no result, and an empty box", async () => {
    const { view, send } = await stoppedWith("FREEDUET_TURN_TIMEOUT", [
      SEARCH,
      MAIL,
      HANDOFF,
    ]);
    await send();
    const found = await view.findByRole("button", {
      name: "Check, then continue",
    });
    const offer = view.container.querySelector("[data-continue-turn]")!;
    expect(offer.textContent).toContain(SOURCE["chat.continue.warning"]);
    expect(
      [...offer.querySelectorAll("li")].map((item) => item.textContent),
    ).toEqual([
      "Search your email",
      "Send your email (no result)",
      "Ask a colleague",
    ]);
    expect(offer.textContent).not.toContain("secret-");
    expect(
      view.container.ownerDocument.getElementById(
        found.getAttribute("aria-describedby")!,
      )?.textContent,
    ).toContain(SOURCE["chat.continue.warning"]);
    await waitFor(() => expect(box(view).textContent).toBe(""));

    await user(view).click(found);
    await view.findByText("Done now.");
    expect(userMessages(runRequests[1]).at(-1)!.content).toBe(CHECKED);
  });

  test("a turn the microphone started is carried on with the microphone's mark", async () => {
    const channel = fresh();
    firstFails("FREEDUET_ENGINE_LIMITED");
    stashFirstMessage(channel.id, "Do the report.", true);
    const view = render(tree(channel));
    const found = await view.findByRole("button", { name: "Continue" });
    expect(userMessages(runRequests[0]).at(-1)!.id.startsWith("voice-")).toBe(
      true,
    );
    await user(view).click(found);
    await view.findByText("Done now.");
    expect(userMessages(runRequests[1]).at(-1)!.id.startsWith("voice-")).toBe(
      true,
    );
  });

  test("a hand-off that is over, and another member's Full access with no hand-off, do not hide it", async () => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
      [SEARCH],
    );
    work = { ...NOBODY_BUSY, handoffs: [hop(channel.threadId, "done")] };
    access = { bots: { "someone-else": { since: "" } }, recent: [] };
    await send();
    expect(
      await view.findByRole("button", { name: "Check, then continue" }),
    ).toBeTruthy();
  });

  test("with no tool call, Full access does not hide it and the words come back as before", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    access = { bots: { [BOT]: { since: "" } }, recent: [] };
    await send();
    expect(await view.findByRole("button", { name: "Continue" })).toBeTruthy();
    await waitFor(() => expect(box(view).textContent).toBe("Do the report."));
  });

  test("a reload in the same tab still offers it, with the same warning", async () => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
      [MAIL],
    );
    await send();
    await view.findByRole("button", { name: "Check, then continue" });
    stored = [
      ...(runRequests[0]!.messages as Message[]),
      { id: "half-1", role: "assistant", content: "Half an answer 1." },
    ];
    // The stored copy lost the tool call: what this tab kept is what the warning is made from.
    cleanup();
    queryClient.clear();
    connects = 0;
    const again = await opened(channel);
    expect(
      await again.findByRole("button", { name: "Check, then continue" }),
    ).toBeTruthy();
  });
});

function hop(threadId: string, state: "working" | "done" | "stuck") {
  return {
    id: "hop-1",
    fromBotId: BOT,
    toBotId: "kai",
    toName: "Kai",
    threadId,
    state,
    since: "",
    title: "",
    lastStep: null,
    lastEventAt: null,
  };
}

function card(action: Partial<ApprovalRequest["action"]>): ApprovalRequest {
  return {
    id: "approval-1",
    status: "pending",
    createdAt: "2026-12-28T00:00:00.000Z",
    action: {
      botId: BOT,
      toolRef: "x/y",
      effect: "send",
      scope: "",
      args: {},
      target: null,
      ...action,
    } as ApprovalRequest["action"],
  };
}

describe("when it does not show", () => {
  test.each([
    ["no code", undefined],
    ["a sign-in", "OPENBOT_MODEL_AUTH_REQUIRED"],
    ["a conversation too long", "FREEDUET_CONTEXT_TOO_SMALL"],
    ["an unknown code", "SOMETHING_ELSE"],
  ])("%s", async (_name, code) => {
    const { view, send } = await stoppedWith(code);
    await send();
    await settled(view);
    expect(button(view)).toBeNull();
    await waitFor(() => expect(box(view).textContent).toBe("Do the report."));
  });

  const reasons: [string, Call[], (channel: AgentChannel) => void][] = [
    [
      "a card waits in this conversation",
      [],
      (channel) => {
        inbox = {
          ...NO_CARDS,
          requests: [card({ threadId: channel.threadId })],
        };
      },
    ],
    [
      "a colleague's card was raised from this conversation",
      [],
      (channel) => {
        inbox = {
          ...NO_CARDS,
          requests: [card({ threadId: "hop", askedIn: channel.threadId })],
        };
      },
    ],
    [
      "a question waits in this conversation",
      [],
      (channel) => {
        inbox = {
          ...NO_CARDS,
          questions: [
            {
              id: "q",
              botId: BOT,
              threadId: channel.threadId,
              question: "Which?",
              createdAt: "",
            },
          ],
        };
      },
    ],
    [
      "a hand-off of this conversation is working",
      [],
      (channel) => {
        work = {
          ...NOBODY_BUSY,
          handoffs: [hop(channel.threadId, "working")],
        };
      },
    ],
    [
      "a hand-off of this conversation is stuck",
      [],
      (channel) => {
        work = { ...NOBODY_BUSY, handoffs: [hop(channel.threadId, "stuck")] };
      },
    ],
    [
      "the cards cannot be read",
      [],
      () => {
        inbox = "fails";
      },
    ],
    [
      "the hand-offs cannot be read",
      [],
      () => {
        work = "fails";
      },
    ],
    [
      "Full access is on and a tool ran",
      [SEARCH],
      () => {
        access = { bots: { [BOT]: { since: "" } }, recent: [] };
      },
    ],
    [
      "Full access without payments is on and a tool ran",
      [SEARCH],
      () => {
        access = {
          bots: { [BOT]: { since: "", mode: "no_payments" } },
          recent: [],
        };
      },
    ],
    [
      "a colleague has Full access and the turn handed off",
      [HANDOFF],
      () => {
        access = { bots: { kai: { since: "" } }, recent: [] };
      },
    ],
    [
      "Full access cannot be read and a tool ran",
      [SEARCH],
      () => {
        access = "fails";
      },
    ],
  ];

  test.each(reasons)(
    "%s",
    async (_name, calls, arrange) => {
      const { channel, view, send } = await stoppedWith(
        "FREEDUET_ENGINE_LIMITED",
        calls,
      );
      arrange(channel);
      await send();
      await settled(view);
      // A read that fails is tried once more after a second.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 1200));
      });
      expect(button(view)).toBeNull();
      // No button, so the words come back to the box as they always did.
      await waitFor(() => expect(box(view).textContent).toBe("Do the report."));
    },
    10_000,
  );

  test("after Stop", async () => {
    const channel = fresh();
    const running = held();
    onRun = () => running.response;
    const view = await opened(channel);
    await type(view, "Do the report.");
    await waitFor(() => expect(runRequests).toHaveLength(1));
    const events = failed(runRequests[0]!, "FREEDUET_ENGINE_LIMITED");
    act(() => running.push(events.slice(0, 4)));
    await view.findByText("Half an answer 1.");
    await user(view).click(
      view.getByRole("button", { name: "Stop the member" }),
    );
    await act(async () => {
      try {
        running.push(events.slice(4));
        running.end();
      } catch {
        // Stop already closed the stream.
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    });
    expect(button(view)).toBeNull();
  });

  test("while a message is parked behind it", async () => {
    const channel = fresh();
    const first = held();
    onRun = (input) =>
      runRequests.length === 1
        ? first.response
        : sse(failed(input, "FREEDUET_ENGINE_LIMITED"));
    const view = await opened(channel);
    await type(view, "Do the report.");
    await waitFor(() => expect(runRequests).toHaveLength(1));
    await type(view, "And the second page.");
    await act(async () => {
      first.push(failed(runRequests[0]!, "FREEDUET_ENGINE_LIMITED", [], 1));
      first.end();
    });
    // The parked words were sent, that turn failed too, and they are parked again.
    await waitFor(() => expect(runRequests).toHaveLength(2));
    await view.findByRole("button", { name: /Remove queued message/ });
    await settled(view);
    expect(button(view)).toBeNull();
  });

  test("while a run is going", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    await view.findByRole("button", { name: "Continue" });
    const running = held();
    onRun = () => running.response;
    await user(view).clear(box(view));
    await type(view, "Something else.");
    await waitFor(() => expect(runRequests).toHaveLength(2));
    expect(button(view)).toBeNull();
    running.end();
  });

  test("on a task's page", async () => {
    const channel = fresh();
    window.sessionStorage.setItem(
      `openduet.run-error.${channel.id}`,
      JSON.stringify({
        said: STOPPED,
        after: "a1",
        offer: { after: "a1", calls: [], voice: false },
      }),
    );
    stored = [{ id: "a1", role: "assistant", content: "Half." }];
    const view = render(tree(channel, true));
    await settled(view);
    expect(button(view)).toBeNull();
  });

  test("for a failure this tab did not see, such as a routine's", async () => {
    const channel = fresh();
    stored = [
      { id: "u1", role: "user", content: "Do the report." },
      { id: "a1", role: "assistant", content: "This routine failed: limit." },
    ];
    const view = await opened(channel);
    await view.findByText("This routine failed: limit.");
    expect(button(view)).toBeNull();
  });

  test("when the server never started the turn", async () => {
    const channel = fresh();
    onRun = () => new NativeResponse(null, { status: 500 });
    const view = await opened(channel);
    await type(view, "Do the report.");
    await waitFor(() => expect(box(view).textContent).toBe("Do the report."));
    expect(button(view)).toBeNull();
  });
});

describe("one press, one message", () => {
  test("two presses send one message", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    await act(async () => {
      found.click();
      found.click();
    });
    await view.findByText("Done now.");
    expect(runRequests).toHaveLength(2);
  });

  test("a remount after the press offers nothing and sends nothing again", async () => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
    );
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    const kept = window.sessionStorage.getItem(
      `openduet.run-error.${channel.id}`,
    )!;
    await user(view).click(found);
    await view.findByText("Done now.");
    // As if the tab's note had outlived the press, on the conversation as it was before it.
    cleanup();
    queryClient.clear();
    connects = 0;
    stored = runRequests[0]!.messages.concat({
      id: "half-1",
      role: "assistant",
      content: "Half an answer 1.",
    }) as Message[];
    window.sessionStorage.setItem(`openduet.run-error.${channel.id}`, kept);
    const again = await opened(channel);
    await settled(again);
    expect(button(again)).toBeNull();
    expect(runRequests).toHaveLength(2);
  });

  test("under StrictMode one press is one message", async () => {
    const channel = fresh();
    firstFails("FREEDUET_ENGINE_LIMITED");
    const view = render(<StrictMode>{tree(channel)}</StrictMode>);
    await waitFor(() => expect(connects).toBeGreaterThan(0));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    await type(view, "Do the report.");
    await user(view).click(
      await view.findByRole("button", { name: "Continue" }),
    );
    await view.findByText("Done now.");
    expect(runRequests).toHaveLength(2);
  });

  test("a stale tab, when the conversation was continued elsewhere, sends nothing", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    stored = [
      ...(runRequests[0]!.messages as Message[]),
      { id: "half-1", role: "assistant", content: "Half an answer 1." },
      { id: "other-tab", role: "user", content: PLAIN },
    ];
    await user(view).click(found);
    await view.findByText(PLAIN);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 150));
    });
    expect(runRequests).toHaveLength(1);
    expect(button(view)).toBeNull();
  });

  test("when the conversation cannot be read, nothing is sent and the button says so", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    stored = "unreadable";
    storeMs = 100;
    await user(view).click(found);
    await view.findByText(SOURCE["chat.continue.notSent"]);
    expect(runRequests).toHaveLength(1);
    stored = [];
    await user(view).click(
      await view.findByRole("button", { name: "Continue" }),
    );
    await view.findByText("Done now.");
    expect(runRequests).toHaveLength(2);
  });

  test("a card raised since the button was drawn stops the press", async () => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
    );
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    inbox = { ...NO_CARDS, requests: [card({ threadId: channel.threadId })] };
    await user(view).click(found);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    expect(runRequests).toHaveLength(1);
    expect(button(view)).toBeNull();
  });
});

test("the two messages are real words in all twelve languages, with no address and no lesson code", () => {
  for (const id of [
    "chat.continue.message",
    "chat.continue.messageChecked",
  ] as const) {
    const texts = [
      SOURCE[id],
      ...Object.values(CATALOGS).map((catalog) => catalog![id] as string),
    ];
    expect(new Set(texts).size).toBe(12);
    for (const text of texts) {
      expect(text).not.toMatch(/[@]|\bL-[0-9A-Z]{4}\b/);
      expect(text.length).toBeGreaterThan(10);
      expect(text.length).toBeLessThan(600);
    }
  }
});
