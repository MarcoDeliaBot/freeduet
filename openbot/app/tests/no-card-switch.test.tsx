import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { CopilotKitProvider, useCopilotKit } from "@copilotkit/react-core/v2";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { observeApprovalAgent } from "@/lib/copilot/approval-context";
import { SignInTool } from "@/lib/copilot/sign-in-tool";
import { queryClient } from "@/query-client";
import { Route as PasswordsRoute } from "@/routes/_authed/settings/passwords";
import { settleReactWork } from "./settle-react-work";

/**
 * D481: the Passwords page switches "type with no card" on and off behind a warning, and the sign-in tool
 * sends the run that asks, which is how the server tells the person's own live turn.
 */

beforeAll(() => GlobalRegistrator.register());
const originalFetch = global.fetch;
afterEach(() => {
  cleanup();
  queryClient.clear();
  global.fetch = originalFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

type Call = { method: string; path: string; body: unknown };

function server(noCard: () => Record<string, unknown>) {
  const calls: Call[] = [];
  global.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = new URL(String(input), "http://127.0.0.1").pathname;
      const method = init?.method ?? "GET";
      calls.push({
        method,
        path,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (path === "/api/passwords/no-card") return Response.json(noCard());
      if (path.startsWith("/api/passwords/no-card/"))
        return Response.json({ ok: true });
      if (path === "/api/passwords")
        return Response.json({
          passwordManager: true,
          exampleKey: false,
          logins: [
            {
              id: "l1",
              origin: "https://portal.example",
              username: "alice",
              createdAt: "2026-10-12T10:00:00Z",
              updatedAt: "2026-10-12T10:00:00Z",
              lastUsedAt: null,
              usable: true,
            },
          ],
        });
      if (path.startsWith("/api/agents"))
        return Response.json({
          agents: [{ id: "iris", name: "Iris" }],
        });
      return Response.json({ error: "Not found" }, { status: 404 });
    },
    { preconnect: originalFetch.preconnect },
  );
  return calls;
}

function page() {
  const Page = PasswordsRoute.options.component as () => ReactNode;
  return render(
    <QueryClientProvider client={queryClient}>
      <Page />
    </QueryClientProvider>,
  );
}

test("the switch is set only after the warning, with a member chosen", async () => {
  const calls = server(() => ({ available: true, switches: [] }));
  const tree = page();
  fireEvent.click(await tree.findByText("Type with no card"));
  await waitFor(() =>
    expect(
      tree.getByText(/signs it out of every site.*runs no commands/),
    ).toBeDefined(),
  );
  expect(tree.getByText(/a page the member chose/)).toBeDefined();
  const confirm = tree.getByText("Reset and switch on").closest("button");
  expect(confirm?.disabled).toBe(true);
  expect(calls.some((call) => call.method === "PUT")).toBe(false);

  await tree.findByText("Iris");
  fireEvent.change(tree.getByLabelText("Member"), {
    target: { value: "iris" },
  });
  fireEvent.click(tree.getByText("Reset and switch on"));
  await waitFor(() =>
    expect(calls.find((call) => call.method === "PUT")).toEqual({
      method: "PUT",
      path: "/api/passwords/no-card/iris",
      body: { loginId: "l1", confirm: true },
    }),
  );
});

test("a set switch says for whom, and switching it off warns about the reset first", async () => {
  const calls = server(() => ({
    available: true,
    switches: [
      {
        botId: "iris",
        loginId: "l1",
        state: "on",
        since: "2026-10-12T10:00:00Z",
      },
    ],
  }));
  const tree = page();
  await tree.findByText("Typed with no card for Iris");
  fireEvent.click(tree.getByText("Switch off"));
  await tree.findByText(/The computer of Iris is reset/);
  expect(calls.some((call) => call.method === "DELETE")).toBe(false);
  fireEvent.click(tree.getByText("Reset and switch off"));
  await waitFor(() =>
    expect(calls.find((call) => call.method === "DELETE")?.path).toBe(
      "/api/passwords/no-card/iris",
    ),
  );
});

test("an unfinished switch, and one whose login was deleted, can still be switched off", async () => {
  server(() => ({
    available: true,
    switches: [
      {
        botId: "iris",
        loginId: "l1",
        state: "turning_on",
        since: "2026-10-12T10:00:00Z",
      },
      {
        botId: "leo",
        loginId: "gone",
        state: "on",
        since: "2026-10-12T10:00:00Z",
      },
    ],
  }));
  const tree = page();
  await tree.findByText(/Not finished\. Iris runs no commands/);
  await tree.findByText(/The saved login was deleted\. leo still runs no/);
  expect(tree.getAllByText("Switch off")).toHaveLength(2);
  expect(tree.getByText("Try again")).toBeDefined();
});

test("where it is not available, nothing offers it", async () => {
  server(() => ({ available: false, switches: [] }));
  const tree = page();
  await tree.findByText("https://portal.example");
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(tree.queryByText("Type with no card")).toBeNull();
});

type Handler = (args: unknown, context: unknown) => Promise<unknown>;

test("the sign-in tool sends the run that asks", async () => {
  const calls: Call[] = [];
  global.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = new URL(String(input), "http://127.0.0.1").pathname;
      calls.push({
        method: init?.method ?? "GET",
        path,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return Response.json({ error: "stop here" }, { status: 400 });
    },
    { preconnect: originalFetch.preconnect },
  );
  const kept: { handler?: Handler } = {};
  function Capture() {
    const { copilotkit } = useCopilotKit();
    kept.handler = copilotkit.getTool({
      toolName: "computer_request_sign_in",
    })?.handler as Handler | undefined;
    return null;
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CopilotKitProvider>
        <SignInTool />
        <Capture />
      </CopilotKitProvider>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(kept.handler).toBeDefined());

  const input = {
    threadId: "thread-1",
    runId: "run-1",
    messages: [{ id: "m1", role: "user", content: "Sign in to the portal" }],
    state: {},
    tools: [],
    context: [],
    forwardedProps: {},
  };
  const agent = {
    threadId: "thread-1",
    messages: input.messages,
    subscribe(subscriber: {
      onRunInitialized: (event: { input: unknown }) => void;
    }) {
      subscriber.onRunInitialized({ input });
      return { unsubscribe() {} };
    },
  };
  observeApprovalAgent(agent as never, "default");
  await kept.handler?.(
    { site: "https://portal.example" },
    {
      agent,
      toolCall: {
        id: "call-1",
        function: {
          name: "computer_request_sign_in",
          arguments: '{"site":"https://portal.example"}',
        },
      },
    },
  );
  const asked = calls.find((call) => call.method === "POST")?.body as {
    run?: { threadId?: string; messages?: unknown[] };
  };
  expect(asked.run?.threadId).toBe("thread-1");
  expect(asked.run?.messages?.length).toBeGreaterThan(0);
});
