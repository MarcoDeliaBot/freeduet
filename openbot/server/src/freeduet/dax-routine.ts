/**
 * Dax's market check, the routine template (docs/design/dax-markets.md section 12 P5, docs/M1_PLAN.md D309).
 *
 * A TEMPLATE, NOT A ROUTINE. Nothing here creates, schedules or fires anything: Iris offers it only when
 * the person asks, and creates it with `create_routine`, where the always-ask card of D35 decides (a
 * routine she sets up always waits for the person's card, Full access on or off). It is off until the
 * person allows it, because each firing spends the person's engine requests. The routine belongs to the
 * person and runs as Iris, who hands the check to Dax; Dax creates no routine.
 *
 * The instruction and the schedule are pinned word for word against Iris's prompt
 * (server/tests/dax-member.test.ts), as D79 pins the daily review.
 */

/** The work of one firing, imperative, with no schedule restated in it. */
export const DAX_ROUTINE_INSTRUCTION =
  "Market check. Hand Dax the four-hourly market check: he reads the prices and his paper portfolio, writes his note with the bull and bear cases and the risk check, decides buy, sell or hold on paper only, and reports in short. Show me his report.";

/** Every four hours, on the hour. The most frequent a routine may run is every 15 minutes. */
export const DAX_ROUTINE_CRON = "0 */4 * * *";
