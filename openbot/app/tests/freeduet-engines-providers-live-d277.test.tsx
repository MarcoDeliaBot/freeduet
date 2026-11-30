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
import { cleanup, render, within } from "@testing-library/react";
import { EngineProviders } from "@/freeduet/engines-providers";
import type { ProviderView } from "@/freeduet/engines-providers-text";
import type { EnginesReading } from "@/freeduet/engines-text";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/** D277: a Live model on the Google card says what FreeDuet does with it, in the person's language; a Flash model says nothing extra. */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});
beforeEach(() => {
  global.fetch = Object.assign(
    async (path: Parameters<typeof fetch>[0]) => {
      const url = new URL(String(path), "http://localhost");
      if (url.pathname === "/api/agents") return Response.json([]);
      return new Response("{}", { status: 404 });
    },
    { preconnect: originalFetch.preconnect },
  ) as typeof fetch;
});

const google = (model: string): ProviderView => ({
  id: "google",
  tag: "free",
  enabled: true,
  baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
  model,
  keySaved: true,
  needsKey: true,
  cloud: true,
  forMembers: true,
  forAssistants: true,
  blocked: null,
  addressFixed: true,
  useFor: null,
});

function draw(model: string, language: "it" | "en") {
  const reading: EnginesReading = {
    reason: null,
    engines: [],
    providers: [google(model)],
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

test("a Live model shows the transcript note, in Italian and in English", () => {
  const view = draw("gemini-3.8-live", "it");
  const note = CATALOGS.it?.["engines.providers.liveNote"] ?? "";
  expect(within(view.container).getByText(note)).toBeTruthy();
  cleanup();
  const english = draw("gemini-3.8-live", "en");
  expect(
    within(english.container).getByText(SOURCE["engines.providers.liveNote"]),
  ).toBeTruthy();
});

test("a Flash model shows no Live note", () => {
  const view = draw("gemini-3.1-flash-lite", "en");
  expect(
    within(view.container).queryByText(SOURCE["engines.providers.liveNote"]),
  ).toBeNull();
});

test("the Live note has a text in all twelve languages", () => {
  for (const [language, catalog] of Object.entries(CATALOGS)) {
    const text = (catalog as unknown as Record<string, unknown>)[
      "engines.providers.liveNote"
    ];
    expect(
      typeof text === "string" ? text.trim().length : 0,
      language,
    ).toBeGreaterThan(10);
  }
});
