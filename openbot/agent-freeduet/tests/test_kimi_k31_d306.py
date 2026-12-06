"""D306: Kimi K3.1 Pro and K3.1 Pro Highspeed have price rows, the Kimi card offers them, and the Moonshot request rules reach them.

No network: a fake provider on 127.0.0.1 answers the hop test.
"""

from __future__ import annotations

import asyncio
import json
from decimal import Decimal

import httpx
import pytest

from freeduet import engine_panel as panel
from freeduet import engine_prices, system_role_proxy
from freeduet.engine_prices import UsageMeter, price_row, turn_cost
from test_paid_card_d299 import data  # noqa: F401  (the fixture: a data folder with a team file)
from test_openai_format import CLI_HEADERS, Upstream, chunk, messages_request

KIMI = "https://api.moonshot.ai/v1"
NEW = ("kimi-k3.1-pro", "kimi-k3.1-pro-highspeed")


def test_both_new_ids_have_the_rates_read_on_2026_12_06():
    # USD per 1M tokens (input, cached input, 5-minute cache write, output), https://platform.kimi.ai/docs/pricing/chat.
    for model, rates in (("kimi-k3.1-pro", ("2.00", "0.20", "2.00", "10.00")), ("kimi-k3.1-pro-highspeed", ("4.00", "0.20", "4.00", "20.00"))):
        row = price_row(KIMI, model)
        assert (row.input, row.cached_input, row.cache_write, row.output) == tuple(Decimal(x) for x in rates), model
        assert row.read_on == "2026-12-06" and row.source == "https://platform.kimi.ai/docs/pricing/chat"
    raw = json.loads(engine_prices.PRICES_FILE.read_text(encoding="utf-8"))
    notes = {r["model"]: r["note"] for r in raw["rows"]}
    assert "4.00 for 1 hour" in notes["kimi-k3.1-pro"] and "8.00 for 1 hour" in notes["kimi-k3.1-pro-highspeed"]
    assert all("JavaScript" in notes[m] for m in NEW)
    k3 = price_row(KIMI, "kimi-k3")  # unchanged
    assert (k3.input, k3.cached_input, k3.cache_write, k3.output, k3.read_on) == (Decimal(3), Decimal("0.30"), Decimal(3), Decimal(15), "2026-12-04")


def test_the_cost_of_a_sample_turn_is_worked_out_by_hand():
    # 1,000,000 prompt tokens: 400,000 cache reads, 100,000 cache writes, 500,000 plain; 50,000 output.
    # kimi-k3.1-pro:           400k x 0.20 + 100k x 2.00 + 500k x 2.00 + 50k x 10.00 = 0.08 + 0.20 + 1.00 + 0.50 = 1.78
    # kimi-k3.1-pro-highspeed: 400k x 0.20 + 100k x 4.00 + 500k x 4.00 + 50k x 20.00 = 0.08 + 0.40 + 2.00 + 1.00 = 3.48
    for model, cost in (("kimi-k3.1-pro", "1.78"), ("kimi-k3.1-pro-highspeed", "3.48")):
        meter = UsageMeter()
        meter.add(1_000_000, 50_000, 400_000, 100_000)
        assert turn_cost(price_row(KIMI, model), meter) == Decimal(cost), model


def test_the_kimi_card_lists_both_and_only_priced_models_cheapest_first(data):
    models = next(c for c in panel.panel_state()["providers"] if c["id"] == "kimi-api")["paid"]["models"]
    assert models == ["kimi-k3.1-pro", "kimi-k3", "kimi-k3.1-pro-highspeed"]  # by input price: 2.00, 3.00, 4.00
    assert all(price_row(KIMI, name) for name in models)
    from freeduet.engines import GAP_PRICE
    from test_paid_card_d299 import _hand_written_kimi

    assert all(_hand_written_kimi(name) != GAP_PRICE for name in NEW)  # a hand-written entry for either has no price gap
    panel.apply_paid("kimi-api", key="canary-" + "d306-" + "5f1e9c27a0b4", monthly_cap=9, model="kimi-k3.1-pro")  # accepted: priced
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid("kimi-api", key="canary-" + "d306-" + "5f1e9c27a0b4", monthly_cap=9, model="kimi-k3.1-pro-turbo")
    assert caught.value.code == "model_no_price"


@pytest.mark.parametrize("model", ["kimi-k3", *NEW])
def test_the_moonshot_request_shape_is_the_same_for_every_k3_model(monkeypatch, model):
    # The rule (`openai_bridge.for_moonshot`, `limit_field`) matches the exact host, not the model name, so both new ids get it.
    monkeypatch.setattr(system_role_proxy, "host_of", lambda _base: "api.moonshot.ai")
    monkeypatch.setattr(engine_prices, "host_of", lambda _base: "api.moonshot.ai")
    request = messages_request(temperature=0.3, top_p=0.8, max_tokens=500)

    async def go():
        reply = [chunk({"role": "assistant", "content": "Hi"}), chunk({}, "stop", {"prompt_tokens": 5, "completion_tokens": 2}), "data: [DONE]\n\n"]
        async with Upstream((200, reply)) as up:
            async with system_role_proxy.SystemRoleProxy(up.url, openai_format=True, pinned_model=model, meter=UsageMeter()) as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    await client.post(f"{hop.url}/v1/messages?beta=true", json=request, headers=CLI_HEADERS)
            return up.requests[0][2]

    sent = asyncio.run(go())
    assert sent["model"] == model and sent["max_completion_tokens"] == 500 and "max_tokens" not in sent
    assert "temperature" not in sent and "top_p" not in sent
