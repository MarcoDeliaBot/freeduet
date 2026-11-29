import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, render, within } from "@testing-library/react";
import { StatusLine } from "@/components/duet/kit";
import { TaskStatusPill } from "@/components/duet/task-card";
import { DataTable } from "@/components/gallery/table";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/** D274: three components moved to the catalogue read Italian when the app language is Italian. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

test("the gallery table names its region, captions itself and counts rows in Italian", () => {
  const { container } = render(
    <AppLanguageValue language="it">
      <DataTable
        title="Vendite"
        columns={["Team", "Ore"]}
        rows={[{ cells: ["Iris", 3] }]}
      />
    </AppLanguageValue>,
  );
  expect(
    within(container).getByRole("region", {
      name: "Tabella Vendite, scorri per vedere altre colonne",
    }),
  ).toBeDefined();
  expect(container.querySelector("caption")?.textContent).toBe(
    "Vendite. Seleziona un'intestazione di colonna per ordinare.",
  );
  expect(container.textContent).toContain("1 riga");
  expect(container.textContent).not.toContain("Select a column heading");
});

test("a status line shows its word in Italian", () => {
  const { container } = render(
    <AppLanguageValue language="it">
      <StatusLine status="needs">Rispondi alla domanda</StatusLine>
    </AppLanguageValue>,
  );
  expect(container.textContent).toContain("Serve una risposta");
  expect(container.textContent).not.toContain("Needs input");
});

test("a task status pill reads in Italian", () => {
  const { container } = render(
    <AppLanguageValue language="it">
      <TaskStatusPill status="failed" />
    </AppLanguageValue>,
  );
  expect(container.textContent).toContain("Fallito");
  expect(container.textContent).not.toContain("Failed");
});
