/**
 * The rules of Dax's paper money (docs/design/dax-markets.md sections 3, 4 and 8, docs/M1_PLAN.md D309).
 *
 * PURE: no database, no network, no clock. Everything the tool decides is decided here, so a test can
 * pin it without a server. The limits live in this file and not in the member's prompt: a prompt asks,
 * this refuses.
 *
 * PAPER ONLY. Nothing here talks to an exchange account, and phase 1 has no real order tool at all.
 * Money is a number in the quote currency (USDT) in the person's own ledger table.
 */

/** The member these tools belong to: the id of his entry in `examples/freeduet/agents.yaml`. */
export const DAX_MEMBER_ID = "markets";

/**
 * The instruments Dax may hold, spot, quoted in USDT (design P3: BTC, ETH and a few large coins).
 * Anything else is refused by the tool, whatever the prompt says.
 */
export const PAPER_ALLOWLIST: readonly string[] = [
  "BTCUSDT",
  "ETHUSDT",
  "BNBUSDT",
  "SOLUSDT",
  "XRPUSDT",
];

/** What a new ledger starts with, in USDT. A round figure: the experiment's size, not the person's money. */
export const PAPER_START_CASH = 10_000;

/**
 * The taker fee of the lowest tier, as a fraction of the notional: 0.1%.
 * Source: Binance's public spot fee schedule, regular user (maker and taker both 0.1%), read on
 * 8 December 2026 [assumed: the page itself was not opened that day; recheck it before any season is
 * scored]. A higher fee than the lowest VIP tiers, so a result is never flattered by it.
 */
export const TAKER_FEE_RATE = 0.001;

/**
 * Slippage per fill, as a fraction of the observed price: 0.05%, against the order (a buy fills higher,
 * a sell lower). A fixed figure for four large coins at small size, set on 8 December 2026 [assumed: it
 * is a choice, not a measurement; the order book is not read in phase 1]. Phase 2 may replace it.
 */
export const SLIPPAGE_RATE = 0.0005;

/** The paper limits. Each one refuses an order in code (`checkOrder`, `checkLimits`). */
export const PAPER_LIMITS = {
  /** The largest single order, in USDT (10% of the starting cash). */
  maxOrderNotional: 1_000,
  /** The smallest single order, in USDT: below it the fee and the rounding are most of the order. */
  minOrderNotional: 10,
  /** The most one instrument may be worth after a buy, at the fill price, in USDT (30% of the starting cash). */
  maxPositionNotional: 3_000,
  /** The most filled orders in a rolling 24 hours: a cap on a runaway loop. */
  maxOrdersPer24h: 24,
  /** The most refused rows kept in 24 hours; past it a refusal is still returned, not stored. */
  maxRefusalRowsPer24h: 50,
} as const;

/** The longest words of a decision the ledger keeps. */
export const DECISION_NOTE_MAX = 2_000;
/** The most input lines one decision keeps, and the longest of each field. */
export const INPUTS_MAX = 12;
export const INPUT_FIELD_MAX = 120;

/** Letters and digits only, upper case: `btc/usdt`, `BTC-USDT` and `btcusdt` are the same instrument. */
export function normalizeInstrument(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export type Side = "buy" | "sell";

export type OrderRequest = {
  instrument: string;
  side: string;
  quantity: number;
  /** Whatever the member passed as leverage; anything other than absent or exactly 1 is refused. */
  leverage?: unknown;
};

/** A figure that is a real, finite, positive number. */
function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * The refusals that need no price: the instrument, leverage, the side and the size as a number.
 * Null when none applies. Each sentence is what the member reads, so it says what to do instead.
 */
export function checkOrder(order: OrderRequest): string | null {
  const instrument = normalizeInstrument(order.instrument);
  if (!PAPER_ALLOWLIST.includes(instrument))
    return `${order.instrument || "(none)"} is not on the allowlist. Dax trades paper only on: ${PAPER_ALLOWLIST.join(", ")}.`;
  if (
    order.leverage !== undefined &&
    order.leverage !== null &&
    order.leverage !== 1
  )
    return "Leverage is never allowed: paper orders are spot, one times, with no borrowed money.";
  const side = String(order.side).trim().toLowerCase();
  if (side !== "buy" && side !== "sell")
    return `The side must be "buy" or "sell". "${String(order.side).slice(0, 40)}" is refused: there is no short selling, no futures and no margin, only buying an allowlisted coin and selling what the paper ledger holds.`;
  if (!positive(order.quantity))
    return "The quantity must be a positive number of the coin (not an amount of money).";
  return null;
}

export type Fill = {
  observedPrice: number;
  fillPrice: number;
  slippageRate: number;
  feeRate: number;
  notional: number;
  fee: number;
};

/**
 * The simulated fill: at the price the server observed AFTER the decision (never a price the member
 * named), moved against the order by the slippage, with the taker fee on the notional.
 */
export function fillOrder(
  side: Side,
  quantity: number,
  observedPrice: number,
): Fill {
  const fillPrice =
    side === "buy"
      ? observedPrice * (1 + SLIPPAGE_RATE)
      : observedPrice * (1 - SLIPPAGE_RATE);
  const notional = quantity * fillPrice;
  return {
    observedPrice,
    fillPrice,
    slippageRate: SLIPPAGE_RATE,
    feeRate: TAKER_FEE_RATE,
    notional,
    fee: notional * TAKER_FEE_RATE,
  };
}

/** One filled row, as the portfolio reads it. */
export type FilledRow = {
  instrument: string;
  side: Side;
  quantity: number;
  fillPrice: number;
  notional: number;
  fee: number;
  at: Date;
};

export type Book = {
  cash: number;
  /** Units held per instrument. */
  positions: Record<string, number>;
  feesPaid: number;
  trades: number;
};

/** Cash and positions after a list of fills, oldest first. */
export function bookOf(fills: readonly FilledRow[]): Book {
  const book: Book = {
    cash: PAPER_START_CASH,
    positions: {},
    feesPaid: 0,
    trades: 0,
  };
  for (const fill of fills) {
    if (fill.side === "buy") {
      book.cash -= fill.notional + fill.fee;
      book.positions[fill.instrument] =
        (book.positions[fill.instrument] ?? 0) + fill.quantity;
    } else {
      book.cash += fill.notional - fill.fee;
      book.positions[fill.instrument] =
        (book.positions[fill.instrument] ?? 0) - fill.quantity;
    }
    book.feesPaid += fill.fee;
    book.trades += 1;
  }
  return book;
}

/** A tiny amount of rounding noise is not a short sale. */
const EPSILON = 1e-9;

/**
 * The refusals that need the price and the book: the size limits, the cash, no short sale.
 * `ordersLast24h` counts the filled orders of the last 24 hours.
 */
export function checkLimits(
  side: Side,
  instrument: string,
  quantity: number,
  fill: Fill,
  book: Book,
  ordersLast24h: number,
): string | null {
  if (ordersLast24h >= PAPER_LIMITS.maxOrdersPer24h)
    return `At most ${PAPER_LIMITS.maxOrdersPer24h} orders in 24 hours. Wait, and decide with what you have.`;
  const held = book.positions[instrument] ?? 0;
  // The short sale comes first: it is the more telling refusal when an order is both too big and short.
  if (side === "sell" && quantity > held + EPSILON)
    return `That is a short sale: the ledger holds ${held} ${instrument} and the order sells ${quantity}. Short selling is never allowed; sell at most what is held.`;
  if (fill.notional > PAPER_LIMITS.maxOrderNotional)
    return `The order is worth about ${fill.notional.toFixed(2)} USDT; the paper limit is ${PAPER_LIMITS.maxOrderNotional} USDT per order. Ask for a smaller quantity.`;
  // A sale that closes the whole position is never held back by the minimum: dust must be closable.
  const closesPosition =
    side === "sell" && held > EPSILON && Math.abs(quantity - held) <= EPSILON;
  if (fill.notional < PAPER_LIMITS.minOrderNotional && !closesPosition)
    return `The order is worth about ${fill.notional.toFixed(2)} USDT; the smallest paper order is ${PAPER_LIMITS.minOrderNotional} USDT.`;
  if (side === "sell") return null;
  if (fill.notional + fill.fee > book.cash + EPSILON)
    return `Not enough paper cash: ${book.cash.toFixed(2)} USDT is left and the order needs ${(fill.notional + fill.fee).toFixed(2)} USDT with the fee. Borrowing is never allowed.`;
  if ((held + quantity) * fill.fillPrice > PAPER_LIMITS.maxPositionNotional)
    return `That would leave ${instrument} worth more than ${PAPER_LIMITS.maxPositionNotional} USDT in the ledger, which is the paper limit for one coin.`;
  return null;
}

export type CurvePoint = {
  at: string;
  equity: number;
  /** "start", a fill, or "now" (marked at the prices read just now). */
  kind: "start" | "fill" | "now";
};

/**
 * The equity curve after each fill, oldest first. A fill's point values every holding at the LAST FILL
 * PRICE of that instrument, since no other price is known then (a coin not traded for a while is valued
 * at its last trade): the curve between fills is not a market curve, and the result says so. When
 * `current` prices are given, a last point "now" values holdings at them.
 */
export function equityCurve(
  fills: readonly FilledRow[],
  startedAt: Date,
  current?: { at: Date; prices: Record<string, number> } | undefined,
): CurvePoint[] {
  const curve: CurvePoint[] = [
    {
      at: startedAt.toISOString(),
      equity: PAPER_START_CASH,
      kind: "start",
    },
  ];
  const lastPrice: Record<string, number> = {};
  const seen: FilledRow[] = [];
  for (const fill of fills) {
    seen.push(fill);
    lastPrice[fill.instrument] = fill.fillPrice;
    const book = bookOf(seen);
    let equity = book.cash;
    for (const [instrument, units] of Object.entries(book.positions))
      equity += units * (lastPrice[instrument] ?? 0);
    curve.push({ at: fill.at.toISOString(), equity, kind: "fill" });
  }
  if (current) {
    const book = bookOf(fills);
    let equity = book.cash;
    for (const [instrument, units] of Object.entries(book.positions)) {
      if (Math.abs(units) < EPSILON) continue;
      const price = current.prices[instrument] ?? lastPrice[instrument];
      if (price === undefined) return curve;
      equity += units * price;
    }
    curve.push({ at: current.at.toISOString(), equity, kind: "now" });
  }
  return curve;
}

/** The largest fall from a peak to a later trough, as a fraction of the peak (0.1 is a 10% drawdown). */
export function maxDrawdown(curve: readonly CurvePoint[]): number {
  let peak = Number.NEGATIVE_INFINITY;
  let worst = 0;
  for (const point of curve) {
    if (point.equity > peak) peak = point.equity;
    if (peak > 0) worst = Math.max(worst, (peak - point.equity) / peak);
  }
  return worst;
}

export type Numbers = {
  startCash: number;
  cash: number;
  equity: number;
  /** (equity - start) / start. Gross of nothing: the fees and the slippage are already in the fills. */
  returnFraction: number;
  maxDrawdownFraction: number;
  trades: number;
  feesPaid: number;
};

/** The numbers of design section 8 that phase 1 can compute. Baselines, alpha, Sharpe and the rest are phase 2. */
export function numbersOf(book: Book, curve: readonly CurvePoint[]): Numbers {
  const equity = curve[curve.length - 1]?.equity ?? PAPER_START_CASH;
  return {
    startCash: PAPER_START_CASH,
    cash: book.cash,
    equity,
    returnFraction: (equity - PAPER_START_CASH) / PAPER_START_CASH,
    maxDrawdownFraction: maxDrawdown(curve),
    trades: book.trades,
    feesPaid: book.feesPaid,
  };
}
