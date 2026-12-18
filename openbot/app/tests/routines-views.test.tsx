import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { RoutinesList } from "@/components/routines/routines-list";
import { settleReactWork } from "./settle-react-work";

/**
 * The Routines screen's three views over the same routines: the list the page always showed, the next
 * runs over the next fourteen days, and the history of what ran. The last two only read.
 */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

const SOON = new Date(Date.now() + 60 * 60_000).toISOString();

/** The server's words for a firing it did not run; the History shows them under the row. */
const MISSED_TEXT =
  "The server reached this occurrence too late to run it, so no run was started.";

/** The writes the screen made while a test ran, with the body each carried. */
const puts: { url: string; body: string }[] = [];
afterEach(() => {
  puts.length = 0;
});

const routine = {
  id: "r1",
  agentId: "expenses",
  schedule: "Every weekday at 9:00",
  timezone: "Europe/Rome",
  instruction: "Send me the day's bills",
  channel: { id: "c1", name: "Bills", gone: false },
  enabled: true,
  nextRunAt: SOON,
  lastRun: null,
};

/**
 * Answers the reads the screen makes. `routinesFail` makes the routines read fail. `runChannelId` is the
 * conversation the mocked runs posted into: a different one from the routine's own, so a link that
 * follows the routine instead of the run would show as the wrong conversation.
 */
function serving(
  options: {
    routinesFail?: boolean;
    runChannelId?: string | null;
    missed?: boolean;
    /** D393: the last firing was skipped because nothing was new. */
    quiet?: boolean;
  } = {},
) {
  const runChannelId =
    options.runChannelId === undefined ? "c_run" : options.runChannelId;
  const missed = options.missed === true;
  const quiet = options.quiet === true;
  const sent: string[] = [];
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    sent.push(url);
    if (init?.method === "PUT") {
      puts.push({ url, body: String(init.body) });
      return Response.json({});
    }
    if (url === "/api/routines") {
      if (options.routinesFail)
        return Response.json({ error: "The server is busy." }, { status: 500 });
      return Response.json({
        routines: [
          quiet
            ? {
                ...routine,
                skipWhenQuiet: true,
                lastRun: {
                  status: "skipped_quiet",
                  at: "2026-11-15T08:00:00.000Z",
                  missed: false,
                },
              }
            : missed
              ? {
                  ...routine,
                  lastRun: {
                    status: "skipped",
                    at: "2026-11-15T08:00:00.000Z",
                    missed: true,
                  },
                }
              : routine,
        ],
        sweep: { lastSweptAt: new Date().toISOString(), working: true },
      });
    }
    if (url.startsWith("/api/routines/calendar"))
      return Response.json({
        from: new Date().toISOString(),
        to: SOON,
        runs: [{ routineId: "r1", agentId: "expenses", at: SOON }],
        truncated: false,
      });
    if (url.startsWith("/api/routines/runs"))
      return Response.json({
        runs: [
          {
            id: "run_1",
            routineId: "r1",
            agentId: "expenses",
            status: quiet ? "skipped_quiet" : missed ? "skipped" : "succeeded",
            startedAt: "2026-11-15T08:00:00.000Z",
            finishedAt: missed
              ? "2026-11-15T08:00:00.000Z"
              : "2026-11-15T08:01:00.000Z",
            error: missed ? MISSED_TEXT : null,
            source: "schedule",
            channelId: runChannelId,
            missed,
          },
        ],
      });
    if (url.startsWith("/api/routines/r1/runs"))
      return Response.json({
        runs: [
          {
            id: "run_1",
            status: quiet ? "skipped_quiet" : missed ? "skipped" : "succeeded",
            startedAt: "2026-11-15T08:00:00.000Z",
            finishedAt: missed
              ? "2026-11-15T08:00:00.000Z"
              : "2026-11-15T08:01:00.000Z",
            error: missed ? MISSED_TEXT : null,
            source: "schedule",
            channelId: runChannelId,
            missed,
          },
        ],
      });
    if (url.startsWith("/api/agents"))
      return Response.json({ agents: [{ id: "expenses", name: "Expenses" }] });
    return Response.json({});
  }) as unknown as typeof fetch;
  return sent;
}

function draw(page: () => ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const root = createRootRoute({ component: Outlet });
  const home = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: page,
  });
  const channel = createRoute({
    getParentRoute: () => root,
    path: "/channel/$channelId",
    component: () => null,
  });
  const router = createRouter({
    routeTree: root.addChildren([home, channel]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
}

test("the list opens first, and the other two views are one press away", async () => {
  serving();
  const view = draw(() => <RoutinesList />);
  expect(await view.findByText("Every weekday at 9:00")).toBeTruthy();
  const switcher = view.getByRole("group", { name: "View" });
  expect(
    within(switcher)
      .getByRole("button", { name: "List" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  fireEvent.click(within(switcher).getByRole("button", { name: "Next runs" }));
  expect(
    within(switcher)
      .getByRole("button", { name: "Next runs" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  // The list's own switch is not drawn in the other views.
  expect(
    view.queryByLabelText("Enable the routine scheduled Every weekday at 9:00"),
  ).toBeNull();
});

test("next runs shows each routine's next run with the Bot that carries it out", async () => {
  const sent = serving();
  const view = draw(() => <RoutinesList />);
  await view.findByText("Every weekday at 9:00");
  fireEvent.click(view.getByRole("button", { name: "Next runs" }));
  expect(await view.findByText("Expenses")).toBeTruthy();
  expect(view.getByText("Send me the day's bills")).toBeTruthy();
  // Across every Bot, so the request names no Bot.
  expect(sent.some((url) => url.startsWith("/api/routines/calendar?"))).toBe(
    true,
  );
  expect(sent.some((url) => url.includes("agentId="))).toBe(false);
});

test("a Bot's page asks only for that Bot's runs, in its history", async () => {
  const sent = serving();
  const view = draw(() => <RoutinesList agentId="expenses" />);
  await view.findByText("Every weekday at 9:00");
  fireEvent.click(view.getByRole("button", { name: "History" }));
  expect(await view.findByText("Succeeded")).toBeTruthy();
  expect(view.getByText(/Scheduled · Expenses/)).toBeTruthy();
  expect(sent).toContain("/api/routines/runs?limit=100&agentId=expenses");
});

test("a routines read that fails says so in every view", async () => {
  serving({ routinesFail: true });
  const view = draw(() => <RoutinesList />);
  const message = "Couldn't load your routines. Reload the page.";
  expect(await view.findByText(message)).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Next runs" }));
  expect(view.getByText(message)).toBeTruthy();
  expect(view.queryByText(/Nothing is scheduled/)).toBeNull();
});

test("a history row links to the conversation its run posted into, not the routine's current one", async () => {
  serving();
  const view = draw(() => <RoutinesList />);
  await view.findByText("Every weekday at 9:00");
  fireEvent.click(view.getByRole("button", { name: "History" }));
  expect(await view.findByText("Succeeded")).toBeTruthy();
  const link = view.getByRole("link", { name: "Open conversation" });
  expect(link.getAttribute("href")).toBe("/channel/c_run");
});

test("a history row names no conversation when the run's is not open to the person", async () => {
  // The routine still posts into "Bills" (c1), which is open; the run's own conversation is not.
  serving({ runChannelId: null });
  const view = draw(() => <RoutinesList />);
  await view.findByText("Every weekday at 9:00");
  fireEvent.click(view.getByRole("button", { name: "History" }));
  expect(await view.findByText("Succeeded")).toBeTruthy();
  expect(view.queryByRole("link", { name: "Open conversation" })).toBeNull();
});

test("a routine's own runs link to the conversation each one posted into", async () => {
  serving();
  const view = draw(() => <RoutinesList />);
  await view.findByText("Every weekday at 9:00");
  fireEvent.click(
    view.getByRole("button", {
      name: "Run history for the routine scheduled Every weekday at 9:00",
    }),
  );
  expect(await view.findByText("Succeeded")).toBeTruthy();
  const link = view.getByRole("link", { name: "Open conversation" });
  expect(link.getAttribute("href")).toBe("/channel/c_run");
});

test("a missed firing reads Missed in History, with the server's reason and no conversation", async () => {
  serving({ missed: true, runChannelId: null });
  const view = draw(() => <RoutinesList />);
  await view.findByText("Every weekday at 9:00");
  fireEvent.click(view.getByRole("button", { name: "History" }));
  expect(await view.findByText("Missed")).toBeTruthy();
  expect(view.queryByText("Skipped")).toBeNull();
  expect(view.getByText(MISSED_TEXT)).toBeTruthy();
  expect(view.queryByRole("link", { name: "Open conversation" })).toBeNull();
});

test("the routines list says Missed, not Skipped, when the last firing was missed", async () => {
  serving({ missed: true, runChannelId: null });
  const view = draw(() => <RoutinesList />);
  expect(await view.findByText(/^Missed /)).toBeTruthy();
  expect(view.queryByText(/^Skipped /)).toBeNull();
});

test("a firing skipped because nothing was new reads that way, in the list and in History (D393)", async () => {
  serving({ quiet: true });
  const view = draw(() => <RoutinesList />);
  expect(await view.findByText(/^Skipped: nothing new /)).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "History" }));
  expect(await view.findByText("Skipped: nothing new")).toBeTruthy();
  // Not drawn as a miss, and not as a failure.
  expect(view.queryByText("Missed")).toBeNull();
  expect(view.queryByText("Failed")).toBeNull();
});

test("the routine's card has the switch and its one line of help, off until it is turned on (D393)", async () => {
  serving();
  const view = draw(() => <RoutinesList />);
  await view.findByText("Every weekday at 9:00");
  expect(view.getByText("Skip when nothing is new")).toBeTruthy();
  expect(view.getByText(/Not for routines that read your mail/)).toBeTruthy();
  const toggle = view.getByRole("switch", {
    name: "Skip the routine scheduled Every weekday at 9:00 when nothing is new",
  });
  expect(toggle.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(toggle);
  await settleReactWork();
  expect(puts).toEqual([
    {
      url: "/api/routines/r1/skip-when-quiet",
      body: JSON.stringify({ skipWhenQuiet: true }),
    },
  ]);
});
