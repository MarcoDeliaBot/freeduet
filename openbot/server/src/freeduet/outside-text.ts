/**
 * D443. Characters that can hide words from the person and still reach the model, taken out of what a model reads.
 *
 * The same rules as `agent-freeduet/freeduet/outside_text.py` (D440), which says which characters go, which are made visible
 * and which a language or an emoji keeps. The two are held together by one file of cases that both test suites read
 * (`agent-freeduet/tests/fixtures/outside_text_cases.json`): a rule changes in both places, or a suite fails.
 *
 * Only ever for the copy a model gets (outside-text-model.ts). Nothing stored or shown to the person goes through here.
 */

const JOINERS = new Set(["\u200c", "\u200d"]);
const MARKS = new Set(["\u200e", "\u200f", "\u061c"]);
const OVERRIDES = new Set(["\u202d", "\u202e"]);
const DIRECTION = new Set([
  ...MARKS,
  "\u202a",
  "\u202b",
  "\u202c",
  "\u2066",
  "\u2067",
  "\u2068",
  "\u2069",
]);
const tagged = (name: string) =>
  [...name]
    .map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0)))
    .join("");
const FLAGS = new Set(
  ["gbeng", "gbsct", "gbwls"].map((name) => `${tagged(name)}\u{e007f}`),
);

type Ranges = readonly (readonly [number, number])[];
/** Scripts written with joiners, as in outside_text.py. */
const JOINING: Ranges = [
  [0x0590, 0x08ff],
  [0x0900, 0x0dff],
  [0x0f00, 0x109f],
  [0x1780, 0x18af],
  [0x1900, 0x1cff],
  [0xa800, 0xabff],
  [0xfb1d, 0xfdff],
  [0xfe70, 0xfefc],
  [0x10a00, 0x11fff],
  [0x1e800, 0x1e95f],
];
const CJK: Ranges = [
  [0x3400, 0x9fff],
  [0xf900, 0xfaff],
  [0x20000, 0x3ffff],
];
const NO_SPACES: Ranges = [
  [0x0e00, 0x0eff],
  [0x1000, 0x109f],
  [0x1780, 0x17ff],
]; // Thai, Lao, Myanmar, Khmer
const HANGUL_JAMO: Ranges = [[0x1100, 0x11ff]];
const MONGOLIAN: Ranges = [[0x1800, 0x18af]];
const SELECTABLE: Ranges = [
  [0x1000, 0x109f],
  [0xa840, 0xa87f],
  [0x10ac0, 0x10aff],
];

/**
 * The characters whose Unicode bidirectional class is R or AL, which JavaScript cannot ask for. Made from Python's
 * `unicodedata` (Unicode 15.0); `agent-freeduet/tests/test_outside_text_d443.py` compares it with every code point.
 */
const RIGHT_TO_LEFT_TABLE =
  "5be 5c0 5c3 5c6 5d0-5ea 5ef-5f4 608 60b 60d 61b-64a 66d-66f 671-6d5 6e5-6e6 6ee-6ef 6fa-70d 70f-710 712-72f 74d-7a5 7b1 " +
  "7c0-7ea 7f4-7f5 7fa 7fe-815 81a 824 828 830-83e 840-858 85e 860-86a 870-88e 8a0-8c9 200f fb1d fb1f-fb28 fb2a-fb36 " +
  "fb38-fb3c fb3e fb40-fb41 fb43-fb44 fb46-fbc2 fbd3-fd3d fd50-fd8f fd92-fdc7 fdf0-fdfc fe70-fe74 fe76-fefc 10800-10805 " +
  "10808 1080a-10835 10837-10838 1083c 1083f-10855 10857-1089e 108a7-108af 108e0-108f2 108f4-108f5 108fb-1091b 10920-10939 " +
  "1093f 10980-109b7 109bc-109cf 109d2-10a00 10a10-10a13 10a15-10a17 10a19-10a35 10a40-10a48 10a50-10a58 10a60-10a9f " +
  "10ac0-10ae4 10aeb-10af6 10b00-10b35 10b40-10b55 10b58-10b72 10b78-10b91 10b99-10b9c 10ba9-10baf 10c00-10c48 10c80-10cb2 " +
  "10cc0-10cf2 10cfa-10d23 10e80-10ea9 10ead 10eb0-10eb1 10f00-10f27 10f30-10f45 10f51-10f59 10f70-10f81 10f86-10f89 " +
  "10fb0-10fcb 10fe0-10ff6 1e800-1e8c4 1e8c7-1e8cf 1e900-1e943 1e94b 1e950-1e959 1e95e-1e95f 1ec71-1ecb4 1ed01-1ed3d " +
  "1ee00-1ee03 1ee05-1ee1f 1ee21-1ee22 1ee24 1ee27 1ee29-1ee32 1ee34-1ee37 1ee39 1ee3b 1ee42 1ee47 1ee49 1ee4b " +
  "1ee4d-1ee4f 1ee51-1ee52 1ee54 1ee57 1ee59 1ee5b 1ee5d 1ee5f 1ee61-1ee62 1ee64 1ee67-1ee6a 1ee6c-1ee72 1ee74-1ee77 " +
  "1ee79-1ee7c 1ee7e 1ee80-1ee89 1ee8b-1ee9b 1eea1-1eea3 1eea5-1eea9 1eeab-1eebb";
// One character class, so a long line is not looked up range by range.
const RIGHT_TO_LEFT = new RegExp(
  `[${RIGHT_TO_LEFT_TABLE.split(" ")
    .map((range) =>
      range
        .split("-")
        .map((point) => `\\u{${point}}`)
        .join("-"),
    )
    .join("")}]`,
  "u",
);

/** Everything `cleanOutsideText` looks at; a text with none of these comes back as it is. */
const SUSPECT_CLASS =
  "[\\u00ad\\u034f\\u061c\\u115f\\u1160\\u180b-\\u180f\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u206f\\u3164\\ufe00-\\ufe0f" +
  "\\ufeff\\uffa0\\ufff0-\\ufffb\\u{1bca0}-\\u{1bca3}\\u{1d173}-\\u{1d17a}\\u{e0000}-\\u{e0fff}]";
const SUSPECT = new RegExp(SUSPECT_CLASS, "u");
const EVERY_SUSPECT = new RegExp(SUSPECT_CLASS, "gu");
/** Python's `str.isspace`, which is not JavaScript's `\s`. */
const SPACE =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the separators Python counts as white space.
  /^[\t-\r\u001c- \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]$/u;

const code = (char: string) => char.codePointAt(0) ?? 0;

function within(char: string, ranges: Ranges): boolean {
  if (!char) return false;
  const point = code(char);
  return ranges.some(([low, high]) => low <= point && point <= high);
}

function pictograph(char: string): boolean {
  if (!char) return false;
  const point = code(char);
  return /\p{So}/u.test(char) || (point >= 0x1f000 && point <= 0x1faff);
}

function joins(before: string, after: string): boolean {
  if (JOINERS.has(before)) return false;
  if (
    (pictograph(before) ||
      before === "\ufe0f" ||
      within(before, [[0x1f3fb, 0x1f3ff]])) &&
    pictograph(after)
  )
    return true;
  return [before, after].some(
    (char) => within(char, JOINING) && /^[\p{L}\p{M}\p{N}]/u.test(char),
  );
}

/** Whether a variation selector after `before` can change how it is drawn. */
function selects(before: string, selector: string): boolean {
  if (!before || SPACE.test(before) || SUSPECT.test(before)) return false;
  const point = code(selector);
  if (point >= 0x180b && point <= 0x180f) return within(before, MONGOLIAN);
  if (within(before, CJK)) return true;
  if (point > 0xffff) return false;
  return (
    /\p{S}/u.test(before) ||
    "\u203c\u2049\u3030\u303d".includes(before) ||
    within(before, SELECTABLE) ||
    (selector === "\ufe0f" && "#*0123456789".includes(before))
  );
}

/**
 * Where, from `index` on, the first character that stays in the text is, and that character: what a joiner or a word break
 * really stands before. The caller keeps the answer while its place is still ahead, so a long run of invisible characters is
 * read once, not once for each of them.
 */
function nextKept(
  line: readonly string[],
  from: number,
  rightToLeft: boolean,
): [number, string] {
  let index = from;
  for (; index < line.length; index += 1) {
    const char = line[index] as string;
    if (OVERRIDES.has(char) || (code(char) >= 0xe0000 && code(char) <= 0xe007f))
      return [index, "["];
    if (!SUSPECT.test(char) || (rightToLeft && DIRECTION.has(char)))
      return [index, char];
  }
  return [index, ""];
}

const isTag = (char: string | undefined) =>
  char !== undefined && code(char) >= 0xe0000 && code(char) <= 0xe007f;

function cleanedLine(text: string): string {
  if (!SUSPECT.test(text)) return text;
  // By code point, as Python reads a string.
  const line = Array.from(text);
  // A direction mark is what is being judged, so it never makes its own line a right-to-left one.
  const rightToLeft = line.some(
    (char) => !MARKS.has(char) && RIGHT_TO_LEFT.test(char),
  );
  const out: string[] = [];
  /** The last code point written. */
  let before = "";
  const write = (piece: string, last = piece) => {
    out.push(piece);
    before = last;
  };
  let index = 0;
  let keptAt = -1;
  let kept = "";
  while (index < line.length) {
    const char = line[index] as string;
    const point = code(char);
    let after = "";
    if ("\u200b\u200c\u200d\u115f\u1160".includes(char)) {
      if (keptAt <= index)
        [keptAt, kept] = nextKept(line, index + 1, rightToLeft);
      after = kept;
    }
    if (isTag(char)) {
      let end = index;
      while (isTag(line[end])) end += 1;
      const run = line.slice(index, end).join("");
      if (before === "\u{1f3f4}" && FLAGS.has(run)) write(run, "\u{e007f}");
      else write(`[hidden characters removed: ${end - index}]`, "]");
      index = end;
      continue;
    }
    index += 1;
    if (!SUSPECT.test(char)) {
      write(char);
    } else if (JOINERS.has(char)) {
      if (before && joins(before, after)) write(char);
    } else if (OVERRIDES.has(char)) {
      write(`[U+${point.toString(16).toUpperCase().padStart(4, "0")}]`, "]");
    } else if (DIRECTION.has(char)) {
      if (rightToLeft && char !== before) write(char);
    } else if (
      (point >= 0xfe00 && point <= 0xfe0f) ||
      (point >= 0x180b && point <= 0x180f) ||
      (point >= 0xe0100 && point <= 0xe01ef)
    ) {
      if (point === 0x180e) {
        if (within(before, MONGOLIAN)) write(char);
      } else if (selects(before, char)) write(char);
    } else if (char === "\u200b") {
      if (within(before, NO_SPACES) && within(after, NO_SPACES)) write(char);
    } else if (char === "\u115f" || char === "\u1160") {
      if (within(before, HANGUL_JAMO) || within(after, HANGUL_JAMO))
        write(char);
    }
    // Everything else suspect shows nothing and no language needs it: left out.
  }
  return out.join("");
}

/** How often a line is read before what is still suspect in it is simply taken out, as in outside_text.py. */
const PASSES = 4;

function settled(text: string): string {
  let line = text;
  for (let pass = 0; pass < PASSES; pass += 1) {
    const again = cleanedLine(line);
    if (again === line) return line;
    line = again;
  }
  return line.replace(EVERY_SUSPECT, "");
}

/** `text` as a model may read it. The same text back when there is nothing hidden in it; cleaning twice changes nothing. */
export function cleanOutsideText(text: string): string {
  if (!SUSPECT.test(text)) return text;
  return text.split("\n").map(settled).join("\n");
}
