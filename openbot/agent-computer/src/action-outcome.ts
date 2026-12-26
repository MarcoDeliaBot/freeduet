/**
 * D427. A Playwright wait that runs out in the call that acts on a page (click, fill, press, choose)
 * leaves the outcome unknown: the event may have reached the page before the wait ended, and the error
 * does not say which in a form this computer relies on. So it is never reported as "not done".
 *
 * Only the acting call is wrapped. A wait that runs out in a check made before it, when nothing was
 * sent yet, stays a plain failure. The message is fixed: Playwright's own holds its call log, and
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
