/**
 * D237: a reader who is at the bottom of the conversation stays at the bottom when the dock changes.
 *
 * The composer dock floats over the transcript and the transcript ends by the dock's height
 * (`--duet-dock`). When the strip above the message box gains a row, the padding grows and, with the
 * scroll position unchanged, the last message sits behind the dock: the whole chat looks as if it
 * had climbed. This is the one rule for that, pure so it is proven without a browser.
 */

/** How far from the very bottom still counts as "at the bottom": sub-pixel rounding, not a reader's choice. */
export const AT_BOTTOM_PX = 2;

/**
 * How much to add to `scrollTop` when the dock goes from `before` to `after` pixels high.
 *
 * - A reader at the bottom (`gapBefore`, the distance left to scroll, is within `AT_BOTTOM_PX`) is
 *   moved down by the amount the dock grew, so the last message keeps its place above the dock. A
 *   shrink moves nothing: the browser already clamps a reader at the bottom to the new, nearer end, and
 *   moving them again would leave them above it.
 * - A reader who scrolled up is not moved: the message they are reading stays where it is.
 */
export function dockScrollDelta(
  gapBefore: number,
  before: number,
  after: number,
): number {
  if (gapBefore > AT_BOTTOM_PX) return 0;
  return Math.max(0, after - before);
}
