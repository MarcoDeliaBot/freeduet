import type { Locator } from "playwright";

/**
 * D427. A Playwright wait that runs out in the call that acts on a page (click, fill, press, choose)
 * leaves the outcome unknown: the event may have reached the page before the wait ended, and the error
 * does not say which in a form this computer relies on. So it is never reported as "not done".
 *
 * Only the acting call is wrapped. A wait that runs out in a check made before it, when nothing was
 * sent yet, stays a plain failure; {@link readyBeforeActing} makes Playwright's wait for the element
 * such a check (D431). The message is fixed: Playwright's own holds its call log, and
 * that log holds the text that was typed.
 */
export class OutcomeUnknownError extends Error {
  constructor() {
    super("The action did not finish in time.");
    this.name = "OutcomeUnknownError";
  }
}

export async function outcomeUnknownOnTimeout<T>(
  act: () => Promise<T>,
): Promise<T> {
  try {
    return await act();
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError")
      throw new OutcomeUnknownError();
    throw error;
  }
}

/**
 * D431. The element never became ready for the action, so the acting call was not made. The words are
 * fixed, like the ones above, and claim only that: the trial hover and the focus of a typed entry
 * have already reached the page, which may have acted on them.
 */
export class NotReadyError extends Error {
  constructor() {
    super(
      "The element was not ready in time: it may be disabled, read-only, hidden or covered by something else. The click, the text or the choice was not sent. Take a new snapshot and look at the page before you try again.",
    );
    this.name = "NotReadyError";
  }
}

export type ReadyState = "visible" | "enabled" | "editable";

/**
 * D431. Playwright's wait for an element to be ready, made BEFORE the call that acts, so that running
 * out of time there is a plain failure and not an unknown outcome.
 *
 * With `pointer`, a trial hover then waits until the element is visible, holds still and is the one
 * under the pointer. It moves the pointer, so the page sees the pointer arrive, and presses nothing.
 * A trial CLICK is not used: Playwright carries it out with a real press and blocks the events only
 * from where its own listener stands, so a page listener added earlier on the window still hears
 * `pointerdown` and `click`, and could act on them.
 *
 * The states and the hover share one time limit.
 */
export async function readyBeforeActing(
  target: Locator,
  states: readonly ReadyState[],
  options: { timeout: number; signal?: AbortSignal },
  { pointer = false }: { pointer?: boolean } = {},
): Promise<void> {
  const deadline = Date.now() + options.timeout;
  // Never 0, which Playwright reads as "no limit".
  const left = () => ({
    ...options,
    timeout: Math.max(1, deadline - Date.now()),
  });
  try {
    const element = await target.elementHandle(left());
    if (!element) throw new NotReadyError();
    try {
      for (const state of states)
        await element.waitForElementState(state, left());
      if (pointer) await element.hover({ ...left(), trial: true });
    } finally {
      await element.dispose().catch(() => undefined);
    }
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError")
      throw new NotReadyError();
    throw error;
  }
}
