import { expect, test } from "bun:test";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { FreeDuetAbout } from "@/freeduet/about-section";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { LightHeader } from "@/freeduet/light/light-page";
import { LevelMeter } from "@/freeduet/voice/level-meter";

/**
 * D274: the Settings texts of the English sweep are drawn through the catalogue. Three components of
 * that list, drawn in Italian: each one's English words must be gone, and its Italian ones shown.
 */

function inItalian(node: ReactNode) {
  return renderToStaticMarkup(
    <AppLanguageValue language="it">{node}</AppLanguageValue>,
  );
}

test("the voice level meter names itself in Italian", () => {
  const html = inItalian(
    <LevelMeter history={[]} level={0.5} seconds={3} />,
  );
  expect(html).toContain('aria-label="Livello del microfono"');
  expect(html).not.toContain("Microphone level");
});

test("the light page header reads Italian: the back link and where you are", () => {
  const html = inItalian(
    <LightHeader purpose="Uno scopo" title="Titolo" />,
  );
  expect(html).toContain("← Impostazioni");
  expect(html).toContain('aria-label="Dove ti trovi"');
  expect(html).not.toContain("Where you are");
  expect(html).not.toContain("← Settings");
});

test("the About rows of Settings read Italian, the FreeDuet description included", () => {
  const html = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language="it">
        <FreeDuetAbout />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
  expect(html).toContain("Informazioni");
  expect(html).toContain("Basato su");
  expect(html).toContain("Progetto indipendente");
  expect(html).toContain("Funziona con i piani di IA che hai già.");
  expect(html).not.toContain("Independent project");
  expect(html).not.toContain("It runs on the AI plans");
});

test("no catalogue holds an empty value: an empty one would read as English", () => {
  const empty: string[] = [];
  for (const [code, catalog] of Object.entries(CATALOGS)) {
    for (const id of Object.keys(SOURCE)) {
      const value = (catalog as Record<string, unknown>)[id];
      const texts =
        typeof value === "string"
          ? [value]
          : Object.values(value as Record<string, unknown>);
      for (const text of texts)
        if (typeof text !== "string" || text.trim() === "")
          empty.push(`${code}:${id}`);
    }
  }
  expect(empty).toEqual([]);
});
