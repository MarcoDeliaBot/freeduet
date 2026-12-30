/**
 * What a mail shows, and what it only holds (D465). One reading for every place that hands a mail's
 * text to a model: the two Gmail connections and the email trigger.
 *
 * A mail is something anyone can send. Its HTML can carry text the person's mail program never draws,
 * and its plain-text copy can say something else than the HTML the person reads. The text a person
 * sees comes first; the rest comes after it, under a line only this module can write.
 *
 * Reading is synchronous, so what one mail can cost is bounded: long values are cut where they come
 * in, the size read and the shape of the document are limited, and one {@link Budget} counts the work
 * done and watches the clock. {@link mailText} does not throw for anything a mail holds.
 *
 * There is no browser and no layout here. The HTML is parsed with parse5 (the HTML5 parser, so the tree
 * is the one a browser would build) and judged from inline styles, a few attributes and the simple rules
 * of its own `<style>` elements.
 *
 * Judged not shown: `display:none`, `visibility` hidden or collapse, opacity of 0.05 or less, a font
 * under 2px, a box of 1px or less that clips what is in it, `clip`, `clip-path` or a scale of 0 leaving
 * nothing, a place 500px or more off the left or top, transparent text, text in the colour of its
 * background (white when the mail names none), the `hidden` attribute and a closed `details`.
 * Comments, `<head>`, `<title>`, `<style>` and `<script>` are not read at all, as before. The screen
 * judged for is a desktop one.
 *
 * This is a reading of the mail's own markup, not a rendering of it: it does not find every way a mail
 * can keep text from a person's eyes.
 */
import { defaultTreeAdapter, Parser, type DefaultTreeAdapterMap } from "parse5";
import { cutAt } from "../well-formed";
import { afterLink, LINKS_CHARS, sameForm, targetOf } from "./mail-links";

type Node = DefaultTreeAdapterMap["node"];
type Element = DefaultTreeAdapterMap["element"];

/**
 * Opens the part of a mail's text a person does not see. Its brackets are taken out of the mail. The
 * masking of secrets can take the first word after "Password:" in the JSON a model is handed, so the
 * line starts with words whose loss does not turn its meaning round.
 */
export const NOT_SHOWN_MARKER =
  "\u27e6 HIDDEN TEXT: a person does not see what follows \u27e7";
/** The whole marked part is no longer than this, its marker included. */
export const NOT_SHOWN_MAX = 2_000;
const NOT_SHOWN_CUT = "\n(more text that is not shown was left out)";
const PLAIN_ONLY = "(only in the mail's plain-text copy)";
const HTML_HIDDEN = "(in the mail's HTML, hidden)";
const ADDRESSES = "(link addresses, as the mail's plain-text copy writes them)";
const MORE_ADDRESSES = "\n(more addresses were left out)";
export const UNREAD = "\u27e6 This mail's text could not be read \u27e7";
export const ATTACHED_HEADING = "\u27e6 Attached message \u27e7";
/** The plain-text copy is the body because the HTML cannot be. */
export const PLAIN_KEPT =
  "\u27e6 The person may not see this text: it is the mail's plain-text copy, and its HTML version shows no text or could not be read in full \u27e7";
export const PARTLY_READ =
  "\u27e6 The mail's HTML could not be read in full: the person may not see some of this text \u27e7";

/** The most HTML that is parsed. A longer body is read up to here. */
export const HTML_MAX_CHARS = 2_000_000;
/** The most of a plain-text copy that is held against the HTML. */
const PLAIN_MAX_CHARS = 100_000;
const MAX_DEPTH = 512;
const MAX_NODES = 100_000;
const MAX_ATTRIBUTES = 300;
const MAX_ALL_ATTRIBUTES = 200_000;
const MAX_CSS_CHARS = 500_000;
const MAX_SELECTOR_CHARS = 200;
const MAX_SELECTORS = 10_000;
const MAX_COMPOUND_RULES = 100;
const MAX_CLASSES = 100;
/** A desktop screen is at least this wide, so a `min-width` query up to here holds. */
const DESKTOP_WIDTH = 800;

/* Lengths a value is cut to where it comes in, so that no single step works on a long one. */
const MAX_NAME_CHARS = 100;
const MAX_ATTRIBUTE_CHARS = 2_000;
const MAX_STYLE_CHARS = 8_000;
const MAX_SHORT_CHARS = 200;
const MAX_VALUE_CHARS = 300;
const MAX_WORD_CHARS = 200;
/** Quotation marks written in front of a line, however deep the quotations go. */
const MAX_QUOTE = 5;

/* More than 30 combining marks in a row is no text; reordering them is slow. */
const MARKS = /([\p{M}\uff9e\uff9f]{30})[\p{M}\uff9e\uff9f]+/gu;
const tame = (text: string) => text.replace(MARKS, "$1");

/**
 * The work one mail may cost, in units of a few nanoseconds. Parsing may take the first part of it, so
 * that what was parsed can still be read.
 */
const WORK = 80_000_000;
const PARSE_WORK = 48_000_000;
/** The time one mail may take, attached messages included; parsing has the first part of it. */
export const DEADLINE_MS = 1_500;
const PARSE_DEADLINE_MS = 1_000;

class TooComplex extends Error {}

export type Clock = () => number;

/** The work done on one mail and the time it took. Every long loop charges it, by length. */
export class Budget {
  private used = 0;
  private readonly start: number;
  constructor(private readonly now: Clock = () => performance.now()) {
    this.start = now();
  }
  spend(units: number, most = WORK): void {
    this.used += units;
    const time = most === PARSE_WORK ? PARSE_DEADLINE_MS : DEADLINE_MS;
    if (this.used > most || this.now() - this.start > time)
      throw new TooComplex();
  }
}

/** The brackets of this module's lines, and the look-alike pair, written as plain brackets. */
export function unmarked(text: string): string {
  return text.replace(/[\u27e6\u301a]/g, "[").replace(/[\u27e7\u301b]/g, "]");
}

/** Stand where a quotation opens and closes until its lines are marked. */
const QUOTE = "\uE002";
const UNQUOTE = "\uE003";

/** Stands where a link's address goes, until the text has been cut to its room. */
const LINK = "\uE004";
const WORDS_CHARS = 500;
/** The most of a picture's description that is written. */
const ALT_CHARS = 60;

/** Stands between two cells of a table row until the text is tidied; no mail text can hold it. */
const CELL = "\uE000";

function tidy(text: string): string {
  return (
    text
      .replace(/\r\n?/g, "\n")
      .replace(/[ \t\f\v\u00a0]+/g, " ")
      .replace(/ *\uE000 */g, CELL)
      // Empty cells at the end of a line move nothing; those before a figure keep its column.
      .replace(/(?<!\uE000)\uE000+(?=\n|$)/g, "")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/^[ \n]+|[ \n]+$/g, "")
      .replaceAll(CELL, "\t")
  );
}

/* ---------------------------------------------------------------------------------------------
 * Styles.
 * ------------------------------------------------------------------------------------------- */

const PROPERTIES = new Set([
  "display",
  "visibility",
  "opacity",
  "font-size",
  "color",
  "background-color",
  "background-image",
  "height",
  "max-height",
  "width",
  "max-width",
  "min-height",
  "min-width",
  "overflow-x",
  "overflow-y",
  "position",
  "left",
  "top",
  "text-indent",
  "margin-left",
  "margin-top",
  "clip",
  "clip-path",
  "transform",
  "-webkit-text-fill-color",
]);

const LENGTH = /^[+-]?(\d+|\d*\.\d+)(px|pt|pc|in|cm|mm|em|ex|ch|rem|%|vw|vh)?$/;
const DISPLAY =
  /^(none|block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|inline-table|table-[a-z-]+|list-item|contents|flow-root|-webkit-box|initial|inherit|unset|revert)$/;
const SIZE_WORD = /^(x{0,3}-(small|large)|small|medium|large|smaller|larger)$/;
const COLOUR_FUNCTION =
  /^(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|var|env)\(/;
const COLOUR_KEYWORD =
  /^(inherit|initial|unset|revert|none|currentcolor|canvas|canvastext|windowtext|window)$/;
const isColour = (value: string) =>
  parseColour(value) !== null ||
  COLOUR_FUNCTION.test(value) ||
  COLOUR_KEYWORD.test(value);

/** A value a browser would accept for the property; one it would drop must not replace an earlier one. */
function accepted(property: string, value: string): boolean {
  switch (property) {
    case "display":
      return DISPLAY.test(value);
    case "visibility":
      return /^(visible|hidden|collapse|inherit|initial|unset)$/.test(value);
    case "opacity":
      return /^[+-]?(\d+|\d*\.\d+)%?$/.test(value);
    case "font-size":
      return (
        LENGTH.test(value) ||
        SIZE_WORD.test(value) ||
        /^(inherit|initial|unset)$/.test(value)
      );
    case "color":
    case "background-color":
    case "-webkit-text-fill-color":
      return isColour(value);
    default:
      return value !== "";
  }
}

type Declaration = {
  property: string;
  value: string;
  important: boolean;
  /** A colour property's value, worked out once, when it is read. */
  colour?: Colour | null;
};
const COLOUR_PROPERTIES = new Set([
  "color",
  "background-color",
  "-webkit-text-fill-color",
]);

/** `a:b; c:d` split at the semicolons that are not inside quotes or brackets. */
function splitDeclarations(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  let depth = 0;
  let quote = "";
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "\\") index++;
    else if (quote) {
      if (char === quote || char === "\n") quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "(") depth++;
    else if (char === ")") depth = Math.max(0, depth - 1);
    else if (char === ";" && depth === 0) {
      out.push(text.slice(start, index));
      start = index + 1;
    }
  }
  out.push(text.slice(start));
  return out;
}

const uncommented = (css: string) =>
  css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, " ");

function unescapeCss(text: string): string {
  return text.replace(
    /\\(?:([0-9a-f]{1,6})[ \t\n\f]?|([^\n\r\f0-9a-f]))/gi,
    (_, hex: string | undefined, char: string | undefined) => {
      if (char !== undefined) return char;
      const code = Number.parseInt(hex ?? "", 16);
      return code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "\ufffd";
    },
  );
}

/** `cut` is called when a value that is read was too long to be read in full. */
function declarations(text: string, cut: () => void): Declaration[] {
  const out: Declaration[] = [];
  const add = (property: string, value: string, important: boolean) => {
    if (!accepted(property, value)) return;
    out.push({
      property,
      value,
      important,
      colour: COLOUR_PROPERTIES.has(property) ? parseColour(value) : undefined,
    });
  };
  for (const piece of splitDeclarations(uncommented(text))) {
    const colon = piece.indexOf(":");
    if (colon <= 0) continue;
    const property = unescapeCss(
      piece.slice(0, colon).slice(0, MAX_SHORT_CHARS),
    )
      .trim()
      .toLowerCase();
    let value = unescapeCss(piece.slice(colon + 1))
      .trim()
      .toLowerCase();
    const bang = value.lastIndexOf("!");
    const important = bang >= 0 && value.slice(bang + 1).trim() === "important";
    if (important) value = value.slice(0, bang).trim();
    const long = value.length > MAX_VALUE_CHARS;
    if (long) {
      // A long `background` is a picture or a list of them, and its start says which.
      if (
        (PROPERTIES.has(property) && property !== "background-image") ||
        property === "overflow"
      )
        cut();
      value = value.slice(0, MAX_VALUE_CHARS);
    }
    if (property === "overflow") {
      const [x = "", y = x] = value.split(/\s+/);
      add("overflow-x", x, important);
      add("overflow-y", y, important);
    } else if (property === "font") {
      // The size is the first length that is not a weight; a weight carries no unit and is not 0.
      let sized = false;
      for (const token of value.split(/\s+/)) {
        const size = token.split("/")[0] ?? "";
        if (/^0$|^(\d+|\d*\.\d+)(px|pt|em|rem|%)$/.test(size)) {
          add("font-size", size, important);
          sized = true;
          break;
        }
      }
      // The size comes before the family names: without one, it may be past the cut.
      if (long && !sized) cut();
    } else if (property === "background") {
      const image = /url\(|gradient\(/.test(value);
      add("background-image", image ? "image" : "none", important);
      const colour = value
        .match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b[a-z]+\b/g)
        ?.find((token) => parseColour(token) !== null);
      // A colour written in a way this reader does not work out is still a colour.
      const hsl = /hsla?\([^()]*\)/.exec(value)?.[0];
      const other = /(hwb|lab|lch|oklab|oklch|color|var|env)\(/.test(value);
      add(
        "background-color",
        other ? "var()" : (hsl ?? colour ?? "transparent"),
        important,
      );
    } else if (PROPERTIES.has(property)) add(property, value, important);
  }
  return out;
}

/** A property's winning value: `!important`, then specificity, then what came last. */
type Winner = {
  value: string;
  important: boolean;
  weight: number;
  colour?: Colour | null;
};
type Style = Map<string, Winner>;

function apply(style: Style, declaration: Declaration, weight: number): void {
  const held = style.get(declaration.property);
  if (
    held &&
    (held.important !== declaration.important
      ? held.important
      : held.weight > weight)
  )
    return;
  style.set(declaration.property, {
    value: declaration.value,
    important: declaration.important,
    weight,
    colour: declaration.colour,
  });
}

type Compound = {
  tag: string;
  ids: string[];
  classes: string[];
  style: Style;
};
type Rules = {
  /** One-part selectors, merged by what they name: `div`, `.a`, `#b`, `*`. */
  simple: Map<string, Style>;
  /** The others, by their first id, class or tag, and merged when written alike. */
  compound: Map<string, Map<string, Compound>>;
};
type Sheet = {
  judged: Rules;
  /**
   * The elements a rule this reader does not judge could give a background that is not near white,
   * by the tag, class or id its last part names.
   */
  painted: Rules;
  order: number;
  selectors: number;
  /** A limit was met: some rule of the mail is not in here. */
  cut: boolean;
};

const rules = (): Rules => ({ simple: new Map(), compound: new Map() });

/*
 * The two kinds of name character are disjoint (no `i` flag, under which `\w` also takes some letters
 * beyond ASCII), so there is one way to match a selector and no backtracking between them.
 */
const SELECTOR =
  /^(\*|[a-zA-Z][a-zA-Z0-9-]*)?((?:[.#](?:[_a-zA-Z0-9-]|\P{ASCII})+)*)$/u;

/** Adds the rule to the elements its selector names. False when the selector is not one this reads. */
function addRule(
  into: Rules,
  selector: string,
  body: Style,
  order: number,
): boolean {
  if (selector.length > MAX_SELECTOR_CHARS) return false;
  const match = SELECTOR.exec(selector);
  if (!match) return false;
  const tag = (match[1] ?? "").toLowerCase();
  const parts = match[2]?.match(/[.#][^.#]+/g) ?? [];
  const ids = parts.filter((p) => p[0] === "#").map((p) => p.slice(1));
  const classes = parts.filter((p) => p[0] === ".").map((p) => p.slice(1));
  if (!tag && parts.length === 0) return false;
  const specificity =
    ids.length * 100 + classes.length * 10 + (tag && tag !== "*" ? 1 : 0);
  const weight = specificity * 1e7 + order;
  const key = ids[0] ? `#${ids[0]}` : classes[0] ? `.${classes[0]}` : tag;
  let style: Style | undefined;
  if (parts.length + (tag && tag !== "*" ? 1 : 0) <= 1) {
    style = into.simple.get(key);
    if (!style) {
      style = new Map();
      into.simple.set(key, style);
    }
  } else {
    let list = into.compound.get(key);
    if (!list) {
      list = new Map();
      into.compound.set(key, list);
    }
    style = list.get(selector)?.style;
    if (!style) {
      if (list.size >= MAX_COMPOUND_RULES) throw new TooComplex();
      style = new Map();
      list.set(selector, { tag, ids, classes, style });
    }
  }
  for (const [property, winner] of body)
    apply(style, { property, ...winner }, weight);
  return true;
}

/** A rule's body as one winning value for each property that is read. */
function winners(body: readonly Declaration[]): Style {
  const style: Style = new Map();
  body.forEach((declaration, index) => {
    apply(style, declaration, index);
  });
  return style;
}

const PAINTS = new Map([
  ["painted", { value: "yes", important: false, weight: 0 }],
]);

/** A background rule this reader does not judge: the elements its last part names may be painted. */
function paint(sheet: Sheet, selector: string): void {
  const last = selector
    .slice(-MAX_SELECTOR_CHARS * 2)
    .replace(/\[[^\]]*\]?/g, "")
    .replace(/::?[-a-zA-Z]+(\([^()]*\))?/g, "")
    .trim()
    .split(/[\s>+~]+/)
    .at(-1);
  // A part that names no tag, class or id (`*`, `[x]`) points at nothing.
  if (last && last !== "*") addRule(sheet.painted, last, PAINTS, 0);
}

/** Whether a rule's background could be something white text is read on. */
function darkens(body: Style): boolean {
  const image = body.get("background-image")?.value;
  if (image !== undefined && /image|url|gradient/.test(image)) return true;
  const behind = body.get("background-color");
  if (!behind) return false;
  const colour = behind.colour;
  if (!colour)
    return !/^(transparent|inherit|initial|unset|none)$/.test(behind.value);
  return (
    colour[3] > 0.5 && !colour.slice(0, 3).every((channel) => channel >= 230)
  );
}

/** Where the block opened at `open` closes, or the end of the text. */
function closing(css: string, open: number): number {
  let depth = 0;
  let quote = "";
  for (let index = open; index < css.length; index++) {
    const char = css[index];
    if (char === "\\") index++;
    else if (quote) {
      if (char === quote || char === "\n") quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return index;
  }
  return css.length;
}

/**
 * What a media list's rules are to the reading: `judged` when it holds on a desktop screen (no
 * condition, or only a small `min-width`), `ignored` when it is for print or the dark scheme alone,
 * and `other` when this reader cannot say.
 */
type Media = "judged" | "other" | "ignored";

function mediaOf(media: string): Media {
  if (media.trim() === "") return "judged";
  const list = media
    .slice(0, MAX_SELECTOR_CHARS)
    .toLowerCase()
    .split(",")
    .map((one) => one.trim().replace(/^only /, ""));
  const holds = list.some((one) =>
    one.split(" and ").every((term) => {
      const text = term.trim();
      if (text === "all" || text === "screen") return true;
      const width = /^\(\s?min-width\s?:\s?(\d{1,4})(px|em)\s?\)$/.exec(text);
      return (
        width !== null &&
        Number(width[1]) * (width[2] === "em" ? 16 : 1) <= DESKTOP_WIDTH
      );
    }),
  );
  if (holds) return "judged";
  return list.every(
    (one) =>
      /^print\b/.test(one) || /prefers-color-scheme\s?:\s?dark/.test(one),
  )
    ? "ignored"
    : "other";
}

function addSheet(
  sheet: Sheet,
  css: string,
  budget: Budget,
  judged = true,
  nested = 0,
): void {
  let start = 0;
  for (let index = 0; index < css.length; index++) {
    const char = css[index];
    if (char === ";") start = index + 1;
    else if (char === "{") {
      const prelude = css.slice(start, index).trim();
      const end = closing(css, index);
      const block = css.slice(index + 1, end);
      budget.spend(block.length * 8 + prelude.length, PARSE_WORK);
      if (prelude.startsWith("@")) {
        const media = /^@media\b(.*)$/is.exec(prelude)?.[1];
        if (media !== undefined && nested < 3) {
          const kind = mediaOf(media.replace(/\s+/g, " "));
          if (kind !== "ignored")
            addSheet(
              sheet,
              block,
              budget,
              judged && kind === "judged",
              nested + 1,
            );
        }
      } else {
        const body = winners(
          declarations(block, () => {
            sheet.cut = true;
          }),
        );
        const paints = darkens(body);
        if (body.size > 0)
          for (const selector of prelude.split(",")) {
            if (++sheet.selectors > MAX_SELECTORS) throw new TooComplex();
            const long = selector.trim();
            budget.spend(long.length + 100, PARSE_WORK);
            // One character past the limit, so that a longer selector is still not one this reads.
            const name = unescapeCss(long.slice(-MAX_SELECTOR_CHARS * 2));
            const read =
              judged &&
              long.length <= MAX_SELECTOR_CHARS &&
              addRule(sheet.judged, name, body, sheet.order++);
            if (!read && paints) paint(sheet, name);
          }
      }
      index = end;
      start = end + 1;
    }
  }
}

/* ---------------------------------------------------------------------------------------------
 * Colours and lengths.
 * ------------------------------------------------------------------------------------------- */

type Colour = [number, number, number, number];

/** The CSS named colours, as `name` and six hex digits run together. */
const NAMED_COLOURS = new Map(
  "aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32"
    .match(/[a-z]+ [0-9a-f]{6}/g)
    ?.map((pair) => {
      const [name = "", hex = ""] = pair.split(" ");
      return [name, `#${hex}`] as const;
    }),
);

function parseColour(value: string): Colour | null {
  const text = value.trim().toLowerCase();
  if (text === "transparent") return [0, 0, 0, 0];
  const named = NAMED_COLOURS.get(text) ?? text;
  // Without the `#`, as mail HTML often writes `bgcolor="ffffff"`.
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(named)?.[1];
  if (hex && (named.startsWith("#") || hex.length === 6)) {
    const full =
      hex.length < 6 ? [...hex].map((digit) => digit + digit).join("") : hex;
    const at = (from: number) =>
      Number.parseInt(full.slice(from, from + 2), 16);
    return [at(0), at(2), at(4), full.length === 8 ? at(6) / 255 : 1];
  }
  const hsl = /^hsla?\(([^)]*)\)$/.exec(text)?.[1];
  if (hsl !== undefined) return fromHsl(hsl);
  const rgb = /^rgba?\(([^)]*)\)$/.exec(text)?.[1];
  if (rgb === undefined) return null;
  const parts = rgb.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const channel = (part: string, whole: number) =>
    part.endsWith("%")
      ? (Number.parseFloat(part) / 100) * whole
      : Number.parseFloat(part);
  const colour: Colour = [
    channel(parts[0] as string, 255),
    channel(parts[1] as string, 255),
    channel(parts[2] as string, 255),
    parts[3] === undefined ? 1 : channel(parts[3], 1),
  ];
  return colour.some(Number.isNaN) ? null : colour;
}

/** `hue saturation% lightness% [alpha]`, the hue in degrees. */
function fromHsl(inside: string): Colour | null {
  const parts = inside.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const hue = Number.parseFloat(parts[0] as string);
  const saturation = Number.parseFloat(parts[1] as string) / 100;
  const light = Number.parseFloat(parts[2] as string) / 100;
  const written = parts[3];
  const alpha =
    written === undefined
      ? 1
      : Number.parseFloat(written) / (written.endsWith("%") ? 100 : 1);
  if ([hue, saturation, light, alpha].some(Number.isNaN)) return null;
  const amount = saturation * Math.min(light, 1 - light);
  const channel = (offset: number) => {
    const k = (((offset + hue / 30) % 12) + 12) % 12;
    return 255 * (light - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4), alpha];
}

const nearly = (a: Colour, b: Colour) =>
  [0, 1, 2].every((i) => Math.abs((a[i] as number) - (b[i] as number)) <= 10);

/** A length in pixels, roughly; null when the value is not a length. */
function pixels(value: string | undefined, parent = 16): number | null {
  if (value === undefined) return null;
  const match = LENGTH.exec(value);
  if (!match) return null;
  const number = Number.parseFloat(value);
  const unit = match[2] ?? "px";
  const scale: Record<string, number> = {
    px: 1,
    pt: 4 / 3,
    pc: 16,
    in: 96,
    cm: 37.8,
    mm: 3.78,
    em: parent,
    ex: parent / 2,
    ch: parent / 2,
    rem: 16,
    "%": parent / 100,
    vw: 8,
    vh: 8,
  };
  return number * (scale[unit] as number);
}

/* ---------------------------------------------------------------------------------------------
 * The document.
 * ------------------------------------------------------------------------------------------- */

/** The tree, or as much of it as stays within the limits. */
function parseHtml(
  html: string,
  budget: Budget,
): { document: DefaultTreeAdapterMap["document"]; cut: boolean } {
  let cut = false;
  let nodes = 0;
  let attributes = 0;
  const count = () => {
    if (++nodes > MAX_NODES) throw new TooComplex();
    budget.spend(100, PARSE_WORK);
  };
  // Moving or placing a node looks through its parent's children.
  const siblings = (parent: { childNodes: unknown[] } | null) =>
    budget.spend(parent ? parent.childNodes.length >> 3 : 0, PARSE_WORK);
  const parser: Parser<DefaultTreeAdapterMap> = new Parser({
    // A mail program runs no scripts, so what is in `noscript` is shown.
    scriptingEnabled: false,
    treeAdapter: {
      ...defaultTreeAdapter,
      createElement: (tag, namespace, attrs) => {
        count();
        return defaultTreeAdapter.createElement(tag, namespace, attrs);
      },
      createCommentNode: (data) => {
        count();
        return defaultTreeAdapter.createCommentNode(data);
      },
      // A repeated `<body>` or `<html>` adds its attributes to the first, comparing them all.
      adoptAttributes: (recipient, attrs) => {
        budget.spend((recipient.attrs.length + attrs.length) * 10, PARSE_WORK);
        defaultTreeAdapter.adoptAttributes(recipient, attrs);
        if (recipient.attrs.length > MAX_ATTRIBUTES) throw new TooComplex();
      },
      detachNode: (node) => {
        siblings(node.parentNode);
        defaultTreeAdapter.detachNode(node);
      },
      insertBefore: (parent, node, reference) => {
        siblings(parent);
        defaultTreeAdapter.insertBefore(parent, node, reference);
      },
      insertTextBefore: (parent, text, reference) => {
        siblings(parent);
        defaultTreeAdapter.insertTextBefore(parent, text, reference);
      },
      onItemPush: () => {
        if (parser.openElements.stackTop > MAX_DEPTH) throw new TooComplex();
      },
    },
  });
  // A tag can be looked for all the way up the stack of open elements.
  const scan = () => budget.spend(parser.openElements.stackTop + 1, PARSE_WORK);
  const start = parser.onStartTag;
  // The one place a tag comes in: its names and values are cut before anything else sees them.
  const clip = (token: { tagName: string }) => {
    if (token.tagName.length > MAX_NAME_CHARS)
      token.tagName = token.tagName.slice(0, MAX_NAME_CHARS);
  };
  parser.onStartTag = (token) => {
    clip(token);
    for (const attr of token.attrs) {
      if (attr.name.length > MAX_NAME_CHARS)
        attr.name = attr.name.slice(0, MAX_NAME_CHARS);
      let value = attr.value;
      const style = attr.name === "style";
      // A picture written into a style is long and says nothing about the text.
      if (style && value.length > MAX_STYLE_CHARS)
        value = value.replace(/url\([^()]{200,}\)/gi, "url()");
      const most = style
        ? MAX_STYLE_CHARS
        : /^(id|color|bgcolor)$/.test(attr.name)
          ? MAX_SHORT_CHARS
          : MAX_ATTRIBUTE_CHARS;
      if (value.length > most) {
        // What is read from these four was not read in full.
        if (/^(style|class|id|color|bgcolor)$/.test(attr.name)) cut = true;
        value = value.slice(0, most);
      }
      attr.value = value;
    }
    scan();
    start.call(parser, token);
  };
  const end = parser.onEndTag;
  parser.onEndTag = (token) => {
    clip(token);
    scan();
    end.call(parser, token);
  };
  // The tokenizer compares each attribute of a tag with all the others, so their number is bounded.
  const tokenizer = parser.tokenizer as unknown as {
    currentToken: { attrs: unknown[] };
    _leaveAttrName: () => void;
  };
  const leave = tokenizer._leaveAttrName;
  tokenizer._leaveAttrName = () => {
    const held = tokenizer.currentToken.attrs.length;
    if (held >= MAX_ATTRIBUTES || ++attributes > MAX_ALL_ATTRIBUTES)
      throw new TooComplex();
    budget.spend(held, PARSE_WORK);
    leave.call(tokenizer);
  };
  try {
    parser.tokenizer.write(html, true);
  } catch (error) {
    if (!(error instanceof TooComplex)) throw error;
    cut = true;
  }
  return { document: parser.document, cut };
}

const childrenOf = (node: Node): Node[] =>
  "childNodes" in node ? node.childNodes : [];
const isElement = (node: Node): node is Element => "tagName" in node;
const attributeOf = (element: Element, name: string) =>
  element.attrs.find((attr) => attr.name === name)?.value;

function styleSheetOf(root: Node, budget: Budget): Sheet {
  const sheet: Sheet = {
    judged: rules(),
    painted: rules(),
    order: 0,
    selectors: 0,
    cut: false,
  };
  let room = MAX_CSS_CHARS;
  const waiting: Node[] = [root];
  try {
    for (let node = waiting.pop(); node; node = waiting.pop()) {
      if (!isElement(node) || node.tagName !== "style") {
        // Last child first, so they are taken in the order of the document.
        const children = childrenOf(node);
        for (let at = children.length - 1; at >= 0; at--)
          waiting.push(children[at] as Node);
        continue;
      }
      budget.spend(100, PARSE_WORK);
      const media = mediaOf(attributeOf(node, "media") ?? "");
      if (media === "ignored") continue;
      const css = childrenOf(node)
        .map((child) => ("value" in child ? child.value : ""))
        .join("");
      if (css.length > room) sheet.cut = true;
      const read = css.slice(0, room);
      room -= read.length;
      budget.spend(read.length * 8, PARSE_WORK);
      addSheet(
        sheet,
        uncommented(read).replaceAll("<!--", " ").replaceAll("-->", " "),
        budget,
        media === "judged",
      );
    }
  } catch (error) {
    if (!(error instanceof TooComplex)) throw error;
    sheet.cut = true;
  }
  return sheet;
}

/** The style the sheet's rules and the element's own give it. */
function styleOf(
  element: Element,
  sheet: Sheet,
  budget: Budget,
  cut: () => void,
): Style {
  const style: Style = new Map();
  const tag = element.tagName;
  const id = attributeOf(element, "id");
  const written = attributeOf(element, "class") ?? "";
  budget.spend(written.length * 8);
  const classes = new Set(
    written.split(/\s+/).filter(Boolean).slice(0, MAX_CLASSES),
  );
  const keys = ["*", tag, ...[...classes].map((c) => `.${c}`)];
  if (id) keys.push(`#${id}`);
  const add = (held: Style) => {
    budget.spend(held.size * 10);
    for (const [property, winner] of held)
      apply(style, { property, ...winner }, winner.weight);
  };
  for (const { simple, compound } of [sheet.judged, sheet.painted])
    for (const key of keys) {
      const own = simple.get(key);
      if (own) add(own);
      for (const rule of compound.get(key)?.values() ?? []) {
        budget.spend(10);
        if (rule.tag && rule.tag !== "*" && rule.tag !== tag) continue;
        if (rule.ids.some((wanted) => wanted !== id)) continue;
        if (rule.classes.some((wanted) => !classes.has(wanted))) continue;
        add(rule.style);
      }
    }
  const inline = attributeOf(element, "style");
  if (inline) {
    budget.spend(inline.length * 8);
    declarations(inline, cut).forEach((declaration, index) => {
      apply(style, declaration, 1e12 + index);
    });
  }
  return style;
}

/** What a node takes from its ancestors. */
type Above = {
  /** Nothing inside can be seen, whatever it says of itself. */
  off: boolean;
  invisible: boolean;
  size: number;
  colour: Colour | null;
  /** `-webkit-text-fill-color`, which paints the text in place of its colour. */
  fill: Colour | null;
  /** What is behind the text; `"unknown"` when nobody can say. White when the mail names nothing. */
  background: Colour | "unknown";
};

const WHITE: Colour = [255, 255, 255, 1];

const INLINE = new Set([
  "span",
  "a",
  "b",
  "i",
  "u",
  "em",
  "strong",
  "font",
  "small",
]);
const HEADING_SIZE: Record<string, number> = {
  h1: 2,
  h2: 1.5,
  h3: 1.17,
  h4: 1,
  h5: 0.83,
  h6: 0.67,
};

/** Whether the element's own style leaves nothing of it and its content to see. */
function removes(element: Element, style: Style, size: number): boolean {
  const value = (property: string) => style.get(property)?.value;
  const tag = element.tagName;
  const display = value("display");
  if (display === "none") return true;
  if (display === undefined) {
    if (attributeOf(element, "hidden") !== undefined) return true;
    if (tag === "datalist" || tag === "map") return true;
  }
  const opacity = value("opacity");
  if (
    opacity !== undefined &&
    Number.parseFloat(opacity) / (opacity.endsWith("%") ? 100 : 1) <= 0.05
  )
    return true;
  const inline =
    display === "inline" || (display === undefined && INLINE.has(tag));
  // A table takes the height of its rows whatever it says, so its boxes do not clip.
  if (!inline && !/^(table|tbody|tr|td|th)$/.test(tag)) {
    for (const [side, axis] of [
      ["height", "overflow-y"],
      ["width", "overflow-x"],
    ] as const) {
      if (!/^(hidden|clip)$/.test(value(axis) ?? "")) continue;
      const own = pixels(value(side), size);
      const most = pixels(value(`max-${side}`), size);
      if ((own !== null && own <= 1) || (most !== null && most <= 1))
        return true;
    }
  }
  const position = value("position");
  const far = (property: string) =>
    (pixels(value(property), size) ?? 0) <= -500;
  if (position === "absolute" || position === "fixed") {
    if (far("left") || far("top")) return true;
    if (/^rect\(\s*[01](px)?[\s,]+[01](px)?[\s,]/.test(value("clip") ?? ""))
      return true;
  }
  if (far("text-indent") || far("margin-left") || far("margin-top"))
    return true;
  if (/^(inset\((50|100)%|circle\(0)/.test(value("clip-path") ?? ""))
    return true;
  return /scale[xy]?\(\s*0(\.0+)?\s*[,)]/.test(value("transform") ?? "");
}

function inherit(
  element: Element,
  sheet: Sheet,
  above: Above,
  budget: Budget,
  cut: () => void,
): Above {
  const style = styleOf(element, sheet, budget, cut);
  const tag = element.tagName;
  const value = (property: string) => style.get(property)?.value;

  const declared = value("font-size");
  let size = above.size * (HEADING_SIZE[tag] ?? 1);
  if (declared !== undefined && !/^(inherit|unset)$/.test(declared))
    size = pixels(declared, above.size) ?? (above.size < 2 ? 16 : above.size);

  const visibility = value("visibility");
  const invisible =
    visibility === undefined || /^(inherit|unset)$/.test(visibility)
      ? above.invisible
      : visibility === "hidden" || visibility === "collapse";

  /** A colour the element names; `null` when it names one this reader cannot work out. */
  const named = (property: string, attribute: string) => {
    const winner = style.get(property);
    const written = winner?.value ?? attributeOf(element, attribute);
    if (
      written === undefined ||
      /^(inherit|unset|currentcolor)$/i.test(written)
    )
      return undefined;
    if (winner) return winner.colour ?? null;
    budget.spend(written.length * 8);
    return parseColour(written);
  };
  // A link takes its own colour from the program, not the one around it.
  const own = named("color", tag === "font" ? "color" : "");
  const colour =
    own !== undefined
      ? own
      : tag === "a" && attributeOf(element, "href") !== undefined
        ? null
        : above.colour;
  const fill = named("-webkit-text-fill-color", "");

  const backed = style.get("background-color");
  const behind = backed?.value ?? attributeOf(element, "bgcolor");
  const image =
    value("background-image") === "image" ||
    /(url|gradient)\(/.test(value("background-image") ?? "") ||
    attributeOf(element, "background") !== undefined;
  let background = above.background;
  if (image) background = "unknown";
  else if (
    behind !== undefined &&
    !/^(transparent|inherit|initial|unset|revert|none)?$/i.test(behind.trim())
  ) {
    const parsed = backed ? backed.colour : parseColour(behind);
    if (!parsed) background = "unknown";
    else if (parsed[3] > 0.5) background = parsed;
  } else if (value("painted")) background = "unknown";

  return {
    off: above.off || removes(element, style, size),
    invisible,
    size,
    colour,
    fill: fill === undefined ? above.fill : fill,
    background,
  };
}

function unseen(above: Above): boolean {
  if (above.off || above.invisible || above.size < 2) return true;
  const paint = above.fill ?? above.colour;
  if (!paint) return false;
  // Transparent text over a picture can be the picture cut to the shape of the letters.
  if (paint[3] <= 0.05) return above.background !== "unknown";
  return above.background !== "unknown" && nearly(paint, above.background);
}

const NOT_READ = new Set([
  "script",
  "style",
  "head",
  "title",
  "template",
  "iframe",
  "noembed",
  "noframes",
]);
const BLOCK_END =
  /^(p|div|li|tr|h[1-6]|blockquote|table|ul|ol|section|article)$/;

const ROWS = new Set(["table", "thead", "tbody", "tfoot", "tr"]);

/** Writes `> ` before each line of a quotation, once for each quotation it is in. */
function quoted(text: string): string {
  let depth = 0;
  const out: string[] = [];
  for (const line of text.split("\n")) {
    let level = depth;
    let written = "";
    let from = 0;
    for (const mark of line.matchAll(/[\uE002\uE003]/g)) {
      written += line.slice(from, mark.index);
      from = mark.index + 1;
      depth += mark[0] === QUOTE ? 1 : -1;
      if (!written.trim()) level = depth;
    }
    written += line.slice(from);
    const marks = "> ".repeat(Math.max(0, Math.min(level, MAX_QUOTE)));
    // A line that held only the marks of a quotation is no line.
    if (written.trim()) out.push(`${marks}${written}`);
    else if (from === 0) out.push("");
  }
  // Not `trim`: a tab at the start keeps a figure in its column.
  return out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\n+|\n+$/g, "");
}

/* A `>` the sender typed at the start of a line is not the mark of a quotation. */
/* U+FEFF is both a space and ignorable: it is left to one side only, or the two would backtrack. */
const LINE_STARTS =
  /(\n(?:[^\S\n\ufeff]|\p{Default_Ignorable_Code_Point})*)(?=[>\uff1e\ufe65])/gu;
const TEXT_STARTS =
  /^((?:[^\S\n\ufeff]|\p{Default_Ignorable_Code_Point})*)(?=[>\uff1e\ufe65])/u;
const VISIBLE = /[^\s\p{Default_Ignorable_Code_Point}]/u;

function escaped(text: string, fresh: boolean): string {
  const inside = text.replace(LINE_STARTS, "$1\\");
  return fresh ? inside.replace(TEXT_STARTS, "$1\\") : inside;
}

export type ReadHtml = {
  /** The text a person would see. */
  shown: string;
  /** The text that is in the mail and is not drawn. */
  hidden: string;
  /** Whether the HTML was too long or too involved to be read to its end. */
  cut: boolean;
  /** The shown text again, with {@link LINK} where the address of a shown link goes. */
  linked: string;
  /** What goes at each such place, in order. */
  links: string[];
  /** The addresses of the shown links, as they are compared. */
  addresses: Set<string>;
  /** The words of linked pictures, which `shown` does not have. */
  alts: string[];
};

/**
 * An HTML body as its shown and hidden text. `lines` keeps the paragraph breaks; `spaces` sets every
 * element apart by a space and gives one line, as the email trigger always read an HTML-only mail.
 */
export function readHtml(
  html: string,
  layout: "lines" | "spaces" = "lines",
  budget: Budget = new Budget(),
): ReadHtml {
  const long = html.length > HTML_MAX_CHARS;
  const parsed = parseHtml(
    // A half of a surrogate pair is no character; the parser is not given any.
    tame(long ? html.slice(0, HTML_MAX_CHARS) : html).replace(
      /\p{Surrogate}/gu,
      "\ufffd",
    ),
    budget,
  );
  const sheet = styleSheetOf(parsed.document, budget);
  let cut = long || parsed.cut || sheet.cut;
  const shown: string[] = [];
  const hidden: string[] = [];
  let apart = false;

  /** The rows that already have a cell in the shown text. */
  const rows = new Set<Node>();
  const top: Above = {
    off: false,
    invisible: false,
    size: 16,
    colour: null,
    fill: null,
    background: WHITE,
  };
  const clipped = () => {
    cut = true;
  };
  /** The number the next item of a numbered list gets. */
  const numbers = new Map<Node, number>();
  /** Whether the shown text stands at the start of a line. */
  let fresh = true;
  const show = (text: string) => {
    if (/\n[^\S\n]*$/.test(text)) fresh = true;
    else if (VISIBLE.test(text)) fresh = false;
    shown.push(text);
  };
  const whole = (value: string | undefined) => {
    const number = Number.parseInt(value ?? "", 10);
    return Math.abs(number) <= 1e9 ? number : undefined;
  };
  /** `3. ` for an item of a numbered list, `- ` for any other. */
  const itemMark = (item: Element, counts: boolean) => {
    const list = item.parentNode;
    if (!list || !("tagName" in list) || list.tagName !== "ol") return "- ";
    const down = attributeOf(list, "reversed") !== undefined;
    let next = numbers.get(list) ?? whole(attributeOf(list, "start"));
    if (next === undefined) {
      next = 1;
      if (down) {
        budget.spend(list.childNodes.length * 10);
        next = list.childNodes.filter(
          (node) => isElement(node) && node.tagName === "li",
        ).length;
      }
    }
    next = whole(attributeOf(item, "value")) ?? next;
    if (counts) numbers.set(list, next + (down ? -1 : 1));
    return `${next}. `;
  };
  /** A quotation as the mail's markup says it: `blockquote`, or Gmail's quote box without one. */
  const quotes = (element: Element) => {
    if (element.tagName === "blockquote") return true;
    if (element.tagName !== "div") return false;
    const classes = attributeOf(element, "class") ?? "";
    if (!/(^|\s)gmail_quote(\s|$)/.test(classes)) return false;
    budget.spend(element.childNodes.length * 10);
    return !element.childNodes.some(
      (node) => isElement(node) && node.tagName === "blockquote",
    );
  };
  // A list of what is left to do and no recursion: nesting is the sender's to choose.
  type Step = { node: Node; above: Above } | { end: () => void };
  const steps: Step[] = [];
  const enter = (nodes: readonly Node[], above: (node: Node) => Above) => {
    for (let at = nodes.length - 1; at >= 0; at--) {
      const node = nodes[at] as Node;
      steps.push({ node, above: above(node) });
    }
  };

  const links: string[] = [];
  const addresses = new Set<string>();
  const alts: string[] = [];
  /** The link being read, when it may get an address. */
  let link: { picture: boolean; alt: string } | null = null;
  /** The places of {@link LINK} in the shown text. */
  const places: number[] = [];

  /** A picture a person gets to see: not the one-pixel kind that only counts openings. */
  const picture = (element: Element, here: Above) => {
    if (here.off || here.invisible) return false;
    const style = styleOf(element, sheet, budget, clipped);
    return !["width", "height"].some((side) => {
      // A least size holds over the others, as in `width:0;min-width:100%`.
      const least = style.get(`min-${side}`)?.value;
      if ((pixels(least, here.size) ?? 0) > 1) return false;
      // A style wins over the attribute of the same name.
      const sized = style.get(side)?.value ?? attributeOf(element, side);
      return [sized, style.get(`max-${side}`)?.value].some((written) =>
        /^\s*(0*[01](\.0*)?(px)?|0*\.\d+px|0+%)\s*$/i.test(written ?? ""),
      );
    });
  };

  /** Marks the end of a link a person sees, with what is written there. */
  const close = (element: Element, from: number) => {
    const held = link;
    link = null;
    let words = "";
    for (let at = from; at < shown.length && words.length < WORDS_CHARS; at++)
      words += cutAt(shown[at] as string, WORDS_CHARS);
    budget.spend(shown.length - from + words.length * 4);
    words = words
      .replace(/[\uE000\uE002\uE003]|\p{Default_Ignorable_Code_Point}/gu, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!words && !held?.picture) return;
    const href = attributeOf(element, "href") ?? "";
    budget.spend(100 + href.length);
    const target = targetOf(href);
    if (!target) return;
    addresses.add(sameForm(target.full) ?? target.full);
    let written: string;
    if (words) written = afterLink(words, target);
    else {
      const alt = held?.alt ?? "";
      const address = afterLink(alt, target) || `<${target.written}>`;
      if (alt) alts.push(alt);
      // Named for what it is: a person who sees the picture does not read these words.
      const label =
        alt &&
        `[picture: ${alt.length > ALT_CHARS ? `${cutAt(alt, ALT_CHARS - 1)}…` : alt}]`;
      written = [label, address].filter(Boolean).join(" ");
    }
    if (!written) return;
    links.push(unmarked(written));
    places.push(shown.length);
    shown.push(LINK);
  };

  const visit = (node: Node, above: Above) => {
    if (!isElement(node)) {
      if (node.nodeName !== "#text" || !("value" in node)) return;
      const value = node.value.replace(/[\uE000\uE002-\uE004]/g, "");
      // The line breaks of the source between rows and cells are not text.
      const parent = node.parentNode;
      if (
        parent &&
        "tagName" in parent &&
        ROWS.has(parent.tagName) &&
        !/\S/.test(value)
      )
        return;
      budget.spend(value.length);
      if (unseen(above)) {
        if (apart) hidden.push("\n");
        apart = false;
        hidden.push(value);
      } else {
        apart = apart || /\S/.test(value);
        show(layout === "spaces" ? value : escaped(value, fresh));
      }
      return;
    }
    const tag = node.tagName;
    if (NOT_READ.has(tag)) return;
    if (tag === "desc" && node.namespaceURI.endsWith("svg")) return;
    budget.spend(400);
    const here = inherit(node, sheet, above, budget, clipped);
    if (tag === "img" && link && picture(node, here)) {
      link.picture = true;
      // Without brackets, so that nothing in it ends the description it is written in.
      link.alt ||= cutAt(attributeOf(node, "alt") ?? "", WORDS_CHARS)
        .replace(
          /[<>[\]\u27e6\u27e7\u301a\u301b\uff3b\uff3d\uE000-\uF8FF]|\p{Default_Ignorable_Code_Point}/gu,
          "",
        )
        .replace(/\s+/g, " ")
        .trim();
    }
    // A link inside a link is read as part of the outer one.
    const opens =
      tag === "a" &&
      !link &&
      !here.off &&
      attributeOf(node, "href") !== undefined;
    const from = shown.length;
    if (opens) link = { picture: false, alt: "" };
    // A line break stands where the element does, even when its own text is invisible: a container
    // at font size 0 around readable cells is common.
    const gap = (text: string) => {
      if (!here.off) show(text);
      if (unseen(here)) hidden.push(text);
    };
    const quoting = layout === "lines" && !here.off && quotes(node);
    // A block starts its own line.
    if (layout === "lines" && !fresh && !here.off && BLOCK_END.test(tag))
      show("\n");
    if (quoting) shown.push(QUOTE);
    if (layout === "spaces") gap(" ");
    else if (tag === "br") gap("\n");
    else if (tag === "li")
      gap(`${fresh ? "" : "\n"}${itemMark(node, !here.off)}`);
    else if ((tag === "td" || tag === "th") && node.parentNode) {
      if (rows.has(node.parentNode)) gap(CELL);
      if (!here.off) rows.add(node.parentNode);
    }
    steps.push({
      end: () => {
        if (opens) close(node, from);
        if (layout === "spaces") gap(" ");
        else if (BLOCK_END.test(tag) || quoting) gap("\n");
        if (quoting) shown.push(UNQUOTE);
      },
    });
    const closedDetails =
      tag === "details" && attributeOf(node, "open") === undefined;
    enter(childrenOf(node), (child) =>
      closedDetails && !(isElement(child) && child.tagName === "summary")
        ? { ...here, off: true }
        : here,
    );
  };
  try {
    enter(childrenOf(parsed.document), () => top);
    for (let step = steps.pop(); step; step = steps.pop()) {
      budget.spend(20);
      if ("end" in step) step.end();
      else visit(step.node, step.above);
    }
  } catch (error) {
    if (!(error instanceof TooComplex)) throw error;
    cut = true;
  }

  // Again, for marks the HTML wrote as references.
  const flat = (text: string) =>
    layout === "spaces"
      ? tame(text).replace(/\s+/g, " ").trim()
      : tidy(tame(text));
  // Newsletters pad their first hidden line with characters nobody sees; they would fill the part.
  // Taken out before the spaces are collapsed, so none of them holds a long run of spaces apart.
  const rest = flat(
    hidden
      .join("")
      .replace(/\p{Default_Ignorable_Code_Point}/gu, "")
      .replace(/\u2007/g, " "),
  ).replace(/\n{2,}/g, "\n");
  return {
    // Without the places first, so that what a rule decides on is the same with links or without.
    shown: unmarked(
      quoted(
        flat(
          places.length === 0
            ? shown.join("")
            : shown.filter((piece) => piece !== LINK).join(""),
        ),
      ),
    ),
    linked: unmarked(quoted(flat(shown.join("")))),
    links,
    addresses,
    alts,
    hidden: /[\p{L}\p{N}]/u.test(rest) ? unmarked(rest) : "",
    cut,
  };
}

/* ---------------------------------------------------------------------------------------------
 * The plain-text copy against the HTML.
 * ------------------------------------------------------------------------------------------- */

/** This many words in a row that the HTML does not show are set apart, whatever the words. */
export const FOREIGN_WORDS = 8;
const RUN = 3;

type Word = { word: string; start: number; end: number };

/* Written without spaces between words. */
const UNSPACED =
  /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u;
/* A line break inside a sentence of Chinese or Japanese is not a space. */
const BROKEN =
  /(?<=[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}])[ \t]*\n[ \t]*(?=[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}])/gu;
const URLS = /(?:https?:\/\/|www\.)[^\s<>()[\]"']+/gi;
const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });

/** A text as it is compared: no characters nobody sees, no break inside an unspaced sentence. */
const comparable = (text: string) =>
  text.replace(/\p{Default_Ignorable_Code_Point}/gu, "").replace(BROKEN, "");

/** The words of a text and where they are, addresses of pages left out. */
function words(text: string, budget: Budget): Word[] {
  const blanked = text.replace(URLS, (url) => " ".repeat(url.length));
  const out: Word[] = [];
  const add = (word: string, start: number) => {
    const short = word.slice(0, MAX_WORD_CHARS);
    budget.spend(100 + short.length * 10);
    out.push({
      word: short.normalize("NFKC").toLowerCase(),
      start,
      end: start + word.length,
    });
  };
  for (const match of blanked.matchAll(/[\p{L}\p{M}\p{N}]+/gu)) {
    const run = match[0];
    if (!UNSPACED.test(run)) add(run, match.index);
    // In pieces: the segmenter slows down on a very long text.
    else
      for (let from = 0; from < run.length; from += 500)
        for (const part of segmenter.segment(run.slice(from, from + 500)))
          add(part.segment, match.index + from + part.index);
  }
  return out;
}

/**
 * What the plain-text copy says that the HTML's shown text does not: the passages, and the addresses it
 * writes out. A word is shown when it is one of three in a row that the HTML shows in that order. A
 * passage of fewer than {@link FOREIGN_WORDS} other words counts when one of them is nowhere in the HTML.
 */
export function comparePlain(
  plain: string,
  shown: string,
  budget: Budget = new Budget(),
): { passages: string[]; addresses: string[] } {
  const passages: string[] = [];
  const text = comparable(plain);
  let addresses: string[] = [];
  try {
    budget.spend((plain.length + shown.length) * 4);
    const visible = comparable(shown);
    const bare = (address: string) =>
      address.replace(/(?<![.,;:!?])[.,;:!?]+$/, "");
    const linked = new Set(
      Array.from(visible.matchAll(URLS), (match) => bare(match[0])),
    );
    addresses = [
      ...new Set(Array.from(text.matchAll(URLS), (match) => bare(match[0]))),
    ].filter((address) => !linked.has(address));
    const all = words(text, budget);
    const seen = words(visible, budget).map((w) => w.word);
    const known = new Set(seen);
    const runs = new Set<string>();
    budget.spend(seen.length * 40);
    for (let at = 0; at + RUN <= seen.length; at++)
      runs.add(seen.slice(at, at + RUN).join(" "));
    const covered = new Array<boolean>(all.length).fill(false);
    for (let at = 0; at + RUN <= all.length; at++) {
      budget.spend(60);
      const run = all
        .slice(at, at + RUN)
        .map((w) => w.word)
        .join(" ");
      if (runs.has(run)) covered.fill(true, at, at + RUN);
    }
    for (let at = 0; at < all.length; ) {
      if (covered[at]) {
        at++;
        continue;
      }
      let end = at;
      let unknown = false;
      while (end < all.length && !covered[end])
        unknown = !known.has((all[end++] as Word).word) || unknown;
      if (unknown || end - at >= FOREIGN_WORDS) {
        // With the punctuation that closes the passage.
        let stop = (all[end - 1] as Word).end;
        while (stop < text.length && /[^\s\p{L}\p{N}]/u.test(text[stop] ?? ""))
          stop++;
        passages.push(tidy(text.slice((all[at] as Word).start, stop)));
      }
      at = end;
    }
  } catch (error) {
    if (!(error instanceof TooComplex)) throw error;
    // Not all compared: the whole of it is set apart, up to the part's limit.
    return { passages: [tidy(text)], addresses };
  }
  return { passages, addresses };
}

/* ---------------------------------------------------------------------------------------------
 * A mail's body.
 * ------------------------------------------------------------------------------------------- */

export type MessageParts = {
  plain?: string | null;
  html?: string | null;
  /** The HTML handed over is only the start of the mail's. */
  htmlIncomplete?: boolean;
  /** The text handed over is only the start of the mail's. */
  incomplete?: boolean;
};

export type MailParts = MessageParts & {
  /** Messages attached to this one that are read after it. */
  attached?: readonly MessageParts[];
  /** How an HTML body with no plain-text copy is laid out. */
  layout?: "lines" | "spaces";
};

type Section = {
  note: string;
  text: string;
  incomplete: boolean;
  plainOnly: string[];
  /** The HTML was not read to its end. */
  unread?: boolean;
  /** The plain-text copy, given after the part of the HTML that was read. */
  after?: string;
  /** What a rule that decides is given, when that is not the text. */
  decides?: string;
  hidden: string;
  addresses: string[];
  /** The shown text with its link addresses' places, when the body gives the shown text. */
  linked?: { text: string; links: string[] };
};

const plainOf = (plain: string | null | undefined) =>
  unmarked(tame((plain ?? "").replace(/\r\n?/g, "\n")).trim());

/**
 * The passages the hidden HTML does not already say, so that nothing is listed twice. Said means that
 * every run of three of its words is a run of the hidden text (of all its words, when it has fewer):
 * one look-up for each word, however long either is.
 */
function notHidden(passages: string[], hidden: string, budget: Budget) {
  if (!hidden) return passages;
  const spelled = (text: string) =>
    words(comparable(text), budget).map((w) => w.word);
  try {
    const held = spelled(hidden);
    const runs = new Set<string>();
    budget.spend(held.length * 60);
    for (let at = 0; at < held.length; at++)
      for (let length = 1; length <= RUN; length++)
        if (at + length <= held.length)
          runs.add(held.slice(at, at + length).join(" "));
    return passages.filter((passage) => {
      const own = spelled(passage);
      const length = Math.min(RUN, own.length);
      for (let at = 0; at + length <= own.length; at++) {
        budget.spend(60);
        if (!runs.has(own.slice(at, at + length).join(" "))) return true;
      }
      return false;
    });
  } catch (error) {
    if (!(error instanceof TooComplex)) throw error;
    return passages;
  }
}

/**
 * One message. The body is what its HTML shows; the plain-text copy is the body only when there is no
 * HTML, or the HTML shows no text or could not be read to its end, and then a line says so.
 */
function readMessage(
  parts: MessageParts,
  layout: "lines" | "spaces",
  budget: Budget,
): Section {
  const plain = plainOf(parts.plain);
  const section: Section = {
    note: "",
    text: plain,
    incomplete: parts.incomplete ?? false,
    plainOnly: [],
    hidden: "",
    addresses: [],
  };
  if (!parts.html) return section;
  const read = readHtml(parts.html, plain ? "lines" : layout, budget);
  const partial = read.cut || (parts.htmlIncomplete ?? false);
  section.hidden = read.hidden;
  const linked = { text: read.linked, links: read.links };
  if (!partial && /[\p{L}\p{N}]/u.test(read.shown)) {
    section.text = read.shown;
    section.linked = linked;
    section.incomplete = false;
    if (plain) {
      const compared = comparePlain(
        cutAt(plain, PLAIN_MAX_CHARS),
        [read.shown, ...read.alts].join("\n"),
        budget,
      );
      section.plainOnly = notHidden(compared.passages, read.hidden, budget);
      // What a shown link has is already written after its words.
      section.addresses = compared.addresses.filter(
        (address) => !read.addresses.has(sameForm(address) ?? address),
      );
    }
  } else if (plain && partial) {
    // The plain copy is unchecked: what was read of the HTML goes first, and alone decides.
    section.unread = true;
    section.decides = read.shown;
    if (/[\p{L}\p{N}]/u.test(read.shown)) {
      section.note = PARTLY_READ;
      section.text = read.shown;
      section.linked = linked;
      section.incomplete = false;
      section.after = plain;
    } else section.note = PLAIN_KEPT;
  } else if (plain) section.note = PLAIN_KEPT;
  else {
    section.text = read.shown;
    section.linked = linked;
    section.incomplete = partial;
    section.unread = partial;
    if (partial) section.note = PARTLY_READ;
  }
  return section;
}

/**
 * Everything that is not shown, in one part no longer than its limit. Link addresses come last and
 * are what is left out first; leaving out only those does not count as cutting the mail.
 */
function markedPart(sections: readonly Section[]): {
  part: string;
  cut: boolean;
} {
  const from = (index: number) =>
    index > 0 ? "(from the attached message)\n" : "";
  const pieces: string[] = [];
  const lists: string[] = [];
  sections.forEach((section, index) => {
    const { plainOnly, hidden, addresses } = section;
    const own = [
      plainOnly.length ? `${PLAIN_ONLY}\n${plainOnly.join("\n")}` : "",
      hidden && plainOnly.length ? `${HTML_HIDDEN}\n${hidden}` : hidden,
    ].filter(Boolean);
    if (own.length) pieces.push(`${from(index)}${own.join("\n")}`);
    if (addresses.length)
      lists.push(`${from(index)}${ADDRESSES}\n${addresses.join("\n")}`);
  });
  if (pieces.length + lists.length === 0) return { part: "", cut: false };
  const text = [NOT_SHOWN_MARKER, ...pieces].join("\n");
  if (text.length > NOT_SHOWN_MAX)
    return {
      part: `${cutAt(text, NOT_SHOWN_MAX - NOT_SHOWN_CUT.length)}${NOT_SHOWN_CUT}`,
      cut: true,
    };
  const part = [text, ...lists].join("\n");
  if (part.length <= NOT_SHOWN_MAX) return { part, cut: false };
  // Whole lines only: half an address is another address.
  const kept = cutAt(part, NOT_SHOWN_MAX - MORE_ADDRESSES.length);
  return {
    part: `${kept.slice(0, Math.max(text.length, kept.lastIndexOf("\n")))}${MORE_ADDRESSES}`,
    cut: false,
  };
}

export type MailText = {
  /** What the model reads: the shown text, then the marked part. */
  body: string;
  /** The message's own shown text alone, for anything that decides. */
  shown: string;
  /** Whether text was left out. */
  cut: boolean;
  /**
   * Set when the HTML was not read to its end. `unreadable` is the mail's own doing; `unavailable`
   * says that no reader could take it, and another try may read it.
   */
  notRead?: "unavailable" | "unreadable";
};

/**
 * A mail's body from its plain part and its HTML part, no longer than `limit`. It does not throw for
 * anything the mail holds: a reading that fails gives the plain-text copy under its line.
 */
export function mailText(
  parts: MailParts,
  limit: number,
  cutMarker: string,
  now?: Clock,
): MailText {
  try {
    return readParts(parts, limit, cutMarker, new Budget(now));
  } catch {
    const stand = unreadMail(parts.plain, limit, cutMarker, !!parts.html);
    return parts.html ? { ...stand, notRead: "unreadable" } : stand;
  }
}

/**
 * What stands for a mail that could not be read. With an HTML part, nothing is left for a rule that
 * decides: the plain-text copy was not held against it.
 */
export function unreadMail(
  plain: string | null | undefined,
  limit: number,
  cutMarker: string,
  html: boolean,
): MailText {
  let text = "";
  try {
    text = plainOf(cutAt(plain ?? "", limit));
  } catch {
    // Nothing of the mail is given.
  }
  const note = text ? PLAIN_KEPT : UNREAD;
  const room = limit - note.length - cutMarker.length - 2;
  const shown = text ? `${cutAt(text, room)}${cutMarker}` : "";
  return {
    body: [note, shown].filter(Boolean).join("\n\n").toWellFormed(),
    shown: html ? "" : shown.toWellFormed(),
    cut: true,
  };
}

/** The first `most` characters of a text, the places of its links not counted. */
function cutLinked(text: string, most: number): string {
  let end = Math.max(0, most);
  for (let at = text.indexOf(LINK); at >= 0 && at <= end; ) {
    end++;
    at = text.indexOf(LINK, at + 1);
  }
  return cutAt(text, end);
}

/**
 * Writes each link's address at its place, the first ones first while `left` lasts. The addresses
 * have a room of their own, so that many long ones never push out the text.
 */
function addressed(
  text: string,
  links: readonly string[],
  budget: { left: number; out: number },
): string {
  const pieces = text.split(LINK);
  let out = pieces[0] as string;
  for (let at = 1; at < pieces.length; at++) {
    const written = links[at - 1] as string;
    const next = pieces[at] as string;
    if (budget.out > 0 || written.length > budget.left) {
      budget.out++;
      out += next;
      continue;
    }
    budget.left -= written.length;
    const gap = out && !/\s/.test(out.slice(-1)) ? " " : "";
    out += `${gap}${written}${/^[\p{L}\p{N}<(]/u.test(next) ? " " : ""}${next}`;
  }
  return out;
}

function readParts(
  parts: MailParts,
  limit: number,
  cutMarker: string,
  budget: Budget,
): MailText {
  const layout = parts.layout ?? "lines";
  const sections = [parts, ...(parts.attached ?? [])].map((message) =>
    readMessage(message, layout, budget),
  );
  const marked = markedPart(sections);
  let room = limit - (marked.part ? marked.part.length + 2 : 0);
  let cut = marked.cut;
  let shown = "";
  const out: string[] = [];
  const addresses = { left: LINKS_CHARS, out: 0 };
  sections.forEach((section, index) => {
    if (section.unread) cut = true;
    const heading = [index > 0 ? ATTACHED_HEADING : "", section.note]
      .filter(Boolean)
      .join("\n");
    const before = heading ? heading.length + 2 : 0;
    const after = section.after ? `${PLAIN_KEPT}\n\n${section.after}` : "";
    // The plain copy has what the part read leaves, and half the room at least when it needs it.
    const kept = after
      ? Math.min(after.length + 2, Math.floor((room - before) / 2))
      : 0;
    const fit = (value: string, most: number, incomplete = false) => {
      if (!incomplete && value.length <= most) return value;
      cut = true;
      return `${cutAt(value, most - cutMarker.length)}${cutMarker}`;
    };
    const text = fit(section.text, room - before - kept, section.incomplete);
    const head = [heading, text].filter(Boolean).join("\n\n");
    const rest = after ? fit(after, room - head.length - 2) : "";
    const piece = [head, rest].filter(Boolean).join("\n\n");
    if (piece.length > room) return;
    // The same text again, with the addresses: what is measured and decided on is without them.
    let written = piece;
    if (section.linked) {
      const most = room - before - kept;
      const whole = !section.incomplete && section.text.length <= most;
      const body = addressed(
        whole
          ? section.linked.text
          : `${cutLinked(section.linked.text, most - cutMarker.length)}${cutMarker}`,
        section.linked.links,
        addresses,
      );
      written = [heading, body, rest].filter(Boolean).join("\n\n");
    }
    if (written) out.push(written);
    if (index === 0)
      shown =
        section.decides === undefined ? text : cutAt(section.decides, limit);
    room -= piece.length + 2;
  });
  const more = addresses.out
    ? `(${addresses.out} more link address${addresses.out === 1 ? " was" : "es were"} left out)`
    : "";
  return {
    body: [...out, more, marked.part]
      .filter(Boolean)
      .join("\n\n")
      .toWellFormed(),
    shown: shown.toWellFormed(),
    cut,
    ...(sections[0]?.unread ? { notRead: "unreadable" as const } : {}),
  };
}
