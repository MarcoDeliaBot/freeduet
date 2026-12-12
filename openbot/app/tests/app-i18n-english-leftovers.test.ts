import { expect, test } from "bun:test";
import type { VisibleChatItem } from "@/components/channels/chat-messages";
import { stepDetailsIn } from "@/components/channels/tool-activity";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import {
  FREEDUET_TOOL_TITLE,
  freeduetToolTitle,
  OWN_TOOL_TITLE,
} from "@/freeduet/i18n/tool-titles";
import { createTranslator } from "@/freeduet/i18n/translate";
import {
  cloudLineOf,
  type VoiceStatus,
  voiceStatusOf,
} from "@/freeduet/voice-out/use-voice-out";
import {
  personToolLabel,
  readToolName,
  stepPhrase,
} from "@/lib/plugins/tool-name";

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

/** D337 (second part): the own tools' step words follow the app language, in the step line and the pill. */

const OWN_NAMES = [
  "show_app_access",
  "morning_brief",
  "add_tasks",
  "make_page",
  "offer_task",
  "start_task",
  "recall_personal_memory",
  "remember_personal_fact",
] as const;

test("every own tool has its running and finished words in all twelve catalogues", () => {
  for (const name of OWN_NAMES) {
    const ids = OWN_TOOL_TITLE[name];
    expect(ids).toBeDefined();
    for (const id of [ids?.running, ids?.done]) {
      expect(Object.hasOwn(SOURCE, id as string)).toBe(true);
      for (const [code, catalog] of Object.entries(CATALOGS)) {
        const text = (catalog as unknown as Record<string, string>)[
          id as string
        ];
        expect({
          code,
          id,
          filled: typeof text === "string" && text !== "",
        }).toEqual({
          code,
          id,
          filled: true,
        });
      }
    }
  }
});

test("the own tools' words in an Italian app: the step line, the pill and the person's line", () => {
  expect(readToolName("add_tasks", true, null, ITALIAN).label).toBe(
    "Aggiungo alle tue Attività",
  );
  expect(readToolName("add_tasks", false, null, ITALIAN).label).toBe(
    "Aggiunto alle tue Attività",
  );
  expect(stepPhrase("make_page", null, ITALIAN)).toBe("Sto preparando");
  expect(personToolLabel("recall_personal_memory", "done", null, ITALIAN)).toBe(
    "Ho controllato la memoria",
  );
  expect(
    personToolLabel("recall_personal_memory", "waiting", null, ITALIAN),
  ).toBeNull();
});

test("the own tools keep their English words without a translator, and in an English app", () => {
  expect(readToolName("add_tasks", true).label).toBe("Adding to your Tasks");
  expect(readToolName("add_tasks", true, null, ENGLISH).label).toBe(
    "Adding to your Tasks",
  );
  expect(stepPhrase("make_page", null, ENGLISH)).toBe("Putting it together");
});
