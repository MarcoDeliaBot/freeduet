/**
 * Text a database can hold (D468). Postgres refuses, in `jsonb` and in `text`, a U+0000 and half of
 * a surrogate pair, which is what a cut through an emoji leaves. One of either in what a sender
 * wrote would otherwise fail the whole row it is in.
 */

/* With the `u` flag a whole pair is one code point, so only a half on its own is a surrogate. */
const REFUSED = /[\0\p{Surrogate}]/gu;

/**
 * The same value with each refused character written as U+FFFD, in its strings and in the keys of
 * its plain objects. What holds none of them is given back as it came.
 */
export function wellFormed<T>(value: T): T {
  if (typeof value === "string") return value.replace(REFUSED, "\ufffd") as T;
  if (Array.isArray(value)) {
    const out = value.map(wellFormed);
    return out.every((item, at) => item === value[at]) ? value : (out as T);
  }
  if (value === null || typeof value !== "object") return value;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return value;
  let changed = false;
  const entries = Object.entries(value).map(([key, item]) => {
    const next = [wellFormed(key), wellFormed(item)] as const;
    changed ||= next[0] !== key || next[1] !== item;
    return next;
  });
  return changed ? (Object.fromEntries(entries) as T) : value;
}

/** The first `length` code units of a text, never half of a pair. */
export function cutAt(text: string, length: number): string {
  if (text.length <= length) return text;
  const last = text.charCodeAt(Math.max(0, length - 1));
  return text.slice(
    0,
    Math.max(0, last >= 0xd800 && last <= 0xdbff ? length - 1 : length),
  );
}
