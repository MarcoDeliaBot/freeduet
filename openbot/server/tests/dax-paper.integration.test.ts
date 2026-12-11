import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { createDatabase } from "../src/db/client";
import { paperLedger, users } from "../src/db/schema";
import type { MarketSource } from "../src/freeduet/dax-market";
import {
  DAX_MEMBER_ID,
  PAPER_LIMITS,
  PAPER_START_CASH,
  SLIPPAGE_RATE,
  TAKER_FEE_RATE,
} from "../src/freeduet/dax-paper";
import {
  daxTools,
  MARKET_SNAPSHOT_TOOL,
  PAPER_ORDER_TOOL,
  PAPER_PORTFOLIO_TOOL,
} from "../src/freeduet/dax-tools";
import {
  proactiveInitiator,
  restrictToolsForRun,
} from "../src/proactive/restriction";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D309: Dax's paper_order, paper_portfolio and market_snapshot over a real Postgres, with a market
 * source that answers as told. No network: the source is a fake, and the ledger is the real table.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `dax-${randomUUID().slice(0, 8)}`;
const person = `${prefix}-a`;
const other = `${prefix}-b`;
const initiator = { kind: "person" } as const;

const clock = { value: new Date("2026-12-08T10:00:00.000Z") };
const market = {
  prices: { BTCUSDT: 60_000, ETHUSDT: 3_000, SOLUSDT: 100 } as Record<
    string,
    number
  >,
  down: false,
  reads: 0,
};
const source: MarketSource = {
  async quote(instrument) {
    market.reads += 1;
    if (market.down) throw new Error("The market source could not be reached.");
    const price = market.prices[instrument];
    if (price === undefined) throw new Error("no such pair");
    // The price is read one second after the decision.
    return {
      instrument,
      price,
      observedAt: new Date(clock.value.getTime() + 1_000),
    };
  },
  async candles() {
    return [];
  },
};

const build = daxTools({ database, market: source, now: () => clock.value });

async function toolsOf(owner = person, agentId = DAX_MEMBER_ID) {
  const tools = await build({ ownerUserId: owner, agentId, initiator });
  const by = (name: string) => {
    const tool = tools.find((candidate) => candidate.name === name);
    if (!tool) throw new Error(`no ${name}`);
    return tool;
  };
  return {
    order: (args: unknown) => by(PAPER_ORDER_TOOL).execute(args),
    portfolio: () => by(PAPER_PORTFOLIO_TOOL).execute({}),
    snapshot: (args: unknown) => by(MARKET_SNAPSHOT_TOOL).execute(args),
  };
}

const note = "Bull: trend up. Bear: stretched. Size small, exit below 58000.";
const rows = (owner = person) =>
  database.select().from(paperLedger).where(eq(paperLedger.ownerUserId, owner));

beforeAll(async () => {
  await database
    .insert(users)
    .values([person, other].map((id) => ({ id, email: `${id}@example.test` })));
});

afterAll(async () => {
  await database
    .delete(paperLedger)
    .where(inArray(paperLedger.ownerUserId, [person, other]));
  await database.delete(users).where(inArray(users.id, [person, other]));
});

describe("paper_order fills at the next observed price", () => {
  test("never at the price the member named, with slippage and the taker fee, and the inputs and the unknown engine recorded", async () => {
    const { order } = await toolsOf();
    const result = await order({
      instrument: "BTCUSDT",
      side: "buy",
      quantity: 0.01,
      decision_note: note,
      // What the member says it saw: 1 USDT. The fill must not use it.
      inputs: [
        { what: "BTCUSDT price", value: "1", as_of: "2026-12-08T09:59:00Z" },
      ],
    });
    const answer = JSON.parse(result);
    expect(answer.status).toBe("filled (simulation)");
    expect(answer.observed_price).toBe(60_000);
    expect(answer.fill_price).toBeCloseTo(60_000 * (1 + SLIPPAGE_RATE), 6);
    expect(answer.fee).toBeCloseTo(
      0.01 * answer.fill_price * TAKER_FEE_RATE,
      6,
    );

    const [row] = await rows();
    expect(row?.status).toBe("filled");
    expect(row?.fillPrice).toBeCloseTo(60_000 * (1 + SLIPPAGE_RATE), 6);
    expect(row?.fillPrice).not.toBe(1);
    // The decision came first, the observation after it.
    expect(row?.decidedAt.toISOString()).toBe("2026-12-08T10:00:00.000Z");
    expect(row?.observedAt?.toISOString()).toBe("2026-12-08T10:00:01.000Z");
    expect(row?.inputs).toEqual({
      lines: [
        { what: "BTCUSDT price", value: "1", as_of: "2026-12-08T09:59:00Z" },
      ],
    });
    expect(row?.decisionNote).toBe(note);
    // The server does not know the model or the engine, and says so instead of guessing.
    expect(row?.model).toBeNull();
    expect(row?.engine).toBeNull();
    expect(row?.answeredByNote).toContain("does not know");
    expect(row?.memberBotId).toBe(DAX_MEMBER_ID);
  });

  test("it asks for nothing: no approval is opened and nothing but the ledger is written", async () => {
    // The tools take no gate and no approval store: a call can only reach the table. It returns a plain
    // answer, not a suspension for a card.
    const { order } = await toolsOf();
    const result = await order({
      instrument: "ETHUSDT",
      side: "buy",
      quantity: 0.1,
      decision_note: note,
    });
    expect(JSON.parse(result).status).toBe("filled (simulation)");
  });
});

describe("paper_order refuses in code, and logs the refusal", () => {
  async function refusal(args: Record<string, unknown>) {
    const before = (await rows()).length;
    const { order } = await toolsOf();
    const result = await order({ decision_note: note, ...args });
    const after = await rows();
    return { result, added: after.length - before, last: after.at(-1) };
  }
  const cashBefore = async () =>
    JSON.parse(await (await toolsOf()).portfolio()).cash;

  test("an instrument outside the allowlist", async () => {
    const cash = await cashBefore();
    const { result, last } = await refusal({
      instrument: "DOGEUSDT",
      side: "buy",
      quantity: 1000,
    });
    expect(result.startsWith("Refused.")).toBe(true);
    expect(result).toContain("allowlist");
    expect(last?.status).toBe("refused");
    expect(await cashBefore()).toBe(cash);
  });

  test("leverage, any", async () => {
    const { result } = await refusal({
      instrument: "BTCUSDT",
      side: "buy",
      quantity: 0.01,
      leverage: 5,
    });
    expect(result).toContain("Leverage is never allowed");
  });

  test("a short sale, as a side and as a sale of more than is held", async () => {
    const side = await refusal({
      instrument: "BTCUSDT",
      side: "short",
      quantity: 0.01,
    });
    expect(side.result).toContain("short");
    const tooMuch = await refusal({
      instrument: "BTCUSDT",
      side: "sell",
      quantity: 5,
    });
    expect(tooMuch.result).toContain("short sale");
    const notHeld = await refusal({
      instrument: "SOLUSDT",
      side: "sell",
      quantity: 0.01,
    });
    expect(notHeld.result).toContain("short sale");
  });

  test("a size over the limit, in code", async () => {
    // 0.02 BTC at 60,000 is 1,200 USDT, over the 1,000 limit.
    const { result, last } = await refusal({
      instrument: "BTCUSDT",
      side: "buy",
      quantity: 0.02,
    });
    expect(result).toContain(`${PAPER_LIMITS.maxOrderNotional} USDT per order`);
    expect(last?.status).toBe("refused");
    expect(last?.fillPrice).toBeNull();
  });

  test("arguments that are not the tool's, such as a margin flag or a NaN, are refused and logged as a refused row", async () => {
    for (const args of [
      { instrument: "BTCUSDT", side: "buy", quantity: 0.01, margin: true },
      { instrument: "BTCUSDT", side: "buy", quantity: "lots" },
    ]) {
      const { result, added, last } = await refusal(args);
      expect(result.startsWith("Refused.")).toBe(true);
      expect(added).toBe(1);
      expect(last?.status).toBe("refused");
      expect(last?.instrument).toBe("(unreadable)");
    }
  });

  test("refused rows stop at the cap in 24 hours, and the refusal is still returned", async () => {
    const looper = `${prefix}-loop`;
    await database
      .insert(users)
      .values({ id: looper, email: `${looper}@example.test` });
    try {
      const { order } = await toolsOf(looper);
      const results: string[] = [];
      for (let i = 0; i < PAPER_LIMITS.maxRefusalRowsPer24h + 5; i++)
        results.push(
          await order({
            instrument: "DOGEUSDT",
            side: "buy",
            quantity: 1,
            decision_note: note,
          }),
        );
      expect(results.every((r) => r.startsWith("Refused."))).toBe(true);
      expect((await rows(looper)).length).toBe(
        PAPER_LIMITS.maxRefusalRowsPer24h,
      );
    } finally {
      await database
        .delete(paperLedger)
        .where(eq(paperLedger.ownerUserId, looper));
      await database.delete(users).where(eq(users.id, looper));
    }
  });

  test("no price observed after the decision: nothing is filled and nothing is recorded", async () => {
    market.down = true;
    try {
      const { result, added } = await refusal({
        instrument: "BTCUSDT",
        side: "buy",
        quantity: 0.01,
      });
      expect(result).toContain("nothing was filled and nothing was recorded");
      expect(added).toBe(0);
    } finally {
      market.down = false;
    }
  });
});

describe("the portfolio", () => {
  test("positions, cash, the curve and the numbers, from the ledger", async () => {
    const { order, portfolio } = await toolsOf();
    market.prices.BTCUSDT = 63_000;
    const sold = await order({
      instrument: "BTC/USDT",
      side: "sell",
      quantity: 0.01,
      decision_note: "Take the profit.",
    });
    expect(JSON.parse(sold).status).toBe("filled (simulation)");
    const answer = JSON.parse(await portfolio());
    expect(answer.paper).toBe(true);
    expect(
      answer.positions.map((p: { instrument: string }) => p.instrument),
    ).toEqual(["ETHUSDT"]);
    expect(answer.numbers.trades).toBe(3);
    expect(answer.numbers.fees_paid).toBeGreaterThan(0);
    expect(answer.equity_curve[0].kind).toBe("start");
    expect(answer.equity_curve.at(-1).kind).toBe("now");
    expect(answer.numbers.max_drawdown_percent).toBeGreaterThanOrEqual(0);
    expect(answer.start_cash).toBe(PAPER_START_CASH);
    expect(answer.note).toContain("no baselines");
    expect(
      answer.recent_decisions.some(
        (d: { status: string }) => d.status === "refused",
      ),
    ).toBe(true);
  });

  test("another person's ledger is empty and untouched", async () => {
    const answer = JSON.parse(await (await toolsOf(other)).portfolio());
    expect(answer.cash).toBe(PAPER_START_CASH);
    expect(answer.numbers.trades).toBe(0);
    expect(await rows(other)).toEqual([]);
  });

  test("when prices cannot be read the portfolio still answers and says so", async () => {
    market.down = true;
    try {
      const answer = JSON.parse(await (await toolsOf()).portfolio());
      expect(answer.note).toContain("could not be read");
    } finally {
      market.down = false;
    }
  });
});

describe("the limits hold when orders race", () => {
  test("parallel buys cannot take one coin past its position limit", async () => {
    const racer = `${prefix}-race`;
    await database
      .insert(users)
      .values({ id: racer, email: `${racer}@example.test` });
    try {
      const { order } = await toolsOf(racer);
      // SOL is not priced above; give it a price: 10 SOL at 100 = 1,000 USDT per order.
      market.prices.SOLUSDT = 100;
      const results = await Promise.all(
        Array.from({ length: 6 }, () =>
          order({
            instrument: "SOLUSDT",
            side: "buy",
            quantity: 9.9,
            decision_note: note,
          }),
        ),
      );
      const filled = results.filter((r) => r.startsWith("{"));
      expect(filled.length).toBe(3);
      expect(
        results.filter((r) => r.includes("paper limit for one coin")).length,
      ).toBe(3);
    } finally {
      await database
        .delete(paperLedger)
        .where(eq(paperLedger.ownerUserId, racer));
      await database.delete(users).where(eq(users.id, racer));
    }
  });
});

describe("market_snapshot", () => {
  test("returns each price with the time it was read and reads nothing outside the allowlist", async () => {
    const { snapshot } = await toolsOf();
    const answer = JSON.parse(
      await snapshot({ instruments: ["btcusdt", "ETH-USDT"] }),
    );
    expect(
      answer.results.map((r: { instrument: string }) => r.instrument),
    ).toEqual(["BTCUSDT", "ETHUSDT"]);
    for (const result of answer.results) {
      expect(typeof result.price).toBe("number");
      expect(result.observed_at).toBe("2026-12-08T10:00:01.000Z");
    }
    expect(answer.read_at).toBe("2026-12-08T10:00:00.000Z");
    const reads = market.reads;
    const outside = await snapshot({ instruments: ["DOGEUSDT"] });
    expect(outside.startsWith("Refused.")).toBe(true);
    expect(market.reads).toBe(reads);
  });
});

describe("who holds the tools", () => {
  test("another member gets none, and a run nobody is watching (proactive, check-in) gets none of the three", async () => {
    expect(
      await build({ ownerUserId: person, agentId: "marketer", initiator }),
    ).toEqual([]);
    expect(
      await build({ ownerUserId: person, agentId: "freeduet", initiator }),
    ).toEqual([]);
    const load = () =>
      build({ ownerUserId: person, agentId: DAX_MEMBER_ID, initiator });
    const reads = async () => new Set<string>();
    expect(
      await restrictToolsForRun(proactiveInitiator("r"), load, reads)(),
    ).toEqual([]);
    expect((await restrictToolsForRun(initiator, load, reads)()).length).toBe(
      3,
    );
  });
});
