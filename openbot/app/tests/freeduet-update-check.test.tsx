import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { UpdateCheck } from "@/freeduet/update-check";
import { settleReactWork } from "./settle-react-work";

/**
 * D379: the Version section of the Configuration page. The server is faked: the one route it calls.
 * Nothing is asked when the section is drawn; a press asks once.
 */

const originalFetch = globalThis.fetch;
const asked: { url: string; method: string }[] = [];
let answer: { status: number; body: unknown } = { status: 200, body: {} };
let copied: string[] = [];

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

beforeEach(() => {
  asked.length = 0;
  copied = [];
  answer = { status: 200, body: {} };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    asked.push({ url, method: init?.method ?? "GET" });
    if (url.endsWith("/api/freeduet/updates/check"))
      return Response.json(answer.body, { status: answer.status });
    return new Response("{}", { status: 404 });
  }) as typeof fetch;
  Object.defineProperty(globalThis.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        copied.push(text);
      },
    },
  });
});
afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
});

const press = async (view: ReturnType<typeof render>) => {
  fireEvent.click(view.getByTestId("update-check-button"));
  await waitFor(() =>
    expect(view.queryByTestId("update-check-result")).not.toBeNull(),
  );
};

describe("Check for updates", () => {
  test("nothing is asked when the section is drawn: no timer and no call at start", async () => {
    render(<UpdateCheck />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(asked).toHaveLength(0);
  });

  test("the button calls the route once with POST", async () => {
    answer = {
      status: 200,
      body: {
        ok: true,
        current: "v0.2.4",
        latest: "v0.2.4",
        newer: false,
        command: "bash scripts/update.sh",
      },
    };
    const view = render(<UpdateCheck />);
    await press(view);
    expect(asked).toEqual([
      { url: "/api/freeduet/updates/check", method: "POST" },
    ]);
  });

  test("a newer version shows the command in a code line, with a Copy button that copies it", async () => {
    answer = {
      status: 200,
      body: {
        ok: true,
        current: "v0.2.3",
        latest: "v0.2.4",
        newer: true,
        command: "bash scripts/update.sh",
      },
    };
    const view = render(<UpdateCheck />);
    await press(view);
    const result = view.getByTestId("update-check-result");
    expect(result.textContent).toBe(
      "A newer version is out: v0.2.4 (you have v0.2.3).",
    );
    expect(view.getByTestId("update-check-command").textContent).toBe(
      "bash scripts/update.sh",
    );
    fireEvent.click(view.getByText("Copy the command"));
    await waitFor(() => expect(copied).toEqual(["bash scripts/update.sh"]));
    await waitFor(() => expect(view.getByText("Copied")).not.toBeNull());
  });

  test("the same version says the newest version is in use", async () => {
    answer = {
      status: 200,
      body: {
        ok: true,
        current: "v0.2.4",
        latest: "v0.2.4",
        newer: false,
        command: "bash scripts/update.sh",
      },
    };
    const view = render(<UpdateCheck />);
    await press(view);
    expect(view.getByTestId("update-check-result").textContent).toBe(
      "You have the newest version (v0.2.4).",
    );
    expect(view.queryByTestId("update-check-command")).toBeNull();
  });

  test("an offline check says so, in words the person can act on", async () => {
    answer = { status: 200, body: { ok: false, reason: "offline" } };
    const view = render(<UpdateCheck />);
    await press(view);
    expect(view.getByTestId("update-check-result").textContent).toBe(
      "Could not reach GitHub from this computer. Try again later.",
    );
  });

  test("a refused check (not an administrator) shows the generic failure, not the server's text", async () => {
    answer = { status: 403, body: { error: "Only an admin can do this." } };
    const view = render(<UpdateCheck />);
    await press(view);
    expect(view.getByTestId("update-check-result").textContent).toBe(
      "The check did not work. Try again.",
    );
  });
});
