"""D299: the Anthropic API card (through Anthropic's OpenAI-compatibility layer) and the Kimi card (built blocked, opened by D303).

No network: a fake provider on 127.0.0.1 answers the one hop test, and every key is built at run time.
"""

from __future__ import annotations

import asyncio
import json
from decimal import Decimal

import httpx
import pytest
import yaml

from freeduet import engine_panel as panel
from freeduet import openai_bridge, system_role_proxy
from freeduet.engine_prices import UsageMeter, load_table, paid_usage, price_row, turn_cost
from freeduet.engines import load_engines, paid_gateway_gap
from test_openai_format import CLI_HEADERS, Upstream, chunk, messages_request

KEY = "canary-" + "d299-card-" + "3c71e0a9b5d2"
TEAM = ["freeduet", "inbox", "concierge", "chef"]
BASE = "https://api.anthropic.com/v1"
MODELS = ("claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5")


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    monkeypatch.setenv("FREEDUET_ENGINE_LEDGER_FILE", str(tmp_path / "engine-ledger.json"))
    team = tmp_path / "team.yaml"
    team.write_text("agents:\n" + "".join(f"  - id: {m}\n    name: {m}\n    system_prompt: x\n" for m in TEAM))
    monkeypatch.setenv("FREEDUET_AGENTS_FILE", str(team))
    return tmp_path


def card(id_):
    return next(c for c in panel.panel_state()["providers"] if c["id"] == id_)


def written(data):
    return yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8"))


# ── The Anthropic card ───────────────────────────────────────────────────────────────────────────


def test_the_anthropic_card_is_open_paid_fixed_and_off_until_the_person_saves_it(data):
    c = card("anthropic-api")
    assert (c["tag"], c["blocked"], c["enabled"], c["keySaved"], c["forMembers"]) == ("paid", None, False, False, True)
    assert panel.PROVIDERS["anthropic-api"].address_fixed and panel.PROVIDERS["anthropic-api"].member_format == "openai"
    assert set(c["paid"]["models"]) == set(MODELS) and c["paid"]["priceReadOn"] == "2026-12-03"
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


def test_every_model_the_card_offers_has_a_row_with_its_source_and_date():
    for model in MODELS:
        row = price_row(BASE, model)
        assert row is not None and row.source.startswith("https://platform.claude.com/") and row.read_on == "2026-12-03"


def test_save_writes_the_entries_through_the_compatibility_layer_and_the_persons_own_metered_words(data):
    shown = panel.apply_paid("anthropic-api", key=f" {KEY}\n", monthly_cap=9, model="claude-haiku-5-5", members=["chef"])
    document = written(data)
    member, assist = document["engines"]["anthropic-api-member"], document["engines"]["anthropic-api-assist"]
    assert (member["billing"], member["kind"], member["format"], member["base_url"]) == ("metered", "anthropic-compatible", "openai", BASE)
    assert (assist["billing"], assist["kind"], assist["base_url"]) == ("metered", "openai-compatible", BASE)
    assert document["metered"]["monthly_cap"] == 9.0 and document["metered"]["enforce"] == "ledger"
    assert KEY not in (data / "engines.yaml").read_text(encoding="utf-8")
    assert document["chains"]["chef"][-1] == "anthropic-api-member" and "anthropic-api-member" not in document["chains"]["default"]
    assert shown["enabled"] is True and shown["paid"]["capMonthly"] == 9.0
    config = load_engines()
    assert paid_gateway_gap(config.engines["anthropic-api-member"], config) is None  # the person's words, the cap and the price row are all there


@pytest.mark.parametrize("cap", [None, "", 0, "abc"])
def test_save_without_a_usable_cap_is_refused_and_writes_nothing(data, cap):
    with pytest.raises(panel.PanelRefused):
        panel.apply_paid("anthropic-api", key=KEY, monthly_cap=cap, model="claude-haiku-5-5")
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


@pytest.mark.parametrize("model", ["claude-opus-5-5-20261101", "claude-sonnet-4-6", "CLAUDE-HAIKU-5-5", "claude-haiku-5", "", None])
def test_a_model_with_no_row_is_refused_and_nothing_is_written(data, model):
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid("anthropic-api", key=KEY, monthly_cap=9, model=model)
    assert caught.value.code in ("model_no_price", "model_first")
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


def test_the_card_never_changes_a_default_chain(data):
    panel.apply_paid("anthropic-api", key=KEY, monthly_cap=9, model="claude-sonnet-5-5", members=[])
    document = written(data)
    assert all("anthropic-api-member" not in chain for chain in document["chains"].values())  # no member chosen: no chain holds it


# ── What a turn costs, from the usage the provider returned ──────────────────────────────────────


def test_the_cost_of_a_turn_is_the_returned_tokens_times_the_row():
    for model, expected in (("claude-opus-5-5", "4.00"), ("claude-sonnet-5-5", "2.00"), ("claude-haiku-5-5", "0.50")):
        meter = UsageMeter()
        meter.add(1_000_000, 0)
        assert turn_cost(price_row(BASE, model), meter) == Decimal(expected)  # one million input tokens
    meter = UsageMeter()
    meter.add(1000, 200)
    assert turn_cost(price_row(BASE, "claude-opus-5-5"), meter) == (1000 * Decimal(4) + 200 * Decimal(20)) / 1_000_000


def test_the_haiku_row_carries_the_higher_length_tier_on_every_request():
    row = price_row(BASE, "claude-haiku-5-5")
    assert (row.input, row.cached_input, row.cache_write, row.output) == (Decimal("0.50"), Decimal("0.05"), Decimal("0.625"), Decimal("2.50"))
    meter = UsageMeter()
    meter.add(10_000, 1_000)  # a short prompt is still counted at the higher tier: never under-counted
    assert turn_cost(row, meter) == (10_000 * Decimal("0.50") + 1_000 * Decimal("2.50")) / 1_000_000


def test_a_usage_block_of_the_compatibility_layer_with_empty_details_is_priced_as_plain_input():
    meter = UsageMeter()
    meter.add(2000, 300, None, None)  # prompt_tokens_details is always empty there: no cached tokens
    usage = paid_usage(meter, BASE, "claude-sonnet-5-5")
    assert usage is not None and usage.cost == (2000 * Decimal(2) + 300 * Decimal(10)) / 1_000_000 and usage.currency == "USD"


def test_an_unknown_model_has_no_cost():
    meter = UsageMeter()
    meter.add(10, 10)
    assert paid_usage(meter, BASE, "claude-unknown-9").cost is None


# ── The request to Anthropic's layer leaves out what answers 400 there ───────────────────────────


def test_the_layer_gets_no_sampling_fields_and_no_forced_tool():
    payload = {"model": "m", "temperature": 0.2, "top_p": 0.9, "tool_choice": "required", "max_tokens": 5}
    assert openai_bridge.for_anthropic_layer(payload) == {"model": "m", "tool_choice": "auto", "max_tokens": 5}
    named = {"tool_choice": {"type": "function", "function": {"name": "x"}}, "temperature": 1}
    assert openai_bridge.for_anthropic_layer(named) == {"tool_choice": "auto"}
    assert openai_bridge.for_anthropic_layer({"tool_choice": "auto"}) == {"tool_choice": "auto"}
    assert openai_bridge.for_anthropic_layer({"tool_choice": "none"}) == {"tool_choice": "none"}


def _sent_through_the_hop(monkeypatch, request, host):
    monkeypatch.setattr(system_role_proxy, "host_of", lambda _base: host)
    meter = UsageMeter()

    async def go():
        reply = [chunk({"role": "assistant", "content": "Hi"}), chunk({}, "stop", {"prompt_tokens": 5, "completion_tokens": 2, "total_tokens": 7}), "data: [DONE]\n\n"]
        async with Upstream((200, reply)) as up:
            async with system_role_proxy.SystemRoleProxy(up.url, openai_format=True, pinned_model="m1", meter=meter) as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    await client.post(f"{hop.url}/v1/messages?beta=true", json=request, headers=CLI_HEADERS)
            return up.requests[0][2]

    return asyncio.run(go())


TOOL = {"name": "t", "description": "d", "input_schema": {"type": "object", "properties": {}}}


def test_the_hop_applies_it_only_for_the_anthropic_host(monkeypatch):
    request = messages_request(temperature=0.3, top_p=0.8, tools=[TOOL], tool_choice={"type": "any"})
    sent = _sent_through_the_hop(monkeypatch, request, "api.anthropic.com")
    assert "temperature" not in sent and "top_p" not in sent and sent["tool_choice"] == "auto"
    other = _sent_through_the_hop(monkeypatch, request, "api.example.invalid")
    assert other["temperature"] == 0.3 and other["top_p"] == 0.8 and other["tool_choice"] == "required"


# ── The Kimi card ────────────────────────────────────────────────────────────────────────────────


def test_the_kimi_card_is_open_paid_fixed_and_offers_the_three_priced_models_cheapest_first(data):
    provider = panel.PROVIDERS["kimi-api"]
    assert (provider.tag, provider.base_url, provider.blocked, provider.address_fixed) == ("paid", "https://api.moonshot.ai/v1", None, True)
    c = card("kimi-api")
    assert (c["blocked"], c["enabled"], c["keySaved"], c["forMembers"], c["forAssistants"]) == (None, False, False, True, True)
    # D306: the two K3.1 models have rows; the oldest row (kimi-k3, read 2026-12-04) sets the date shown.
    assert c["paid"]["models"] == ["kimi-k3.1-pro", "kimi-k3", "kimi-k3.1-pro-highspeed"] and c["paid"]["priceReadOn"] == "2026-12-04"
    row = price_row("https://api.moonshot.ai/v1", "kimi-k3")
    assert (row.input, row.cached_input, row.cache_write, row.output) == (Decimal("3.00"), Decimal("0.30"), Decimal("3.00"), Decimal("15.00"))
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


def test_the_kimi_card_can_be_saved_for_kimi_k3_and_only_with_a_cap_a_key_and_a_priced_model(data):
    for kwargs, code in (
        (dict(key=KEY, monthly_cap=None, model="kimi-k3"), "cap_first"),
        (dict(key=None, monthly_cap=9, model="kimi-k3"), "key_first"),
        (dict(key=KEY, monthly_cap=9, model="kimi-k3.1-flash"), "model_no_price"),
        (dict(key=KEY, monthly_cap=9, model="kimi-k2"), "model_no_price"),
    ):
        with pytest.raises(panel.PanelRefused) as caught:
            panel.apply_paid("kimi-api", **kwargs)
        assert caught.value.code == code, kwargs
        assert not (data / "engines.yaml").exists() and not (data / "keys").exists()
    panel.apply_paid("kimi-api", key=KEY, monthly_cap=9, model="kimi-k3")
    shown = written(data)
    assert shown["engines"]["kimi-api-member"]["base_url"] == "https://api.moonshot.ai/v1" and shown["engines"]["kimi-api-member"]["model"] == "kimi-k3"
    assert shown["engines"]["kimi-api-assist"]["billing"] == "metered" and shown["metered"]["enforce"] == "ledger" and KEY not in json.dumps(card("kimi-api"))


def _hand_written_kimi(model):
    from freeduet.engines import parse_engines

    document = {
        "metered": {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": 10, "enforce": "ledger"},
        "engines": {"kimi": {"kind": "openai-compatible", "base_url": "https://api.moonshot.ai/v1", "billing": "metered", "tier": "C",
                             "enabled": True, "model": model, "credential_secret_ref": "env:KIMI_KEY"}},
        "chains": {"default": ["kimi"]},
    }
    config = parse_engines(document, source="test")
    return paid_gateway_gap(config.engines["kimi"], config)


def test_a_hand_written_kimi_entry_for_a_model_with_no_row_gets_no_price_gap():
    from freeduet.engines import GAP_PRICE

    assert _hand_written_kimi("kimi-k3.1-flash") == GAP_PRICE
    assert _hand_written_kimi("kimi-k2") == GAP_PRICE


def test_a_hand_written_kimi_entry_for_kimi_k3_has_no_price_gap():
    from freeduet.engines import GAP_PRICE

    assert _hand_written_kimi("kimi-k3") != GAP_PRICE


def test_the_hop_never_sends_a_cache_retention_or_cache_option_so_the_shortest_cache_write_price_is_the_one_charged():
    # D303: OpenAI's 30-minute write column and Kimi's 5-minute write price are the defaults; the hop builds the upstream request from a short
    # list of fields, so nothing that asks for a longer retention (OpenAI's 12 hours, Kimi's 1 hour) can cross.
    body = messages_request(prompt_cache_retention="24h", prompt_cache_options={"mode": "implicit", "ttl": "1h"}, cache_control={"type": "ephemeral", "ttl": "1h"})
    sent = openai_bridge.to_openai(body, model="kimi-k3")
    assert not {"prompt_cache_retention", "prompt_cache_options", "cache_control"} & set(sent)
    assert "ttl" not in json.dumps(sent) and "retention" not in json.dumps(sent)


# ── Review of PR #796: a usage block the layer returns without a total fails closed at the bound ─


class _Translator:
    def __init__(self, prompt, completion, total, cached=0):
        self.reported = {"prompt": prompt, "completion": completion, "total": total, "cached": cached}


def _proxy(base, meter):
    hop = system_role_proxy.SystemRoleProxy.__new__(system_role_proxy.SystemRoleProxy)
    hop._meter, hop._base = meter, base
    return hop


def test_without_a_total_at_the_anthropic_host_the_request_is_counted_at_its_bound():
    meter = UsageMeter()
    _proxy(BASE, meter)._count_openai(_Translator(100, 5, None), (4000, 800))
    assert (meter.input, meter.output, meter.bounded, meter.unmetered) == (4000, 800, 1, 0)  # the bound, not 100 / 5
    meter = UsageMeter()
    _proxy(BASE, meter)._count_openai(_Translator(100, 5, None), None)
    assert meter.unmetered == 1 and not meter.complete  # no bound: the cost is unknown


def test_with_a_total_larger_than_prompt_plus_completion_the_difference_is_counted_as_output():
    meter = UsageMeter()
    _proxy(BASE, meter)._count_openai(_Translator(100, 5, 400), (4000, 800))
    assert (meter.input, meter.output, meter.bounded) == (100, 300, 0)
    assert turn_cost(price_row(BASE, "claude-sonnet-5-5"), meter) == (100 * Decimal(2) + 300 * Decimal(10)) / 1_000_000


def test_a_look_alike_host_gets_no_layer_fix_and_no_special_counting():
    base = "https://evil-api.anthropic.com.example/v1"
    assert system_role_proxy.host_of(base) != openai_bridge.ANTHROPIC_LAYER_HOST
    meter = UsageMeter()
    _proxy(base, meter)._count_openai(_Translator(100, 5, None), (4000, 800))
    assert (meter.input, meter.output, meter.bounded) == (100, 5, 0)  # counted as any other provider
    assert price_row(base, "claude-sonnet-5-5") is None
