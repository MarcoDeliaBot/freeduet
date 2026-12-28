/**
 * D455: whether a learned skill fits a handed-over task. Pure: no model call, no file, no database.
 *
 * Stricter than the notes' score (`note-score.ts`): a wrong note is one of three a member reads, a wrong skill is
 * steps it is asked to follow. A skill missed here can still be picked with `/`, so a miss is preferred.
 *
 * THE RULE. (1) Only words that carry meaning count (`../words.ts`). (2) The task holds two or more of the title's
 * meaningful words, where two pairs of Japanese or Chinese characters are two only if they share no character; or else
 * the whole title (a title of one spaced word needs that one and one more from "when to use").
 * (3) The title words it holds weigh at least `TITLE_SHARE_MIN` of all of them, a word weighing `ln(1 + N / df)`
 * over the person's notes and skills (N of them, df holding it). With few or none, the words weigh about alike and
 * (1) and (2) still hold.
 */
import { TASK_CHARS_MAX } from "../note-score";
import { meaningfulWords, noteWords } from "../words";

/** The part of the title's weight a task must hold: two words of three, three of five, not two of four. */
export const TITLE_SHARE_MIN = 0.6;

/**
 * The same word, or one with another short ending: four letters alike, then an ending of at most two on one side only
 * ("price", "prices"), or one letter for another ("prezzo", "prezzi"). Not "contract" and "contrast".
 */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  const [left, right] = [a.length - at, b.length - at];
  if (at < 4) return false;
  return (
    (left === 0 && right <= 2) ||
    (right === 0 && left <= 2) ||
    (left === 1 && right === 1)
  );
}

const PAIR = /^[\p{scx=Hani}\p{scx=Hira}\p{scx=Kana}]{2}$/u;

/**
 * How many words these are. A Japanese or Chinese word of three characters is two overlapping pairs: a pair that
 * starts with the last character of the one counted before it is the same word going on.
 */
function wordCount(words: readonly string[]): number {
  let count = 0;
  let last = "";
  for (const word of words) {
    const pair = PAIR.test(word);
    if (pair && last && Array.from(word)[0] === Array.from(last)[1]) continue;
    count += 1;
    last = pair ? word : "";
  }
  return count;
}

export type SkillWords = { title: string; summary: string };

/**
 * How well each skill fits the task, in the order given; 0 is "does not fit". `notes`: the text of this person's
 * indexed notes, for the weights only.
 */
export function scoreSkills(
  task: string,
  skills: readonly SkillWords[],
  notes: readonly string[],
): number[] {
  const asked = meaningfulWords(task.slice(0, TASK_CHARS_MAX));
  const held = (word: string) => asked.some((other) => sameWord(word, other));
  const documents = [
    ...notes,
    ...skills.map((skill) => `${skill.title}\n${skill.summary}`),
  ].map(noteWords);
  const weight = (word: string) => {
    const df = documents.filter((words) => words.has(word)).length;
    return Math.log(1 + documents.length / Math.max(df, 1));
  };
  return skills.map((skill) => {
    const title = meaningfulWords(skill.title);
    const shared = title.filter(held);
    if (shared.length === 0) return 0;
    if (shared.length < title.length && wordCount(shared) < 2) return 0;
    const other = meaningfulWords(skill.summary).filter(
      (word) => !title.includes(word),
    );
    const more = other.filter(held).length;
    if (title.length === 1 && more === 0) return 0;
    const sum = (words: string[]) =>
      words.reduce((total, word) => total + weight(word), 0);
    const share = sum(shared) / sum(title);
    // The margin is for the rounding of the sums: three words of five is 0.6.
    if (share < TITLE_SHARE_MIN - 1e-9) return 0;
    // The title counts more: "when to use" only tells two skills apart.
    return 2 * share + (other.length ? more / other.length : 0);
  });
}
