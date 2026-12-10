import { expect, test } from "bun:test";
import { CATALOGS, type MessageId, SOURCE } from "@/freeduet/i18n/catalogs";
import { memberTitle } from "@/freeduet/i18n/member-title";
import { createTranslator } from "@/freeduet/i18n/translate";

/**
 * D266 and D271: a shipped member's title follows the app language, and a title that somebody
 * changed is shown exactly as stored. The helper is the one place that decides which is which.
 */

/** The eighteen members of `openbot/examples/freeduet/agents.yaml`, each with the title it ships with. */
const SHIPPED: readonly (readonly [id: string, englishTitle: string])[] = [
  ["freeduet", "Right hand"],
  ["creator", "Creator"],
  ["inbox", "Inbox"],
  ["counsel", "Counsel"],
  ["bookkeeper", "Bookkeeper"],
  ["concierge", "Concierge"],
  ["writer", "Writer"],
  ["fixer", "Fixer"],
  ["chef", "Chef"],
  ["reviewer", "Reviewer"],
  ["marketer", "Marketer"],
  ["video", "Video maker"],
  ["trainer", "Model trainer"],
  ["webdev", "Web developer"],
  ["gamedev", "Game and app developer"],
  ["designer", "Graphic designer"],
  ["markets", "Markets analyst"],
  ["teacher", "Teacher"],
];

const it = createTranslator(SOURCE, CATALOGS, "it");
const de = createTranslator(SOURCE, CATALOGS, "de");
const en = createTranslator(SOURCE, CATALOGS, "en");

test("Iris reads Braccio destro in Italian, whether she holds the shipped title or the one before it", () => {
  expect(memberTitle(it, { id: "freeduet", title: "Right hand" })).toBe(
    "Braccio destro",
  );
  expect(memberTitle(it, { id: "freeduet", title: "Chief of Staff" })).toBe(
    "Braccio destro",
  );
});

test("a title somebody changed is shown exactly as stored, in every language", () => {
  // A renamed shipped member, a changed title on Iris, and a member the person made.
  for (const translate of [it, de, en]) {
    expect(
      memberTitle(translate, { id: "creator", title: "Head of new members" }),
    ).toBe("Head of new members");
    expect(
      memberTitle(translate, { id: "freeduet", title: "Chief of Operations" }),
    ).toBe("Chief of Operations");
    expect(
      memberTitle(translate, { id: "agent_1f2e", title: "Right hand" }),
    ).toBe("Right hand");
  }
});

test("a shipped member whose title is blank or changed is not translated", () => {
  expect(memberTitle(it, { id: "chef", title: "" })).toBe("");
  expect(memberTitle(it, { id: "chef", title: "chef" })).toBe("chef");
});

test("English reads each shipped title as it ships", () => {
  for (const [id, title] of SHIPPED)
    expect(memberTitle(en, { id, title })).toBe(title);
});

test("every shipped member has a title in each of the twelve catalogues, and none is empty", () => {
  for (const [id, title] of SHIPPED) {
    const key = `member.title.${id}` as MessageId;
    expect(SOURCE[key]).toBe(title);
    for (const [code, catalog] of Object.entries(CATALOGS)) {
      const value = catalog?.[key];
      expect({
        code,
        id,
        filled: typeof value === "string" && value.trim() !== "",
      }).toEqual({ code, id, filled: true });
    }
  }
});

test("Dax, the markets analyst, reads Mercati in Italian", () => {
  expect(memberTitle(it, { id: "markets", title: "Markets analyst" })).toBe(
    "Mercati",
  );
});

test("Sofia, the teacher (D320), reads Insegnante in Italian and Teacher in English", () => {
  expect(memberTitle(it, { id: "teacher", title: "Teacher" })).toBe(
    "Insegnante",
  );
  expect(memberTitle(en, { id: "teacher", title: "Teacher" })).toBe("Teacher");
});

test("Italian and German titles are the translated ones, not the English", () => {
  expect(memberTitle(it, { id: "video", title: "Video maker" })).toBe("Video");
  expect(memberTitle(de, { id: "webdev", title: "Web developer" })).toBe(
    "Webentwicklung",
  );
});
