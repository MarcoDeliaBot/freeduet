import { expect, test } from "bun:test";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
import { routineScheduleText } from "@/lib/routines/schedule-view";

/** D387: a routine card says its schedule in the person's language, not in the server's English. */

const it = createTranslator(SOURCE, CATALOGS, "it" as never);
const en = createTranslator(SOURCE, CATALOGS, "en" as never);

test("every day at 07:45 reads in Italian in the Italian app, and in English in English", () => {
  const routine = { schedule: "Every day at 07:45", cron: "45 7 * * *" };
  const italian = routineScheduleText(routine, it, "it");
  expect(italian).not.toContain("Every");
  expect(italian).toContain("7:45");
  expect(routineScheduleText(routine, en, "en")).toContain("7:45");
});

test("a shape the words cannot say, or a routine with no expression, keeps the server's text", () => {
  expect(
    routineScheduleText(
      { schedule: "Every 20 minutes", cron: "*/20 * * * *" },
      it,
      "it",
    ),
  ).toBe("Every 20 minutes");
  expect(routineScheduleText({ schedule: "Weekdays at 09:00" }, it, "it")).toBe(
    "Weekdays at 09:00",
  );
});
