import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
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
import { TakeBackControl } from "@/freeduet/take-back-control/take-back-control";
import { TeamDashboardPage } from "@/freeduet/team-dashboard/team-dashboard";
import type { WorkHandoff } from "@/freeduet/work-status/status";
import { WorkStrip } from "@/freeduet/work-status/work-strip";
import { settleReactWork } from "./settle-react-work";

/** "Take back control" (D227): the control draws, asks once, calls the route with the right body, and says the result. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const NOW = Date.parse("2026-11-28T10:00:00Z");
const hop: WorkHandoff = {
  id: "hop:a:b",
  fromBotId: "freeduet",
  toBotId: "webdev",
  toName: "Ada",
  threadId: "thread-1",
  state: "working",
  since: new Date(NOW - 120_000).toISOString(),
  title: "Build the page",
  lastStep: null,
  lastEventAt: null,
};

let posts: unknown[];
let paused: boolean;
let stopped: number;
let failPost: boolean;
const originalFetch = global.fetch;
beforeEach(() => {
  posts = [];
  paused = false;
  stopped = 3;
  failPost = false;
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const text = String(input);
    if (text === "/api/freeduet/take-back-control") {
      if (init?.method === "POST") {
        if (failPost) return Response.json({ error: "no" }, { status: 500 });
        const body = JSON.parse(String(init.body)) as { action: string };
        posts.push(body);
        paused = body.action === "stop";
        return Response.json(
          paused ? { stopped, paused: true } : { paused: false },
        );
      }
      return Response.json({
        "take-back-control": {
          paused,
          pausedAt: paused ? "2026-11-28T09:00:00Z" : null,
        },
      });
    }
    if (text === "/api/agents")
      return Response.json({ agents: [{ id: "webdev", name: "Ada" }] });
    if (text.startsWith("/api/freeduet/team-dashboard"))
      return Response.json({
        "team-dashboard": {
          days: 7,
          at: new Date(NOW).toISOString(),
          partial: false,
          handoffs: {
            finished: 0,
            didNotFinish: 0,
            open: 0,
            medianMs: null,
            slowMs: null,
          },
          approvals: {
            asked: 0,
            approved: 0,
            refused: 0,
            expired: 0,
            pending: 0,
            fullAccess: 0,
          },
          members: [],
          tasks: { total: 0, page: 1, pageSize: 20, rows: [] },
          feed: [],
          trackRecord: [],
          evals: { available: false, reason: "none" },
        },
      });
    return new Response(null, { status: 404 });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  global.fetch = originalFetch;
});

const providers = (language: "en" | "it" | "fr", children: React.ReactNode) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    <AppLanguageValue language={language}>{children}</AppLanguageValue>
  </QueryClientProvider>
);

function dashboard(language: "en" | "it" | "fr" = "en") {
  const root = createRootRoute();
  const index = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: TeamDashboardPage,
  });
  const router = createRouter({
    routeTree: root.addChildren([index]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(
    providers(language, <RouterProvider router={router as never} />),
  );
}

test("the dashboard header has the control; one confirmation, then the route is called once with stop and the result is said", async () => {
  const page = dashboard("it");
  await waitFor(() =>
    expect(page.getByTestId("take-back-button")).toBeTruthy(),
  );
  expect(page.getByTestId("take-back-button").textContent).toBe(
    "Riprendi il controllo",
  );
  // Nothing is sent by the first press: it only asks.
  fireEvent.click(page.getByTestId("take-back-button"));
  expect(posts).toHaveLength(0);
  expect(page.getByTestId("take-back-confirm").textContent).toContain(
    "Fermo tutto il lavoro dei membri?",
  );
  // "Annulla" asks nothing of the server either.
  fireEvent.click(page.getByTestId("take-back-no"));
  expect(posts).toHaveLength(0);
  expect(page.queryByTestId("take-back-confirm")).toBeNull();

  fireEvent.click(page.getByTestId("take-back-button"));
  fireEvent.click(page.getByTestId("take-back-yes"));
  await waitFor(() =>
    expect(page.getByTestId("take-back-result")).toBeTruthy(),
  );
  expect(posts).toEqual([{ action: "stop" }]);
  expect(page.getByTestId("take-back-result").textContent).toBe(
    "Fermati 3 lavori",
  );
  expect(page.getByTestId("take-back-paused").textContent).toContain(
    "Il lavoro dei membri è in pausa.",
  );
});

test("a second press, Resume, lifts the pause", async () => {
  paused = true;
  const page = dashboard("en");
  await waitFor(() =>
    expect(page.getByTestId("take-back-resume")).toBeTruthy(),
  );
  expect(page.queryByTestId("take-back-button")).toBeNull();
  fireEvent.click(page.getByTestId("take-back-resume"));
  await waitFor(() =>
    expect(page.getByTestId("take-back-button")).toBeTruthy(),
  );
  expect(posts).toEqual([{ action: "resume" }]);
  expect(page.getByTestId("take-back-result").textContent).toBe(
    "Work resumed.",
  );
});

test("singular, nothing running, and French", async () => {
  stopped = 1;
  let page = dashboard("en");
  await waitFor(() =>
    expect(page.getByTestId("take-back-button")).toBeTruthy(),
  );
  fireEvent.click(page.getByTestId("take-back-button"));
  fireEvent.click(page.getByTestId("take-back-yes"));
  await waitFor(() =>
    expect(page.getByTestId("take-back-result")).toBeTruthy(),
  );
  expect(page.getByTestId("take-back-result").textContent).toBe(
    "Stopped 1 job",
  );
  cleanup();

  paused = false;
  stopped = 0;
  page = dashboard("fr");
  await waitFor(() =>
    expect(page.getByTestId("take-back-button")).toBeTruthy(),
  );
  expect(page.getByTestId("take-back-button").textContent).toBe(
    "Reprendre le contrôle",
  );
  fireEvent.click(page.getByTestId("take-back-button"));
  expect(page.getByTestId("take-back-confirm").textContent).toContain(
    "J'arrête tout le travail des membres ?",
  );
});

test("a failed stop says so and keeps the safe button", async () => {
  failPost = true;
  const page = dashboard("en");
  await waitFor(() =>
    expect(page.getByTestId("take-back-button")).toBeTruthy(),
  );
  fireEvent.click(page.getByTestId("take-back-button"));
  fireEvent.click(page.getByTestId("take-back-yes"));
  await waitFor(() => expect(page.getByRole("alert")).toBeTruthy());
  expect(page.getByRole("alert").textContent).toContain("Couldn't do that");
  expect(posts).toHaveLength(0);
});

test("the work strip offers it while something runs, and not when nobody works", async () => {
  const running = render(providers("en", <WorkStrip hops={[hop]} now={NOW} />));
  expect(running.getByTestId("take-back-button")).toBeTruthy();
  fireEvent.click(running.getByTestId("take-back-button"));
  fireEvent.click(running.getByTestId("take-back-yes"));
  await waitFor(() => expect(posts).toEqual([{ action: "stop" }]));
  cleanup();

  const idle = render(providers("en", <WorkStrip hops={[]} now={NOW} />));
  expect(idle.queryByTestId("take-back-button")).toBeNull();
  expect(idle.getByTestId("working-now-none")).toBeTruthy();
});

/** D250: the sidebar's foot has the same control, with the same one confirmation and the same route. */
test("the sidebar foot control asks once, calls the same route once, and says the pause", async () => {
  const page = render(providers("it", <TakeBackControl variant="foot" />));
  await waitFor(() =>
    expect(page.getByTestId("take-back-button")).toBeTruthy(),
  );
  expect(page.getByTestId("take-back-button").textContent).toBe(
    "Riprendi il controllo",
  );
  fireEvent.click(page.getByTestId("take-back-button"));
  expect(posts).toHaveLength(0);
  expect(page.getByTestId("take-back-confirm").textContent).toContain(
    "Fermo tutto il lavoro dei membri?",
  );
  fireEvent.click(page.getByTestId("take-back-yes"));
  await waitFor(() =>
    expect(page.getByTestId("take-back-paused")).toBeTruthy(),
  );
  expect(posts).toEqual([{ action: "stop" }]);
  expect(
    page.getByTestId("take-back-paused").getAttribute("data-variant"),
  ).toBe("foot");
});

test("the sidebar foot control reads a pause that is already on, and offers Resume", async () => {
  paused = true;
  const page = render(providers("en", <TakeBackControl variant="foot" />));
  await waitFor(() =>
    expect(page.getByTestId("take-back-resume")).toBeTruthy(),
  );
});
