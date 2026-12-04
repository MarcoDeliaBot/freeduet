"""D304: cache-write tokens are counted, and a Kimi K3 request carries the parameters its guide lists.

No network: a fake provider on 127.0.0.1 answers; the host the hop believes it talks to is set with monkeypatch.
"""

from __future__ import annotations

import asyncio
from decimal import Decimal

import httpx
import pytest

from freeduet import assistants, engine_prices, system_role_proxy
from freeduet.engine_prices import PriceRow, UsageMeter, limit_field, price_row, running_cost, turn_cost
from test_openai_format import CLI_HEADERS, Upstream, chunk, messages_request

OPENAI = "https://api.openai.com/v1"
KIMI = "https://api.moonshot.ai/v1"


def _through_the_hop(monkeypatch, host, usage, request=None):
    monkeypatch.setattr(system_role_proxy, "host_of", lambda _base: host)
    monkeypatch.setattr(engine_prices, "host_of", lambda _base: host)
    meter = UsageMeter()

    async def go():
        reply = [chunk({"role": "assistant", "content": "Hi"}), chunk({}, "stop", usage), "data: [DONE]\n\n"] if usage else [
            chunk({"role": "assistant", "content": "Hi"}), chunk({}, "stop"), "data: [DONE]\n\n"]
        async with Upstream((200, reply)) as up:
            async with system_role_proxy.SystemRoleProxy(up.url, openai_format=True, pinned_model="m1", meter=meter) as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    await client.post(f"{hop.url}/v1/messages?beta=true", json=request or messages_request(), headers=CLI_HEADERS)
            return up.requests[0][2]

    return meter, asyncio.run(go())


# ── 1. OpenAI: the write split is not reported, so the safe price applies ──────────────────────────


def test_an_openai_long_context_turn_with_cached_reads_is_billed_at_the_write_price_for_the_rest(monkeypatch):
    usage = {"prompt_tokens": 1_000_000, "completion_tokens": 0, "total_tokens": 1_000_000, "prompt_tokens_details": {"cached_tokens": 400_000}}
    meter, _sent = _through_the_hop(monkeypatch, "api.openai.com", usage)
    row = price_row(OPENAI, "gpt-6-astra")
    assert (row.input, row.cached_input, row.cache_write) == (Decimal(20), Decimal(2), Decimal(25))
    # 400k read at 2 + 600k not read at max(20, 25): 0.8 + 15.0. Before D304 the 600k were billed at 20, 12.8.
    assert turn_cost(row, meter) == Decimal("15.8") and running_cost(row, meter) == Decimal("15.8")


def test_a_cache_write_field_an_openai_answer_might_carry_is_not_trusted_nor_counted_twice(monkeypatch):
    usage = {"prompt_tokens": 1000, "completion_tokens": 0, "prompt_tokens_details": {"cached_tokens": 100, "cache_write_tokens": 900}}
    meter, _ = _through_the_hop(monkeypatch, "api.openai.com", usage)
    assert (meter.cache_read, meter.cache_write, meter.unsplit) == (100, 0, 900)


def test_the_cap_trips_at_the_request_that_crosses_it_at_the_safe_price():
    row = price_row(OPENAI, "gpt-6-astra")
    meter, cap = UsageMeter(), Decimal(14)
    meter.add(300_000, 0, 0, 0, split_known=False)
    assert running_cost(row, meter) == Decimal("7.5") <= cap  # at the plain input price it would be 6.0
    meter.add(300_000, 0, 0, 0, split_known=False)
    assert running_cost(row, meter) == Decimal("15.0") > cap  # at the plain input price, 12.0: the cap would not have tripped


def test_a_request_counted_at_its_bound_is_billed_at_the_safe_price_too():
    row = price_row(OPENAI, "gpt-6-astra")
    meter = UsageMeter()
    meter.unknown((100_000, 10))
    assert running_cost(row, meter) == (Decimal(100_000) * 25 + Decimal(10) * 75) / 1_000_000
    assert turn_cost(row, meter) == running_cost(row, meter)


def test_a_row_with_no_write_price_or_a_cheaper_write_is_unchanged():
    cheap = PriceRow("h", "m", Decimal(10), Decimal(1), Decimal(5), Decimal(20), "https://x.example", "2026-12-04")
    none = PriceRow("h", "m", Decimal(10), Decimal(1), None, Decimal(20), "https://x.example", "2026-12-04")
    for row in (cheap, none):
        meter = UsageMeter()
        meter.add(1_000_000, 0, 200_000, 0, split_known=False)
        assert turn_cost(row, meter) == Decimal("8.2")  # 200k at 1 + 800k at 10, never less than the input price


# ── 1b. Kimi reports the writes ────────────────────────────────────────────────────────────────────


def test_a_kimi_turn_with_explicit_cache_write_tokens_is_billed_per_part_and_the_parts_add_up(monkeypatch):
    usage = {"prompt_tokens": 1_000_000, "completion_tokens": 0, "total_tokens": 1_000_000,
             "prompt_tokens_details": {"cached_tokens": 300_000, "cache_write_tokens": 200_000}}
    meter, _ = _through_the_hop(monkeypatch, "api.moonshot.ai", usage)
    assert (meter.input, meter.cache_read, meter.cache_write, meter.unsplit) == (1_000_000, 300_000, 200_000, 0)
    row = price_row(KIMI, "kimi-k3")
    assert (row.input, row.cached_input, row.cache_write) == (Decimal(3), Decimal("0.3"), Decimal(3))
    # 200k writes at 3.00 + 300k reads at 0.30 + 500k rest at 3.00, and the total is their sum
    parts = Decimal("0.6") + Decimal("0.09") + Decimal("1.5")
    assert turn_cost(row, meter) == parts == Decimal("2.19")
    # the table's write price is what is used: with a write price that differs from input the figure moves
    other = PriceRow(row.host, row.model, Decimal(3), Decimal("0.3"), Decimal(4), Decimal(15), row.source, row.read_on)
    assert turn_cost(other, meter) == Decimal("0.8") + Decimal("0.09") + Decimal("1.5")


def test_a_kimi_answer_that_names_no_write_count_is_billed_at_the_safe_price(monkeypatch):
    usage = {"prompt_tokens": 1000, "completion_tokens": 0, "prompt_tokens_details": {"cached_tokens": 100}}
    meter, _ = _through_the_hop(monkeypatch, "api.moonshot.ai", usage)
    assert (meter.cache_write, meter.unsplit) == (0, 900)


def test_a_write_count_that_does_not_fit_makes_the_request_unmetered_not_double_counted():
    meter = UsageMeter()
    meter.add(1000, 0, 600, 600)
    assert meter.unmetered == 1 and meter.input == 0 and not meter.complete


def test_cache_counts_reads_the_write_field_only_for_the_exact_moonshot_host():
    usage = {"prompt_tokens_details": {"cached_tokens": 5, "cache_write_tokens": 7}}
    assert engine_prices.cache_counts(usage, KIMI) == (5, 7)
    for base in (OPENAI, "https://api.moonshot.ai.example/v1", "https://evil-api.moonshot.ai/v1"):
        assert engine_prices.cache_counts(usage, base) == (5, None)
    assert engine_prices.cache_counts({}, KIMI) == (0, None)


def test_the_assistant_path_counts_the_same_way():
    for base, expect in ((KIMI, (1000, 100, 200, 0)), (OPENAI, (1000, 100, 0, 900))):
        meter = UsageMeter()
        body = {"usage": {"prompt_tokens": 1000, "completion_tokens": 3, "prompt_tokens_details": {"cached_tokens": 100, "cache_write_tokens": 200}}}
        assistants._meter_openai(meter, body, None, base)
        assert (meter.input, meter.cache_read, meter.cache_write, meter.unsplit) == expect


def test_anthropic_layer_keeps_its_known_zero_split(monkeypatch):
    # The layer has no prompt caching and the bridge drops cache_control: its requests count no writes, and nothing is "unsplit".
    meter, _ = _through_the_hop(monkeypatch, "api.anthropic.com", {"prompt_tokens": 500, "completion_tokens": 5, "total_tokens": 505})
    assert (meter.input, meter.cache_write, meter.unsplit) == (500, 0, 0)
    assert turn_cost(price_row("https://api.anthropic.com/v1", "claude-sonnet-5-5"), meter) == (500 * Decimal(2) + 5 * Decimal(10)) / 1_000_000
    meter = UsageMeter()
    assistants._meter_openai(meter, {"usage": {"prompt_tokens": 500, "completion_tokens": 5}}, None, "https://api.anthropic.com/v1")
    assert meter.unsplit == 0


# ── 2. Kimi K3 request parameters ──────────────────────────────────────────────────────────────────


def test_the_request_to_moonshot_has_max_completion_tokens_and_no_temperature_or_top_p(monkeypatch):
    request = messages_request(temperature=0.3, top_p=0.8, max_tokens=500)
    _meter, sent = _through_the_hop(monkeypatch, "api.moonshot.ai", {"prompt_tokens": 5, "completion_tokens": 2}, request)
    assert sent["max_completion_tokens"] == 500 and "max_tokens" not in sent
    assert "temperature" not in sent and "top_p" not in sent


@pytest.mark.parametrize("host", ["api.moonshot.ai.example", "evil-api.moonshot.ai", "api.example.invalid", "api.moonshot.cn"])
def test_a_look_alike_or_other_host_does_not_get_the_moonshot_change(monkeypatch, host):
    request = messages_request(temperature=0.3, top_p=0.8, max_tokens=500)
    _meter, sent = _through_the_hop(monkeypatch, host, {"prompt_tokens": 5, "completion_tokens": 2}, request)
    assert sent["max_tokens"] == 500 and "max_completion_tokens" not in sent
    assert sent["temperature"] == 0.3 and sent["top_p"] == 0.8


def test_the_other_known_hosts_keep_what_they_had(monkeypatch):
    request = messages_request(temperature=0.3, top_p=0.8, max_tokens=500)
    for host in ("api.openai.com", "api.x.ai"):
        _m, sent = _through_the_hop(monkeypatch, host, {"prompt_tokens": 5, "completion_tokens": 2}, request)
        assert sent["max_completion_tokens"] == 500 and "max_tokens" not in sent and sent["temperature"] == 0.3
    _m, sent = _through_the_hop(monkeypatch, "api.z.ai", {"prompt_tokens": 5, "completion_tokens": 2}, request)
    assert sent["max_tokens"] == 500 and sent["temperature"] == 0.3
    monkeypatch.undo()
    assert limit_field(KIMI) == "max_completion_tokens" and limit_field("https://api.moonshot.ai.example/v1") == "max_tokens"


def test_a_moonshot_turn_without_usage_is_counted_at_the_limit_that_was_sent(monkeypatch):
    request = messages_request(max_tokens=500)
    meter, sent = _through_the_hop(monkeypatch, "api.moonshot.ai", None, request)
    assert sent["max_completion_tokens"] == 500
    assert (meter.bounded, meter.output) == (1, 500)  # the bound is the limit of the request, which is the one the provider was given
