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
import { FreeDuetEngines } from "@/freeduet/engines-section";
import type { EnginesReading } from "@/freeduet/engines-text";
import { settleReactWork } from "./settle-react-work";

/**
 * Admin → Engines (docs/ENGINES_PLAN.md slice 6): one row per engine with a plain sentence for its state, an
 * honest sentence where nothing can be listed, and nothing a person can click to change an engine.
 */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;
let answer: { status: number; body: unknown };
const requests: string[] = [];

beforeEach(() => {
  requests.length = 0;
  answer = { status: 200, body: { reason: null, engines: [] } };
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(`${init?.method ?? "GET"} ${String(input)}`);
    if (String(input) !== "/api/freeduet/engines") {
      return new Response(null, { status: 404 });
    }
    return Response.json(answer.body, { status: answer.status });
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
      <FreeDuetEngines />
    </QueryClientProvider>,
  );
}

/** A time an hour from now, as the server sends it: UTC, ISO 8601. */
const inAnHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString();

function serve(reading: EnginesReading) {
  answer = { status: 200, body: reading };
}

test("each engine is one card: its name, one word for its state, and one line of note", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "claude",
        name: "Claude Code",
        kind: "cli",
        state: "limited",
        until: inAnHour(),
        refusal: null,
      },
      {
        id: "backup",
        name: "Backup engine",
        kind: "cli",
        state: "signed_out",
        until: null,
        refusal: null,
      },
    ],
  });
  const view = draw();

  await waitFor(() => view.getByText("Claude Code"));
  expect(view.getByText("Backup engine")).toBeTruthy();
  expect(
    view.getByText(
      /^Reached its limit until (\d{2}:\d{2}|[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}, \d{2}:\d{2})$/,
    ),
  ).toBeTruthy();
  expect(
    view.getByText("Signed out: sign in again with the engine's own login"),
  ).toBeTruthy();
  // Each card's word for its state sits above its name.
  expect(view.getByText("Limited")).toBeTruthy();
  expect(view.getByText("Signed out")).toBeTruthy();
});

test("every state the server can name has its own word, and no word is invented", async () => {
  const states = [
    ["ready", "Working"],
    ["degraded", "Working"],
    ["checking", "Checking"],
    ["limited", "Limited"],
    ["out_of_credit", "Out of credit"],
    ["not_answering", "Not answering"],
    ["signed_out", "Signed out"],
    ["refused", "Locked"],
    ["unknown", "Not known"],
  ] as const;
  serve({
    reason: null,
    engines: states.map(([state], index) => ({
      id: `engine-${index}`,
      name: `Engine ${state}`,
      kind: "cli" as const,
      state,
      until: null,
      refusal: state === "refused" ? "Refused for a reason." : null,
    })),
  });
  const view = draw();
  await waitFor(() => view.getByText("Engine ready"));
  const cards = Array.from(
    view.container.querySelectorAll('[data-slot="engine"]'),
  );
  expect(cards).toHaveLength(states.length);
  states.forEach(([, word], index) => {
    const card = cards[index] as HTMLElement;
    expect(card.textContent?.startsWith(word)).toBe(true);
  });
  // Off and Not built yet have no state behind them, so the page never shows them.
  expect(view.queryByText("Off")).toBeNull();
  expect(view.queryByText("Not built yet")).toBeNull();
});

test("the page has one plain title and one sentence under it, and each engine name is a heading", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "claude",
        name: "Claude Code",
        kind: "cli",
        state: "ready",
        until: null,
        refusal: null,
      },
    ],
  });
  const view = draw();
  await waitFor(() => view.getByText("Claude Code"));
  expect(view.getByRole("heading", { level: 1, name: "Engines" })).toBeTruthy();
  expect(
    view.getByText(
      "The engine is what does the thinking for each member. Your own sign-ins answer first unless you choose another order; anything paid stays off until you say so.",
    ),
  ).toBeTruthy();
  expect(
    view.getByRole("heading", { level: 3, name: "Claude Code" }),
  ).toBeTruthy();
});

test("Keys is words only, and Spending shows no amount", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "claude",
        name: "Claude Code",
        kind: "cli",
        state: "ready",
        until: null,
        refusal: null,
      },
    ],
  });
  const view = draw();
  await waitFor(() => view.getByText("Claude Code"));
  expect(view.getByRole("heading", { level: 2, name: "Keys" })).toBeTruthy();
  expect(
    view.getByText(
      "A key is added on its engine's card. It is kept on this installation and never shown again.",
    ),
  ).toBeTruthy();
  expect(view.container.querySelector("input")).toBeNull();
  expect(view.container.querySelector("button")).toBeNull();
  expect(
    view.getByRole("heading", { level: 2, name: "Spending" }),
  ).toBeTruthy();
  expect(
    view.getByText(
      "Spending is not shown on this page yet. A paid engine runs only if this installation allows it.",
    ),
  ).toBeTruthy();
  expect(view.container.textContent ?? "").not.toMatch(/\d+[.,]\d{2}|EUR|€|\$/);
});

test("the answering-now column is not drawn, because the server does not send it", async () => {
  // Guard of the unchanged route: no field for it is read, so nothing says it.
  serve({
    reason: null,
    engines: [
      {
        id: "claude",
        name: "Claude Code",
        kind: "cli",
        state: "ready",
        until: null,
        refusal: null,
      },
    ],
  });
  const view = draw();
  await waitFor(() => view.getByText("Claude Code"));
  expect(view.queryByText(/answering now/i)).toBeNull();
});

test("nothing in a card can be clicked or changed", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "claude",
        name: "Claude Code",
        kind: "cli",
        state: "ready",
        until: null,
        refusal: null,
      },
    ],
  });
  const view = draw();
  const row = (await waitFor(() => view.getByText("Claude Code"))).closest(
    '[data-slot="engine"]',
  );
  expect(row).not.toBeNull();
  expect(
    row?.querySelectorAll(
      'button, a, input, select, textarea, [role="button"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="menuitem"]',
    ).length,
  ).toBe(0);
});

test("the reasons the page lists nothing each say so, and never an error", async () => {
  serve({ reason: "off", engines: [] });
  const off = draw();
  await waitFor(() =>
    off.getByText(
      "The engines are switched off on this installation (FREEDUET_ROUTER=off), so there is nothing to show.",
    ),
  );
  cleanup();

  serve({ reason: "not_set_up", engines: [] });
  const notSetUp = draw();
  await waitFor(() =>
    notSetUp.getByText(
      "No FreeDuet agent is set up on this installation, so there are no engines to show.",
    ),
  );
  cleanup();

  serve({ reason: "unreachable", engines: [] });
  const unreachable = draw();
  await waitFor(() =>
    unreachable.getByText(
      "The FreeDuet agent did not answer, so the engines cannot be read right now. This page asks again every 30 seconds.",
    ),
  );
  expect(unreachable.queryByRole("alert")).toBeNull();
});

test("a list with no engines says there are none yet", async () => {
  serve({ reason: null, engines: [] });
  const view = draw();
  await waitFor(() => view.getByText("No engines are reported yet."));
});

test("a request that fails is said once, in words, and the page keeps its shape", async () => {
  answer = { status: 500, body: { error: "boom" } };
  const view = draw();
  const alert = await waitFor(() => view.getByRole("alert"));
  expect(alert.textContent).toBe("Couldn't load the engines. Reload the page.");
});

test("the page only reads: nothing but GET is sent", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "claude",
        name: "Claude Code",
        kind: "cli",
        state: "ready",
        until: null,
        refusal: null,
      },
    ],
  });
  const view = draw();
  await waitFor(() => view.getByText("Claude Code"));
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((request) => request.startsWith("GET "))).toBe(true);
});

/** The sentence agent-freeduet writes for a paid gateway it will not run, for an engine called `my-gateway`. */
const GATEWAY_REFUSAL =
  "my-gateway is a paid gateway. FreeDuet does not run paid gateways yet, because it cannot yet enforce the limits you set. Free gateways and your own logins work.";

test("a gateway whose key was refused says so, and asks for the key, not a sign-in", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "gw",
        name: "gw",
        kind: "anthropic-compatible",
        state: "signed_out",
        until: null,
        refusal: null,
      },
    ],
  });
  const view = draw();
  await waitFor(() =>
    view.getByText(
      "Its gateway did not accept the key. Check the key you gave it.",
    ),
  );
  expect(
    view.queryByText("Signed out: sign in again with the engine's own login"),
  ).toBeNull();
});

test("an engine the service will not run is shown as not run, with the reason", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "my-gateway",
        name: "my-gateway",
        kind: "anthropic-compatible",
        state: "refused",
        until: null,
        refusal: GATEWAY_REFUSAL,
      },
    ],
  });
  const view = draw();
  await waitFor(() => view.getByText(`Not run: ${GATEWAY_REFUSAL}`));
  expect(view.queryByText("State not known")).toBeNull();
});

test("a gateway row and a refused row have nothing clickable either", async () => {
  serve({
    reason: null,
    engines: [
      {
        id: "gw",
        name: "gw",
        kind: "anthropic-compatible",
        state: "signed_out",
        until: null,
        refusal: null,
      },
      {
        id: "my-gateway",
        name: "my-gateway",
        kind: "anthropic-compatible",
        state: "refused",
        until: null,
        refusal: GATEWAY_REFUSAL,
      },
    ],
  });
  const view = draw();
  for (const name of ["gw", "my-gateway"]) {
    const row = (await waitFor(() => view.getByText(name))).closest(
      '[data-slot="engine"]',
    );
    expect(row).not.toBeNull();
    expect(
      row?.querySelectorAll(
        'button, a, input, select, textarea, [role="button"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="menuitem"]',
      ).length,
    ).toBe(0);
  }
});

test("D286: the page has the settings column, with Engines marked as the page you are on, and no link inside the cards", async () => {
  answer = {
    status: 200,
    body: {
      reason: null,
      engines: [],
      providers: [
        {
          id: "groq",
          tag: "free",
          enabled: false,
          baseUrl: "https://api.groq.com/openai/v1",
          model: "",
          keySaved: false,
          needsKey: true,
          cloud: true,
          forMembers: false,
          forAssistants: true,
          blocked: null,
          addressFixed: true,
          useFor: null,
        },
      ],
      canChange: true,
      cannotChange: null,
    },
  };
  const view = draw();
  await waitFor(() => view.container.querySelector("[data-provider]"));
  // D319: the settings column is the shell's shared navigation, not part of this page, so there is no second column here.
  expect(view.queryByTestId("engines-rail")).toBeNull();
  expect(view.queryByTestId("settings-nav")).toBeNull();
  // A card has one main button when it is off: Turn on. Its details are closed until asked for.
  const groq = view.container.querySelector('[data-provider="groq"]');
  expect(groq).toBeTruthy();
  const direct = Array.from(groq?.querySelectorAll("button") ?? []).filter(
    (button) => !button.closest("details"),
  );
  expect(direct.map((button) => button.textContent)).toEqual(["Turn on"]);
  expect(groq?.querySelector("details")?.hasAttribute("open")).toBe(false);
  expect(groq?.querySelectorAll("a").length).toBe(0);
});
