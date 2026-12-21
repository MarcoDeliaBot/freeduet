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
import { MemberNotebook } from "@/freeduet/member-notebook";
import { settleReactWork } from "./settle-react-work";

/** The notebook of a member (D267): the person's notes, read only, with Delete for each and for all. */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;
let notes: Array<Record<string, string>>;
let reviews: Array<Record<string, string>>;
let calls: string[];

beforeEach(() => {
  calls = [];
  reviews = [];
  notes = [
    {
      id: "20261129120000-hop-aaaaaaaaaaaaaaaaaaaaaaaa",
      at: "2026-11-29T12:00:00Z",
      asked: "a page for a bakery",
      worked: "short sections",
      corrected: "bigger photos",
    },
    {
      id: "20261128120000-hop-bbbbbbbbbbbbbbbbbbbbbbbb",
      at: "2026-11-28T12:00:00Z",
      asked: "a price table",
      worked: "two columns",
      corrected: "nothing",
    },
  ];
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    calls.push(`${method} ${String(input)}`);
    if (method === "DELETE") {
      const id = String(input).split("/")[5];
      notes = id ? notes.filter((note) => note.id !== id) : [];
      reviews = id ? reviews.filter((review) => review.id !== id) : [];
      return Response.json({ deleted: 1 });
    }
    return Response.json({ notes, reviews });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  global.fetch = originalFetch;
});

function draw(language: "en" | "it") {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AppLanguageValue language={language}>
        <MemberNotebook botId="ada" name="Ada" />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("lists the notes read only, in Italian, with Cancella for each and Cancella tutte", async () => {
  const page = draw("it");
  await waitFor(() =>
    expect(page.getByText("a page for a bakery")).toBeTruthy(),
  );
  expect(calls[0]).toBe("GET /api/freeduet/notebook/ada");
  expect(page.getAllByRole("button", { name: "Cancella" }).length).toBe(2);
  expect(page.getByRole("button", { name: "Cancella tutte" })).toBeTruthy();
  expect(page.getByText("Cosa hai corretto: bigger photos")).toBeTruthy();
  expect(page.queryByRole("textbox")).toBeNull();
});

test("deletes one note, then all after a confirmation", async () => {
  const page = draw("en");
  // The waitFor polls below compare a string, never a DOM element. bun's expect prints the received
  // value when it fails, and waitFor re-runs its callback on every DOM mutation: with a node as the
  // received value, each failing poll printed the node, which took seconds on a loaded machine and
  // pushed the test past bun's 5 s limit (measured: 0 of 20 passed under two busy loops, 20 of 20
  // after this change). The same check, with a readable message.
  await waitFor(() =>
    expect(page.queryByText("a price table") ? "listed" : "missing").toBe(
      "listed",
    ),
  );
  fireEvent.click(
    page.getAllByRole("button", { name: "Delete" })[1] as HTMLElement,
  );
  await waitFor(() =>
    expect(page.queryByText("a price table") ? "listed" : "gone").toBe("gone"),
  );
  expect(calls).toContain(
    "DELETE /api/freeduet/notebook/ada/20261128120000-hop-bbbbbbbbbbbbbbbbbbbbbbbb",
  );
  fireEvent.click(page.getByRole("button", { name: "Delete all" }));
  // nothing is deleted before the second press
  expect(calls.filter((call) => call.startsWith("DELETE"))).toHaveLength(1);
  fireEvent.click(page.getByRole("button", { name: "Yes, delete all" }));
  await waitFor(() =>
    expect(page.queryByText(/No notes yet/) ? "empty" : "not empty").toBe(
      "empty",
    ),
  );
  expect(calls).toContain("DELETE /api/freeduet/notebook/ada");
});

test("says plainly when the computer cannot be reached", async () => {
  global.fetch = (async () =>
    Response.json(
      { error: "The notebook could not be read from the computer just now." },
      { status: 502 },
    )) as unknown as typeof fetch;
  const page = draw("en");
  await waitFor(() =>
    expect(page.getByRole("alert").textContent).toContain("could not be read"),
  );
});

test("D405: a note shows its dropped ideas, and the weekly look-backs are listed read only with Delete", async () => {
  notes[0] = {
    ...(notes[0] as Record<string, string>),
    dropped: "a slider: too slow",
  };
  reviews = [
    {
      id: "20261130120000-review-hop-cccccccccccccccccccccccc",
      at: "2026-11-30T12:00:00Z",
      text: "the slider deserves a second look",
    },
  ];
  const page = draw("it");
  await waitFor(() =>
    expect(
      page.queryByText("Idee scartate: a slider: too slow") ? "yes" : "no",
    ).toBe("yes"),
  );
  // only the first note has the line
  expect(page.getAllByText(/Idee scartate/)).toHaveLength(1);
  expect(page.getByText("Riesami settimanali")).toBeTruthy();
  expect(page.getByText("the slider deserves a second look")).toBeTruthy();
  expect(page.queryAllByRole("textbox")).toHaveLength(0);
  // 2 notes + 1 look-back
  expect(page.getAllByRole("button", { name: "Cancella" })).toHaveLength(3);
  fireEvent.click(
    page.getAllByRole("button", { name: "Cancella" })[2] as HTMLElement,
  );
  await waitFor(() =>
    expect(page.queryByText("Riesami settimanali") ? "listed" : "gone").toBe(
      "gone",
    ),
  );
  expect(calls).toContain(
    "DELETE /api/freeduet/notebook/ada/20261130120000-review-hop-cccccccccccccccccccccccc",
  );
});
