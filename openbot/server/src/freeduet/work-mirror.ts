/**
 * The one-way mirror on a colleague's work (D189): what a hand-off's own run is doing, shown read-only.
 *
 * WHAT IT IS. A hand-off runs in a scratch thread that no chat shows (`agents/handoff-delivery.ts`), so the
 * colleague's own chat looks empty while he works. `handoff-delivery.ts` already feeds a small in-memory note per
 * running hop (`work-status.ts`, D168). This file adds the other half of that note, a short list of steps (what the
 * colleague said, which tool he used), and turns a hop's row and note into the view the route returns.
 *
 * WHY IN MEMORY AND NOT THE THREAD. The hop's thread id is minted per delivery and is not kept on the hop row, and
 * the thread lives in the platform's own store. Reading it back would mean a new link from hop to thread and a read
 * of a store this file does not own. The note is the same one the "Working now" strip already reads: lost on a
 * restart (then the view shows the state and the task and no steps, and says so), bounded, and filtered here
 * ONCE, when a step is written, so no later reader can forget to.
 *
 * WHAT IS KEPT OUT, AND WHY. A step is `{ at, role, text?, tool?, label? }` and nothing else:
 *  - a tool step holds the tool's NAME (reduced to letters, digits, `_`, `-`, `.`, at most 48 characters, the
 *    `mcp__server__` prefix dropped) and the plain label `stepLabel` makes from it. Never the tool's arguments or
 *    its result: the delivery hook never hands them over, so they cannot be here;
 *  - a message step holds what the colleague SAID, run through `plainClip`: code and command lines, links, bare
 *    domains, addresses, file paths and anything that looks like a key or a token are replaced by a short
 *    placeholder, then clipped. The D168 card never shows these either, and the page is a window for watching
 *    progress, not for reading a file name, a command or a secret off the screen.
 * D448: the value that goes with a password word is hidden in the app's twelve languages, and characters that show
 * nothing are taken out first (`secret-phrases.ts`).
 * `plainClip` is a filter that TRIES to hide these, not a proof: a secret written as ordinary words passes, and a bare host
 * with a rare ending (`bank.example`) is left as it is, because hiding every dotted word would hide ordinary sentences. That is why the route only
 * answers the person who owns the conversation, and why the steps are clipped and capped.
 */

import { hideSecrets, visibleText } from "./secret-phrases";

/** Steps kept per running hop in memory; the oldest drop first. */
export const STEPS_KEPT = 100;

/** Steps one answer returns (the newest); `more` says when others exist. */
export const STEPS_SERVED = 40;

/** Longest message step, in characters, after the filter. */
export const STEP_TEXT_MAX = 400;

/** Longest task text the view returns, in characters, after the filter. */
export const TASK_TEXT_MAX = 1500;

export type MirrorStep = {
  at: number;
  role: "assistant" | "tool";
  /** A message the colleague said, filtered by `plainClip`. */
  text?: string;
  /** A tool NAME, reduced; never its arguments or result. */
  tool?: string;
  /** The plain label of the tool step (`stepLabel`). */
  label?: string;
};

/** A tool name reduced to what can be a name: no prefix, no path, no spaces, bounded. */
export function plainToolName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const last = raw.split("__").pop() ?? "";
  return last.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 48);
}

const COMMAND_WORDS =
  /^\s*(?:[$#>]\s|(?:sudo|npm|npx|bun|bunx|yarn|pnpm|git|curl|wget|pip3?|python3?|node|docker|rm|cd|ls|cat|chmod|chown|apt(?:-get)?|brew|bash|sh|make|cargo|go|ssh|scp|mv|cp|mkdir|echo|export)\s)/i;

const DOMAIN_PART = /@[\w-]+(?:\.[\w-]+)+/y;
const LOCAL_PART = /[\w.+-]/;

/**
 * Addresses hidden as `/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g` hides them, "a@b.com+c@d.example" both, read once: from each "@"
 * back to where the last address ended.
 */
function hideAddresses(text: string): string {
  let out = "";
  let written = 0;
  for (
    let at = text.indexOf("@");
    at >= 0;
    at = text.indexOf("@", Math.max(at + 1, written))
  ) {
    let from = at;
    while (from > written && LOCAL_PART.test(text[from - 1] ?? "")) from -= 1;
    DOMAIN_PART.lastIndex = at;
    if (from === at || !DOMAIN_PART.test(text)) continue;
    out += `${text.slice(written, from)}[address]`;
    written = DOMAIN_PART.lastIndex;
  }
  return out + text.slice(written);
}

/** The rules that hide what must not be read off a screen. Each one's time grows with the length (D448). */
function hideAll(text: string): string {
  let out = text
    .replace(/```[\s\S]*?(?:```|$)/g, " [code] ")
    .replace(/`[^`\n]*`/g, " [code] ")
    .split("\n")
    .map((line) => (COMMAND_WORDS.test(line) ? "[command]" : line))
    .join("\n");
  // The lookbehinds let a match start only where a run starts: without them a long run of dots is read once per dot.
  // One space between words first: a password rule looks only so far after its word.
  out = hideSecrets(out.replace(/\s+/g, " "), (run) => hideToken(run) !== run)
    .replace(/\b[a-z][a-z0-9+.-]{1,15}:\/\/\S+/gi, "[link]")
    .replace(/\bwww\.\S+/gi, "[link]");
  // A domain is tried once for each chain of words and dots, from its first word: "-mysite.com" starts at "m".
  out = hideAddresses(out).replace(
    /\b(?=\w)(?<!\w-*(?:\.-*)?)[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|io|dev|it|eu|app|ai|co|me|ru|de|fr|uk|us|info|biz|xyz)\b(?:[/:?#]\S*)?/gi,
    "[link]",
  );
  return out.split(/(\s+)/).map(hideToken).join("");
}

/** One run of characters that is a key or a path is hidden whole. */
function hideToken(token: string): string {
  if (/^\s*$/.test(token)) return token;
  const bare = token.replace(/^[("'[]+|(?<![)"'\],.;:!?])[)"'\],.;:!?]+$/g, "");
  if (/^(?:sk-|ghp_|gho_|xox[abp]-|AKIA|eyJ)/.test(bare)) return "[secret]";
  if (
    bare.length >= 20 &&
    /^[A-Za-z0-9_\-+=.]+$/.test(bare) &&
    /\d/.test(bare) &&
    /[A-Za-z]/.test(bare)
  )
    return "[secret]";
  if (/[\\/]/.test(bare)) {
    const separators = (bare.match(/[\\/]/g) ?? []).length;
    const pathLike =
      /^(?:[~./\\]|[A-Za-z]:)/.test(bare) ||
      separators >= 2 ||
      /[\\/][^\\/]*\.[A-Za-z0-9]{1,8}$/.test(bare);
    if (pathLike) return "[path]";
  }
  return token;
}

/** A number run that could be a phone, a card or an account: asked about a piece that a control character cut. */
const DIGITS = /\d(?:[ ().-]*\d){7}/;

/**
 * A short, plain version of a text: see the file comment for what is replaced. Pure. The result is at most `max`
 * characters (counting code points), whitespace collapsed.
 */
export function plainClip(text: unknown, max: number): string {
  if (typeof text !== "string") return "";
  const seen = visibleText(
    text,
    (joined) =>
      DIGITS.test(joined) ||
      COMMAND_WORDS.test(`${joined} `) ||
      hideAll(joined) !== joined,
  );
  const clip = (value: string) => {
    const out = value.replace(/\s+/g, " ").trim();
    const chars = Array.from(out);
    return chars.length <= max ? out : `${chars.slice(0, max - 1).join("")}…`;
  };
  // A clip can leave a piece that a rule reads differently ("[hidd…"), and a placeholder is longer than some values:
  // the short result is read again until it stays as it is, so cleaning it later changes nothing.
  let result = clip(hideAll(seen));
  for (let pass = 0; pass < 4; pass += 1) {
    const again = clip(hideAll(result));
    if (again === result) break;
    result = again;
  }
  return result;
}
