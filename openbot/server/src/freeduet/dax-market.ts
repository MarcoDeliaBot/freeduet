/**
 * Where Dax's prices come from (docs/design/dax-markets.md section 6, docs/M1_PLAN.md D309).
 *
 * A public market-data endpoint that needs no key and no account: Binance's "market data only" host
 * (`data-api.binance.vision`, docs: developers.binance.com, "Market Data Only" FAQ, read 8 December 2026).
 * FreeDuet's own paper ledger needs nothing from an exchange. What may be SHOWN in public from this
 * source is limited by its terms (design P6): phase 1 shows nothing in public.
 *
 * The fetcher is a parameter: tests hand in a fake and never reach the network.
 */

export type Quote = {
  instrument: string;
  price: number;
  /** When the server read the price (its own clock at the answer): the endpoint carries no time for a price. */
  observedAt: Date;
};

export type Candle = {
  /** The exchange's own open time of the candle. */
  openTime: string;
  closeTime: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type MarketSource = {
  quote(instrument: string): Promise<Quote>;
  candles(
    instrument: string,
    interval: CandleInterval,
    limit: number,
  ): Promise<Candle[]>;
};

export const CANDLE_INTERVALS = ["15m", "1h", "4h", "1d"] as const;
export type CandleInterval = (typeof CANDLE_INTERVALS)[number];

export const MARKET_BASE_URL = "https://data-api.binance.vision";
/** One read may not hold a turn for longer than this. */
export const MARKET_TIMEOUT_MS = 10_000;
export const CANDLES_MAX = 60;

/** The most bytes of one answer that are read: a quote is tiny and 60 candles are about 10 KB. */
export const MARKET_RESPONSE_MAX_BYTES = 262_144;

type Fetcher = (
  url: string,
  init?: { signal?: AbortSignal; redirect?: "error" },
) => Promise<{
  ok: boolean;
  status: number;
  /** The answer's text, never longer than MARKET_RESPONSE_MAX_BYTES (longer is an error). */
  text(): Promise<string>;
}>;

/**
 * The real fetcher: a redirect is an error, and the body is read only up to the cap (a longer answer is
 * refused as it is read, not after it is all in memory).
 */
export function boundedFetcher(
  fetchImpl: (
    url: string,
    init?: { signal?: AbortSignal; redirect?: "error" },
  ) => Promise<Response>,
): Fetcher {
  return async (url, init) => {
    const response = await fetchImpl(url, { ...init, redirect: "error" });
    return {
      ok: response.ok,
      status: response.status,
      async text() {
        const reader = response.body?.getReader();
        if (!reader) return "";
        const chunks: Uint8Array[] = [];
        let total = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > MARKET_RESPONSE_MAX_BYTES) {
            await reader.cancel().catch(() => undefined);
            throw new MarketReadError(
              "The market source answer was too large.",
            );
          }
          chunks.push(value);
        }
        return new TextDecoder().decode(Buffer.concat(chunks));
      },
    };
  };
}

export class MarketReadError extends Error {}

function numberOf(value: unknown, what: string): number {
  const parsed = typeof value === "string" ? Number(value) : value;
  if (typeof parsed !== "number" || !Number.isFinite(parsed))
    throw new MarketReadError(`The market source sent no usable ${what}.`);
  return parsed;
}

/** The public source, over an injected fetcher and clock. Instruments must already be on the allowlist. */
export function publicMarketSource(
  fetcher: Fetcher,
  now: () => Date = () => new Date(),
  baseUrl: string = MARKET_BASE_URL,
): MarketSource {
  async function get(path: string): Promise<unknown> {
    let answer: Awaited<ReturnType<Fetcher>>;
    try {
      answer = await fetcher(`${baseUrl}${path}`, {
        signal: AbortSignal.timeout(MARKET_TIMEOUT_MS),
        redirect: "error",
      });
    } catch {
      throw new MarketReadError("The market source could not be reached.");
    }
    if (!answer.ok)
      throw new MarketReadError(`The market source answered ${answer.status}.`);
    try {
      const text = await answer.text();
      if (text.length > MARKET_RESPONSE_MAX_BYTES)
        throw new MarketReadError("The market source answer was too large.");
      return JSON.parse(text);
    } catch (error) {
      if (error instanceof MarketReadError) throw error;
      throw new MarketReadError("The market source sent an unreadable answer.");
    }
  }

  return {
    async quote(instrument) {
      const body = (await get(
        `/api/v3/ticker/price?symbol=${encodeURIComponent(instrument)}`,
      )) as { price?: unknown };
      const price = numberOf(body?.price, "price");
      if (price <= 0)
        throw new MarketReadError("The market source sent no usable price.");
      return { instrument, price, observedAt: now() };
    },
    async candles(instrument, interval, limit) {
      const count = Math.max(1, Math.min(CANDLES_MAX, Math.floor(limit)));
      const body = await get(
        `/api/v3/klines?symbol=${encodeURIComponent(instrument)}&interval=${interval}&limit=${count}`,
      );
      if (!Array.isArray(body))
        throw new MarketReadError("The market source sent no candles.");
      return body.map((row: unknown[]) => ({
        openTime: new Date(numberOf(row[0], "open time")).toISOString(),
        closeTime: new Date(numberOf(row[6], "close time")).toISOString(),
        open: numberOf(row[1], "open"),
        high: numberOf(row[2], "high"),
        low: numberOf(row[3], "low"),
        close: numberOf(row[4], "close"),
        volume: numberOf(row[5], "volume"),
      }));
    },
  };
}
