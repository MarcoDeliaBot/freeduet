"""D287: the price table, the cost worked out from the provider's usage, and the rule that a model with no price is refused.

Nothing here asks a provider. The numbers in the table of the repository are checked for shape (a public source, a date) and for the two
providers whose pages were read; the arithmetic is checked against sums worked out by hand with a table of this test's own.
"""

from __future__ import annotations

import json
import re
from decimal import Decimal

import pytest

from freeduet import engine_prices as prices
from freeduet import engines
from freeduet.engines import (
    GAP_COST,
    GAP_PRICE,
    GAP_SETUP,
    PAID_GATEWAY_NO_PRICE,
    Engine,
    paid_gateway_gap,
    paid_gateway_refusal,
    parse_engines,
)

HOST = "api.example.test"


def table(tmp_path, *rows, currency="USD"):
    path = tmp_path / "prices.json"
    path.write_text(json.dumps({"currency": currency, "rows": list(rows)}))
    prices.forget()
    return path


def row(model="m1", **over):
    base = {"host": HOST, "model": model, "input": "1", "cached_input": "0.5", "cache_write": None, "output": "2",
            "source": "https://prices.example.test/page", "read_on": "2026-12-02"}
    return {**base, **over}


@pytest.fixture(autouse=True)
def _fresh_table():
    prices.forget()
    yield
    prices.forget()


# ── The file of the repository ─────────────────────────────────────────────────────────────────────


def test_every_row_of_the_repository_table_has_a_public_source_a_date_and_whole_prices():
    currency, rows = prices.load_table()
    assert currency == "USD" and len(rows) >= 10
    raw = json.loads(prices.PRICES_FILE.read_text(encoding="utf-8"))
    assert len(raw["rows"]) == len(rows)  # no row was dropped for being malformed
    for item in raw["rows"]:
        assert item["source"].startswith("https://") and re.fullmatch(r"\d{4}-\d{2}-\d{2}", item["read_on"])
        assert item["host"] in ("api.z.ai", "generativelanguage.googleapis.com", "api.openai.com", "api.x.ai", "api.anthropic.com")
        assert Decimal(item["input"]) > 0 and Decimal(item["output"]) > 0 and Decimal(item["cached_input"]) >= 0


def test_the_provider_whose_page_could_not_be_read_has_no_row_and_says_why():
    raw = json.loads(prices.PRICES_FILE.read_text(encoding="utf-8"))
    assert {item["host"] for item in raw["unread"]} == {"api.moonshot.ai"}  # D299: Anthropic's page was read; Kimi's tables came back empty
    assert not prices.priced_hosts() & {"api.moonshot.ai"}


def test_the_openai_and_xai_rows_are_the_highest_tier_read_through_a_search_and_say_they_must_be_re_read():
    # D287 review: read on 2 December 2026 through a web search (the provider's own page could not be opened), highest value for each field.
    raw = json.loads(prices.PRICES_FILE.read_text(encoding="utf-8"))
    assert {item["host"] for item in raw["provisional"]} == {"api.openai.com", "api.x.ai"}
    assert all("MUST be re-read" in item["how"] for item in raw["provisional"])
    expected = {
        ("api.openai.com", "gpt-6-astra"): ("20.00", "2.00", "25.00", "75.00"),
        ("api.openai.com", "gpt-6.1-sol"): ("4.00", "0.40", "5.00", "15.00"),
        ("api.openai.com", "gpt-6.1-terra"): ("1.00", "0.05", "2.50", "5.00"),
        ("api.openai.com", "gpt-6-luna"): ("0.20", "0.02", "0.25", "0.75"),
        ("api.x.ai", "grok-4.7"): ("4.40", "1.10", None, "13.20"),
        ("api.x.ai", "grok-4.6"): ("4.00", "1.00", None, "12.00"),
        ("api.x.ai", "grok-4.3"): ("2.50", "0.40", None, "5.00"),
    }
    _currency, rows = prices.load_table()
    for key, (given, cached, write, output) in expected.items():
        row = rows[key]
        assert (row.input, row.cached_input, row.output) == (Decimal(given), Decimal(cached), Decimal(output))
        assert row.cache_write == (Decimal(write) if write is not None else None) and row.read_on == "2026-12-02"
    assert prices.price_row("https://api.openai.com/v1", "gpt-6-luna") is not None and prices.price_row("https://api.x.ai/v1", "grok-4.3") is not None


def test_the_google_rows_take_the_highest_value_on_the_page_the_audio_column_for_flash_and_the_long_prompt_tier_for_pro():
    _currency, rows = prices.load_table()
    host = "generativelanguage.googleapis.com"
    assert (rows[(host, "gemini-2.5-flash")].input, rows[(host, "gemini-2.5-flash")].cached_input) == (Decimal("1.00"), Decimal("0.10"))
    assert rows[(host, "gemini-2.5-pro")].input == Decimal("2.50") and rows[(host, "gemini-2.5-pro")].output == Decimal("15.00")
    assert rows[(host, "gemini-3.1-pro-preview")].input == Decimal("4.00")


def test_the_currency_the_kinds_report_in_is_the_currency_of_the_table():
    from conftest import REAL_GATE

    assert set(REAL_GATE[1].values()) == {prices.table_currency()}


def test_a_known_row_is_found_by_the_exact_host_and_the_exact_model_and_nothing_near_it_is():
    assert prices.price_row("https://api.z.ai/api/paas/v4", "glm-4.5-air") is not None
    assert prices.price_row("https://api.z.ai/api/paas/v4/", "glm-4.5-air") is not None  # the address is read for its host
    for host, model in (
        ("https://api.z.ai/api/paas/v4", "glm-4.5-air-x"), ("https://api.z.ai/api/paas/v4", "GLM-4.5-AIR"),
        ("https://api.z.ai/api/paas/v4", "glm-4.7-flash"),  # a free model has no row on the paid card
        ("https://z.ai/api/paas/v4", "glm-4.5-air"), ("https://api.z.ai.evil.test/v4", "glm-4.5-air"), (None, "glm-4.5-air"),
        ("https://api.z.ai/api/paas/v4", None), ("https://api.z.ai/api/paas/v4", ""),
    ):
        assert prices.price_row(host, model) is None, (host, model)


def test_a_table_that_cannot_be_read_or_has_a_broken_row_prices_nothing(tmp_path):
    assert prices.load_table(tmp_path / "missing.json") == ("", {})
    broken = tmp_path / "broken.json"
    broken.write_text("{not json")
    assert prices.load_table(broken) == ("", {})
    path = table(tmp_path, row("a"), row("b", output=None), row("c", source="http://plain"), row("d", read_on="today"), row("e", input="-1"))
    assert [model for _host, model in prices.load_table(path)[1]] == ["a"]


# ── The arithmetic: exact, from the provider's own counts ─────────────────────────────────────────


def meter(*requests):
    out = prices.UsageMeter()
    for request in requests:
        out.add(*request)
    return out


def test_the_cost_is_plain_input_cached_input_and_output_at_the_price_of_that_model(tmp_path):
    found = prices.price_row(f"https://{HOST}/v1", "m1", table(tmp_path, row()))
    # 200000 given, 50000 of them cached, 100000 written: 150000 * 1 + 50000 * 0.5 + 100000 * 2 = 375000 per million = 0.375
    assert prices.turn_cost(found, meter((200_000, 100_000, 50_000, 0))) == Decimal("0.375")


def test_requests_of_one_turn_are_added_and_the_sum_is_exact_not_a_float(tmp_path):
    found = prices.price_row(f"https://{HOST}/v1", "m1", table(tmp_path, row(input="0.1", cached_input="0.1", output="0.1")))
    cost = prices.turn_cost(found, meter(*[(1_000_000, 0, 0, 0)] * 3))
    assert cost == Decimal("0.3") and isinstance(cost, Decimal)  # three tenths, not 0.30000000000000004


def test_a_request_with_no_usage_makes_the_cost_unknown_never_zero(tmp_path):
    found = prices.price_row(f"https://{HOST}/v1", "m1", table(tmp_path, row()))
    used = meter((10, 10, 0, 0))
    used.unknown()
    assert used.complete is False and prices.turn_cost(found, used) is None


@pytest.mark.parametrize("bad", [(None, 5), (5, None), ("5", 5), (5.0, 5), (True, 5), (-1, 5), (5, 5, 6, 0), (5, 5, 0, 6)])
def test_a_count_that_is_not_a_whole_number_or_does_not_add_up_is_an_unmetered_request(bad, tmp_path):
    found = prices.price_row(f"https://{HOST}/v1", "m1", table(tmp_path, row()))
    used = meter(bad)
    assert used.complete is False and prices.turn_cost(found, used) is None


def test_cache_write_tokens_at_a_provider_with_no_price_for_them_are_an_unknown_cost(tmp_path):
    found = prices.price_row(f"https://{HOST}/v1", "m1", table(tmp_path, row()))
    assert prices.turn_cost(found, meter((100, 10, 0, 40))) is None
    priced = prices.price_row(f"https://{HOST}/v1", "m1", table(tmp_path, row(cache_write="1.25")))
    assert prices.turn_cost(priced, meter((1_000_000, 0, 0, 1_000_000))) == Decimal("1.25")


def test_a_model_with_no_row_has_no_cost_at_all():
    assert prices.turn_cost(None, meter((1, 1, 0, 0))) is None


def test_a_turn_with_no_request_that_reached_the_provider_is_not_a_turn_to_count(tmp_path):
    assert prices.paid_usage(prices.UsageMeter(), f"https://{HOST}/v1", "m1") is None


def test_the_usage_a_paid_turn_reports_carries_the_exact_cost_in_the_currency_of_the_table(tmp_path):
    table(tmp_path, row())
    prices.PRICES_FILE  # the module default is read below through the patched name
    used = None
    import freeduet.engine_prices as module

    original = module.PRICES_FILE
    try:
        module.PRICES_FILE = tmp_path / "prices.json"
        module.forget()
        used = module.paid_usage(meter((2_000_000, 1_000_000, 0, 0)), f"https://{HOST}/v1", "m1")
    finally:
        module.PRICES_FILE = original
        module.forget()
    assert used.cost == Decimal("4") and used.currency == "USD" and (used.input_tokens, used.output_tokens) == (2_000_000, 1_000_000)


# ── The gate: a model with no price is refused before it runs ────────────────────────────────────


def config_for(base_url, model, *, billing="metered", kind="anthropic-compatible", **metered):
    wire = {"format": "openai"} if kind == "anthropic-compatible" else {}
    entry = {"kind": kind, "base_url": base_url, "credential_secret_ref": "env:K_D287", "billing": billing, "model": model,
             "enabled": True, **wire}
    return parse_engines({
        "engines": {"gw": entry}, "chains": {"default": ["gw"]},
        "metered": {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": 10, "enforce": "ledger", **metered},
    })


def test_a_model_with_a_price_may_run_and_one_without_is_refused_with_a_sentence_that_says_why():
    ok = config_for("https://api.z.ai/api/paas/v4", "glm-4.5-air")
    assert paid_gateway_gap(ok.engines["gw"], ok) is None and engines.is_allowed(ok.engines["gw"], ok)
    no = config_for("https://api.z.ai/api/paas/v4", "glm-9-imaginary")
    assert paid_gateway_gap(no.engines["gw"], no) == GAP_PRICE
    sentence = engines.exclusion_reason(no.engines["gw"], no)
    assert sentence == paid_gateway_refusal("gw", GAP_PRICE) and PAID_GATEWAY_NO_PRICE in sentence
    assert "no price" in sentence and engines.exclusion_code(no.engines["gw"], no) == "paid_gateway"


def test_a_provider_with_no_table_at_all_has_no_price_for_any_model():
    for host in ("https://api.anthropic.com", "https://api.openai.com/v1", "https://api.x.ai/v1", "https://openrouter.ai/api"):
        config = config_for(host, "any-model")
        assert paid_gateway_gap(config.engines["gw"], config) == GAP_PRICE, host


def test_the_order_of_the_reasons_is_the_switch_then_the_persons_words_then_the_cost_kind_then_the_price(monkeypatch):
    config = config_for("https://api.z.ai/api/paas/v4", "glm-9-imaginary", enforce="none")
    assert paid_gateway_gap(config.engines["gw"], config) == GAP_SETUP
    config = config_for("https://api.z.ai/api/paas/v4", "glm-9-imaginary", currency="EUR")
    assert paid_gateway_gap(config.engines["gw"], config) == GAP_COST  # the cap is in another currency than the prices
    monkeypatch.setattr(engines, "PAID_GATEWAYS_OPEN", False)
    assert paid_gateway_gap(config.engines["gw"], config) == engines.GAP_CLOSED


def test_a_paid_engine_with_no_price_gets_no_adapter_so_nothing_can_start_it(monkeypatch):
    from freeduet import compatible_engine

    monkeypatch.setenv("K_D287", "canary-" + "d287-k-" + "11aa22bb33cc")
    good = config_for("https://api.z.ai/api/paas/v4", "glm-4.5-air")
    bad = config_for("https://api.z.ai/api/paas/v4", "glm-9-imaginary")
    assert list(compatible_engine.adapters_from_config(good)) == ["gw"]
    assert compatible_engine.adapters_from_config(bad) == {}


def test_the_light_assistants_take_a_paid_entry_only_when_it_meets_every_condition():
    def with_assistants(model, **metered):
        data = {
            "engines": {"gw": {"kind": "openai-compatible", "base_url": "https://api.z.ai/api/paas/v4", "billing": "metered", "model": model, "tier": "C",
                               "credential_secret_ref": "env:K_D287", "enabled": True}},
            "chains": {"default": ["gw"]}, "assistants": {"enabled": True, "chain": ["gw"]},
            "metered": {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": 10, "enforce": "ledger", **metered},
        }
        return parse_engines(data)

    assert [e.id for e in engines.assistant_chain(with_assistants("glm-4.5-air"))] == ["gw"]
    assert engines.assistant_chain(with_assistants("glm-9-imaginary")) == []  # no price
    with pytest.raises(engines.EnginesFileError):  # the ledger does not hold it: the file is not accepted, as before D287
        with_assistants("glm-4.5-air", enforce="none")
    assert engines.assistant_chain(with_assistants("glm-4.5-air", monthly_cap=0)) == []  # a cap of 0 is never
    assert engines.paid_assistant_ids(with_assistants("glm-4.5-air")) == {"gw"}


def test_a_metered_assistant_without_the_ledger_is_still_refused_by_the_loader_and_a_free_one_is_unchanged():
    data = {
        "engines": {
            "f": {"kind": "openai-compatible", "base_url": "https://api.groq.com/openai/v1", "billing": "free", "model": "x", "tier": "C", "enabled": True},
            "p": {"kind": "openai-compatible", "base_url": "https://api.z.ai/api/paas/v4", "billing": "metered", "model": "glm-4.5-air", "tier": "C",
                  "credential_secret_ref": "env:K_D287", "enabled": True},
        },
        "chains": {"default": ["f"]}, "assistants": {"enabled": True, "chain": ["p", "f"]},
        "metered": {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": 10},  # no `enforce: ledger`
    }
    with pytest.raises(engines.EnginesFileError) as caught:
        parse_engines(data)
    assert "assistants run on free engines only" in str(caught.value)
    del data["engines"]["p"], data["assistants"]["chain"][0]
    assert [e.id for e in engines.assistant_chain(parse_engines(data))] == ["f"]
