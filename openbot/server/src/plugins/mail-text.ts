/**
 * What a mail shows, and what it only holds (D465). One reading for every place that hands a mail's
 * text to a model: the two Gmail connections and the email trigger.
 *
 * A mail is something anyone can send. Its HTML can carry text the person's mail program never draws,
 * and its plain-text copy can say something else than the HTML the person reads. The text a person
 * sees comes first; the rest comes after it, under a line only this module can write.
 *
 * Reading is synchronous, so what one mail can cost is bounded: by the size read, by limits on the
 * shape of the document and its styles, and by one count of work ({@link Budget}).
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
const ADDRESSES = "(addresses written only in the mail's plain-text copy)";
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

/**
 * The work one mail may cost, in units of a few nanoseconds. Parsing may take the first part of it, so
 * that what was parsed can still be read.
 */
const WORK = 80_000_000;
const PARSE_WORK = 48_000_000;

class TooComplex extends Error {}

export class Budget {
  private used = 0;
  spend(units: number, most = WORK): void {
    this.used += units;
    if (this.used > most) throw new TooComplex();
  }
}

/** The brackets of this module's lines, and the look-alike pair, written as plain brackets. */
export function unmarked(text: string): string {
  return text.replace(/[\u27e6\u301a]/g, "[").replace(/[\u27e7\u301b]/g, "]");
}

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

type Declaration = { property: string; value: string; important: boolean };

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

function declarations(text: string): Declaration[] {
  const out: Declaration[] = [];
  const add = (property: string, value: string, important: boolean) => {
    if (accepted(property, value)) out.push({ property, value, important });
  };
  for (const piece of splitDeclarations(uncommented(text))) {
    const colon = piece.indexOf(":");
    if (colon <= 0) continue;
    const property = unescapeCss(piece.slice(0, colon)).trim().toLowerCase();
    let value = unescapeCss(piece.slice(colon + 1))
      .trim()
      .toLowerCase();
    const bang = value.lastIndexOf("!");
    const important = bang >= 0 && value.slice(bang + 1).trim() === "important";
    if (important) value = value.slice(0, bang).trim();
    if (property === "overflow") {
      const [x = "", y = x] = value.split(/\s+/);
      add("overflow-x", x, important);
      add("overflow-y", y, important);
    } else if (property === "font") {
      // The size is the first length that is not a weight; a weight carries no unit and is not 0.
      for (const token of value.split(/\s+/)) {
        const size = token.split("/")[0] ?? "";
        if (/^0$|^(\d+|\d*\.\d+)(px|pt|em|rem|%)$/.test(size)) {
          add("font-size", size, important);
          break;
        }
      }
    } else if (property === "background") {
      // A real value is short; the search below would be slow on a very long one.
      value = value.slice(0, 500);
      const image = /url\(|gradient\(/.test(value);
      add("background-image", image ? "image" : "none", important);
      const colour = value
        .match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b[a-z]+\b/g)
        ?.find((token) => parseColour(token) !== null);
      // A colour written in a way this reader does not work out is still a colour.
      const other = /(hsla?|hwb|lab|lch|oklab|oklch|color|var|env)\(/.test(
        value,
      );
      add(
        "background-color",
        other ? "var()" : (colour ?? "transparent"),
        important,
      );
    } else if (PROPERTIES.has(property)) add(property, value, important);
  }
  return out;
}

/** A property's winning value: `!important`, then specificity, then what came last. */
type Winner = { value: string; important: boolean; weight: number };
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
  /** The elements a rule this reader does not judge gives a background to. */
  painted: Rules;
  /** Such a rule could give one to any element. */
  anyPainted: boolean;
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
    .slice(0, MAX_SELECTOR_CHARS * 2)
    .replace(/\[[^\]]*\]?/g, "")
    .replace(/::?[-a-zA-Z]+(\([^()]*\))?/g, "")
    .trim()
    .split(/[\s>+~]+/)
    .at(-1);
  if (!last || !addRule(sheet.painted, last, PAINTS, 0))
    sheet.anyPainted = true;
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

/** Whether a media list holds on a desktop screen: no condition, or only a small `min-width`. */
function onScreen(media: string): boolean {
  if (media.trim() === "") return true;
  return media
    .slice(0, MAX_SELECTOR_CHARS)
    .split(",")
    .some((one) => {
      const terms = one
        .trim()
        .toLowerCase()
        .replace(/^only /, "")
        .split(" and ");
      return terms.every((term) => {
        const text = term.trim();
        if (text === "all" || text === "screen") return true;
        const width = /^\(\s?min-width\s?:\s?(\d{1,4})(px|em)\s?\)$/.exec(text);
        return (
          width !== null &&
          Number(width[1]) * (width[2] === "em" ? 16 : 1) <= DESKTOP_WIDTH
        );
      });
    });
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
      budget.spend(block.length * 8, PARSE_WORK);
      if (prelude.startsWith("@")) {
        const media = /^@media\b(.*)$/is.exec(prelude)?.[1];
        if (media !== undefined && nested < 3)
          addSheet(
            sheet,
            block,
            budget,
            judged && onScreen(media.replace(/\s+/g, " ")),
            nested + 1,
          );
      } else {
        const body = winners(declarations(block));
        const paints =
          body.has("background-color") || body.has("background-image");
        if (body.size > 0)
          for (const selector of prelude.split(",")) {
            if (++sheet.selectors > MAX_SELECTORS) throw new TooComplex();
            const name = unescapeCss(selector.trim());
            const read =
              judged && addRule(sheet.judged, name, body, sheet.order++);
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
  parser.onStartTag = (token) => {
    scan();
    start.call(parser, token);
  };
  const end = parser.onEndTag;
  parser.onEndTag = (token) => {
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
  let cut = false;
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
    anyPainted: false,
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
        onScreen(attributeOf(node, "media") ?? ""),
      );
    }
  } catch (error) {
    if (!(error instanceof TooComplex)) throw error;
    sheet.cut = true;
  }
  return sheet;
}

/** The style the sheet's rules and the element's own give it. */
function styleOf(element: Element, sheet: Sheet, budget: Budget): Style {
  const style: Style = new Map();
  const tag = element.tagName;
  const id = attributeOf(element, "id");
  const classes = new Set(
    (attributeOf(element, "class") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, MAX_CLASSES),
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
    declarations(inline).forEach((declaration, index) => {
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
): Above {
  const style = styleOf(element, sheet, budget);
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
    const written = value(property) ?? attributeOf(element, attribute);
    if (
      written === undefined ||
      /^(inherit|unset|currentcolor)$/i.test(written)
    )
      return undefined;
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

  const behind = value("background-color") ?? attributeOf(element, "bgcolor");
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
    const parsed = parseColour(behind);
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

export type ReadHtml = {
  /** The text a person would see. */
  shown: string;
  /** The text that is in the mail and is not drawn. */
  hidden: string;
  /** Whether the HTML was too long or too involved to be read to its end. */
  cut: boolean;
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
  const parsed = parseHtml(long ? html.slice(0, HTML_MAX_CHARS) : html, budget);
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
    background: sheet.anyPainted ? "unknown" : WHITE,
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

  const visit = (node: Node, above: Above) => {
    if (!isElement(node)) {
      if (node.nodeName !== "#text" || !("value" in node)) return;
      const value = node.value.replaceAll(CELL, "");
      // The line breaks of the source between rows and cells are not text.
      const parent = node.parentNode;
      if (
        parent &&
        "tagName" in parent &&
        ROWS.has(parent.tagName) &&
        !/\S/.test(value)
      )
        return;
      if (unseen(above)) {
        if (apart) hidden.push("\n");
        apart = false;
        hidden.push(value);
      } else {
        apart = apart || /\S/.test(value);
        shown.push(value);
      }
      return;
    }
    const tag = node.tagName;
    if (NOT_READ.has(tag)) return;
    if (tag === "desc" && node.namespaceURI.endsWith("svg")) return;
    budget.spend(400);
    const here = inherit(node, sheet, above, budget);
    // A line break stands where the element does, even when its own text is invisible: a container
    // at font size 0 around readable cells is common.
    const gap = (text: string) => {
      if (!here.off) shown.push(text);
      if (unseen(here)) hidden.push(text);
    };
    if (layout === "spaces") gap(" ");
    else if (tag === "br") gap("\n");
    else if (tag === "li") gap("\n- ");
    else if ((tag === "td" || tag === "th") && node.parentNode) {
      if (rows.has(node.parentNode)) gap(CELL);
      if (!here.off) rows.add(node.parentNode);
    }
    steps.push({
      end: () => {
        if (layout === "spaces") gap(" ");
        else if (BLOCK_END.test(tag)) gap("\n");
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

  const flat = (text: string) =>
    layout === "spaces" ? text.replace(/\s+/g, " ").trim() : tidy(text);
  // Newsletters pad their first hidden line with characters nobody sees; they would fill the part.
  // Taken out before the spaces are collapsed, so none of them holds a long run of spaces apart.
  const rest = flat(
    hidden
      .join("")
      .replace(/\p{Default_Ignorable_Code_Point}/gu, "")
      .replace(/\u2007/g, " "),
  ).replace(/\n{2,}/g, "\n");
  return {
    shown: unmarked(flat(shown.join(""))),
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
    budget.spend(100);
    out.push({
      word: word.normalize("NFKC").toLowerCase(),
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
  const text = comparable(plain);
  const visible = comparable(shown);
  const passages: string[] = [];
  const addresses = [
    ...new Set(Array.from(text.matchAll(URLS), (match) => match[0])),
  ].filter((address) => !visible.includes(address));
  try {
    const all = words(text, budget);
    const seen = words(visible, budget).map((w) => w.word);
    const known = new Set(seen);
    const runs = new Set<string>();
    for (let at = 0; at + RUN <= seen.length; at++)
      runs.add(seen.slice(at, at + RUN).join(" "));
    const covered = new Array<boolean>(all.length).fill(false);
    for (let at = 0; at + RUN <= all.length; at++) {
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

function cutAt(text: string, length: number): string {
  if (text.length <= length) return text;
  const last = text.charCodeAt(Math.max(0, length - 1));
  return text.slice(
    0,
    Math.max(0, last >= 0xd800 && last <= 0xdbff ? length - 1 : length),
  );
}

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
  hidden: string;
  addresses: string[];
};

/**
 * One message. The body is what its HTML shows; the plain-text copy is the body only when there is no
 * HTML, or the HTML shows no text or could not be read to its end, and then a line says so.
 */
function readMessage(
  parts: MessageParts,
  layout: "lines" | "spaces",
  budget: Budget,
): Section {
  const plain = unmarked((parts.plain ?? "").replace(/\r\n?/g, "\n").trim());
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
  if (!partial && /[\p{L}\p{N}]/u.test(read.shown)) {
    section.text = read.shown;
    section.incomplete = false;
    if (plain) {
      const held = read.hidden
        ? ` ${words(comparable(read.hidden), new Budget())
            .map((w) => w.word)
            .join(" ")} `
        : "";
      const compared = comparePlain(
        cutAt(plain, PLAIN_MAX_CHARS),
        read.shown,
        budget,
      );
      // What the hidden HTML already says is not listed twice.
      section.plainOnly = compared.passages.filter(
        (passage) =>
          !held.includes(
            ` ${words(passage, new Budget())
              .map((w) => w.word)
              .join(" ")} `,
          ),
      );
      section.addresses = compared.addresses;
    }
  } else if (plain) section.note = PLAIN_KEPT;
  else {
    section.text = read.shown;
    section.incomplete = partial;
    if (partial) section.note = PARTLY_READ;
  }
  return section;
}

/** Everything that is not shown, in one part no longer than its limit. */
function markedPart(sections: readonly Section[]): {
  part: string;
  cut: boolean;
} {
  const pieces: string[] = [];
  sections.forEach((section, index) => {
    const from = index > 0 ? "(from the attached message)\n" : "";
    const { plainOnly, hidden, addresses } = section;
    const own = [
      plainOnly.length ? `${PLAIN_ONLY}\n${plainOnly.join("\n")}` : "",
      hidden && plainOnly.length ? `${HTML_HIDDEN}\n${hidden}` : hidden,
      // Last, so that a long list of addresses is what is cut first.
      addresses.length ? `${ADDRESSES}\n${addresses.join("\n")}` : "",
    ].filter(Boolean);
    if (own.length) pieces.push(`${from}${own.join("\n")}`);
  });
  if (pieces.length === 0) return { part: "", cut: false };
  const part = `${NOT_SHOWN_MARKER}\n${pieces.join("\n")}`;
  if (part.length <= NOT_SHOWN_MAX) return { part, cut: false };
  return {
    part: `${cutAt(part, NOT_SHOWN_MAX - NOT_SHOWN_CUT.length)}${NOT_SHOWN_CUT}`,
    cut: true,
  };
}

export type MailText = {
  /** What the model reads: the shown text, then the marked part. */
  body: string;
  /** The message's own shown text alone, for anything that decides. */
  shown: string;
  /** Whether text was left out. */
  cut: boolean;
};

/** A mail's body from its plain part and its HTML part, no longer than `limit`. */
export function mailText(
  parts: MailParts,
  limit: number,
  cutMarker: string,
): MailText {
  const budget = new Budget();
  const layout = parts.layout ?? "lines";
  const sections = [parts, ...(parts.attached ?? [])].map((message) =>
    readMessage(message, layout, budget),
  );
  const marked = markedPart(sections);
  let room = limit - (marked.part ? marked.part.length + 2 : 0);
  let cut = marked.cut;
  let shown = "";
  const out: string[] = [];
  sections.forEach((section, index) => {
    const heading = [index > 0 ? ATTACHED_HEADING : "", section.note]
      .filter(Boolean)
      .join("\n");
    const before = heading ? heading.length + 2 : 0;
    let text = section.text;
    if (section.incomplete || text.length > room - before) {
      cut = true;
      text = `${cutAt(text, room - before - cutMarker.length)}${cutMarker}`;
    }
    const piece = [heading, text].filter(Boolean).join("\n\n");
    if (piece.length > room) return;
    if (piece) out.push(piece);
    if (index === 0) shown = text;
    room -= piece.length + 2;
  });
  return {
    body: [...out, marked.part].filter(Boolean).join("\n\n"),
    shown,
    cut,
  };
}
