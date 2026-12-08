"""D308: the llamacpp card is also a member route: a local server in the OpenAI format, keyless, at the card's own address."""

from __future__ import annotations

import pytest

from freeduet import engine_panel as panel
from freeduet.engines import load_engines, ordered_chain
from helpers import MANAGED_TOKEN

TEAM = ["freeduet", "inbox"]


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    monkeypatch.setenv("MANAGED_AGENT_TOKEN", MANAGED_TOKEN)
    team = tmp_path / "team.yaml"
    team.write_text("agents:\n" + "".join(f"  - id: {m}\n    name: {m}\n    system_prompt: x\n" for m in TEAM))
    monkeypatch.setenv("FREEDUET_AGENTS_FILE", str(team))
    return tmp_path


def _card(id_):
    return next(c for c in panel.panel_state()["providers"] if c["id"] == id_)


def test_the_card_is_offered_for_members(data):
    assert _card("llamacpp")["forMembers"] is True


def test_the_member_entry_is_keyless_local_openai_format_at_the_cards_address(data):
    panel.apply_change("llamacpp", enabled=True, model="bonsai")
    entry = load_engines().engines["llamacpp-member"]
    assert entry.format == "openai"
    assert entry.no_key is True and entry.credential_secret_ref is None
    assert entry.billing == "free"  # local: never metered
    assert entry.base_url == "http://host.docker.internal:8080/v1"  # /v1 kept: the hop posts to {base}/chat/completions
    assert entry.enabled is True


def test_a_chosen_address_is_kept_with_its_v1(data):
    panel.apply_change("llamacpp", enabled=True, model="m", base_url="http://127.0.0.1:1234/v1/")
    assert load_engines().engines["llamacpp-member"].base_url == "http://127.0.0.1:1234/v1"


def test_the_helpers_entry_is_unchanged(data):
    panel.apply_change("llamacpp", enabled=True, model="m")
    assistant = load_engines().engines["llamacpp-assist"]
    assert assistant.base_url == "http://host.docker.internal:8080/v1" and assistant.kind == "openai-compatible"


def test_the_entry_joins_every_chain_after_logins_and_before_paid(data):
    panel.apply_change("llamacpp", enabled=True, model="m")
    config = load_engines()
    assert all("llamacpp-member" in ids for ids in config.chains.values())
    # Put it first and a paid and a login entry around it: the router still sorts logins, free, paid.
    from dataclasses import replace

    local = config.engines["llamacpp-member"]
    paid = replace(local, id="paid-x", billing="metered", no_key=False)
    login = next((e for e in config.engines.values() if e.billing == "subscription"), None)
    engines = {**config.engines, "paid-x": paid}
    chains = {**config.chains, "freeduet": ("paid-x", "llamacpp-member", *([login.id] if login else []))}
    ordered = [e.id for e in __import__("freeduet.engines", fromlist=["order_logins_first"]).order_logins_first(
        [engines[i] for i in chains["freeduet"]])]
    assert ordered.index("llamacpp-member") < ordered.index("paid-x")
    if login:
        assert ordered.index(login.id) < ordered.index("llamacpp-member")
    assert callable(ordered_chain)


def test_a_network_address_keeps_the_helpers_entry_and_no_member_entry(data):
    panel.apply_change("llamacpp", enabled=True, model="m")
    panel.apply_change("llamacpp", base_url="http://192.168.1.20:8080/v1", model="m")
    config = load_engines()
    assert "llamacpp-member" not in config.engines
    assert not any("llamacpp-member" in ids for ids in config.chains.values())
    assert config.engines["llamacpp-assist"].base_url == "http://192.168.1.20:8080/v1"
