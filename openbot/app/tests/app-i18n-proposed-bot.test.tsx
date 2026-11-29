import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { ProposedBotCard } from "@/components/agents/proposed-bot";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { botCardAnswer } from "@/lib/agents/proposal";
import { settleReactWork } from "./settle-react-work";

/**
 * D271, the proposed coworker's card: every label, badge and button is the app language's own
 * word, so an Italian person does not meet "Name", "Job" or "Create it" on a card they must answer.
 */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const INSTRUCTIONS =
  "Chase overdue invoices and draft the follow-up a person sends. Work only from the ledger you were given.";

const DRAFT = {
  name: "Renewal Desk",
  title: "Accounts Receivable",
  roleDescription: INSTRUCTIONS,
  skills: ["find-a-document", "check-a-claim"],
};

const MADE = {
  agentId: "agent_1",
  name: "Renewal Desk",
  granted: ["find-a-document", "check-a-claim"],
  failed: [],
};

/** The labels, badges and buttons the card had in English before D271. None may show in Italian. */
const ENGLISH_WORDS = [
  "Waiting on you",
  "Nothing is created",
  "Create it",
  "Don't create",
  "Name",
  "Job",
  "Skills",
  "None",
  "Its instructions",
  "It starts private",
  "Done",
  "Not created",
  "Creating",
];

/** A real router over a memory history, as the card's own tests use it, so its `Link` resolves. */
function routed(node: ReactNode) {
  const rootRoute = createRootRoute({ component: Outlet });
  const routeTree = rootRoute.addChildren([
    createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      component: () => node,
    }),
    createRoute({
      getParentRoute: () => rootRoute,
      path: "/bots/$agentId",
      component: () => null,
    }),
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterProvider router={router as never} />);
}

test("a proposal waiting on the person reads in Italian, with no English label or button", async () => {
  const view = routed(
    <AppLanguageValue language="it">
      <ProposedBotCard
        args={DRAFT}
        create={async () => MADE}
        respond={async () => {}}
      />
    </AppLanguageValue>,
  );
  expect(await view.findByText("Nome")).toBeTruthy();
  const text = view.container.textContent ?? "";
  for (const word of ENGLISH_WORDS)
    expect({ word, found: text.includes(word) }).toEqual({
      word,
      found: false,
    });
  expect(view.getByText("Ruolo")).toBeTruthy();
  expect(view.getByText("Skill")).toBeTruthy();
  expect(view.getByRole("button", { name: "Crea" })).toBeTruthy();
  expect(view.getByRole("button", { name: "Non creare" })).toBeTruthy();
});

test("a clash with a member that is built in names its owner in Italian", async () => {
  const view = routed(
    <AppLanguageValue language="it">
      <ProposedBotCard
        args={DRAFT}
        clashes={{ title: "Renewal Desk", ownership: "the deployment's" }}
        create={async () => MADE}
        respond={async () => {}}
      />
    </AppLanguageValue>,
  );
  expect(await view.findByText(/C'è già un Renewal Desk/)).toBeTruthy();
  // The owner's words follow the language; the product's name is whatever the build says it is.
  expect(view.container.textContent ?? "").toContain("integrato in ");
  expect(view.container.textContent ?? "").not.toContain("built into");
});

test("a finished card in Italian shows Fatto, not Done", async () => {
  const view = routed(
    <AppLanguageValue language="it">
      <ProposedBotCard
        args={DRAFT}
        create={async () => MADE}
        result={botCardAnswer.created(MADE)}
      />
    </AppLanguageValue>,
  );
  expect(await view.findByText("Fatto")).toBeTruthy();
  expect(view.container.textContent ?? "").not.toContain("Done");
});

test("a proposal that cannot be written says Non creato in Italian", async () => {
  const view = routed(
    <AppLanguageValue language="it">
      <ProposedBotCard
        args={{ name: "Renewal" }}
        create={async () => MADE}
        respond={async () => {}}
      />
    </AppLanguageValue>,
  );
  expect(await view.findByText("Non creato")).toBeTruthy();
  expect(view.container.textContent ?? "").not.toContain("Not created");
});
