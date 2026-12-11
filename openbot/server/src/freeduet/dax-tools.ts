/**
 * Dax's three tools: prices, a simulated order and the paper portfolio
 * (docs/design/dax-markets.md section 4, docs/M1_PLAN.md D309).
 *
 * BUILT LIKE `offer_file` (member-files.ts): a factory the server calls for one person and one member
 * (`loadToolsForActor`). It returns the tools to ONE member, Dax (`DAX_MEMBER_ID`), and an empty list to
 * everybody else, so no other member can hold or call them.
 *
 * PAPER ONLY. `paper_order` writes one row to FreeDuet's own table (`paper_ledger`) and nothing else: no
 * exchange, no account, no money. There is NO real order tool and no way to reach one from here: this
 * file has no exchange key, no signed request, no order endpoint. The market source is a public read.
 *
 * IT ASKS FOR NOTHING, BY CONSTRUCTION (design Q1). A server tool reaches the approval gate only when its
 * own code calls the gate; this file imports no approval code and takes no gate, so a call here never
 * opens a card, in the person's turn or in a routine. That is right for a write that touches only a
 * simulated ledger. A real order tool (phase 4, never built here) must call the gate itself.
 *
 * THE LIMITS ARE CODE (`dax-paper.ts`): the allowlist, no leverage, no short sale, the size limits, the
 * cash. The prompt says them too, but a prompt is not what stops an order.
 *
 * WHAT THE FILL IS. The decision is the moment the call reached the server. The fill price is the first
 * price the SERVER read after that moment, moved by the slippage, plus the taker fee. A price the member
 * names is stored as what it said it had seen, and is never used for the fill.
 */
import { randomUUID } from "node:crypto";
import type { GrantedTool } from "@openbot/toolkit/granted-tool";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { AuditInitiator } from "../audit";
import type { Database } from "../db/client";
import { paperLedger } from "../db/schema";
import { REFUSAL_MARKER } from "../plugins/tools";
import { CANDLE_INTERVALS, CANDLES_MAX, type MarketSource } from "./dax-market";
import {
  bookOf,
  checkLimits,
  checkOrder,
  DAX_MEMBER_ID,
  DECISION_NOTE_MAX,
  equityCurve,
  type FilledRow,
  fillOrder,
  INPUT_FIELD_MAX,
  INPUTS_MAX,
  normalizeInstrument,
  numbersOf,
  PAPER_ALLOWLIST,
  PAPER_LIMITS,
  PAPER_START_CASH,
  type Side,
  SLIPPAGE_RATE,
  TAKER_FEE_RATE,
} from "./dax-paper";

export const MARKET_SNAPSHOT_TOOL = "market_snapshot";
export const PAPER_ORDER_TOOL = "paper_order";
export const PAPER_PORTFOLIO_TOOL = "paper_portfolio";
/** Every tool this file offers, and the only ones Dax holds from the server. */
export const DAX_TOOLS: readonly string[] = [
  MARKET_SNAPSHOT_TOOL,
  PAPER_ORDER_TOOL,
  PAPER_PORTFOLIO_TOOL,
];

const DAY_MS = 24 * 60 * 60 * 1000;

const NOT_KNOWN =
  "The server does not know which model and engine answered this turn (the engine router chooses them outside the server), so none is recorded.";

export type DaxDependencies = {
  database: Pick<Database, "select" | "insert" | "transaction">;
  market: MarketSource;
  now?: () => Date;
  /** The model and engine that answered the run, when the server knows them. It does not today. */
  answeredBy?: (input: {
    ownerUserId: string;
    initiator: AuditInitiator;
  }) => { model: string | null; engine: string | null } | null;
};

const REFUSED_ARGUMENTS = `${REFUSAL_MARKER} Check the arguments. paper_order takes the instrument (for example BTCUSDT), the side (buy or sell), the quantity of the coin, and your decision_note. It is spot only, with no leverage and no short selling. Nothing was filled; the refusal is in the log.`;

const inputLine = z
  .object({
    what: z.string().trim().min(1).max(INPUT_FIELD_MAX),
    value: z.string().trim().max(INPUT_FIELD_MAX),
    as_of: z.string().trim().max(INPUT_FIELD_MAX),
  })
  .strict();

const orderParameters = z
  .object({
    instrument: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .describe(`One of: ${PAPER_ALLOWLIST.join(", ")}.`),
    side: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .describe(
        'Either "buy" or "sell". You may sell only what the paper ledger holds.',
      ),
    quantity: z
      .number()
      .describe(
        "How much of the coin (not an amount of money), for example 0.01 for BTCUSDT.",
      ),
    leverage: z
      .unknown()
      .optional()
      .describe("Leave it out. Any leverage is refused."),
    decision_note: z
      .string()
      .trim()
      .min(1)
      .max(DECISION_NOTE_MAX)
      .describe(
        "Your decision in a few lines: the bull case, the bear case, why this size, and the exit.",
      ),
    inputs: z
      .array(inputLine)
      .max(INPUTS_MAX)
      .optional()
      .describe(
        "What you read before deciding, one line each: what, its value and the time it was read (as_of), as market_snapshot gave them.",
      ),
  })
  .strict();

const snapshotParameters = z
  .object({
    instruments: z
      .array(z.string().trim().min(1).max(40))
      .min(1)
      .max(PAPER_ALLOWLIST.length)
      .describe(`Instruments from: ${PAPER_ALLOWLIST.join(", ")}.`),
    interval: z
      .enum(CANDLE_INTERVALS)
      .optional()
      .describe("Candle size. Leave it out for prices only."),
    candles: z
      .number()
      .int()
      .min(1)
      .max(CANDLES_MAX)
      .optional()
      .describe(
        `How many recent candles per instrument (at most ${CANDLES_MAX}).`,
      ),
  })
  .strict();

const portfolioParameters = z.object({}).strict();

type LedgerRow = typeof paperLedger.$inferSelect;

function filledRows(rows: readonly LedgerRow[]): FilledRow[] {
  return rows
    .filter((row) => row.status === "filled")
    .map((row) => ({
      instrument: row.instrument,
      side: row.side as Side,
      quantity: row.quantity,
      fillPrice: row.fillPrice ?? 0,
      notional: row.notional ?? 0,
      fee: row.fee ?? 0,
      at: row.decidedAt,
    }));
}

/** Round for the model to read: it has no use for twelve decimals. */
const round = (value: number, places = 8) => Number(value.toFixed(places));

export function daxTools(deps: DaxDependencies) {
  const now = deps.now ?? (() => new Date());

  const rowsFor = (
    executor: Pick<Database, "select">,
    ownerUserId: string,
  ): Promise<LedgerRow[]> =>
    executor
      .select()
      .from(paperLedger)
      .where(
        and(
          eq(paperLedger.ownerUserId, ownerUserId),
          eq(paperLedger.memberBotId, DAX_MEMBER_ID),
        ),
      )
      .orderBy(asc(paperLedger.decidedAt), asc(paperLedger.createdAt));

  return async ({
    ownerUserId,
    agentId,
    initiator,
  }: {
    ownerUserId: string;
    agentId: string;
    initiator: AuditInitiator;
  }): Promise<GrantedTool[]> => {
    if (agentId !== DAX_MEMBER_ID) return [];

    const marketSnapshot: GrantedTool = {
      name: MARKET_SNAPSHOT_TOOL,
      ref: `freeduet/${MARKET_SNAPSHOT_TOOL}`,
      description: [
        "Read the current price, and optionally recent candles, of allowlisted crypto spot instruments from a public market-data source. Each value comes with the time it was read.",
        `Allowlist: ${PAPER_ALLOWLIST.join(", ")}. Nothing else can be read or traded.`,
        "It is a read: it costs no money and asks for no approval. Quote the times it gives when you write a note, and say when a value is old.",
      ].join(" "),
      parameters: snapshotParameters,
      initiator,
      async execute(args) {
        const parsed = snapshotParameters.safeParse(args ?? {});
        if (!parsed.success)
          return `${REFUSAL_MARKER} market_snapshot takes instruments (a list from the allowlist), and optionally interval and candles.`;
        const wanted = [
          ...new Set(parsed.data.instruments.map(normalizeInstrument)),
        ];
        const outside = wanted.filter((id) => !PAPER_ALLOWLIST.includes(id));
        if (outside.length > 0)
          return `${REFUSAL_MARKER} ${outside.join(", ")} is not on the allowlist (${PAPER_ALLOWLIST.join(", ")}). Nothing was read.`;
        const results = [];
        for (const instrument of wanted) {
          try {
            const quote = await deps.market.quote(instrument);
            const candles = parsed.data.interval
              ? await deps.market.candles(
                  instrument,
                  parsed.data.interval,
                  parsed.data.candles ?? 24,
                )
              : undefined;
            results.push({
              instrument,
              price: quote.price,
              observed_at: quote.observedAt.toISOString(),
              ...(candles ? { interval: parsed.data.interval, candles } : {}),
            });
          } catch (error) {
            results.push({
              instrument,
              error:
                error instanceof Error && error.message
                  ? error.message
                  : "The market source could not be read.",
            });
          }
        }
        return JSON.stringify({
          source: "public market data (no key)",
          read_at: now().toISOString(),
          results,
          note: "Prices are as read at observed_at. A paper order is filled at the next price the server reads, not at these.",
        });
      },
    };

    const paperOrder: GrantedTool = {
      name: PAPER_ORDER_TOOL,
      ref: `freeduet/${PAPER_ORDER_TOOL}`,
      description: [
        "Record a SIMULATED order in the person's paper ledger. It is paper money only: nothing is sent to any exchange, no money moves, and it asks for no approval.",
        `The fill is at the next price the server reads after you call it, never at a price you name, with a slippage of ${SLIPPAGE_RATE * 100}% against you and a taker fee of ${TAKER_FEE_RATE * 100}%.`,
        `Spot only: one of ${PAPER_ALLOWLIST.join(", ")}; buy, or sell what the ledger holds; no leverage and no short selling. At most ${PAPER_LIMITS.maxOrderNotional} USDT per order, ${PAPER_LIMITS.maxPositionNotional} USDT in one coin, ${PAPER_LIMITS.maxOrdersPer24h} orders in 24 hours. A refused order is logged with its reason.`,
        "Give your decision_note (bull case, bear case, size, exit) and the inputs you read with their times. Holding is a decision too: when you decide to do nothing, do not call this tool, say so in your report.",
      ].join(" "),
      parameters: orderParameters,
      initiator,
      async execute(args) {
        const decidedAt = now();
        const answered = deps.answeredBy?.({ ownerUserId, initiator }) ?? null;
        const common = {
          ownerUserId,
          memberBotId: DAX_MEMBER_ID,
          decidedAt,
          model: answered?.model ?? null,
          engine: answered?.engine ?? null,
          answeredByNote: answered ? "" : NOT_KNOWN,
        };
        /*
         * A refusal is a row, inside the person's lock, and only while fewer than the cap of refused rows
         * are in the last 24 hours: a looping model cannot grow the table without bound. The refusal is
         * returned either way.
         */
        const refuseWith = async (
          reason: string,
          fields: {
            instrument: string;
            side: string;
            quantity: number;
            decisionNote: string;
            inputs: { lines: unknown[] };
          },
          observed?: { price: number; at: Date },
        ) => {
          await deps.database.transaction(async (transaction) => {
            await transaction.execute(
              sql`select pg_advisory_xact_lock(hashtext(${`dax:paper:${ownerUserId}`}))`,
            );
            const rows = await rowsFor(transaction, ownerUserId);
            const refused = rows.filter(
              (row) =>
                row.status === "refused" &&
                row.decidedAt.getTime() >= decidedAt.getTime() - DAY_MS,
            ).length;
            if (refused >= PAPER_LIMITS.maxRefusalRowsPer24h) return;
            await transaction.insert(paperLedger).values({
              id: randomUUID(),
              ...common,
              ...fields,
              status: "refused",
              refusal: reason,
              observedPrice: observed?.price ?? null,
              observedAt: observed?.at ?? null,
            });
          });
          return `${REFUSAL_MARKER} ${reason} Nothing was filled; this refusal is in the log.`;
        };

        const parsed = orderParameters.safeParse(args ?? {});
        if (!parsed.success) {
          let shown = "";
          try {
            shown = JSON.stringify(args ?? null).slice(0, 300);
          } catch {
            shown = "(not readable)";
          }
          await refuseWith("The arguments were not accepted.", {
            instrument: "(unreadable)",
            side: "(unreadable)",
            quantity: 0,
            decisionNote: shown,
            inputs: { lines: [] },
          });
          return REFUSED_ARGUMENTS;
        }
        const order = parsed.data;
        const instrument = normalizeInstrument(order.instrument);
        const side = order.side.trim().toLowerCase();
        const base = {
          instrument: instrument || order.instrument.slice(0, 40),
          side,
          quantity: order.quantity,
          decisionNote: order.decision_note,
          inputs: { lines: (order.inputs ?? []).slice(0, INPUTS_MAX) },
        };
        const refuse = (
          reason: string,
          observed?: { price: number; at: Date },
        ) => refuseWith(reason, base, observed);

        const early = checkOrder({
          instrument: order.instrument,
          side: order.side,
          quantity: order.quantity,
          leverage: order.leverage,
        });
        if (early) return refuse(early);

        // The next price observed after the decision: read by the server, now.
        let observed: Awaited<ReturnType<MarketSource["quote"]>>;
        try {
          observed = await deps.market.quote(instrument);
        } catch (error) {
          return `${REFUSAL_MARKER} ${error instanceof Error && error.message ? error.message : "The market source could not be read."} No price was observed after your decision, so nothing was filled and nothing was recorded. Try again in a moment.`;
        }
        if (observed.observedAt.getTime() < decidedAt.getTime())
          return `${REFUSAL_MARKER} The price read is older than the decision, so nothing was filled and nothing was recorded.`;

        const fill = fillOrder(side as Side, order.quantity, observed.price);
        const seen = { price: observed.price, at: observed.observedAt };
        const outcome = await deps.database.transaction(async (transaction) => {
          await transaction.execute(
            sql`select pg_advisory_xact_lock(hashtext(${`dax:paper:${ownerUserId}`}))`,
          );
          const rows = await rowsFor(transaction, ownerUserId);
          const inDay = rows.filter(
            (row) => row.decidedAt.getTime() >= decidedAt.getTime() - DAY_MS,
          );
          // The order cap counts filled orders; refused rows have their own cap.
          const recent = inDay.filter((row) => row.status === "filled").length;
          const refusal = checkLimits(
            side as Side,
            instrument,
            order.quantity,
            fill,
            bookOf(filledRows(rows)),
            recent,
          );
          if (refusal) {
            const refusedRows = inDay.filter(
              (row) => row.status === "refused",
            ).length;
            if (refusedRows < PAPER_LIMITS.maxRefusalRowsPer24h)
              await transaction.insert(paperLedger).values({
                id: randomUUID(),
                ...common,
                ...base,
                status: "refused",
                refusal,
                observedPrice: seen.price,
                observedAt: seen.at,
              });
            return { refusal } as const;
          }
          const id = randomUUID();
          await transaction.insert(paperLedger).values({
            id,
            ...common,
            ...base,
            status: "filled",
            observedPrice: fill.observedPrice,
            observedAt: seen.at,
            fillPrice: fill.fillPrice,
            slippageRate: fill.slippageRate,
            feeRate: fill.feeRate,
            fee: fill.fee,
            notional: fill.notional,
          });
          const book = bookOf([
            ...filledRows(rows),
            {
              instrument,
              side: side as Side,
              quantity: order.quantity,
              fillPrice: fill.fillPrice,
              notional: fill.notional,
              fee: fill.fee,
              at: decidedAt,
            },
          ]);
          return { id, book } as const;
        });
        if ("refusal" in outcome)
          return `${REFUSAL_MARKER} ${outcome.refusal} Nothing was filled; this refusal is in the log.`;
        return JSON.stringify({
          status: "filled (simulation)",
          id: outcome.id,
          instrument,
          side,
          quantity: order.quantity,
          decided_at: decidedAt.toISOString(),
          observed_price: round(fill.observedPrice),
          observed_at: seen.at.toISOString(),
          fill_price: round(fill.fillPrice),
          slippage_rate: fill.slippageRate,
          fee_rate: fill.feeRate,
          fee: round(fill.fee),
          notional: round(fill.notional),
          cash_after: round(outcome.book.cash, 2),
          note: "Simulated: no exchange was reached and no money moved. The fill used the price the server read after your decision, not a price you named.",
        });
      },
    };

    const paperPortfolio: GrantedTool = {
      name: PAPER_PORTFOLIO_TOOL,
      ref: `freeduet/${PAPER_PORTFOLIO_TOOL}`,
      description: [
        "Read the person's paper portfolio: cash, positions, the equity curve and the numbers phase 1 can compute (return, maximum drawdown, number of trades, fees paid), and the last decisions with their refusals.",
        "It is a read. The curve between fills is marked at each coin's last fill price, and its last point at the prices read just now when they could be read. Baselines, alpha and Sharpe are not computed yet: do not claim them.",
      ].join(" "),
      parameters: portfolioParameters,
      initiator,
      async execute(args) {
        if (!portfolioParameters.safeParse(args ?? {}).success)
          return `${REFUSAL_MARKER} paper_portfolio takes no arguments.`;
        const rows = await rowsFor(deps.database, ownerUserId);
        const fills = filledRows(rows);
        const book = bookOf(fills);
        const held = Object.entries(book.positions).filter(
          ([, units]) => Math.abs(units) > 1e-9,
        );
        const prices: Record<string, number> = {};
        let current: { at: Date; prices: Record<string, number> } | undefined;
        let priceNote = "";
        try {
          let at = now();
          for (const [instrument] of held) {
            const quote = await deps.market.quote(instrument);
            prices[instrument] = quote.price;
            at = quote.observedAt;
          }
          current = { at, prices };
        } catch (error) {
          priceNote = `Current prices could not be read (${error instanceof Error ? error.message : "unknown"}); holdings are valued at their last fill price.`;
        }
        const start = rows[0]?.decidedAt ?? now();
        const curve = equityCurve(fills, start, current);
        const numbers = numbersOf(book, curve);
        return JSON.stringify({
          paper: true,
          start_cash: PAPER_START_CASH,
          cash: round(book.cash, 2),
          positions: held.map(([instrument, units]) => ({
            instrument,
            quantity: round(units),
            ...(prices[instrument] !== undefined
              ? { last_price: prices[instrument] }
              : {}),
          })),
          numbers: {
            equity: round(numbers.equity, 2),
            return_percent: round(numbers.returnFraction * 100, 2),
            max_drawdown_percent: round(numbers.maxDrawdownFraction * 100, 2),
            trades: numbers.trades,
            fees_paid: round(numbers.feesPaid, 2),
          },
          equity_curve: curve.map((point) => ({
            at: point.at,
            kind: point.kind,
            equity: round(point.equity, 2),
          })),
          recent_decisions: rows.slice(-10).map((row) => ({
            at: row.decidedAt.toISOString(),
            status: row.status,
            instrument: row.instrument,
            side: row.side,
            quantity: row.quantity,
            fill_price: row.fillPrice,
            refusal: row.refusal,
          })),
          limits: PAPER_LIMITS,
          note: [
            "Phase 1: no baselines (cash, buy-and-hold, equal weight, trend) yet, so this return says nothing about whether Dax beats the boring rules. A few trades are noise, not a result.",
            priceNote,
          ]
            .filter(Boolean)
            .join(" "),
        });
      },
    };

    return [marketSnapshot, paperOrder, paperPortfolio];
  };
}
