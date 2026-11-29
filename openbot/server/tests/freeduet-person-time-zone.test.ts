import { expect, test } from "bun:test";
import {
  PERSON_TIME_ZONE_PROP,
  personTimeZoneFrom,
  withPersonTimeZone,
} from "../src/freeduet/person-time-zone";

test("a real IANA zone is forwarded to the agent", () => {
  const out = withPersonTimeZone({
    openbotBotId: "iris",
    [PERSON_TIME_ZONE_PROP]: "Europe/Rome",
  });
  expect(out).toEqual({
    openbotBotId: "iris",
    openbotPersonTimeZone: "Europe/Rome",
  });
  expect(personTimeZoneFrom("America/Argentina/Buenos_Aires")).toBe(
    "America/Argentina/Buenos_Aires",
  );
});

test("an invalid zone is dropped, never an error", () => {
  for (const bad of [
    "Mars/Olympus",
    "Europe/Rome; rm -rf",
    "x".repeat(65),
    "",
    42,
    null,
    { a: 1 },
    ["Europe/Rome"],
  ]) {
    const out = withPersonTimeZone({ keep: 1, [PERSON_TIME_ZONE_PROP]: bad });
    expect(out).toEqual({ keep: 1 });
  }
});

test("no zone sent means no key", () => {
  expect(withPersonTimeZone({ keep: 1 })).toEqual({ keep: 1 });
});
