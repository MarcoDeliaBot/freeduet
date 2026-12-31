import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { DeleteForeverDialog } from "@/freeduet/delete-forever/dialog";
import { DeletedConversationsSetting } from "@/freeduet/delete-forever/settings-section";
import { askDeleteForever } from "@/freeduet/delete-forever/store";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/** D479: "Delete for good" asks first, says what stays, and nothing is sent until the person confirms. */

const realFetch = globalThis.fetch;
beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(() => {
  askDeleteForever(null);
  cleanup();
  globalThis.fetch = realFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

type Call = { url: string; method: string; body?: unknown };

function server(
  answer: () => Response,
  status = { hidden: 0, filesPending: 0, filesRemovable: true },
) {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? "GET", body: init?.body });
    return init?.method === "POST" ? answer() : Response.json(status);
  }) as unknown as typeof fetch;
  return calls;
}

function draw() {
  const root = createRootRoute({
    component: () => (
      <>
        <DeletedConversationsSetting />
        <DeleteForeverDialog />
      </>
    ),
  });
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language="en">
        <RouterProvider router={router as never} />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

const posts = (calls: Call[]) => calls.filter((call) => call.method === "POST");

test("the warning says what stays, and only the confirm button sends confirm: true", async () => {
  const calls = server(() =>
    Response.json({
      deleted: ["c1"],
      refused: [],
      filesRemoved: true,
      filesRemovable: true,
      unclear: 0,
    }),
  );
  const view = draw();
  await waitFor(() => expect(calls.length).toBeGreaterThan(0));
  askDeleteForever({ kind: "one", channelId: "c1", name: "Taxes" });
  await view.findByText("Delete “Taxes” for good?");
  expect(view.getByText(/The activity log keeps its lines/)).toBeTruthy();
  expect(view.getByText(/Not removed: backups/)).toBeTruthy();
  expect(posts(calls)).toEqual([]);

  fireEvent.click(view.getByRole("button", { name: "Delete for good" }));
  await waitFor(() =>
    expect(view.queryByText("Delete “Taxes” for good?")).toBeNull(),
  );
  expect(posts(calls)).toEqual([
    {
      url: "/api/freeduet/delete-forever/c1",
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    },
  ]);
});

test("a refusal is said in words, and the dialog stays", async () => {
  server(() =>
    Response.json(
      {
        deleted: [],
        refused: [{ channelId: "c1", reason: "approval" }],
        filesRemoved: true,
        filesRemovable: true,
        unclear: 0,
      },
      { status: 409 },
    ),
  );
  const view = draw();
  askDeleteForever({ kind: "one", channelId: "c1", name: "Taxes" });
  fireEvent.click(await view.findByRole("button", { name: "Delete for good" }));
  expect((await view.findByRole("alert")).textContent).toContain(
    "An approval card of this conversation is still open",
  );
});

test("Settings counts the hidden ones, and says what was kept and what is not removed yet", async () => {
  const calls = server(
    () =>
      Response.json({
        deleted: ["c1", "c2"],
        refused: [{ channelId: "c3", reason: "shared" }],
        filesRemoved: false,
        filesRemovable: true,
        unclear: 0,
      }),
    { hidden: 3, filesPending: 0, filesRemovable: true },
  );
  const view = draw();
  await view.findByText("Deleted conversations whose text is still stored: 3.");
  fireEvent.click(view.getByRole("button", { name: "Delete for good…" }));
  fireEvent.click(await view.findByRole("button", { name: "Delete for good" }));
  await view.findByText("Deleted for good: 2.");
  expect(view.getByText(/Kept: 1\. Another person/)).toBeTruthy();
  expect(view.getByText(/work records are not removed yet/)).toBeTruthy();
  expect(posts(calls)[0]?.url).toBe("/api/freeduet/delete-forever/hidden");
});

test("Settings says when nothing here can remove the pending records", async () => {
  server(() => Response.json({}), {
    hidden: 0,
    filesPending: 1,
    filesRemovable: false,
  });
  const view = draw();
  await view.findByText(/FreeDuet cannot remove them now/);
  expect(view.queryByText(/tries again/)).toBeNull();
});

for (const [filesRemovable, says, never] of [
  [true, /FreeDuet tries again/, /cannot remove them now/],
  [false, /FreeDuet cannot remove them now/, /tries again/],
] as const)
  test(`D484: the dialog tells what happens to records left behind (removable: ${filesRemovable})`, async () => {
    server(() =>
      Response.json({
        deleted: ["c1"],
        refused: [],
        filesRemoved: false,
        filesRemovable,
        unclear: 0,
      }),
    );
    const view = draw();
    askDeleteForever({ kind: "one", channelId: "c1", name: "Taxes" });
    fireEvent.click(
      await view.findByRole("button", { name: "Delete for good" }),
    );
    await view.findByText(says);
    expect(view.queryByText(never)).toBeNull();
  });
