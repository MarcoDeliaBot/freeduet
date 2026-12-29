/**
 * Seeded hostile mails: repeat counts, long values, nesting and marks, in attributes, styles, text and
 * MIME structure. The same seed gives the same mail.
 */

export function seeded(seed: number) {
  // Spread, so that neighbouring seeds do not start alike.
  let state = Math.imul(seed + 1, 0x9e3779b1) >>> 0 || 1;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0x1_0000_0000;
  };
  const int = (below: number) => Math.floor(next() * below);
  const pick = <T>(list: readonly T[]) => list[int(list.length)] as T;
  return { next, int, pick };
}

type Random = ReturnType<typeof seeded>;

/* Short pieces that are repeated: marks, brackets, escapes, separators. */
const ATOMS = [
  "a ",
  "1 ",
  "a",
  " ",
  "\n",
  "\t",
  ".a",
  "#b",
  "a.",
  "a{",
  "}",
  "{",
  "(",
  ")",
  ",",
  ";",
  ":",
  '"',
  "\\",
  "/*",
  "*/",
  "url(",
  "rgb(",
  "[",
  ">",
  "> ",
  "<",
  "&amp;",
  "&#x301;",
  "\u0301\u0316",
  "\uff9e\u0316",
  "\u00ad",
  "\u200b",
  "\ufffd",
  "\u4e2d",
  "\u4e2d\n",
  "\u0e01",
  "\ufdfa",
  "\uac00",
  "<b>",
  "</b>",
  "<div>",
  "</p>",
  "<p>x</p>",
  "<i></i>",
  "<li>x",
  "<ol reversed>",
  "<blockquote>",
  "<table><tr><td>",
  "<b id=1></p>",
  "http://a.example/ ",
  "www.a.example.......... ",
  "important ",
  "! ",
];

const PROPERTIES = [
  "color",
  "background",
  "background-color",
  "display",
  "font",
  "font-size",
  "transform",
  "clip",
  "margin-left",
];

/** A run of one or two atoms, `length` characters long. */
function run(random: Random, length: number): string {
  const unit =
    random.pick(ATOMS) + (random.next() < 0.3 ? random.pick(ATOMS) : "");
  return unit.repeat(Math.max(1, Math.floor(length / unit.length)));
}

/** A document of about `size` characters. */
export function hostileHtml(random: Random, size: number): string {
  const long = () =>
    run(random, random.pick([10, 300, 3_000, 30_000, size / 2]));
  const value = () =>
    `${random.pick(["", "rgb(", "url(", "#", "hsl("])}${long().replace(/"/g, "'")}${random.pick(["", ")"])}`;
  const shapes = [
    () =>
      `<style>${random.pick(["*", "p", ".a", "[x]", "p.a b", long()])}{${random.pick(PROPERTIES)}:${value()}}</style>`,
    () =>
      `<style>${`${random.pick(["p", ".a", "i.a.b", "a b"])},`.repeat(random.int(3_000))}q{${random.pick(PROPERTIES)}:${value()}}</style>`,
    () => `<style>@media ${long()}{p{color:red}}</style>`,
    () => `<p style="${random.pick(PROPERTIES)}:${value()}">t</p>`,
    () =>
      `<p ${random.pick(["class", "id", "color", "bgcolor", "title", "href", "start", "value"])}="${long().replace(/"/g, "'")}">t</p>`,
    () =>
      `<font class="${long().replace(/"/g, "'")}"></p>${"<p>x</p>".repeat(random.int(3_000))}`,
    () => `<${"a".repeat(random.int(5_000))} x${long()}>`,
    () => `<p>${long()}</p>`,
    () => `<div hidden>${long()}</div>`,
    () => "<i></i>".repeat(random.int(20_000)),
    () =>
      random
        .pick(["<div>", "<blockquote>", "<b>", "<ol>", "<table><tr><td>"])
        .repeat(random.pick([10, 500, 5_000])),
    () => `<ol start="999999999">${"<li>x".repeat(random.int(5_000))}</ol>`,
  ];
  let out = "";
  const parts = 1 + random.int(5);
  for (let at = 0; at < parts; at++) out += random.pick(shapes)();
  // Some mails are one shape again and again, up to the size.
  if (random.next() < 0.3 && out.length > 0)
    out = out.repeat(Math.max(1, Math.floor(size / out.length)));
  return out.slice(0, size);
}

export function hostilePlain(random: Random, size: number): string {
  return random.next() < 0.3 ? "hello" : run(random, size);
}

/** A raw mail whose parts are nested `depth` deep and repeated, with `html` in one of them. */
export function hostileRaw(
  random: Random,
  html: string,
  plain: string,
): string {
  const leaf = (type: string, text: string) =>
    `Content-Type: ${type}; charset=utf-8\r\n\r\n${text}\r\n`;
  const wrap = (parts: string[], boundary: string) =>
    `Content-Type: multipart/mixed; boundary="${boundary}"\r\n\r\n${parts.map((part) => `--${boundary}\r\n${part}`).join("")}--${boundary}--\r\n`;
  const many = random.pick([0, 10, 3_000]);
  let inner = wrap(
    [
      ...Array.from({ length: many }, () =>
        leaf(random.pick(["x/y", "text/plain", "multipart/a"]), ""),
      ),
      leaf("text/plain", plain),
      leaf("text/html", html),
    ],
    "b0",
  );
  const depth = random.pick([0, 1, 4, 200]);
  for (let at = 1; at <= depth; at++) inner = wrap([inner], `b${at}`);
  return random.next() < 0.2 ? `${run(random, 2_000)}\r\n${inner}` : inner;
}
