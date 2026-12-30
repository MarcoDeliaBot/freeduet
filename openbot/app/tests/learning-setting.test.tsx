import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LearningSetting } from "@/components/settings/learning-setting";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/** D435: "Learning from mistakes" in Settings. Apply alone needs the warning and the confirmation; a lesson is switched off in one click. */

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

type Sent = { url: string; method: string; body?: unknown };

function serve(state: Record<string, unknown>) {
  const sent: Sent[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    if (method !== "GET")
      sent.push({ url: String(url), method, body: init?.body });
    if (String(url).includes("/api/agents")) return Response.json([]);
    return Response.json({
      mode: "propose",
      capPerDay: 2,
      appliedToday: 0,
      applied: [],
      canChange: true,
      canApply: true,
      ...state,
    });
  }) as unknown as typeof fetch;
  return sent;
}

function draw(language: "en" | "it" = "en") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language={language}>
        <LearningSetting />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the default is proposals only, and apply alone sends nothing before the warning is accepted", async () => {
  const sent = serve({});
  const view = draw();
  const user = userEvent.setup({ document });
  const propose = await view.findByRole("radio", { name: "Proposals only" });
  expect(propose.getAttribute("aria-checked")).toBe("true");
  await user.click(view.getByRole("radio", { name: "Apply alone" }));
  await view.findByText(/Nobody checks a lesson before it takes effect/);
  const confirm = view.getByRole("button", { name: "Turn on" });
  expect((confirm as HTMLButtonElement).disabled).toBe(true);
  expect(sent).toEqual([]);
  await user.click(view.getByRole("checkbox"));
  await user.click(confirm);
  await waitFor(() => expect(sent.length).toBe(1));
  expect(sent[0]?.body).toBe(JSON.stringify({ mode: "apply", confirm: true }));
});

test("a lesson applied alone is switched off with one click", async () => {
  const sent = serve({
    mode: "apply",
    applied: [
      {
        code: "L-AB23",
        member: "bookkeeper",
        lesson: "Check the VAT rate.",
        days: 3,
        appliedAt: "2026-12-27T10:00:00.000Z",
      },
    ],
  });
  const view = draw();
  await view.findByText("Check the VAT rate.");
  await userEvent
    .setup({ document })
    .click(view.getByRole("button", { name: "Switch off lesson L-AB23" }));
  await waitFor(() => expect(sent.length).toBe(1));
  expect(sent[0]).toMatchObject({
    url: "/api/freeduet/learning/lessons/L-AB23",
    method: "DELETE",
  });
});

test("away from the computer there is no control, in Italian; no answer draws nothing", async () => {
  serve({ canChange: false });
  const view = draw("it");
  await view.findByText(/Puoi cambiarlo solo dal computer/);
  expect(view.queryByRole("radio")).toBeNull();
  cleanup();
  globalThis.fetch = (async () =>
    Response.json({ error: "no" }, { status: 403 })) as unknown as typeof fetch;
  const empty = draw();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(empty.queryByRole("heading")).toBeNull();
});

test.each([
  [
    "en",
    "Apply alone",
    [
      /stop being used as soon as you leave/,
      /groups them/,
      /Full access/,
      /Not in group chats.*routines/,
      /everyone's conversations/,
    ],
  ],
  [
    "it",
    "Applica da solo",
    [
      /Smettono di valere appena lasci/,
      /a raggrupparle/,
      /Accesso completo/,
      /Non nelle chat di gruppo.*routine/,
      /conversazioni di tutti/,
    ],
  ],
] as const)(
  "the warning says what the person takes on (%s)",
  async (language, choice, said) => {
    serve({});
    const view = draw(language);
    const user = userEvent.setup({ document });
    await user.click(await view.findByRole("radio", { name: choice }));
    const dialog = await view.findByRole("dialog");
    for (const sentence of said) expect(dialog.textContent).toMatch(sentence);
  },
);

const APPLIED = {
  code: "L-AB23",
  member: "bookkeeper",
  lesson: "Check the VAT rate.",
  days: 3,
  appliedAt: "2026-12-27T10:00:00.000Z",
};

test.each([
  ["propose", "en", /Paused: not used/],
  ["off", "it", /In pausa: non vale/],
  ["apply", "en", null],
] as const)(
  "a lesson applied alone is shown as paused outside apply alone, and can still be switched off (%s)",
  async (mode, language, paused) => {
    serve({ mode, applied: [APPLIED] });
    const view = draw(language);
    await view.findByText("Check the VAT rate.");
    if (paused) expect(view.getByText(paused)).toBeTruthy();
    else expect(view.queryByText(/Paused|In pausa/)).toBeNull();
    expect(view.getByRole("button", { name: /L-AB23/ })).toBeTruthy();
  },
);

test.each([
  ["en", /cannot reach the service.*scripts\/start\.sh/],
  ["it", /non riesce a raggiungere.*scripts\/start\.sh/],
] as const)(
  "an unreachable service is said plainly, with what to do (%s)",
  async (language, said) => {
    globalThis.fetch = (async () =>
      Response.json(
        { error: "x", code: "unreachable" },
        { status: 502 },
      )) as unknown as typeof fetch;
    const view = draw(language);
    expect(await view.findByText(said)).toBeTruthy();
    expect(view.queryByRole("radio")).toBeNull();
  },
);

test("with no engine service on this installation the section is not drawn (D444)", async () => {
  let asked = 0;
  globalThis.fetch = (async () => {
    asked++;
    return Response.json({ reason: "off" });
  }) as unknown as typeof fetch;
  const view = draw("it");
  await waitFor(() => expect(asked).toBeGreaterThan(0));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(view.queryByRole("heading")).toBeNull();
  expect(view.queryByRole("status")).toBeNull();
});

test.each([
  ["en", /L-AB23 is switched off.*\(L-CD45\) is withdrawn too/],
  ["it", /L-AB23 è spenta.*\(L-CD45\)/],
] as const)(
  "switching off says that the waiting change went with it (%s)",
  async (language, said) => {
    let off = false;
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        off = true;
        return Response.json({ code: "L-AB23", withdrawn: ["L-CD45"] });
      }
      if (String(url).includes("/api/agents")) return Response.json([]);
      return Response.json({
        mode: "apply",
        capPerDay: 2,
        appliedToday: 0,
        applied: off ? [] : [APPLIED],
        canChange: true,
        canApply: true,
      });
    }) as unknown as typeof fetch;
    const view = draw(language);
    await view.findByText("Check the VAT rate.");
    await userEvent
      .setup({ document })
      .click(view.getByRole("button", { name: /L-AB23/ }));
    // The row is gone, and the sentence stays.
    await waitFor(() =>
      expect(view.queryByText("Check the VAT rate.")).toBeNull(),
    );
    expect(view.getByRole("status").textContent).toMatch(said);
  },
);
