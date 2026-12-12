import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { AbstractAgent, RunAgentInput } from "@ag-ui/client";
import { type Observable, of } from "rxjs";
import {
  PERSON_LANGUAGE_PROP,
  PERSON_LANGUAGE_VARIABLE,
} from "../src/freeduet/person-language";
import {
  PersonLanguageMiddleware,
  personLanguageReaderFor,
  readAppLanguage,
} from "../src/freeduet/person-language-choice";

/**
 * D337: with no team language and no `FREEDUET_PERSON_LANGUAGE`, a run's language note falls back to the
 * person's app language. The database is a stub that answers the two preference reads, so no Postgres
 * is needed here; the real reads are covered by settings-in-chat-language.integration.test.ts.
 */

/** A stub with `users.preferences`: `freeduetLanguage` for the team reader, `appLanguage` for the app one. */
function databaseWith(preferences: Record<string, unknown>) {
  return {
    select: (fields: Record<string, unknown>) => ({
      from: () => ({
        where: () => ({
          limit: async () => {
            const key = "app" in fields ? "appLanguage" : "freeduetLanguage";
            return [{ [Object.keys(fields)[0] as string]: preferences[key] }];
          },
        }),
      }),
    }),
  } as never;
}

/** The run the middleware sends on: what `next` received, or null when the middleware sent it on unchanged. */
async function forwardedAfter(
  preferences: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const seen: RunAgentInput[] = [];
  const next = {
    run: (input: RunAgentInput): Observable<never> => {
      seen.push(input);
      return of();
    },
  } as unknown as AbstractAgent;
  const middleware = new PersonLanguageMiddleware(
    personLanguageReaderFor(databaseWith(preferences), "user-1"),
  );
  await new Promise<void>((done) =>
    middleware
      .run(
        { forwardedProps: { original: true } } as unknown as RunAgentInput,
        next,
      )
      .subscribe({ complete: done }),
  );
  return (seen[0]?.forwardedProps ?? {}) as Record<string, unknown>;
}

describe("the person's language for a run (D337)", () => {
  const before = process.env[PERSON_LANGUAGE_VARIABLE];
  beforeEach(() => {
    delete process.env[PERSON_LANGUAGE_VARIABLE];
  });
  afterEach(() => {
    if (before === undefined) delete process.env[PERSON_LANGUAGE_VARIABLE];
    else process.env[PERSON_LANGUAGE_VARIABLE] = before;
  });

  test("with no team language and no variable, the app language is the note's language", async () => {
    const forwarded = await forwardedAfter({ appLanguage: "it" });
    expect(forwarded[PERSON_LANGUAGE_PROP]).toEqual({
      code: "it",
      name: "Italian",
    });
  });

  test("the team language still comes first, over the app language", async () => {
    const forwarded = await forwardedAfter({
      freeduetLanguage: "de",
      appLanguage: "it",
    });
    expect(forwarded[PERSON_LANGUAGE_PROP]).toEqual({
      code: "de",
      name: "German",
    });
  });

  test("the variable comes before the app language: the run keeps what the variable put on it", async () => {
    process.env[PERSON_LANGUAGE_VARIABLE] = "fr";
    const forwarded = await forwardedAfter({ appLanguage: "it" });
    expect(forwarded).toEqual({ original: true });
  });

  test("`auto`, an unknown code, and nothing set add no note", async () => {
    expect(await forwardedAfter({ appLanguage: "auto" })).toEqual({
      original: true,
    });
    expect(await forwardedAfter({ appLanguage: "xx" })).toEqual({
      original: true,
    });
    expect(await forwardedAfter({})).toEqual({ original: true });
  });

  test("readAppLanguage gives one of the twelve codes and nothing else", async () => {
    const reader = (appLanguage: unknown) =>
      readAppLanguage(databaseWith({ appLanguage }), "user-1");
    expect(await reader("ja")).toBe("ja");
    expect(await reader("auto")).toBeNull();
    expect(await reader(undefined)).toBeNull();
    expect(await reader("klingon")).toBeNull();
  });
});
