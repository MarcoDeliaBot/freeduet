"""D286, as D287 changed it: the paid-credit cards are shown. D287 (2 December 2026) opened Z.ai (paid) and Google (paid), whose pricing
pages were read; the Anthropic API, OpenAI and xAI stay BLOCKED with the word `no_price` (their pricing pages could not be read), which
these tests pin. The cards that opened are tested in test_paid_credits_d287.py and test_paid_card_d287.py. What follows is the text of D286.

The paid-credit cards (xAI, OpenAI API, Z.ai paid, Google paid, Anthropic API) are shown and stay blocked.

A paid engine runs only when the maintainer's switch is open (`PAID_GATEWAYS_OPEN`), the person's own `metered:` words hold and a kind
reports a verified cost (`COST_REPORTING_KINDS`). None of that is true in this release, so a card that wrote a key, an entry and a cap
would write words that run nothing. These tests pin that: nothing is written by a paid card, a hand-written paid entry is never in a
chain, the router never puts a paid engine before a login or a free engine, and no key is in any answer. Every key is built at run time.
"""

from __future__ import annotations

import asyncio
import json

import pytest

from freeduet import engine_panel as panel
from freeduet import engines as engines_mod
from freeduet.engines import ordered_chain, parse_engines

PAID_IDS = ("anthropic-api", "xai", "openai-api")  # D287: the three whose price page could not be read stay blocked
KEY = "canary-" + "d286-key-" + "5b2e90c4a7d13f68"


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    return tmp_path


def card(id_):
    return next(c for c in panel.panel_state()["providers"] if c["id"] == id_)


@pytest.mark.parametrize("id_", PAID_IDS)
def test_a_paid_card_is_shown_paid_and_blocked_and_never_on(data, id_):
    c = card(id_)
    assert (c["tag"], c["blocked"], c["enabled"], c["forMembers"], c["forAssistants"], c["keySaved"]) == (
        "paid", "no_price", False, False, False, False)
    assert json.dumps(c).count(KEY) == 0


@pytest.mark.parametrize("id_", PAID_IDS)
def test_a_paid_card_refuses_a_key_a_switch_a_cap_and_a_test_and_writes_nothing(data, id_):
    calls = (
        lambda: panel.save_key(id_, KEY),
        lambda: panel.apply_change(id_, enabled=True, model="m"),
        lambda: panel.apply_change(id_, enabled=True, model="m", monthly_cap=10),
    )
    for call in calls:
        with pytest.raises((panel.PanelRefused, TypeError)) as caught:
            call()
        if isinstance(caught.value, panel.PanelRefused):
            assert caught.value.code == "no_price"
    with pytest.raises(panel.PanelRefused) as caught:
        asyncio.run(panel.test_provider(id_))
    assert caught.value.code == "no_price"
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


def test_the_two_google_cards_have_their_own_key_file_and_the_paid_one_is_not_the_free_one(data):
    free, paid = panel.PROVIDERS["google"], panel.PROVIDERS["google-paid"]
    assert free.base_url == paid.base_url and free.blocked is None and paid.blocked is None and paid.paid and not free.paid
    assert panel.key_file(free) != panel.key_file(paid)
    panel.save_key("google", KEY)
    assert card("google")["keySaved"] is True and card("google-paid")["keySaved"] is False


def test_xai_has_light_assistants_only_no_member_entry_because_its_anthropic_address_was_not_tried_with_claude_code():
    assert panel.PROVIDERS["xai"].member_base is None and panel.PROVIDERS["xai"].base_url == "https://api.x.ai/v1"


@pytest.mark.parametrize("billing_first", [True, False])
def test_the_router_never_puts_a_paid_engine_before_a_login_or_a_free_engine_without_own_order(billing_first):
    engines = {
        "paid": {"kind": "anthropic-compatible", "base_url": "https://api.example.invalid/v1", "credential_secret_ref": "env:K",
                 "format": "openai", "billing": "metered", "model": "m", "enabled": True},
        "free": {"kind": "anthropic-compatible", "base_url": "https://api.example.invalid/v2", "credential_secret_ref": "env:K",
                 "format": "openai", "billing": "free", "model": "m", "enabled": True, "tier": "C"},
        "login": {"kind": "cli", "command": "claude", "billing": "subscription", "tier": "A", "enabled": True},
    }
    chain = ["paid", "free", "login"] if billing_first else ["login", "free", "paid"]
    config = parse_engines({
        "engines": engines, "chains": {"default": chain, "chef": chain},
        "metered": {"enabled": True, "daily_cap": 2, "monthly_cap": 9, "enforce": "ledger", "currency": "USD"},
    })
    order = [e.id for e in ordered_chain("chef", config)]
    assert order[:2] == ["login", "free"]  # logins, then free, whatever order the file wrote
    assert "paid" not in order[:2]


def test_a_paid_gateway_does_not_run_even_with_the_persons_words_and_caps_in_this_release():
    config = parse_engines({
        "engines": {"paid": {"kind": "anthropic-compatible", "base_url": "https://api.example.invalid/v1", "credential_secret_ref": "env:K",
                             "format": "openai", "billing": "metered", "model": "m", "enabled": True}},
        "chains": {"default": ["paid"]},
        "metered": {"enabled": True, "daily_cap": 2, "monthly_cap": 9, "enforce": "ledger", "currency": "USD"},
    })
    assert engines_mod.PAID_GATEWAYS_OPEN is False and dict(engines_mod.COST_REPORTING_KINDS) == {}  # the closed gate of D286 (conftest)
    assert engines_mod.exclusion_reason(config.engines["paid"], config) is not None
