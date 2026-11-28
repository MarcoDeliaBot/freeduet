import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import { CopilotChatConfigurationProvider } from "@copilotkit/react-core/v2";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import type { WorkHandoff } from "@/freeduet/work-status/status";
import { WorkCard } from "@/freeduet/work-status/work-card";
import {
  MIRROR_POLL_MS,
  type Mirror,
  MirrorBody,
  mirrorQueryOptions,
  WatchButton,
  WorkingOnTaskLine,
} from "@/freeduet/work-status/work-mirror";
import { WorkStrip } from "@/freeduet/work-status/work-strip";
import { settleReactWork } from "./settle-react-work";

/** D189: the one-way mirror. It shows a hand-off's steps and state, has no way to send, and opens from the strip, the card and the chat. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const NOW = Date.parse("2026-11-28T10:00:00Z");
const iso = (seconds: number) => new Date(NOW - seconds * 1000).toISOString();
const hop = (over: Partial<WorkHandoff> = {}): WorkHandoff => ({
  id: "hop:a:b",
  fromBotId: "freeduet",
  toBotId: "gamedev",
  toName: "Kai",
  threadId: "t1",
  state: "working",
  since: iso(240),
  title: "Build a small game",
  lastStep: { label: "writing a file", at: iso(20) },
  lastEventAt: iso(20),
  ...over,
});
const mirror = (over: Partial<Mirror> = {}): Mirror => ({
  id: "hop:a:b",
  fromBotId: "freeduet",
  toBotId: "gamedev",
  toName: "Kai",
  threadId: "t1",
  state: "working",
  since: iso(240),
  lastEventAt: iso(20),
  stalled: null,
  task: "Build a small game with a score.",
  steps: [
    { at: iso(60), role: "tool", tool: "write_file", label: "writing a file" },
    {
      at: iso(30),
      role: "assistant",
      text: "The board is drawn. Now the score.",
    },
  ],
  more: false,
  at: iso(0),
  ...over,
});

let calls: Array<{ url: string; method: string }>;
const originalFetch = global.fetch;
beforeEach(() => {
  calls = [];
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, method: init?.method ?? "GET" });
    if (url === "/api/agents")
      return Response.json({
        agents: [
          { id: "freeduet", name: "Iris" },
          { id: "gamedev", name: "Kai" },
        ],
      });
    if (url.startsWith("/api/freeduet/work-status/"))
      return Response.json({ "work-mirror": mirror() });
    if (url === "/api/freeduet/work-status")
      return Response.json({
        "work-status": { handoffs: [hop()], members: [], at: iso(0) },
      });
    return new Response(null, { status: 404 });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  global.fetch = originalFetch;
});

function inApp(ui: React.ReactElement, language: "en" | "it" = "en") {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AppLanguageValue language={language}>{ui}</AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the panel shows the task, the state and the steps, in English", () => {
  const page = inApp(<MirrorBody mirror={mirror()} />);
  expect(page.getByTestId("mirror-state").textContent).toBe("Working");
  expect(page.getByTestId("mirror-task").textContent).toContain("score");
  const steps = page.getAllByTestId("mirror-step");
  expect(steps).toHaveLength(2);
  expect(steps[0]?.textContent).toBe("writing a file (write_file)");
  expect(steps[1]?.textContent).toContain("The board is drawn");
  expect(page.container.textContent).toContain("Read only");
});

test("the panel reads Italian, and says each state", () => {
  const page = inApp(<MirrorBody mirror={mirror()} />, "it");
  expect(page.getByTestId("mirror-state").textContent).toBe("Al lavoro");
  expect(page.container.textContent).toContain("Sola lettura");
  cleanup();
  const states: Array<[Partial<Mirror>, string]> = [
    [{ state: "queued" }, "Waiting to start"],
    [{ state: "waiting" }, "Waiting for you"],
    [{ state: "stuck" }, "Stuck: no sign of life"],
    [{ state: "done" }, "Finished"],
    [{ stalled: { reason: "it ran out of tries" } }, "Did not finish"],
  ];
  for (const [over, words] of states) {
    const each = inApp(<MirrorBody mirror={mirror(over)} />);
    expect(each.getByTestId("mirror-state").textContent).toContain(words);
    cleanup();
  }
});

test("older steps not shown are said", () => {
  const page = inApp(<MirrorBody mirror={mirror({ more: true })} />);
  expect(page.getByTestId("mirror-more")).toBeTruthy();
});

test("the panel has no text box and no send button", () => {
  const page = inApp(<MirrorBody mirror={mirror()} />);
  expect(page.container.querySelector("textarea")).toBeNull();
  expect(page.container.querySelector("input")).toBeNull();
  expect(page.container.querySelector("form")).toBeNull();
  expect(page.container.querySelector('[contenteditable="true"]')).toBeNull();
  expect(page.container.querySelector("button")).toBeNull();
});

test("opening the mirror sends nothing: every request is a GET, and none is a message", async () => {
  const page = inApp(<WatchButton hopId="hop:a:b" name="Kai" />);
  fireEvent.click(page.getByTestId("watch-button"));
  await waitFor(() =>
    expect(
      page.baseElement.querySelector('[data-testid="mirror-body"]'),
    ).toBeTruthy(),
  );
  const body = page.baseElement.querySelector('[data-testid="mirror-body"]');
  expect(body?.textContent).toContain("writing a file");
  expect(body?.querySelector("textarea, input, form")).toBeNull();
  expect(
    calls.some((call) => call.url === "/api/freeduet/work-status/hop%3Aa%3Ab"),
  ).toBe(true);
  expect(calls.every((call) => call.method === "GET")).toBe(true);
  expect(
    calls.some((call) =>
      /chat|run|message|handoff-resume|control/.test(call.url),
    ),
  ).toBe(false);
});

test("a strip row has a Watch button that opens the mirror", async () => {
  const page = inApp(<WorkStrip hops={[hop()]} now={NOW} />);
  const row = page.getByTestId("working-now-row");
  fireEvent.click(row.querySelector('[data-testid="watch-button"]') as Element);
  await waitFor(() =>
    expect(
      calls.some((call) =>
        call.url.startsWith("/api/freeduet/work-status/hop"),
      ),
    ).toBe(true),
  );
});

test("the work card has a Watch button that opens the mirror", async () => {
  const root = createRootRoute({
    component: () => <WorkCard active={false} hop={hop()} now={NOW} />,
  });
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: "/channel/new" }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const page = render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(page.getByTestId("work-card")).toBeTruthy());
  fireEvent.click(page.getByTestId("watch-button"));
  await waitFor(() =>
    expect(
      calls.some((call) =>
        call.url.startsWith("/api/freeduet/work-status/hop"),
      ),
    ).toBe(true),
  );
});

test("the colleague's own chat has the line 'Working on a task for Iris: Watch' while a hand-off is open", async () => {
  const page = inApp(
    <CopilotChatConfigurationProvider threadId="t9">
      <WorkingOnTaskLine botId="gamedev" />
    </CopilotChatConfigurationProvider>,
  );
  await waitFor(() => expect(page.getByTestId("working-on-task")).toBeTruthy());
  await waitFor(() =>
    expect(page.getByTestId("working-on-task").textContent).toContain(
      "Working on a task for Iris:",
    ),
  );
  fireEvent.click(page.getByTestId("watch-button"));
  await waitFor(() =>
    expect(
      calls.some((call) =>
        call.url.startsWith("/api/freeduet/work-status/hop"),
      ),
    ).toBe(true),
  );
  cleanup();
  const other = inApp(
    <CopilotChatConfigurationProvider threadId="t9">
      <WorkingOnTaskLine botId="designer" />
    </CopilotChatConfigurationProvider>,
  );
  await waitFor(() => expect(calls.length).toBeGreaterThan(2));
  expect(other.queryByTestId("working-on-task")).toBeNull();
});

test("the panel polls while the hand-off is open and stops when it ends", () => {
  const every = (data: Mirror | undefined) =>
    mirrorQueryOptions("hop:a:b").refetchInterval({ state: { data } });
  expect(every(mirror())).toBe(MIRROR_POLL_MS);
  expect(every(mirror({ state: "stuck" }))).toBe(MIRROR_POLL_MS);
  expect(every(mirror({ state: "done" }))).toBe(false);
  expect(every(undefined)).toBe(false);
});

test("D190: the work card says the whiteboard's progress as a compact line, and nothing when there is no plan", async () => {
  const drawn = async (over: Partial<WorkHandoff>) => {
    const root = createRootRoute({
      component: () => <WorkCard active={false} hop={hop(over)} now={NOW} />,
    });
    const router = createRouter({
      routeTree: root.addChildren([
        createRoute({ getParentRoute: () => root, path: "/channel/new" }),
      ]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    const page = render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <RouterProvider router={router as never} />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(page.getByTestId("work-card")).toBeTruthy());
    return page;
  };
  const withPlan = await drawn({ plan: { tested: 3, total: 5 } });
  expect(withPlan.getByTestId("work-card-plan").textContent).toBe(
    "plan: 3 of 5 parts tested",
  );
  expect(withPlan.container.querySelectorAll("input, textarea")).toHaveLength(
    0,
  );
  cleanup();
  const without = await drawn({ plan: null });
  expect(without.queryByTestId("work-card-plan")).toBeNull();
});
