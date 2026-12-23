import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  type OfferedCheck,
  offeredFileResult,
  readOfferedFile,
} from "@openbot/shared/member-file";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemberFileCard } from "@/freeduet/member-file-card";
import { CardLanguageProvider } from "@/freeduet/person-language/use-card-text";
import { settleReactWork } from "./settle-react-work";

/** D420: the line of the server's check on a member's page, and the pictures the person asks for. */

const originalFetch = globalThis.fetch;
beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));

const calls: { url: string; method: string; body: unknown }[] = [];
afterEach(() => {
  cleanup();
  calls.length = 0;
  globalThis.fetch = originalFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const PICTURE = "cGljdHVyZQ==";

function serve(options: { remote?: boolean; renderFails?: boolean } = {}) {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/me")
        return Response.json({
          user: { id: "person", email: "p@example.test", role: "user" },
          remote: options.remote === true,
        });
      calls.push({
        url,
        method: init?.method ?? "GET",
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (options.renderFails)
        return Response.json({ error: "no" }, { status: 500 });
      return Response.json({
        path: "out/a.html",
        bytes: 3,
        sizes: ["computer", "phone"].map((size) => ({
          size,
          screenshot: { mimeType: "image/jpeg", base64: PICTURE },
        })),
      });
    },
    { preconnect: originalFetch.preconnect },
  ) as typeof fetch;
}

function card(check: OfferedCheck | undefined, language: "it" | null = null) {
  const queries = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queries}>
      <CardLanguageProvider language={language}>
        <MemberFileCard
          file={{
            botId: "webdev",
            path: "out/a.html",
            name: "a.html",
            bytes: 3,
            ...(check ? { check } : {}),
          }}
        />
      </CardLanguageProvider>
    </QueryClientProvider>,
  );
}

const line = (view: ReturnType<typeof card>) =>
  view.container.querySelector("[data-page-check]")?.textContent;

describe("the check line of a page's card", () => {
  test.each([
    [
      { status: "checked", errors: 0, points: 0 },
      "Checked at computer and phone width (only loaded, not used): no errors",
      "Controllata a larghezza computer e telefono (solo aperta, non usata): nessun errore",
    ],
    [
      { status: "checked", errors: 2, points: 1 },
      "Checked at computer and phone width (only loaded, not used): 2 errors, 1 point to improve",
      "Controllata a larghezza computer e telefono (solo aperta, non usata): 2 errori, 1 punto da migliorare",
    ],
    [{ status: "not_checked" }, "Not checked", "Non controllata"],
  ] as const)("says %j in the card's language", async (check, en, it) => {
    serve();
    const english = card(check);
    await waitFor(() => expect(line(english)).toBe(en));
    cleanup();
    const italian = card(check, "it");
    await waitFor(() => expect(line(italian)).toBe(it));
    // Nothing is rendered until the person asks.
    expect(calls).toEqual([]);
  });

  test("Show pictures asks the render route as the person and draws both", async () => {
    serve();
    const view = card({ status: "checked", errors: 0, points: 0 });
    fireEvent.click(await view.findByRole("button", { name: "Show pictures" }));
    const computer = await view.findByRole("img", {
      name: "The page at computer width, as it is now",
    });
    expect(computer.getAttribute("src")).toBe(
      `data:image/jpeg;base64,${PICTURE}`,
    );
    expect(view.getAllByRole("img")).toHaveLength(2);
    expect(calls).toEqual([
      {
        url: "/api/computers/webdev/files/render",
        method: "POST",
        body: { path: "out/a.html" },
      },
    ]);
    fireEvent.click(view.getByRole("button", { name: "Hide pictures" }));
    expect(view.queryByRole("img")).toBeNull();
  });

  test("a refused render says so and draws nothing", async () => {
    serve({ renderFails: true });
    const view = card({ status: "not_checked" });
    fireEvent.click(await view.findByRole("button", { name: "Show pictures" }));
    expect((await view.findByRole("alert")).textContent).toContain(
      "Couldn't take the pictures",
    );
    expect(view.queryByRole("img")).toBeNull();
  });

  test("a remote session sees the card as before: no line, no button", async () => {
    serve({ remote: true });
    const view = card({ status: "checked", errors: 1, points: 0 });
    await settleReactWork();
    await new Promise((done) => setTimeout(done, 50));
    expect(line(view)).toBeUndefined();
    expect(view.queryByRole("button", { name: "Show pictures" })).toBeNull();
    expect(view.getByRole("button", { name: "Download" })).toBeTruthy();
  });

  test("a file with no check has no line", async () => {
    serve();
    const view = card(undefined);
    expect(line(view)).toBeUndefined();
    expect(view.queryByRole("button", { name: "Show pictures" })).toBeNull();
  });

  test("a result's check is read only when it is exactly one", () => {
    const file = {
      botId: "webdev",
      path: "out/a.html",
      name: "a.html",
      bytes: 3,
    };
    const read = (check: unknown) =>
      readOfferedFile(
        offeredFileResult({ ...file, check: check as OfferedCheck }, "n"),
      )?.check;
    expect(
      read({ status: "checked", errors: 1, points: 0, extra: "x" }),
    ).toEqual({ status: "checked", errors: 1, points: 0 });
    expect(read({ status: "checked", errors: "none" })).toBeUndefined();
    expect(read({ status: "checked", errors: -1, points: 0 })).toBeUndefined();
    expect(read("no errors")).toBeUndefined();
  });
});
