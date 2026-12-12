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
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { SETTINGS_HOME_GROUPS } from "@/freeduet/settings-home";
import {
  isSettingsPath,
  SECURITY_SETTINGS_PATHS,
  usesSettingsFrame,
} from "@/freeduet/settings-mode";
import { type AgentProfile, agentKeys } from "@/lib/agents/queries";
import { authKeys } from "@/lib/auth/queries";
import { Route as AdminApprovals } from "@/routes/_authed/admin/approvals";
import { Route as Boundaries } from "@/routes/_authed/admin/boundaries";
import { Route as Credentials } from "@/routes/_authed/admin/credentials";
import { Route as Approvals } from "@/routes/_authed/settings/approvals";
import { Route as Passwords } from "@/routes/_authed/settings/passwords";
import { settleReactWork } from "./settle-react-work";

/**
 * D339: the security pages sit in the same settings frame as every other settings page (the settings navigation, one
 * 960 px frame). A change of placement only: each page is drawn here by its own route component, inside the real shell.
 */

const realSocket = globalThis.WebSocket;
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

const agent = (id: string, name: string) => ({
  id,
  name,
  title: "",
  roleDescription: "",
  avatarSeed: id,
  visibility: "public",
  endpoint: null,
  builtIn: true,
  hasAuth: false,
  hasCallbackToken: false,
  hidden: false,
  pinned: false,
  systemOwned: false,
  canManage: false,
  mine: false,
});

const sent: { path: string; method: string; body: unknown }[] = [];

function serving() {
  sent.length = 0;
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (init?.method && init.method !== "GET") {
      sent.push({
        path: url,
        method: init.method,
        body: init.body ? JSON.parse(String(init.body)) : undefined,
      });
      return Response.json({});
    }
    if (url === "/api/approvals/full-access")
      return Response.json({ bots: {}, recent: [] });
    if (url.startsWith("/api/agents"))
      return Response.json({ agents: [agent("jules", "Jules")] });
    if (url === "/api/approvals")
      return Response.json({ requests: [], questions: [] });
    if (url.startsWith("/api/channels"))
      return Response.json({ channels: [], nextCursor: null });
    if (url === "/api/openduet/tasks") return Response.json({ tasks: [] });
    if (url === "/api/computers/policy")
      return Response.json({
        policy: { mode: "enforce", deny: [], allow: ["true"] },
      });
    if (url === "/api/admin/credentials")
      return Response.json({ credentials: [] });
    if (url.includes("passwords"))
      return Response.json({ passwordManager: true, logins: [] });
    if (url.startsWith("/api/bots/attention"))
      return Response.json({ bots: [] });
    if (url === "/api/freeduet/work-status")
      return Response.json({
        "work-status": { handoffs: [], members: [], at: "" },
      });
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

/** The real page, in the real shell, at its own address and a window `px` wide. */
function drawPage(path: string, Page: ComponentType, px = 1440) {
  serving();
  widthOf(px);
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
    agent("jules", "Jules") as unknown as AgentProfile,
  ]);
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <AppShell>
          <Page />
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

const PAGES: [string, ComponentType][] = [
  ["/settings/approvals", Approvals.options.component as ComponentType],
  ["/settings/passwords", Passwords.options.component as ComponentType],
  ["/admin/approvals", AdminApprovals.options.component as ComponentType],
  ["/admin/credentials", Credentials.options.component as ComponentType],
  ["/admin/boundaries", Boundaries.options.component as ComponentType],
];

test("the five security pages are settings pages, in the frame, and the list names exactly them", () => {
  expect([...(SECURITY_SETTINGS_PATHS as readonly string[])].sort()).toEqual(
    PAGES.map(([path]) => path).sort(),
  );
  for (const [path] of PAGES) {
    expect(isSettingsPath(path)).toBe(true);
    expect(usesSettingsFrame(path)).toBe(true);
  }
});

test("the settings navigation lists the security pages that the settings home lists", () => {
  const listed = new Set(
    SETTINGS_HOME_GROUPS.flatMap((group) =>
      group.items.map((item) => String(item.to)),
    ),
  );
  for (const path of ["/settings/approvals", "/settings/passwords"])
    expect(listed.has(path)).toBe(true);
});

for (const [path, Page] of PAGES) {
  test(`${path} is drawn inside the settings frame, beside the settings navigation, with its own heading`, async () => {
    const view = drawPage(path, Page);
    await view.findByTestId("settings-nav");
    const frame = await waitFor(() => {
      const found = view.container.querySelector(".fdf");
      expect(found).not.toBeNull();
      return found as Element;
    });
    expect(frame.className).not.toMatch(/max-w-/);
    const h1 = frame.querySelector("h1");
    expect(h1?.className).toContain("fdf-title");
    expect(h1?.className).not.toContain("sr-only");
    expect(
      view.container.querySelector('aside[aria-label="Your team"]'),
    ).toBeNull();
  });
}

test("on a phone the security page folds the navigation to one line and keeps the frame", async () => {
  const view = drawPage(
    "/settings/approvals",
    PAGES[0]?.[1] as ComponentType,
    390,
  );
  const nav = await view.findByTestId("settings-nav");
  expect(nav.getAttribute("data-layout")).toBe("fold");
  await waitFor(() =>
    expect(view.container.querySelector(".fdf")).not.toBeNull(),
  );
});

test("Full access in the frame is as it was: off for every member, a confirmation with Cancel, nothing sent until Give Full access", async () => {
  const view = drawPage("/settings/approvals", PAGES[0]?.[1] as ComponentType);
  await view.findByText("Jules");
  const radio = (choice: string) =>
    view.getByRole("radio", {
      name: `${choice} for Jules`,
    }) as HTMLInputElement;
  expect(radio("Off").checked).toBe(true);
  expect(radio("Full access").checked).toBe(false);
  expect(radio("Full access without payments").checked).toBe(false);
  const user = userEvent.setup({ document });
  await user.click(radio("Full access"));
  expect(await view.findByText(/Give Jules Full access\?/)).toBeTruthy();
  expect(sent.filter((call) => call.path.includes("full-access"))).toEqual([]);
  await user.click(view.getByRole("button", { name: "Cancel" }));
  expect(view.queryByText(/Give Jules Full access\?/)).toBeNull();
  expect(radio("Off").checked).toBe(true);
  expect(sent.filter((call) => call.path.includes("full-access"))).toEqual([]);
  await user.click(radio("Full access"));
  await user.click(
    await view.findByRole("button", { name: "Give Full access" }),
  );
  await waitFor(() =>
    expect(sent.filter((call) => call.path.includes("full-access"))).toEqual([
      {
        path: "/api/approvals/full-access/jules",
        method: "PUT",
        body: { enabled: true, mode: "full", confirm: true },
      },
    ]),
  );
});
