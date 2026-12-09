import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, waitFor } from "@testing-library/react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { agentKeys } from "@/lib/agents/queries";
import { auditKeys } from "@/lib/audit/queries";
import { Route as AuditRoute } from "@/routes/_authed/admin/audit";

beforeAll(() => GlobalRegistrator.register());

afterEach(() => cleanup());

afterAll(() => GlobalRegistrator.unregister());

/*
 * The five saved-view buttons on /admin/audit. The labels are message ids in the source; each button
 * must show its words in the person's language, never the id. The Italian words are from it.ts.
 */
const ITALIAN_FILTERS = [
  "Tutto",
  "Azioni del computer",
  "Bloccate",
  "Non avvenute",
  "Senza nessuno a guardare",
];

async function renderAuditPageIn(language: "it" | "en") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  queryClient.setQueryData([...auditKeys.all, ""], { events: [] });
  queryClient.setQueryData(agentKeys.list(false), []);
  const rootRoute = createRootRoute({
    component: AuditRoute.options.component,
  });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const view = render(
    <AppLanguageValue language={language}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </AppLanguageValue>,
  );
  // The router mounts the page after a tick: wait for the header buttons and the five filters.
  await waitFor(() =>
    expect(
      view.container.querySelectorAll("button").length,
    ).toBeGreaterThanOrEqual(7),
  );
  return view;
}

test("the audit filter buttons show their Italian words, never the message keys", async () => {
  const view = await renderAuditPageIn("it");
  const buttonTexts = Array.from(view.container.querySelectorAll("button")).map(
    (button) => button.textContent?.trim() ?? "",
  );
  for (const word of ITALIAN_FILTERS) {
    expect(buttonTexts).toContain(word);
  }
  expect(view.container.textContent ?? "").not.toContain("admin.audit.filter");
});

test("the audit filter buttons still show English in English", async () => {
  const view = await renderAuditPageIn("en");
  const buttonTexts = Array.from(view.container.querySelectorAll("button")).map(
    (button) => button.textContent?.trim() ?? "",
  );
  expect(buttonTexts).toContain("Everything");
  expect(view.container.textContent ?? "").not.toContain("admin.audit.filter");
});
