import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";

/**
 * D252: the app says "member" (D187), never "Team Bot", in English, Italian and French: not in a
 * catalogue and not in a string or a piece of text in a component. Code names (`TeamBotConsentCard`,
 * `allow_all_team_bots`, the `/api/team-bots` path) and comments are not the person's words.
 */
const TEAM_BOT = /\bTeam Bots?\b/i;

function values(entry: unknown): string[] {
  if (typeof entry === "string") return [entry];
  if (entry && typeof entry === "object")
    return Object.values(entry as Record<string, unknown>).flatMap(values);
  return [];
}

test("no catalogue value in English, Italian or French says Team Bot", () => {
  const catalogues: Record<string, unknown> = {
    en: SOURCE,
    it: CATALOGS.it,
    fr: CATALOGS.fr,
  };
  for (const [language, catalogue] of Object.entries(catalogues))
    for (const [id, entry] of Object.entries(
      catalogue as Record<string, unknown>,
    ))
      for (const value of values(entry))
        expect(`${language} ${id}: ${TEAM_BOT.test(value)}`).toBe(
          `${language} ${id}: false`,
        );
});

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

test("no component or library file has Team Bot in text the person reads", () => {
  const root = join(import.meta.dir, "../src");
  const found: string[] = [];
  for (const file of sources(root)) {
    if (file.includes("/i18n/catalogs/")) continue;
    let inBlock = false;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, index) => {
        const text = line.trim();
        if (inBlock) {
          if (text.includes("*/")) inBlock = false;
          return;
        }
        if (text.startsWith("/*")) {
          if (!text.includes("*/")) inBlock = true;
          return;
        }
        if (text.startsWith("//") || text.startsWith("*")) return;
        if (TEAM_BOT.test(text)) found.push(`${file}:${index + 1}: ${text}`);
      });
  }
  expect(found).toEqual([]);
});
