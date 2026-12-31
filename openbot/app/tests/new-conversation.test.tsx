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
import { cleanup, render, waitFor } from "@testing-library/react";
import { createTranslator } from "@/freeduet/i18n/translate";
import { type AgentProfile, agentKeys } from "@/lib/agents/queries";
import {
  earlierConversationState,
  freshConversation,
} from "@/lib/channels/fresh";
import { channelKeys, type ChannelSummary } from "@/lib/channels/queries";
import { Route as ChannelNewRoute } from "@/routes/_authed/_app/channel/new";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";

/*
 * D240 (ROADMAP row 99): a new conversation with a member. The blank composer is the one the app
 * already has; what is new is the control that opens it from a conversation, and the words that say
 * what happens to the conversation before it.
 */

beforeAll(() => GlobalRegistrator.register());
afterEach(() => cleanup());
afterAll(() => GlobalRegistrator.unregister());

function summary(
  id: string,
  agentIds: string[],
  lastMessageAt: string | null,
  extra: Partial<ChannelSummary> = {},
): ChannelSummary {
  return {
    id,
    name: id,
    agentIds,
    threadId: id,
    active: true,
    lastMessageAt,
    summary: null,
    lastMessage: null,
    lastMessageAgentId: null,
    createdAt: "2026-10-01T00:00:00Z",
    pinned: false,
    lastReadAt: null,
    ...extra,
  };
}

const jules: AgentProfile = {
  avatarSeed: "seed",
  builtIn: true,
  canManage: true,
  endpoint: null,
  hasAuth: false,
  hasCallbackToken: false,
  hidden: false,
  pinned: false,
  mine: true,
  id: "jules",
  name: "Jules",
  roleDescription: "Researcher",
  roleDescriptionLimit: 1000,
  systemOwned: false,
  title: "Researcher",
  visibility: "private",
};

test("the control is a link to the blank composer with that member, nothing made by pressing it", () => {
  expect(freshConversation("jules")).toEqual({
    to: "/channel/new",
    search: { agent: "jules" },
  });
});

test("what is said before the first message: nothing moves, it moves to Archived, or the member finishes there", () => {
  expect(earlierConversationState(undefined, "jules")).toBe("none");
  expect(
    earlierConversationState(
      [
        summary("empty", ["jules"], null),
        summary("other", ["leo"], "2026-10-02"),
      ],
      "jules",
    ),
  ).toBe("none");
  expect(
    earlierConversationState([summary("a", ["jules"], "2026-10-02")], "jules"),
  ).toBe("kept");
  expect(
    earlierConversationState(
      [summary("a", ["jules"], "2026-10-02", { busy: true })],
      "jules",
    ),
  ).toBe("working");
  // A task's conversation and a group are not the member's conversation: they never count.
  expect(
    earlierConversationState(
      [
        summary("task", ["jules"], "2026-10-03", { taskId: "t", busy: true }),
        summary("group", ["jules", "leo"], "2026-10-03", { busy: true }),
      ],
      "jules",
    ),
  ).toBe("none");
});

test("the words exist in English, Italian and French, and say Archived and that nothing is deleted", () => {
  for (const lang of ["en", "it", "fr"] as const) {
    const t = createTranslator(SOURCE, CATALOGS, lang);
    for (const key of [
      "shell.newConversation",
      "shell.newConversationKept",
      "shell.newConversationWorking",
    ] as const)
      expect(t(key, { name: "Jules" }).length).toBeGreaterThan(5);
    expect(t("shell.newConversationKept", { name: "Jules" })).toContain(
      "Jules",
    );
  }
  const italian = createTranslator(SOURCE, CATALOGS, "it");
  expect(italian("shell.newConversation")).toBe("Nuova conversazione");
  expect(italian("shell.newConversationKept", { name: "Jules" })).toContain(
    "Archiviati",
  );
});

const rootRoute = createRootRoute({ component: Outlet });
const authedRoute = createRoute({
  id: "/_authed",
  getParentRoute: () => rootRoute,
  component: Outlet,
});
const appRoute = createRoute({
  id: "/_app",
  getParentRoute: () => authedRoute,
  component: Outlet,
});
type Wiring = Parameters<typeof ChannelNewRoute.update>[0] & {
  id: string;
  path: string;
  getParentRoute: () => typeof appRoute;
};
const newRoute = ChannelNewRoute.update({
  id: "/channel/new",
  path: "/channel/new",
  getParentRoute: () => appRoute,
} as Wiring);
const routeTree = rootRoute.addChildren([
  authedRoute.addChildren([appRoute.addChildren([newRoute])]),
]);

function open(channels: ChannelSummary[]) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  queryClient.setQueryData(agentKeys.list(false), [jules]);
  queryClient.setQueryData(channelKeys.list(), {
    pages: [{ channels, nextCursor: null }],
    pageParams: [""],
  });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({
      initialEntries: ["/channel/new?agent=jules"],
    }),
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

test("the blank conversation tells the person the earlier one moves to Archived and nothing is deleted", async () => {
  const view = open([summary("old", ["jules"], "2026-10-02T10:00:00Z")]);
  const note = await view.findByTestId("fresh-note");
  expect(note.textContent).toContain("moves to Archived");
  expect(note.textContent).toContain("Jules");
  expect(note.textContent).toContain("nothing is deleted");
});

test("when the member is still working in the earlier conversation, it says they finish there and cancels nothing", async () => {
  const view = open([
    summary("old", ["jules"], "2026-10-02T10:00:00Z", { busy: true }),
  ]);
  const note = await view.findByTestId("fresh-note");
  await waitFor(() => expect(note.textContent).toContain("finishes there"));
  expect(note.textContent).toContain("Nothing is cancelled");
});

test("its `/` menu asks for the person's learned skills of the chosen member too", async () => {
  const read: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string) => {
    read.push(String(url));
    return Response.json({ skills: [], tools: [] });
  }) as unknown as typeof fetch;
  try {
    open([]);
    await waitFor(() =>
      expect(read).toContain("/api/freeduet/learned-skills/for/jules"),
    );
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("no earlier conversation, no note", async () => {
  const view = open([]);
  await view.findByText("To:");
  expect(view.queryByTestId("fresh-note")).toBeNull();
});

test("the blank conversation's title is the translated words, not fixed English", async () => {
  const view = open([]);
  await view.findByText("To:");
  // The chrome is the shell's; the title is claimed through the catalogue, same key as the control.
  const source = await Bun.file(
    new URL("../src/routes/_authed/_app/channel/new.tsx", import.meta.url),
  ).text();
  expect(source).toContain('title: t("shell.newConversation")');
  expect(source).not.toContain('title: "New conversation"');
});
