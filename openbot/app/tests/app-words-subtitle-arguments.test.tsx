import { expect, test } from "bun:test";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
import * as header from "@/components/shell/header";
import {
  STILL_WORKING,
  TAKING_LONGER,
  THINKING,
} from "@/components/shell/chat-presence";
import { describeApproval } from "@/lib/approval-view";
import type { ApprovalRequest } from "@/lib/approvals";

/**
 * D332. The subtitle under the chat title (the pill's second line) and the argument names on an
 * approval card are the app's own words, so they follow the app language like the rest of the
 * interface. Drawn in English they are unchanged.
 */

/** A namespace import: before the change `stepWords` is missing, and only the tests that use it fail. */
const stepWords = (
  step: string,
  t: ReturnType<typeof createTranslator<typeof SOURCE>>,
) =>
  (
    header as unknown as { stepWords: (s: string, t: unknown) => string }
  ).stepWords(step, t);

const it = createTranslator(SOURCE, CATALOGS, "it");
const en = createTranslator(SOURCE, CATALOGS, "en");

const action = (
  toolRef: string,
  args: unknown,
): Pick<ApprovalRequest, "action"> => ({
  action: {
    botId: "openduet",
    toolRef,
    effect: "write",
    scope: "*",
    threadId: "t",
    args,
    target: {},
  },
});

test("the subtitle's wait phrases are Italian in Italian and English in English", () => {
  expect(stepWords(THINKING, it)).toBe("Ci sto ragionando");
  expect(stepWords(STILL_WORKING, it)).toBe("Sto ancora lavorando");
  expect(stepWords(TAKING_LONGER, it)).toBe(
    "Ci sta mettendo più tempo del solito",
  );
  expect(stepWords(THINKING, en)).toBe("Thinking it through");
  expect(stepWords(STILL_WORKING, en)).toBe("Still working on it");
  expect(stepWords(TAKING_LONGER, en)).toBe("Taking longer than usual");
});

test("a step the subtitle does not translate passes through as it is", () => {
  expect(stepWords("Searching the web", it)).toBe("Searching the web");
});

test("a file write's argument names are Italian: Percorso and Contenuto", () => {
  const view = describeApproval(
    action("host/write_file", { path: "/notes/a.md", contents: "Ciao" }),
    "it",
    it,
  );
  const labels = view.fields.map((field) => field.label);
  expect(labels).toEqual(["Percorso", "Contenuto"]);
  expect(labels).not.toContain("Path");
  expect(labels).not.toContain("Contents");
});

test("a file write's argument names stay English in English", () => {
  const view = describeApproval(
    action("host/write_file", { path: "/notes/a.md", contents: "Ciao" }),
    "en",
    en,
  );
  expect(view.fields.map((field) => field.label)).toEqual(["Path", "Contents"]);
});

test("an argument name the list does not know keeps today's spelled-out label", () => {
  const view = describeApproval(
    action("host/write_file", { path: "/a", file_mode: "0644" }),
    "it",
    it,
  );
  expect(view.fields.map((field) => field.label)).toContain("File mode");
});
