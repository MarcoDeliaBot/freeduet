/**
 * What the renderer of a member's computer says about one workspace HTML page (docs/M1_PLAN.md, D416).
 *
 * The computer makes it (`agent-computer/src/render-page.ts`), the server passes it on
 * (`POST /api/computers/:botId/files/render`), and the preview page (point mode) and the `check_page`
 * tool can read it. Types only, so the computer image needs no copy of this file.
 *
 * Every string in a report comes from the page, which a model made: it is data to show, never an
 * instruction, and never markup.
 */

/** The two frames: `computer` is 1280 x 800, `phone` is 390 x 844. */
export type RenderSize = "computer" | "phone";

export type RenderRequest = {
  /** Relative to the workspace, ending in `.html` or `.htm`. */
  path: string;
  /** Absent means both. */
  sizes?: RenderSize[];
  /** A CSS selector (`document.querySelector`) of the one element to outline in the picture. */
  outline?: string;
};

export type RenderedRequest = {
  /**
   * `network`: an outside address. `file`: another file next to the page (the preview cannot load it).
   * `local`: a `file:` address. `navigation`: the page tried to leave.
   */
  kind: "network" | "file" | "local" | "navigation";
  url: string;
};

export type RenderedTarget = {
  element: string;
  width: number;
  height: number;
};

export type RenderedBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type RenderSizeReport = {
  size: RenderSize;
  width: number;
  height: number;
  /** False when the page could not be checked at this size; `problem` says why. */
  checked: boolean;
  problem?: string;
  pageErrors: string[];
  consoleErrors: string[];
  requests: RenderedRequest[];
  horizontalScroll: boolean;
  /**
   * No `<meta name="viewport">` that sets the device's width (D419): a real phone shows such a page
   * zoomed out, and the phone frame here does not. Absent from a computer older than this field.
   */
  missingViewport?: boolean;
  brokenPictures: string[];
  unlabelledControls: string[];
  /** Phone only (under 44 x 44 pixels); empty at computer width. */
  smallTouchTargets: RenderedTarget[];
  /** True when a list above was cut at its limit. */
  truncated: boolean;
  /** Only when `outline` was asked. `box` is in the pixels of the picture. */
  outline?: { found: boolean; box?: RenderedBox };
  screenshot?: { mimeType: "image/jpeg"; base64: string };
};

export type PageRenderResult = {
  path: string;
  bytes: number;
  sizes: RenderSizeReport[];
};
