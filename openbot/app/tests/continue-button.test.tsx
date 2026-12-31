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
import {
  APPROVAL_WAITING_RESULT,
  forgetSeedClaims,
} from "@/lib/channels/run-lifecycle";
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
/** How late the cards answer, to do something while the button's read is going. */
let inboxMs = 0;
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
      if (url.pathname === "/api/approvals") {
        await new Promise((resolve) => setTimeout(resolve, inboxMs));
        return served(inbox);
      }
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
afterAll(async () => {
  // React may still have a task queued, which would find no window.
  await new Promise((resolve) => setTimeout(resolve, 100));
  GlobalRegistrator.unregister();
});

const NOBODY_BUSY: WorkStatus = {
  handoffs: [],
  members: [],
  at: "",
  relaying: [],
};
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
  inboxMs = 0;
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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The roster's busy flag: a turn this tab did not start is going. */
function roster(channel: AgentChannel, busy: boolean) {
  queryClient.setQueryData(channelKeys.list(), {
    pages: [{ channels: [{ ...channel, busy }], nextCursor: null }],
    pageParams: [""],
  });
}

/** The store holds the stopped turn, as a real one does when a followed turn is read back. */
function keptInStore() {
  stored = [
    ...(runRequests[0]!.messages as Message[]),
    { id: "half-1", role: "assistant", content: "Half an answer 1." },
  ];
}

/** The followed turn is over, and it said nothing new. */
async function endFollow(
  channel: AgentChannel,
  joined: ReturnType<typeof held>,
) {
  await act(async () => {
    roster(channel, false);
    try {
      joined.push([
        { type: "RUN_STARTED", threadId: "t", runId: "followed" },
        { type: "RUN_FINISHED", threadId: "t", runId: "followed" },
      ]);
      joined.end();
    } catch {
      // Stop already closed the stream.
    }
    await sleep(1500);
  });
}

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
    // The live regions hold the warning and the notice, never the button.
    expect(found.closest('[role="status"]')).toBeNull();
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
    // Nothing is shown, so no group named "Continue" is left to read out (D459).
    expect(
      view.queryByRole("group", { name: SOURCE["chat.continue.button"] }),
    ).toBeNull();
    // The pressed button is gone and the focus did not fall to the page.
    expect(
      view.container.ownerDocument.activeElement?.hasAttribute(
        "data-continue-anchor",
      ),
    ).toBe(true);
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
    const offer = view.container.querySelector("[data-continue-anchor]")!;
    // The group is named while it holds the button.
    expect(offer.getAttribute("aria-label")).toBe(
      SOURCE["chat.continue.button"],
    );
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
    expect(
      [...offer.querySelectorAll('[role="status"]')].some((region) =>
        region.textContent?.includes(SOURCE["chat.continue.warning"]),
      ),
    ).toBe(true);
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
    expect(view.getByText(SOURCE["chat.continue.notSent"])).toBeTruthy();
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
    expect(view.getByText(SOURCE["chat.continue.notSent"])).toBeTruthy();
  });

  test("two presses at once, on a slow store, say nothing about a press not sent", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    storeMs = 150;
    await act(async () => {
      found.click();
      found.click();
      await sleep(60);
    });
    expect(view.queryByText(SOURCE["chat.continue.notSent"])).toBeNull();
    await view.findByText("Done now.");
    expect(runRequests).toHaveLength(2);
  });

  test("a turn followed from elsewhere during the press: nothing is sent, and the button comes back", async () => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
    );
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    inboxMs = 200;
    const joined = held();
    onConnect = () => joined.response;
    await act(async () => {
      found.click();
      roster(channel, true);
      await sleep(400);
    });
    expect(runRequests).toHaveLength(1);
    expect(button(view)).toBeNull();
    inboxMs = 0;
    keptInStore();
    await endFollow(channel, joined);
    expect(await view.findByRole("button", { name: "Continue" })).toBeTruthy();
    expect(view.getByText(SOURCE["chat.continue.notSent"])).toBeTruthy();
    expect(runRequests).toHaveLength(1);
  });

  test("a typed message sent during the press: the press says nothing was sent (D459)", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED", [
      SEARCH,
    ]);
    await send();
    const found = await view.findByRole("button", {
      name: "Check, then continue",
    });
    inboxMs = 300;
    const running = held();
    onRun = () => running.response;
    await act(async () => {
      found.click();
      await sleep(20);
    });
    await type(view, "Something else.");
    await view.findByText(SOURCE["chat.continue.notSent"], undefined, {
      timeout: 3000,
    });
    // The typed message went; the press added no run of its own.
    expect(runRequests).toHaveLength(2);
    expect(userMessages(runRequests[1]).at(-1)!.content).toBe(
      "Something else.",
    );
    running.end();
  });

  test("words put back in the box leave it when the press goes", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    await waitFor(() => expect(box(view).textContent).toBe("Do the report."));
    await user(view).click(found);
    await view.findByText("Done now.");
    await waitFor(() => expect(box(view).textContent).toBe(""));
  });

  test("words the person edited stay in the box", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    const found = await view.findByRole("button", { name: "Continue" });
    await waitFor(() => expect(box(view).textContent).toBe("Do the report."));
    await user(view).type(box(view), " And one more thing.");
    const edited = box(view).textContent;
    await user(view).click(found);
    await view.findByText("Done now.");
    await act(async () => {
      await sleep(100);
    });
    expect(box(view).textContent).toBe(edited);
  });
});

describe("a press that stops again keeps what was done before", () => {
  /** The first turn sends a mail and stops; every turn after it stops with no call of its own. */
  async function chain(turns: number, second?: () => void) {
    const channel = fresh();
    onRun = (input) => {
      if (runRequests.length === 2) second?.();
      return runRequests.length <= turns
        ? sse(
            failed(
              input,
              "FREEDUET_ENGINE_LIMITED",
              runRequests.length === 1 ? [MAIL] : [],
            ),
          )
        : answered(input);
    };
    const view = await opened(channel);
    await type(view, "Do the report.");
    for (let press = 1; press < turns; press += 1) {
      const found = await view.findByRole("button", {
        name: "Check, then continue",
      });
      await user(view).click(found);
      await waitFor(() => expect(runRequests).toHaveLength(press + 1));
    }
    return { channel, view };
  }
  const listed = (view: View) =>
    [...view.container.querySelectorAll("[data-continue-anchor] li")].map(
      (item) => item.textContent,
    );
  const SENT = ["Send your email (no result)"];

  test.each([
    ["one press", 2],
    ["two presses in a row", 3],
  ])(
    "after %s: the warning, the step, and 'check first'",
    async (_n, turns) => {
      const { view } = await chain(turns);
      const found = await view.findByRole("button", {
        name: "Check, then continue",
      });
      expect(listed(view)).toEqual(SENT);
      await user(view).click(found);
      await view.findByText("Done now.");
      expect(userMessages(runRequests[turns]).at(-1)!.content).toBe(CHECKED);
    },
  );

  test("Full access on: no button under the second stop", async () => {
    // Switched on once the second turn is on its way: the first button was drawn without it.
    const { view } = await chain(2, () => {
      access = { bots: { [BOT]: { since: "" } }, recent: [] };
    });
    await act(async () => {
      await sleep(300);
    });
    expect(button(view)).toBeNull();
  });

  test("a reload after the second stop keeps the warning", async () => {
    const { channel, view } = await chain(2);
    await view.findByRole("button", { name: "Check, then continue" });
    stored = [
      ...(runRequests[1]!.messages as Message[]),
      { id: "half-2", role: "assistant", content: "Half an answer 2." },
    ];
    cleanup();
    queryClient.clear();
    connects = 0;
    const again = await opened(channel);
    await again.findByRole("button", { name: "Check, then continue" });
    expect(listed(again)).toEqual(SENT);
  });

  test("a reload between the stop and the press carries the steps too", async () => {
    const channel = fresh();
    onRun = (input) =>
      runRequests.length <= 2
        ? sse(
            failed(
              input,
              "FREEDUET_ENGINE_LIMITED",
              runRequests.length === 1 ? [MAIL] : [],
            ),
          )
        : answered(input);
    const view = await opened(channel);
    await type(view, "Do the report.");
    await view.findByRole("button", { name: "Check, then continue" });
    stored = [
      ...(runRequests[0]!.messages as Message[]),
      { id: "half-1", role: "assistant", content: "Half an answer 1." },
    ];
    cleanup();
    queryClient.clear();
    connects = 0;
    const again = await opened(channel);
    await user(again).click(
      await again.findByRole("button", { name: "Check, then continue" }),
    );
    await waitFor(() => expect(runRequests).toHaveLength(2));
    await again.findByRole("button", { name: "Check, then continue" });
    expect(listed(again)).toEqual(SENT);
  });

  test("a result that reached the conversation since marks the step done", async () => {
    const channel = fresh();
    onRun = (input) => {
      const events = failed(
        input,
        "FREEDUET_ENGINE_LIMITED",
        runRequests.length === 1 ? [{ ...MAIL, result: true }] : [],
      );
      for (const event of events)
        if (event.type === "TOOL_CALL_RESULT")
          Object.assign(event, { content: APPROVAL_WAITING_RESULT });
      return sse(events);
    };
    const view = await opened(channel);
    await type(view, "Do the report.");
    const found = await view.findByRole("button", {
      name: "Check, then continue",
    });
    expect(listed(view)).toEqual(SENT);
    // The card was approved: the store holds the real result, and it takes the placeholder's place.
    inbox = NO_CARDS;
    stored = [
      ...(runRequests[0]!.messages as Message[]),
      {
        id: "half-1",
        role: "assistant",
        content: "Half an answer 1.",
        toolCalls: [
          {
            id: "mail-1",
            type: "function",
            function: { name: MAIL.name, arguments: "{}" },
          },
        ],
      },
      { id: "real", role: "tool", toolCallId: "mail-1", content: "sent" },
    ];
    await user(view).click(found);
    await waitFor(() => expect(runRequests).toHaveLength(2));
    await view.findByRole("button", { name: "Check, then continue" });
    await waitFor(() => expect(listed(view)).toEqual(["Send your email"]));
  });

  test("a new message typed by the person starts afresh", async () => {
    const { view } = await chain(1);
    await view.findByRole("button", { name: "Check, then continue" });
    onRun = (input) => sse(failed(input, "FREEDUET_ENGINE_LIMITED"));
    await user(view).clear(box(view));
    await type(view, "Something else.");
    await view.findByRole("button", { name: "Continue" });
    expect(listed(view)).toEqual([]);
    expect(view.queryByText(SOURCE["chat.continue.warning"])).toBeNull();
  });
});

describe("the other guards", () => {
  test("Stop pressed after the error, before the stream ends: no button", async () => {
    const channel = fresh();
    const running = held();
    onRun = () => running.response;
    const view = await opened(channel);
    await type(view, "Do the report.");
    await waitFor(() => expect(runRequests).toHaveLength(1));
    act(() => running.push(failed(runRequests[0]!, "FREEDUET_ENGINE_LIMITED")));
    await view.findByText(STOPPED);
    await user(view).click(
      view.getByRole("button", { name: "Stop the member" }),
    );
    await act(async () => {
      try {
        running.end();
      } catch {
        // Stop already closed the stream.
      }
      await sleep(300);
    });
    // The turn is over for this screen; then the time a button would take to be asked for.
    await act(async () => {
      await sleep(400);
    });
    expect(button(view)).toBeNull();
  });

  test("Stop on a followed turn takes the offer away, also past a reload", async () => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
    );
    await send();
    await view.findByRole("button", { name: "Continue" });
    const joined = held();
    onConnect = () => joined.response;
    await act(async () => {
      roster(channel, true);
      await sleep(100);
    });
    expect(button(view)).toBeNull();
    // With words in the box the button there parks them; emptied, it stops.
    await user(view).clear(box(view));
    await user(view).click(
      view.getByRole("button", { name: "Stop the member" }),
    );
    keptInStore();
    await endFollow(channel, joined);
    // The conversation is back, and the button has had time to be asked for.
    await view.findByText("Half an answer 1.");
    await act(async () => {
      await sleep(400);
    });
    expect(button(view)).toBeNull();
    expect(
      window.sessionStorage.getItem(`openduet.run-error.${channel.id}`),
    ).not.toContain('"offer"');
  });

  test("while the next message is still on its way, the old button is gone", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED");
    await send();
    await view.findByRole("button", { name: "Continue" });
    storeMs = 400;
    await user(view).clear(box(view));
    await type(view, "Something else.");
    expect(runRequests).toHaveLength(1);
    expect(button(view)).toBeNull();
    await view.findByText("Done now.");
  });

  test("in a conversation that is closed", async () => {
    const channel = { ...fresh(), active: false };
    window.sessionStorage.setItem(
      `openduet.run-error.${channel.id}`,
      JSON.stringify({
        said: STOPPED,
        after: "a1",
        offer: { after: "a1", calls: [], voice: false },
      }),
    );
    stored = [{ id: "a1", role: "assistant", content: "Half." }];
    onConnect = () => idleJoin(stored as Message[]);
    const view = render(tree(channel));
    await settled(view);
    expect(button(view)).toBeNull();
  });

  test("a message parked while the button was first being decided keeps the draft", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED", [
      SEARCH,
    ]);
    inboxMs = 300;
    onRun = (input) => sse(failed(input, "FREEDUET_ENGINE_LIMITED", [SEARCH]));
    await send();
    await view.findByText(STOPPED);
    await type(view, "And the second page.");
    await waitFor(() => expect(box(view).textContent).toBe("Do the report."), {
      timeout: 3000,
    });
  });

  test("a card for one of the turn's calls, raised elsewhere, hides it", async () => {
    const { view, send } = await stoppedWith("FREEDUET_ENGINE_LIMITED", [
      SEARCH,
    ]);
    inbox = {
      ...NO_CARDS,
      requests: [card({ threadId: "elsewhere", toolCallId: "search-1" })],
    };
    await send();
    await settled(view);
    expect(button(view)).toBeNull();
  });

  test("a card already decided does not hide it", async () => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
    );
    inbox = {
      ...NO_CARDS,
      requests: [
        { ...card({ threadId: channel.threadId }), status: "approved" },
      ],
    };
    await send();
    expect(await view.findByRole("button", { name: "Continue" })).toBeTruthy();
  });

  test("a call that only waits in a card has no result", async () => {
    const channel = fresh();
    onRun = (input) => {
      const events = failed(input, "FREEDUET_ENGINE_LIMITED", [
        { ...MAIL, result: true },
      ]);
      for (const event of events)
        if (event.type === "TOOL_CALL_RESULT")
          Object.assign(event, { content: APPROVAL_WAITING_RESULT });
      return sse(events);
    };
    const view = await opened(channel);
    await type(view, "Do the report.");
    await view.findByRole("button", { name: "Check, then continue" });
    expect(view.getByText("(no result)", { exact: false })).toBeTruthy();
  });

  test.each([
    ["its colleague's answer is still to be said", "this"],
    ["the server cannot say which answers are still to be said", null],
    ["the server says nothing about them", undefined],
  ])("when %s", async (_name, relaying) => {
    const { channel, view, send } = await stoppedWith(
      "FREEDUET_ENGINE_LIMITED",
    );
    work = {
      ...NOBODY_BUSY,
      relaying:
        relaying === "this"
          ? [channel.threadId]
          : (relaying as null | undefined),
    };
    await send();
    await settled(view);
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
