/**
 * The small dates and times on messages (docs/M1_PLAN.md D260), as pure functions.
 *
 * A day separator ("Oggi", "Ieri", "giovedì 27 novembre") stands between two days, and a small time
 * (HH:MM) stands under the LAST message of each run of messages from the same sender. The times come from
 * the server's thread store (`GET .../threads/:id/message-times`), which dates a message by the run that added it. A
 * message the store has no time for gets no time and no separator, never a made-up one.
 *
 * Days and hours are the browser's own time zone; the words follow the app's language. Everything that
 * needs "now", a zone or a language takes it as an argument, so a test can pin all three.
 */

export type MessageTimeText = {
  today: string;
  yesterday: string;
};

export type TimeFormatting = {
  /** The language of the day's words (`it`, `en`...). */
  language: string;
  /** The language of the clock: the browser's own, so 24-hour or AM/PM follows the person's computer. */
  clockLocale?: string | undefined;
  /** An IANA zone; the browser's own when absent. */
  timeZone?: string | undefined;
};

/** The calendar day of an instant in a zone, as `YYYY-MM-DD`. */
export function dayKey(at: Date, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  }).formatToParts(at);
  const part = (type: string) =>
    parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** "HH:MM" in the person's clock. */
export function clockTime(at: Date, format: TimeFormatting): string {
  return new Intl.DateTimeFormat(format.clockLocale, {
    hour: "2-digit",
    minute: "2-digit",
    ...(format.timeZone ? { timeZone: format.timeZone } : {}),
  }).format(at);
}

/** The full date and time, for the hover and the long-press. */
export function fullTime(at: Date, format: TimeFormatting): string {
  return new Intl.DateTimeFormat(format.language, {
    dateStyle: "full",
    timeStyle: "short",
    ...(format.timeZone ? { timeZone: format.timeZone } : {}),
  }).format(at);
}

/** "Oggi", "Ieri", else "giovedì 27 novembre" (with the year when it is not this one). */
export function dayLabel(
  at: Date,
  now: Date,
  words: MessageTimeText,
  format: TimeFormatting,
): string {
  const key = dayKey(at, format.timeZone);
  if (key === dayKey(now, format.timeZone)) return words.today;
  // Yesterday is the day before today's key, not 24 hours ago: a clock change makes a day 23 or 25 hours.
  const [year, month, day] = dayKey(now, format.timeZone)
    .split("-")
    .map(Number);
  const before = new Date(
    Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) - 1),
  );
  const yesterday = `${before.getUTCFullYear()}-${String(before.getUTCMonth() + 1).padStart(2, "0")}-${String(before.getUTCDate()).padStart(2, "0")}`;
  if (key === yesterday) return words.yesterday;
  const sameYear = key.slice(0, 4) === dayKey(now, format.timeZone).slice(0, 4);
  return new Intl.DateTimeFormat(format.language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
    ...(format.timeZone ? { timeZone: format.timeZone } : {}),
  }).format(at);
}

/** What the transcript needs to know about one message to draw its separator and its time. */
export type MessageMark = {
  /** The message's own time, ISO, when the store has one. */
  at: string | null;
  /** The day separator drawn ABOVE this message: the first message of a day. */
  separator: string | null;
  /** The time drawn UNDER this message: the last of a run from one sender. */
  clock: string | null;
  /** The full date and time, for the hover. */
  full: string | null;
  /** True for the last message of a run, whether or not its time is known (the line's room is kept). */
  endsRun: boolean;
};

export type MarkInput = { id: string; sender: string };

/**
 * The marks of a list of messages in order. A run is consecutive messages with the same `sender` (the
 * person, or one member): the next message from another sender ends it. A separator needs a known time;
 * the first message of the list gets one only when its time is known.
 */
export function messageMarks(
  messages: readonly MarkInput[],
  times: Readonly<Record<string, string>>,
  now: Date,
  words: MessageTimeText,
  format: TimeFormatting,
): Map<string, MessageMark> {
  const marks = new Map<string, MessageMark>();
  let previousDay: string | null = null;
  messages.forEach((message, index) => {
    const iso = times[message.id] ?? null;
    const at = iso ? new Date(iso) : null;
    const known = at !== null && !Number.isNaN(at.getTime());
    let separator: string | null = null;
    if (known) {
      const key = dayKey(at, format.timeZone);
      if (key !== previousDay) separator = dayLabel(at, now, words, format);
      previousDay = key;
    }
    const next = messages[index + 1];
    const endsRun = next === undefined || next.sender !== message.sender;
    marks.set(message.id, {
      at: known ? iso : null,
      separator,
      clock: known && endsRun ? clockTime(at, format) : null,
      full: known ? fullTime(at, format) : null,
      endsRun,
    });
  });
  return marks;
}

/**
 * The conversation as plain text, for "Copia conversazione": a header "Name — HH:MM" for each run of
 * messages from one sender (the time of its last message, left out when unknown), then the messages'
 * own text, Markdown kept. A line with the day stands where the day changes.
 */
export function conversationText(
  messages: ReadonlyArray<MarkInput & { name: string; text: string }>,
  times: Readonly<Record<string, string>>,
  now: Date,
  words: MessageTimeText,
  format: TimeFormatting,
): string {
  const marks = messageMarks(messages, times, now, words, format);
  const out: string[] = [];
  let block: string[] = [];
  let blockName = "";
  let blockClock: string | null = null;
  const flush = () => {
    if (block.length === 0) return;
    out.push(
      `${blockName}${blockClock ? ` — ${blockClock}` : ""}\n${block.join("\n\n")}`,
    );
    block = [];
  };
  let open = false;
  messages.forEach((message, index) => {
    const mark = marks.get(message.id);
    if (mark?.separator) {
      flush();
      out.push(`— ${mark.separator} —`);
      open = false;
    }
    if (!open) {
      blockName = message.name;
      blockClock = null;
      open = true;
    }
    block.push(message.text);
    if (mark?.clock) blockClock = mark.clock;
    if (mark?.endsRun || index === messages.length - 1) {
      flush();
      open = false;
    }
  });
  flush();
  return out.join("\n\n");
}
