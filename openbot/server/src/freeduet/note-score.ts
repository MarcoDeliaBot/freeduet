/**
 * D446: which notes a member reads before a task (docs/design/lessons-to-skills.md 3.2). Pure: no model call,
 * no file, no database.
 *
 * WORDS. Only those that carry meaning (`words.ts`, D456): NFKC, lower case, accents removed, three letters or more,
 * pairs of characters for Chinese and Japanese; no function words. WEIGHT of a word: `ln(1 + N / df)`, N the number of notes looked at and df how many hold the
 * word, so common words weigh little and no word list is needed. SCORE of a note: the weights of the words it
 * shares with the task, divided by the weights of all the task's words. Under two shared words it is 0.
 * CHOICE: the newest note, then the two best scores, free places filled with the next newest. With no match
 * that is the last three.
 *
 * LIMIT. A task and a note in two languages share few words.
 */

import { meaningfulWords } from "./words";

export { noteWords } from "./words";

/** The words two texts must share before a note counts as matching. */
export const SHARED_WORDS_MIN = 2;
/**
 * The task is cut to this many characters before anything normalises it: a task has no length limit of its own,
 * and normalising a long run of combining marks takes time that grows with the square of its length.
 */
export const TASK_CHARS_MAX = 4_000;
/** Notes chosen by score, beside the newest one. */
export const BEST_SCORED = 2;

/** The first `TASK_CHARS_MAX` characters, never half of one. */
function clipTask(task: string): string {
  // A character is at most two code units, so the first slice holds every one that can stay.
  return Array.from(task.slice(0, TASK_CHARS_MAX * 2))
    .slice(0, TASK_CHARS_MAX)
    .join("");
}

/** The score of each note against the task, in the order given. 0 is "no match". */
export function scoreNotes(task: string, notes: readonly string[]): number[] {
  const asked = new Set(meaningfulWords(clipTask(task)));
  const held = notes.map((note) => new Set(meaningfulWords(note)));
  const weights = new Map<string, number>();
  for (const word of asked) {
    const df = held.filter((words) => words.has(word)).length;
    // A word no note holds weighs like a word one note holds: it only scales every score of this task alike.
    weights.set(word, Math.log(1 + notes.length / Math.max(df, 1)));
  }
  const all = [...weights.values()].reduce((sum, weight) => sum + weight, 0);
  return held.map((words) => {
    const shared = [...asked].filter((word) => words.has(word));
    if (shared.length < SHARED_WORDS_MIN) return 0;
    return (
      shared.reduce((sum, word) => sum + (weights.get(word) ?? 0), 0) / all
    );
  });
}

/**
 * The notes to read, newest first. `notes` is this person's notes of this member, NEWEST FIRST. Equal scores
 * go to the newer note.
 */
export function chooseNotes<T>(
  task: string,
  notes: readonly T[],
  textOf: (note: T) => string,
  want: number,
): T[] {
  if (notes.length <= want) return [...notes];
  const scores = scoreNotes(task, notes.map(textOf));
  const chosen = new Set<number>([0]);
  const best = scores
    .map((score, at) => ({ score, at }))
    .filter((each) => each.at > 0 && each.score > 0)
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, Math.min(BEST_SCORED, want - 1));
  for (const { at } of best) chosen.add(at);
  for (let at = 1; chosen.size < want && at < notes.length; at += 1)
    chosen.add(at);
  return [...chosen].sort((a, b) => a - b).map((at) => notes[at] as T);
}
