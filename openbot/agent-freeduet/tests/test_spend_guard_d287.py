"""D287 review: the cap is a limit DURING a turn, not only before it.

A member's turn is a tool loop of many requests. The hop asks the guard before each upstream request of a paid turn: recorded spend plus the
running spend of every turn in flight (this one included) against both caps. The bound that is guaranteed: each turn in flight can pass a cap by
at most ONE request (the one already sent when the cap was crossed). Real here: the hop, its meter, the price table (a file of this test's own),
the ledger and its file, the in-flight list. Made up: the provider (a fake on 127.0.0.1) and its numbers. No real provider, key or address.
"""

from __future__ import annotations

import asyncio
import json
from decimal import Decimal

import httpx
import pytest

from freeduet import engine_prices, spend_guard
from freeduet.engine_adapter import Usage
from freeduet.engine_prices import UsageMeter, paid_usage
from freeduet.ledger import Ledger, Limits
from freeduet.system_role_proxy import SystemRoleProxy
from test_openai_format import CLI_HEADERS, Upstream, chunk, messages_request

#: One request below costs (100_000 * 1 + 100_000 * 2) / 1e6 = 0.30 USD.
STEP = Decimal("0.3")
NUMBERS = {"prompt_tokens": 100_000, "completion_tokens": 100_000, "total_tokens": 200_000}


def answer():
    return (200, [chunk({"role": "assistant", "content": "Hi"}), chunk({}, "stop", NUMBERS), "data: [DONE]\n\n"])


@pytest.fixture(autouse=True)
def table(tmp_path, monkeypatch):
    file = tmp_path / "prices.json"
    file.write_text(json.dumps({"currency": "USD", "rows": [{
        "host": "127.0.0.1", "model": "m1", "input": "1", "cached_input": "0.5", "cache_write": None, "output": "2",
        "source": "https://prices.example.test/page", "read_on": "2026-12-02"}]}))
    monkeypatch.setattr(engine_prices, "PRICES_FILE", file)
    engine_prices.forget()
    spend_guard._entries.clear()
    yield
    spend_guard._entries.clear()
    engine_prices.forget()


def hop(up, meter, guard):
    return SystemRoleProxy(up.url, openai_format=True, pinned_model="m1", meter=meter, guard=guard)


async def loop_of_requests(proxy, count):
    """A tool loop: `count` requests, one after the other, as a member's turn makes them. Returns the status of each."""
    statuses = []
    async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
        for _ in range(count):
            response = await client.post(f"{proxy.url}/v1/messages?beta=true", json=messages_request(), headers=CLI_HEADERS)
            statuses.append(response.status_code)
    return statuses


def test_a_loop_that_would_cross_the_cap_is_stopped_before_the_request_that_crosses_it(tmp_path):
    ledger = Ledger(tmp_path / "l.json")
    limits = Limits("USD", Decimal(100), Decimal("1.0"))  # 0.30 a request: the 4th would start at 0.90 (< 1.0), the 5th at 1.20 (>= 1.0)

    async def go():
        meter = UsageMeter()
        entry = spend_guard.track(meter, up.url, "m1")
        async with hop(up, meter, lambda: spend_guard.stop_reason(ledger, limits, "gw")) as proxy:
            statuses = await loop_of_requests(proxy, 10)
            stopped = proxy.stopped
        return statuses, stopped, entry

    async def run():
        nonlocal up
        async with Upstream(*[answer() for _ in range(10)]) as up:
            result = await go()
            return result, len(up.requests)

    up = None
    (statuses, stopped, entry), reached = asyncio.run(run())
    assert reached == 4  # 0.30 * 4 = 1.20 >= 1.0: the fifth request was never sent. Without the guard all ten would be (3.00 USD).
    assert statuses[:4] == [200] * 4 and set(statuses[4:]) == {400}
    assert stopped is not None and "monthly limit" in stopped and "1.00 USD" in stopped
    assert entry.cost() == Decimal("1.2")
    # the overshoot is the one request that was already on its way when the cap was crossed: at most one request's cost
    assert Decimal("1.2") - Decimal("1.0") <= STEP


def test_two_turns_at_once_cannot_together_pass_the_cap_by_more_than_one_request_each(tmp_path):
    ledger = Ledger(tmp_path / "l.json")
    limits = Limits("USD", Decimal(100), Decimal("1.0"))

    async def one_turn(up):
        meter = UsageMeter()
        spend_guard.track(meter, up.url, "m1")
        async with hop(up, meter, lambda: spend_guard.stop_reason(ledger, limits, "gw")) as proxy:
            await loop_of_requests(proxy, 8)

    async def run():
        async with Upstream(*[answer() for _ in range(16)]) as up:
            await asyncio.gather(one_turn(up), one_turn(up))
            return len(up.requests)

    sent = asyncio.run(run())
    # cap 1.0 at 0.30 a request: sequentially 4 requests are enough to pass it (1.20). Two turns, each passes it by at most one request:
    # the total sent costs at most cap + 2 * 0.30 = 1.60 USD, which is at most 5 requests; unguarded they would send all 16 (4.80 USD).
    assert sent * STEP <= Decimal("1.0") + 2 * STEP
    assert sent >= 4


def test_the_verdict_before_a_turn_counts_the_turns_that_are_still_running(tmp_path):
    ledger = Ledger(tmp_path / "l.json")
    limits = Limits("USD", Decimal(100), Decimal("1.0"))
    assert ledger.hold(limits) is None  # nothing recorded, nothing running
    meter = UsageMeter()
    entry = spend_guard.track(meter, "http://127.0.0.1:1", "m1")
    for _ in range(4):
        meter.add(100_000, 100_000)  # 1.20 USD of a turn that has not ended: the ledger still reads 0
    hold = ledger.hold(limits)
    assert hold is not None and hold.kind == "monthly"
    spend_guard.settle(entry)
    assert ledger.hold(limits) is None


def test_an_ended_turn_stays_counted_until_the_ledger_has_written_it_down_and_is_never_counted_twice(tmp_path):
    ledger = Ledger(tmp_path / "l.json")
    limits = Limits("USD", Decimal(100), Decimal("10"))
    meter = UsageMeter()
    entry = spend_guard.track(meter, "http://127.0.0.1:1", "m1")
    meter.add(100_000, 100_000)
    used = paid_usage(meter, "http://127.0.0.1:1", "m1", entry)
    spend_guard.ended(entry)
    assert spend_guard.in_flight() == STEP  # between the end of the turn and the ledger's write: still counted, no gap
    ledger.record("gw", used, "USD")
    assert spend_guard.in_flight() == 0  # written down: counted once, in the totals
    assert Decimal(str(ledger.view("gw", limits)["month"]["spent"])) == STEP


def test_an_ended_turn_that_is_never_written_down_does_not_hold_the_engine_for_ever(tmp_path, monkeypatch):
    meter = UsageMeter()
    entry = spend_guard.track(meter, "http://127.0.0.1:1", "m1")
    meter.add(100_000, 100_000)
    spend_guard.ended(entry)
    assert spend_guard.in_flight() == STEP
    entry.ended_at -= spend_guard.PENDING_SECONDS + 1
    assert spend_guard.in_flight() == 0


def test_a_guard_that_cannot_answer_stops_the_request_nothing_paid_is_sent_blind(tmp_path):
    def broken():
        raise RuntimeError("no ledger")

    async def run():
        async with Upstream(answer()) as up:
            async with hop(up, UsageMeter(), broken) as proxy:
                statuses = await loop_of_requests(proxy, 1)
            return statuses, len(up.requests)

    statuses, sent = asyncio.run(run())
    assert statuses == [400] and sent == 0


def test_the_unknown_turns_the_person_has_read_about_can_be_cleared_and_the_engine_runs_again(tmp_path):
    ledger = Ledger(tmp_path / "l.json")
    limits = Limits("USD", Decimal(100), Decimal("10"))
    ledger.record("gw", Usage(input_tokens=1, output_tokens=1), "USD")  # answered, no cost: unknown
    assert ledger.hold(limits).kind == "unknown"
    assert ledger.clear_unknown({"gw"}) == 1
    assert ledger.hold(limits) is None
    assert Ledger(tmp_path / "l.json").hold(limits) is None  # written to the file, not only in memory


def test_the_hop_sends_the_output_limit_under_the_providers_documented_name(monkeypatch):
    monkeypatch.setattr(engine_prices, "_COMPLETION_LIMIT_HOSTS", frozenset({"127.0.0.1"}))  # stands for api.openai.com / api.x.ai

    async def run():
        async with Upstream(answer()) as up:
            async with hop(up, UsageMeter(), None) as proxy:
                await loop_of_requests(proxy, 1)
            return up.requests[0][2]

    sent = asyncio.run(run())
    assert "max_completion_tokens" in sent and "max_tokens" not in sent and sent["stream_options"] == {"include_usage": True}


def test_clearing_one_engines_unknown_turns_leaves_another_engines_held(tmp_path):
    ledger = Ledger(tmp_path / "l.json")
    limits = Limits("USD", Decimal(100), Decimal("10"))
    ledger.record("a-member", Usage(input_tokens=1, output_tokens=1), "USD")
    ledger.record("b-member", Usage(input_tokens=1, output_tokens=1), "USD")
    assert ledger.clear_unknown({"a-member", "a-assist"}) == 1
    assert ledger.hold(limits).kind == "unknown"  # b's turn still counts: the shared verdict holds
    assert ledger.view("b-member", limits)["month"]["engine"]["cost_unknown_turns"] == 1
    assert ledger.clear_unknown({"b-member"}) == 1 and ledger.hold(limits) is None


# ── D287 review 2: a timeout or error AFTER the request was sent may have been billed ─────────────────────────


class _Hang:
    """A provider that accepts the request and never answers, or a port nobody listens on."""


async def _one_request(url, meter, read_seconds=0.3):
    async with SystemRoleProxy(url, openai_format=True, pinned_model="m1", meter=meter, read_seconds=read_seconds) as proxy:
        async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
            return (await client.post(f"{proxy.url}/v1/messages?beta=true", json=messages_request(), headers=CLI_HEADERS)).status_code


def test_a_timeout_after_the_request_was_sent_is_counted_at_its_bound_on_the_openai_path():
    async def run():
        meter = UsageMeter()

        async def silent(reader, writer):
            await reader.read(65536)
            await asyncio.sleep(5)

        server = await asyncio.start_server(silent, "127.0.0.1", 0)
        url = f"http://127.0.0.1:{server.sockets[0].getsockname()[1]}/v1"
        status = await _one_request(url, meter)
        server.close()
        return status, meter

    status, meter = asyncio.run(run())
    assert status == 504 and meter.bounded == 1 and meter.complete
    assert meter.output == messages_request()["max_tokens"] and meter.input > 0


def test_a_connect_error_is_not_counted_nothing_was_sent():
    async def run():
        meter = UsageMeter()
        probe = await asyncio.start_server(lambda r, w: None, "127.0.0.1", 0)
        port = probe.sockets[0].getsockname()[1]
        probe.close()
        await probe.wait_closed()
        status = await _one_request(f"http://127.0.0.1:{port}/v1", meter)
        return status, meter

    status, meter = asyncio.run(run())
    assert status == 502 and meter.requests == 0 and meter.bounded == 0


def test_a_timeout_after_the_request_was_sent_is_counted_at_its_bound_on_the_anthropic_path():
    async def run():
        meter = UsageMeter()

        async def silent(reader, writer):
            await reader.read(65536)
            await asyncio.sleep(5)

        server = await asyncio.start_server(silent, "127.0.0.1", 0)
        url = f"http://127.0.0.1:{server.sockets[0].getsockname()[1]}"
        async with SystemRoleProxy(url, pinned_model="m1", meter=meter, read_seconds=0.3) as proxy:
            async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                status = (await client.post(f"{proxy.url}/v1/messages", json=messages_request(), headers=CLI_HEADERS)).status_code
        server.close()
        return status, meter

    status, meter = asyncio.run(run())
    assert status == 502 and meter.bounded == 1 and meter.complete and meter.output == messages_request()["max_tokens"]


def test_a_connect_error_is_not_counted_on_the_anthropic_path():
    async def run():
        meter = UsageMeter()
        probe = await asyncio.start_server(lambda r, w: None, "127.0.0.1", 0)
        port = probe.sockets[0].getsockname()[1]
        probe.close()
        await probe.wait_closed()
        async with SystemRoleProxy(f"http://127.0.0.1:{port}", pinned_model="m1", meter=meter) as proxy:
            async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                status = (await client.post(f"{proxy.url}/v1/messages", json=messages_request(), headers=CLI_HEADERS)).status_code
        return status, meter

    status, meter = asyncio.run(run())
    assert status == 502 and meter.requests == 0


# ── D287 review 3: a task cancelled while the request is on its way ───────────────────────────────────────────


def _cancelled_during_send(anthropic: bool):
    """Drives the hop's own request handler for one request to a provider that never answers and cancels it mid-send; returns the meter
    and whether the CancelledError reached the caller."""
    async def run():
        meter = UsageMeter()

        async def silent(reader, writer):
            await reader.read(65536)
            await asyncio.sleep(2)

        server = await asyncio.start_server(silent, "127.0.0.1", 0)
        url = f"http://127.0.0.1:{server.sockets[0].getsockname()[1]}" + ("" if anthropic else "/v1")
        body = json.dumps(messages_request()).encode()
        request = ("POST", "/v1/messages", [("content-type", "application/json"), ("authorization", "Bearer k")], body)

        class Sink:
            def write(self, _data):
                pass

            async def drain(self):
                pass

        async with SystemRoleProxy(url, openai_format=not anthropic, pinned_model="m1", meter=meter, read_seconds=20) as proxy:
            task = asyncio.create_task(proxy._forward(request, Sink()))
            await asyncio.sleep(0.5)  # the request is sent and nothing comes back
            task.cancel()
            try:
                await task
                propagated = False
            except asyncio.CancelledError:
                propagated = True
        server.close()
        return meter, propagated

    return asyncio.run(run())


def test_a_task_cancelled_during_the_send_is_counted_at_its_bound_and_the_cancellation_still_propagates_openai_path():
    meter, propagated = _cancelled_during_send(anthropic=False)
    assert propagated and meter.bounded == 1 and meter.requests == 1 and meter.complete
    assert meter.output == messages_request()["max_tokens"]


def test_a_task_cancelled_during_the_send_is_counted_at_its_bound_and_the_cancellation_still_propagates_anthropic_path():
    meter, propagated = _cancelled_during_send(anthropic=True)
    assert propagated and meter.bounded == 1 and meter.requests == 1 and meter.complete
    assert meter.output == messages_request()["max_tokens"]
