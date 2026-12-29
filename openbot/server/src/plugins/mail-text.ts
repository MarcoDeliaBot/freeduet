/**
 * What a mail shows, and what it only holds (D465). One reading for every place that hands a mail's
 * text to a model: the two Gmail connections and the email trigger.
 *
 * A mail is something anyone can send. Its HTML can carry text the person's mail program never draws,
 * and its plain-text copy can say something else than the HTML the person reads. The text a person
 * sees comes first; the rest comes after it, under a line only this module can write.
 *
 * There is no browser and no layout here. The HTML is parsed with parse5 (the HTML5 parser, so the tree
 * is the one a browser would build) and judged from inline styles, a few attributes and the simple rules
 * of its own `<style>` elements.
 *
 * Judged not shown: `display:none`, `visibility` hidden or collapse, opacity of 0.05 or less, a font
 * under 2px, a box of 1px or less that clips what is in it, `clip`, `clip-path` or `scale(0)` leaving
 * nothing, a place 500px or more off the left or top, text in the colour of its background when the
 * style names both, the `hidden` attribute and a closed `details`. Comments, `<head>`, `<title>`,
 * `<style>` and `<script>` are not read at all, as before.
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
  "\u27e6HIDDEN TEXT, not shown in the mail: a person does not see the text below\u27e7";
/** The whole marked part is no longer than this, its marker included. */
export const NOT_SHOWN_MAX = 2_000;
const NOT_SHOWN_CUT = "\n(more text that is not shown was left out)";
const PLAIN_ONLY = "(only in the mail's plain-text copy)";
const HTML_HIDDEN = "(in the mail's HTML, hidden)";
export const NOT_COMPARED =
  "\u27e6The mail's HTML version, which the person sees, could not be compared with this plain-text copy\u27e7";

/** The most HTML that is parsed. A longer body is read up to here. */
export const HTML_MAX_CHARS = 5_000_000;
const MAX_DEPTH = 512;
const MAX_NODES = 100_000;
const MAX_ATTRIBUTES = 300;
const MAX_CSS_CHARS = 500_000;
const MAX_COMPOUND_RULES = 100;
const MAX_CLASSES = 100;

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
]);

const LENGTH = /^[+-]?(\d+|\d*\.\d+)(px|pt|pc|in|cm|mm|em|ex|ch|rem|%|vw|vh)?$/;
const DISPLAY =
  /^(none|block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|inline-table|table-[a-z-]+|list-item|contents|flow-root|-webkit-box|initial|inherit|unset|revert)$/;
const SIZE_WORD = /^(x{0,3}-(small|large)|small|medium|large|smaller|larger)$/;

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
      add("background-color", colour ?? "transparent", important);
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
  declarations: Declaration[];
  weight: number;
};
type Sheet = {
  /** One-part selectors, merged by what they name: `div`, `.a`, `#b`, `*`. */
  simple: Map<string, Style>;
  compound: Map<string, Compound[]>;
  order: number;
};

const SELECTOR = /^(\*|[a-z][a-z0-9-]*)?((?:[.#](?:[\w-]|\P{ASCII})+)*)$/iu;

function addRule(sheet: Sheet, selector: string, body: Declaration[]): void {
  const match = SELECTOR.exec(selector);
  if (!match) return;
  const tag = (match[1] ?? "").toLowerCase();
  const parts = match[2]?.match(/[.#][^.#]+/g) ?? [];
  const ids = parts.filter((p) => p[0] === "#").map((p) => p.slice(1));
  const classes = parts.filter((p) => p[0] === ".").map((p) => p.slice(1));
  if (!tag && parts.length === 0) return;
  const specificity =
    ids.length * 100 + classes.length * 10 + (tag && tag !== "*" ? 1 : 0);
  const weight = specificity * 1e7 + sheet.order++;
  const key = ids[0] ? `#${ids[0]}` : classes[0] ? `.${classes[0]}` : tag;
  if (parts.length + (tag && tag !== "*" ? 1 : 0) <= 1) {
    let style = sheet.simple.get(key);
    if (!style) {
      style = new Map();
      sheet.simple.set(key, style);
    }
    for (const declaration of body) apply(style, declaration, weight);
    return;
  }
  const list = sheet.compound.get(key) ?? [];
  if (list.length < MAX_COMPOUND_RULES)
    list.push({ tag, ids, classes, declarations: body, weight });
  sheet.compound.set(key, list);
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

/** A media list that always matches a screen. Any condition makes it one this reader does not judge. */
const onScreen = (media: string) =>
  media.trim() === "" ||
  media.split(",").some((one) => /^\s*(only\s+)?(all|screen)\s*$/i.test(one));

function addSheet(sheet: Sheet, css: string, nested = 0): void {
  let start = 0;
  for (let index = 0; index < css.length; index++) {
    const char = css[index];
    if (char === ";") start = index + 1;
    else if (char === "{") {
      const prelude = css.slice(start, index).trim();
      const end = closing(css, index);
      const block = css.slice(index + 1, end);
      if (prelude.startsWith("@")) {
        const media = /^@media\b(.*)$/is.exec(prelude)?.[1];
        if (media !== undefined && onScreen(media) && nested < 3)
          addSheet(sheet, block, nested + 1);
      } else {
        const body = declarations(block);
        if (body.length > 0)
          for (const selector of prelude.split(","))
            addRule(sheet, unescapeCss(selector.trim()), body);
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

const NAMED_COLOURS: Record<string, string> = {
  white: "#ffffff",
  black: "#000000",
  red: "#ff0000",
  green: "#008000",
  blue: "#0000ff",
  gray: "#808080",
  grey: "#808080",
  silver: "#c0c0c0",
  yellow: "#ffff00",
  orange: "#ffa500",
  navy: "#000080",
  ivory: "#fffff0",
  snow: "#fffafa",
  whitesmoke: "#f5f5f5",
  ghostwhite: "#f8f8ff",
};

function parseColour(value: string): Colour | null {
  const text = value.trim().toLowerCase();
  if (text === "transparent") return [0, 0, 0, 0];
  const named = NAMED_COLOURS[text] ?? text;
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

class TooComplex extends Error {}

/** The tree, or as much of it as stays within the limits. */
function parseHtml(html: string): {
  document: DefaultTreeAdapterMap["document"];
  cut: boolean;
} {
  let nodes = 0;
  const count = () => {
    if (++nodes > MAX_NODES) throw new TooComplex();
  };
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
      onItemPush: () => {
        if (parser.openElements.stackTop > MAX_DEPTH) throw new TooComplex();
      },
    },
  });
  // The tokenizer compares each attribute of a tag with all the others, so their number is bounded.
  const tokenizer = parser.tokenizer as unknown as {
    currentToken: { attrs: unknown[] };
    _leaveAttrName: () => void;
  };
  const leave = tokenizer._leaveAttrName;
  tokenizer._leaveAttrName = () => {
    if (tokenizer.currentToken.attrs.length >= MAX_ATTRIBUTES)
      throw new TooComplex();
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

function styleSheetOf(root: Node): Sheet {
  const sheet: Sheet = { simple: new Map(), compound: new Map(), order: 0 };
  let room = MAX_CSS_CHARS;
  const waiting: Node[] = [root];
  for (let node = waiting.pop(); node; node = waiting.pop()) {
    if (!isElement(node) || node.tagName !== "style") {
      // Last child first, so they are taken in the order of the document.
      const children = childrenOf(node);
      for (let at = children.length - 1; at >= 0; at--)
        waiting.push(children[at] as Node);
      continue;
    }
    if (!onScreen(attributeOf(node, "media") ?? "") || room <= 0) continue;
    const css = childrenOf(node)
      .map((child) => ("value" in child ? child.value : ""))
      .join("")
      .slice(0, room);
    room -= css.length;
    addSheet(sheet, uncommented(css).replace(/<!--|-->/g, " "));
  }
  return sheet;
}

function styleOf(element: Element, sheet: Sheet): Style {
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
  for (const key of keys) {
    for (const [property, winner] of sheet.simple.get(key) ?? [])
      apply(style, { property, ...winner }, winner.weight);
    for (const rule of sheet.compound.get(key) ?? []) {
      if (rule.tag && rule.tag !== "*" && rule.tag !== tag) continue;
      if (rule.ids.some((wanted) => wanted !== id)) continue;
      if (rule.classes.some((wanted) => !classes.has(wanted))) continue;
      for (const declaration of rule.declarations)
        apply(style, declaration, rule.weight);
    }
  }
  const inline = attributeOf(element, "style");
  if (inline)
    declarations(inline).forEach((declaration, index) => {
      apply(style, declaration, 1e12 + index);
    });
  return style;
}

/** What a node takes from its ancestors. */
type Above = {
  /** Nothing inside can be seen, whatever it says of itself. */
  off: boolean;
  invisible: boolean;
  size: number;
  colour: Colour | null;
  /** The background the mail names; `"image"` when nobody can say what is behind the text. */
  background: Colour | "image" | null;
};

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
  return /scale\(\s*0(\.0+)?\s*[,)]/.test(value("transform") ?? "");
}

function inherit(element: Element, sheet: Sheet, above: Above): Above {
  const style = styleOf(element, sheet);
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

  const own = (property: string, attribute: string) =>
    parseColour(value(property) ?? "") ??
    parseColour(attributeOf(element, attribute) ?? "");
  // A link takes its own colour from the program, not the one around it.
  const colour =
    own("color", tag === "font" ? "color" : "") ??
    (tag === "a" && attributeOf(element, "href") !== undefined
      ? null
      : above.colour);
  const behind = own("background-color", "bgcolor");
  const image =
    value("background-image") === "image" ||
    (value("background-image") ?? "").includes("url(") ||
    attributeOf(element, "background") !== undefined;
  const background = image
    ? "image"
    : behind && behind[3] > 0.5
      ? behind
      : above.background;

  return {
    off: above.off || removes(element, style, size),
    invisible,
    size,
    colour,
    background,
  };
}

const unseen = (above: Above) =>
  above.off ||
  above.invisible ||
  above.size < 2 ||
  (above.colour !== null &&
    (above.colour[3] <= 0.05 ||
      (above.background !== null &&
        above.background !== "image" &&
        nearly(above.colour, above.background))));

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
 * element apart by a space and gives one line, as the email trigger always read a mail.
 */
export function readHtml(
  html: string,
  layout: "lines" | "spaces" = "lines",
): ReadHtml {
  const long = html.length > HTML_MAX_CHARS;
  const parsed = parseHtml(long ? html.slice(0, HTML_MAX_CHARS) : html);
  const sheet = styleSheetOf(parsed.document);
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
    background: null,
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
    const here = inherit(node, sheet, above);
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
  enter(childrenOf(parsed.document), () => top);
  for (let step = steps.pop(); step; step = steps.pop())
    if ("end" in step) step.end();
    else visit(step.node, step.above);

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
    cut: long || parsed.cut,
  };
}

/* ---------------------------------------------------------------------------------------------
 * The plain-text copy against the HTML.
 * ------------------------------------------------------------------------------------------- */

/** This many words in a row that the HTML does not show are set apart. */
export const FOREIGN_WORDS = 8;
const RUN = 3;

type Word = { word: string; start: number; end: number };

/** The words of a text and where they are, addresses of pages left out. */
function words(text: string): Word[] {
  const blanked = text.replace(
    /(?:https?:\/\/|www\.)[^\s<>()[\]"']+/gi,
    (url) => " ".repeat(url.length),
  );
  return Array.from(blanked.matchAll(/[\p{L}\p{M}\p{N}]+/gu), (match) => ({
    word: match[0].normalize("NFKC").toLowerCase(),
    start: match.index,
    end: match.index + match[0].length,
  }));
}

/**
 * The plain text in two: what the HTML's shown text also says, and the passages it does not. A word is
 * shown when it is one of three in a row that the HTML shows in that order.
 */
export function comparePlain(
  plain: string,
  shown: string,
): { kept: string; foreign: string[]; keptWords: number; allWords: number } {
  const all = words(plain);
  const seen = words(shown).map((w) => w.word);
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
  const foreign: string[] = [];
  const kept: string[] = [];
  let from = 0;
  let moved = 0;
  for (let at = 0; at < all.length; ) {
    if (covered[at]) {
      at++;
      continue;
    }
    let end = at;
    while (end < all.length && !covered[end]) end++;
    if (end - at >= FOREIGN_WORDS) {
      const start = (all[at] as Word).start;
      // With the punctuation that closes the passage.
      let stop = (all[end - 1] as Word).end;
      while (stop < plain.length && /[^\s\p{L}\p{N}]/u.test(plain[stop] ?? ""))
        stop++;
      kept.push(plain.slice(from, start));
      foreign.push(plain.slice(start, stop));
      from = stop;
      moved += end - at;
    }
    at = end;
  }
  kept.push(plain.slice(from));
  return {
    kept: tidy(kept.join("")),
    foreign,
    keptWords: all.length - moved,
    allWords: all.length,
  };
}

/* ---------------------------------------------------------------------------------------------
 * A mail's body.
 * ------------------------------------------------------------------------------------------- */

function cutAt(text: string, length: number): string {
  if (text.length <= length) return text;
  const last = text.charCodeAt(length - 1);
  return text.slice(0, last >= 0xd800 && last <= 0xdbff ? length - 1 : length);
}

function markedPart(plainOnly: readonly string[], hidden: string): string {
  if (plainOnly.length === 0 && !hidden) return "";
  const sections = [
    plainOnly.length ? `${PLAIN_ONLY}\n${plainOnly.join("\n")}` : "",
    hidden && plainOnly.length ? `${HTML_HIDDEN}\n${hidden}` : hidden,
  ].filter(Boolean);
  const part = `${NOT_SHOWN_MARKER}\n${sections.join("\n")}`;
  if (part.length <= NOT_SHOWN_MAX) return part;
  return `${cutAt(part, NOT_SHOWN_MAX - NOT_SHOWN_CUT.length)}${NOT_SHOWN_CUT}`;
}

export type MailParts = {
  plain?: string | null;
  html?: string | null;
  /** The HTML handed over is only the start of the mail's. */
  htmlIncomplete?: boolean;
  /** The text handed over is only the start of the mail's. */
  incomplete?: boolean;
  layout?: "lines" | "spaces";
};

export type MailText = {
  /** What the model reads: the shown text, then the marked part. */
  body: string;
  /** The shown text alone, for anything that decides. */
  shown: string;
  /** Whether shown text was left out. */
  cut: boolean;
};

/**
 * A mail's body from its plain part and its HTML part, no longer than `limit`.
 *
 * The plain part stays the body when the HTML shows what it says. A passage of it that the HTML does
 * not show goes to the marked part, and when that is most of it, the HTML's shown text is the body.
 */
export function mailText(
  parts: MailParts,
  limit: number,
  cutMarker: string,
): MailText {
  const plain = unmarked((parts.plain ?? "").replace(/\r\n/g, "\n").trim());
  const read = parts.html ? readHtml(parts.html, parts.layout) : null;
  let shown = plain;
  let note = "";
  let plainOnly: string[] = [];
  let incomplete = parts.incomplete ?? false;
  if (read) {
    const partial = read.cut || (parts.htmlIncomplete ?? false);
    if (!plain) {
      shown = read.shown;
      incomplete = incomplete || partial;
    } else {
      const compared = comparePlain(plain, read.shown);
      if (compared.foreign.length === 0) shown = plain;
      else if (partial || words(read.shown).length < FOREIGN_WORDS)
        note = NOT_COMPARED;
      else {
        plainOnly = compared.foreign;
        if (compared.keptWords * 2 < compared.allWords) {
          shown = read.shown;
        } else shown = compared.kept;
      }
    }
  }
  const marked = markedPart(plainOnly, read?.hidden ?? "");
  const around = [note, marked]
    .filter(Boolean)
    .reduce((sum, piece) => sum + piece.length + 2, 0);
  const room = limit - around;
  let cut = false;
  let text = shown;
  if (incomplete || text.length > room) {
    cut = true;
    text = `${cutAt(text, room - cutMarker.length)}${cutMarker}`;
  }
  return {
    body: [note, text, marked].filter(Boolean).join("\n\n"),
    shown: text,
    cut,
  };
}
