import { expect, test } from "bun:test";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
import {
  personToolLabel,
  readToolName,
  stepPhrase,
} from "@/lib/plugins/tool-name";

/*
 * The step lines of the person's own mail and calendar, and the pill's phrases, in the app's
 * language. With a translator the words come from the catalogues; without one they stay English.
 */
const ITALIAN = createTranslator(SOURCE, CATALOGS, "it");
const ENGLISH = createTranslator(SOURCE, CATALOGS, "en");
const SEARCH = "mcp__google-workspace__gmail_search_messages";
const CALENDAR = "mcp__google-workspace__calendar_list_events";
const SEND = "mcp__google-workspace__gmail_send_reply";

test("mail searched reads in Italian, done, running and plain", () => {
  expect(readToolName(SEARCH, false, null, ITALIAN).label).toBe(
    "Ho cercato nella tua posta",
  );
  expect(readToolName(SEARCH, true, null, ITALIAN).label).toBe(
    "Cerco nella tua posta",
  );
  expect(readToolName(SEARCH, "plain", null, ITALIAN).label).toBe(
    "Cerca nella tua posta",
  );
});

test("a calendar step reads in Italian, running and done", () => {
  expect(readToolName(CALENDAR, true, null, ITALIAN).label).toBe(
    "Controllo il tuo calendario",
  );
  expect(readToolName(CALENDAR, false, null, ITALIAN).label).toBe(
    "Ho controllato il tuo calendario",
  );
});

test("a step phrase of the pill reads in Italian", () => {
  expect(stepPhrase(SEARCH, null, ITALIAN)).toBe("Cerco nella tua posta");
});

test("a waiting send says so in Italian, through the activity line", () => {
  expect(personToolLabel(SEND, "waiting", null, ITALIAN)).toBe(
    "In attesa del tuo ok per inviare la tua mail",
  );
});

test("without a translator the English stays exactly as it was", () => {
  expect(readToolName(SEARCH).label).toBe("Searched your email");
  expect(readToolName(SEARCH, true).label).toBe("Searching your email");
  expect(readToolName(SEARCH, "plain").label).toBe("Search your email");
  expect(stepPhrase(SEARCH)).toBe("Searching your email");
  expect(personToolLabel(SEND, "waiting")).toBe(
    "Waiting for your OK to send your email",
  );
  expect(readToolName(SEARCH, false, null, ENGLISH).label).toBe(
    "Searched your email",
  );
});
