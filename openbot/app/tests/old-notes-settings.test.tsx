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
/** After this many starts of a check, the next one fails. */
let checksThatWork: number;
/** The ids whose delete gets no answer. */
let silent: string[];

beforeEach(() => {
  calls = [];
  available = true;
  checksThatWork = 99;
  silent = [];
  notes = [note("one", "the wifi [hidden]"), note("two", "the mail [hidden]")];
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    calls.push({ url, method, body: init?.body as string | undefined });
    if (url.endsWith("/old-notes"))
      return available
        ? Response.json({ available: true })
        : Response.json({ error: "no" }, { status: 403 });
    if (url.endsWith("/check")) {
      checksThatWork -= 1;
      return checksThatWork < 0
        ? Response.json({ error: "down" }, { status: 500 })
        : Response.json({
            walk: "w",
            members: [
              { id: "ada", name: "Ada" },
              { id: "leo", name: "Leo" },
            ],
          });
    }
    // One member for each request: Ada has the notes, in two pages; Leo does not answer.
    if (url.endsWith("/check/ada")) {
      const { after } = JSON.parse(String(init?.body)) as { after?: string };
      return Response.json({
        notes: after ? notes.slice(1) : notes.slice(0, 1),
        kept: 0,
        unreadable: 0,
        unreached: false,
        partial: false,
        next: after ? null : "one",
      });
    }
    if (url.endsWith("/check/leo"))
      return Response.json({ error: "cut" }, { status: 502 });
    if (url.endsWith("/stored"))
      return Response.json({ file: { asked: "stored-value-9" }, row: null });
    if (url.endsWith("/keep")) {
      notes = notes.slice(1);
      return Response.json({ outcome: "kept" });
    }
    if (url.endsWith("/delete")) {
      const id = url.split("/").at(-2) as string;
      if (silent.includes(id)) throw new TypeError("connection reset");
      notes = notes.filter((each) => each.id !== id);
      return Response.json({ outcome: "deleted" });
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
const deletes = () => posts().filter((call) => call.url.endsWith("/delete"));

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

  await page.findByText(
    "Not checked, because their files could not be listed: Leo.",
  );

  fireEvent.click(page.getByText("Delete all shown"));
  await page.findByText(
    "Delete all the notes shown (2)? This cannot be undone.",
  );
  expect(deletes()).toEqual([]);
  fireEvent.click(page.getByText("Yes, delete them"));
  await page.findByText("The check found no note to show.");
  expect(
    deletes().map((call) => [call.url, JSON.parse(call.body ?? "{}")]),
  ).toEqual(
    ["one", "two"].map((id) => [
      `/api/freeduet/old-notes/ada/${id}/delete`,
      { confirm: true, version: "a".repeat(64) },
    ]),
  );
});

test("a delete says what its own answer says, with no new check to fail", async () => {
  checksThatWork = 1;
  const page = draw();
  fireEvent.click(await page.findByText("Check the notes"));
  await page.findByText("Notes that may hold a password: 2.");
  fireEvent.click(page.getAllByText("Delete")[0] as HTMLElement);
  await page.findByText("Notes that may hold a password: 1.");
  await settleReactWork();
  expect(page.queryByRole("alert")).toBeNull();
  expect(page.queryByText("the wifi [hidden]")).toBeNull();
  expect(posts().filter((call) => call.url.endsWith("/check"))).toHaveLength(1);
  // A check the person presses that fails says it could not check, and nothing about deleting.
  fireEvent.click(page.getByText("Check the notes"));
  await page.findByText("Couldn't check the notes.");
});

test("a delete with no answer is said as not known, and the note stays listed", async () => {
  silent = ["one"];
  const page = draw();
  fireEvent.click(await page.findByText("Check the notes"));
  await page.findByText("Notes that may hold a password: 2.");
  fireEvent.click(page.getAllByText("Delete")[0] as HTMLElement);
  await page.findByText(
    "No answer for: 1. These may or may not have been deleted. Check again.",
  );
  expect(page.queryByText("the wifi [hidden]")).not.toBeNull();
});

test("keep takes one off the list; delete sends only that one", async () => {
  const page = draw();
  fireEvent.click(await page.findByText("Check the notes"));
  await page.findByText("Notes that may hold a password: 2.");
  fireEvent.click(page.getAllByText("Keep")[0] as HTMLElement);
  await page.findByText("Notes you chose to keep, not shown here: 1.");
  fireEvent.click(page.getByText("Delete"));
  await page.findByText("The check found no note to show.");
  expect(deletes()).toHaveLength(1);
});

test("draws nothing where the server refuses the feature", async () => {
  available = false;
  const page = draw();
  await waitFor(() => expect(calls).toHaveLength(1));
  await settleReactWork();
  expect(page.queryByTestId("old-notes")).toBeNull();
});
