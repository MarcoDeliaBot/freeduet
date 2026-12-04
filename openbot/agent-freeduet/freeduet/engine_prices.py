"""D287. What a paid turn cost: the tokens the provider returned times the price of that exact model.

THE RULE. A cost is never estimated from the length of a text, and never taken from a client's own estimate. It is worked out from
the usage the provider itself returned for each request (:class:`UsageMeter`, filled by the loopback hop, which sees every request
of a turn) times the price of the exact model at the exact provider, from a dated table in the repository (``paid_prices.json``:
each row has the public page it was copied from and the day it was read). A model with no row is refused before it runs
(:func:`price_row`, and ``engines.paid_gateway_gap``). When any request of a turn returned no usage, the turn's cost is unknown
(:meth:`UsageMeter.complete` is False), and the ledger holds the engine, as it always did for an unknown cost.

Nothing here reads a key, opens the network or logs a body.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from pathlib import Path
from threading import Lock
from collections.abc import Mapping
from typing import Any
from urllib.parse import urlsplit

from .engine_adapter import Usage

PRICES_FILE = Path(__file__).resolve().parent / "paid_prices.json"
MILLION = Decimal(1_000_000)
_MAX_TOKENS = 10**12


@dataclass(frozen=True)
class PriceRow:
    host: str
    model: str
    input: Decimal
    cached_input: Decimal
    cache_write: Decimal | None
    output: Decimal
    source: str
    read_on: str


def _decimal(value: Any) -> Decimal | None:
    if isinstance(value, bool) or not isinstance(value, (str, int)):
        return None
    try:
        number = Decimal(str(value))
    except InvalidOperation:
        return None
    return number if number.is_finite() and number >= 0 else None


_cache: dict[str, Any] = {}
_lock = Lock()


def load_table(path: Path | None = None) -> tuple[str, dict[tuple[str, str], PriceRow]]:
    """The currency and the rows by (host, model). A file that cannot be read, or a row that is not whole (a missing price, a source
    that is not an https address, a date that is not a date), gives NO row: an unreadable table prices nothing, so nothing runs."""
    target = path or PRICES_FILE
    key = str(target)
    with _lock:
        if key in _cache:
            return _cache[key]
        try:
            raw = json.loads(target.read_text(encoding="utf-8"))
            currency = str(raw["currency"]).strip().upper()
            rows: dict[tuple[str, str], PriceRow] = {}
            for item in raw["rows"]:
                prices = [_decimal(item.get(name)) for name in ("input", "cached_input", "output")]
                write = _decimal(item["cache_write"]) if item.get("cache_write") is not None else None
                source, read_on = item.get("source"), item.get("read_on")
                if (
                    None in prices
                    or (item.get("cache_write") is not None and write is None)
                    or not isinstance(item.get("host"), str)
                    or not isinstance(item.get("model"), str)
                    or not isinstance(source, str) or not source.startswith("https://")
                    or not isinstance(read_on, str) or len(read_on) != 10 or read_on[4] != "-" or read_on[7] != "-"
                ):
                    continue
                row = PriceRow(item["host"].lower(), item["model"], prices[0], prices[1], write, prices[2], source, read_on)
                rows[(row.host, row.model)] = row
            result = (currency, rows)
        except (OSError, ValueError, KeyError, TypeError, AttributeError):
            result = ("", {})
        _cache[key] = result
        return result


def forget() -> None:
    """For tests: read the file again."""
    with _lock:
        _cache.clear()


def table_currency() -> str:
    return load_table()[0]


def host_of(base_url: str | None) -> str:
    try:
        return (urlsplit(base_url or "").hostname or "").lower().rstrip(".")
    except ValueError:
        return ""


def price_row(base_url: str | None, model: str | None, path: Path | None = None) -> PriceRow | None:
    """The row for this exact model at this exact host, or None. No pattern, no prefix, no nearest model."""
    if not model:
        return None
    return load_table(path)[1].get((host_of(base_url), model))


#: D287 review. Providers whose current chat models refuse `max_tokens` and take its documented replacement `max_completion_tokens`
#: (OpenAI's reasoning models answer 400 to `max_tokens`; xAI lists the same replacement). Everything else keeps `max_tokens`.
#: D304: Moonshot's K3 (always reasoning, `max_completion_tokens` defaults to 131072) is on the list: its guide names no other limit field, so a
#: request that sent `max_tokens` could be answered with up to 131072 output tokens before the cap saw them.
MOONSHOT_HOST = "api.moonshot.ai"
_COMPLETION_LIMIT_HOSTS = frozenset({"api.openai.com", "api.x.ai", MOONSHOT_HOST})


def limit_field(base_url: str | None) -> str:
    """The name of the output-limit field in a Chat Completions request to this provider."""
    return "max_completion_tokens" if host_of(base_url) in _COMPLETION_LIMIT_HOSTS else "max_tokens"


def cache_counts(usage: Any, base_url: str | None) -> tuple[Any, Any]:
    """D304. (cache read, cache write) of one request's OpenAI-format `usage`. The read is `prompt_tokens_details.cached_tokens`. The
    write is returned ONLY for a host whose page names the field (Moonshot: `prompt_tokens_details.cache_write_tokens`); for any other
    host it is None, which the meter counts as "split unknown" and bills at the dearer of the input and the cache-write price."""
    details = usage.get("prompt_tokens_details") if isinstance(usage, Mapping) else None
    details = details if isinstance(details, Mapping) else {}
    read = details.get("cached_tokens") or 0
    host = host_of(base_url)
    if host == "api.anthropic.com":
        return read, 0  # Anthropic's OpenAI-compatibility layer has no prompt caching (its page), and the bridge drops cache_control: no writes
    return read, (details.get("cache_write_tokens") if host == MOONSHOT_HOST else None)


def priced_hosts(path: Path | None = None) -> frozenset[str]:
    return frozenset(host for host, _model in load_table(path)[1])


class UsageMeter:
    """What the provider returned for the requests of ONE turn, added up. Filled by the hop, read once when the turn ends.

    `input` counts every token the model was given, cached ones included (the same meaning as ``engine_adapter.Usage``).
    A request that the provider answered with success and that returned no usage at all makes the total incomplete: the
    provider billed something that FreeDuet cannot count, so the cost of the turn is unknown, never zero."""

    def __init__(self) -> None:
        self.input = self.cache_read = self.cache_write = self.output = 0
        self.requests = 0
        self.unmetered = 0
        self.unsplit = 0  # D304: input tokens of requests whose cache-write share is not reported: billed at max(input, cache_write)
        self.bounded = 0  # requests counted at a conservative bound, because the provider returned no usage for them

    @staticmethod
    def _count(value: Any) -> int | None:
        return value if isinstance(value, int) and not isinstance(value, bool) and 0 <= value <= _MAX_TOKENS else None

    def add(self, input_total: Any, output: Any, cache_read: Any = 0, cache_write: Any = 0, *, split_known: bool = True) -> None:
        """One request's usage. `input_total` includes the cached tokens. Anything that is not a count makes the request unmetered.
        With `split_known` False (D304: the provider does not say how many tokens it wrote to its cache) `cache_write` is ignored and
        every input token that is not a cache read is billed at the dearer of the input and the cache-write price, never too low."""
        given, wrote = self._count(input_total), self._count(output)
        read = self._count(cache_read if cache_read is not None else 0)
        write = self._count(cache_write if cache_write is not None else 0) if split_known else 0
        self.requests += 1
        if given is None or wrote is None or read is None or write is None or read + write > given:
            self.unmetered += 1
            return
        self.input += given
        self.output += wrote
        self.cache_read += read
        self.cache_write += write
        if not split_known:
            self.unsplit += given - read

    def unknown(self, bound: tuple[int, int] | None = None) -> None:
        """A request the provider accepted and returned no usage for (or whose answer broke off before it, or that timed out after it
        was sent). With a `bound` (D287 review: the request's prompt size in bytes, which is never fewer than its tokens, and its
        `max_tokens`) the request is counted at the most it could have cost: the whole prompt at the plain input price and every
        output token the request allowed, so the turn's cost is a figure that is never too low and nothing locks for a month. With no
        bound (no `max_tokens` was sent) nothing can be said and the cost is unknown."""
        if bound is not None and bound[0] >= 0 and bound[1] > 0:
            self.requests += 1
            self.bounded += 1
            self.input += min(bound[0], _MAX_TOKENS)
            self.unsplit += min(bound[0], _MAX_TOKENS)  # D304: nothing is known of the split, so the worst price applies
            self.output += min(bound[1], _MAX_TOKENS)
            return
        self.requests += 1
        self.unmetered += 1

    @property
    def complete(self) -> bool:
        return self.unmetered == 0


def _safe_input(row: PriceRow) -> Decimal:
    """D304. The price of an input token that may have been written to the cache: the dearer of the plain input price and the cache-write
    price (on OpenAI's long-context tier the 30m write is dearer than input). A row with no cache-write price gives the input price."""
    return max(row.input, row.cache_write) if row.cache_write is not None else row.input


def turn_cost(row: PriceRow | None, meter: UsageMeter) -> Decimal | None:
    """The cost of the turn in the table's currency, or None when it cannot be told: no row, a request without usage, or cache-write
    tokens at a provider whose row lists no price for them. A turn that made no request that reached the provider costs 0."""
    if row is None or not meter.complete:
        return None
    if meter.cache_write and row.cache_write is None:
        return None
    plain = meter.input - meter.cache_read - meter.cache_write - meter.unsplit
    total = (
        plain * row.input
        + meter.unsplit * _safe_input(row)
        + meter.cache_read * row.cached_input
        + meter.cache_write * (row.cache_write or Decimal(0))
        + meter.output * row.output
    ) / MILLION
    return total


def running_cost(row: PriceRow | None, meter: UsageMeter) -> Decimal:
    """What the turn has cost so far, for the mid-turn guard: every request counted so far, at its price, never too low. A request
    with no usage is not in the figure (its bound, when there is one, is); cache-write tokens with no price are taken at the plain
    input price. With no row there is nothing to price, and no request can have been sent."""
    if row is None:
        return Decimal(0)
    plain = meter.input - meter.cache_read - meter.cache_write - meter.unsplit
    return (
        plain * row.input
        + meter.unsplit * _safe_input(row)
        + meter.cache_read * row.cached_input
        + meter.cache_write * (row.cache_write if row.cache_write is not None else row.input)
        + meter.output * row.output
    ) / MILLION


def bound_of(body: bytes | str, max_tokens: Any) -> tuple[int, int] | None:
    """The most one request can have cost, as (prompt units, output tokens): the size of what was sent in bytes (a token is never
    fewer than one byte) and the `max_tokens` it carried. None when it carried no usable `max_tokens`."""
    if isinstance(max_tokens, bool) or not isinstance(max_tokens, int) or max_tokens <= 0:
        return None
    return len(body if isinstance(body, bytes) else body.encode("utf-8")), max_tokens


class AnthropicUsageReader:
    """Reads the usage out of one Messages answer as its bytes pass (the hop never changes them): the `message_start` event
    (input, cache read, cache write, a first output count) and the last `message_delta` (the output count so far), or the
    `usage` of a plain JSON answer. Anthropic-format `input_tokens` EXCLUDES the cache counts, so they are added back here: the
    meter's input includes the cached tokens. Call :meth:`finish` once the answer is over."""

    LIMIT = 8 * 1024 * 1024  # a plain answer or an unfinished line longer than this is not read

    def __init__(self) -> None:
        self._buffer = b""
        self._whole = bytearray()
        self._streaming = False
        self._start: dict[str, Any] | None = None
        self._output: Any = None

    def feed(self, chunk: bytes) -> None:
        if not chunk:
            return
        if len(self._whole) < self.LIMIT:
            self._whole.extend(chunk)
        self._buffer += chunk
        while b"\n" in self._buffer:
            line, self._buffer = self._buffer.split(b"\n", 1)
            self._line(line.strip())
        if len(self._buffer) > self.LIMIT:
            self._buffer = b""

    def _line(self, line: bytes) -> None:
        if not line.startswith(b"data:"):
            return
        try:
            event = json.loads(line[5:].strip())
        except ValueError:
            return
        if not isinstance(event, dict):
            return
        self._streaming = True
        if event.get("type") == "message_start":
            message = event.get("message")
            usage = message.get("usage") if isinstance(message, dict) else None
            if isinstance(usage, dict):
                self._start = usage
                self._output = usage.get("output_tokens")
        elif event.get("type") == "message_delta":
            usage = event.get("usage")
            if isinstance(usage, dict) and usage.get("output_tokens") is not None:
                self._output = usage["output_tokens"]

    def finish(self, meter: UsageMeter, bound: tuple[int, int] | None = None) -> None:
        """Add this answer's usage to the meter, or count the request at its `bound` (unmetered when there is none) when the answer said none."""
        if self._buffer.strip():
            self._line(self._buffer.strip())
        usage = self._start
        output = self._output
        if not self._streaming:
            try:
                body = json.loads(bytes(self._whole))
            except ValueError:
                body = None
            usage = body.get("usage") if isinstance(body, dict) and isinstance(body.get("usage"), dict) else None
            output = usage.get("output_tokens") if usage else None
        if not isinstance(usage, dict):
            meter.unknown(bound)
            return
        counts = [usage.get(name) for name in ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")]
        read, write = (0 if value is None else value for value in counts[1:])
        plain = counts[0]
        if not all(isinstance(v, int) and not isinstance(v, bool) for v in (plain, read, write)):
            meter.unknown(bound)
            return
        meter.add(plain + read + write, output, read, write)


def paid_usage(meter: UsageMeter, base_url: str | None, model: str | None, settles: Any = None) -> Usage | None:
    """D287. What a paid turn reports to the spend ledger: the tokens the provider returned and the cost worked out from them with the
    price of this exact model (None, so "cost unknown", when there is no row or a request returned no usage). None when no request
    reached the provider with success: nothing was billed, so there is no turn to count."""
    if meter.requests == 0:
        return None
    cost = turn_cost(price_row(base_url, model), meter)
    return Usage(
        input_tokens=meter.input, output_tokens=meter.output, cost=cost, currency=table_currency() if cost is not None else None,
        cache_read_tokens=meter.cache_read, cache_write_tokens=meter.cache_write, settles=settles,
    )
