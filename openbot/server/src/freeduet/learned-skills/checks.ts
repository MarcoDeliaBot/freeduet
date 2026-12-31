/**
 * D449: the checks of a draft skill that need no model (docs/design/lessons-to-skills.md 4.3). Pure.
 *
 * A draft that fails here is REFUSED, never edited, and nothing of it is kept. A skill is steps in words and carries no
 * script (design section 10). The filters TRY to find command lines, links, addresses, long numbers and keys; they are not a proof (a name in plain words passes), which is why the person reads the whole
 * text before anything is active. A draft has no field for tools, and an extra field refuses it.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { cleanNoteText, isNoteId, type NoteTexts } from "../notebook";

export const LIMITS = {
  stepsMin: 3,
  stepsMax: 8,
  title: 80,
  summary: 200,
  step: 400,
  ifFails: 300,
  instructions: 2_000,
  quoteMin: 8,
  quoteMax: 140,
} as const;

const DRAFT = z
  .object({
    title: z.string(),
    /** "When to use". */
    summary: z.string(),
    steps: z.array(
      z
        .object({
          text: z.string(),
          member: z.string().max(200),
          noteId: z.string().max(100),
          quote: z.string(),
        })
        .strict(),
    ),
    /** What to do when a step fails. */
    ifFails: z.string(),
  })
  .strict();
export type Draft = z.infer<typeof DRAFT>;

export type Refusal =
  | "shape"
  | "steps"
  | "empty"
  | "length"
  | "line"
  | "hidden"
  | "link"
  | "address"
  | "number"
  | "secret"
  | "command"
  | "filtered";

const TLDS =
  "com|org|net|io|dev|it|eu|app|ai|co|me|ru|de|fr|uk|us|info|biz|xyz|pl|es|nl|ch|at|be|pt|se|no|dk|fi|gr|ie|cz|ro|hu|cn|jp|in|br|au|ca|mx|ar|za|kr|tr|ua|sh|gg|ly|to|tv|cc|so|tech|shop|site|online|store|cloud|agency";
const PATTERNS: readonly [Refusal, RegExp][] = [
  [
    "secret",
    /(?<![\w-])(?:sk-[\w-]{12,}|gh[pousr]_\w{16,}|github_pat_\w{16,}|xox[abeoprs]-[\w-]{8,}|AIza[\w-]{20,}|(?:AKIA|ASIA)[0-9A-Z]{16}|eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,})/,
  ],
  [
    "secret",
    /\bbearer\s+[\w.~+/=-]{16,}|\b(?:password|passwd|pwd|passphrase)["']?\s*[:=]\s*[^\s"',;<>]{3,}/i,
  ],
  ["address", /[^\s@]+@[^\s@]+\.[^\s@]+/],
  [
    "link",
    new RegExp(
      `[a-z][a-z0-9+.-]{1,15}://|\\bwww\\.|\\b(?:[a-z0-9-]+\\.)+(?:${TLDS})\\b|\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b`,
      "i",
    ),
  ],
  // A host with a path, whatever its ending.
  ["link", /(?:[\p{L}\p{N}-]+\.)+(?:\p{L}{2,}|xn--[a-z0-9-]+)(?::\d+)?\/\S/iu],
  ["number", /\d(?:[ ()./-]?\d){7,}/],
];
/** Characters a reader does not see; U+2800 is a blank that no class names. */
const HIDDEN = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/u;

/** Signs that only a command line or code has: shell operators, a call in code. */
const SHELL =
  /\||&&|\$\(|\$\{|`|>>|>\s*[~.\/]|\b[a-z_]\w*\.[a-z_]\w*\(|^\s*[$#>]\s/;
/**
 * An option of a command ("-rf", "--force"). Asked of a draft's lines and not of the name of a kind: German writes
 * "Posteingang und -ausgang" (D455).
 */
const OPTION = /(?:^|\s)--?[A-Za-z][\w-]*(?=$|[\s=.,;])/;
/** Programs whose name is no English word: a line that begins with one is a command, however it is written. */
const PROGRAM =
  /^(?:sudo|git|curl|wget|npm|npx|bunx|pnpm|pip3|python3|chmod|chown|mkdir|rmdir|rm|scp|ssh|kubectl|powershell|pwsh|apt-get|remove-item|invoke-webrequest|iex)(?=\s|$)/i;
/** Programs that are words too, or two letters: a command only as they are typed, in small letters. */
const TYPED =
  /^(?:node|docker|bash|sh|zsh|brew|bun|yarn|python|pip|apt|cargo|cd|ls|cp|mv|grep|sed|awk|tar)(?=\s)/;
/**
 * English verbs that are programs too ("Make", "Go", "Find", "Cut", "Sort" begin ordinary steps): a command only in
 * small letters AND with what a shell would take after them.
 */
const VERB =
  /^(?:(?:make\s+(?:install|build|test|clean|all|deploy|run)|go\s+(?:run|build|test|get|mod|install))(?=\s*$|\s+\S*[.\/=])|export\s+\w+=|(?:make|go|find|cut|sort|cat|echo|export|kill|touch|head|tail|open)\s+(?:[~.\/]\S*|\$\w+|\S+\.\w{1,5}(?=\s|$)))/;
/** A program and its own word, anywhere in a line. */
const CALL =
  /\b(?:git\s+(?:push|pull|reset|clone|commit|checkout|rebase|merge|clean)|(?:npm|pnpm|yarn|bun|pip3?|brew|apt|apt-get)\s+(?:install|run|exec|publish|remove|uninstall)|docker\s+(?:run|rm|exec|pull|compose)|rm\s+[~.\/*])/i;

/** Whether a line reads as a command or code. Each part after a colon, or after "run" and its like, is looked at too. */
function isCommand(plain: string, options: boolean): boolean {
  if (SHELL.test(plain) || CALL.test(plain)) return true;
  if (options && OPTION.test(plain)) return true;
  const parts = [
    plain,
    ...plain.split(/[:;]\s+/).slice(1),
    ...plain.split(/\b(?:run|execute|type|enter|paste)\s+/i).slice(1),
  ];
  return parts.some((part) => {
    const start = part.replace(/^[\s"'“‘(]+/, "");
    return PROGRAM.test(start) || TYPED.test(start) || VERB.test(start);
  });
}

function refusalOfText(text: string, options = true): Refusal | null {
  if (/[\n\r\u2028\u2029]/.test(text)) return "line";
  if (HIDDEN.test(text)) return "hidden";
  const plain = text.normalize("NFKC");
  if (isCommand(plain, options)) return "command";
  for (const [reason, pattern] of PATTERNS)
    if (pattern.test(plain)) return reason;
  // The notebook's own filters, as they are. Their command-line rule would take every step that begins "Make ..." or
  // "Go ..." for a command, so the mark in front turns it off; `isCommand` above is the draft's own rule for that.
  const marked = `» ${text}`;
  const unchanged = marked.normalize("NFKC").replace(/\s+/g, " ").trim();
  return cleanNoteText(marked, marked.length * 4) === unchanged
    ? null
    : "filtered";
}

/** The steps as the numbered instructions a member would read. */
export function instructionsOf(draft: Draft): string {
  return [
    ...draft.steps.map((step, at) => `${at + 1}. ${step.text}`),
    `When a step fails: ${draft.ifFails}`,
  ].join("\n");
}

/** The draft, its texts trimmed, or why it is refused. `input` is what a model sent. */
export function readDraft(
  input: unknown,
): { ok: true; draft: Draft } | { ok: false; reason: Refusal } {
  const parsed = DRAFT.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "shape" };
  const count = parsed.data.steps.length;
  if (count < LIMITS.stepsMin || count > LIMITS.stepsMax)
    return { ok: false, reason: "steps" };
  const draft: Draft = {
    title: parsed.data.title.trim(),
    summary: parsed.data.summary.trim(),
    ifFails: parsed.data.ifFails.trim(),
    steps: parsed.data.steps.map((step) => ({
      ...step,
      text: step.text.trim(),
    })),
  };
  const texts: [string, number][] = [
    [draft.title, LIMITS.title],
    [draft.summary, LIMITS.summary],
    [draft.ifFails, LIMITS.ifFails],
    ...draft.steps.map((step): [string, number] => [step.text, LIMITS.step]),
  ];
  for (const [text, max] of texts) {
    if (!text) return { ok: false, reason: "empty" };
    if (Array.from(text).length > max) return { ok: false, reason: "length" };
  }
  if (Array.from(instructionsOf(draft)).length > LIMITS.instructions)
    return { ok: false, reason: "length" };
  for (const [text] of texts) {
    const reason = refusalOfText(text);
    if (reason) return { ok: false, reason };
  }
  if (draft.steps.some((step) => !isNoteId(step.noteId) || !step.member))
    return { ok: false, reason: "shape" };
  return { ok: true, draft };
}

/** The cleaning's own placeholders: a quote made of them quotes nothing. */
const PLACEHOLDER =
  /\[(?:address|code|command|hidden|link|number|path|secret)\]/g;

/**
 * Whether `quote` is an exact part of one of the note's three texts, and long enough to say something. A quote with a
 * character the reader does not see never holds: the person reads it as the step's evidence.
 */
export function quoteHolds(quote: string, note: Omit<NoteTexts, "dropped">) {
  if (HIDDEN.test(quote)) return false;
  const said = Array.from(quote.replace(PLACEHOLDER, "").trim()).length;
  return (
    said >= LIMITS.quoteMin &&
    Array.from(quote).length <= LIMITS.quoteMax &&
    [note.asked, note.worked, note.corrected].some((text) =>
      text.includes(quote),
    )
  );
}

/** The longest name of a kind of work. */
export const KIND_MAX = 60;

/**
 * A model's name for a kind of work, cleaned as a note's text is, or null. The notebook's command-line rule is off (the
 * mark in front, on one line, as in `refusalOfText`): it would make "make invoices", "Make reports" and "go through
 * applications" one kind, "[command]" (D455). `kindAllowed` is what refuses a command.
 */
export function cleanKind(kind: unknown): string | null {
  if (typeof kind !== "string") return null;
  const marked = `» ${kind.replace(/\s+/g, " ").trim()}`;
  return (
    cleanNoteText(marked, KIND_MAX + 2)
      .replace(/^»/, "")
      .trim() || null
  );
}

/** A kind of work as S6 keeps and compares it: cleaned, one space between words, lower case. Null when empty. */
export function normalKind(kind: unknown): string | null {
  const clean = cleanKind(kind);
  return clean ? clean.toLowerCase().replace(/\s+/g, " ").trim() || null : null;
}

/**
 * A lesson's approval code as lessons.py makes it (`CODE_ALPHABET`: no 0, O, 1, I or L), in capitals or small letters,
 * as `approval_codes` takes it: never part of a kind's name. "L-Form" is no code.
 */
const LESSON_CODE =
  /(?<![A-Za-z0-9])L-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}(?![A-Za-z0-9])/i;

/**
 * D454: whether a model's name for a kind may be kept. It goes back into Iris's text every day, so it passes the code
 * filters of a draft's line (links, addresses, numbers, keys, commands, hidden characters) and holds no lesson code.
 */
export function kindAllowed(kind: string): boolean {
  const text = kind.trim();
  return (
    !LESSON_CODE.test(text.normalize("NFKC")) &&
    refusalOfText(text, false) === null
  );
}

/** The mark a deleted or unchanged kind leaves (D454) holds only this, no words. */
export function kindHash(kind: string): string {
  return createHash("sha256").update(kind, "utf8").digest("hex");
}

/** SHA-256 of the exact text the person would read and approve. */
export function fingerprint(text: {
  title: string;
  summary: string;
  instructions: string;
}): string {
  return createHash("sha256")
    .update(JSON.stringify([text.title, text.summary, text.instructions]))
    .digest("hex");
}
