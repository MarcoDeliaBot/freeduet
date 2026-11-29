/**
 * The browser's time zone, sent with each run (docs/M1_PLAN.md D242).
 *
 * `properties` on the CopilotKit provider become the run's `forwardedProps`. The server checks the value
 * (server/src/freeduet/person-time-zone.ts) and agent-freeduet writes a limit notice's time in the
 * person's own zone instead of UTC. Nothing is sent when the browser names none.
 */
export const PERSON_TIME_ZONE_PROP = "openbotPersonTimeZone";

export function personTimeZoneProperties(
  zoneOf: () => string | undefined = () =>
    Intl.DateTimeFormat().resolvedOptions().timeZone,
): Record<string, string> {
  try {
    const zone = zoneOf();
    return zone ? { [PERSON_TIME_ZONE_PROP]: zone } : {};
  } catch {
    return {};
  }
}
