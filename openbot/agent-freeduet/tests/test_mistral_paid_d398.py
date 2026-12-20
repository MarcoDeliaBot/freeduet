"""D398: the Mistral paid card (Mistral 5 Nano and Mistral 5 Flash, public preview of 17 December 2026).

No network, and every key is built at run time.
"""

from __future__ import annotations

import json
from decimal import Decimal

import pytest

from freeduet import engine_panel as panel
from freeduet.engine_prices import price_row

KEY = "canary-" + "d398-mistral-" + "7e41c0a95b2d"
TEAM = ["freeduet", "inbox", "concierge", "chef"]
BASE = "https://api.mistral.ai/v1"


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


def test_the_card_is_paid_fixed_off_and_in_no_chain_until_the_person_saves_it(data):
    provider = panel.PROVIDERS["mistral-api"]
    assert (provider.tag, provider.base_url, provider.blocked, provider.address_fixed) == ("paid", BASE, None, True)
    c = card("mistral-api")
    assert (c["tag"], c["blocked"], c["enabled"], c["keySaved"], c["forMembers"]) == ("paid", None, False, False, True)
    assert set(c["paid"]["models"]) == {"mistral-5-nano", "mistral-5-0-nano", "mistral-5-flash", "mistral-5-0-flash"}
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()
    # The free Mistral card (helpers only) is a different card and stays free.
    assert panel.PROVIDERS["mistral"].tag == "free" and panel.PROVIDERS["mistral"].member_base is None


def test_the_prices_are_the_release_notes_and_the_models_have_no_other_row():
    nano = price_row(BASE, "mistral-5-nano")
    flash = price_row(BASE, "mistral-5-flash")
    assert (nano.input, nano.cached_input, nano.cache_write, nano.output) == (Decimal("0.105"), Decimal("0.0125"), None, Decimal("0.30"))
    assert (flash.input, flash.cached_input, flash.cache_write, flash.output) == (Decimal("0.21"), Decimal("0.025"), None, Decimal("0.60"))
    assert price_row(BASE, "mistral-5-0-nano") is not None and price_row(BASE, "mistral-5-0-flash") is not None
    assert price_row(BASE, "mistral-large-latest") is None


@pytest.mark.parametrize(
    "kwargs, code",
    [
        (dict(key=KEY, monthly_cap=None, model="mistral-5-nano"), "cap_first"),
        (dict(key=None, monthly_cap=9, model="mistral-5-nano"), "key_first"),
        (dict(key=KEY, monthly_cap=9, model="mistral-large-latest"), "model_no_price"),
    ],
)
def test_it_saves_only_with_a_cap_a_key_and_a_priced_model(data, kwargs, code):
    with pytest.raises(panel.PanelRefused) as refused:
        panel.apply_paid("mistral-api", **kwargs)
    assert refused.value.code == code
    assert not (data / "engines.yaml").exists()


def test_saved_it_is_metered_ledger_enforced_and_never_first_in_a_chain(data):
    panel.apply_paid("mistral-api", key=KEY, monthly_cap=9, model="mistral-5-flash")
    import yaml

    shown = yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8"))
    assert shown["engines"]["mistral-api-member"]["base_url"] == BASE and shown["engines"]["mistral-api-member"]["model"] == "mistral-5-flash"
    assert shown["engines"]["mistral-api-assist"]["billing"] == "metered" and shown["metered"]["enforce"] == "ledger"
    assert KEY not in json.dumps(card("mistral-api"))
    for name, chain in shown["chains"].items():
        assert chain and not chain[0].startswith("mistral-api"), (name, chain)
