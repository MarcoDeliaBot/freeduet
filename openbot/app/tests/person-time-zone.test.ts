import { expect, test } from "bun:test";
import { personTimeZoneProperties } from "@/lib/copilot/person-time-zone";

test("the app sends the browser's zone with each run", () => {
  expect(personTimeZoneProperties(() => "Europe/Rome")).toEqual({
    openbotPersonTimeZone: "Europe/Rome",
  });
  expect(personTimeZoneProperties()).toHaveProperty("openbotPersonTimeZone");
});

test("a browser that names no zone, or throws, sends nothing", () => {
  expect(personTimeZoneProperties(() => undefined)).toEqual({});
  expect(personTimeZoneProperties(() => "")).toEqual({});
  expect(
    personTimeZoneProperties(() => {
      throw new Error("no Intl");
    }),
  ).toEqual({});
});
