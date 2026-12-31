import { useSyncExternalStore } from "react";

/**
 * D506: how Chat opens when something waits for the person, and whether an email or any other action
 * that should be read first can be allowed from that first screen. Two choices of the person's, kept in
 * this browser like the theme. They change what is drawn and nothing else: which actions wait for a yes,
 * and what a yes does, stay the server's.
 */
export const OPENING_LOOKS = ["lake", "plain", "off"] as const;
export type OpeningLook = (typeof OPENING_LOOKS)[number];
export const OPENING_ANSWERS = ["review", "direct"] as const;
export type OpeningAnswer = (typeof OPENING_ANSWERS)[number];
export type OpeningChoice = { look: OpeningLook; answer: OpeningAnswer };

export const OPENING_LOOK_KEY = "freeduet.opening.look";
export const OPENING_ANSWER_KEY = "freeduet.opening.answer";
export const DEFAULT_OPENING: OpeningChoice = {
  look: "lake",
  answer: "review",
};

const kept = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** Anything unknown reads as the default, which for the answer is the careful one. */
export function parseOpening(
  look: string | null,
  answer: string | null,
): OpeningChoice {
  return {
    look: OPENING_LOOKS.find((one) => one === look) ?? DEFAULT_OPENING.look,
    answer:
      OPENING_ANSWERS.find((one) => one === answer) ?? DEFAULT_OPENING.answer,
  };
}

const listeners = new Set<() => void>();
/** Used where the browser keeps nothing: the choice then lasts until the page is reloaded. */
let unsaved: Partial<OpeningChoice> = {};
let last = DEFAULT_OPENING;

export function readOpening(): OpeningChoice {
  const stored = parseOpening(kept(OPENING_LOOK_KEY), kept(OPENING_ANSWER_KEY));
  const next = { ...stored, ...unsaved };
  // The same object while nothing changed, as `useSyncExternalStore` asks.
  if (next.look !== last.look || next.answer !== last.answer) last = next;
  return last;
}

function save(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function setOpening(change: Partial<OpeningChoice>): void {
  if (change.look) {
    const { look: _look, ...rest } = unsaved;
    unsaved = save(OPENING_LOOK_KEY, change.look)
      ? rest
      : { ...rest, look: change.look };
  }
  if (change.answer) {
    const { answer: _answer, ...rest } = unsaved;
    unsaved = save(OPENING_ANSWER_KEY, change.answer)
      ? rest
      : { ...rest, answer: change.answer };
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab of the same browser.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useOpening(): OpeningChoice {
  return useSyncExternalStore(subscribe, readOpening, () => DEFAULT_OPENING);
}
