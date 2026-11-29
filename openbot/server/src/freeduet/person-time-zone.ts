/**
 * The person's time zone, for the times a member's notices name (docs/M1_PLAN.md D242).
 *
 * The app sends the browser's IANA zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`) in each run's
 * `forwardedProps.openbotPersonTimeZone`, and agent-freeduet writes a limit notice's time in it (D241,
 * agent-freeduet/freeduet/person_time_zone.py). The key comes from a browser, so this server checks it: a
 * real IANA zone name of bounded length stays, anything else is dropped from the run, never an error and
 * never a refused turn. Nothing is stored: the zone is read again from the browser with each run.
 * A run with no zone (a routine, a check-in, a hand-off) sends none, and the notice says "UTC".
 */

/** The `forwardedProps` key agent-freeduet reads (agent-freeduet/freeduet/person_time_zone.py). */
export const PERSON_TIME_ZONE_PROP = "openbotPersonTimeZone";

const MAX_LENGTH = 64;
const NAME = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+){0,2}$/;

/** The zone name when `value` is an IANA zone this runtime knows, else null. */
export function personTimeZoneFrom(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_LENGTH) return null;
  if (!NAME.test(value)) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return value;
  } catch {
    return null;
  }
}

/** `forwarded` with the zone key kept when valid and removed when not. */
export function withPersonTimeZone<T extends Record<string, unknown>>(
  forwarded: T,
): Omit<T, typeof PERSON_TIME_ZONE_PROP> & { openbotPersonTimeZone?: string } {
  const { [PERSON_TIME_ZONE_PROP]: sent, ...own } = forwarded;
  const zone = personTimeZoneFrom(sent);
  return zone ? { ...own, [PERSON_TIME_ZONE_PROP]: zone } : own;
}
