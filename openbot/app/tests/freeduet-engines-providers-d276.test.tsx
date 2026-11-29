import { readFileSync } from "node:fs";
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
import { cleanup, render, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EngineProviders } from "@/freeduet/engines-providers";
import {
  checkText,
  type ProviderView,
  refusalText,
} from "@/freeduet/engines-providers-text";
import type { EnginesReading } from "@/freeduet/engines-text";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { createTranslator } from "@/freeduet/i18n/translate";
import { settleReactWork } from "./settle-react-work";

/**
 * D276: a busy provider is said in the person's language, and so is every refusal the card gets (the server's English sentence is
 * never drawn). The server is a stand-in that answers the way engines-routes.ts does.
 */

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

const google: ProviderView = {
  id: "google",
  tag: "free",
  enabled: true,
  baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
  model: "gemini-3.1-flash-lite",
  keySaved: true,
  needsKey: true,
  cloud: true,
  forMembers: true,
  forAssistants: true,
  blocked: null,
  addressFixed: true,
  useFor: null,
};
const reading: EnginesReading = {
  reason: null,
  engines: [],
  providers: [google],
  canChange: true,
  cannotChange: null,
};

let testReply: Response;
let changeReply: Response;

beforeEach(() => {
  global.fetch = Object.assign(
    async (path: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = new URL(String(path), "http://localhost");
      if (url.pathname === "/api/agents") return Response.json([]);
      if (url.pathname.endsWith("/test")) return testReply.clone();
      if (init?.method === "PUT") return changeReply.clone();
      return new Response("{}", { status: 404 });
    },
    { preconnect: originalFetch.preconnect },
  ) as typeof fetch;
});

function draw(language: "it" | "en") {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <AppLanguageValue language={language}>
        <EngineProviders onChanged={() => {}} reading={reading} />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

const card = (view: ReturnType<typeof draw>) =>
  within(
    view
      .getByRole("heading", { level: 3, name: "Google AI Studio" })
      .closest("[data-slot=provider]") as HTMLElement,
  );

test("Test on an overloaded provider says so, in Italian and in English", async () => {
  testReply = Response.json({ ok: false, code: "busy" });
  const user = userEvent.setup({ document });
  const view = draw("it");
  await user.click(card(view).getByRole("button", { name: "Prova" }));
  await waitFor(() =>
    card(view).getByText(
      "Il provider è sovraccarico in questo momento: riprova più tardi, oppure scegli un modello più leggero.",
    ),
  );
  expect(checkText("busy")).toBe(
    "The provider is overloaded right now: try again later, or pick a lighter model.",
  );
});

test("a refusal reaches the card as its code, in Italian, and the server's English sentence is not drawn", async () => {
  changeReply = Response.json(
    {
      error:
        "Only a Flash model (for example gemini-3.8-flash) has a free tier at Google AI Studio. Nothing was changed.",
      code: "model_not_flash",
    },
    { status: 400 },
  );
  const user = userEvent.setup({ document });
  const view = draw("it");
  const model = card(view).getByLabelText("Modello");
  await user.clear(model);
  await user.type(model, "gemini-3.8-live");
  await user.click(
    card(view).getByRole("button", { name: "Salva le impostazioni" }),
  );
  await waitFor(() =>
    card(view).getByText(
      "Solo un modello Flash (per esempio gemini-3.8-flash) ha un livello gratuito su Google AI Studio. Non è cambiato nulla.",
    ),
  );
  expect(view.container.textContent).not.toContain("Nothing was changed");
});

test("every refusal word the server can send has a text in every language, never empty", () => {
  const source = readFileSync(
    new URL("../../server/src/freeduet/engines-routes.ts", import.meta.url),
    "utf8",
  );
  const block = source.slice(
    source.indexOf("export const PANEL_SENTENCES"),
    source.indexOf("/** D115: the two ways an order"),
  );
  const words = [...block.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]);
  expect(words.length).toBeGreaterThan(20);
  // The member-order and Claude-choice words belong to the per-member chain, not to a provider card.
  const memberOnly = [
    "unknown_member",
    "order_shape",
    "order_not_permutation",
    "order_needs_confirmation",
    "claude_choice_invalid",
  ];
  for (const word of words.filter((w) => !memberOnly.includes(w))) {
    expect(refusalText(word)).not.toBeNull();
    for (const code of Object.keys(CATALOGS) as (keyof typeof CATALOGS)[]) {
      const t = createTranslator(SOURCE, CATALOGS, code);
      expect((refusalText(word, t) ?? "").trim().length).toBeGreaterThan(0);
    }
  }
  expect(refusalText("something_new")).toBeNull();
  expect(refusalText("constructor")).toBeNull();
  for (const code of Object.keys(CATALOGS) as (keyof typeof CATALOGS)[]) {
    const t = createTranslator(SOURCE, CATALOGS, code);
    expect(checkText("busy", t).trim().length).toBeGreaterThan(0);
  }
});
