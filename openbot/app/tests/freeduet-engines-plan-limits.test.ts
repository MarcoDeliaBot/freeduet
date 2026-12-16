import { describe, expect, test } from "bun:test";
import { type PlanLimit, planLimitViews } from "@/freeduet/engines-tokens-text";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";

const translatorFor = (language: string) =>
  createTranslator(SOURCE, CATALOGS, language as never);

/** D375. The plan's use as the engine's own stream reported it: a percentage only for a share from 0 to 1; else words; else nothing. */

const NOW = new Date("2026-12-16T05:52:00Z");
const base: PlanLimit = {
  engine: "claude-code",
  seenAt: Date.parse("2026-12-16T05:52:00Z") / 1000,
  status: null,
  type: null,
  utilization: null,
  resetsAt: null,
  usingOverage: null,
  windows: [],
};
const names = (id: string) => (id === "claude-code" ? "Claude Code" : id);
const view = (limit: PlanLimit, language = "en") =>
  planLimitViews([limit], names, NOW, translatorFor(language), language, "UTC");

describe("planLimitViews", () => {
  test("a window that has already reset shows nothing stale", () => {
    const passed = Date.parse("2026-12-16T05:00:00Z") / 1000;
    expect(
      view({
        ...base,
        status: "rejected",
        resetsAt: passed,
        windows: [{ name: "five_hour", utilization: 0.97, resetsAt: passed }],
      }),
    ).toEqual([]);
  });

  test("a window with a share shows the percentage, the reset time and when it was read", () => {
    const [one] = view({
      ...base,
      status: "allowed",
      windows: [
        {
          name: "five_hour",
          utilization: 0.09,
          resetsAt: Date.parse("2026-12-16T14:30:00Z") / 1000,
        },
        {
          name: "seven_day",
          utilization: 0.15,
          resetsAt: Date.parse("2026-12-21T09:00:00Z") / 1000,
        },
      ],
    });
    expect(one?.engine).toBe("Claude Code");
    expect(one?.lines[0]).toBe("Last 5 hours: 9%, resets at 14:30");
    expect(one?.lines[1]).toContain("Week: 15%, resets at");
    expect(one?.seen).toBe("read at 05:52");
    expect(one?.percents).toBe(2);
  });

  test("in Italian the sentences are the person's own", () => {
    const [one] = view(
      {
        ...base,
        windows: [
          {
            name: "five_hour",
            utilization: 0.09,
            resetsAt: Date.parse("2026-12-16T14:30:00Z") / 1000,
          },
        ],
        status: "allowed",
      },
      "it",
    );
    expect(one?.lines[0]).toBe("Ultime 5 ore: 9%, si azzera alle 14:30");
    expect(one?.seen).toBe("letto alle 05:52");
  });

  test.each([15, -0.1, Number.NaN, null])(
    "a utilization of %p is never shown as a percentage",
    (utilization) => {
      const views = view({
        ...base,
        status: "allowed",
        windows: [{ name: "five_hour", utilization, resetsAt: 1794722400 }],
      });
      expect(views[0]?.percents).toBe(0);
      expect(views[0]?.lines).toEqual(["within the limits"]);
      expect(JSON.stringify(views)).not.toContain("%");
    },
  );

  test("with only a status, the words; a rejected one says until when", () => {
    expect(view({ ...base, status: "allowed_warning" })[0]?.lines).toEqual([
      "close to the limit",
    ]);
    expect(
      view({
        ...base,
        status: "rejected",
        resetsAt: Date.parse("2026-12-16T14:30:00Z") / 1000,
      })[0]?.lines,
    ).toEqual(["limit reached until 14:30"]);
    expect(view({ ...base, status: "rejected" })[0]?.lines).toEqual([
      "limit reached",
    ]);
  });

  test("with nothing known there is no entry (the page keeps today's sentence)", () => {
    expect(view({ ...base })).toEqual([]);
    expect(planLimitViews(undefined, names)).toEqual([]);
  });
});
