import { expect, test } from "bun:test";
import {
  completedRow,
  detailWord,
  workingRow,
} from "@/components/shell/activity-screen";
import { readableEngineName } from "@/freeduet/engines-text";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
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
