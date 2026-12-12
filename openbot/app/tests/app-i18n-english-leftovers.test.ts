import { expect, test } from "bun:test";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
import {
  freeduetToolTitle,
  FREEDUET_TOOL_TITLE,
} from "@/freeduet/i18n/tool-titles";
import {
  cloudLineOf,
  type VoiceStatus,
  voiceStatusOf,
} from "@/freeduet/voice-out/use-voice-out";
import { stepDetailsIn } from "@/components/channels/tool-activity";
import type { VisibleChatItem } from "@/components/channels/chat-messages";

/** D337: three English leftovers of an Italian app: Dax's tool titles, and the Google voice line. */

const ITALIAN = createTranslator(SOURCE, CATALOGS, "it");
const ENGLISH = createTranslator(SOURCE, CATALOGS, "en");
const words = (t: typeof ITALIAN) => ({
  t,
  number: (value: number) => String(value),
});

function toolStep(
  name: string,
  result?: string,
): Extract<VisibleChatItem, { kind: "tool" }> {
  return {
    kind: "tool",
    id: `row-${name}`,
    toolCall: {
      id: `call-${name}`,
      type: "function",
      function: { name, arguments: "{}" },
    },
    ...(result === undefined ? {} : { result }),
  } as never;
}

test("each of Dax's tool titles is in all twelve catalogues, English included", () => {
  for (const id of Object.values(FREEDUET_TOOL_TITLE)) {
    expect(Object.hasOwn(SOURCE, id)).toBe(true);
    for (const [code, catalog] of Object.entries(CATALOGS)) {
      const text = (catalog as unknown as Record<string, string>)[id];
      expect({
        code,
        id,
        filled: typeof text === "string" && text.length > 0,
      }).toEqual({
        code,
        id,
        filled: true,
      });
    }
  }
});

test("a Dax tool's step title is the Italian text in an Italian app", () => {
  const step = toolStep("market_snapshot");
  expect(stepDetailsIn(words(ITALIAN), step).label).toBe(
    "Istantanea del mercato",
  );
  expect(stepDetailsIn(words(ITALIAN), toolStep("paper_order")).label).toBe(
    "Ordine simulato",
  );
  expect(stepDetailsIn(words(ITALIAN), toolStep("paper_portfolio")).label).toBe(
    "Portafoglio simulato",
  );
});

test("a Dax tool's step title is still the English text in an English app", () => {
  expect(stepDetailsIn(words(ENGLISH), toolStep("market_snapshot")).label).toBe(
    "Market snapshot",
  );
  expect(stepDetailsIn(words(ENGLISH), toolStep("paper_order")).label).toBe(
    "Paper order",
  );
});

test("a refused Dax step is titled in the app language too, and an unknown tool keeps its English words", () => {
  const refused = toolStep("market_snapshot", "[refused] nothing was done");
  expect(stepDetailsIn(words(ITALIAN), refused).label).toBe(
    "Istantanea del mercato",
  );
  expect(freeduetToolTitle("some_unknown_tool", ITALIAN)).toBeNull();
  expect(
    stepDetailsIn(words(ITALIAN), toolStep("some_unknown_tool")).label,
  ).toBe("Some unknown tool");
});

test("the voice status keeps the cloud languages the server names, and is off without a yes", () => {
  expect(
    voiceStatusOf({ on: true, languages: ["it", "en"], cloud: ["it"] }),
  ).toEqual({ on: true, languages: ["it", "en"], cloud: ["it"] });
  expect(voiceStatusOf({ on: true, languages: ["en"] })).toEqual({
    on: true,
    languages: ["en"],
    cloud: [],
  });
  expect(
    voiceStatusOf({ on: false, languages: ["it"], cloud: ["it"] }),
  ).toEqual({
    on: false,
    languages: [],
    cloud: [],
  });
  expect(voiceStatusOf(undefined)).toEqual({
    on: false,
    languages: [],
    cloud: [],
  });
});

test("the Google line shows only when the voice is on and Italian is read by the cloud voice", () => {
  const on = (cloud: string[]): VoiceStatus => ({
    on: true,
    languages: ["it"],
    cloud,
  });
  expect(cloudLineOf(on(["it"]))).toBe("settings.readAloudCloudItalian");
  expect(cloudLineOf(on([]))).toBeNull();
  expect(cloudLineOf(on(["fr"]))).toBeNull();
  expect(cloudLineOf({ on: false, languages: [], cloud: ["it"] })).toBeNull();
  // The line is in the app language, so it reads in Italian in an Italian app.
  expect(ITALIAN("settings.readAloudCloudItalian")).toBe(
    "L'italiano è letto da Google (Gemini).",
  );
});
