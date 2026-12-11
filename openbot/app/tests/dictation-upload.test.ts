import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { CATALOGS, SOURCE } from "../src/freeduet/i18n/catalogs";
import { createTranslator } from "../src/freeduet/i18n/translate";
import {
  interfaceLanguage,
  NoSpeechError,
  transcribeRecording,
} from "../src/lib/dictation/recording";
import { DictationSession } from "../src/lib/dictation/session";

const original = Object.getOwnPropertyDescriptor(
  globalThis.navigator,
  "language",
);
function setLanguage(value: unknown) {
  Object.defineProperty(globalThis.navigator, "language", {
    value,
    configurable: true,
  });
}
afterEach(() => {
  if (original)
    Object.defineProperty(globalThis.navigator, "language", original);
});

describe("the language sent with a recording", () => {
  test("is the primary subtag of the browser's language", () => {
    setLanguage("it-IT");
    expect(interfaceLanguage()).toBe("it");
    setLanguage("EN");
    expect(interfaceLanguage()).toBe("en");
  });

  test("is nothing when the browser says something that is not a two-letter code", () => {
    for (const value of ["", "fil-PH", "x", "i-klingon", undefined, 7]) {
      setLanguage(value);
      expect(interfaceLanguage()).toBeUndefined();
    }
  });

  test("goes in the upload as the language field, and is left out when there is none", async () => {
    const bodies: FormData[] = [];
    const fetcher = spyOn(globalThis, "fetch").mockImplementation((async (
      _url: unknown,
      init?: RequestInit,
    ) => {
      bodies.push(init?.body as FormData);
      return Response.json({ text: "ciao" });
    }) as typeof fetch);
    try {
      const audio = new Blob([new Uint8Array(8)], { type: "audio/webm" });
      setLanguage("it-IT");
      await transcribeRecording(audio, new AbortController().signal);
      setLanguage("");
      await transcribeRecording(audio, new AbortController().signal);
      expect(bodies[0]?.get("language")).toBe("it");
      expect(bodies[1]?.has("language")).toBe(false);
    } finally {
      fetcher.mockRestore();
    }
  });
});

describe("the errors a recording shows, in the app language", () => {
  const audio = new Blob(["recorded audio"], { type: "audio/webm" });
  const itT = createTranslator(SOURCE, CATALOGS, "it");
  const enT = createTranslator(SOURCE, CATALOGS, "en");
  const serverAnswers = (status: number, body: unknown) =>
    spyOn(globalThis, "fetch").mockImplementation((async () =>
      Response.json(body, { status })) as unknown as typeof fetch);

  test("a server 'no speech' answer shows the Italian line and is the quiet no-speech case", async () => {
    const fetcher = serverAnswers(422, {
      error: "No speech was detected. Try recording again.",
      code: "no_speech",
    });
    try {
      const failure = await transcribeRecording(
        audio,
        new AbortController().signal,
        itT,
      ).catch((error: unknown) => error);
      expect(failure).toBeInstanceOf(NoSpeechError);
      expect((failure as Error).message).toBe(
        itT("dictation.recording.noSpeech"),
      );
      expect((failure as Error).message).not.toContain("No speech");
    } finally {
      fetcher.mockRestore();
    }
  });

  test("the voice sheet's error line is the Italian one, not the server's English", async () => {
    const fetcher = serverAnswers(422, {
      error: "No speech was detected. Try recording again.",
      code: "no_speech",
    });
    try {
      const session = new DictationSession({
        record: async () => ({ finish: async () => audio, cancel() {} }),
        transcribe: (blob, signal) => transcribeRecording(blob, signal, itT),
        onTranscript: () => {
          throw new Error("Must not insert");
        },
        t: itT,
      });
      await session.start();
      await session.finish("draft");
      expect(session.getSnapshot().error).toBe(
        itT("dictation.recording.noSpeech"),
      );
    } finally {
      fetcher.mockRestore();
    }
  });

  test("a keyboard after silence closes with no error, as the quiet path promises", async () => {
    const fetcher = serverAnswers(422, {
      error: "No speech was detected. Try recording again.",
      code: "no_speech",
    });
    try {
      const inserted: string[] = [];
      const session = new DictationSession({
        record: async () => ({ finish: async () => audio, cancel() {} }),
        transcribe: (blob, signal) => transcribeRecording(blob, signal, itT),
        onTranscript: (text) => inserted.push(text),
        t: itT,
      });
      await session.start();
      await session.finish("draft", { quiet: true });
      expect(session.getSnapshot().error).toBeUndefined();
      expect(session.getSnapshot().phase).toBe("idle");
      expect(inserted).toEqual([""]);
    } finally {
      fetcher.mockRestore();
    }
  });

  test("an unknown server error shows the generic Italian line, never the server's English", async () => {
    const fetcher = serverAnswers(500, {
      error: "The upstream provider rejected the request.",
    });
    try {
      const failure = await transcribeRecording(
        audio,
        new AbortController().signal,
        itT,
      ).catch((error: unknown) => error);
      expect((failure as Error).message).toBe(
        itT("dictation.recording.failed"),
      );
      expect((failure as Error).message).not.toContain("upstream");
    } finally {
      fetcher.mockRestore();
    }
  });

  test("in English the no-speech line stays as it was", async () => {
    const fetcher = serverAnswers(422, {
      error: "No speech was detected. Try recording again.",
      code: "no_speech",
    });
    try {
      const failure = await transcribeRecording(
        audio,
        new AbortController().signal,
        enT,
      ).catch((error: unknown) => error);
      expect((failure as Error).message).toBe(
        "No speech was detected. Try recording again.",
      );
    } finally {
      fetcher.mockRestore();
    }
  });
});
