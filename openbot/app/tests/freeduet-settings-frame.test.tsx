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
import type { ReactNode } from "react";
import { PageSection, PageShell } from "@/components/layout/page-shell";
import { AppShell } from "@/components/shell/app-shell";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { SETTINGS_HOME_GROUPS } from "@/freeduet/settings-home";
import {
  isSecurityPath,
  isSettingsPath,
  SECURITY_SETTINGS_PATHS,
  SettingsFrameProvider,
  usesSettingsFrame,
} from "@/freeduet/settings-mode";
import { currentSettingsRoute, SettingsNav } from "@/freeduet/settings-nav";
import { type AgentProfile, agentKeys } from "@/lib/agents/queries";
import { authKeys } from "@/lib/auth/queries";
import { settleReactWork } from "./settle-react-work";

/** D319: the settings navigation in the shell, and every settings page in one frame (proposal C). */

const realSocket = globalThis.WebSocket;
/** The shell keeps one socket open for its conversation list; here it is inert and never reaches a network. */
class InertSocket {
  onopen: unknown = null;
  onmessage: unknown = null;
  onclose: unknown = null;
  onerror: unknown = null;
  close() {}
  send() {}
}

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost:3010" });
  globalThis.WebSocket = InertSocket as never;
  window.WebSocket = InertSocket as never;
});
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  globalThis.WebSocket = realSocket;
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;
const originalMatchMedia = (globalThis as { matchMedia?: unknown }).matchMedia;
afterEach(() => {
  global.fetch = originalFetch;
  (window as unknown as { matchMedia: unknown }).matchMedia =
    originalMatchMedia;
});

/** A window as wide as `px`: the shell's band reads `(min-width: …)` queries. */
function widthOf(px: number) {
  (window as unknown as { matchMedia: unknown }).matchMedia = (
    query: string,
  ) => {
    const min = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? 0);
    return {
      matches: px >= min,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    };
  };
}

function serving() {
  global.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/approvals")
      return Response.json({ requests: [], questions: [] });
    if (url.startsWith("/api/channels"))
      return Response.json({ channels: [], nextCursor: null });
    if (url === "/api/openduet/tasks") return Response.json({ tasks: [] });
    if (url.startsWith("/api/agents")) return Response.json({ agents: [] });
    if (url === "/api/freeduet/work-status")
      return Response.json({
        "work-status": { handoffs: [], members: [], at: "" },
      });
    if (url === "/api/freeduet/build")
      return Response.json({ build: { label: "test" } });
    if (url.startsWith("/api/bots/attention"))
      return Response.json({ bots: [] });
    if (url === "/api/settings/preferences")
      return Response.json({
        preferences: {
          messageListEmphasis: "thread",
          selfHostBannerDismissed: false,
        },
      });
    return Response.json({});
  }) as unknown as typeof fetch;
}

const admin = {
  id: "u1",
  email: "a@example.test",
  name: "A",
  role: "admin" as const,
  onboarding: null,
};

function drawShell(path: string) {
  serving();
  widthOf(1440);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(authKeys.currentUser(), admin);
  client.setQueryData(agentKeys.list(false), [
    {
      id: "freeduet",
      name: "Iris",
      title: "Chief of Staff",
      hidden: false,
    } as unknown as AgentProfile,
  ]);
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <AppShell>
          <p data-testid="page">page</p>
        </AppShell>
      ),
    }),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
}

const TEAM_COLUMN = 'aside[aria-label="Your team"]';

test("on a settings route the shell draws the settings navigation and not the members column", async () => {
  const view = drawShell("/settings/notifications");
  await view.findByTestId("settings-nav");
  expect(view.container.querySelector(TEAM_COLUMN)).toBeNull();
  const nav = view.getByTestId("settings-nav");
  expect(nav.getAttribute("data-layout")).toBe("column");
  expect(view.getByTestId("settings-back").textContent).toContain(
    SOURCE["settingsNav.back"],
  );
  expect(view.getByTestId("page")).toBeTruthy();
});

test("on /chat the shell keeps the members column and draws no settings navigation", async () => {
  const view = drawShell("/");
  await view.findByTestId("page");
  expect(view.container.querySelector(TEAM_COLUMN)).not.toBeNull();
  expect(view.queryByTestId("settings-nav")).toBeNull();
});

test("on a narrow screen the settings navigation folds to one line and opens on a press", async () => {
  serving();
  widthOf(390);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(authKeys.currentUser(), admin);
  client.setQueryData(agentKeys.list(false), [
    {
      id: "freeduet",
      name: "Iris",
      title: "Chief of Staff",
      hidden: false,
    } as unknown as AgentProfile,
  ]);
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <AppShell>
          <p>page</p>
        </AppShell>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ["/dashboard"] }),
  });
  const view = render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
  const nav = await view.findByTestId("settings-nav");
  expect(nav.getAttribute("data-layout")).toBe("fold");
  const toggle = nav.querySelector("button.fds-toggle") as HTMLButtonElement;
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(nav.querySelector("nav")?.hasAttribute("hidden")).toBe(true);
  toggle.click();
  await settleReactWork();
  expect(nav.querySelector("nav")?.hasAttribute("hidden")).toBe(false);
});

test("the navigation lists the settings home's own rows and marks only the page you are on", () => {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <SettingsNav isAdmin layout="column" pathname="/admin/engines" />
      ),
    }),
    history: createMemoryHistory({ initialEntries: ["/admin/engines"] }),
  });
  const view = render(<RouterProvider router={router as never} />);
  return view.findByTestId("settings-nav").then((nav) => {
    const links = [...nav.querySelectorAll("a.fds-link")];
    for (const group of SETTINGS_HOME_GROUPS)
      for (const item of group.items)
        expect(
          links.some((a) =>
            a.getAttribute("href")?.startsWith(String(item.to)),
          ),
        ).toBe(true);
    const current = nav.querySelectorAll('[aria-current="page"]');
    expect(current.length).toBe(1);
    expect(current[0]?.getAttribute("href")).toBe("/admin/engines");
  });
});

test("the current row is the longest route that holds the path, and a row with an anchor is never it", () => {
  expect(currentSettingsRoute("/admin/engines", true)).toBe("/admin/engines");
  expect(currentSettingsRoute("/admin/audit", true)).toBe("/admin");
  expect(currentSettingsRoute("/settings/approvals", true)).toBe(
    "/settings/approvals",
  );
  expect(currentSettingsRoute("/bots/iris/files", true)).toBe("/bots");
  expect(currentSettingsRoute("/settings", true)).toBeNull();
  // A person who is not an administrator has no Engines row.
  expect(currentSettingsRoute("/admin/engines", false)).toBeNull();
});

test("every route of the settings home is a settings page, and only the security pages are left out of the frame", () => {
  const security = new Set<string>(SECURITY_SETTINGS_PATHS);
  for (const group of SETTINGS_HOME_GROUPS)
    for (const item of group.items) {
      const to = String(item.to);
      expect(isSettingsPath(to)).toBe(true);
      expect(usesSettingsFrame(to)).toBe(!security.has(to));
      expect(isSecurityPath(to)).toBe(security.has(to));
    }
  expect(isSettingsPath("/settings")).toBe(true);
  expect(isSettingsPath("/")).toBe(false);
  expect(isSettingsPath("/tasks")).toBe(false);
  expect(isSettingsPath("/channel/new")).toBe(false);
  for (const path of [
    "/settings/approvals",
    "/settings/passwords",
    "/admin/approvals",
    "/admin/credentials",
    "/admin/boundaries",
  ])
    expect(usesSettingsFrame(path)).toBe(false);
});

function drawPage(ui: ReactNode, framed: boolean) {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <SettingsFrameProvider value={framed}>{ui}</SettingsFrameProvider>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );
}

test("a page in the frame has one width and one heading size whatever width and class it asked for", async () => {
  // Three pages as the app writes them: the default width, `wide`, and a caller's own max-width (the dashboards had one).
  const pages = [
    <PageShell key="a" title="Alpha" description="Lead">
      <PageSection title="Part">x</PageSection>
    </PageShell>,
    <PageShell key="b" title="Beta" width="wide">
      x
    </PageShell>,
    <PageShell
      key="c"
      title="Gamma"
      className="max-w-[1360px] @container"
      width="wide"
    >
      x
    </PageShell>,
  ];
  for (const page of pages) {
    const view = drawPage(page, true);
    await view.findByRole("heading", { level: 1 });
    const frame = view.container.querySelector(".fdf");
    expect(frame).not.toBeNull();
    expect(frame?.className).not.toMatch(/max-w-/);
    expect(frame?.className).not.toMatch(/\bpx-4\b/);
    const h1 = view.container.querySelector("h1");
    expect(h1?.className).toContain("fdf-title");
    expect(h1?.className).not.toContain("sr-only");
    view.unmount();
  }
  const kept = drawPage(pages[2] as ReactNode, true);
  await kept.findByRole("heading", { level: 1 });
  // What is not a width stays on the page.
  expect(kept.container.querySelector(".fdf")?.className).toContain(
    "@container",
  );
});

test("a security page is not in the frame: it keeps its own layout", async () => {
  const view = drawPage(
    <PageShell title="Rules" width="wide">
      x
    </PageShell>,
    false,
  );
  await view.findByRole("heading", { level: 1, hidden: true });
  expect(view.container.querySelector(".fdf")).toBeNull();
  expect(view.container.querySelector(".max-w-5xl")).not.toBeNull();
});

test("the back-to-chat words exist in all twelve catalogues", () => {
  expect(SOURCE["settingsNav.back"]).toBeTruthy();
  const languages = Object.keys(CATALOGS);
  expect(languages.length).toBe(11);
  for (const language of languages) {
    const text = (
      CATALOGS as Record<string, Record<string, string> | undefined>
    )[language]?.["settingsNav.back"];
    expect(typeof text).toBe("string");
    expect(text?.length).toBeGreaterThan(0);
  }
});
