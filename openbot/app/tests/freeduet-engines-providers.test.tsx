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
import { useState } from "react";
import { EngineProviders } from "@/freeduet/engines-providers";
import {
  checkText,
  PROVIDER_ORDER,
  type ProviderId,
  type ProviderView,
  usersText,
} from "@/freeduet/engines-providers-text";
import type { EnginesReading } from "@/freeduet/engines-text";
import { settleReactWork } from "./settle-react-work";

/**
 * Admin → Engines, the provider cards (D109): three clicks (switch on, paste the key and Save, Test), what each card says
 * about members and about data leaving the computer, a paid or trial card that cannot be switched on, and a key that is
 * never drawn back. The server is a small stand-in that keeps the cards the way the real one answers.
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

const KEY = "gsk_CANARYkey0123456789abcdef";
const sent: { method: string; path: string; body: unknown }[] = [];
let cards: ProviderView[];
let usageEngines: unknown[] = [];
let testAnswer: { ok: boolean; code: string };
let freeAnswer: { models: string[]; source: string };
const freeCalls: { method: string; path: string }[] = [];

const PAID_IDS = [
  "anthropic-api",
  "kimi-api",
  "mistral-api",
  "anonrouter",
  "xai",
  "openai-api",
  "zai-paid",
  "google-paid",
];

function card(id: ProviderId, over: Partial<ProviderView> = {}): ProviderView {
  const local = id === "ollama" || id === "llamacpp" || id === "lmstudio";
  return {
    id,
    tag: local
      ? "local"
      : id === "cerebras"
        ? "trial"
        : PAID_IDS.includes(id)
          ? "paid"
          : id === "freellmapi"
            ? "router"
            : "free",
    enabled: false,
    baseUrl: local
      ? "http://host.docker.internal:11434/v1"
      : id === "freellmapi"
        ? ""
        : `https://api.${id}.test/v1`,
    model: "",
    keySaved: false,
    needsKey: !local,
    cloud: !local,
    forMembers:
      id === "ollama" ||
      id === "openrouter" ||
      id === "freellmapi" ||
      id === "kilo" ||
      id === "zai",
    forAssistants: id !== "cerebras" && !PAID_IDS.includes(id),
    blocked:
      id === "cerebras"
        ? "trial_needs_card"
        : PAID_IDS.includes(id)
          ? "paid"
          : null,
    addressFixed: id === "openrouter" || id === "groq",
    useFor:
      id === "openrouter" || id === "freellmapi"
        ? { available: ["freeduet", "inbox", "concierge", "chef"], chosen: [] }
        : null,
    ...over,
  };
}

function reading(over: Partial<EnginesReading> = {}): EnginesReading {
  return {
    reason: null,
    engines: [],
    providers: cards,
    canChange: true,
    cannotChange: null,
    ...over,
  };
}

beforeEach(() => {
  sent.length = 0;
  usageEngines = [];
  freeCalls.length = 0;
  cards = PROVIDER_ORDER.map((id) => card(id));
  testAnswer = { ok: true, code: "ok" };
  freeAnswer = {
    models: ["openrouter/free", "a/tools-one:free", "b/tools-two:free"],
    source: "live",
  };
  global.fetch = Object.assign(
    async (path: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = new URL(String(path), "http://localhost");
      const method = init?.method ?? "GET";
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (url.pathname === "/api/agents") return Response.json([]); // the names of the members
      if (url.pathname === "/api/freeduet/engines/usage")
        return Response.json({
          reason: null,
          timezone: "UTC",
          windowDays: 7,
          rows: [],
          engines: usageEngines,
          problem: false,
        }); // D286: today's use shown on each card; a read, kept out of `sent`
      if (url.pathname.endsWith("/free-models")) {
        freeCalls.push({ method, path: url.pathname });
        return Response.json(freeAnswer); // read when the card is drawn: kept apart so the cases below read `sent` from the click
      }
      sent.push({ method, path: url.pathname, body });
      const id = url.pathname.split("/")[5] as ProviderId;
      const target = cards.find((entry) => entry.id === id);
      const json = (value: unknown) => Response.json(value);
      if (url.pathname.endsWith("/key") && method === "PUT") {
        if (target) target.keySaved = true;
        return json({ keySaved: true });
      }
      if (url.pathname.endsWith("/key") && method === "DELETE") {
        if (target) Object.assign(target, { keySaved: false, enabled: false });
        return json({ keySaved: false });
      }
      if (url.pathname.endsWith("/models"))
        return json({
          ok: true,
          code: "ok",
          models: ["m-one", "m-two"],
          ...(id === "ollama"
            ? { address: "http://host.docker.internal:11435/v1" }
            : {}),
        });
      if (url.pathname.endsWith("/test")) return json(testAnswer);
      if (target && method === "PUT") {
        if (Array.isArray(body.members) && target.useFor)
          target.useFor = { ...target.useFor, chosen: body.members };
        Object.assign(target, {
          ...(typeof body.enabled === "boolean"
            ? { enabled: body.enabled }
            : {}),
          ...(body.model ? { model: body.model } : {}),
          ...(body.baseUrl ? { baseUrl: body.baseUrl } : {}),
        });
        return json({ provider: target });
      }
      return new Response("{}", { status: 404 });
    },
    { preconnect: originalFetch.preconnect },
  ) as typeof fetch;
});

function Harness({ extra }: { extra?: Partial<EnginesReading> }) {
  const [value, setValue] = useState(() => reading(extra));
  return (
    <EngineProviders
      onChanged={() =>
        setValue(
          reading({
            ...extra,
            providers: cards.map((entry) => ({ ...entry })),
          }),
        )
      }
      reading={value}
    />
  );
}

function draw(extra?: Partial<EnginesReading>) {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <Harness extra={extra} />
    </QueryClientProvider>,
  );
}

const cardOf = (view: ReturnType<typeof draw>, name: string) => {
  const heading = view.getByRole("heading", { level: 3, name });
  return within(heading.closest("[data-slot=provider]") as HTMLElement);
};

test("every provider is a card with its tag, in the order of the design", () => {
  const view = draw();
  const names = view
    .getAllByRole("heading", { level: 3 })
    .map((node) => node.textContent);
  expect(names).toEqual([
    "Ollama",
    "llama.cpp server",
    "LM Studio",
    "FreeLLMAPI (router on your computer)",
    "Groq",
    "Google AI Studio",
    "Kilo Gateway",
    "AnonRouter",
    "Z.ai (GLM)",
    "Mistral",
    "OpenRouter",
    "Cloudflare Workers AI",
    "Cerebras",
    "Anthropic API",
    "Kimi (Moonshot)",
    "Mistral (paid models)",
    "Grok (xAI)",
    "OpenAI API",
    "Z.ai (paid models)",
    "Google AI (paid)",
  ]);
  expect(cardOf(view, "Ollama").getByText("Local")).toBeTruthy();
  expect(cardOf(view, "Groq").getByText("Free with limits")).toBeTruthy();
  expect(
    cardOf(view, "Cerebras").getByText("Trial, needs a card"),
  ).toBeTruthy();
  expect(cardOf(view, "Anthropic API").getByText("Paid")).toBeTruthy();
  // D286: the paid-credit cards are shown, each with its own name and the one word Paid.
  for (const name of [
    "Grok (xAI)",
    "OpenAI API",
    "Z.ai (paid models)",
    "Google AI (paid)",
  ])
    expect(cardOf(view, name).getByText("Paid")).toBeTruthy();
});

test("a cloud card warns that data leaves the computer, a local one does not, and each says who can use it", () => {
  const view = draw();
  expect(
    cardOf(view, "Groq").getByText(
      "Data sent to this service leaves your computer.",
    ),
  ).toBeTruthy();
  expect(
    cardOf(view, "Ollama").queryByText(
      "Data sent to this service leaves your computer.",
    ),
  ).toBeNull();
  expect(cardOf(view, "Groq").getByText(/For members: not yet\./)).toBeTruthy();
  expect(cardOf(view, "Ollama").getByText(/For members: yes/)).toBeTruthy();
  expect(cardOf(view, "OpenRouter").getByText(/For members: yes/)).toBeTruthy();
  expect(usersText(card("lmstudio"))).toMatch(/For members: not yet/);
});

test("a free cloud card says that free is FreeDuet's label and that some providers bill", () => {
  const view = draw();
  expect(
    cardOf(view, "Google AI Studio").getByText(
      /FreeDuet's label.*Google, for one.*bill/,
    ),
  ).toBeTruthy();
  expect(cardOf(view, "Ollama").queryByText(/FreeDuet's label/)).toBeNull();
});

test("D273: only the Google AI Studio card says that on the free tier Google may use and read what is sent, and not in the EEA, Switzerland and the UK", () => {
  const view = draw();
  const note =
    /On Google.s free tier, Google may use what is sent to improve its products, and people may read it\..*EEA, Switzerland and the UK/;
  expect(cardOf(view, "Google AI Studio").getByText(note)).toBeTruthy();
  expect(cardOf(view, "Groq").queryByText(note)).toBeNull();
  expect(cardOf(view, "OpenRouter").queryByText(note)).toBeNull();
});

test("D273 phase 2: Kilo Gateway and Z.ai carry their own data note and only theirs, and AnonRouter says it costs money and cannot be switched on", () => {
  const view = draw();
  const kilo =
    /Kilo.s free models may run on providers that log what they receive.*do not choose a member whose work is private/;
  const zai =
    /Z\.ai.s servers are in China\..*has not yet checked Z\.ai.s data terms/;
  expect(cardOf(view, "Kilo Gateway").getByText(kilo)).toBeTruthy();
  expect(cardOf(view, "Kilo Gateway").queryByText(zai)).toBeNull();
  expect(cardOf(view, "Z.ai (GLM)").getByText(zai)).toBeTruthy();
  expect(cardOf(view, "Z.ai (GLM)").queryByText(kilo)).toBeNull();
  expect(cardOf(view, "Groq").queryByText(kilo)).toBeNull();
  expect(cardOf(view, "AnonRouter").getByText(/It costs money/)).toBeTruthy();
  expect(cardOf(view, "AnonRouter").getByText("Paid")).toBeTruthy();
});

test("a free cloud engine a member can run on is used by nobody until members are ticked, and mail and bookings say so", async () => {
  cards = cards.map((entry) =>
    entry.id === "openrouter"
      ? { ...entry, enabled: true, keySaved: true, model: "openrouter/free" }
      : entry,
  );
  const user = userEvent.setup({ document });
  const view = draw();
  const one = cardOf(view, "OpenRouter");
  expect(one.getByText(/No member uses it yet/)).toBeTruthy();
  for (const box of one.getAllByRole("checkbox"))
    expect((box as HTMLInputElement).checked).toBe(false);
  await user.click(one.getByLabelText("inbox"));
  await waitFor(() => one.getByText("Sends your mail to this service."));
  expect(sent.at(-1)).toMatchObject({
    method: "PUT",
    body: { members: ["inbox"] },
  });
  await user.click(one.getByLabelText("concierge"));
  await waitFor(() => one.getByText("Sends your bookings to this service."));
  expect(sent.at(-1)?.body).toEqual({ members: ["inbox", "concierge"] });
  expect(one.queryByText("Sends your mail to this service.")).toBeTruthy();
  await user.click(one.getByLabelText("inbox"));
  await waitFor(() =>
    expect(one.queryByText("Sends your mail to this service.")).toBeNull(),
  );
  // No other card has the choice: a local engine joins everyone, an OpenAI-format-only engine joins nobody.
  expect(cardOf(view, "Ollama").queryByText("Use for")).toBeNull();
  expect(cardOf(view, "Groq").queryByText("Use for")).toBeNull();
});

test("a paid card and a trial card cannot be switched on and say why, with no field to fill", () => {
  const view = draw();
  for (const [name, why] of [
    ["Anthropic API", /cannot yet stop a paid engine at a monthly cap/],
    ["Grok (xAI)", /cannot yet stop a paid engine at a monthly cap/],
    ["OpenAI API", /cannot yet stop a paid engine at a monthly cap/],
    ["Z.ai (paid models)", /cannot yet stop a paid engine at a monthly cap/],
    ["Google AI (paid)", /cannot yet stop a paid engine at a monthly cap/],
    ["Cerebras", /needs a card, so FreeDuet does not offer it as free/],
  ] as const) {
    const one = cardOf(view, name);
    expect(one.queryByRole("switch")).toBeNull();
    expect(one.getByText(why)).toBeTruthy();
    expect(one.queryByRole("textbox")).toBeNull();
    expect(one.queryByRole("button")).toBeNull();
    expect(
      one.queryByText("Data sent to this service leaves your computer."),
    ).toBeNull();
  }
});

test("two clicks: Turn on, paste the key and Save (Save also tests); then one Test", async () => {
  const user = userEvent.setup({ document });
  const view = draw();
  const groq = cardOf(view, "Groq");

  await user.click(groq.getByRole("button", { name: "Turn on" }));
  expect(sent).toHaveLength(0); // nothing is sent while the key is missing

  await user.type(groq.getByLabelText("Key"), KEY);
  await user.click(groq.getByRole("button", { name: "Save" }));
  await waitFor(() => groq.getByText("It answered. It works."));
  expect(
    sent.map((call) => `${call.method} ${call.path.split("/providers/")[1]}`),
  ).toEqual(["PUT groq/key", "PUT groq", "POST groq/test"]);
  expect(sent[0]?.body).toEqual({ key: KEY });
  expect(sent[1]?.body).toMatchObject({
    enabled: true,
    model: "llama-3.1-8b-instant",
  });
  expect(groq.getByText("On")).toBeTruthy();

  // The key is never drawn back: no field holds it, and no text says it.
  expect(view.container.textContent).not.toContain(KEY);
  expect(
    Array.from(view.container.querySelectorAll("input")).some(
      (input) => input.value === KEY,
    ),
  ).toBe(false);
  expect(groq.queryByLabelText("Key")).toBeNull();

  // The one main button of a card that is on is Test.
  sent.length = 0;
  await user.click(groq.getByRole("button", { name: "Test" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ method: "POST" });
});

test("Test says why it failed in words and never shows a key", async () => {
  cards = cards.map((entry) =>
    entry.id === "groq"
      ? { ...entry, enabled: true, keySaved: true, model: "m" }
      : entry,
  );
  testAnswer = { ok: false, code: "key_rejected" };
  const user = userEvent.setup({ document });
  const view = draw();
  await user.click(cardOf(view, "Groq").getByRole("button", { name: "Test" }));
  await waitFor(() => cardOf(view, "Groq").getByText(/key was not accepted/));
  expect(view.container.textContent).not.toContain(KEY);
  for (const code of [
    "ok",
    "key_rejected",
    "model_missing",
    "rate_limited",
    "unreachable",
    "401",
  ]) {
    expect(checkText(code)).not.toMatch(/\d{3}/); // no upstream number is ever said
  }
  expect(checkText("anything else")).toBe(checkText("unreachable"));
});

test("a local card with no key is switched on by choosing a model and saving", async () => {
  const user = userEvent.setup({ document });
  const view = draw();
  const ollama = cardOf(view, "Ollama");
  expect(ollama.queryByLabelText("Key")).toBeNull();
  await user.click(ollama.getByRole("button", { name: "Turn on" }));
  expect(
    ollama.getByText("Not on yet. Choose a model and press Save settings."),
  ).toBeTruthy();
  await user.type(ollama.getByLabelText("Model"), "qwen2.5:7b");
  await user.click(ollama.getByRole("button", { name: "Save settings" }));
  await waitFor(() =>
    expect(cards.find((entry) => entry.id === "ollama")?.enabled).toBe(true),
  );
  expect(sent.at(-1)?.body).toMatchObject({
    enabled: true,
    model: "qwen2.5:7b",
  });
});

test("Load list fills the model box with what the provider lists", async () => {
  cards = cards.map((entry) =>
    entry.id === "groq" ? { ...entry, keySaved: true } : entry,
  );
  const user = userEvent.setup({ document });
  const view = draw();
  await user.click(
    cardOf(view, "Groq").getByRole("button", { name: "Load list" }),
  );
  await waitFor(() =>
    cardOf(view, "Groq").getByText("2 models loaded. Pick one in the box."),
  );
  const options = Array.from(
    view.container.querySelectorAll("datalist option"),
  ).map((node) => node.getAttribute("value"));
  expect(options).toEqual(["m-one", "m-two"]);
});

test("D377: Load list on the Ollama card puts the address that answered into the box, so Save writes it", async () => {
  const user = userEvent.setup({ document });
  const view = draw();
  const ollama = cardOf(view, "Ollama");
  await user.click(ollama.getByRole("button", { name: "Turn on" }));
  await user.click(ollama.getByRole("button", { name: "Load list" }));
  await waitFor(() =>
    expect(
      (ollama.getByLabelText("Server address") as HTMLInputElement).value,
    ).toBe("http://host.docker.internal:11435/v1"),
  );
  await user.type(ollama.getByLabelText("Model"), "m-one");
  await user.click(ollama.getByRole("button", { name: "Save settings" }));
  await waitFor(() =>
    expect(sent.at(-1)?.body).toMatchObject({
      baseUrl: "http://host.docker.internal:11435/v1",
    }),
  );
});

test("Remove deletes the key and the card goes off", async () => {
  cards = cards.map((entry) =>
    entry.id === "groq"
      ? { ...entry, enabled: true, keySaved: true, model: "m" }
      : entry,
  );
  const user = userEvent.setup({ document });
  const view = draw();
  const groq = cardOf(view, "Groq");
  await user.click(groq.getByRole("button", { name: "Remove" }));
  await waitFor(() => groq.getByText("Key removed. The engine is off."));
  expect(sent[0]).toMatchObject({ method: "DELETE" });
  expect(groq.getByText("Needs a key")).toBeTruthy();
  expect(groq.getByRole("button", { name: "Turn on" })).toBeTruthy();
});

test("a page that may not change anything disables every control and says why", () => {
  const view = draw({ canChange: false, cannotChange: "not_at_the_computer" });
  expect(
    (
      cardOf(view, "Groq").getByRole("button", {
        name: "Turn on",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(
    (
      cardOf(view, "Groq").getByRole("button", {
        name: "Load list",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(view.getByText(/Change these on the computer/)).toBeTruthy();
});

test("with an engines file of the person's own the cards only show it", () => {
  const view = draw({ providersLocked: "file_is_yours" });
  expect(view.getByText(/engines file of your own/)).toBeTruthy();
  expect(
    (
      cardOf(view, "Groq").getByRole("button", {
        name: "Turn on",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
});

test("a server with no cards leaves the section out", () => {
  const view = draw({ providers: [] });
  expect(view.queryByText("Add an engine")).toBeNull();
});

// ── D116: a model choice on the OpenRouter card ──────────────────────────────────────────────────

test("the OpenRouter card chooses its model from a list, keeps the free router, and says the free models change", async () => {
  cards = cards.map((entry) =>
    entry.id === "openrouter"
      ? { ...entry, enabled: true, keySaved: true, model: "openrouter/free" }
      : entry,
  );
  const user = userEvent.setup({ document });
  const view = draw();
  const one = cardOf(view, "OpenRouter");
  const select = (await waitFor(() => {
    const found = one.getByLabelText("Model") as HTMLSelectElement;
    expect(found.options.length).toBe(3);
    return found;
  })) as HTMLSelectElement;
  expect(select.tagName).toBe("SELECT");
  expect([...select.options].map((option) => option.value)).toEqual([
    "openrouter/free",
    "a/tools-one:free",
    "b/tools-two:free",
  ]);
  expect(select.value).toBe("openrouter/free");
  expect(
    one.getByText("Free models change often and may keep what you send."),
  ).toBeTruthy();
  expect(one.queryByText("Load list")).toBeNull(); // the public list needs no key and no button
  expect(freeCalls).toEqual([
    {
      method: "POST",
      path: "/api/freeduet/engines/providers/openrouter/free-models",
    },
  ]);
  await user.selectOptions(select, "a/tools-one:free");
  await user.click(one.getByRole("button", { name: "Save settings" }));
  await waitFor(() =>
    expect(sent.at(-1)).toMatchObject({
      method: "PUT",
      body: { enabled: true, model: "a/tools-one:free" },
    }),
  );
});

test("when OpenRouter cannot be reached the card offers the free router and says so", async () => {
  freeAnswer = { models: ["openrouter/free"], source: "fallback" };
  const view = draw();
  const one = cardOf(view, "OpenRouter");
  await waitFor(() => one.getByText(/Could not reach OpenRouter just now/));
  expect(
    (one.getByLabelText("Model") as HTMLSelectElement).options.length,
  ).toBe(1);
});

test("a model the file already holds stays choosable and no other card gets a list", async () => {
  cards = cards.map((entry) =>
    entry.id === "openrouter"
      ? { ...entry, enabled: true, keySaved: true, model: "old/kept:free" }
      : entry,
  );
  const view = draw();
  const select = (await waitFor(() =>
    cardOf(view, "OpenRouter").getByLabelText("Model"),
  )) as HTMLSelectElement;
  expect(select.value).toBe("old/kept:free");
  expect(cardOf(view, "Groq").getByLabelText("Model").tagName).toBe("INPUT");
  expect(freeCalls).toHaveLength(1);
});

test("the FreeLLMAPI card is an advanced option with the data warning, no address by default and no member ticked", () => {
  const view = draw();
  const router = cardOf(view, "FreeLLMAPI (router on your computer)");
  expect(router.getByText("Advanced: your own router")).toBeTruthy();
  expect(router.getByText(/not a recommended default/)).toBeTruthy();
  expect(router.getByText(/personal experimentation only/)).toBeTruthy();
  expect(router.getByText(/passes them on to the free providers/)).toBeTruthy();
  expect(router.getByText(/They leave your computer/)).toBeTruthy();
  expect(
    router.getByText(/Its own default port, 3001, is FreeDuet's/),
  ).toBeTruthy();
  expect(router.getByText(/A public host is refused/)).toBeTruthy();
  expect(
    router.queryByText("Data sent to this service leaves your computer."),
  ).toBeNull();
  const address = router.getByLabelText("Server address") as HTMLInputElement;
  expect(address.value).toBe("");
  expect(address.placeholder).toBe("http://localhost:3002/v1");
  expect(router.getByText("Needs a key")).toBeTruthy();
  expect(router.getByRole("button", { name: "Turn on" })).toBeTruthy();
  expect(router.queryByText("Use for")).toBeNull(); // off: no member list yet
});

test("the FreeLLMAPI card, switched on, offers Use for with nobody ticked, and its key is never drawn back", async () => {
  cards = cards.map((entry) =>
    entry.id === "freellmapi"
      ? {
          ...entry,
          enabled: true,
          keySaved: true,
          baseUrl: "http://localhost:3002/v1",
          model: "auto",
        }
      : entry,
  );
  const view = draw();
  const router = cardOf(view, "FreeLLMAPI (router on your computer)");
  expect(router.getByText("Use for")).toBeTruthy();
  expect(router.getByText(/No member uses it yet/)).toBeTruthy();
  expect(
    router
      .getAllByRole("checkbox")
      .every((box) => !(box as HTMLInputElement).checked),
  ).toBe(true);
  expect(router.getByText("Key saved. It is never shown again.")).toBeTruthy();
  expect(view.container.innerHTML).not.toContain("freellmapi-");
});

test("the FreeLLMAPI card suggests the model auto and saves address, model and token without echoing the token", async () => {
  const user = userEvent.setup({ document });
  const view = draw();
  const router = cardOf(view, "FreeLLMAPI (router on your computer)");
  expect((router.getByLabelText("Model") as HTMLInputElement).value).toBe(
    "auto",
  );
  await user.type(
    router.getByLabelText("Server address"),
    "http://localhost:3002/v1",
  );
  await user.click(router.getByRole("button", { name: "Turn on" }));
  await user.type(
    router.getByLabelText("Key"),
    "freellmapi-CANARYtoken0123456789",
  );
  await user.click(router.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(
      sent.some(
        (call) =>
          call.path.endsWith("/freellmapi") &&
          (call.body as { enabled?: boolean })?.enabled === true,
      ),
    ).toBe(true),
  );
  const put = sent.find((call) => call.path.endsWith("/freellmapi")) as {
    body: Record<string, unknown>;
  };
  expect(put.body).toMatchObject({
    enabled: true,
    baseUrl: "http://localhost:3002/v1",
    model: "auto",
  });
  expect(view.container.innerHTML).not.toContain("CANARYtoken");
});

test("D286: each card shows today's use in one line, summed from the usage reading, and 'Nothing today' when there is none", async () => {
  const counts = (input: number, output: number) => ({
    turns: 1,
    reportedTurns: 1,
    inputTokens: input,
    outputTokens: output,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    seconds: 1,
  });
  usageEngines = [
    {
      member: null,
      engine: "groq-assist",
      class: "free_cloud",
      today: counts(1200, 300),
      week: counts(1200, 300),
    },
    {
      // The paid Google card never takes the free card's use: only its own ids count.
      member: null,
      engine: "google-paid-assist",
      class: "metered",
      today: counts(5, 5),
      week: counts(5, 5),
    },
  ];
  const view = draw();
  await waitFor(() =>
    expect(cardOf(view, "Groq").getByTestId("provider-today").textContent).toBe(
      "1,500 today",
    ),
  );
  expect(
    cardOf(view, "Google AI Studio").getByTestId("provider-today").textContent,
  ).toBe("Nothing today");
});
