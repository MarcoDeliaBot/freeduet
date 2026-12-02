"""D287 (review fixes). The money of turns that are still running, so a cap is a limit DURING a turn and not only before it.

A member's turn is a loop of many requests. The ledger writes a turn down when it ends, so a check made only before the turn would let
every turn that started under the cap run on, and several at once. This module keeps one in-process list of the turns of paid engines
that are running (and of those that have ended and are not yet written down in the ledger, so there is no gap between the two). Their
running cost is what the ledger's verdict adds to what is recorded (:meth:`ledger.Ledger.hold`), and the loopback hop asks
:func:`stop_reason` before each upstream request of a paid turn.

THE BOUND THAT IS GUARANTEED. A request is refused once recorded spend + the running cost of every turn in flight, this one included,
has reached the daily or the monthly cap. A request that was already sent cannot be taken back, and its cost is known only when the
provider answers, so each turn in flight can pass a cap by at most the cost of ONE request: the one in flight when the cap was
crossed. Two turns at once can therefore pass it together by at most two requests, N turns by N. A request is bounded by its model's
context and `max_tokens`. Nothing here estimates from text: a figure is a count the provider returned, or the request's own bound.
"""

from __future__ import annotations

import threading
import time
from decimal import Decimal
from typing import Any

from .engine_prices import PriceRow, UsageMeter, price_row, running_cost

#: An ended turn the ledger never wrote down (it was not recorded at all) must not hold the engine for ever: it leaves after this.
PENDING_SECONDS = 300.0

_lock = threading.Lock()
_entries: list[Entry] = []


class Entry:
    """One turn of a paid engine, from its first request to the moment the ledger has it."""

    def __init__(self, meter: UsageMeter, row: PriceRow | None) -> None:
        self.meter = meter
        self.row = row
        self.ended_at: float | None = None

    def cost(self) -> Decimal:
        return running_cost(self.row, self.meter)


def track(meter: UsageMeter, base_url: str | None, model: str | None) -> Entry:
    """A paid turn starts. Call :func:`ended` when it is over and give the entry to the usage it reports, so the ledger settles it."""
    entry = Entry(meter, price_row(base_url, model))
    with _lock:
        _entries.append(entry)
    return entry


def ended(entry: Entry | None) -> None:
    """The turn is over: it stays counted until the ledger writes its cost down (:func:`settle`) or :data:`PENDING_SECONDS` pass."""
    if entry is not None:
        entry.ended_at = time.monotonic()


def settle(entry: Any) -> None:
    """The ledger has written this turn's cost down: it is no longer in flight (a figure is never counted twice)."""
    with _lock:
        if entry in _entries:
            _entries.remove(entry)


def in_flight() -> Decimal:
    """What the turns that are running, or ended and not yet written down, have cost so far."""
    now = time.monotonic()
    total = Decimal(0)
    with _lock:
        _entries[:] = [e for e in _entries if e.ended_at is None or now - e.ended_at < PENDING_SECONDS]
        for entry in _entries:
            total += entry.cost()
    return total


def stop_reason(ledger: Any, limits: Any, label: str) -> str | None:
    """The sentence that ends a paid turn before its next request, or None. Recorded spend plus everything in flight, against both caps;
    a ledger that cannot tell is a stop as well (the same verdict as before a turn)."""
    hold = ledger.hold(limits)
    return hold.sentence(label) if hold is not None else None
