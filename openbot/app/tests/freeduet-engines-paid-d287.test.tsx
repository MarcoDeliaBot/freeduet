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
import userEvent from "@testing-library/user-event";
import {
  cleanup,
  fireEvent,
  render,
  waitFor,
  within,
} from "@testing-library/react";
import { EngineProviders } from "@/freeduet/engines-providers";
import type { PaidView, ProviderView } from "@/freeduet/engines-providers-text";
import type { EnginesReading } from "@/freeduet/engines-text";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/**
 * D287: the paid card. Paste a key, type a monthly limit, choose a model, press Save. The card says on its face that it spends the
 * person's money, starts with no limit in the box, shows the limit and the spend once it is on, says why it stopped, and has one
 * button that switches it off. The key is typed into a password field, sent once and emptied.
 */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});
const originalFetch = global.fetch;
const calls: { method: string; path: string; body: unknown }[] = [];
afterEach(() => {
  global.fetch = originalFetch;
});
beforeEach(() => {
  calls.length = 0;
  global.fetch = Object.assign(
    async (path: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = new URL(String(path), "http://localhost");
      if (url.pathname === "/api/agents") return Response.json([]);
      if (url.pathname.includes("/paid")) {
        calls.push({
          method: init?.method ?? "GET",
          path: url.pathname,
          body: init?.body ? JSON.parse(String(init.body)) : null,
        });
        return Response.json({ test: { ok: true, code: "ok" } });
      }
      return new Response("{}", { status: 404 });
    },
    { preconnect: originalFetch.preconnect },
  ) as typeof fetch;
});

const KEY = `canary-${"d287"}-app-key-1f9a`;
const paidView = (over: Partial<PaidView> = {}): PaidView => ({
  models: ["gemini-2.5-flash", "gemini-2.5-pro"],
  currency: "USD",
  priceReadOn: "2026-12-02",
  capMonthly: null,
  capDaily: null,
  spentMonth: null,
  spentToday: null,
  unknownTurns: 0,
  held: null,
  heldUntil: null,
  sharedCap: null,
  sharedWith: [],
  sharedByHand: 0,
  ...over,
});
const card = (over: Partial<ProviderView> = {}): ProviderView => ({
  id: "google-paid",
  tag: "paid",
  enabled: false,
  baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
  model: "",
  keySaved: false,
  needsKey: true,
  cloud: true,
  forMembers: true,
  forAssistants: true,
  blocked: null,
  addressFixed: true,
  paid: paidView(),
  useFor: { available: ["freeduet", "chef"], chosen: [] },
  ...over,
});

function draw(view: ProviderView, language: "it" | "en" = "en") {
  const reading: EnginesReading = {
    reason: null,
    engines: [],
    providers: [view],
    canChange: true,
    cannotChange: null,
  };
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language={language}>
        <EngineProviders onChanged={() => {}} reading={reading} />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the card says plainly that it spends the person's money, and starts with no limit in the box", () => {
  const view = draw(card());
  expect(
    within(view.container).getByText(
      SOURCE["engines.paid.spends"].replace("{provider}", "Google AI (paid)"),
    ),
  ).toBeTruthy();
  const cap = view.container.querySelector<HTMLInputElement>(
    "input[inputmode='decimal']",
  );
  expect(cap?.value).toBe("");
  expect(cap?.required).toBe(true);
});

test("Save is not possible without a limit, a model and a key, and sends all of them once", async () => {
  const view = draw(card());
  const save = within(view.container).getByRole("button", {
    name: SOURCE["engines.paid.save"],
  }) as HTMLButtonElement;
  expect(save.disabled).toBe(true);
  const key = view.container.querySelector<HTMLInputElement>(
    "input[type='password']",
  ) as HTMLInputElement;
  const cap = view.container.querySelector<HTMLInputElement>(
    "input[inputmode='decimal']",
  ) as HTMLInputElement;
  const model = view.container.querySelector("select") as HTMLSelectElement;
  const user = userEvent.setup({ document });
  await user.type(key, KEY);
  expect(save.disabled).toBe(true); // a key alone is not enough
  await user.selectOptions(model, "gemini-2.5-flash");
  expect(save.disabled).toBe(true); // no limit yet
  await user.type(cap, "9");
  await waitFor(() => expect(save.disabled).toBe(false));
  fireEvent.click(save);
  await waitFor(() => expect(calls.length).toBe(1));
  expect(calls[0]).toEqual({
    method: "PUT",
    path: "/api/freeduet/engines/providers/google-paid/paid",
    body: {
      key: KEY,
      monthlyCap: "9",
      model: "gemini-2.5-flash",
      members: [],
      replaceCap: false,
    },
  });
  await waitFor(() => expect(key.value).toBe("")); // emptied: the page never holds it again
  expect(view.container.innerHTML).not.toContain(KEY);
});

test("a card that is on shows the limit, what was spent and one button that switches it off", async () => {
  const view = draw(
    card({
      enabled: true,
      keySaved: true,
      model: "gemini-2.5-flash",
      paid: paidView({
        capMonthly: 9,
        capDaily: 0.9,
        spentMonth: 1.25,
        spentToday: 0.4,
      }),
    }),
  );
  expect(
    within(view.container).getByTestId("paid-limit").textContent,
  ).toContain("9");
  expect(
    within(view.container).getByTestId("paid-limit").textContent,
  ).toContain("0.9");
  const spent =
    within(view.container).getByTestId("paid-spent").textContent ?? "";
  expect(spent).toContain("$1.25");
  expect(spent).toContain("$0.40");
  fireEvent.click(
    within(view.container).getByRole("button", {
      name: SOURCE["engines.page.turnOff"],
    }),
  );
  await waitFor(() => expect(calls.length).toBe(1));
  expect(calls[0]?.method).toBe("DELETE");
  expect(calls[0]?.path).toBe(
    "/api/freeduet/engines/providers/google-paid/paid",
  );
});

test("when the limit was reached the card says which one and when it runs again", () => {
  const daily = draw(
    card({
      enabled: true,
      keySaved: true,
      model: "gemini-2.5-flash",
      paid: paidView({
        capMonthly: 9,
        capDaily: 0.9,
        spentMonth: 1,
        spentToday: 0.9,
        held: "daily",
        heldUntil: "2026-12-03 00:00 UTC",
      }),
    }),
  );
  expect(
    within(daily.container).getByText(
      SOURCE["engines.paid.heldDaily"].replace(
        "{until}",
        "2026-12-03 00:00 UTC",
      ),
    ),
  ).toBeTruthy();
  cleanup();
  const unknown = draw(
    card({
      enabled: true,
      keySaved: true,
      model: "gemini-2.5-flash",
      paid: paidView({
        capMonthly: 9,
        capDaily: 0.9,
        spentMonth: 1,
        spentToday: 0.1,
        held: "unknown",
        unknownTurns: 1,
      }),
    }),
  );
  expect(
    within(unknown.container).getByText(SOURCE["engines.paid.heldUnknown"]),
  ).toBeTruthy();
});

test("a provider whose prices could not be read is shown off, with the reason, and has no form", () => {
  const view = draw(
    card({ id: "openai-api", blocked: "no_price", paid: null, useFor: null }),
  );
  expect(
    within(view.container).getByText(SOURCE["engines.page.noPriceWhy"]),
  ).toBeTruthy();
  expect(view.container.querySelector("input[type='password']")).toBeNull();
});

test("the paid card has its texts in all twelve languages, and every placeholder of the English text is in them", () => {
  const ids = Object.keys(SOURCE).filter(
    (id) =>
      id.startsWith("engines.paid.") ||
      id.endsWith("refusal.cap_first") ||
      id.endsWith("refusal.cap_shape") ||
      id.endsWith("refusal.model_no_price") ||
      id === "engines.page.noPriceWhy",
  );
  expect(ids.length).toBeGreaterThanOrEqual(23);
  for (const [language, catalog] of Object.entries(CATALOGS)) {
    for (const id of ids) {
      const english = (SOURCE as Record<string, unknown>)[id] as string;
      const text = (catalog as unknown as Record<string, unknown>)[id];
      expect(
        typeof text === "string" && text.trim().length > 1,
        `${language} ${id}`,
      ).toBe(true);
      for (const placeholder of english.match(/\{[a-z]+\}/g) ?? []) {
        expect(text as string, `${language} ${id}`).toContain(placeholder);
      }
    }
  }
});

test("a limit shared with another paid engine is shown, and a different one needs a tick before Save", async () => {
  const view = draw(
    card({ paid: paidView({ sharedCap: 20, sharedWith: ["zai-paid"] }) }),
  );
  const shared =
    within(view.container).getByTestId("paid-shared").textContent ?? "";
  expect(shared).toContain("20");
  const user = userEvent.setup({ document });
  const key = view.container.querySelector<HTMLInputElement>(
    "input[type='password']",
  ) as HTMLInputElement;
  const cap = view.container.querySelector<HTMLInputElement>(
    "input[inputmode='decimal']",
  ) as HTMLInputElement;
  const model = view.container.querySelector("select") as HTMLSelectElement;
  const save = within(view.container).getByRole("button", {
    name: SOURCE["engines.paid.save"],
  }) as HTMLButtonElement;
  await user.type(key, KEY);
  await user.selectOptions(model, "gemini-2.5-flash");
  await user.type(cap, "9");
  // 9 is not the 20 in force: the tick appears and Save waits for it
  const tick = await within(view.container).findByRole("checkbox", {
    name: /20.*9/,
  });
  expect(save.disabled).toBe(true);
  fireEvent.click(tick);
  await waitFor(() => expect(save.disabled).toBe(false));
  fireEvent.click(save);
  await waitFor(() => expect(calls.length).toBe(1));
  expect(
    (calls[0]?.body as { replaceCap: boolean } | undefined)?.replaceCap,
  ).toBe(true);
});

test("the same limit as the one in force needs no tick", async () => {
  const view = draw(
    card({ paid: paidView({ sharedCap: 9, sharedWith: ["zai-paid"] }) }),
  );
  const user = userEvent.setup({ document });
  await user.type(
    view.container.querySelector("input[type='password']") as HTMLInputElement,
    KEY,
  );
  await user.selectOptions(
    view.container.querySelector("select") as HTMLSelectElement,
    "gemini-2.5-flash",
  );
  await user.type(
    view.container.querySelector(
      "input[inputmode='decimal']",
    ) as HTMLInputElement,
    "9",
  );
  expect(
    within(view.container).queryAllByRole("checkbox", { name: /9/ }).length,
  ).toBe(0);
  const save = within(view.container).getByRole("button", {
    name: SOURCE["engines.paid.save"],
  }) as HTMLButtonElement;
  await waitFor(() => expect(save.disabled).toBe(false));
});

test("a card held for an unknown cost has one button to start it again, after the person read the reason", async () => {
  const view = draw(
    card({
      enabled: true,
      keySaved: true,
      model: "gemini-2.5-flash",
      paid: paidView({
        capMonthly: 9,
        capDaily: 0.9,
        spentMonth: 1,
        spentToday: 0,
        unknownTurns: 1,
        held: "unknown",
      }),
    }),
  );
  fireEvent.click(
    within(view.container).getByRole("button", {
      name: SOURCE["engines.paid.clear"],
    }),
  );
  await waitFor(() => expect(calls.length).toBe(1));
  expect(calls[0]).toMatchObject({
    method: "POST",
    path: "/api/freeduet/engines/providers/google-paid/paid/clear-unknown",
  });
  // a held card for a daily or monthly limit has no such button: only the clock or the person's own limit ends those
  const monthly = draw(
    card({
      enabled: true,
      keySaved: true,
      model: "gemini-2.5-flash",
      paid: paidView({
        capMonthly: 9,
        capDaily: 0.9,
        spentMonth: 9,
        spentToday: 0,
        held: "monthly",
        heldUntil: "2026-12-31 23:59 UTC",
      }),
    }),
  );
  expect(
    within(monthly.container).queryAllByRole("button", {
      name: SOURCE["engines.paid.clear"],
    }).length,
  ).toBe(0);
});
