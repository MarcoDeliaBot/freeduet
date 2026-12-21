import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { PlanCapSetting } from "@/components/settings/plan-cap-setting";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/** D403: the cap on the plan's weekly use in Settings. Off when the agent says so, drawn only when it answers, a change goes to the server. */

const realFetch = globalThis.fetch;
beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(() => {
  cleanup();
  globalThis.fetch = realFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

function draw(language: "en" | "it" = "en") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language={language}>
        <PlanCapSetting />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("it shows the cap off, and choosing 50% sends percent: 50 to the server", async () => {
  const sent: { method?: string; body?: unknown }[] = [];
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    sent.push({ method: init?.method, body: init?.body });
    return Response.json({
      percent: init?.method === "PUT" ? 50 : null,
      used: null,
      resetsAt: null,
      held: false,
    });
  }) as unknown as typeof fetch;
  const view = draw();
  const choice = (await view.findByRole("combobox", {
    name: "Stop using Claude Code at this share of the plan's week",
  })) as unknown as HTMLSelectElement;
  expect(choice.value).toBe("off");
  fireEvent.change(choice, { target: { value: "50" } });
  await waitFor(() => expect(choice.value).toBe("50"));
  expect(sent.find((call) => call.method === "PUT")?.body).toBe(
    JSON.stringify({ percent: 50 }),
  );
  expect(
    view.getByText(/plan reports one share for the whole login/i),
  ).toBeTruthy();
});

test("a held login says until when, and the use is shown", async () => {
  globalThis.fetch = (async () =>
    Response.json({
      percent: 50,
      used: 0.62,
      resetsAt: "2100-01-01T00:00:00+00:00",
      held: true,
    })) as unknown as typeof fetch;
  const view = draw();
  expect(await view.findByText(/Held for FreeDuet until/)).toBeTruthy();
});

test("it draws nothing when the server does not say, and says it in Italian", async () => {
  globalThis.fetch = (async () =>
    Response.json({ percent: null, unknown: true })) as unknown as typeof fetch;
  const empty = draw();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(empty.queryByRole("combobox")).toBeNull();
  cleanup();
  globalThis.fetch = (async () =>
    Response.json({
      percent: 75,
      used: 0.1,
      resetsAt: "2100-01-01T00:00:00+00:00",
      held: false,
    })) as unknown as typeof fetch;
  const it = draw("it");
  expect(
    await it.findByText(/Uso del piano questa settimana: 10%/),
  ).toBeTruthy();
});

test("it says when the cap is not in force", async () => {
  globalThis.fetch = (async () =>
    Response.json({
      percent: 50,
      used: null,
      resetsAt: null,
      held: false,
      inForce: false,
    })) as unknown as typeof fetch;
  const view = draw();
  expect(await view.findByText(/The cap is not in force now/)).toBeTruthy();
});
