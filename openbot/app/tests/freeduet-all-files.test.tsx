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
import { cleanup, render, waitFor } from "@testing-library/react";
import { AllFilesPage } from "@/freeduet/all-files-page";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/** One Files page for all members (D255): grouped by member, quiet line for an off computer, empty state. */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;
let asked: string[];
let routes: Record<string, { status: number; body: unknown }>;

beforeEach(() => {
  asked = [];
  global.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    asked.push(url);
    const hit = routes[url];
    if (!hit) return Response.json({ error: "no" }, { status: 404 });
    return Response.json(hit.body, { status: hit.status });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  global.fetch = originalFetch;
});

const agent = (id: string, name: string) => ({ id, name });
const file = (path: string, name: string) => ({
  path,
  name,
  bytes: 100,
  modifiedMs: Date.UTC(2026, 10, 28, 9, 30),
});

function draw() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AppLanguageValue language="it">
        <AllFilesPage />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("lists the finished files grouped by member, each with Anteprima, Scarica and a zip", async () => {
  routes = {
    "/api/agents": {
      status: 200,
      body: { agents: [agent("ada", "Ada"), agent("lumi", "Lumi")] },
    },
    "/api/computers/ada/files/finished": {
      status: 200,
      body: {
        files: [file("out/site/index.html", "index.html")],
        truncated: false,
      },
    },
    "/api/computers/lumi/files/finished": {
      status: 200,
      body: { files: [file("out/logo.png", "logo.png")], truncated: false },
    },
  };
  const page = draw();
  await waitFor(() => expect(page.getByText("index.html")).toBeTruthy());
  expect(page.getByText("logo.png")).toBeTruthy();
  const groups = page.getAllByTestId("all-files-member");
  expect(groups.length).toBe(2);
  expect(groups[0]?.textContent).toContain("Ada");
  expect(groups[0]?.textContent).toContain("Anteprima");
  expect(groups[0]?.textContent).toContain("Scarica");
  expect(page.getAllByText("Scarica tutto (zip)").length).toBe(2);
});

test("asks only for the members the server lists: a stranger's or hidden member is never asked or shown", async () => {
  routes = {
    "/api/agents": { status: 200, body: { agents: [agent("ada", "Ada")] } },
    "/api/computers/ada/files/finished": {
      status: 200,
      body: { files: [file("out/a.txt", "a.txt")], truncated: false },
    },
  };
  const page = draw();
  await waitFor(() => expect(page.getByText("a.txt")).toBeTruthy());
  expect(asked).toContain("/api/agents");
  expect(asked.some((u) => u.includes("hidden"))).toBe(false);
  expect(asked.filter((u) => u.includes("/files/finished")).length).toBe(1);
});

test("a member whose computer is off is one quiet line, not an error page", async () => {
  routes = {
    "/api/agents": {
      status: 200,
      body: { agents: [agent("ada", "Ada"), agent("otto", "Otto")] },
    },
    "/api/computers/ada/files/finished": {
      status: 200,
      body: { files: [file("out/a.txt", "a.txt")], truncated: false },
    },
    "/api/computers/otto/files/finished": {
      status: 409,
      body: { error: "off" },
    },
  };
  const page = draw();
  await waitFor(() => expect(page.getByTestId("all-files-off")).toBeTruthy());
  expect(page.getByTestId("all-files-off").textContent).toContain("Otto");
  expect(page.getByText("a.txt")).toBeTruthy();
  expect(page.queryByRole("alert")).toBeNull();
});

test("says 'Nessun lavoro finito ancora' when no member has finished work", async () => {
  routes = {
    "/api/agents": { status: 200, body: { agents: [agent("ada", "Ada")] } },
    "/api/computers/ada/files/finished": {
      status: 200,
      body: { files: [], truncated: false },
    },
  };
  const page = draw();
  await waitFor(() =>
    expect(page.getByText("Nessun lavoro finito ancora")).toBeTruthy(),
  );
});
