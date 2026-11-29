import { expect, test } from "bun:test";
import {
  clockTime,
  conversationText,
  dayKey,
  dayLabel,
  messageMarks,
} from "@/lib/channels/message-times";

/**
 * D260: the day lines and the small times. A fixed zone and language, so the numbers do not depend on the
 * machine that runs the test: Rome in Italian, with "now" on Saturday 28 November 2026 at 12:00.
 */
const format = {
  language: "it",
  clockLocale: "it-IT",
  timeZone: "Europe/Rome",
};
const words = { today: "Oggi", yesterday: "Ieri" };
const now = new Date("2026-11-28T11:00:00Z");

test("a day is Oggi, Ieri, or its weekday and date", () => {
  expect(dayLabel(new Date("2026-11-28T08:15:00Z"), now, words, format)).toBe(
    "Oggi",
  );
  expect(dayLabel(new Date("2026-11-27T22:30:00Z"), now, words, format)).toBe(
    "Ieri",
  ); // 23:30 in Rome on the 27th
});

test("the day is the person's own, not UTC's", () => {
  // 23:30 UTC on the 27th is 00:30 on the 28th in Rome: today.
  expect(dayKey(new Date("2026-11-27T23:30:00Z"), "Europe/Rome")).toBe(
    "2026-11-28",
  );
  expect(dayLabel(new Date("2026-11-27T10:00:00Z"), now, words, format)).toBe(
    "Ieri",
  );
  expect(dayLabel(new Date("2026-11-26T10:00:00Z"), now, words, format)).toBe(
    "giovedì 26 novembre",
  );
  expect(
    dayLabel(new Date("2025-11-27T10:00:00Z"), now, words, format),
  ).toContain("2025");
});

test("the time is HH:MM in the person's zone", () => {
  expect(clockTime(new Date("2026-11-27T08:05:00Z"), format)).toBe("09:05");
});

const messages = [
  { id: "u1", sender: "user" },
  { id: "a1", sender: "assistant" },
  { id: "a2", sender: "assistant" },
  { id: "u2", sender: "user" },
  { id: "a3", sender: "assistant" },
];
const times = {
  u1: "2026-11-26T09:00:00Z",
  a1: "2026-11-26T09:01:00Z",
  a2: "2026-11-26T09:02:00Z",
  u2: "2026-11-28T08:30:00Z",
  // a3 has no stored time: it must get none, and no separator.
};

test("a separator stands above the first message of each day, and only where the time is known", () => {
  const marks = messageMarks(messages, times, now, words, format);
  expect(marks.get("u1")?.separator).toBe("giovedì 26 novembre");
  expect(marks.get("a1")?.separator).toBeNull();
  expect(marks.get("a2")?.separator).toBeNull();
  expect(marks.get("u2")?.separator).toBe("Oggi");
  expect(marks.get("a3")?.separator).toBeNull();
});

test("the time stands under the last message of a run from one sender", () => {
  const marks = messageMarks(messages, times, now, words, format);
  expect(marks.get("u1")?.clock).toBe("10:00");
  expect(marks.get("a1")?.clock).toBeNull(); // a2 follows from the same sender
  expect(marks.get("a2")?.clock).toBe("10:02");
  expect(marks.get("u2")?.clock).toBe("09:30");
  // Never invented: the last message has no stored time, so it has none, but its line is kept.
  expect(marks.get("a3")?.clock).toBeNull();
  expect(marks.get("a3")?.endsRun).toBe(true);
  expect(marks.get("a2")?.full).toContain("26 novembre 2026");
});

test("the whole conversation copies as plain text with a Name — HH:MM header over each run", () => {
  const text = conversationText(
    [
      { id: "u1", sender: "user", name: "Tu", text: "Che ore sono?" },
      {
        id: "a1",
        sender: "assistant",
        name: "Iris",
        text: "Sono le **dieci**.",
      },
      { id: "a2", sender: "assistant", name: "Iris", text: "Buona giornata." },
      { id: "u2", sender: "user", name: "Tu", text: "Grazie" },
    ],
    {
      u1: "2026-11-27T09:00:00Z",
      a1: "2026-11-27T09:01:00Z",
      a2: "2026-11-27T09:02:00Z",
      u2: "2026-11-28T08:30:00Z",
    },
    now,
    words,
    format,
  );
  expect(text).toBe(
    [
      "— Ieri —",
      "Tu — 10:00\nChe ore sono?",
      "Iris — 10:02\nSono le **dieci**.\n\nBuona giornata.",
      "— Oggi —",
      "Tu — 09:30\nGrazie",
    ].join("\n\n"),
  );
});
