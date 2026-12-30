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
 * `content-visibility:hidden`, a closed `details`, opacity (the property or the filter) under 0.05,
 * a font under 2px, transparent ink, a clipping box of one pixel or less (overflow or paint
 * containment), `clip` or `clip-path` that leaves nothing, a text with no rectangle or none larger
 * than half a pixel, a place no scrolling reaches, an option's text behind its `label`, a text
 * area's first text once it was replaced, and what stands inside a `canvas`, `video`, `audio`,
 * `progress`, `meter`, `object` or `iframe` for a reader that cannot show it. `aria-hidden` and the `hidden` attribute are not reasons
 * by themselves: a page's own style can show both.
 *
 * What is NOT detected: text in the background's colour, text under another element or an image,
 * small but not tiny type, text pushed out of a clipping box that still has a size, and other ways of
 * drawing nothing. A page that answers the browser's style questions falsely is believed.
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
  /** Deeper than this the walk stops asking, and marks the rest as not shown. */
  const DEPTH_LIMIT = 800;
  type Out = {
    parts: string[];
    breaks: number;
    space: boolean;
    tabs: number;
  };
  /** A rectangle, in the viewport's coordinates, that scrolling one box can bring into view. */
  type Region = { left: number; right: number; top: number; bottom: number };
  /** Where a box can be seen: what clips it and what scrolls it. */
  type Frame = {
    /** Clipped to nothing by a box of no size. */
    cut: boolean;
    region: Region | null;
    /** Placed against the viewport, so scrolling the page does not move it. */
    fixed: boolean;
  };
  /** What a node takes from its ancestors. */
  type Above = {
    /** Not drawn at all: `display:none`, a closed `details`, skipped content. */
    off: boolean;
    /** Clipped away with everything inside, however it is placed. */
    gone: boolean;
    opacity: number;
    /** For content in the flow, and for an absolute box inside it. */
    flow: Frame;
    absolute: Frame;
    /** Taken out of the flow somewhere above. */
    placed: boolean;
    /** Inside a form control whose text is drawn by the control and not by the page. */
    control: boolean;
    depth: number;
  };

  const make = (): Out => ({ parts: [], breaks: 0, space: false, tabs: 0 });
  const shown = make();
  const notShown = make();
  const lines = (out: Out) => {
    if (out.parts.length > 0 && out.breaks > 0)
      out.parts.push("\n".repeat(Math.min(out.breaks, 2)));
  };
  const add = (out: Out, text: string) => {
    const broke = out.parts.length > 0 && out.breaks > 0;
    lines(out);
    if (out.tabs > 0) out.parts.push("\t".repeat(out.tabs));
    else if (
      !broke &&
      out.space &&
      out.parts.length > 0 &&
      !/[\t\n]$/.test(out.parts[out.parts.length - 1] ?? "")
    )
      out.parts.push(" ");
    out.breaks = 0;
    out.tabs = 0;
    out.space = false;
    out.parts.push(text);
  };
  /** A table cell after the first: written at once, so that an empty cell keeps its column. */
  const tab = (out: Out) => {
    lines(out);
    out.breaks = 0;
    out.space = false;
    out.parts.push("\t");
  };
  const breakBoth = (off: boolean, count: number) => {
    if (!off) shown.breaks = Math.max(shown.breaks, count);
    notShown.breaks = Math.max(notShown.breaks, count);
  };

  /*
   * A page can put a name over a property (a form control named `firstChild`, an image named `body`)
   * or over a global (`window.Node`). So the tree is read through the prototypes that the document's
   * own objects have, and the node types are written as numbers.
   */
  const protoWith = (object: object, key: string): object => {
    let proto = Object.getPrototypeOf(object);
    while (proto && !Object.getOwnPropertyDescriptor(proto, key))
      proto = Object.getPrototypeOf(proto);
    return proto ?? object;
  };
  const getter = <T>(proto: object, key: string) => {
    const read = Object.getOwnPropertyDescriptor(proto, key)?.get;
    return (node: object) => read?.call(node) as T;
  };
  const documentValue = <T>(key: string) =>
    getter<T>(protoWith(document, key), key)(document);
  const root = documentValue<Element | null>("documentElement");
  // A page can take its tree away: there is then nothing to read, which is not an empty page.
  const unread = (base: string): ShownPage => ({
    shown: "(Nothing on this page could be read: it has no content to walk.)",
    notShown: "",
    base,
    links: [],
    notShownLinks: [],
  });
  if (!root) return unread(documentValue<string>("URL"));
  const nodeProto = protoWith(root, "firstChild") as Node;
  const elementProto = protoWith(root, "getAttribute") as Element;
  const attribute = (node: Element, name: string) =>
    elementProto.getAttribute.call(node, name);
  const first = (node: Element, selector: string) =>
    elementProto.querySelector.call(node, selector);
  const all = (node: Element, selector: string) =>
    Array.from(elementProto.querySelectorAll.call(node, selector));
  const rectsOf = (node: Element) =>
    Array.from(elementProto.getClientRects.call(node));
  const boxOf = (node: Element) =>
    elementProto.getBoundingClientRect.call(node);
  const closest = (node: Element, selector: string) =>
    elementProto.closest.call(node, selector);
  const firstChild = getter<Node | null>(nodeProto, "firstChild");
  const nextSibling = getter<Node | null>(nodeProto, "nextSibling");
  const nodeType = getter<number>(nodeProto, "nodeType");
  const parentElement = getter<Element | null>(nodeProto, "parentElement");
  const localName = getter<string>(elementProto, "localName");
  const scrollLeft = getter<number>(elementProto, "scrollLeft");
  const scrollTop = getter<number>(elementProto, "scrollTop");
  const scrollWidth = getter<number>(elementProto, "scrollWidth");
  const scrollHeight = getter<number>(elementProto, "scrollHeight");
  const clientLeft = getter<number>(elementProto, "clientLeft");
  const clientTop = getter<number>(elementProto, "clientTop");
  const clientWidth = getter<number>(elementProto, "clientWidth");
  const clientHeight = getter<number>(elementProto, "clientHeight");

  const body = documentValue<HTMLElement | null>("body");
  const links: RawLink[] = [];
  const notShownLinks: RawLink[] = [];
  const base = getter<string>(nodeProto, "baseURI")(document);
  if (!body) return unread(base);

  /** Every text under a node, as not shown, without recursion and without asking about styles. */
  const rest = (from: Node) => {
    const next: (Node | null)[] = [firstChild(from)];
    while (next.length > 0) {
      const node = next.pop();
      if (!node) continue;
      next.push(nextSibling(node));
      const kind = nodeType(node);
      if (kind === 3) {
        const text = (node as Text).data.replace(/\s+/g, " ").trim();
        if (text) add(notShown, text);
      } else if (
        kind === 1 &&
        !/^(script|style|noscript|template|svg)$/.test(
          localName(node as Element),
        )
      ) {
        notShown.breaks = Math.max(notShown.breaks, 1);
        next.push(firstChild(node));
      }
    }
  };
  /** A page the walk cannot get through is all marked: nothing hidden passes for shown. */
  const nothingShown = (): ShownPage => {
    notShown.parts.length = 0;
    rest(body);
    return {
      shown: "",
      notShown: notShown.parts.join(""),
      base,
      links: [],
      notShownLinks: [],
    };
  };

  const walk = (): ShownPage => {
    const rootStyle = getComputedStyle(root);
    const bodyStyle = getComputedStyle(body);
    // The body's overflow is the viewport's only while the root says nothing.
    const propagated =
      rootStyle.overflowX === "visible" && rootStyle.overflowY === "visible";
    const viewport = propagated ? bodyStyle : rootStyle;
    const locks = (value: string) => value === "hidden" || value === "clip";
    const lockedX = locks(viewport.overflowX);
    const lockedY = locks(viewport.overflowY);
    // Which side of the page's start no scrolling reaches.
    const fromRight =
      rootStyle.direction === "rtl" ||
      bodyStyle.direction === "rtl" ||
      rootStyle.writingMode === "vertical-rl" ||
      bodyStyle.writingMode === "vertical-rl";
    const width = clientWidth(root);
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    /** Whether no scrolling would bring this rectangle onto the screen. */
    const unreachable = (
      rect: DOMRect,
      frame: Frame,
      placed: boolean,
    ): boolean => {
      const region = frame.region;
      if (region)
        return (
          rect.right <= region.left + 0.5 ||
          rect.left >= region.right - 0.5 ||
          rect.bottom <= region.top + 0.5 ||
          rect.top >= region.bottom - 0.5
        );
      if (frame.fixed)
        return (
          rect.right <= 0 ||
          rect.bottom <= 0 ||
          rect.left >= window.innerWidth ||
          rect.top >= window.innerHeight
        );
      if (rect.bottom + scrollY <= 0) return true;
      // A locked page is often one with a notice over it, so what is in the flow stays.
      if (lockedY && placed && rect.top + scrollY >= window.innerHeight)
        return true;
      const before = rect.right + scrollX <= 0;
      const after = rect.left + scrollX >= width;
      if (fromRight) return after || (lockedX && before);
      return before || (lockedX && after);
    };

    const range = (
      protoWith(document, "createRange") as Document
    ).createRange.call(document);
    const drawn = (node: Text, above: Above): boolean => {
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width < 0.5 || rect.height < 0.5) continue;
        if (!unreachable(rect, above.flow, above.placed)) return true;
      }
      return false;
    };

    const size = (value: string | undefined, whole: number) =>
      value === undefined
        ? 0
        : value.endsWith("%")
          ? (Number.parseFloat(value) / 100) * whole
          : Number.parseFloat(value);
    const clipsAll = (
      style: CSSStyleDeclaration,
      element: Element,
    ): boolean => {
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
      // `xywh()` and `rect()` are computed to `inset()`.
      const inset = /^inset\(([^)]*)\)/.exec(path)?.[1];
      if (inset !== undefined) {
        const [t, r = t, b = t, l = r] = (inset.split(" round ")[0] ?? "")
          .trim()
          .split(/\s+/);
        return (
          (box.height > 0 &&
            size(t, box.height) + size(b, box.height) >= box.height) ||
          (box.width > 0 &&
            size(l, box.width) + size(r, box.width) >= box.width)
        );
      }
      const polygon = /^polygon\((?:(?:nonzero|evenodd),)?(.*)\)/.exec(
        path,
      )?.[1];
      if (polygon === undefined || polygon.includes("calc(")) return false;
      const points = polygon.split(",").map((point) => {
        const [px, py] = point.trim().split(/\s+/);
        return [size(px, box.width), size(py, box.height)] as const;
      });
      // Nothing is left when every corner lies on one line.
      const [from] = points;
      const to = points.find(
        ([px, py]) => px !== from?.[0] || py !== from?.[1],
      );
      return (
        !from ||
        !to ||
        points.every(
          ([px, py]) =>
            (to[0] - from[0]) * (py - from[1]) ===
            (to[1] - from[1]) * (px - from[0]),
        )
      );
    };

    const clear = (colour: string) =>
      colour === "transparent" || /(rgba\([^)]*,|\/)\s*0\)$/.test(colour);
    const colours = /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)/g;
    /** Whether a shadow or a background image has some colour. What names none, as a picture, has. */
    const painted = (value: string) => {
      if (value === "none") return false;
      const named = value.includes("url(") ? null : value.match(colours);
      return !named || named.some((colour) => !clear(colour));
    };
    /*
     * The browser writes a shadow list out again at every read, so one of thousands of shadows,
     * inherited by every element, takes seconds. After one such list no other is read: transparent
     * letters then count as unpainted, which marks them.
     */
    let endless = false;
    const shadowed = (style: CSSStyleDeclaration) => {
      if (endless) return false;
      const list = style.textShadow;
      endless = list.length > 10_000;
      return !endless && painted(list);
    };
    /** Letters in a transparent colour that nothing else paints. */
    const noInk = (element: Element, style: CSSStyleDeclaration): boolean => {
      const fill =
        style.getPropertyValue("-webkit-text-fill-color") || style.color;
      if (!clear(fill) || shadowed(style)) return false;
      const stroke = style.getPropertyValue("-webkit-text-stroke-width");
      if (
        Number.parseFloat(stroke) > 0 &&
        !clear(style.getPropertyValue("-webkit-text-stroke-color"))
      )
        return false;
      // A background cut to the shape of the letters, on the element or around it.
      for (let at: Element | null = element; at; at = parentElement(at)) {
        const around = getComputedStyle(at);
        const clipped = `${around.backgroundClip} ${around.getPropertyValue("-webkit-background-clip")}`;
        if (
          clipped.includes("text") &&
          (painted(around.backgroundImage) || !clear(around.backgroundColor))
        )
          return false;
      }
      return true;
    };

    /** Whether an element is the containing block of the fixed and absolute boxes inside it. */
    const holds = (style: CSSStyleDeclaration) =>
      style.transform !== "none" ||
      style.filter !== "none" ||
      style.perspective !== "none" ||
      /paint|layout|strict|content/.test(style.contain);

    /** What a box that clips its content leaves of the frame for that content. */
    const clipped = (
      element: Element,
      style: CSSStyleDeclaration,
      above: Above,
      lazy: boolean,
    ): Frame => {
      const frame = above.flow;
      const scrolls = (value: string) => value === "auto" || value === "scroll";
      const paint = /paint|strict|content/.test(style.contain);
      const wide = clientWidth(element);
      const high = clientHeight(element);
      const flat =
        (wide <= 1 && (style.overflowX !== "visible" || paint || lazy)) ||
        (high <= 1 && (style.overflowY !== "visible" || paint));
      if (flat) return { ...frame, cut: true };
      // A lazy box that is far away has no height yet; only one that was given none counts.
      if (high <= 1 && lazy) {
        const given = (
          element as Element & {
            computedStyleMap?: () => Map<string, object>;
          }
        ).computedStyleMap?.();
        const box = boxOf(element);
        const none = given
          ? String(given.get("height")) !== "auto" ||
            Number.parseFloat(style.maxHeight) <= 1
          : box.top < window.innerHeight && box.bottom >= 0;
        if (none) return { ...frame, cut: true };
      }
      const alongX =
        scrolls(style.overflowX) && scrollWidth(element) > wide + 1;
      const alongY =
        scrolls(style.overflowY) && scrollHeight(element) > high + 1;
      if (!alongX && !alongY) return frame;
      const box = boxOf(element);
      // A scroller nobody can get to brings nothing into view.
      if (unreachable(box, frame, above.placed)) return frame;
      const left = box.left + clientLeft(element);
      const top = box.top + clientTop(element);
      const flex = style.display.includes("flex") ? style.flexDirection : "";
      const leftwards =
        style.writingMode === "vertical-rl" ||
        (style.direction === "rtl") !== (flex === "row-reverse");
      const upwards = flex === "column-reverse";
      const across = alongX ? scrollWidth(element) : wide;
      const down = alongY ? scrollHeight(element) : high;
      const startX = alongX ? scrollLeft(element) : 0;
      const startY = alongY ? scrollTop(element) : 0;
      const atX =
        leftwards && alongX ? left + wide - startX - across : left - startX;
      const atY = upwards && alongY ? top + high - startY - down : top - startY;
      return {
        ...frame,
        region: {
          left: atX,
          right: atX + across,
          top: atY,
          bottom: atY + down,
        },
      };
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
    const named = (anchor: Element) => {
      const image = first(anchor, "img[alt]");
      return (
        attribute(anchor, "aria-label") ||
        attribute(anchor, "title") ||
        (image ? attribute(image, "alt") : "") ||
        ""
      );
    };

    const visit = (element: Element, parent: Above) => {
      const tag = localName(element);
      if (tag === "script" || tag === "style" || tag === "noscript") return;
      if (tag === "template") return;
      if (parent.depth > DEPTH_LIMIT) {
        rest(element);
        return;
      }
      if (tag === "svg") {
        // Its text is not read; its links are still the page's links.
        for (const anchor of all(element, "a[href]")) {
          const href = anchorWanted(anchor);
          if (!href) continue;
          const drawnLink = !parent.off && rectsOf(anchor).length > 0;
          addLink(
            drawnLink ? links : notShownLinks,
            anchor,
            href,
            named(anchor),
          );
        }
        return;
      }

      const style = getComputedStyle(element);
      const display = style.display;
      const position = style.position;
      const boxless = display === "contents";
      const above: Above = { ...parent, depth: parent.depth + 1 };
      above.off = parent.off || display === "none";

      // `content-visibility:hidden` draws the box and skips what is in it.
      const content =
        boxless || display === "inline"
          ? "visible"
          : style.getPropertyValue("content-visibility");

      if (!above.off && !boxless) {
        if (position === "fixed") {
          let held = false;
          for (let at = parentElement(element); at; at = parentElement(at))
            if (holds(getComputedStyle(at))) {
              held = true;
              break;
            }
          if (!held) above.flow = { cut: false, region: null, fixed: true };
          above.placed = true;
        } else if (position === "absolute") {
          above.flow = parent.absolute;
          above.placed = true;
        }
        above.opacity *= Number.parseFloat(style.opacity);
        const filter = style.filter;
        if (filter !== "none")
          for (const [, value, percent] of filter.matchAll(
            /opacity\(([\d.]+)(%?)\)/g,
          ))
            above.opacity *= Number(value) / (percent ? 100 : 1);
        if (clipsAll(style, element)) above.gone = true;
        const clips =
          (element !== body || !propagated) &&
          display !== "inline" &&
          !display.startsWith("table-row") &&
          (style.overflowX !== "visible" ||
            style.overflowY !== "visible" ||
            content === "auto" ||
            /paint|strict|content/.test(style.contain));
        if (clips)
          above.flow = clipped(element, style, above, content === "auto");
        if (
          above.flow !== above.absolute &&
          (position !== "static" || holds(style))
        )
          above.absolute = above.flow;
      }

      const cell = display === "table-cell";
      const row = display === "table-row";
      const gap =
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
      if (gap) breakBoth(above.off, gap);
      if (
        cell &&
        getter<Element | null>(elementProto, "previousElementSibling")(element)
      ) {
        if (!above.off && style.visibility === "visible") tab(shown);
        notShown.tabs += 1;
      }
      if (row) notShown.tabs = 0;
      const rowFrom = shown.parts.length;
      const rowBreaks = shown.breaks;

      const href = tag === "a" ? attribute(element, "href") : null;
      const wanted = href === null ? undefined : anchorWanted(element);
      const shownFrom = shown.parts.length;
      const notShownFrom = notShown.parts.length;

      // From here on `above` is what the element's own content takes from it.
      const elementOff = above.off;
      if (tag === "select" || tag === "textarea") {
        const box = boxOf(element);
        if (
          box.width <= 1 ||
          box.height <= 1 ||
          unreachable(box, above.flow, above.placed)
        )
          above.gone = true;
        above.control = true;
      }
      // What stands in for a player, a canvas or a meter is ruled out by the element: an engine can
      // give such text a rectangle although nobody sees it.
      if (
        content === "hidden" ||
        /^(canvas|video|audio|progress|meter|object|iframe)$/.test(tag)
      )
        above.off = true;
      // A text area shows its value, which may no longer be the text written in the page.
      if (tag === "textarea") {
        const proto = protoWith(element, "defaultValue");
        if (
          getter<string>(proto, "value")(element) !==
          getter<string>(proto, "defaultValue")(element)
        )
          above.gone = true;
      }
      // An option with a `label` shows that and not its text.
      const label = tag === "option" ? attribute(element, "label") : null;
      if (label) {
        const hidden = above.off || above.gone || above.opacity < 0.05;
        notShown.breaks = Math.max(notShown.breaks, 1);
        add(hidden ? notShown : shown, label);
        rest(element);
        breakBoth(elementOff, 1);
        return;
      }
      // `undefined` for anything but a closed `details`, and `null` for one with no summary.
      const summary =
        tag === "details" && attribute(element, "open") === null
          ? first(element, ":scope > summary")
          : undefined;
      // Asked only of an element that has text or is a link.
      let seen: boolean | undefined;
      let inked: boolean | undefined;
      let spaces: string | undefined;
      const visible = () => {
        seen ??= style.visibility === "visible";
        return seen;
      };
      const readable = () => {
        inked ??=
          visible() &&
          Number.parseFloat(style.fontSize) >= 2 &&
          !noInk(element, style);
        return inked;
      };
      const collapsing = () => {
        spaces ??=
          style.getPropertyValue("white-space-collapse") ||
          (style.whiteSpace === "pre-line"
            ? "preserve-breaks"
            : /^(pre|break-spaces)/.test(style.whiteSpace)
              ? "preserve"
              : "collapse");
        return spaces;
      };

      for (let child = firstChild(element); child; child = nextSibling(child)) {
        const closed = summary !== undefined && child !== summary;
        const here = closed ? { ...above, off: true } : above;
        const kind = nodeType(child);
        if (kind === 1) {
          visit(child as Element, here);
          continue;
        }
        if (kind !== 3) continue;
        let text = (child as Text).data;
        const mode = collapsing();
        const keeps = mode !== "collapse" && mode !== "preserve-breaks";
        if (mode === "collapse") text = text.replace(/[ \t\r\n\f]+/g, " ");
        else if (mode === "preserve-breaks")
          text = text.replace(/[ \t\f\r]+/g, " ").replace(/ ?\n ?/g, "\n");
        if (!keeps) {
          const trimmed = text.replace(/^ | $/g, "");
          if (text.startsWith(" ")) shown.space = notShown.space = true;
          if (!trimmed) continue;
        } else if (!text) continue;
        const hidden =
          here.off ||
          here.gone ||
          here.flow.cut ||
          here.opacity < 0.05 ||
          !readable() ||
          (!here.control && /\S/.test(text) && !drawn(child as Text, here));
        const out = hidden ? notShown : shown;
        add(out, keeps ? text : text.replace(/^ | $/g, ""));
        if (!keeps && text.endsWith(" ")) shown.space = notShown.space = true;
        // Two runs that were apart in the page do not join into one line when listed together.
        if (!hidden) notShown.breaks = Math.max(notShown.breaks, 1);
      }

      // Columns are counted within a row, so no gap is carried out of one.
      if (row) notShown.tabs = 0;
      // A row of nothing but the gaps between its cells says nothing.
      if (row && !/[^\t\n ]/.test(shown.parts.slice(rowFrom).join(""))) {
        shown.parts.length = rowFrom;
        shown.breaks = rowBreaks;
      }

      if (wanted !== undefined) {
        const words = shown.parts.slice(shownFrom).join("").trim();
        const drawnBox =
          !elementOff &&
          !above.gone &&
          !above.flow.cut &&
          above.opacity >= 0.05 &&
          visible() &&
          rectsOf(element).some(
            (rect) => !unreachable(rect, above.flow, above.placed),
          );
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
          addLink(
            notShownLinks,
            element,
            wanted,
            unseenWords || named(element),
          );
      }
      if (gap) breakBoth(elementOff, gap);
    };

    const page: Frame = { cut: false, region: null, fixed: false };
    visit(body, {
      off: false,
      gone: false,
      opacity: Number.parseFloat(rootStyle.opacity),
      flow: page,
      absolute: page,
      placed: false,
      control: false,
      depth: 0,
    });
    return {
      shown: shown.parts.join(""),
      notShown: notShown.parts.join(""),
      base,
      links,
      notShownLinks,
    };
  };

  try {
    return walk();
  } catch {
    return nothingShown();
  }
}
