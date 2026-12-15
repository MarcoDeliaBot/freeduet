/**
 * D363: a hand-off that gave up does not stay in the strip for a day, and its board file is not read once a minute.
 * Seen on 14 and 15 December 2026: one hand-off to Iris that never reached its member showed "waiting for you" in
 * every chat for 21 hours, and the server asked the computer for its whiteboard file about once a minute (more
 * than a thousand audited reads a day).
 */
import { describe, expect, test } from "bun:test";
import { Hono, type MiddlewareHandler } from "hono";
import type { AppVariables } from "../src/auth/guards";
import {
  buildWorkStatus,
  createWorkNotes,
  type HopRow,
  STALLED_VISIBLE_MS,
} from "../src/freeduet/work-status";
import { createWorkStatusRoutes } from "../src/freeduet/work-status-routes";

const NOW = Date.parse("2026-12-15T10:00:00Z");
const work = {
  fromBotId: "mark",
  toBotId: "freeduet",
  toName: "Iris",
  threadId: "t1",
  runId: "r1",
  task: "Send the mail",
  actorId: "p1",
};
const gaveUp = (ageMs: number): HopRow => ({
  key: "hop:a:b",
  payload: work,
  attempts: 5,
  claimedBy: null,
  leaseUntil: null,
  finishedAt: null,
  lastError: "freeduet was silent for 10 minutes",
  updatedAt: new Date(NOW - ageMs),
});
const running = (): HopRow => ({
  ...gaveUp(60_000),
  key: "hop:c:d",
  attempts: 1,
  claimedBy: "w",
  leaseUntil: new Date(NOW + 60_000),
});
const build = (hops: HopRow[]) =>
  buildWorkStatus({
    hops,
    notes: createWorkNotes(() => NOW),
    needsYou: new Map(),
    names: new Map(),
    now: NOW,
    maxAttempts: 5,
  });

describe("a hand-off that gave up, in the strip", () => {
  test("is shown while it is recent, so the person can retry or dismiss it", () => {
    const out = build([gaveUp(STALLED_VISIBLE_MS - 60_000)]);
    expect(out.handoffs[0]?.state).toBe("waiting");
    expect(out.members.map((member) => member.agentId)).toEqual(["freeduet"]);
  });

  test("is gone from the hand-offs and from the member line after the window, though its row still exists", () => {
    const out = build([gaveUp(STALLED_VISIBLE_MS + 60_000)]);
    expect(out.handoffs).toEqual([]);
    expect(out.members).toEqual([]);
  });
});

describe("the strip reads a board file only for a hand-off that can have one", () => {
  const asSignedIn: MiddlewareHandler<{ Variables: AppVariables }> = async (
    context,
    next,
  ) => {
    context.set("actor", { id: "p1", email: "someone@openbot.test" } as never);
    return next();
  };
  function strip(rows: HopRow[]) {
    let clock = NOW;
    const reads: string[] = [];
    const app = new Hono().route(
      "/w",
      createWorkStatusRoutes(
        asSignedIn,
        { hops: async () => rows, attention: async () => [] },
        createWorkNotes(() => clock),
        () => clock,
        { get: () => null, restore: () => undefined },
        {
          load: async (who) => {
            reads.push(who.key);
            return { found: false };
          },
        },
      ),
    );
    return {
      reads,
      poll: async () => {
        const response = await app.request("/w");
        expect(response.status).toBe(200);
      },
      advance: (ms: number) => {
        clock += ms;
      },
    };
  }

  test("a hand-off that gave up is never read", async () => {
    const { reads, poll, advance } = strip([gaveUp(60_000)]);
    for (let minute = 0; minute < 10; minute += 1) {
      await poll();
      advance(60_000);
    }
    expect(reads).toEqual([]);
  });

  test("a running hand-off with no file is asked about every five minutes, not every minute", async () => {
    const { reads, poll, advance } = strip([running()]);
    for (let minute = 0; minute < 10; minute += 1) {
      await poll();
      advance(60_000);
    }
    expect(reads).toHaveLength(2);
  });
});
