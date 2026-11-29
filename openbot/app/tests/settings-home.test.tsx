import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render } from "@testing-library/react";
import { SETTINGS_HOME_GROUPS, SettingsHome } from "@/freeduet/settings-home";
import { SETTINGS_PLACES } from "@/routes/_authed/settings/index";
import { settleReactWork } from "./settle-react-work";

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

function draw(isAdmin: boolean) {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <SettingsHome isAdmin={isAdmin} />,
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterProvider router={router as never} />);
}

const hrefs = (root: ParentNode) =>
  [...root.querySelectorAll("a")].map((a) => a.getAttribute("href"));

test("an administrator sees every group, Engines on top, every link a real route", async () => {
  const view = draw(true);
  await view.findByTestId("settings-engines");
  for (const group of SETTINGS_HOME_GROUPS) {
    expect(
      view.container.querySelector(`[data-group="${group.id}"]`),
    ).not.toBeNull();
  }
  const links = hrefs(view.container);
  expect(links).toContain("/admin/engines");
  const tree = readFileSync(
    join(import.meta.dir, "../src/routeTree.gen.ts"),
    "utf8",
  );
  for (const group of SETTINGS_HOME_GROUPS)
    for (const item of group.items)
      expect(tree).toContain(
        `'${item.to === "/bots" ? "/_authed/_app/bots/" : item.to === "/capabilities" ? "/_authed/_app/capabilities/" : item.to === "/connections" ? "/_authed/_app/connections/" : item.to === "/routines" ? "/_authed/_app/routines" : item.to === "/admin" ? "/_authed/admin/" : item.to === "/dashboard" ? "/_authed/_app/dashboard" : item.to === "/team-dashboard" ? "/_authed/_app/team-dashboard" : item.to === "/files" ? "/_authed/_app/files" : `/_authed${item.to}`}'`,
      );
});

test("a person who is not an administrator gets no Engines link and no Admin row", async () => {
  const view = draw(false);
  await view.findByRole("navigation");
  expect(
    view.container.querySelector("[data-testid='settings-engines']"),
  ).toBeNull();
  const links = hrefs(view.container);
  expect(links).not.toContain("/admin/engines");
  expect(links).not.toContain("/admin");
  expect(links).toContain("/settings/approvals");
});

test("every page the old Settings list reached is still reached from the home", () => {
  const reached = new Set<string>(
    SETTINGS_HOME_GROUPS.flatMap((g) => g.items.map((i) => String(i.to))),
  );
  reached.add("/admin/engines");
  for (const place of SETTINGS_PLACES)
    expect(reached.has(String(place.to))).toBe(true);
});

/** D250: the dashboards moved here from the sidebar; their routes did not change, so old links work. */
test("D250: the Progress card links to the Dashboard and the Team dashboard, in the person's words", async () => {
  const view = draw(false);
  await view.findByRole("navigation");
  const card = view.container.querySelector(
    '[data-group="progress"]',
  ) as HTMLElement;
  expect(card).not.toBeNull();
  expect(hrefs(card)).toEqual(["/dashboard", "/team-dashboard"]);
  expect(card.textContent).toContain("Dashboard");
  expect(card.textContent).toContain("Team dashboard");
  // Each row has its one-line description.
  for (const row of card.querySelectorAll("a small"))
    expect((row.textContent ?? "").length).toBeGreaterThan(10);
});

test("D250: the old routes are still there", () => {
  const tree = readFileSync(
    join(import.meta.dir, "../src/routeTree.gen.ts"),
    "utf8",
  );
  expect(tree).toContain("path: '/dashboard'");
  expect(tree).toContain("path: '/team-dashboard'");
});

test("D250: the Safety card has Automatic mode, linking to the section's anchor, and the section has that id", async () => {
  const view = draw(false);
  await view.findByRole("navigation");
  const card = view.container.querySelector(
    '[data-group="security"]',
  ) as HTMLElement;
  const row = [...card.querySelectorAll("a")].find((a) =>
    (a.textContent ?? "").includes("Automatic mode"),
  ) as HTMLElement;
  expect(row).toBeTruthy();
  expect(row.getAttribute("href")).toBe("/settings/approvals#automatic-mode");
  expect(row.textContent).toContain("Full access for all members at once.");
  const section = readFileSync(
    join(import.meta.dir, "../src/freeduet/full-access-section.tsx"),
    "utf8",
  );
  expect(section).toContain('id="automatic-mode"');
});

/** D255: one Files page for all members, a row in the Team card. */
test("D255: the Team card has a Files row that links to the page of all members' files", async () => {
  const view = draw(false);
  await view.findByRole("navigation");
  const card = view.container.querySelector(
    '[data-group="team"]',
  ) as HTMLElement;
  expect(hrefs(card)).toContain("/files");
});
