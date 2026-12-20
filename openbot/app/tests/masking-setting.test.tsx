import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MaskingSetting } from "@/components/settings/masking-setting";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/** D400: the masking switch in Settings. On when the agent says so, drawn only when it answers, and a change goes to the server. */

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
        <MaskingSetting />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("it shows the switch on, and a click sends enabled: false to the server", async () => {
  const sent: { method?: string; body?: unknown }[] = [];
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    sent.push({ method: init?.method, body: init?.body });
    return Response.json({ enabled: init?.method === "PUT" ? false : true });
  }) as unknown as typeof fetch;
  const view = draw();
  const toggle = await view.findByRole("switch", {
    name: "Hide keys and personal data from cloud engines",
  });
  expect(toggle.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(toggle);
  await waitFor(() =>
    expect(toggle.getAttribute("aria-checked")).toBe("false"),
  );
  expect(sent.find((call) => call.method === "PUT")?.body).toBe(
    JSON.stringify({ enabled: false }),
  );
});

test("it draws nothing when the server does not say, and says it in Italian", async () => {
  globalThis.fetch = (async () =>
    Response.json({ enabled: null })) as unknown as typeof fetch;
  const empty = draw();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(empty.queryByRole("switch")).toBeNull();
  cleanup();
  globalThis.fetch = (async () =>
    Response.json({ enabled: true })) as unknown as typeof fetch;
  const it = draw("it");
  expect(
    await it.findByRole("switch", {
      name: "Nascondi chiavi e dati personali ai motori cloud",
    }),
  ).toBeTruthy();
});
