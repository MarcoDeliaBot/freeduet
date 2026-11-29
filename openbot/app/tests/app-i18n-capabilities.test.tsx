import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { SkillAgents } from "@/components/skills/skill-agents";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { type AgentProfile, agentListQueryOptions } from "@/lib/agents/queries";
import { currentUserQueryOptions } from "@/lib/auth/queries";
import { pluginsPageQueryOptions } from "@/lib/plugins/queries";
import { Route as SkillsRoute } from "@/routes/_authed/_app/capabilities.skills";
import { settleReactWork } from "./settle-react-work";

/**
 * D271, the app's own sentences: a sentence with code in it is one catalogue key, so word order can
 * change per language, and the capabilities page has no English "Type" in front of its translation.
 */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const SKILL = {
  id: "skill_1",
  slug: "find-a-document",
  title: "Find a document",
  summary: "Finds a file by its name",
  ownerUserId: "user_1",
};

function client(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
}

function drawSkillsPage(language: "ja" | "en") {
  const queries = client();
  queries.setQueryData(pluginsPageQueryOptions().queryKey, {
    skills: [SKILL],
  } as never);
  queries.setQueryData(currentUserQueryOptions().queryKey, {
    id: "user_1",
  } as never);
  // The page is a route's component; the route is attached to a tree of its own, as its URL.
  const Page = SkillsRoute.options.component as () => ReactNode;
  const rootRoute = createRootRoute({ component: Outlet });
  const route = (
    SkillsRoute as unknown as {
      update: (options: unknown) => typeof SkillsRoute;
    }
  ).update({
    id: "/capabilities/skills",
    path: "/capabilities/skills",
    getParentRoute: () => rootRoute,
    component: Page,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([route as never]),
    history: createMemoryHistory({
      initialEntries: ["/capabilities/skills"],
    }),
  });
  return render(
    <QueryClientProvider client={queries}>
      <AppLanguageValue language={language}>
        <RouterProvider router={router as never} />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the Japanese skills page has no English Type in front of its sentence", async () => {
  const view = drawSkillsPage("ja");
  expect(await view.findByText(/スキル名を入力すると/)).toBeTruthy();
  expect(view.container.textContent ?? "").not.toContain("Type ");
});

test("the English skills page still reads Type / and a skill's name", async () => {
  const view = drawSkillsPage("en");
  expect(await view.findByText(/a skill's name to give a member/)).toBeTruthy();
  expect(view.container.textContent ?? "").toContain(
    "Type / and a skill's name to give a member",
  );
});

function drawSkillAgents(language: "it" | "ja") {
  const queries = client();
  const mine: Partial<AgentProfile> = {
    id: "agent_1",
    name: "Renewal Desk",
    title: "Accounts Receivable",
    mine: true,
  };
  queries.setQueryData(agentListQueryOptions().queryKey, [mine] as never);
  return render(
    <QueryClientProvider client={queries}>
      <AppLanguageValue language={language}>
        <SkillAgents grantedTo={[]} slug="find-a-document" />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the sentence about picking members is one translation, with the command drawn in code", () => {
  const italian = drawSkillAgents("it");
  const paragraph = italian.getByText(/propongono/);
  expect(paragraph.textContent).toBe(
    "I membri che scegli qui propongono /find-a-document quando scrivi /.",
  );
  expect(
    [...paragraph.querySelectorAll("code")].map((node) => node.textContent),
  ).toEqual(["/find-a-document", "/"]);
  cleanup();

  const japanese = drawSkillAgents("ja");
  const sentence = japanese.getByText(/提供します/);
  // Japanese puts the typed command first: the word order is the translator's, not English's.
  expect(sentence.textContent).toBe(
    "ここで選んだメンバーは、/と入力すると/find-a-documentを提供します。",
  );
});
