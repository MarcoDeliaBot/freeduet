import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render } from "@testing-library/react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { WideFrame } from "@/freeduet/wide/frame";
import { type AgentProfile, agentKeys } from "@/lib/agents/queries";
import { approvalInboxOptions } from "@/lib/approvals";
import { channelKeys } from "@/lib/channels/queries";
import { settleReactWork } from "./settle-react-work";

/**
 * D266 and D271, on the sidebar: the team column shows each idle member's title under its name. A
 * shipped member reads in the app language; a title that somebody changed is shown as stored.
 */

const realFetch = globalThis.fetch;

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
beforeAll(() => {
  // Whatever the column asks that the test did not seed is answered with an empty reply.
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/openduet/tasks") return Response.json({ tasks: [] });
      if (url.startsWith("/api/bots/attention"))
        return Response.json({ bots: [] });
      return Response.json({});
    },
    { preconnect: realFetch.preconnect },
  ) as typeof fetch;
});
afterEach(cleanup);
afterAll(async () => {
  globalThis.fetch = realFetch;
  await settleReactWork();
  GlobalRegistrator.unregister();
});

function member(
  id: string,
  name: string,
  title: string,
  extra: Partial<AgentProfile> = {},
): AgentProfile {
  return {
    id,
    name,
    title,
    hidden: false,
    builtIn: true,
    canManage: false,
    mine: false,
    pinned: false,
    systemOwned: true,
    visibility: "public",
    ...extra,
  } as unknown as AgentProfile;
}

function drawColumn(language: "it" | "en", team: AgentProfile[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(agentKeys.list(false), team);
  client.setQueryData(approvalInboxOptions().queryKey, {
    enabled: true,
    requests: [],
    rules: [],
    teamRules: [],
    questions: [],
  });
  client.setQueryData(channelKeys.list(), {
    pages: [{ channels: [], nextCursor: null }],
    pageParams: [""],
  });
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <AppLanguageValue language={language}>
          <WideFrame
            band="full"
            onMenu={() => {}}
            onNewChannel={() => {}}
            tab="chat"
          >
            <p>Right side</p>
          </WideFrame>
        </AppLanguageValue>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
}

test("in Italian, Iris reads Braccio destro under her name, and a renamed member keeps its stored title", async () => {
  const view = drawColumn("it", [
    member("freeduet", "Iris", "Right hand"),
    member("creator", "Leo", "Head of new members"),
  ]);
  expect(await view.findByText("Braccio destro")).toBeTruthy();
  expect(view.getByText("Head of new members")).toBeTruthy();
  expect(view.queryByText("Right hand")).toBeNull();
});

test("an install seeded before the rename still shows Iris's title in Italian", async () => {
  const view = drawColumn("it", [member("freeduet", "Iris", "Chief of Staff")]);
  expect(await view.findByText("Braccio destro")).toBeTruthy();
  expect(view.queryByText("Chief of Staff")).toBeNull();
});

test("the same column reads the English titles with the language set to en", async () => {
  const view = drawColumn("en", [
    member("freeduet", "Iris", "Right hand"),
    member("creator", "Leo", "Head of new members"),
  ]);
  expect(await view.findByText("Right hand")).toBeTruthy();
  expect(view.getByText("Head of new members")).toBeTruthy();
  expect(view.queryByText("Braccio destro")).toBeNull();
});
