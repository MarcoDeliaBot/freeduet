import "./channel-new-error-state.fixture";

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
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { SavedPage } from "@/freeduet/saved/saved-page";
import { agentKeys } from "@/lib/agents/queries";
import {
  firstLines,
  openSavedTarget,
  type SavedMessage,
} from "@/lib/channels/saved-messages";
import { settleReactWork } from "./settle-react-work";

/** D262: the page "Salvati" lists the person's stars, opens a message in its conversation and removes a star. */

let realFetch: typeof fetch;
let calls: { url: string; method: string }[] = [];
let rows: SavedMessage[] = [];
beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
  realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    calls.push({ url, method });
    if (url.includes("/api/freeduet/saved-messages")) {
      if (method === "DELETE") {
        rows = [];
        return Response.json({ removed: true });
      }
      return Response.json({ saved: rows });
    }
    if (url.includes("/api/agents"))
      return Response.json({
        agents: [
          {
            id: "jules",
            name: "Jules",
            avatarSeed: "seed",
            builtIn: true,
            active: true,
          },
        ],
      });
    return Response.json({});
  }) as typeof fetch;
});
afterEach(() => {
  cleanup();
  calls = [];
});
afterAll(async () => {
  await settleReactWork();
  globalThis.fetch = realFetch;
  GlobalRegistrator.unregister();
});

const saved = (extra: Partial<SavedMessage> = {}): SavedMessage => ({
  id: "s1",
  channelId: "ch-1",
  memberId: "jules",
  messageId: "m-7",
  role: "assistant",
  text: "Line one\nLine two\nLine three\nLine four",
  cut: false,
  messageAt: "2026-11-27T09:00:00.000Z",
  createdAt: "2026-11-28T10:00:00.000Z",
  ...extra,
});

function page() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient.setQueryData(agentKeys.list(false), [
    {
      id: "jules",
      name: "Jules",
      avatarSeed: "seed",
      builtIn: true,
      active: true,
    },
  ]);
  const root = createRootRoute({ component: Outlet });
  const savedRoute = createRoute({
    getParentRoute: () => root,
    path: "/saved",
    component: SavedPage,
  });
  const channelRoute = createRoute({
    getParentRoute: () => root,
    path: "/channel/$channelId",
    component: () => <p>conversation</p>,
  });
  const router = createRouter({
    routeTree: root.addChildren([savedRoute, channelRoute]),
    history: createMemoryHistory({ initialEntries: ["/saved"] }),
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AppLanguageValue language="it">
        <RouterProvider router={router} />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the page lists the star with its member, date, first lines, Apri and Rimuovi", async () => {
  rows = [saved()];
  const { findAllByTestId, container, getByText } = page();
  const list = await findAllByTestId("saved-row");
  expect(list).toHaveLength(1);
  const row = list[0] as HTMLElement;
  expect(row.textContent).toContain("Jules");
  expect(row.textContent).toContain("Line one");
  expect(row.textContent).toContain("Line three");
  expect(row.textContent).not.toContain("Line four"); // the first lines only
  expect(container.textContent).toContain("Salvati");
  expect(getByText("Apri").getAttribute("href")).toBe(
    "/channel/ch-1?message=m-7",
  );
  expect(getByText("Rimuovi")).toBeTruthy();
});

test("Rimuovi removes the star through the server and the list is empty again", async () => {
  rows = [saved()];
  const { findByText, findByTestId } = page();
  fireEvent.click(await findByText("Rimuovi"));
  await waitFor(() =>
    expect(
      calls.some(
        (call) => call.method === "DELETE" && call.url.endsWith("/s1"),
      ),
    ).toBe(true),
  );
  expect(await findByTestId("saved-empty")).toBeTruthy();
});

test("with nothing saved the page says how to save", async () => {
  rows = [];
  const { findByTestId } = page();
  expect((await findByTestId("saved-empty")).textContent).toContain(
    "Premi Salva",
  );
});

test("the first lines are at most three, and Apri names the conversation and the message", () => {
  expect(firstLines("a\nb\nc\nd")).toBe("a\nb\nc");
  expect(firstLines("x".repeat(500)).length).toBeLessThanOrEqual(241);
  expect(openSavedTarget(saved())).toEqual({
    to: "/channel/$channelId",
    params: { channelId: "ch-1" },
    search: { message: "m-7" },
  });
});
