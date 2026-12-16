/**
 * A cron line in words, for the one shape a person can safely read at a glance: minute and hour as plain
 * numbers, every day of the month and every month, and either every day, one weekday, or Monday to Friday.
 * Anything else (steps, lists, ranges of hours, a day of the month) comes back as null, and the caller keeps the raw line.
 */
import type { MessageId } from "@/freeduet/i18n/catalogs";
import type { Translator } from "@/freeduet/i18n/translate";

const NUMBER = /^\d{1,2}$/;

/** "9:00" for 9 and 0, with no preposition, so every language can put it where it likes. */
const clock = (hour: number, minute: number) =>
  `${hour}:${String(minute).padStart(2, "0")}`;

/** The weekday's name in the language, from a fixed Sunday-based date. */
function dayName(day: number, language: string): string {
  try {
    return new Intl.DateTimeFormat(language, {
      weekday: "long",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2024, 0, 7 + (day % 7))));
  } catch {
    return String(day);
  }
}

export function cronInWords(
  cron: string,
  t: Translator<MessageId>,
  language: string | null | undefined,
): string | null {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts as [
    string,
    string,
    string,
    string,
    string,
  ];
  if (!NUMBER.test(minute) || !NUMBER.test(hour)) return null;
  if (dayOfMonth !== "*" || month !== "*") return null;
  const m = Number(minute);
  const h = Number(hour);
  if (m > 59 || h > 23) return null;
  const time = clock(h, m);
  if (dayOfWeek === "*") return t("approvals.view.cron.daily", { time });
  if (dayOfWeek === "1-5") return t("approvals.view.cron.weekdays", { time });
  if (/^[0-7]$/.test(dayOfWeek))
    return t("approvals.view.cron.weekly", {
      day: dayName(Number(dayOfWeek), language || "en"),
      time,
    });
  return null;
}
