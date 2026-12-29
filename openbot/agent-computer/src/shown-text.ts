/**
 * What a page shows, and what it only holds (D464).
 *
 * The text a Bot reads is what a person could see by scrolling the page. Text that is in the document
 * and is not shown (a closed menu, a tab, a closed `details`, a screen-reader label, or a sentence
 * written there for an agent alone) is kept apart, so that the caller can mark it.
 *
 * The page is only read: nothing is added, removed, scrolled or restyled. One walk over the body asks
 * the browser for the computed style of each element and the rectangles of each run of text, and
 * rebuilds the line breaks and table columns that `innerText` would give.
 *
 * What is judged "not shown": `display:none`, `visibility` hidden or collapse,
 * `content-visibility:hidden`, a closed `details`, opacity under 0.05, a font under 2px, a box of one
 * pixel or less that clips its content, `clip` or `clip-path` that leaves nothing, a text with no
 * rectangle or none larger than half a pixel, and a place no scrolling reaches. `aria-hidden` and the
 * `hidden` attribute are not reasons by themselves: a page's own style can show both.
 *
 * What is NOT detected: text in the background's colour, text under another element or an image,
 * small but not tiny type, text pushed out of a clipping box that has a size, and anything inside a
 * shadow root's own styles. A page that answers the browser's style questions falsely is believed.
 */
import type { Page } from "playwright";
import type { RawLink } from "./page-links";

/** The most a read waits for style sheets, fonts and short animations before it looks at the page. */
export const DRAW_WAIT_MS = 1_500;

export type ShownPage = {
  /** The text a person could see by scrolling. */
  shown: string;
  /** The text that is in the page and is not shown. */
  notShown: string;
  /** What the page's relative links are relative to: `document.baseURI`. */
  base: string;
  /** The links that are shown, in the order of the page. */
  links: RawLink[];
  /** The links that are not shown, in the order of the page. */
  notShownLinks: RawLink[];
};

export type ShownPageArgs = {
  sensitive: string;
  scan: number;
  hrefLimit: number;
};

/**
 * Wait, briefly, for what decides whether text is drawn: a style sheet still loading would leave
 * hidden text looking shown, and a page that waits for its font, or fades itself in, would look
 * hidden. Bounded from this side, so a page that replaced its own timers cannot hold the read.
 */
export async function waitUntilDrawn(target: Page): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    target
      .evaluate(async (limit) => {
        // Every property here is optional: a page can name an element over it.
        const until = new Promise((done) => setTimeout(done, limit));
        const sheets = Array.from(
          document.querySelectorAll<HTMLLinkElement>("link[rel~=stylesheet]"),
        )
          .filter((link) => !link.sheet && !link.disabled)
          .map(
            (link) =>
              new Promise((done) => {
                link.addEventListener("load", done, { once: true });
                link.addEventListener("error", done, { once: true });
              }),
          );
        await Promise.race([Promise.all(sheets), until]);
        await Promise.race([document.fonts?.ready, until]);
        // Only animations that end within the wait: a spinner never does.
        const ending = (document.getAnimations?.() ?? [])
          .filter((animation) => {
            const end = animation.effect?.getComputedTiming().endTime;
            return (
              animation.playState === "running" &&
              typeof end === "number" &&
              end <= limit
            );
          })
          .map((animation) => animation.finished.catch(() => undefined));
        await Promise.race([Promise.all(ending), until]);
      }, DRAW_WAIT_MS)
      // A page that moved or closed is for the read that follows to report.
      .catch(() => undefined),
    new Promise((done) => {
      timer = setTimeout(done, DRAW_WAIT_MS + 500);
    }),
  ]);
  clearTimeout(timer);
}

/** The walk itself. Serialised into the page, so it closes over nothing in this module. */
export function walkShownPage({
  sensitive,
  scan,
  hrefLimit,
}: ShownPageArgs): ShownPage {
  type Out = {
    parts: string[];
    breaks: number;
    space: boolean;
    tab: boolean;
  };
  /** What a node takes from its ancestors. */
  type Above = {
    /** Not drawn at all: `display:none`, a closed `details`, skipped content. */
    off: boolean;
    opacity: number;
    /** Clipped to nothing, for content in the flow, an absolute box and a fixed box. */
    cut: boolean;
    cutAbsolute: boolean;
    cutFixed: boolean;
    /** Inside `content-visibility:auto`, whose content may not be laid out until it is near. */
    lazy: boolean;
    /** Inside a form control whose text is drawn by the control and not by the page. */
    control: boolean;
    /** Placed against the viewport, so scrolling the page does not move it. */
    fixed: boolean;
    /** Inside a box that clips or scrolls its own content. */
    boxed: boolean;
    /** How far the boxes above are scrolled. */
    x: number;
    y: number;
  };

  const make = (): Out => ({ parts: [], breaks: 0, space: false, tab: false });
  const shown = make();
  const notShown = make();
  const add = (out: Out, text: string) => {
    if (out.parts.length > 0) {
      if (out.breaks > 0) out.parts.push("\n".repeat(Math.min(out.breaks, 2)));
      else if (out.tab) out.parts.push("\t");
      else if (out.space) out.parts.push(" ");
    }
    out.breaks = 0;
    out.tab = false;
    out.space = false;
    out.parts.push(text);
  };
  const breakBoth = (above: Above, lines: number) => {
    if (!above.off) shown.breaks = Math.max(shown.breaks, lines);
    notShown.breaks = Math.max(notShown.breaks, lines);
  };

  /*
   * A form control named `firstChild` or `getAttribute`, or an image named `body`, replaces that
   * property on its form or on the document. So the tree is read through the prototypes, and a page
   * cannot use a name to have some of its text skipped or the read fail.
   */
  const getter = <T>(proto: object, key: string) => {
    const read = Object.getOwnPropertyDescriptor(proto, key)?.get;
    return (node: object) => read?.call(node) as T;
  };
  const get = <T>(proto: object, node: object, key: string) =>
    getter<T>(proto, key)(node);
  const attribute = (node: Element, name: string) =>
    Element.prototype.getAttribute.call(node, name);
  const first = (node: Element, selector: string) =>
    Element.prototype.querySelector.call(node, selector);
  const all = (node: Element, selector: string) =>
    Array.from(Element.prototype.querySelectorAll.call(node, selector));
  const rectsOf = (node: Element) =>
    Array.from(Element.prototype.getClientRects.call(node));
  const boxOf = (node: Element) =>
    Element.prototype.getBoundingClientRect.call(node);
  const closest = (node: Element, selector: string) =>
    Element.prototype.closest.call(node, selector);
  const firstChild = getter<Node | null>(Node.prototype, "firstChild");
  const nextSibling = getter<Node | null>(Node.prototype, "nextSibling");
  const nodeType = getter<number>(Node.prototype, "nodeType");
  const localName = getter<string>(Element.prototype, "localName");
  const scrollLeft = getter<number>(Element.prototype, "scrollLeft");
  const scrollTop = getter<number>(Element.prototype, "scrollTop");
  const clientWidth = getter<number>(Element.prototype, "clientWidth");
  const clientHeight = getter<number>(Element.prototype, "clientHeight");

  const root = get<Element>(Document.prototype, document, "documentElement");
  const body = get<HTMLElement | null>(Document.prototype, document, "body");
  const links: RawLink[] = [];
  const notShownLinks: RawLink[] = [];
  const base = get<string>(Node.prototype, document, "baseURI");
  if (!body) return { shown: "", notShown: "", base, links, notShownLinks };

  const rootStyle = getComputedStyle(root);
  const bodyStyle = getComputedStyle(body);
  // Which side of the page's start no scrolling reaches.
  const fromRight =
    rootStyle.direction === "rtl" ||
    bodyStyle.direction === "rtl" ||
    rootStyle.writingMode === "vertical-rl" ||
    bodyStyle.writingMode === "vertical-rl";
  const sidewaysLocked = [rootStyle.overflowX, bodyStyle.overflowX].some(
    (value) => value === "hidden" || value === "clip",
  );
  const width = get<number>(Element.prototype, root, "clientWidth");
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;

  /** Whether no scrolling would bring this rectangle onto the screen. */
  const unreachable = (rect: DOMRect, above: Above): boolean => {
    const left = rect.left + above.x;
    const right = rect.right + above.x;
    const bottom = rect.bottom + above.y;
    const top = rect.top + above.y;
    if (above.fixed) {
      if (right <= 0 || bottom <= 0) return true;
      // Past the far edges only outside a scrolling box, which could bring it back.
      return (
        !above.boxed && (left >= window.innerWidth || top >= window.innerHeight)
      );
    }
    if (bottom + scrollY <= 0) return true;
    if (fromRight) return left + scrollX >= width;
    if (right + scrollX <= 0) return true;
    return sidewaysLocked && !above.boxed && left + scrollX >= width;
  };

  const range = Document.prototype.createRange.call(document);
  const drawn = (node: Text, above: Above): boolean => {
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    if (rects.length === 0) return above.lazy;
    for (const rect of rects) {
      if (rect.width < 0.5 || rect.height < 0.5) continue;
      if (!unreachable(rect, above)) return true;
    }
    return false;
  };

  const clipsAll = (style: CSSStyleDeclaration, element: Element): boolean => {
    if (style.position === "absolute" || style.position === "fixed") {
      const [top, right, bottom, left] = (
        /^rect\((.*)\)$/.exec(style.clip)?.[1] ?? ""
      )
        .split(/[\s,]+/)
        .map(Number.parseFloat);
      if ((right ?? NaN) - (left ?? NaN) <= 1) return true;
      if ((bottom ?? NaN) - (top ?? NaN) <= 1) return true;
    }
    const path = style.clipPath;
    if (!path || path === "none") return false;
    if (/^(circle|ellipse)\(\s*0(px|%)?[\s)]/.test(path)) return true;
    const box = boxOf(element);
    const size = (value: string | undefined, whole: number) =>
      value === undefined
        ? 0
        : value.endsWith("%")
          ? (Number.parseFloat(value) / 100) * whole
          : Number.parseFloat(value);
    const inset = /^inset\(([^)]*)\)/.exec(path)?.[1];
    if (inset !== undefined) {
      const [t, r = t, b = t, l = r] = (inset.split(" round ")[0] ?? "")
        .trim()
        .split(/\s+/);
      return (
        (box.height > 0 &&
          size(t, box.height) + size(b, box.height) >= box.height) ||
        (box.width > 0 && size(l, box.width) + size(r, box.width) >= box.width)
      );
    }
    const polygon = /^polygon\((?:(?:nonzero|evenodd),)?(.*)\)/.exec(path)?.[1];
    if (polygon !== undefined && !polygon.includes("calc(")) {
      const points = polygon.split(",").map((point) => {
        const [px, py] = point.trim().split(/\s+/);
        return [size(px, box.width), size(py, box.height)] as const;
      });
      let area = 0;
      points.forEach(([ax, ay], index) => {
        const [bx, by] = points[(index + 1) % points.length] ?? [ax, ay];
        area += ax * by - bx * ay;
      });
      // A self-crossing shape can sum to zero too, so every corner has to lie on one line.
      const [first] = points;
      const second = points.find(
        ([px, py]) => px !== first?.[0] || py !== first?.[1],
      );
      return (
        area === 0 &&
        (!first ||
          !second ||
          points.every(
            ([px, py]) =>
              (second[0] - first[0]) * (py - first[1]) ===
              (second[1] - first[1]) * (px - first[0]),
          ))
      );
    }
    return false;
  };

  const chrome =
    "header, nav, footer, aside, [role=banner], [role=navigation], [role=contentinfo], [role=complementary]";
  let anchors = 0;
  const anchorWanted = (anchor: Element): string | undefined => {
    if (anchors >= scan) return undefined;
    anchors += 1;
    const href = attribute(anchor, "href") ?? "";
    return href && href.length <= hrefLimit ? href : undefined;
  };
  const addLink = (
    list: RawLink[],
    anchor: Element,
    href: string,
    label: string,
  ) => {
    list.push({
      href,
      label: label.slice(0, 400),
      chrome: closest(anchor, chrome) !== null,
      sensitive:
        closest(anchor, sensitive) !== null ||
        first(anchor, sensitive) !== null,
    });
  };
  const named = (anchor: Element) =>
    attribute(anchor, "aria-label") ||
    attribute(anchor, "title") ||
    first(anchor, "img[alt]")?.getAttribute("alt") ||
    "";

  const visit = (element: Element, parent: Above) => {
    const tag = localName(element);
    if (tag === "script" || tag === "style" || tag === "noscript") return;
    if (tag === "template") return;
    if (tag === "svg") {
      // Its text is not read; its links are still the page's links.
      for (const anchor of all(element, "a[href]")) {
        const href = anchorWanted(anchor);
        if (!href) continue;
        const drawnLink = !parent.off && rectsOf(anchor).length > 0;
        addLink(drawnLink ? links : notShownLinks, anchor, href, named(anchor));
      }
      return;
    }

    const style = getComputedStyle(element);
    const display = style.display;
    const position = style.position;
    const boxless = display === "contents";
    const above: Above = { ...parent };
    above.off = parent.off || display === "none";

    if (!above.off && !boxless) {
      if (position === "fixed") {
        above.cut = parent.cutFixed;
        above.fixed = true;
        above.boxed = false;
        above.x = 0;
        above.y = 0;
      } else if (position === "absolute") {
        above.cut = parent.cutAbsolute;
      }
      above.opacity *= Number.parseFloat(style.opacity);
      const filter = style.filter;
      if (filter !== "none" && filter.includes("opacity(0)")) above.opacity = 0;
      if (clipsAll(style, element)) {
        above.cut = true;
        above.cutFixed = true;
        above.cutAbsolute = true;
      }
      const overflows =
        element !== body &&
        display !== "inline" &&
        !display.startsWith("table-row") &&
        (style.overflowX !== "visible" || style.overflowY !== "visible");
      if (overflows) {
        above.boxed = true;
        above.x += scrollLeft(element);
        above.y += scrollTop(element);
        if (
          (style.overflowX !== "visible" && clientWidth(element) <= 1) ||
          (style.overflowY !== "visible" && clientHeight(element) <= 1)
        )
          above.cut = true;
      }
      // What an absolute or fixed box inside this one is clipped by.
      if (above.cut !== above.cutFixed || above.cut !== above.cutAbsolute) {
        const holds =
          style.transform !== "none" ||
          style.filter !== "none" ||
          style.perspective !== "none" ||
          /paint|layout|strict|content/.test(style.contain);
        if (holds) above.cutFixed = above.cut;
        if (holds || position !== "static") above.cutAbsolute = above.cut;
      }
    }

    const cell = display === "table-cell";
    const lines =
      tag === "p"
        ? 2
        : /^(block|flex|grid|list-item|table|flow-root|table-caption|table-row|-webkit-box)$/.test(
              display,
            ) ||
            (display === "none" && !/^(a|span|b|i|em|strong)$/.test(tag))
          ? 1
          : 0;
    if (tag === "br") {
      if (!above.off) shown.breaks += 1;
      notShown.breaks += 1;
      return;
    }
    if (lines) breakBoth(above, lines);
    if (
      cell &&
      get<Element | null>(Element.prototype, element, "previousElementSibling")
    ) {
      if (!above.off) shown.tab = true;
      notShown.tab = true;
    }

    const href = tag === "a" ? attribute(element, "href") : null;
    const wanted = href === null ? undefined : anchorWanted(element);
    const shownFrom = shown.parts.length;
    const notShownFrom = notShown.parts.length;

    // `content-visibility:hidden` draws the box and skips what is in it.
    const visibilityOfContent =
      boxless || display === "inline"
        ? "visible"
        : style.getPropertyValue("content-visibility");
    // From here on `above` is what the element's own content takes from it.
    const elementOff = above.off;
    if (tag === "select" || tag === "textarea") {
      const box = boxOf(element);
      if (box.width <= 1 || box.height <= 1 || unreachable(box, above))
        above.cut = true;
      above.control = true;
    }
    if (visibilityOfContent === "hidden") above.off = true;
    if (visibilityOfContent === "auto") above.lazy = true;
    // `undefined` for anything but a closed `details`, and `null` for one with no summary.
    const summary =
      tag === "details" && attribute(element, "open") === null
        ? first(element, ":scope > summary")
        : undefined;
    const faint = Number.parseFloat(style.fontSize) < 2;
    const unseen = style.visibility !== "visible";
    const whiteSpace = style.getPropertyValue("white-space-collapse");
    const keeps = whiteSpace
      ? whiteSpace !== "collapse"
      : style.whiteSpace.startsWith("pre") ||
        style.whiteSpace === "break-spaces";

    for (let child = firstChild(element); child; child = nextSibling(child)) {
      const closed = summary !== undefined && child !== summary;
      const here = closed ? { ...above, off: true } : above;
      const kind = nodeType(child);
      if (kind === Node.ELEMENT_NODE) {
        visit(child as Element, here);
        continue;
      }
      if (kind !== Node.TEXT_NODE) continue;
      let text = (child as Text).data;
      if (!keeps) {
        text = text.replace(/[ \t\r\n\f]+/g, " ");
        const trimmed = text.replace(/^ | $/g, "");
        if (!trimmed) {
          if (text) shown.space = notShown.space = true;
          continue;
        }
        if (text.startsWith(" ")) shown.space = notShown.space = true;
      } else if (!text) continue;
      const hidden =
        here.off ||
        here.cut ||
        here.opacity < 0.05 ||
        faint ||
        unseen ||
        (!here.control && /\S/.test(text) && !drawn(child as Text, here));
      const out = hidden ? notShown : shown;
      add(out, keeps ? text : text.replace(/^ | $/g, ""));
      if (!keeps && text.endsWith(" ")) shown.space = notShown.space = true;
      // Two runs that were apart in the page do not join into one line when listed together.
      if (!hidden) notShown.breaks = Math.max(notShown.breaks, 1);
    }

    if (wanted !== undefined) {
      const words = shown.parts.slice(shownFrom).join("").trim();
      const drawnBox =
        !elementOff &&
        !above.cut &&
        above.opacity >= 0.05 &&
        !unseen &&
        rectsOf(element).some((rect) => !unreachable(rect, above));
      const unseenWords = notShown.parts.slice(notShownFrom).join("").trim();
      // A link that is not on the screen is kept apart, like the text around it.
      if (words || drawnBox)
        addLink(
          links,
          element,
          wanted,
          words ||
            named(element) ||
            (unseenWords ? `(not shown) ${unseenWords}` : ""),
        );
      else
        addLink(notShownLinks, element, wanted, unseenWords || named(element));
    }
    if (lines) {
      above.off = elementOff;
      breakBoth(above, lines);
    }
  };

  visit(body, {
    off: false,
    opacity: Number.parseFloat(rootStyle.opacity),
    cut: false,
    cutAbsolute: false,
    cutFixed: false,
    lazy: false,
    control: false,
    fixed: false,
    boxed: false,
    x: 0,
    y: 0,
  });
  // The root can hide the whole page too.
  if (rootStyle.display === "none")
    return {
      shown: "",
      notShown: [...shown.parts, ...notShown.parts].join(""),
      base,
      links: [],
      notShownLinks: [...links, ...notShownLinks],
    };
  return {
    shown: shown.parts.join(""),
    notShown: notShown.parts.join(""),
    base,
    links,
    notShownLinks,
  };
}
