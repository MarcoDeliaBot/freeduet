import { expect, test } from "bun:test";
import {
  completedRow,
  detailWord,
  workingRow,
} from "@/components/shell/activity-screen";
import { readableEngineName } from "@/freeduet/engines-text";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
import { describeApproval } from "@/lib/approval-view";
import type { ActivityItem } from "@/lib/bot-lifecycle/queries";
import { readToolName } from "@/lib/plugins/tool-name";

/** D371: the last English words of an Italian app: hand-off lines, research tool lines, engine names. */

const ITALIAN = createTranslator(SOURCE, CATALOGS, "it");
const ENGLISH = createTranslator(SOURCE, CATALOGS, "en");

const item = (
  direction: "delegated" | "asked",
  name: string,
): ActivityItem => ({
  id: "hop-1",
  kind: "handoff",
  title: "Scrivi il riepilogo",
  detail:
    direction === "delegated" ? `Delegated to ${name}` : `Asked by ${name}`,
  status: "running",
  at: "2026-12-15T10:00:00.000Z",
  channelId: null,
  needsYou: false,
  stoppable: true,
  cancellable: false,
  handoff: { direction, name },
});

test("a hand-off line is worded in the person's language, from the structured fields", () => {
  expect(detailWord(item("asked", "Iris"), ITALIAN)).toBe("Chiesto da Iris");
  expect(detailWord(item("delegated", "Otto"), ITALIAN)).toBe(
    "Affidato a Otto",
  );
  expect(workingRow(item("asked", "Iris"), ITALIAN).detail).toContain(
    "Chiesto da Iris",
  );
  expect(completedRow(item("delegated", "Otto"), ITALIAN).detail).toContain(
    "Affidato a Otto",
  );
});

test("a hand-off line stays English in English, and an item without the fields keeps the server's detail", () => {
  expect(detailWord(item("asked", "Iris"), ENGLISH)).toBe("Asked by Iris");
  expect(detailWord(item("delegated", "Otto"), ENGLISH)).toBe(
    "Delegated to Otto",
  );
  const old = { ...item("asked", "Iris"), handoff: undefined };
  expect(detailWord(old, ITALIAN)).toBe("Asked by Iris");
});

test("a research tool line is in Italian with the Italian catalogue, English unchanged", () => {
  const search = "mcp__exa__web_search_exa";
  const fetch = "mcp__exa__web_fetch_exa";
  expect(readToolName(search, false, null, ITALIAN).label).toBe(
    "Cerca sul web",
  );
  expect(readToolName(fetch, false, null, ITALIAN).label).toBe(
    "Leggi pagine web",
  );
  expect(readToolName(search, false).label).toBe("Search the web");
  expect(readToolName(fetch, false, null, ENGLISH).label).toBe(
    "Read web pages",
  );
});

test("the engines page names an engine by its card, and the local models by the catalogue's word", () => {
  for (const id of ["google-member", "llamacpp-member", "openrouter-member"])
    expect(readableEngineName(id, id, ITALIAN)).not.toContain("-member");
  expect(readableEngineName("google-member", "google-member")).toBe(
    "Google AI Studio",
  );
  expect(readableEngineName("local-models", "local-models", ITALIAN)).toBe(
    "Modelli locali",
  );
  expect(readableEngineName("local-models", "local-models")).toBe(
    "Local models",
  );
  expect(readableEngineName("claude", "Claude Code", ITALIAN)).toBe(
    "Claude Code",
  );
});

const routineCard = (args: Record<string, unknown>, tool = "create_routine") =>
  ({
    action: { toolRef: `routines/${tool}`, args, scope: "routines" },
  }) as never;

test("a routine card reads in Italian: title, app, labels, and the schedule in words", () => {
  const view = describeApproval(
    routineCard({
      instruction: "Scrivi il riepilogo",
      cron: "0 9 * * *",
      timezone: "Europe/Rome",
    }),
    "it",
    ITALIAN,
  );
  expect(view.title).toBe("Crea una routine");
  expect(view.app).toBe("Routine");
  expect(view.fields).toEqual([
    { label: "Istruzione", value: "Scrivi il riepilogo" },
    { label: "Orario", value: "Ogni giorno, ore 9:00" },
    { label: "Fuso orario", value: "Europe/Rome" },
  ]);
});

test("a routine card in English says the schedule in words too, and weekly and weekday patterns", () => {
  const of = (cron: string) =>
    describeApproval(routineCard({ instruction: "x", cron })).fields[1]?.value;
  expect(of("30 7 * * *")).toBe("Every day, at 7:30");
  expect(of("0 9 * * 1")).toBe("Every Monday, at 9:00");
  expect(of("0 18 * * 1-5")).toBe("Monday to Friday, at 18:00");
  expect(
    describeApproval(
      routineCard({ instruction: "x", cron: "0 9 * * 1" }),
      "it",
      ITALIAN,
    ).fields[1]?.value,
  ).toBe("Ogni lunedì, ore 9:00");
});

test("an unusual cron stays as written", () => {
  for (const cron of [
    "*/15 * * * *",
    "0 9 1 * *",
    "0 9,17 * * *",
    "0 9 * * 1,3",
    "61 9 * * *",
    "0 9 * *",
  ])
    expect(
      describeApproval(routineCard({ instruction: "x", cron })).fields[1]
        ?.value,
    ).toBe(cron);
});

test("Rex's Engines page tool has a step line in Italian and in English", () => {
  expect(readToolName("engines_overview", false, null, ITALIAN).label).toBe(
    "Ho letto la pagina Motori",
  );
  expect(readToolName("engines_overview", true, null, ITALIAN).label).toBe(
    "Leggo la pagina Motori",
  );
  expect(readToolName("engines_overview").label).toBe("Read the Engines page");
});

test("D376: a create_routine card with no time zone says UTC; with one it is unchanged; update_routine with none adds no row", () => {
  const rows = (args: Record<string, unknown>, tool: string) =>
    describeApproval(routineCard(args, tool), "it", ITALIAN).fields.filter(
      (field) => field.label === "Fuso orario",
    );
  const base = { instruction: "x", cron: "0 9 * * *" };
  expect(rows(base, "create_routine")).toEqual([
    { label: "Fuso orario", value: "UTC (nessun fuso indicato)" },
  ]);
  expect(rows({ ...base, timezone: "Europe/Rome" }, "create_routine")).toEqual([
    { label: "Fuso orario", value: "Europe/Rome" },
  ]);
  expect(rows(base, "update_routine")).toEqual([]);
  expect(
    describeApproval(routineCard(base)).fields.find(
      (f) => f.label === "Time zone",
    )?.value,
  ).toBe("UTC (no time zone given)");
});
