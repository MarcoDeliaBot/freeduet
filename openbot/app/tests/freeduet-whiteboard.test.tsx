import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { type Mirror, MirrorBody } from "@/freeduet/work-status/work-mirror";
import { settleReactWork } from "./settle-react-work";

/** D190: the whiteboard is drawn read-only in the mirror, and the card's plan line comes from the server's numbers. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const NOW = Date.parse("2026-11-28T10:00:00Z");
const iso = (seconds: number) => new Date(NOW - seconds * 1000).toISOString();
const mirror = (over: Partial<Mirror> = {}): Mirror => ({
  id: "hop:a:b",
  fromBotId: "freeduet",
  toBotId: "gamedev",
  toName: "Kai",
  threadId: "t1",
  state: "working",
  since: iso(240),
  lastEventAt: iso(20),
  stalled: null,
  task: "Build a small game with a score.",
  steps: [],
  more: false,
  at: iso(0),
  ...over,
});
const board: NonNullable<Mirror["whiteboard"]> = {
  understand: "A page that opens and keeps a score",
  plan: "Draw, code, test",
  parts: [
    { text: "page", state: "tested" },
    { text: "score", state: "doing" },
  ],
  join: "to do",
  retest: "to do",
  deliver: "",
  updatedAt: iso(5),
};

function inApp(ui: React.ReactElement, language: "en" | "it" = "en") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language={language}>{ui}</AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the mirror shows the whiteboard: understand, plan, each part with its state, join and test again", () => {
  const page = inApp(<MirrorBody mirror={mirror({ whiteboard: board })} />);
  expect(page.getByTestId("mirror-whiteboard")).toBeDefined();
  expect(page.getByTestId("whiteboard-understand").textContent).toContain(
    "keeps a score",
  );
  const parts = page.getAllByTestId("whiteboard-part");
  expect(parts.map((part) => part.textContent)).toEqual([
    "page · Tested",
    "score · Doing",
  ]);
  expect(page.getByTestId("whiteboard-join").textContent).toBe("To do");
});

test("it reads Italian", () => {
  const page = inApp(
    <MirrorBody mirror={mirror({ whiteboard: board })} />,
    "it",
  );
  expect(page.container.textContent).toContain("Lavagna");
  expect(page.getAllByTestId("whiteboard-part")[0]?.textContent).toBe(
    "page · Provato",
  );
});

test("a hop with no whiteboard draws no whiteboard section", () => {
  const page = inApp(<MirrorBody mirror={mirror()} />);
  expect(page.queryByTestId("mirror-whiteboard")).toBeNull();
  const none = inApp(<MirrorBody mirror={mirror({ whiteboard: null })} />);
  expect(none.queryByTestId("mirror-whiteboard")).toBeNull();
});

test("the whiteboard is read-only: no text box, no button, no form control", () => {
  const page = inApp(<MirrorBody mirror={mirror({ whiteboard: board })} />);
  const section = page.getByTestId("mirror-whiteboard");
  expect(
    section.querySelectorAll(
      "input, textarea, select, button, form, [contenteditable]",
    ),
  ).toHaveLength(0);
});
