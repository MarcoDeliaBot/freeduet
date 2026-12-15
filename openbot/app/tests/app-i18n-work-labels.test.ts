import { expect, test } from "bun:test";
import { TASK_STATUS_KEY } from "@/components/duet/task-card";
import { buildLine } from "@/freeduet/build-label";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator, formatDate } from "@/freeduet/i18n/translate";
import {
  cardLine as cardLineWith,
  dotTooltip,
  type WorkHandoff,
  type WorkMember,
} from "@/freeduet/work-status/status";
import { durationText } from "@/freeduet/work-status/work-strip";

/** The work strip card, the dot words and the build date, in Italian: no English word may remain in them. */

const ITALIAN = createTranslator(SOURCE, CATALOGS, "it");
const ENGLISH = createTranslator(SOURCE, CATALOGS, "en");
const NOW = Date.parse("2026-12-15T10:00:00Z");
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
const hop = (over: Partial<WorkHandoff> = {}): WorkHandoff => ({
  id: "h1",
  fromBotId: "iris",
  toBotId: "dev",
  toName: "Kai",
  threadId: null,
  state: "working",
  since: ago(4),
  title: "Gioco",
  lastStep: { label: "writing a file", at: ago(1) },
  lastEventAt: null,
  ...over,
});
const cardLine = (h: WorkHandoff) =>
  cardLineWith(h, NOW, ITALIAN, (ms) =>
    durationText(ms, { t: ITALIAN, number: String }),
  );
const ENGLISH_WORDS =
  /\b(working|waiting|stuck|last step|just started|did not finish|done|idle|sign of life)\b/i;

test("the card line is in Italian, with the step and the time", () => {
  expect(cardLine(hop())).toBe(
    "Kai · lavora da 4 minuti · ultimo passo: scrivendo un file",
  );
  expect(cardLine(hop({ lastStep: null }))).toBe(
    "Kai · lavora da 4 minuti · ultimo passo: appena iniziato",
  );
  expect(cardLine(hop({ state: "waiting" }))).toBe(
    "Kai · aspetta una tua risposta",
  );
  expect(cardLine(hop({ state: "queued" }))).toBe("Kai · in attesa di partire");
  expect(cardLine(hop({ state: "stuck", lastEventAt: ago(5) }))).toBe(
    "Kai · bloccato: nessun segno di vita da 5 minuti",
  );
  expect(cardLine(hop({ state: "done" }))).toBe("Kai · finito");
  expect(cardLine(hop({ stalled: { reason: "stop" } }))).toBe(
    "Kai · non ha finito",
  );
});

test("no English word is left in the card line", () => {
  for (const state of ["working", "waiting", "queued", "done"] as const) {
    expect(cardLine(hop({ state }))).not.toMatch(ENGLISH_WORDS);
  }
});

test("the dot words are in Italian, and a working dot names the task", () => {
  const member = (state: WorkMember["state"]): WorkMember => ({
    agentId: "dev",
    name: "Kai",
    state,
    since: null,
    handoffId: null,
    title: "Gioco",
    lastStep: null,
  });
  expect(dotTooltip("working", member("working"), ITALIAN)).toBe(
    "Al lavoro: Gioco",
  );
  expect(dotTooltip("waiting", member("waiting"), ITALIAN)).toBe("Aspetta te");
  expect(dotTooltip("stuck", member("stuck"), ITALIAN)).toBe(
    "Bloccato: nessun segno di vita: Gioco",
  );
  expect(dotTooltip("idle", undefined, ITALIAN)).toBe("Libero");
  expect(dotTooltip("done", undefined, ITALIAN)).toBe("Fatto");
});

test("the build line has the Italian month and no English word", () => {
  const built = new Date(2026, 11, 14, 16, 19);
  const line = buildLine(
    {
      version: "0.2.2",
      commit: "94313002",
      builtAt: built.toISOString(),
      label: "v0.2.2 · 94313002 · 14 Dec 2026 16:19",
    },
    ITALIAN,
    (value, options) => formatDate(value, "it", options),
  );
  expect(line).toMatch(/^v0\.2\.2 · 94313002 · 14 dic 2026,? 16:19$/);
  expect(line).not.toMatch(/Dec/);
  const unknown = buildLine(
    {
      version: "unknown",
      commit: null,
      builtAt: built.toISOString(),
      label: "",
    },
    ITALIAN,
    (value, options) => formatDate(value, "it", options),
  );
  expect(unknown.startsWith("versione sconosciuta · ")).toBe(true);
});

test("the task groups and pills say their status in Italian", () => {
  expect(TASK_STATUS_KEY.working).toBeDefined();
  expect(
    (
      [
        "working",
        "needs_input",
        "ready_for_review",
        "resolved",
        "failed",
      ] as const
    ).map((status) => ITALIAN(TASK_STATUS_KEY[status])),
  ).toEqual([
    "Al lavoro",
    "Serve una risposta",
    "Pronto da controllare",
    "Risolto",
    "Fallito",
  ]);
  expect(ENGLISH(TASK_STATUS_KEY.needs_input)).toBe("Needs input");
});
