import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import {
  boundedFetcher,
  CANDLE_INTERVALS,
  MARKET_RESPONSE_MAX_BYTES,
  MarketReadError,
  publicMarketSource,
} from "../src/freeduet/dax-market";
import {
  bookOf,
  checkLimits,
  checkOrder,
  DAX_MEMBER_ID,
  equityCurve,
  type FilledRow,
  fillOrder,
  maxDrawdown,
  numbersOf,
  PAPER_ALLOWLIST,
  PAPER_LIMITS,
  PAPER_START_CASH,
  SLIPPAGE_RATE,
  TAKER_FEE_RATE,
} from "../src/freeduet/dax-paper";
import {
  DAX_TOOLS,
  daxTools,
  MARKET_SNAPSHOT_TOOL,
  PAPER_ORDER_TOOL,
} from "../src/freeduet/dax-tools";

/**
 * D309: Dax's paper rules, pure (no database, no network). The ledger and the tools over a real
 * Postgres are in dax-paper.integration.test.ts.
 */

const at = (hour: number) => new Date(Date.UTC(2026, 11, 8, hour));

describe("paper_order refuses in code (checkOrder)", () => {
  const ok = { instrument: "BTCUSDT", side: "buy", quantity: 0.01 };

  test("a plain spot order on the allowlist passes, in any spelling of the pair", () => {
    expect(checkOrder(ok)).toBeNull();
    expect(checkOrder({ ...ok, instrument: "btc/usdt" })).toBeNull();
    expect(checkOrder({ ...ok, leverage: 1 })).toBeNull();
    expect(checkOrder({ ...ok, side: " SELL " })).toBeNull();
  });

  test("an instrument outside the allowlist is refused", () => {
    for (const instrument of ["DOGEUSDT", "BTCUSDT-PERP", "AAPL", "", "BTCUSD"])
      expect(checkOrder({ ...ok, instrument })).toContain("allowlist");
  });

  test("any leverage is refused", () => {
    for (const leverage of [2, 10, "5x", 0, 1.5, true, "1"])
      expect(checkOrder({ ...ok, leverage })).toContain("Leverage");
  });

  test("a short sale or a derivative is refused as a side", () => {
    for (const side of [
      "short",
      "sell_short",
      "SELL SHORT",
      "margin",
      "long",
      "",
    ])
      expect(checkOrder({ ...ok, side })).toContain("short");
  });

  test("a size that is not a positive number is refused", () => {
    for (const quantity of [0, -1, Number.NaN, Number.POSITIVE_INFINITY])
      expect(checkOrder({ ...ok, quantity })).toContain("positive");
  });
});

describe("the fill: observed price, slippage against the order, taker fee", () => {
  test("a buy fills above the observed price and a sell below, and the fee is on the notional", () => {
    const buy = fillOrder("buy", 0.01, 60_000);
    expect(buy.fillPrice).toBeCloseTo(60_000 * (1 + SLIPPAGE_RATE), 6);
    expect(buy.notional).toBeCloseTo(0.01 * buy.fillPrice, 9);
    expect(buy.fee).toBeCloseTo(buy.notional * TAKER_FEE_RATE, 9);
    const sell = fillOrder("sell", 0.01, 60_000);
    expect(sell.fillPrice).toBeCloseTo(60_000 * (1 - SLIPPAGE_RATE), 6);
    expect(buy.fee).toBeGreaterThan(0);
  });

  test("the constants are named and sane", () => {
    expect(TAKER_FEE_RATE).toBe(0.001);
    expect(SLIPPAGE_RATE).toBeGreaterThan(0);
  });
});

describe("the limits are checked against the price and the book (checkLimits)", () => {
  const empty = bookOf([]);
  const buyOf = (quantity: number, price = 100) =>
    ({ fill: fillOrder("buy", quantity, price), quantity }) as const;

  test("a good buy passes", () => {
    const { fill, quantity } = buyOf(5);
    expect(checkLimits("buy", "SOLUSDT", quantity, fill, empty, 0)).toBeNull();
  });

  test("a size over the limit is refused, and so is a dust order", () => {
    const big = buyOf(11);
    expect(checkLimits("buy", "SOLUSDT", 11, big.fill, empty, 0)).toContain(
      `${PAPER_LIMITS.maxOrderNotional} USDT per order`,
    );
    const dust = buyOf(0.01);
    expect(checkLimits("buy", "SOLUSDT", 0.01, dust.fill, empty, 0)).toContain(
      "smallest",
    );
  });

  test("a sale of more than is held is a short sale and is refused", () => {
    const held: FilledRow[] = [
      {
        instrument: "SOLUSDT",
        side: "buy",
        quantity: 5,
        fillPrice: 100,
        notional: 500,
        fee: 0.5,
        at: at(1),
      },
    ];
    const book = bookOf(held);
    const sell = fillOrder("sell", 6, 100);
    expect(checkLimits("sell", "SOLUSDT", 6, sell, book, 0)).toContain(
      "short sale",
    );
    expect(
      checkLimits("sell", "ETHUSDT", 1, fillOrder("sell", 1, 100), book, 0),
    ).toContain("short sale");
    expect(
      checkLimits("sell", "SOLUSDT", 5, fillOrder("sell", 5, 100), book, 0),
    ).toBeNull();
  });

  test("a buy without the cash is refused: no borrowing", () => {
    const poor = { cash: 100, positions: {}, feesPaid: 0, trades: 0 };
    const { fill, quantity } = buyOf(5);
    expect(checkLimits("buy", "SOLUSDT", quantity, fill, poor, 0)).toContain(
      "Not enough paper cash",
    );
  });

  test("one coin may not grow past the position limit, and a runaway loop is capped", () => {
    const held: FilledRow[] = [2, 3].map((n) => ({
      instrument: "SOLUSDT",
      side: "buy" as const,
      quantity: 10,
      fillPrice: 100,
      notional: 1_000,
      fee: 1,
      at: at(n),
    }));
    const book = bookOf(held);
    const { fill, quantity } = buyOf(9.9);
    expect(checkLimits("buy", "SOLUSDT", quantity, fill, book, 0)).toBeNull();
    const third = bookOf([...held, ...held.slice(0, 1)]);
    expect(checkLimits("buy", "SOLUSDT", quantity, fill, third, 0)).toContain(
      "paper limit for one coin",
    );
    expect(
      checkLimits(
        "buy",
        "SOLUSDT",
        quantity,
        fill,
        empty,
        PAPER_LIMITS.maxOrdersPer24h,
      ),
    ).toContain("orders in 24 hours");
  });
});

describe("the numbers of phase 1", () => {
  const buy: FilledRow = {
    instrument: "BTCUSDT",
    side: "buy",
    quantity: 0.01,
    fillPrice: 60_000,
    notional: 600,
    fee: 0.6,
    at: at(1),
  };
  const sell: FilledRow = {
    instrument: "BTCUSDT",
    side: "sell",
    quantity: 0.01,
    fillPrice: 63_000,
    notional: 630,
    fee: 0.63,
    at: at(9),
  };

  test("cash, fees and trades follow the fills", () => {
    const book = bookOf([buy, sell]);
    expect(book.cash).toBeCloseTo(PAPER_START_CASH - 600 - 0.6 + 630 - 0.63, 9);
    expect(book.positions.BTCUSDT).toBeCloseTo(0, 12);
    expect(book.trades).toBe(2);
    expect(book.feesPaid).toBeCloseTo(1.23, 9);
  });

  test("return, drawdown and the curve", () => {
    const curve = equityCurve([buy, sell], at(0));
    expect(curve.map((point) => point.kind)).toEqual(["start", "fill", "fill"]);
    const numbers = numbersOf(bookOf([buy, sell]), curve);
    expect(numbers.equity).toBeCloseTo(PAPER_START_CASH + 28.77, 6);
    expect(numbers.returnFraction).toBeCloseTo(28.77 / PAPER_START_CASH, 9);
    // The fee paid on the first fill is the only dip.
    expect(numbers.maxDrawdownFraction).toBeCloseTo(0.6 / PAPER_START_CASH, 9);
    expect(numbers.trades).toBe(2);
  });

  test("an open position is valued at the prices read now, and a drawdown is peak to trough", () => {
    const curve = equityCurve([buy], at(0), {
      at: at(5),
      prices: { BTCUSDT: 57_000 },
    });
    expect(curve.at(-1)?.kind).toBe("now");
    expect(curve.at(-1)?.equity).toBeCloseTo(
      PAPER_START_CASH - 600 - 0.6 + 570,
      6,
    );
    expect(
      maxDrawdown([
        { at: "a", equity: 100, kind: "start" },
        { at: "b", equity: 120, kind: "fill" },
        { at: "c", equity: 90, kind: "fill" },
        { at: "d", equity: 110, kind: "fill" },
      ]),
    ).toBeCloseTo(0.25, 12);
  });
});

describe("market_snapshot's source: timestamps, no network", () => {
  const answers: Record<string, unknown> = {
    "/api/v3/ticker/price?symbol=BTCUSDT": {
      symbol: "BTCUSDT",
      price: "60123.45",
    },
    "/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=2": [
      [1_796_000_000_000, "1", "3", "0.5", "2", "10", 1_796_003_599_999],
      [1_796_003_600_000, "2", "4", "1", "3", "11", 1_796_007_199_999],
    ],
  };
  const inits: unknown[] = [];
  const fetcher = async (url: string, init?: unknown) => {
    inits.push(init);
    calls.push(url);
    const body = answers[url.replace("https://data-api.binance.vision", "")];
    return {
      ok: body !== undefined,
      status: body === undefined ? 404 : 200,
      text: async () => JSON.stringify(body),
    };
  };
  const calls: string[] = [];

  test("a quote carries the time it was read and a candle the exchange's own times", async () => {
    const source = publicMarketSource(fetcher, () => at(7));
    const quote = await source.quote("BTCUSDT");
    expect(quote).toEqual({
      instrument: "BTCUSDT",
      price: 60_123.45,
      observedAt: at(7),
    });
    const candles = await source.candles("BTCUSDT", "1h", 2);
    expect(candles[0]).toMatchObject({
      close: 2,
      openTime: new Date(1_796_000_000_000).toISOString(),
    });
    expect(candles).toHaveLength(2);
    expect(
      calls.every((url) => url.startsWith("https://data-api.binance.vision/")),
    ).toBe(true);
  });

  test("a redirect is an error, and an answer over the size cap is refused", async () => {
    const source = publicMarketSource(fetcher, () => at(7));
    await source.quote("BTCUSDT");
    expect(
      inits.every(
        (init) => (init as { redirect?: string })?.redirect === "error",
      ),
    ).toBe(true);
    const huge = publicMarketSource(async () => ({
      ok: true,
      status: 200,
      text: async () => "x".repeat(MARKET_RESPONSE_MAX_BYTES + 1),
    }));
    await expect(huge.quote("BTCUSDT")).rejects.toThrow("too large");
    // The real fetcher stops reading at the cap and asks for no redirect.
    let seen: unknown;
    const bounded = boundedFetcher(async (_url, init) => {
      seen = init;
      return new Response("y".repeat(MARKET_RESPONSE_MAX_BYTES + 10));
    });
    const answer = await bounded("https://example.test/x");
    expect((seen as { redirect?: string }).redirect).toBe("error");
    await expect(answer.text()).rejects.toThrow("too large");
  });

  test("a sale that closes a dust position is allowed under the minimum, a partial one is not", () => {
    const dust: FilledRow[] = [
      {
        instrument: "SOLUSDT",
        side: "buy",
        quantity: 0.05,
        fillPrice: 100,
        notional: 5,
        fee: 0.005,
        at: at(1),
      },
    ];
    const book = bookOf(dust);
    expect(
      checkLimits(
        "sell",
        "SOLUSDT",
        0.05,
        fillOrder("sell", 0.05, 100),
        book,
        0,
      ),
    ).toBeNull();
    expect(
      checkLimits(
        "sell",
        "SOLUSDT",
        0.02,
        fillOrder("sell", 0.02, 100),
        book,
        0,
      ),
    ).toContain("smallest");
  });

  test("a sale of dust with nothing held is not a close: it is refused", () => {
    const empty = bookOf([]);
    const tiny = fillOrder("sell", 1e-9, 100);
    expect(checkLimits("sell", "SOLUSDT", 1e-9, tiny, empty, 0)).not.toBeNull();
    expect(
      checkLimits(
        "sell",
        "SOLUSDT",
        1e-12,
        fillOrder("sell", 1e-12, 100),
        empty,
        0,
      ),
    ).not.toBeNull();
  });

  test("an unusable answer is an error the tool turns into a sentence, never a made-up price", async () => {
    const source = publicMarketSource(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ price: "abc" }),
    }));
    await expect(source.quote("BTCUSDT")).rejects.toBeInstanceOf(
      MarketReadError,
    );
    const down = publicMarketSource(async () => {
      throw new Error("getaddrinfo ENOTFOUND 10.0.0.7");
    });
    await expect(down.quote("BTCUSDT")).rejects.toThrow("could not be reached");
  });

  test("the candle sizes are a short fixed list", () => {
    expect([...CANDLE_INTERVALS]).toEqual(["15m", "1h", "4h", "1d"]);
  });
});

describe("only Dax holds the tools, and none of them is a real order tool (Q1)", () => {
  const build = daxTools({
    database: {} as never,
    market: {} as never,
  });
  const initiator = { kind: "person" } as const;

  test("Dax holds exactly the three paper tools", async () => {
    const tools = await build({
      ownerUserId: "p",
      agentId: DAX_MEMBER_ID,
      initiator,
    });
    expect(tools.map((tool) => tool.name)).toEqual([...DAX_TOOLS]);
    expect(tools.map((tool) => tool.ref)).toEqual(
      DAX_TOOLS.map((name) => `freeduet/${name}`),
    );
  });

  test("no other member of the package is given any of them", async () => {
    const file = join(import.meta.dir, "../../examples/freeduet/agents.yaml");
    const ids = (
      parse(readFileSync(file, "utf8")) as { agents: { id: string }[] }
    ).agents.map((agent) => agent.id);
    expect(ids).toContain(DAX_MEMBER_ID);
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids.filter((id) => id !== DAX_MEMBER_ID))
      expect(await build({ ownerUserId: "p", agentId: id, initiator })).toEqual(
        [],
      );
  });

  test("a tool named like a real order tool does not exist for Dax", async () => {
    const tools = await build({
      ownerUserId: "p",
      agentId: DAX_MEMBER_ID,
      initiator,
    });
    const names = tools.map((tool) => tool.name);
    for (const real of [
      "place_order",
      "create_order",
      "submit_order",
      "market_order",
      "limit_order",
      "cancel_order",
      "buy",
      "sell",
      "trade",
      "swap",
      "withdraw",
      "transfer",
      "open_position",
    ])
      expect(names).not.toContain(real);
    // Every name that talks of an order says "paper".
    for (const name of names.filter((n) => /order/.test(n)))
      expect(name).toStartWith("paper_");
    expect(names).toContain(PAPER_ORDER_TOOL);
    expect(names).toContain(MARKET_SNAPSHOT_TOOL);
  });

  test("the tools' code takes no gate and imports nothing of approvals, an exchange key or a signer", () => {
    const source = readFileSync(
      join(import.meta.dir, "../src/freeduet/dax-tools.ts"),
      "utf8",
    );
    const imports = [...source.matchAll(/from "([^"]+)"/g)].map(
      (m) => m[1] ?? "",
    );
    for (const path of imports) {
      expect(path).not.toMatch(
        /approvals|computer\/gateway|vault|secret|credential/,
      );
    }
    expect(source).not.toMatch(
      /approvalGate|\.gate\(|signRequest|HMAC|apiKey|X-MBX-APIKEY/i,
    );
    const market = readFileSync(
      join(import.meta.dir, "../src/freeduet/dax-market.ts"),
      "utf8",
    );
    expect(market).not.toMatch(
      /api\/v3\/order|apiKey|X-MBX-APIKEY|signature=/i,
    );
  });

  test("the allowlist is spot, quoted in USDT, and short", () => {
    expect(PAPER_ALLOWLIST.length).toBeLessThanOrEqual(8);
    for (const id of PAPER_ALLOWLIST) expect(id).toMatch(/^[A-Z]+USDT$/);
    expect(PAPER_ALLOWLIST).toContain("BTCUSDT");
    expect(PAPER_ALLOWLIST).toContain("ETHUSDT");
  });
});
