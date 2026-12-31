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
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { OldNotesSetting } from "@/freeduet/old-notes/settings-section";
import { settleReactWork } from "./settle-react-work";

/** D480: old notes that may hold a password. Nothing is read or deleted until the person presses. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;
const note = (id: string, asked: string) => ({
  member: "ada",
  memberName: "Ada",
  id,
  kind: "note" as const,
  at: "2026-11-29T12:00:00Z",
  version: "a".repeat(64),
  clean: { asked, worked: "short", corrected: "nothing" },
});
let notes: ReturnType<typeof note>[];
let calls: { url: string; method: string; body?: string }[];
let available: boolean;

beforeEach(() => {
  calls = [];
  available = true;
  notes = [note("one", "the wifi [hidden]"), note("two", "the mail [hidden]")];
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    calls.push({ url, method, body: init?.body as string | undefined });
    if (url.endsWith("/old-notes"))
      return available
        ? Response.json({ available: true })
        : Response.json({ error: "no" }, { status: 403 });
    if (url.endsWith("/check"))
      return Response.json({
        notes,
        kept: 0,
        unreadable: 0,
        unreached: [],
        partial: [],
      });
    if (url.endsWith("/stored"))
      return Response.json({ file: { asked: "stored-value-9" }, row: null });
    if (url.endsWith("/keep")) {
      notes = notes.slice(1);
      return Response.json({ outcome: "kept" });
    }
    if (url.endsWith("/delete")) {
      const gone = (
        JSON.parse(String(init?.body)) as { notes: { id: string }[] }
      ).notes.map((each) => each.id);
      notes = notes.filter((each) => !gone.includes(each.id));
      return Response.json({ deleted: gone.length, changed: 0, failed: 0 });
    }
    return Response.json({}, { status: 404 });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  global.fetch = originalFetch;
});

function draw() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AppLanguageValue language="en">
        <OldNotesSetting />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}
const posts = () => calls.filter((call) => call.method === "POST");

test("checks on a press, shows a stored text on a press, and deletes all only after a confirmation", async () => {
  const page = draw();
  fireEvent.click(await page.findByText("Check the notes"));
  await page.findByText("Notes that may hold a password: 2.");
  expect(page.queryByText("stored-value-9")).toBeNull();
  expect(calls.some((call) => call.url.endsWith("/stored"))).toBe(false);
  fireEvent.click(page.getAllByText("Show stored text")[0] as HTMLElement);
  await page.findByText("stored-value-9");
  fireEvent.click(page.getByText("Hide stored text"));
  expect(page.queryByText("stored-value-9")).toBeNull();

  fireEvent.click(page.getByText("Delete all shown"));
  await page.findByText(
    "Delete all the notes shown (2)? This cannot be undone.",
  );
  expect(posts().some((call) => call.url.endsWith("/delete"))).toBe(false);
  fireEvent.click(page.getByText("Yes, delete them"));
  await page.findByText("The check found no note to show.");
  const sent = posts().find((call) => call.url.endsWith("/delete"));
  expect(JSON.parse(sent?.body ?? "{}")).toEqual({
    confirm: true,
    notes: ["one", "two"].map((id) => ({
      member: "ada",
      id,
      version: "a".repeat(64),
    })),
  });
});

test("keep takes one off the list; delete sends only that one", async () => {
  const page = draw();
  fireEvent.click(await page.findByText("Check the notes"));
  await page.findByText("Notes that may hold a password: 2.");
  fireEvent.click(page.getAllByText("Keep")[0] as HTMLElement);
  await page.findByText("Notes you chose to keep, not shown here: 1.");
  fireEvent.click(page.getByText("Delete"));
  await page.findByText("The check found no note to show.");
  const sent = posts().find((call) => call.url.endsWith("/delete"));
  expect(
    (JSON.parse(sent?.body ?? "{}") as { notes: { id: string }[] }).notes,
  ).toHaveLength(1);
});

test("draws nothing where the server refuses the feature", async () => {
  available = false;
  const page = draw();
  await waitFor(() => expect(calls).toHaveLength(1));
  await settleReactWork();
  expect(page.queryByTestId("old-notes")).toBeNull();
});
