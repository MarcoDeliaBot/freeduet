import { expect, test } from "bun:test";
import { CATALOGS } from "@/freeduet/i18n/catalogs";

/**
 * D215: in the nine other catalogues the light assistants (the small helpers on free models) had
 * a name that read like the language's word for a team member. Each now reads "helper" plus "lite"
 * ("ayudantes lite", "Lite-Helfer"). Korean writes the shared mark in its script (라이트), so Korean
 * is checked for that form. The member nouns are the site's words named in each catalogue's header.
 *
 * Only the light-helper phrase is checked, not the whole key: the same keys still name members
 * ("Für Mitglieder", "Para los miembros"), which stay as they are.
 */

type Change = {
  keys: string[];
  /** Each pair: the phrase that named the light assistants before D215, and its new form. */
  pairs: Array<{ old: string; new: string }>;
  /** Words for a member in that language; the new phrase must contain none of them. */
  memberNouns: string[];
};

const LITE = /lite|라이트/i;

const CHANGES: Record<string, Change> = {
  de: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [{ old: "leichten Assistenten", new: "Lite-Helfer" }],
    memberNouns: ["Mitglied", "Assistent"],
  },
  es: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [{ old: "asistentes ligeros", new: "ayudantes lite" }],
    memberNouns: ["miembro", "asistente"],
  },
  ja: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [{ old: "軽量アシスタント", new: "ヘルパー lite" }],
    memberNouns: ["メンバー", "アシスタント"],
  },
  ko: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [{ old: "경량 비서", new: "라이트 도우미" }],
    memberNouns: ["멤버", "비서"],
  },
  pl: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [
      { old: "lekkich asystentów", new: "pomocników lite" },
      { old: "lekcy asystenci", new: "pomocnicy lite" },
    ],
    memberNouns: ["członk", "asystent"],
  },
  pt: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [{ old: "assistentes leves", new: "ajudantes lite" }],
    memberNouns: ["membro", "assistente"],
  },
  ru: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [
      { old: "лёгких помощников", new: "хелперов lite" },
      { old: "Лёгкие помощники", new: "Хелперы lite" },
    ],
    memberNouns: ["помощник"],
  },
  tr: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [{ old: "Hafif asistanlar", new: "Lite yardımcılar" }],
    memberNouns: ["üye", "asistan"],
  },
  zh: {
    keys: [
      "engines.providers.users.members",
      "engines.providers.users.notYet",
      "engines.providers.useForNone",
    ],
    pairs: [{ old: "轻量助理", new: "帮手 lite" }],
    memberNouns: ["助理"],
  },
};

const LANGUAGES = Object.keys(CHANGES);

test("the nine other catalogues are the ones D215 names", () => {
  expect(LANGUAGES.sort()).toEqual(
    ["de", "es", "ja", "ko", "pl", "pt", "ru", "tr", "zh"].sort(),
  );
});

for (const language of LANGUAGES) {
  const change = CHANGES[language];
  const catalog = CATALOGS[language as keyof typeof CATALOGS];

  test(`${language}: the light helpers are named with "lite", not the member word`, () => {
    expect(catalog).toBeDefined();
    for (const pair of change.pairs) {
      expect(LITE.test(pair.new)).toBe(true);
      for (const noun of change.memberNouns) {
        expect(pair.new.toLowerCase()).not.toContain(noun.toLowerCase());
      }
    }
    for (const key of change.keys) {
      const value = (catalog as Record<string, unknown>)[key];
      expect(typeof value).toBe("string");
      const text = value as string;
      // Each key holds one of the new phrases, and none of the old ones.
      expect(change.pairs.some((pair) => text.includes(pair.new))).toBe(true);
      for (const pair of change.pairs) {
        expect(text).not.toContain(pair.old);
      }
    }
  });
}
