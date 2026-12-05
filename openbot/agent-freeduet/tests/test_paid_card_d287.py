"""D287: the paid card. Paste a key, type a monthly limit, press Save; one button switches it off.

Nothing here reaches a network (the card's one small test request is replaced in the route tests, and the panel functions do not make
it), and every key is built at run time. The files written are in a folder of the test's own.
"""

from __future__ import annotations

from wrapper_support import WINDOWS  # noqa: E402
import json
import logging
import stat
from decimal import Decimal

import pytest
import yaml
from fastapi.testclient import TestClient

from freeduet import engine_panel as panel
from freeduet.app import app
from freeduet.compatible_engine import adapters_from_config
from freeduet.engine_prices import price_row
from freeduet.engines import load_engines, ordered_chain, paid_gateway_gap
from helpers import MANAGED_TOKEN

KEY = "canary-" + "d287-card-" + "6f20a1c9b8e7"
KEY2 = "canary-" + "d287-two-" + "0b3e7a51d9c4"
AUTH = {"x-openbot-agent-token": MANAGED_TOKEN}
TEAM = ["freeduet", "inbox", "concierge", "chef"]
GOOGLE = "gemini-2.5-flash"
ZAI = "glm-4.5-air"


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    monkeypatch.setenv("MANAGED_AGENT_TOKEN", MANAGED_TOKEN)
    monkeypatch.setenv("FREEDUET_ENGINE_LEDGER_FILE", str(tmp_path / "engine-ledger.json"))
    team = tmp_path / "team.yaml"
    team.write_text("agents:\n" + "".join(f"  - id: {m}\n    name: {m}\n    system_prompt: x\n" for m in TEAM))
    monkeypatch.setenv("FREEDUET_AGENTS_FILE", str(team))
    return tmp_path


def card(id_):
    return next(c for c in panel.panel_state()["providers"] if c["id"] == id_)


def written(data):
    return yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8"))


def refused(**kwargs):
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid("google-paid", **kwargs)
    return caught.value.code


# ── The cap is required: nothing is written without one ──────────────────────────────────────────


@pytest.mark.parametrize("cap, code", [
    (None, "cap_first"), ("", "cap_first"), ("   ", "cap_first"),
    (0, "cap_shape"), ("0", "cap_shape"), (-5, "cap_shape"), ("abc", "cap_shape"), ("1e3", "cap_shape"), (float("nan"), "cap_shape"),
    (float("inf"), "cap_shape"), (True, "cap_shape"), ([9], "cap_shape"), (9.001, "cap_shape"), (1_000_000, "cap_shape"), (0.001, "cap_shape"),
])
def test_save_without_a_usable_cap_is_refused_and_nothing_is_written_not_even_the_key(data, cap, code):
    assert refused(key=KEY, monthly_cap=cap, model=GOOGLE) == code
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


def test_there_is_no_default_cap_a_card_that_was_never_saved_shows_none(data):
    shown = card("google-paid")["paid"]
    assert shown["capMonthly"] is None and shown["capDaily"] is None and shown["spentMonth"] is None
    assert card("google-paid")["enabled"] is False and not (data / "engines.yaml").exists()


def test_nothing_writes_the_nine_dollar_cap_for_the_maintainer_the_card_only_asks_for_it(data):
    panel.save_key("google-paid", KEY)  # a key alone is saved: no limit, no entry, no switch
    state = panel.panel_state()
    assert not (data / "engines.yaml").exists()
    assert card("google-paid")["paid"]["capMonthly"] is None and card("google-paid")["enabled"] is False
    assert state["providers"] and "9" not in json.dumps(card("google-paid")["paid"]["capMonthly"])


# ── A model with no price is refused before it is saved ──────────────────────────────────────────


@pytest.mark.parametrize("model", ["gemini-9-imaginary", "gemini-2.5-flash-preview-x", "GEMINI-2.5-FLASH", "glm-4.5-air", "", None, 5])
def test_a_model_with_no_price_at_this_provider_is_refused_and_nothing_is_written(data, model):
    code = refused(key=KEY, monthly_cap=9, model=model)
    assert code in ("model_no_price", "model_first")
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


def test_the_card_offers_only_models_that_have_a_price_and_says_when_the_prices_were_read(data):
    shown = card("google-paid")["paid"]
    assert GOOGLE in shown["models"] and all(price_row(panel.PROVIDERS["google-paid"].base_url, name) for name in shown["models"])
    assert shown["priceReadOn"] == "2026-12-02" and shown["currency"] == "USD"
    assert ZAI in card("zai-paid")["paid"]["models"] and GOOGLE not in card("zai-paid")["paid"]["models"]


# ── Save: the key, the entry, the person's own words, the backup, the test of the paid gate ──────


def test_save_writes_the_key_to_its_own_file_the_entries_and_the_persons_own_metered_words(data):
    shown = panel.apply_paid("google-paid", key=f"  {KEY}\n", monthly_cap=9, model=GOOGLE, members=["chef"])
    key_path = data / "keys" / "google-paid"
    assert WINDOWS or (stat.S_IMODE(key_path.stat().st_mode) == 0o600 and stat.S_IMODE(key_path.parent.stat().st_mode) == 0o700)  # D293: no mode bits on Windows
    document = written(data)
    assert KEY not in (data / "engines.yaml").read_text(encoding="utf-8") and document["engines"]["google-paid-member"]["credential_secret_ref"] == f"file:{key_path}"
    assert document["metered"] == {"enabled": True, "currency": "USD", "daily_cap": 0.9, "monthly_cap": 9.0, "enforce": "ledger"}
    member, assist = document["engines"]["google-paid-member"], document["engines"]["google-paid-assist"]
    assert (member["billing"], member["kind"], member["format"], member["model"]) == ("metered", "anthropic-compatible", "openai", GOOGLE)
    assert (assist["billing"], assist["kind"], assist["model"]) == ("metered", "openai-compatible", GOOGLE)
    assert "google-paid-assist" in document["assistants"]["chain"]
    assert document["chains"]["chef"][-1] == "google-paid-member" and "google-paid-member" not in document["chains"]["default"]
    assert shown["enabled"] is True and shown["keySaved"] is True and shown["paid"]["capMonthly"] == 9.0 and shown["paid"]["capDaily"] == 0.9


def test_what_save_wrote_is_something_the_router_will_run_and_every_condition_of_the_paid_gate_holds(data):
    panel.apply_paid("google-paid", key=KEY, monthly_cap="9.50", model=GOOGLE, members=["freeduet", "chef"])
    config = load_engines()
    member = config.engines["google-paid-member"]
    assert paid_gateway_gap(member, config) is None and "google-paid-member" in adapters_from_config(config)
    assert config.metered.monthly_cap == 9.5 and config.metered.daily_cap == 0.95 and config.metered.currency == "USD"
    # After the logins and the free engines, whatever order the file lists.
    order = [e.id for e in ordered_chain("chef", config)]
    assert order[-1] == "google-paid-member" and order[0] == "claude-code"


def test_the_daily_limit_is_a_tenth_of_the_monthly_one_rounded_up_to_the_cent(data):
    for cap, daily in (("9", 0.9), ("10", 1.0), ("0.50", 0.05), ("0.01", 0.01), ("33.33", 3.34)):
        panel.apply_paid("google-paid", key=KEY, monthly_cap=cap, model=GOOGLE)
        assert written(data)["metered"]["daily_cap"] == daily, cap


def test_save_keeps_a_backup_of_the_file_it_replaces(data):
    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    panel.apply_paid("google-paid", key=None, monthly_cap=12, model=GOOGLE)  # the saved key is used; a new cap is written
    assert list(data.glob("engines.yaml.bak-*")) and written(data)["metered"]["monthly_cap"] == 12.0


def test_a_second_save_without_a_key_uses_the_saved_one_and_a_missing_key_is_refused(data):
    assert refused(key=None, monthly_cap=9, model=GOOGLE) == "key_first"
    assert refused(key="bad key", monthly_cap=9, model=GOOGLE) == "key_shape"
    assert refused(key=5, monthly_cap=9, model=GOOGLE) == "key_shape"
    assert not (data / "engines.yaml").exists()
    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    assert panel.apply_paid("google-paid", key="", monthly_cap=9, model=GOOGLE)["enabled"] is True


def test_members_are_the_teams_and_none_by_default_and_a_new_cap_keeps_the_ones_already_chosen(data):
    assert refused(key=KEY, monthly_cap=9, model=GOOGLE, members=["nobody"]) == "members_shape"
    assert refused(key=KEY, monthly_cap=9, model=GOOGLE, members="chef") == "members_shape"
    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    assert card("google-paid")["useFor"]["chosen"] == []
    panel.apply_paid("google-paid", monthly_cap=9, model=GOOGLE, members=["inbox"])
    panel.apply_paid("google-paid", monthly_cap=15, model=GOOGLE)
    assert card("google-paid")["useFor"]["chosen"] == ["inbox"]


def test_the_two_paid_cards_share_one_limit_and_a_different_cap_is_never_written_silently(data):
    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    # the card that is not saved yet shows the shared limit now in force and who shares it
    shown = card("zai-paid")["paid"]
    assert shown["sharedCap"] == 9.0 and shown["sharedWith"] == ["google-paid"] and shown["capMonthly"] is None
    # D287 review: a different cap would replace the one the other paid engine lives under: refused, nothing written, until the person ticks
    before = (data / "engines.yaml").read_text(encoding="utf-8")
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid("zai-paid", key=KEY2, monthly_cap=20, model=ZAI)
    assert caught.value.code == "cap_replace" and (data / "engines.yaml").read_text(encoding="utf-8") == before
    assert not (data / "keys" / "zai-paid").exists()  # not even the key
    with pytest.raises(panel.PanelRefused):
        panel.apply_paid("zai-paid", key=KEY2, monthly_cap=20, model=ZAI, replace_cap="yes")  # only a real tick
    panel.apply_paid("zai-paid", key=KEY2, monthly_cap=20, model=ZAI, replace_cap=True)
    assert written(data)["metered"]["monthly_cap"] == 20.0
    assert card("google-paid")["paid"]["capMonthly"] == 20.0 and card("zai-paid")["paid"]["capMonthly"] == 20.0
    assert panel.PROVIDERS["google-paid"].base_url != panel.PROVIDERS["zai-paid"].base_url


def test_the_same_cap_needs_no_tick_and_the_only_paid_card_changes_its_own_cap_freely(data):
    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    panel.apply_paid("google-paid", key=None, monthly_cap=15, model=GOOGLE)  # no other paid engine lives under it
    panel.apply_paid("zai-paid", key=KEY2, monthly_cap=15, model=ZAI)  # the same value: nothing is replaced
    assert written(data)["metered"]["monthly_cap"] == 15.0


def test_a_paid_entry_written_by_hand_counts_as_sharing_the_cap(data):
    (data / "engines.yaml").write_text(yaml.safe_dump({
        "engines": {"my-gw": {"kind": "openai-compatible", "base_url": "https://api.example.test/v1", "billing": "metered", "enabled": True,
                              "model": "x", "credential_secret_ref": "env:SOME_KEY_NAME"}},
        "metered": {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": 5, "enforce": "ledger"},
    }))
    shown = card("google-paid")["paid"]
    assert shown["sharedCap"] == 5.0 and shown["sharedByHand"] == 1
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    assert caught.value.code in ("cap_replace", "file_is_yours")  # a file with entries of the person's own is theirs: the panel never writes it


def test_the_free_google_card_is_unchanged_and_the_paid_one_has_its_own_key(data):
    panel.save_key("google", KEY2)
    shown = panel.apply_change("google", enabled=True, model="gemini-2.5-flash")
    assert written(data)["engines"]["google-member"]["billing"] == "free" and shown["paid"] is None
    assert card("google-paid")["keySaved"] is False
    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    assert written(data)["engines"]["google-member"]["billing"] == "free"
    assert (data / "keys" / "google").read_text(encoding="utf-8").strip() == KEY2 and (data / "keys" / "google-paid").read_text(encoding="utf-8").strip() == KEY


def test_a_paid_card_cannot_be_written_as_a_free_one(data):
    panel.save_key("google-paid", KEY)
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_change("google-paid", enabled=True, model=GOOGLE)
    assert caught.value.code == "paid_card" and not (data / "engines.yaml").exists()
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid("groq", key=KEY, monthly_cap=9, model="m")
    assert caught.value.code == "not_paid_card"


@pytest.mark.parametrize("id_", ["anonrouter"])
def test_a_paid_card_that_is_blocked_stays_blocked(data, id_):  # D303: Kimi opened; AnonRouter's own pages were not read
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid(id_, key=KEY, monthly_cap=9, model="m")
    assert caught.value.code == "paid" and card(id_)["blocked"] == "paid" and card(id_)["paid"] is None
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


def test_a_file_the_person_wrote_themselves_is_never_touched(data, monkeypatch):
    own = data / "mine.yaml"
    own.write_text("engines: {}\n")
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(own))
    assert refused(key=KEY, monthly_cap=9, model=GOOGLE) == "file_is_yours"
    with pytest.raises(panel.PanelRefused):
        panel.switch_off_paid("google-paid")
    assert own.read_text(encoding="utf-8") == "engines: {}\n" and not (data / "keys").exists()


# ── The key is never shown ───────────────────────────────────────────────────────────────────────


def test_the_key_is_in_no_card_no_return_value_and_no_file_but_its_own(data):
    shown = panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE)
    assert KEY not in json.dumps(shown) and KEY not in json.dumps(panel.panel_state())
    holders = [p for p in data.rglob("*") if p.is_file() and KEY in p.read_text(errors="replace")]
    assert holders == [data / "keys" / "google-paid"]


@pytest.fixture
def client(data, monkeypatch):
    async def fake_test(provider_id, *args, **kwargs):
        return {"ok": True, "code": "ok"}

    monkeypatch.setattr(panel, "test_provider", fake_test)
    with TestClient(app) as test_client:
        yield test_client


def test_the_routes_never_return_or_log_the_key_and_the_answer_carries_the_test(client, data, caplog):
    caplog.set_level(logging.DEBUG)
    saved = client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE, "members": ["chef"]}, headers=AUTH)
    bad = client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": None, "model": GOOGLE}, headers=AUTH)
    off = client.delete("/engines/panel/google-paid/paid", headers=AUTH)
    listed = client.get("/engines/panel", headers=AUTH)
    assert [r.status_code for r in (saved, bad, off, listed)] == [200, 400, 200, 200]
    assert saved.json()["test"] == {"ok": True, "code": "ok"} and saved.json()["provider"]["paid"]["capMonthly"] == 9.0
    assert bad.json() == {"error": "cap_first"}
    for answer in (saved, bad, off, listed):
        assert KEY not in answer.text
    assert KEY not in caplog.text
    assert [c.status_code for c in (client.put("/engines/panel/google-paid/paid", json={}),)] == [401]  # the deployment token is required


def test_save_takes_effect_at_the_next_message_and_the_switch_off_stops_the_engine_at_once(client, data):
    assert "google-paid-member" not in app.state.engine_router.adapters
    client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE, "members": ["chef"]}, headers=AUTH)
    assert "google-paid-member" in app.state.engine_router.adapters
    assert "google-paid-member" in {e["id"] for e in client.get("/engines", headers=AUTH).json()["engines"]}
    off = client.delete("/engines/panel/google-paid/paid", headers=AUTH)
    assert off.status_code == 200 and off.json()["provider"]["enabled"] is False
    assert "google-paid-member" not in app.state.engine_router.adapters
    config = load_engines()
    assert [e.id for e in ordered_chain("chef", config) if e.billing == "metered"] == []
    assert config.engines["google-paid-member"].enabled is False and config.metered.enabled is False
    assert card("google-paid")["keySaved"] is True  # the key stays: switching on again asks for a limit anyway


def test_switching_one_card_off_leaves_the_other_and_the_shared_limit_on(client, data):
    client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE}, headers=AUTH)
    client.put("/engines/panel/zai-paid/paid", json={"key": KEY2, "monthlyCap": 9, "model": ZAI}, headers=AUTH)
    client.delete("/engines/panel/google-paid/paid", headers=AUTH)
    assert load_engines().metered.enabled is True
    assert "zai-paid-member" in app.state.engine_router.adapters and "google-paid-member" not in app.state.engine_router.adapters
    client.delete("/engines/panel/zai-paid/paid", headers=AUTH)
    assert load_engines().metered.enabled is False


def test_removing_the_key_of_a_paid_card_switches_it_off(client, data):
    client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE}, headers=AUTH)
    assert client.delete("/engines/panel/google-paid/key", headers=AUTH).status_code == 200
    assert card("google-paid")["enabled"] is False and "google-paid-member" not in app.state.engine_router.adapters


def test_a_failed_test_does_not_unsave_the_card_and_says_which_word_failed(client, data, monkeypatch):
    async def rejected(provider_id, *args, **kwargs):
        return {"ok": False, "code": "key_rejected"}

    monkeypatch.setattr(panel, "test_provider", rejected)
    answer = client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE}, headers=AUTH)
    assert answer.status_code == 200 and answer.json()["test"] == {"ok": False, "code": "key_rejected"}
    assert card("google-paid")["enabled"] is True


# ── What the card shows about money ──────────────────────────────────────────────────────────────


def test_the_card_shows_what_was_spent_today_and_this_month_and_why_it_is_held(data):
    from freeduet.engine_adapter import Usage
    from freeduet.engine_state import ledger_file
    from freeduet.ledger import shared

    panel.apply_paid("google-paid", key=KEY, monthly_cap=10, model=GOOGLE)  # a daily limit of 1.00
    ledger = shared(ledger_file())
    ledger.record("google-paid-member", Usage(input_tokens=10, output_tokens=5, cost=Decimal("0.40"), currency="USD"), "USD")
    shown = card("google-paid")["paid"]
    assert (shown["spentToday"], shown["spentMonth"], shown["held"]) == (0.4, 0.4, None)
    ledger.record("google-paid-member", Usage(input_tokens=10, output_tokens=5, cost=Decimal("0.70"), currency="USD"), "USD")
    shown = card("google-paid")["paid"]
    assert shown["spentMonth"] == 1.1 and shown["held"] == "daily"
    assert shown["heldUntil"] and shown["heldUntil"].endswith("UTC")
    ledger.record("google-paid-member", Usage(input_tokens=10, output_tokens=5), "USD")  # a turn with no stated cost
    assert card("google-paid")["paid"]["unknownTurns"] == 1


# ── D287 review: the Save's own test request costs money and is written down ───────────────────────


def test_the_save_test_request_is_counted_from_the_providers_usage_and_written_to_the_ledger(data, monkeypatch):
    import httpx

    from freeduet.engine_prices import UsageMeter

    body = (
        'data: {"choices":[{"delta":{"content":"ok"}}]}\n\n'
        'data: {"choices":[],"usage":{"prompt_tokens":9,"completion_tokens":3,"total_tokens":1500}}\n\n'
        "data: [DONE]\n\n"
    )
    seen = []

    def serve(request):
        seen.append(json.loads(request.content))
        return httpx.Response(200, content=body.encode(), headers={"content-type": "text/event-stream"})

    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE, members=None)
    meter = UsageMeter()
    import asyncio

    result = asyncio.run(panel.test_provider("google-paid", transport=httpx.MockTransport(serve), meter=meter))
    assert result == {"ok": True, "code": "ok"}
    assert seen[0]["stream_options"] == {"include_usage": True}
    # a thinking model lists its thoughts in the total only: 1500 - 9 = 1491 output tokens, not 3
    assert (meter.input, meter.output, meter.complete) == (9, 1491, True)


def test_a_save_test_whose_usage_cannot_be_read_is_counted_at_its_bound_never_at_8_tokens(data):
    import asyncio

    import httpx

    from freeduet.engine_prices import UsageMeter

    def serve(request):
        return httpx.Response(200, content=b'data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n',
                              headers={"content-type": "text/event-stream"})

    panel.apply_paid("google-paid", key=KEY, monthly_cap=9, model=GOOGLE, members=None)
    meter = UsageMeter()
    asyncio.run(panel.test_provider("google-paid", transport=httpx.MockTransport(serve), meter=meter))
    assert meter.complete and meter.bounded == 1 and meter.output == panel.TEST_OUTPUT_BOUND


def test_the_route_writes_the_save_tests_cost_into_the_ledger(data, monkeypatch):
    from freeduet.engine_prices import UsageMeter
    from freeduet.ledger import shared

    async def fake_test(provider_id, *args, meter: UsageMeter | None = None, **kwargs):
        meter.add(1_000_000, 100_000)  # 1M tokens in and 100k out
        return {"ok": True, "code": "ok"}

    monkeypatch.setattr(panel, "test_provider", fake_test)
    with TestClient(app) as client:
        answer = client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE}, headers=AUTH)
        assert answer.status_code == 200
    row = price_row(card("google-paid")["baseUrl"], GOOGLE)
    expected = (Decimal(1_000_000) * row.input + Decimal(100_000) * row.output) / Decimal(1_000_000)
    from freeduet.ledger import Limits

    month = shared(data / "engine-ledger.json").view(panel._provider("google-paid").assist_id, Limits("USD", Decimal(100), Decimal(100)))["month"]
    assert Decimal(str(month["spent"])) == expected


def test_the_clear_button_ends_an_unknown_cost_hold_and_only_that_one(data, client):
    from freeduet.engine_adapter import Usage
    from freeduet.ledger import shared

    client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE}, headers=AUTH)
    ledger = shared(data / "engine-ledger.json")
    ledger.record("google-paid-member", Usage(input_tokens=5, output_tokens=5), "USD")  # answered, no cost: unknown
    assert card("google-paid")["paid"]["held"] == "unknown" and card("google-paid")["paid"]["unknownTurns"] == 1
    assert client.post("/engines/panel/google-paid/paid/clear-unknown").status_code == 401  # the deployment token is required
    answer = client.post("/engines/panel/google-paid/paid/clear-unknown", headers=AUTH)
    assert answer.status_code == 200 and answer.json()["cleared"] == 1
    assert answer.json()["provider"]["paid"]["held"] is None and card("google-paid")["paid"]["unknownTurns"] == 0
    assert client.post("/engines/panel/google/paid/clear-unknown", headers=AUTH).status_code in (400, 409, 422)  # not a paid card


# ── D287 review: OpenAI and xAI open like Z.ai and Google paid ───────────────────────────────────────────


@pytest.mark.parametrize("id_, model, base", [("openai-api", "gpt-6-luna", "https://api.openai.com/v1"), ("xai", "grok-4.3", "https://api.x.ai/v1")])
def test_openai_and_xai_open_like_the_other_paid_cards_with_a_key_a_cap_and_a_priced_model(data, id_, model, base):
    assert card(id_)["blocked"] is None and card(id_)["paid"]["models"] and model in card(id_)["paid"]["models"]
    assert refused_for(id_, key=KEY, monthly_cap=None, model=model) == "cap_first" and not (data / "engines.yaml").exists()
    assert refused_for(id_, key=KEY, monthly_cap=9, model="gpt-0-unpriced") == "model_no_price"
    panel.apply_paid(id_, key=KEY, monthly_cap=9, model=model)
    shown = written(data)
    assert shown["engines"][f"{id_}-member"]["base_url"] == base and shown["engines"][f"{id_}-member"]["format"] == "openai"
    assert shown["engines"][f"{id_}-assist"]["billing"] == "metered" and shown["metered"]["enforce"] == "ledger"
    assert KEY not in json.dumps(card(id_))
    assert price_row(base, model) is not None


def refused_for(id_, **kwargs):
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_paid(id_, **kwargs)
    return caught.value.code


@pytest.mark.parametrize("base, field, other", [
    ("https://api.openai.com/v1", "max_completion_tokens", "max_tokens"), ("https://api.x.ai/v1", "max_completion_tokens", "max_tokens"),
    ("https://api.z.ai/api/paas/v4", "max_tokens", "max_completion_tokens"),
    ("https://generativelanguage.googleapis.com/v1beta/openai", "max_tokens", "max_completion_tokens"),
])
def test_the_output_limit_goes_under_the_name_each_provider_documents(base, field, other):
    from freeduet.engine_prices import limit_field

    assert limit_field(base) == field != other


def test_the_clear_button_clears_only_the_pressed_cards_engines(data, client):
    from freeduet.engine_adapter import Usage
    from freeduet.ledger import shared

    client.put("/engines/panel/google-paid/paid", json={"key": KEY, "monthlyCap": 9, "model": GOOGLE}, headers=AUTH)
    ledger = shared(data / "engine-ledger.json")
    ledger.record("google-paid-member", Usage(input_tokens=5, output_tokens=5), "USD")
    ledger.record("zai-paid-member", Usage(input_tokens=5, output_tokens=5), "USD")
    answer = client.post("/engines/panel/google-paid/paid/clear-unknown", headers=AUTH)
    assert answer.json()["cleared"] == 1  # the other card's unknown turn was not touched
    assert card("google-paid")["paid"]["unknownTurns"] == 1  # the month's figure still shows the other engine's turn
    assert client.post("/engines/panel/zai-paid/paid/clear-unknown", headers=AUTH).json()["cleared"] == 1  # its own turn, cleared by its own button
