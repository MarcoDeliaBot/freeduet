/**
 * D449: the checks of a draft skill that need no model (docs/design/lessons-to-skills.md 4.3). Pure.
 *
 * A draft that fails here is REFUSED, never edited, and nothing of it is kept. The filters TRY to find links, addresses,
 * long numbers and keys; they are not a proof (a name in plain words passes), which is why the person reads the whole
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
  ["number", /\d(?:[ ()./-]?\d){7,}/],
];
const HIDDEN = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/u;

function refusalOfText(text: string): Refusal | null {
  if (/[\n\r\u2028\u2029]/.test(text)) return "line";
  if (HIDDEN.test(text)) return "hidden";
  const plain = text.normalize("NFKC");
  for (const [reason, pattern] of PATTERNS)
    if (pattern.test(plain)) return reason;
  // The notebook's own filters, as they are. The mark in front keeps a step that begins "Make ..." or "Go ..." from
  // reading as a command line.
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

/** Whether `quote` is an exact part of one of the note's three texts, and long enough to say something. */
export function quoteHolds(quote: string, note: Omit<NoteTexts, "dropped">) {
  const said = Array.from(quote.replace(PLACEHOLDER, "").trim()).length;
  return (
    said >= LIMITS.quoteMin &&
    Array.from(quote).length <= LIMITS.quoteMax &&
    [note.asked, note.worked, note.corrected].some((text) =>
      text.includes(quote),
    )
  );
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
