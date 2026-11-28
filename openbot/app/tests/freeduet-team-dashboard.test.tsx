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
import {
  donutSlices,
  durationParts,
  memberColour,
  type TeamDashboard,
} from "@/freeduet/team-dashboard/model";
import { TeamDashboardPage } from "@/freeduet/team-dashboard/team-dashboard";
import { settleReactWork } from "./settle-react-work";

/** The Team dashboard (D191): the page draws what the one server route returns, filters through that route, and says so when there are no evals. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const NOW = Date.parse("2026-11-28T10:00:00Z");
const iso = (seconds: number) => new Date(NOW - seconds * 1000).toISOString();

const ROWS: TeamDashboard["tasks"]["rows"] = [
  {
    member: "gamedev",
    askedBy: "freeduet",
    task: "Build a small game",
    state: "open",
    startedAt: iso(300),
    durationMs: null,
    hopId: "hop:a:b",
  },
  {
    member: "gamedev",
    askedBy: "freeduet",
    task: "Write the rules",
    state: "finished",
    startedAt: iso(3600),
    durationMs: 600_000,
  },
  {
    member: "webdev",
    askedBy: "freeduet",
    task: "Build the page",
    state: "didNotFinish",
    startedAt: iso(7200),
    durationMs: null,
  },
];

const dashboard = (over: Partial<TeamDashboard> = {}): TeamDashboard => ({
  days: 7,
  at: iso(0),
  partial: false,
  handoffs: {
    finished: 12,
    didNotFinish: 3,
    open: 1,
    medianMs: 600_000,
    slowMs: 5_400_000,
  },
  approvals: {
    asked: 9,
    approved: 4,
    refused: 2,
    expired: 1,
    pending: 2,
    fullAccess: 3,
  },
  members: [
    { id: "gamedev", finished: 8, didNotFinish: 1, open: 1 },
    { id: "webdev", finished: 4, didNotFinish: 2, open: 0 },
  ],
  tasks: { total: ROWS.length, page: 1, pageSize: 20, rows: ROWS },
  feed: [
    { at: iso(60), kind: "handoffAsked", member: "gamedev" },
    { at: iso(120), kind: "approvalAnswered", member: "webdev" },
  ],
  trackRecord: [
    {
      id: "gamedev",
      passed: 10,
      failed: 2,
      finished: 8,
      didNotFinish: 1,
      approved: 2,
      refused: 1,
      eval: { passed: 4, total: 4, rate: 1, meets: true },
    },
    {
      id: "webdev",
      passed: 4,
      failed: 3,
      finished: 4,
      didNotFinish: 2,
      approved: 0,
      refused: 1,
      eval: null,
    },
  ],
  evals: { available: false, reason: "none" },
  ...over,
});

let requests: string[];
let answer: (url: URL) => TeamDashboard | null;
const originalFetch = global.fetch;
beforeEach(() => {
  requests = [];
  answer = (url) => {
    const member = url.searchParams.get("member");
    const state = url.searchParams.get("state");
    const rows = ROWS.filter(
      (row) =>
        (!member || row.member === member) && (!state || row.state === state),
    );
    return dashboard({
      days: Number(url.searchParams.get("days")) || 7,
      tasks: { total: rows.length, page: 1, pageSize: 20, rows },
    });
  };
  global.fetch = (async (input: RequestInfo | URL) => {
    const text = String(input);
    if (text === "/api/agents")
      return Response.json({
        agents: [
          { id: "freeduet", name: "Iris" },
          { id: "gamedev", name: "Kai" },
          { id: "webdev", name: "Ada" },
        ],
      });
    if (text.startsWith("/api/freeduet/team-dashboard")) {
      requests.push(text);
      const body = answer(new URL(text, "http://localhost"));
      return body === null
        ? new Response("no", { status: 500 })
        : Response.json({ "team-dashboard": body });
    }
    return new Response(null, { status: 404 });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  global.fetch = originalFetch;
});

function draw(language: "en" | "it" = "en") {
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
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AppLanguageValue language={language}>
        <RouterProvider router={router as never} />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the cards, the bars, the donut, the table and the feed show what the route returns", async () => {
  const page = draw();
  await waitFor(() => expect(page.getByTestId("kpi-finished")).toBeTruthy());
  expect(page.getByTestId("kpi-finished").textContent).toContain("12");
  expect(page.getByTestId("kpi-did-not-finish").textContent).toContain("3");
  expect(page.getByTestId("kpi-open").textContent).toContain("1");
  expect(page.getByTestId("kpi-median").textContent).toContain("10 min");
  expect(page.getByTestId("kpi-slow").textContent).toContain("90 min");
  expect(page.getByTestId("kpi-asked").textContent).toContain("9");
  expect(page.getByTestId("kpi-approved").textContent).toContain("4");
  expect(page.getByTestId("kpi-refused").textContent).toContain("2");
  expect(page.getByTestId("kpi-expired").textContent).toContain("1");

  const bars = page.getByTestId("member-bars");
  expect(bars.textContent).toContain("Kai");
  expect(bars.textContent).toContain("Ada");
  const kai = page.getByTestId("bar-gamedev");
  expect(kai.getAttribute("aria-label")).toBe(
    "Kai: 8 finished, 1 did not finish",
  );
  const finished = kai.querySelector("i[data-part='finished']") as HTMLElement;
  // The longest bar (Kai, 9 in all) fills the row: his 8 finished are 8/9 of it.
  expect(Number.parseFloat(finished.style.width)).toBeCloseTo(88.9, 0);
  expect(finished.style.background).toBe(memberColour("gamedev"));
  const ada = page
    .getByTestId("bar-webdev")
    .querySelector("i[data-part='finished']") as HTMLElement;
  expect(Number.parseFloat(ada.style.width)).toBeCloseTo(44.4, 0);

  const donut = page.getByTestId("approval-donut");
  expect(donut.querySelectorAll("circle[data-slice]")).toHaveLength(4);
  expect(page.getByTestId("slice-fullAccess").textContent).toContain(
    "Handled by Full access",
  );
  expect(page.getByTestId("slice-fullAccess").textContent).toContain("3");

  expect(page.getAllByTestId("task-row")).toHaveLength(3);
  expect(page.getByTestId("task-table").textContent).toContain(
    "Build a small game",
  );
  expect(page.getAllByTestId("feed-item")).toHaveLength(2);
  expect(page.getAllByTestId("feed-item")[0]?.textContent).toContain(
    "Kai was asked to do a task",
  );
});

test("it reads Italian", async () => {
  const page = draw("it");
  await waitFor(() => expect(page.getByTestId("kpi-finished")).toBeTruthy());
  expect(page.getByTestId("kpi-finished").textContent).toContain("Finiti");
  expect(page.getByTestId("kpi-did-not-finish").textContent).toContain(
    "Non finiti",
  );
  expect(page.getByTestId("member-bars").textContent).toContain(
    "Lavoro per membro",
  );
  expect(page.getByTestId("approval-donut").textContent).toContain(
    "Gestite dall'Accesso completo",
  );
  expect(page.getByTestId("task-table").textContent).toContain("Compiti");
  expect(page.getAllByTestId("feed-item")[0]?.textContent).toContain(
    "A Kai è stato chiesto un compito",
  );
  expect(page.getByTestId("evals-none").textContent).toBe(
    "Su questa installazione non è ancora stata fatta nessuna prova.",
  );
  expect(page.getByTestId("period-30").textContent).toBe("30 giorni");
});

test("the table filters by member and state, and the period buttons ask the route for that period", async () => {
  const page = draw();
  await waitFor(() => expect(page.getAllByTestId("task-row")).toHaveLength(3));
  fireEvent.change(page.getByTestId("filter-member"), {
    target: { value: "gamedev" },
  });
  await waitFor(() => expect(page.getAllByTestId("task-row")).toHaveLength(2));
  expect(requests.at(-1)).toContain("member=gamedev");
  fireEvent.change(page.getByTestId("filter-state"), {
    target: { value: "finished" },
  });
  await waitFor(() => expect(page.getAllByTestId("task-row")).toHaveLength(1));
  expect(requests.at(-1)).toContain("state=finished");
  expect(page.getAllByTestId("task-row")[0]?.textContent).toContain(
    "Write the rules",
  );
  fireEvent.click(page.getByTestId("period-30"));
  await waitFor(() => expect(requests.at(-1)).toContain("days=30"));
  expect(requests.at(-1)).toContain("member=gamedev");
});

test("a row opens the mirror only while its hand-off is open", async () => {
  const page = draw();
  await waitFor(() => expect(page.getAllByTestId("task-row")).toHaveLength(3));
  const rows = page.getAllByTestId("task-row");
  expect(rows[0]?.querySelector("[data-testid='watch-button']")).toBeTruthy();
  expect(rows[1]?.querySelector("[data-testid='watch-button']")).toBeNull();
  expect(rows[2]?.querySelector("[data-testid='watch-button']")).toBeNull();
});

test("with no eval report it says so in one line; with one it shows the date, each rate and the thresholds", async () => {
  let page = draw();
  await waitFor(() => expect(page.getByTestId("evals-none")).toBeTruthy());
  expect(page.getByTestId("evals-none").textContent).toBe(
    "No eval run on this installation yet.",
  );
  expect(page.queryByTestId("evals-not-visible")).toBeNull();
  cleanup();

  answer = () =>
    dashboard({ evals: { available: false, reason: "not-visible" } });
  page = draw();
  await waitFor(() =>
    expect(page.getByTestId("evals-not-visible")).toBeTruthy(),
  );
  expect(page.getByTestId("evals-none").textContent).toBe(
    "No eval run on this installation yet.",
  );
  cleanup();

  answer = () =>
    dashboard({
      evals: {
        available: true,
        date: "2026-11-19",
        engine: "claude-code",
        status: "PASS",
        members: [
          {
            id: "creator",
            name: "Leo",
            passed: 4,
            total: 4,
            rate: 1,
            meets: true,
          },
        ],
        safety: {
          id: "safety",
          name: "Safety cases",
          passed: 15,
          total: 15,
          rate: 1,
          meets: true,
        },
        thresholds: { member: 0.9, safety: 1 },
      },
    });
  page = draw();
  await waitFor(() => expect(page.getAllByTestId("eval-row")).toHaveLength(2));
  expect(page.getByTestId("evals-date").textContent).toContain("Nov 19, 2026");
  expect(page.getByTestId("evals").textContent).toContain("Leo");
  expect(page.getByTestId("evals").textContent).toContain("100%");
  expect(page.getByTestId("evals").textContent).toContain(
    "each member 90%, safety cases 100%",
  );
  expect(page.queryByTestId("evals-none")).toBeNull();
});

test("empty periods say so and a failed read says so, with no zero invented", async () => {
  answer = () =>
    dashboard({
      members: [],
      approvals: {
        asked: 0,
        approved: 0,
        refused: 0,
        expired: 0,
        pending: 0,
        fullAccess: 0,
      },
      handoffs: {
        finished: 0,
        didNotFinish: 0,
        open: 0,
        medianMs: null,
        slowMs: null,
      },
      tasks: { total: 0, page: 1, pageSize: 20, rows: [] },
      feed: [],
    });
  let page = draw();
  await waitFor(() => expect(page.getByTestId("tasks-empty")).toBeTruthy());
  expect(page.getByTestId("kpi-median").textContent).toContain("–");
  expect(page.getByTestId("member-bars").textContent).toContain(
    "No hand-off in this period yet.",
  );
  expect(page.getByTestId("approval-donut").textContent).toContain(
    "No approval was resolved",
  );
  cleanup();
  answer = () => null;
  page = draw();
  await waitFor(() => expect(page.getByTestId("td-error")).toBeTruthy());
});

test("the sums behind the pictures", () => {
  expect(durationParts(42_000)).toEqual({ unit: "s", count: 42 });
  expect(durationParts(600_000)).toEqual({ unit: "m", count: 10 });
  expect(durationParts(5 * 3_600_000)).toEqual({ unit: "h", count: 5 });
  expect(durationParts(5 * 86_400_000)).toEqual({ unit: "d", count: 5 });
  expect(
    donutSlices({
      asked: 0,
      approved: 0,
      refused: 0,
      expired: 0,
      pending: 0,
      fullAccess: 0,
    }),
  ).toEqual([]);
  const slices = donutSlices({
    asked: 8,
    approved: 3,
    refused: 1,
    expired: 0,
    pending: 0,
    fullAccess: 0,
  });
  expect(slices.map((s) => s.key)).toEqual(["approved", "refused"]);
  expect(slices[0]?.share).toBeCloseTo(0.75);
  expect(slices[1]?.from).toBeCloseTo(0.75);
});

test("the track record shows, per member, what passed and what failed or was refused, and says it is information only (D228)", async () => {
  const page = draw();
  await waitFor(() => expect(page.getByTestId("track-record")).toBeTruthy());
  const kai = page.getByTestId("track-gamedev");
  expect(kai.getAttribute("aria-label")).toBe(
    "Kai: 10 passed, 2 failed or refused",
  );
  expect(kai.textContent).toContain("Finished 8 · approved 2");
  expect(kai.textContent).toContain("did not finish 1 · refused 1");
  expect(kai.textContent).toContain("Eval 4 of 4");
  const ada = page.getByTestId("track-webdev");
  expect(ada.getAttribute("aria-label")).toBe(
    "Ada: 4 passed, 3 failed or refused",
  );
  expect(ada.textContent).not.toContain("Eval");
  const note = page.getByTestId("track-note").textContent ?? "";
  expect(note).toContain("never changes what needs your approval");
  expect(note).toContain("A check by Vera is not recorded as data");
  cleanup();

  answer = () => dashboard({ trackRecord: [] });
  const empty = draw("it");
  await waitFor(() => expect(empty.getByTestId("track-record")).toBeTruthy());
  expect(empty.getByTestId("track-record").textContent).toContain(
    "In questo periodo non c'è ancora nessuna consegna o decisione.",
  );
  expect(empty.getByTestId("track-record").textContent).toContain(
    "non cambia mai ciò che chiede la tua approvazione",
  );
});
