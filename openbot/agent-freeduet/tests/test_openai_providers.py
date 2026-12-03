"""D273 phase 2: the Kilo Gateway, AnonRouter and Z.ai cards, on phase 1's OpenAI-format path.

Nothing here reaches a network: the cards' requests go through an httpx mock transport, the turns through a fake OpenAI-format
server of this test's own on 127.0.0.1, and every key is invented (built at run time). No real provider was asked.
"""

from __future__ import annotations

import asyncio
import json

import httpx
import pytest
import yaml

from freeduet import engine_panel as panel
from freeduet import engines as engines_mod
from freeduet.compatible_engine import adapters_from_config
from freeduet.engines import (
    GAP_COST,
    GAP_SETUP,
    EnginesFileError,
    ordered_chain,
    paid_gateway_gap,
    parse_engines,
)
from test_openai_format import TEXT, Upstream, ask, messages_request

KEY = "canary-" + "prov2-key-" + "8c41d7e0a9b35f62"
KILO = "https://ai-gateway.kilo.ai/api/v1"
ZAI = "https://api.z.ai/api/paas/v4"
ANON = "https://api.anonrouter.ai/v1"


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    team = tmp_path / "team.yaml"
    team.write_text("agents:\n" + "".join(f"  - id: {m}\n    name: {m}\n    system_prompt: x\n" for m in ("freeduet", "chef")))
    monkeypatch.setenv("FREEDUET_AGENTS_FILE", str(team))
    return tmp_path


def card(id_):
    return next(c for c in panel.panel_state()["providers"] if c["id"] == id_)


def entry(base, model, **over):
    return {"kind": "anthropic-compatible", "base_url": base, "credential_secret_ref": "env:K", "format": "openai",
            "billing": "free", "model": model, "enabled": False, **over}


def load(engine):
    return parse_engines({"engines": {"g": engine}, "chains": {"default": ["g"]}})


def strict_load(engine):
    """D278: the loader keeps an entry the free-model guards refuse (`refused_free`); these tests read the guards' own refusal."""
    return parse_engines({"engines": {"g": engine}, "chains": {"default": ["g"]}}, strict_guards=True)


# ── Defaults ─────────────────────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(("id_", "base", "model"), [("kilo", KILO, "kilo-auto/free"), ("zai", ZAI, "glm-4.7-flash")])
def test_a_free_card_is_off_free_for_members_and_for_assistants_with_a_fixed_address(data, id_, base, model):
    c = card(id_)
    assert (c["enabled"], c["keySaved"], c["needsKey"], c["tag"], c["cloud"]) == (False, False, True, "free", True)
    assert c["forMembers"] is True and c["forAssistants"] is True and c["addressFixed"] is True and c["baseUrl"] == base
    assert c["useFor"] == {"available": ["freeduet", "chef"], "chosen": []}


@pytest.mark.parametrize(("id_", "base", "model"), [("kilo", KILO, "kilo-auto/free"), ("zai", ZAI, "glm-4.7-flash")])
def test_switching_on_writes_a_free_tier_c_openai_format_entry_in_no_chain_and_never_first(data, id_, base, model):
    panel.save_key(id_, KEY)
    panel.apply_change(id_, enabled=True, model=model)
    text = (data / "engines.yaml").read_text(encoding="utf-8")
    document = yaml.safe_load(text)
    member = document["engines"][f"{id_}-member"]
    assert (member["kind"], member["format"], member["billing"], member["tier"], member["base_url"], member["model"]) == (
        "anthropic-compatible", "openai", "free", "C", base, model)
    assert KEY not in text and f"{id_}-member" not in document["chains"]["default"]
    panel.apply_change(id_, members=["chef"])
    config = parse_engines(yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8")))
    ids = [e.id for e in ordered_chain("chef", config)]
    assert f"{id_}-member" in ids and ids[0] != f"{id_}-member"  # D115


def test_anonrouter_is_shown_paid_and_cannot_be_switched_on_or_given_a_key_from_the_page(data):
    c = card("anonrouter")
    assert (c["tag"], c["blocked"], c["enabled"], c["forMembers"], c["baseUrl"]) == ("paid", "paid", False, False, ANON)
    for call in (lambda: panel.save_key("anonrouter", KEY), lambda: panel.apply_change("anonrouter", enabled=True, model="m")):
        with pytest.raises(panel.PanelRefused) as caught:
            call()
        assert caught.value.code == "paid"
    assert not (data / "engines.yaml").exists() and not (data / "keys").exists()


@pytest.mark.parametrize(("id_", "model"), [("kilo", "anthropic/claude-sonnet"), ("kilo", "kilo-auto/balanced"), ("zai", "glm-4.7"), ("zai", "glm-4.5-air")])
def test_a_card_refuses_a_model_that_is_not_free_and_writes_nothing(data, id_, model):
    panel.save_key(id_, KEY)
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_change(id_, enabled=True, model=model)
    assert caught.value.code == "model_not_listed_free" and not (data / "engines.yaml").exists()


# ── The loader's guards ──────────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("model", ["kilo-auto/free", "z-ai/glm-4.7-flash:free", "x:free"])
def test_a_free_entry_at_kilo_may_name_the_free_router_or_a_free_id(model):
    assert load(entry(KILO, model)).engines["g"].format == "openai"


@pytest.mark.parametrize("model", ["kilo-auto/balanced", "anthropic/claude-sonnet-4", "x:free,y", "kilo-auto/free,x"])  # D278: a placeholder on an entry that is off is not judged
def test_a_free_entry_at_kilo_naming_any_other_model_is_refused(model):
    with pytest.raises(EnginesFileError) as caught:
        strict_load(entry(KILO, model))
    assert "Kilo Gateway" in str(caught.value) and "`:free`" in str(caught.value)


@pytest.mark.parametrize("model", ["glm-4.7-flash", "glm-4.5-flash"])
def test_a_free_entry_at_zai_may_name_a_free_flash_model(model):
    assert load(entry(ZAI, model)).engines["g"].base_url == ZAI


@pytest.mark.parametrize("model", ["glm-4.7", "glm-4.6", "glm-4.7-flash,glm-4.7", "glm-5"])
def test_a_free_entry_at_zai_naming_a_paid_model_is_refused(model):
    with pytest.raises(EnginesFileError) as caught:
        strict_load(entry(ZAI, model))
    assert "glm-4.7-flash" in str(caught.value)


@pytest.mark.parametrize(
    "bad",
    [
        entry("https://api.z.ai/api/anthropic", "glm-4.7-flash"),
        entry("https://api.z.ai/api/coding/paas/v4", "glm-4.7-flash"),
        entry("https://api.z.ai/api/anthropic", "glm-4.7", billing="metered"),
        entry(ZAI, "glm-4.7-flash", format="anthropic"),
    ],
)
def test_the_glm_coding_plan_routes_and_the_wrong_format_are_refused_at_z_ai(bad):
    with pytest.raises(EnginesFileError) as caught:
        strict_load(bad)
    assert "general API" in str(caught.value)


@pytest.mark.parametrize("base", [KILO, ZAI])
def test_a_paid_model_at_kilo_or_zai_loads_only_as_metered_and_is_then_not_run(base):
    model = "anthropic/claude-sonnet-4" if base == KILO else "glm-4.7"
    config = load(entry(base, model, billing="metered", enabled=True))
    assert adapters_from_config(config) == {}  # a paid gateway does not run (PROVIDERS rule 4, E3)
    with_words = parse_engines({
        "engines": {"g": entry(base, model, billing="metered", enabled=True)}, "chains": {"default": ["g"]},
        "metered": {"enabled": True, "daily_cap": 2, "monthly_cap": 20, "enforce": "ledger"},
    })
    assert adapters_from_config(with_words) == {}  # and the person's words alone do not open it while the maintainer's switch is closed


def test_anonrouter_is_refused_without_the_persons_metered_words_and_caps_and_with_them_it_is_still_held_by_the_switch(monkeypatch):
    anon = entry(ANON, "private/model", billing="metered", enabled=True)
    plain = parse_engines({"engines": {"g": anon}, "chains": {"default": ["g"]}})
    words = parse_engines({
        "engines": {"g": anon}, "chains": {"default": ["g"]},
        "metered": {"enabled": True, "daily_cap": 2, "monthly_cap": 20, "enforce": "ledger", "currency": "USD"},
    })
    assert adapters_from_config(plain) == {} and adapters_from_config(words) == {}
    assert engines_mod.exclusion_reason(plain.engines["g"], plain) and engines_mod.exclusion_reason(words.engines["g"], words)
    monkeypatch.setattr(engines_mod, "PAID_GATEWAYS_OPEN", True)  # what a future switch would face
    assert paid_gateway_gap(plain.engines["g"], plain) == GAP_SETUP  # no words, no caps: refused
    assert paid_gateway_gap(words.engines["g"], words) == GAP_COST  # caps written, but the kind reports no cost yet: still refused
    assert engines_mod.metered_allowed(words) and not engines_mod.metered_allowed(plain)


# ── The key goes only to the card's host ─────────────────────────────────────────────────────────


@pytest.mark.parametrize(("id_", "host", "model"), [("kilo", "ai-gateway.kilo.ai", "kilo-auto/free"), ("zai", "api.z.ai", "glm-4.7-flash")])
def test_the_cards_test_sends_the_key_as_a_bearer_to_the_cards_own_host_only(data, id_, host, model):
    panel.save_key(id_, KEY)
    panel.apply_change(id_, enabled=True, model=model)
    seen = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append((request.url.host, request.url.path, request.headers.get("authorization")))
        return httpx.Response(200, json={"choices": []})

    result = asyncio.run(panel.test_provider(id_, transport=httpx.MockTransport(handler)))
    assert result["ok"] is True and seen == [(host, seen[0][1], f"Bearer {KEY}")] and seen[0][1].endswith("/chat/completions")
    assert KEY not in json.dumps(result)
    for other in ("https://example.invalid/v1", "http://127.0.0.1:9/v1", "https://api.z.ai/api/anthropic"):
        with pytest.raises(panel.PanelRefused) as caught:
            panel.apply_change(id_, base_url=other)
        assert caught.value.code == "address_fixed"


def test_the_kilo_list_offers_only_free_models_and_the_zai_list_only_the_two_free_flash_ids(data):
    panel.save_key("kilo", KEY)
    panel.save_key("zai", KEY)
    body = {"data": [{"id": "kilo-auto/free"}, {"id": "a/b:free"}, {"id": "anthropic/claude-sonnet-4"}, {"id": "glm-4.7"}, {"id": "glm-4.7-flash"}, {"id": "glm-4.5-flash"}]}
    transport = httpx.MockTransport(lambda request: httpx.Response(200, json=body))
    assert asyncio.run(panel.list_models("kilo", transport=transport))["models"] == ["a/b:free", "kilo-auto/free"]
    assert asyncio.run(panel.list_models("zai", transport=transport))["models"] == ["glm-4.5-flash", "glm-4.7-flash"]


# ── A turn through phase 1's path, for each host's path shape ────────────────────────────────────


@pytest.mark.parametrize(("base", "model"), [(KILO, "kilo-auto/free"), (ZAI, "glm-4.7-flash")])
def test_a_turn_for_each_provider_goes_to_its_own_chat_completions_path_with_the_pinned_model_and_the_bearer(base, model):
    path = base.split(".ai", 1)[1]

    async def go():
        async with Upstream((200, TEXT)) as up:
            up.url = up.url.rsplit("/v1beta/openai", 1)[0] + path  # the server answers on any path; the request line is what is checked
            from freeduet.system_role_proxy import SystemRoleProxy

            async with SystemRoleProxy(up.url, openai_format=True, pinned_model=model) as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    response = await client.post(f"{hop.url}/v1/messages", json=messages_request(), headers={"authorization": f"Bearer {KEY}", "anthropic-beta": "x"})
            return response, up.requests[0]

    response, (line, headers, body) = asyncio.run(go())
    assert response.status_code == 200 and "message_stop" in response.text
    assert line.startswith(f"POST {path}/chat/completions") and body["model"] == model and body["stream"] is True
    assert headers["authorization"] == f"Bearer {KEY}" and "anthropic-beta" not in headers


# ── The same guards for the light assistants' `openai-compatible` kind (review of #766) ─────────


def assist(base, model, **over):
    return {"kind": "openai-compatible", "base_url": base, "credential_secret_ref": "env:K", "billing": "free", "tier": "C",
            "model": model, "enabled": False, **over}


@pytest.mark.parametrize(
    ("base", "model", "words"),
    [
        (KILO, "anthropic/claude-sonnet-4", "Kilo Gateway"),
        (ZAI, "glm-4.7", "glm-4.7-flash"),
        ("https://api.z.ai/api/anthropic", "glm-4.7-flash", "general API"),
        ("https://api.z.ai/api/coding/paas/v4", "glm-4.7-flash", "general API"),
        ("https://openrouter.ai/api/v1", "x/paid-model", "OpenRouter"),
        ("https://generativelanguage.googleapis.com/v1beta/openai", "gemini-3.8-pro", "Flash model"),
    ],
)
def test_an_openai_compatible_entry_that_says_free_follows_the_same_host_rules(base, model, words):
    with pytest.raises(EnginesFileError) as caught:
        strict_load(assist(base, model))
    assert words in str(caught.value)


@pytest.mark.parametrize(
    ("base", "model"),
    [(KILO, "kilo-auto/free"), (KILO, "a/b:free"), (ZAI, "glm-4.5-flash"), ("https://openrouter.ai/api/v1", "openrouter/free"),
     ("https://generativelanguage.googleapis.com/v1beta/openai", "gemini-3.8-flash")],
)
def test_the_free_models_are_accepted_on_that_kind_too(base, model):
    assert load(assist(base, model)).engines["g"].kind == "openai-compatible"


def test_a_paid_model_on_that_kind_loads_only_as_metered():
    assert load(assist(KILO, "anthropic/claude-sonnet-4", billing="metered")).engines["g"].billing == "metered"


@pytest.mark.parametrize("base", [KILO, "https://openrouter.ai/api/v1", "https://generativelanguage.googleapis.com/v1beta/openai", ZAI])
@pytest.mark.parametrize("model", ["0" * 10_000, "0/" * 5_000 + ":fre", "a/" + "0" * 10_000 + ":free", "gemini-" + "0" * 10_000])
def test_a_ten_thousand_character_model_id_is_refused_fast(base, model):
    import time

    started = time.monotonic()
    for kind in ("anthropic-compatible", "openai-compatible"):
        raw = entry(base, model) if kind == "anthropic-compatible" else assist(base, model)
        with pytest.raises(EnginesFileError):
            strict_load(raw)
    assert time.monotonic() - started < 2.0
