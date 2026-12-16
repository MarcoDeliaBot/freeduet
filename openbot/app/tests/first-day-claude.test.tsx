import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useFirstDayGreeting } from "@/components/shell/first-day";
import { chainIsClaudeOnly } from "@/freeduet/claude-connect";
import { ClaudeConnectCard } from "@/freeduet/claude-connect-card";
import { firstDayClaimKey } from "@/lib/channels/first-day-claim";
import { settleReactWork } from "./settle-react-work";

/**
 * First start (docs/design/first-start.md, S6): the first-day greeting waits for Claude. The hook is drawn on its own,
 * with a greeting that counts its sends and can be made to fail; the server is faked for the Claude check and the
 * capabilities. Nothing here sends a real message.
 */

/*
 * Each test has its own person and Bot: claim-once keeps the claims of this page for its whole life (a sent greeting
 * is never sent again here), so a shared key would let only the first test send.
 */
let claimKey = "";
let claimSeq = 0;
const originalFetch = globalThis.fetch;
let checks: { status: number; body: unknown }[] = [];
/** What the Engines page reads for the Bot: by default its chain is Claude Code only. */
const MEMBER = "openduet";
let engines: { status: number; body: unknown };
const CLAUDE_ONLY = {
  status: 200,
  body: { members: [{ id: MEMBER, chain: ["claude-code"] }] },
};
let sends: number;
let failNextSend: boolean;

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

beforeEach(() => {
  claimSeq += 1;
  claimKey = `person-${claimSeq}:openduet`;
  checks = [];
  engines = CLAUDE_ONLY;
  sends = 0;
  failNextSend = false;
  window.localStorage.clear();
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/api/capabilities")) return Response.json({});
    if (url.endsWith("/api/freeduet/engines"))
      return Response.json(engines.body, { status: engines.status });
    if (url.endsWith("/api/freeduet/engines/claude/check")) {
      const next = checks.shift() ?? { status: 200, body: {} };
      return Response.json(next.body, { status: next.status });
    }
    return new Response("{}", { status: 404 });
  }) as typeof fetch;
});
afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
  window.localStorage.clear();
});

const NOT_CONNECTED = {
  status: 200,
  body: { installed: true, signedIn: false, reason: null },
};
const CONNECTED = {
  status: 200,
  body: { installed: true, signedIn: true, reason: null },
};

/** A greeting that counts its sends; the first one fails when `failNextSend` is set. */
async function greet() {
  sends += 1;
  if (failNextSend) {
    failNextSend = false;
    throw new Error("the send did not reach the server");
  }
}

function Greeting() {
  const first = useFirstDayGreeting({
    claimKey,
    memberId: MEMBER,
    clear: () => true,
    greet,
  });
  if (!first.held) return <p data-testid="no-card">no card</p>;
  return (
    <ClaudeConnectCard
      onConnected={first.connected}
      onRetry={first.retry}
      problem={first.held}
      reason="Claude is not connected yet."
    />
  );
}

/** The greeting drawn the way the app draws it: under the query client the card reads the deployment with. */
const mount = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <Greeting />
    </QueryClientProvider>,
  );

const checkAgain = (view: ReturnType<typeof render>) =>
  view.getByRole("button", { name: "Check again" });

describe("the first-day greeting waits for Claude", () => {
  test("signed out: no greeting is sent and the card is shown", async () => {
    checks = [NOT_CONNECTED];
    const view = mount();
    await waitFor(() =>
      expect(view.getByTestId("claude-connect-card")).toBeTruthy(),
    );
    expect(sends).toBe(0);
    expect(window.localStorage.getItem(firstDayClaimKey(claimKey))).toBeNull();
  });

  test("a free engine in the chain and Claude signed out: the greeting is sent, and no card is shown", async () => {
    engines = {
      status: 200,
      body: {
        members: [{ id: MEMBER, chain: ["openrouter-free", "claude-code"] }],
      },
    };
    checks = [NOT_CONNECTED];
    const view = mount();
    await waitFor(() => expect(sends).toBe(1));
    expect(view.queryByTestId("claude-connect-card")).toBeNull();
    expect(view.getByTestId("no-card")).toBeTruthy();
  });

  test("the chain cannot be read: the greeting is sent as before, and no card is shown", async () => {
    engines = { status: 403, body: { error: "administrator only" } };
    checks = [NOT_CONNECTED];
    const view = mount();
    await waitFor(() => expect(sends).toBe(1));
    expect(view.queryByTestId("claude-connect-card")).toBeNull();
  });

  test("Check again answers signed in: the held greeting is sent exactly once, and a later open sends nothing more", async () => {
    checks = [NOT_CONNECTED, CONNECTED, CONNECTED];
    const view = mount();
    await waitFor(() => expect(checkAgain(view)).toBeTruthy());
    expect(sends).toBe(0);

    fireEvent.click(checkAgain(view));
    await waitFor(() => expect(sends).toBe(1));
    await waitFor(() =>
      expect(view.queryByTestId("claude-connect-card")).toBeNull(),
    );
    expect(
      window.localStorage.getItem(firstDayClaimKey(claimKey)),
    ).not.toBeNull();

    // The greeting went and the card is gone; Chat opened again (a fresh mount, same claim) sends nothing more.
    cleanup();
    const again = mount();
    await settleReactWork();
    expect(sends).toBe(1);
    expect(again.getByTestId("no-card")).toBeTruthy();
  });

  test("a failed send does not spend the claim, and Send my message again sends it once more", async () => {
    checks = [NOT_CONNECTED, CONNECTED];
    failNextSend = true;
    const view = mount();
    await waitFor(() => expect(checkAgain(view)).toBeTruthy());

    fireEvent.click(checkAgain(view));
    await waitFor(() => expect(sends).toBe(1));
    // The send failed: the claim is given back, and the card stays with its retry.
    expect(window.localStorage.getItem(firstDayClaimKey(claimKey))).toBeNull();
    const retry = await waitFor(() =>
      view.getByRole("button", { name: "Send my message again" }),
    );

    fireEvent.click(retry);
    await waitFor(() => expect(sends).toBe(2));
    await waitFor(() =>
      expect(view.queryByTestId("claude-connect-card")).toBeNull(),
    );
    expect(
      window.localStorage.getItem(firstDayClaimKey(claimKey)),
    ).not.toBeNull();
  });
});

describe("the hold rule reads the chain", () => {
  test("only a chain of Claude Code alone is Claude-only; empty, unreadable or mixed chains are not", () => {
    expect(chainIsClaudeOnly(["claude-code"])).toBe(true);
    expect(chainIsClaudeOnly(["claude-code", "openrouter-free"])).toBe(false);
    expect(chainIsClaudeOnly(["openrouter-free", "claude-code"])).toBe(false);
    expect(chainIsClaudeOnly([])).toBe(false);
    expect(chainIsClaudeOnly(undefined)).toBe(false);
    expect(chainIsClaudeOnly("claude-code")).toBe(false);
  });
});
