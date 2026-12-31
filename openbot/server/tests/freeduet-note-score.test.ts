/**
 * D446 (docs/design/lessons-to-skills.md 3.2): the keyword score that picks a member's notes. Pure.
 */
import { describe, expect, spyOn, test } from "bun:test";
import {
  chooseNotes,
  noteWords,
  scoreNotes,
  TASK_CHARS_MAX,
} from "../src/freeduet/note-score";

const same = (text: string) => text;

describe("words", () => {
  test("NFKC, lower case, accents removed, three letters or more", () => {
    expect([...noteWords("Il Caffè ＭＥＮＵ of a PERCHÉ, ok")]).toEqual([
      "caffe",
      "menu",
      "perche",
    ]);
    // the same letters typed composed or split
    expect(noteWords("résumé")).toEqual(noteWords("re\u0301sume\u0301"));
  });

  test("pairs of characters for Chinese and Japanese, voicing marks kept, punctuation not a character", () => {
    expect([...noteWords("价格表。")]).toEqual(["价格", "格表"]);
    expect([...noteWords("がぎ、メール")]).toEqual(["がぎ", "メー", "ール"]);
    expect(noteWords("が行").has("か行")).toBe(false);
    expect([...noteWords("Pythonで表")]).toEqual(["python", "で表"]);
  });

  test("a mark of another script stays in its word; the cleaning's placeholders are not words", () => {
    expect([...noteWords("किताब")]).toEqual(["किताब"]);
    expect([
      ...noteWords("[number] [link] [address] [hidden] [secret] [path] [code]"),
    ]).toEqual([]);
  });
});

describe("score", () => {
  test("two shared words or more; rare words weigh more than common ones", () => {
    const notes = [
      "page menu colours",
      "page footer links",
      "page invoice totals",
    ];
    const [menu, footer, invoice] = scoreNotes("page invoice totals", notes);
    expect(menu).toBe(0);
    expect(footer).toBe(0);
    expect(invoice).toBeCloseTo(1);
    const [rare, common] = scoreNotes("page website invoice", [
      "page invoice",
      "page website",
      "page other",
      "website other",
    ]);
    expect(rare as number).toBeGreaterThan(common as number);
  });

  test("Chinese and Japanese tasks match their notes", () => {
    const [zh, other] = scoreNotes("更新价格表", ["价格表用表格", "写一首诗"]);
    expect(zh as number).toBeGreaterThan(0);
    expect(other).toBe(0);
    const [ja] = scoreNotes("請求書を作る", ["請求書は短く"]);
    expect(ja as number).toBeGreaterThan(0);
  });

  test("a very long task is cut before anything normalises it, never through a character", () => {
    // Alternating combining marks: normalising 100,000 of them stops the server for seconds.
    const hostile = `a${"\u0316\u0301".repeat(50_000)}`;
    // a character of two code units straddles the limit counted in code units
    const astral = `a${"\u{1f600}".repeat(TASK_CHARS_MAX)}`;
    const original = String.prototype.normalize;
    const seen: string[] = [];
    const spy = spyOn(String.prototype, "normalize").mockImplementation(
      function (this: string, form?: string) {
        const value = String(this);
        seen.push(value);
        // never do the slow work, so a missing cut fails on the length and not on the clock
        return value.length > TASK_CHARS_MAX * 2
          ? value
          : original.call(value, form);
      },
    );
    try {
      scoreNotes(hostile, ["a note"]);
      scoreNotes(astral, ["a note"]);
    } finally {
      spy.mockRestore();
    }
    const longest = Math.max(...seen.map((each) => Array.from(each).length));
    expect(longest).toBe(TASK_CHARS_MAX);
    expect(seen.every((each) => each.isWellFormed())).toBe(true);
  });

  test("an empty task scores nothing", () => {
    expect(scoreNotes("", ["anything at all"])).toEqual([0]);
  });
});

describe("choice", () => {
  // newest first
  const notes = [
    "newest thing",
    "second thing",
    "third thing",
    "invoice totals in euro",
    "invoice layout",
    "invoice totals rounded",
  ];

  test("the newest, then the two best scores, newest first", () => {
    expect(chooseNotes("invoice totals euro", notes, same, 3)).toEqual([
      "newest thing",
      "invoice totals in euro",
      "invoice totals rounded",
    ]);
  });

  test("one match: the free place takes the next newest", () => {
    expect(chooseNotes("invoice layout", notes, same, 3)).toEqual([
      "newest thing",
      "second thing",
      "invoice layout",
    ]);
  });

  test("no match is the last three; few notes are all of them", () => {
    expect(chooseNotes("garden plants", notes, same, 3)).toEqual(
      notes.slice(0, 3),
    );
    expect(chooseNotes("invoice", notes.slice(0, 2), same, 3)).toEqual(
      notes.slice(0, 2),
    );
  });
});

/** D456: function words choose no note. The note that shares only those is the oldest, so no free place takes it. */
describe("a note that shares only function words is not chosen", () => {
  const newest = ["aaaa bbbb", "cccc dddd", "eeee ffff"];
  const cases: Array<[string, string, string, string]> = [
    [
      "English",
      "Find the best hotel in Rome for the weekend",
      "Make the weekly price table for the shop",
      "Rome hotel with parking",
    ],
    [
      "Romance",
      "Trova un hotel per la persona che viene",
      "Prepara la tabella per la persona che sai",
      "Trova un hotel vicino",
    ],
    [
      "Germanic",
      "Finde ein Hotel und sag mir die Preise",
      "Schreib mir und der Bank eine Mail",
      "Die Preise vom Hotel",
    ],
    [
      "Slavic",
      "Найди отель для нас, когда будет время",
      "Напиши письмо для банка, когда будет ответ",
      "Отель и время заезда",
    ],
    [
      "Turkic",
      "Bizim için daha ucuz bir otel bul",
      "Bizim için daha kısa bir mektup yaz",
      "Ucuz otel listesi",
    ],
    [
      "Japanese",
      "ホテルを探してください",
      "手紙を書いてください",
      "ホテルの料金",
    ],
    ["Chinese", "请帮我订酒店", "请帮我写邮件", "订酒店的价格"],
  ];
  for (const [family, task, unrelated, related] of cases)
    test(family, () => {
      const same = (note: string) => note;
      expect(chooseNotes(task, [...newest, unrelated], same, 3)).toEqual(
        newest,
      );
      expect(chooseNotes(task, [...newest, related], same, 3)).toContain(
        related,
      );
    });
});
