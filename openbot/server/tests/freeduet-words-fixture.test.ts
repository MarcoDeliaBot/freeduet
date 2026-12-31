import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { meaningfulWords, noteWords } from "../src/freeduet/words";

/** D463: agent-freeduet has these rules in Python (freeduet/words.py) and reads the same fixture. */
const rows = JSON.parse(
  readFileSync(
    join(
      import.meta.dir,
      "../../agent-freeduet/tests/fixtures/meaningful-words.json",
    ),
    "utf8",
  ),
) as { text: string; words: string[]; meaningful: string[] }[];

test("words.ts reads the shared texts as the Python copy does", () => {
  expect(rows.length).toBeGreaterThanOrEqual(20);
  for (const row of rows) {
    expect([...noteWords(row.text)]).toEqual(row.words);
    expect(meaningfulWords(row.text)).toEqual(row.meaningful);
  }
});
