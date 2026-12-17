import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { SIGN_IN_COMMAND } from "@/freeduet/claude-connect";
import { ClaudeConnectCard } from "@/freeduet/claude-connect-card";
import { countLabel, ollamaLook, TILES } from "@/freeduet/connect-tiles";
import { ConnectYourAiBody } from "@/freeduet/connect-your-ai";
import type {
  ProviderId,
  ProviderView,
} from "@/freeduet/engines-providers-text";
import type { EnginesReading } from "@/freeduet/engines-text";
import { englishT } from "@/freeduet/i18n/provider";
import { SETTINGS_HOME_GROUPS } from "@/freeduet/settings-home";
import { settleReactWork } from "./settle-react-work";

/**
 * "Connect your AI", phase 1 (D285): the seven tiles, the steps of each, and what the page writes. The server is a small stand-in
 * that answers the Engines page's own routes the way the real one does. A key is built at run time, never written as a literal.
 */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

const KEY = ["canary", "key", String(Date.now()), "abcdef0123"].join("-");
const sent: { method: string; path: string; body: unknown }[] = [];
let ollamaAnswer: { status: number; body: unknown };
let testAnswer: { ok: boolean; code: string };
let capabilities: Record<string, unknown>;
let claudeCheck: { status: number; body: unknown };

function card(id: ProviderId, over: Partial<ProviderView> = {}): ProviderView {
  const local = id === "ollama";
  return {
    id,
    tag: local ? "local" : "free",
    enabled: false,
    baseUrl: local
      ? "http://host.docker.internal:11434/v1"
      : `https://api.${id}.test/v1`,
    model: "",
    keySaved: false,
    needsKey: !local,
    cloud: !local,
    forMembers: true,
    forAssistants: true,
    blocked: null,
    addressFixed: !local,
    useFor: null,
    ...over,
  };
}

function reading(over: Partial<EnginesReading> = {}): EnginesReading {
  return {
    reason: null,
    engines: [],
    providers: [
      card("ollama"),
      card("google"),
      card("zai"),
      card("openrouter"),
      card("anthropic-api", {
        tag: "paid",
        blocked: "paid",
        cloud: true,
        forMembers: false,
      }),
    ],
    providersLocked: null,
    canChange: true,
    cannotChange: null,
    ...over,
  };
}

beforeEach(() => {
  sent.length = 0;
  ollamaAnswer = {
    status: 200,
    body: { ok: false, code: "unreachable", models: [] },
  };
  testAnswer = { ok: true, code: "ok" };
  capabilities = {};
  claudeCheck = {
    status: 200,
    body: { reason: null, installed: true, signedIn: true },
  };
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (path.endsWith("/api/capabilities")) return Response.json(capabilities);
    sent.push({ method, path, body });
    if (path.endsWith("/providers/ollama/models"))
      return Response.json(ollamaAnswer.body, { status: ollamaAnswer.status });
    if (path.endsWith("/test")) return Response.json(testAnswer);
    if (path.endsWith("/engines/claude/check"))
      return Response.json(claudeCheck.body, { status: claudeCheck.status });
    return Response.json({ ok: true });
  }) as typeof fetch;
});

/** The page over a reading it keeps itself: pressing Save changes what the next draw shows, as the real refetch does. */
function Page({ first }: { first: EnginesReading }) {
  const [now, setNow] = useState(first);
  return (
    <ConnectYourAiBody
      onChanged={() => {
        setNow((before) => ({
          ...before,
          providers: before.providers?.map((one) =>
            sent.some(
              (call) =>
                call.method === "PUT" &&
                call.path.endsWith(`/providers/${one.id}/key`),
            )
              ? { ...one, keySaved: true, enabled: true, model: "m" }
              : one,
          ),
        }));
      }}
      reading={now}
    />
  );
}

function draw(first: EnginesReading) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <QueryClientProvider client={client}>
          <Page first={first} />
        </QueryClientProvider>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterProvider router={router as never} />);
}

async function pick(view: ReturnType<typeof draw>, id: string) {
  const tile = (await view.findAllByRole("button")).find(
    (button) => button.getAttribute("data-tile") === id,
  ) as HTMLElement;
  await userEvent.click(tile);
  return view.getByTestId("connect-chosen");
}

describe("the seven tiles", () => {
  test("each has a name, a tag, a line and a click count; the counts are the real ones", async () => {
    const view = draw(reading());
    await view.findByTestId("connect-your-ai");
    const tiles = [...view.container.querySelectorAll(".fdc-tile")];
    expect(tiles.map((tile) => tile.getAttribute("data-tile"))).toEqual([
      "claude",
      "chatgpt",
      "gemini",
      "grok",
      "glm",
      "free",
      "look",
    ]);
    const words = (id: string) =>
      view.container.querySelector(`[data-tile="${id}"]`)?.textContent ?? "";
    expect(words("claude")).toContain("Plan");
    // Claude is still Claude's own sign-in in a terminal: four clicks and a terminal, never "no paste".
    expect(words("claude")).toContain("4 clicks + a terminal");
    expect(words("chatgpt")).toContain("Not available yet");
    expect(words("gemini")).toContain("3 clicks + 1 paste");
    expect(words("grok")).toContain("On the Engines page");
    expect(words("grok")).not.toContain("Not available yet");
    expect(words("glm")).toContain("2 clicks + 1 paste");
    expect(words("free")).toContain("Free");
    expect(words("free")).toContain("2 clicks");
    expect(words("look")).toContain("Try");
    // D286: "Look around first" is not built, so its count line says it comes next, not "1 click".
    expect(words("look")).toContain("Not available yet");
  });

  test("the counts come from one table", () => {
    expect(TILES.map((tile) => countLabel(tile.count, englishT))).toEqual([
      "4 clicks + a terminal",
      "Not available yet",
      "3 clicks + 1 paste",
      "On the Engines page",
      "2 clicks + 1 paste",
      "2 clicks",
      "Not available yet",
    ]);
  });
});

describe("a tile with no flow built says so and offers nothing to press", () => {
  for (const id of ["chatgpt", "grok", "look"]) {
    test(id, async () => {
      const view = draw(reading());
      const chosen = await pick(view, id);
      expect(within(chosen).getByTestId("connect-soon")).toBeTruthy();
      expect(chosen.querySelectorAll("button, input").length).toBe(0);
      expect(sent.length).toBe(0);
    });
  }

  test("ChatGPT says plainly that no engine that runs a member exists, and stores nothing", async () => {
    const view = draw(reading());
    const chosen = await pick(view, "chatgpt");
    expect(chosen.textContent).toContain("not built yet");
    expect(chosen.textContent).toContain("nothing is stored");
  });

  test("ChatGPT says an OpenAI API key works as a paid card with a monthly cap", async () => {
    const view = draw(reading());
    const chosen = await pick(view, "chatgpt");
    expect(chosen.textContent).toContain("OpenAI API key");
    expect(chosen.textContent).toContain("paid card");
    expect(chosen.textContent).toContain("monthly cap");
  });

  test("Grok says it is a paid card with a monthly cap on the Engines page, and no longer says it cannot be stopped", async () => {
    const view = draw(reading());
    const chosen = await pick(view, "grok");
    expect(chosen.textContent).toContain("paid card");
    expect(chosen.textContent).toContain("monthly cap");
    expect(chosen.textContent).not.toContain("cannot yet stop");
    expect(chosen.textContent).not.toContain("light assistants only");
  });
});

describe("Gemini: a key in three clicks", () => {
  test("Save writes the key, then switches the free card on with its model; Test then checks it; the key is drawn nowhere", async () => {
    const view = draw(reading());
    const chosen = await pick(view, "gemini");
    expect(chosen.querySelectorAll("ol li").length).toBe(3);
    const link = chosen.querySelector("a.fdc-link") as HTMLAnchorElement;
    expect(link.href).toBe("https://aistudio.google.com/apikey");
    expect(link.target).toBe("_blank");
    expect(link.rel).toContain("noopener");
    const field = chosen.querySelector("input") as HTMLInputElement;
    expect(field.type).toBe("password");
    await userEvent.type(field, KEY);
    await userEvent.click(within(chosen).getByTestId("connect-save"));
    await waitFor(() =>
      expect(sent.map((call) => `${call.method} ${call.path}`)).toEqual([
        "PUT /api/freeduet/engines/providers/google/key",
        "PUT /api/freeduet/engines/providers/google",
      ]),
    );
    expect(sent[0].body).toEqual({ key: KEY });
    expect(sent[1].body).toEqual({
      enabled: true,
      baseUrl: "https://api.google.test/v1",
      model: "gemini-3.8-flash",
    });
    await within(chosen).findByText("Key saved. It is never shown again.");
    expect(view.container.innerHTML).not.toContain(KEY);
    await userEvent.click(await within(chosen).findByTestId("connect-test"));
    await within(chosen).findByTestId("connect-check");
    expect(within(chosen).getByTestId("connect-check").textContent).toBe(
      "It answered. It works.",
    );
    expect(sent.at(-1)?.path).toBe(
      "/api/freeduet/engines/providers/google/test",
    );
    // The key travelled in exactly one request.
    expect(
      sent.filter((call) => JSON.stringify(call.body ?? "").includes(KEY)),
    ).toHaveLength(1);
    expect(view.container.innerHTML).not.toContain(KEY);
  });
});

describe("GLM: two clicks, Save tests it", () => {
  test("Save writes the key, switches the card on and tests it; there is no separate Test button", async () => {
    const view = draw(reading());
    const chosen = await pick(view, "glm");
    expect(chosen.textContent).toContain("Coding Plan");
    await userEvent.type(chosen.querySelector("input") as HTMLElement, KEY);
    await userEvent.click(within(chosen).getByTestId("connect-save"));
    await waitFor(() => expect(sent.length).toBe(3));
    expect(sent.map((call) => `${call.method} ${call.path}`)).toEqual([
      "PUT /api/freeduet/engines/providers/zai/key",
      "PUT /api/freeduet/engines/providers/zai",
      "POST /api/freeduet/engines/providers/zai/test",
    ]);
    expect((sent[1].body as { model: string }).model).toBe("glm-4.7-flash");
    await within(chosen).findByTestId("connect-check");
    expect(within(chosen).queryByTestId("connect-test")).toBeNull();
  });

  test("a rejected key is said in one closed sentence, never in the provider's words", async () => {
    testAnswer = { ok: false, code: "key_rejected" };
    const view = draw(reading());
    const chosen = await pick(view, "glm");
    await userEvent.type(chosen.querySelector("input") as HTMLElement, KEY);
    await userEvent.click(within(chosen).getByTestId("connect-save"));
    const line = await within(chosen).findByTestId("connect-check");
    expect(line.textContent).toBe(
      englishT("engines.providers.check.key_rejected"),
    );
    expect(view.container.innerHTML).not.toContain(KEY);
  });
});

describe("I have none: start free", () => {
  test("Ollama found: one click turns it on with its first model", async () => {
    ollamaAnswer = {
      status: 200,
      body: { ok: true, code: "ok", models: ["llama3.2:3b", "qwen3:4b"] },
    };
    const view = draw(reading());
    const chosen = await pick(view, "free");
    await within(chosen).findByTestId("connect-ollama-found");
    // D387: the free-cloud notes belong to the cloud options, not to a found Ollama.
    expect(chosen.textContent).not.toContain("leaves your computer");
    expect(chosen.textContent).not.toContain("A free cloud model answers");
    expect(within(chosen).queryAllByTestId("connect-cloud-note")).toHaveLength(
      0,
    );
    expect(sent[0].path).toBe("/api/freeduet/engines/providers/ollama/models");
    await userEvent.click(within(chosen).getByTestId("connect-ollama-use"));
    await waitFor(() => expect(sent.length).toBe(2));
    expect(sent[1].method).toBe("PUT");
    expect(sent[1].path).toBe("/api/freeduet/engines/providers/ollama");
    expect(sent[1].body).toEqual({
      enabled: true,
      baseUrl: "http://host.docker.internal:11434/v1",
      model: "llama3.2:3b",
    });
    // Nothing paid is mentioned in anything written.
    expect(JSON.stringify(sent)).not.toContain("anthropic-api");
    expect(JSON.stringify(sent)).not.toContain("metered");
  });

  test("D377: Ollama found through the bridge: Use saves the address that answered", async () => {
    const bridge = "http://host.docker.internal:11435/v1";
    ollamaAnswer = {
      status: 200,
      body: { ok: true, code: "ok", models: ["qwen3:4b"], address: bridge },
    };
    const view = draw(reading());
    const chosen = await pick(view, "free");
    await within(chosen).findByTestId("connect-ollama-found");
    await userEvent.click(within(chosen).getByTestId("connect-ollama-use"));
    await waitFor(() => expect(sent.length).toBe(2));
    expect(sent[1].body).toEqual({
      enabled: true,
      baseUrl: bridge,
      model: "qwen3:4b",
    });
  });

  test("Ollama missing: the page says so and offers OpenRouter's free key, with the data warning and the no-paid note", async () => {
    const view = draw(reading());
    const chosen = await pick(view, "free");
    await within(chosen).findByTestId("connect-ollama-missing");
    expect(chosen.textContent).toContain("Nothing paid turns on by itself.");
    expect(chosen.textContent).toContain("leaves your computer");
    expect(within(chosen).queryAllByTestId("connect-cloud-note")).toHaveLength(
      2,
    );
    const links = [...chosen.querySelectorAll("a.fdc-link")].map(
      (a) => (a as HTMLAnchorElement).href,
    );
    expect(links).toContain("https://ollama.com/download");
    expect(links).toContain("https://openrouter.ai/keys");
    await userEvent.type(chosen.querySelector("input") as HTMLElement, KEY);
    await userEvent.click(within(chosen).getByTestId("connect-save"));
    await waitFor(() =>
      expect(sent.map((call) => `${call.method} ${call.path}`)).toContain(
        "POST /api/freeduet/engines/providers/openrouter/test",
      ),
    );
    const enable = sent.find(
      (call) =>
        call.method === "PUT" &&
        call.path === "/api/freeduet/engines/providers/openrouter",
    );
    expect(enable).toBeDefined();
    expect((enable?.body as { model: string } | undefined)?.model).toBe(
      "openrouter/free",
    );
    expect(view.container.innerHTML).not.toContain(KEY);
  });

  test("Ollama running with no model says what to run", async () => {
    ollamaAnswer = { status: 200, body: { ok: true, code: "ok", models: [] } };
    const view = draw(reading());
    const chosen = await pick(view, "free");
    await waitFor(() => expect(chosen.textContent).toContain("ollama pull"));
    expect(within(chosen).queryByTestId("connect-ollama-use")).toBeNull();
  });

  test("ollamaLook reads only a clear list as found", () => {
    expect(ollamaLook(200, { ok: true, models: ["a"] })).toEqual({
      state: "found",
      model: "a",
    });
    expect(ollamaLook(200, { ok: true, models: [] })).toEqual({
      state: "no_model",
    });
    for (const [status, body] of [
      [200, { ok: false, models: ["a"] }],
      [403, { ok: true, models: ["a"] }],
      [200, null],
      [200, "x"],
    ] as const)
      expect(ollamaLook(status, body)).toEqual({ state: "missing" });
  });
});

describe("Claude: today's way, with its real clicks", () => {
  test("shows the command to copy and Check again, and never says no paste", async () => {
    const view = draw(reading());
    const chosen = await pick(view, "claude");
    expect(within(chosen).getByTestId("connect-command").textContent).toBe(
      SIGN_IN_COMMAND,
    );
    expect(chosen.textContent).not.toContain("no code to paste");
    await userEvent.click(within(chosen).getByTestId("connect-claude-check"));
    await waitFor(() =>
      expect(chosen.textContent).toContain(
        englishT("connect.claude.connected"),
      ),
    );
    // D387: the settings page holds no message, so it never says to send one again.
    expect(chosen.textContent).not.toContain(
      englishT("claude.outcome.connected"),
    );
    expect(chosen.textContent).not.toContain("Send your message again");
    expect(sent.at(-1)?.path).toBe("/api/freeduet/engines/claude/check");
    // Plan sign-ins carry the terms sentence.
    expect(chosen.textContent).toContain("third-party apps");
  });

  test("on a hosted FreeDuet it says plan sign-in is not offered and has no button", async () => {
    capabilities = { deployment: "hosted" };
    const view = draw(reading());
    const chosen = await pick(view, "claude");
    await waitFor(() =>
      expect(chosen.textContent).toContain(englishT("claude.outcome.hosted")),
    );
    expect(within(chosen).queryByTestId("connect-claude-check")).toBeNull();
  });
});

describe("authority: a phone or a remote session sees the status and changes nothing", () => {
  test("with the Engines page's own block, every control is off and nothing is asked of the server", async () => {
    const view = draw(
      reading({ canChange: false, cannotChange: "not_at_the_computer" }),
    );
    await view.findByTestId("connect-readonly");
    for (const id of ["gemini", "glm", "free", "claude"]) {
      const chosen = await pick(view, id);
      for (const control of chosen.querySelectorAll("input, button"))
        expect((control as HTMLButtonElement).disabled).toBe(true);
    }
    expect(sent.length).toBe(0);
  });

  test("an engines file of the person's own is shown, not changed", async () => {
    const view = draw(reading({ providersLocked: "file_is_yours" }));
    await view.findByTestId("connect-readonly");
    const chosen = await pick(view, "gemini");
    expect(chosen.querySelector("input")?.disabled).toBe(true);
  });
});

describe("where it is reached from", () => {
  test("a row in the Connections group of Settings, for the administrator", () => {
    const row = SETTINGS_HOME_GROUPS.find(
      (group) => group.id === "connections",
    )?.items.find((item) => item.to === "/settings/connect");
    expect(row?.adminOnly).toBe(true);
    const tree = readFileSync(
      join(import.meta.dir, "../src/routeTree.gen.ts"),
      "utf8",
    );
    expect(tree).toContain("'/_authed/settings/connect'");
  });

  test("the card that says Claude is not connected links to the page", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    capabilities = {};
    const view = render(
      <QueryClientProvider client={client}>
        <ClaudeConnectCard problem="not_connected" reason="x" />
      </QueryClientProvider>,
    );
    const link = await view.findByTestId("claude-connect-other-ways");
    expect(link.getAttribute("href")).toBe("/settings/connect");
  });
});

describe("D286: the chat's card opens the page on the tile the person pressed", () => {
  test("?tile=glm picks the GLM tile, and an unknown word picks Claude as before", async () => {
    window.history.pushState({}, "", "/settings/connect?tile=glm");
    const view = draw(reading());
    await waitFor(() => view.getByTestId("connect-chosen"));
    expect(view.getByTestId("connect-chosen").getAttribute("data-tile")).toBe(
      "glm",
    );
    view.unmount();
    window.history.pushState({}, "", "/settings/connect?tile=nonsense");
    const again = draw(reading());
    await waitFor(() => again.getByTestId("connect-chosen"));
    expect(again.getByTestId("connect-chosen").getAttribute("data-tile")).toBe(
      "claude",
    );
    window.history.pushState({}, "", "/");
  });
});
