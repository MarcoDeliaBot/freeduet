import { describe, expect, test } from "bun:test";
import type { Locator } from "playwright";
import {
  NotReadyError,
  OutcomeUnknownError,
  readyBeforeActing,
} from "../src/action-outcome";
import { fillUnlessSecret, pressKeyUnlessSecret } from "../src/secret-masking";

/**
 * D427. A wait that runs out in the call that acts on the page leaves the outcome unknown; one that
 * runs out in a check before it does not, because nothing was sent yet.
 */

function timeout(): Error {
  const error = new Error("locator.fill: Timeout 10000ms exceeded.");
  error.name = "TimeoutError";
  return error;
}

type Step = "evaluate" | "focus" | "ready" | "hover" | "fill" | "press";

function field(failing: Step): Locator {
  const step = (name: typeof failing) => async () => {
    if (name === failing) throw timeout();
    return false;
  };
  return {
    elementHandle: async () => ({
      waitForElementState: step("ready"),
      hover: step("hover"),
      dispose: async () => {},
    }),
    evaluate: step("evaluate"),
    focus: step("focus"),
    fill: step("fill"),
    press: step("press"),
  } as unknown as Locator;
}

const acting = { timeout: 10 };
const failureOf = (work: Promise<unknown>) =>
  work.then(
    () => {
      throw new Error("expected a failure");
    },
    (error: unknown) => error as Error,
  );

describe("a Playwright timeout on an action (D427)", () => {
  for (const at of ["fill", "press"] as const) {
    test(`typing that times out at ${at} is of unknown outcome`, async () => {
      const error = await failureOf(
        fillUnlessSecret(field(at), "hello", acting, { submit: true }),
      );
      expect(error).toBeInstanceOf(OutcomeUnknownError);
      // Playwright's call log holds the typed text, so none of it is carried.
      expect(error.message).not.toContain("locator.fill");
    });
  }

  for (const at of ["evaluate", "focus"] as const) {
    test(`guard: a timeout at ${at}, before anything is typed, stays a plain failure`, async () => {
      const error = await failureOf(
        fillUnlessSecret(field(at), "hello", acting),
      );
      expect(error).not.toBeInstanceOf(OutcomeUnknownError);
      expect(error.name).toBe("TimeoutError");
    });
  }

  test("typing into a field that never gets ready is a plain failure (D431)", async () => {
    const error = await failureOf(
      fillUnlessSecret(field("ready"), "hello", acting),
    );
    expect(error).toBeInstanceOf(NotReadyError);
    expect(error).not.toBeInstanceOf(OutcomeUnknownError);
    expect(error.message).toContain("Nothing was sent");
  });

  test("a trial hover that runs out is a plain failure (D431)", async () => {
    const error = await failureOf(
      readyBeforeActing(field("hover"), ["enabled"], acting, { pointer: true }),
    );
    expect(error).toBeInstanceOf(NotReadyError);
  });

  test("a key press that times out is of unknown outcome", async () => {
    const error = await failureOf(
      pressKeyUnlessSecret(
        {} as never,
        undefined,
        "Escape",
        acting,
        async () => {
          throw timeout();
        },
      ),
    );
    expect(error).toBeInstanceOf(OutcomeUnknownError);
  });
});
