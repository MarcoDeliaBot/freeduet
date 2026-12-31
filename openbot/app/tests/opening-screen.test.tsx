import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import {
  OPENING_ANSWER_KEY,
  OPENING_LOOK_KEY,
  parseOpening,
  readOpening,
  setOpening,
} from "@/freeduet/opening/choice";
import { useOpeningCover } from "@/freeduet/opening/cover";
import {
  canAllowFromOpening,
  openingDecisions,
} from "@/freeduet/opening/decisions";
import { OpeningScreen, SETTLE_MS } from "@/freeduet/opening/opening-screen";
import { OpeningSetting } from "@/freeduet/opening/opening-setting";
import { WideProvider } from "@/freeduet/wide/band";
import type { ApprovalRequest } from "@/lib/approvals";
import { queryClient } from "@/query-client";
import { settleReactWork } from "./settle-react-work";

/** D506: Chat's first screen, and the two choices that shape it. */

let realFetch: typeof fetch;
let requests: ApprovalRequest[] = [];
let decided: { id: string; body: unknown }[] = [];

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
  realFetch = globalThis.fetch;
});
beforeEach(() => {
  queryClient.clear();
  window.sessionStorage.clear();
  setOpening({ look: "lake", answer: "review" });
  decided = [];
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/decision")) {
        const id = url.split("/").at(-2) as string;
        decided.push({ id, body: JSON.parse(String(init?.body)) });
        requests = requests.filter((one) => one.id !== id);
        return Response.json({ id, status: "approved" });
      }
      if (url.endsWith("/api/approvals"))
        return Response.json({ enabled: true, requests, questions: [] });
      if (url.endsWith("/api/agents")) return Response.json({ agents: [] });
      return Response.json({});
    },
    { preconnect: realFetch.preconnect },
  );
});
afterEach(() => {
  cleanup();
  requests = [];
});
afterAll(async () => {
  await settleReactWork();
  queryClient.clear();
  globalThis.fetch = realFetch;
  GlobalRegistrator.unregister();
});

function request(
  id: string,
  toolRef: string,
  policy: Partial<NonNullable<ApprovalRequest["action"]["policy"]>> = {},
  createdAt = "2026-12-31T10:00:00Z",
): ApprovalRequest {
  return {
    id,
    status: "pending",
    createdAt,
    action: {
      botId: "inbox",
      toolRef,
      effect: "write",
      scope: "x",
      threadId: "t",
      args: { to: "x@example.com", subject: "Visit", body: "Tuesday works." },
      target: {},
      policy: {
        behaviour: "ask",
        source: "auto_review",
        reason: "",
        ...policy,
      },
    },
  };
}
const MAIL = "openbot/share_private_information";
const ARCHIVE = "google-imap/gmail_archive_messages";

function Conversation() {
  const cover = useOpeningCover();
  return (
    <main>
      {cover}
      <div data-testid="transcript" inert={cover !== null}>
        the conversation
      </div>
    </main>
  );
}
const open = () =>
  render(
    <QueryClientProvider client={queryClient}>
      <WideProvider value="full">
        <OpeningScreen>
          <Conversation />
        </OpeningScreen>
      </WideProvider>
    </QueryClientProvider>,
  );
const cover = (view: ReturnType<typeof open>) =>
  view.container.querySelector("[data-opening]");

test("a kept value nobody wrote reads as the lake, and as read first", () => {
  expect(parseOpening(null, null)).toEqual({ look: "lake", answer: "review" });
  expect(parseOpening("sea", "yes")).toEqual({
    look: "lake",
    answer: "review",
  });
  expect(parseOpening("plain", "direct")).toEqual({
    look: "plain",
    answer: "direct",
  });
});

test("read first: only tidying the mailbox can be allowed at once", () => {
  for (const light of [
    "google-imap/gmail_archive_messages",
    "google-workspace/gmail_label_messages",
    "google-imap/gmail_create_label",
    "google-imap/gmail_mark_messages",
    "google-imap/gmail_restore_messages",
  ])
    expect([light, canAllowFromOpening(request("a", light), "review")]).toEqual(
      [light, true],
    );
  for (const heavy of [
    MAIL,
    "google-imap/gmail_send_reply",
    "google-imap/gmail_bin_messages",
    "google-imap/gmail_create_rule",
    "computer_click",
    "host/run",
    "shop/buy_now",
    "other/google-imap/gmail_archive_messages",
    "google-imap/gmail_archive_messages_and_pay",
  ])
    expect([heavy, canAllowFromOpening(request("a", heavy), "review")]).toEqual(
      [heavy, false],
    );
});

test("allow at once: a reply to an email can be, but never what is handed to the person or asked every time", () => {
  expect(canAllowFromOpening(request("a", MAIL), "direct")).toBe(true);
  for (const policy of [
    { behaviour: "hand_off" as const },
    { behaviour: "deny" as const },
    { source: "always_ask" },
    { source: "safety" },
  ])
    for (const answer of ["review", "direct"] as const)
      expect(canAllowFromOpening(request("a", ARCHIVE, policy), answer)).toBe(
        false,
      );
});

test("what has waited longest comes first, and what is decided is not there", () => {
  const list = openingDecisions({
    enabled: true,
    rules: [],
    teamRules: [],
    requests: [
      request("new", MAIL, {}, "2026-12-31T12:00:00Z"),
      { ...request("done", MAIL), status: "approved" },
      request("old", MAIL, {}, "2026-12-31T08:00:00Z"),
    ],
    questions: [
      {
        id: "q",
        botId: "inbox",
        threadId: "t",
        question: "Which day?",
        createdAt: "2026-12-31T09:00:00Z",
      },
    ],
  });
  expect(list.map((one) => one.id)).toEqual(["old", "q", "new"]);
});

test("it covers the conversation, and an email has no Allow once until it is read", async () => {
  requests = [request("m", MAIL)];
  const view = open();
  await waitFor(() => expect(cover(view)).not.toBeNull());
  expect(view.getByTestId("transcript").hasAttribute("inert")).toBe(true);
  expect(view.queryByRole("button", { name: "Allow once" })).toBeNull();
  expect(view.getByRole("button", { name: "Refuse" })).toBeDefined();
  fireEvent.click(view.getByRole("button", { name: /^Review/ }));
  // The app's own card: the whole message, then its own buttons.
  expect(view.container.textContent).toContain("Tuesday works.");
  fireEvent.click(view.getByRole("button", { name: "Allow once" }));
  await waitFor(() =>
    expect(decided).toEqual([{ id: "m", body: { decision: "allow_once" } }]),
  );
  // Nothing left: the conversation is back.
  await waitFor(() => expect(cover(view)).toBeNull());
  expect(view.getByTestId("transcript").hasAttribute("inert")).toBe(false);
});

test("allow at once: one press decides that request, once, through the one route", async () => {
  setOpening({ answer: "direct" });
  requests = [request("m", MAIL)];
  const view = open();
  fireEvent.click(await view.findByRole("button", { name: "Allow once" }));
  await waitFor(() =>
    expect(decided).toEqual([{ id: "m", body: { decision: "allow_once" } }]),
  );
});

test("a double press answers one request: the next one waits until the list has settled", async () => {
  setOpening({ answer: "direct" });
  requests = [
    request("first", MAIL, {}, "2026-12-31T08:00:00Z"),
    request("second", MAIL, {}, "2026-12-31T09:00:00Z"),
  ];
  const view = open();
  const buttons = () => view.getAllByRole("button", { name: "Allow once" });
  await waitFor(() => expect(buttons()).toHaveLength(2));
  fireEvent.click(buttons()[0]);
  await waitFor(() => expect(buttons()).toHaveLength(1));
  // The second request is now where the first one was.
  fireEvent.click(buttons()[0]);
  await Bun.sleep(50);
  fireEvent.click(buttons()[0]);
  expect(decided.map((one) => one.id)).toEqual(["first"]);
  await Bun.sleep(SETTLE_MS);
  fireEvent.click(buttons()[0]);
  await waitFor(() =>
    expect(decided.map((one) => one.id)).toEqual(["first", "second"]),
  );
});

test("allow at once: a new email, which the server asks every time, still opens first", async () => {
  setOpening({ answer: "direct" });
  requests = [request("m", MAIL, { source: "always_ask" })];
  const view = open();
  await view.findByRole("button", { name: /^Review/ });
  expect(view.queryByRole("button", { name: "Allow once" })).toBeNull();
});

test("closed, it does not come back for the same decisions, and does for a new one", async () => {
  requests = [request("m", MAIL)];
  const first = open();
  fireEvent.click(
    await first.findByRole("button", { name: "Open the conversation" }),
  );
  expect(cover(first)).toBeNull();
  first.unmount();
  const second = open();
  await waitFor(() =>
    expect(queryClient.getQueryData(["approvals"])).toBeDefined(),
  );
  expect(cover(second)).toBeNull();
  second.unmount();
  requests = [request("m", MAIL), request("n", MAIL)];
  queryClient.clear();
  const third = open();
  await waitFor(() => expect(cover(third)).not.toBeNull());
});

test("one that arrives in the conversation does not cover it", async () => {
  const view = open();
  await waitFor(() =>
    expect(queryClient.getQueryData(["approvals"])).toBeDefined(),
  );
  requests = [request("m", MAIL)];
  await queryClient.refetchQueries({ queryKey: ["approvals"] });
  expect(cover(view)).toBeNull();
});

test("the conversation as before: nothing is drawn over it", async () => {
  setOpening({ look: "off" });
  requests = [request("m", MAIL)];
  const view = open();
  await waitFor(() =>
    expect(queryClient.getQueryData(["approvals"])).toBeDefined(),
  );
  expect(cover(view)).toBeNull();
});

test("Settings keeps both choices in this browser, and warns before Allow at once", () => {
  const view = render(<OpeningSetting />);
  fireEvent.click(view.getByRole("radio", { name: "Plain" }));
  fireEvent.click(view.getByRole("radio", { name: "Allow at once" }));
  expect(readOpening()).toEqual({ look: "plain", answer: "direct" });
  expect(window.localStorage.getItem(OPENING_LOOK_KEY)).toBe("plain");
  expect(window.localStorage.getItem(OPENING_ANSWER_KEY)).toBe("direct");
  expect(view.container.textContent).toContain("cannot be taken back");
  // With the conversation as before there is no first screen to answer from.
  fireEvent.click(view.getByRole("radio", { name: "The conversation" }));
  expect(view.queryByRole("radio", { name: "Allow at once" })).toBeNull();
});
