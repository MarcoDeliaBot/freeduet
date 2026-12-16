"""D278: a stricter engine check never takes an install down.

The incident (30 Nov 2026): an `openai-compatible` entry at OpenRouter written by an older install (`billing: free`, a placeholder
model, `enabled: false`) made the whole engines file invalid after the free-model guards were widened, and the agent did not start.
Now a placeholder on an entry that is off is not judged, and an entry refused ONLY by the four free-model and path guards is kept as
`refused_free`: it loads, it is named in the Engines list, and nothing ever runs it. Every other problem still refuses the file.
"""

from __future__ import annotations

import asyncio
import copy
import logging

import httpx
import pytest
import yaml
from fastapi import FastAPI

from freeduet import engine_panel as panel
from freeduet import engine_router, engines, server_calls as aux
from freeduet.app import app
from freeduet.assistants import AssistantClient
from freeduet.compatible_engine import adapters_from_config
from freeduet.engines import EnginesFileError, exclusion_code, exclusion_reason, parse_engines
from fake_engines import build
from helpers import MANAGED_TOKEN, post_run, run_body, standing

AUTH = {"x-openbot-agent-token": MANAGED_TOKEN}

BASE = {
    "engines": {
        "claude-code": {"kind": "cli", "command": "claude", "billing": "subscription", "tier": "A", "enabled": True},
        "codex": {"kind": "app-server", "command": "codex", "billing": "subscription", "tier": "A", "enabled": True},
        "local": {
            "kind": "openai-compatible", "base_url": "http://ollama.test:11434/v1", "billing": "free",
            "model": "llama-test", "tier": "C", "enabled": True,
        },
    },
    "chains": {"default": ["claude-code", "codex"]},
    "assistants": {"enabled": True, "chain": ["local"], "max_input_tokens": 32000},
}

# The entry as the older install wrote it (engines.example.yaml), exactly as it was on the maintainer's computer.
INCIDENT = {
    "kind": "openai-compatible", "base_url": "https://openrouter.ai/api/v1", "billing": "free",
    "model": "<free-model-id>", "tier": "C", "enabled": False,
}

# One enabled entry for each guard, naming a model that may bill. (kind, address, model, format)
REFUSED = {
    "openrouter": ("openai-compatible", "https://openrouter.ai/api/v1", "anthropic/claude-sonnet-5", None),
    "openrouter-member": ("anthropic-compatible", "https://openrouter.ai/api", "anthropic/claude-sonnet-5", None),
    "google": ("openai-compatible", "https://generativelanguage.googleapis.com/v1beta/openai", "gemini-3.8-pro", None),
    "kilo": ("openai-compatible", "https://api.kilo.ai/api/gateway", "anthropic/claude-sonnet-5", None),
    "zai": ("openai-compatible", "https://api.z.ai/api/paas/v4", "glm-5", None),
}


def entry_of(name: str, **over) -> dict:
    kind, address, model, _ = REFUSED[name]
    entry = {"kind": kind, "base_url": address, "billing": "free", "model": model, "tier": "C", "enabled": True}
    if kind == "anthropic-compatible":
        entry["credential_secret_ref"] = "env:GW_TEST_KEY"
        entry["format"] = "anthropic"
    entry.update(over)
    return entry


def document(name: str, **over) -> dict:
    data = copy.deepcopy(BASE)
    data["engines"]["refused"] = entry_of(name, **over)
    return data


def with_refused(name: str):
    data = document(name)
    data["chains"]["default"] = ["refused", "claude-code", "codex"]
    data["chains"]["chef"] = ["refused", "claude-code"]
    data["own_order"] = ["chef"]
    data["assistants"]["chain"] = ["refused", "local"]
    data["switching"] = {"chef": {"pin": "refused"}}
    return data


# ── the incident ───────────────────────────────────────────────────────────────────────────────────


def test_the_entry_of_the_incident_loads_with_an_assistants_chain_that_names_it():
    data = copy.deepcopy(BASE)
    data["engines"]["openrouter-free"] = dict(INCIDENT)
    data["assistants"]["chain"] = ["openrouter-free", "local"]
    config = parse_engines(data)  # on main: EnginesFileError, and the agent did not start
    engine = config.engines["openrouter-free"]
    assert engine.model == "<free-model-id>" and not engine.refused_free
    assert exclusion_code(engine, config) == "disabled"
    assert [e.id for e in engines.assistant_chain(config)] == ["local"]


def test_an_enabled_placeholder_is_still_refused():
    data = copy.deepcopy(BASE)
    data["engines"]["openrouter-free"] = {**INCIDENT, "enabled": True}
    with pytest.raises(EnginesFileError) as caught:
        parse_engines(data)
    assert any("replace the placeholder model" in problem for problem in caught.value.problems)


# ── an entry the guards refuse is kept and never runs ──────────────────────────────────────────────


@pytest.mark.parametrize("name", list(REFUSED))
def test_an_enabled_free_entry_with_a_paid_model_loads_as_excluded(name):
    config = parse_engines(document(name))
    engine = config.engines["refused"]
    assert engine.refused_free is True
    assert exclusion_code(engine, config) == "refused_free" and "refused_free" in engines.EXCLUSION_CODES
    assert exclusion_reason(engine, config) is not None and not engines.is_allowed(engine, config)


def test_a_z_ai_entry_at_the_wrong_address_is_refused_for_its_path_not_for_its_model():
    """D282: the path guard has its own word and sentence; the model guard keeps `refused_free`."""
    path_entry = {"base_url": "https://api.z.ai/api/coding/paas/v4", "model": "glm-4.7-flash"}  # a free model, an address FreeDuet does not use
    config = parse_engines(document("zai", **path_entry))
    engine = config.engines["refused"]
    assert engine.refused_path is True and engine.refused_free is False
    assert exclusion_code(engine, config) == "refused_path" and "refused_path" in engines.EXCLUSION_CODES
    reason = exclusion_reason(engine, config)
    assert reason is not None and "address" in reason and "not free" not in reason and not engines.is_allowed(engine, config)


def test_a_z_ai_entry_with_a_paid_model_at_the_right_address_is_still_refused_for_its_model():
    config = parse_engines(document("zai"))
    engine = config.engines["refused"]
    assert engine.refused_free is True and engine.refused_path is False
    assert exclusion_code(engine, config) == "refused_free" and "not free" in (exclusion_reason(engine, config) or "")


def test_a_file_with_a_path_refused_entry_loads_and_keeps_it_out(data_dir):
    path = data_dir / "engines.yaml"
    panel.save_key("zai", "zai-CANARYkey0123456789abcdef")
    panel.apply_change("zai", enabled=True, model="glm-4.7-flash")
    text = path.read_text(encoding="utf-8")
    assert "api.z.ai/api/paas/v4" in text
    path.write_text(text.replace("api.z.ai/api/paas/v4", "api.z.ai/api/coding/paas/v4"))
    config = engines.load_engines()
    assert any(e.refused_path for e in config.engines.values())  # the file loads, the entry is kept and never runs


def test_the_warning_names_the_entry_id_once_and_not_the_persons_text(caplog):
    engines._WARNED_REFUSED_FREE.clear()
    data = document("openrouter")
    data["engines"]["refused"]["model"] = "SECRETTEXT/pay-model"
    with caplog.at_level(logging.WARNING, logger="freeduet.engines"):
        parse_engines(data)
        parse_engines(data)
    lines = [r.getMessage() for r in caplog.records if "not free" in r.getMessage()]
    assert len(lines) == 1 and "`refused`" in lines[0] and "SECRETTEXT" not in lines[0]


@pytest.mark.parametrize("name", list(REFUSED))
def test_a_refused_entry_is_in_no_chain_the_assistants_chain_switching_or_own_order(name):
    config = parse_engines(with_refused(name))  # chains, assistants and the pin all name it, and the file loads
    assert "refused" not in [e.id for e in engines.ordered_chain("freeduet", config)]
    assert "refused" not in [e.id for e in engines.ordered_chain("chef", config)]  # own_order keeps the person's order, not a refused entry
    assert "refused" not in [e.id for e in engines.ordered_chain("freeduet", config, min_tier="C")]
    assert [e.id for e in engines.assistant_chain(config)] == ["local"]
    assert "refused" not in engines.ledger_engine_ids(config)
    assert "refused" not in adapters_from_config(config)
    for purpose in aux.Purpose:
        assert "refused" not in [e.id for e in aux.plan(purpose, config)]


def test_the_router_never_runs_a_refused_entry_and_lists_it_with_the_new_word(client, fake_cli, tmp_path):
    def mutate(data):
        data["engines"]["refused"] = entry_of("openrouter-member")
        data["chains"] = {"default": ["refused", "claude-code", "codex"], "chef": ["refused", "claude-code"]}
        data["switching"] = {"freeduet": {"pin": "refused"}}

    team = build(tmp_path, fake_cli, mutate=mutate)
    # Even with an adapter wired under its name (it is not, from the file), the router asks the file's decision.
    router = engine_router.Router(team.state, {**team.router.adapters, "refused": team.router.adapters["codex"]}, team.router.config)
    assert router._runnable("chef") == ["claude-code"]
    app.state.engine_router = router
    overview = {m["id"]: m for m in client.get("/engines", headers=AUTH).json()["members"]}
    assert {"id": "refused", "why": "refused_free"} in overview["chef"]["left_out"]  # GET /engines shows the new code
    events = post_run(client, run_body([standing(), {"id": "u1", "role": "user", "content": "Hello"}]))[0]
    assert events[-1]["type"] == "RUN_ERROR"  # the member is pinned to it: it stops, it does not run it
    assert team["claude-code"].runs() == 0 and team["codex"].runs() == 0


def claude_down(system, prompt, model):
    raise aux.EngineUnavailable("down")


def test_the_light_turns_never_reach_a_refused_assistant():
    data = with_refused("openrouter")
    config = parse_engines(data)
    requests: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(200, json={"choices": [{"message": {"content": "A title"}}]})

    runtime = aux.AuxRuntime(
        run_claude_text=claude_down, engines=config,  # D385: Claude is first, so it must not answer for the free assistants to be reached
        assistant=AssistantClient(transport=httpx.MockTransport(handler)), local_key="k",
    )
    api = FastAPI()
    api.include_router(aux.router)
    api.dependency_overrides[aux.get_runtime] = lambda: runtime
    body = {
        "model": "claude-sonnet-5-5", "max_tokens": 64,
        "system": "You name conversations, like a title in a sidebar.",
        "messages": [{"role": "user", "content": "Ada: can you find a flour supplier?"}],
    }

    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api), base_url="http://agent") as web:
            return await web.post("/v1/messages", json=body, headers={"x-api-key": "k", "anthropic-version": "2023-06-01"})

    response = asyncio.run(go())
    assert response.status_code == 200
    assert requests and all("openrouter.ai" not in str(r.url) for r in requests)


# ── nothing else is widened ────────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("mutate", [
    lambda d: d["engines"]["refused"].update(kind="telnet"),
    lambda d: d["engines"]["refused"].update(bogus_key=1),
    lambda d: d["engines"]["refused"].update(enabled="yes"),
    lambda d: d["engines"]["refused"].update(base_url="ftp://x"),
    lambda d: d["engines"].pop("claude-code"),  # a chain naming an engine that does not exist
])
def test_a_structure_error_still_refuses_the_file(mutate):
    data = document("openrouter")
    mutate(data)
    with pytest.raises(EnginesFileError):
        parse_engines(data)


def test_a_refused_entry_does_not_hide_another_problem():
    data = document("openrouter")
    data["engines"]["refused"]["tier"] = "S"
    with pytest.raises(EnginesFileError) as caught:
        parse_engines(data)
    assert any("`tier` must be one of" in p for p in caught.value.problems)
    assert any("exactly one free model" in p for p in caught.value.problems)  # the whole story is told


# ── the Engines page ───────────────────────────────────────────────────────────────────────────────


@pytest.fixture
def data_dir(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    return tmp_path


def test_the_page_still_refuses_to_write_a_paid_model_under_billing_free(data_dir):
    panel.save_key("openrouter", "sk-or-v1-CANARYkey0123456789")
    with pytest.raises(panel.PanelRefused):
        panel.apply_change("openrouter", enabled=True, model="anthropic/claude-sonnet-5")
    assert not (data_dir / "engines.yaml").exists()


def test_the_page_never_writes_a_refused_entry_even_through_the_writer(data_dir):
    document_ = panel._load_document()
    document_["engines"]["openrouter-assist"] = {**document_["engines"]["openrouter-free"], "billing": "free"}
    document_["engines"]["openrouter-assist"].update(enabled=True, model="anthropic/claude-sonnet-5")
    with pytest.raises(panel.PanelRefused):
        panel._write_document(document_)
    assert not (data_dir / "engines.yaml").exists()


def test_the_test_button_never_sends_a_request_for_a_refused_entry(data_dir, monkeypatch):
    panel.save_key("openrouter", "sk-or-v1-CANARYkey0123456789")
    panel.apply_change("openrouter", enabled=True, model="meta-llama/llama-3.3-70b-instruct:free")
    path = data_dir / "engines.yaml"
    written = path.read_text(encoding="utf-8")
    text = written.replace("meta-llama/llama-3.3-70b-instruct:free", "anthropic/claude-sonnet-5")
    assert text != written
    path.write_text(text)  # the file as an older install or a hand edit left it
    sent: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        sent.append(request)
        return httpx.Response(200, text="data: {}\n\n")

    with pytest.raises(panel.PanelRefused) as caught:
        asyncio.run(panel.test_provider("openrouter", transport=httpx.MockTransport(handler)))
    assert caught.value.code == "model_not_free" and sent == []


def test_a_change_to_another_card_is_not_blocked_by_an_entry_that_was_refused_before(data_dir):
    panel.save_key("openrouter", "sk-or-v1-CANARYkey0123456789")
    panel.apply_change("openrouter", enabled=True, model="meta-llama/llama-3.3-70b-instruct:free")
    path = data_dir / "engines.yaml"
    path.write_text(path.read_text(encoding="utf-8").replace("meta-llama/llama-3.3-70b-instruct:free", "anthropic/claude-sonnet-5"))
    assert yaml.safe_load(path.read_text(encoding="utf-8"))["engines"]  # still the page's own file
    panel.save_key("groq", "gsk_CANARYkey0123456789abcdef")
    panel.apply_change("groq", enabled=True, model="llama-3.3-70b-versatile")
    config = engines.load_engines()
    assert config.engines["openrouter-assist"].refused_free and not config.engines["groq-assist"].refused_free and config.engines["groq-assist"].enabled


# ── D279: the page rotates only its own backups ────────────────────────────────────────────────────


def _stamp(day: int) -> str:
    return f"engines.yaml.bak-202611{day:02d}T000000000000Z"


def test_hand_made_copies_are_never_deleted_and_the_new_backup_stays(data_dir):
    panel.save_key("openrouter", "sk-or-v1-CANARYkey0123456789")
    panel.apply_change("openrouter", enabled=True, model="meta-llama/llama-3.3-70b-instruct:free")
    mine = [
        "engines.yaml.bak-pre-d121-20261121", "engines.yaml.bak-pre-gemma-20261122", "engines.yaml.bak-pre-nemotron-20261123",
        "engines.yaml.bak-pre-recommended-20261128", "engines.yaml.bak-pre-update-20261125", "engines.yaml.bak-20261130-0013",
    ]
    for name in mine:
        (data_dir / name).write_text("hand")
    before = set(data_dir.glob("engines.yaml.bak-*"))
    panel.apply_change("openrouter", model="meta-llama/llama-3.3-70b-instruct:free", enabled=False)
    after = set(data_dir.glob("engines.yaml.bak-*"))
    assert all((data_dir / name).exists() for name in mine)
    assert len(after - before) == 1 and before <= after  # the page's new copy is there, nothing was deleted


def test_with_seven_page_backups_the_oldest_two_go_and_the_newest_stays(data_dir):
    panel.save_key("openrouter", "sk-or-v1-CANARYkey0123456789")
    panel.apply_change("openrouter", enabled=True, model="meta-llama/llama-3.3-70b-instruct:free")
    old = [data_dir / _stamp(day) for day in range(1, 8)]
    for f in old:
        f.write_text("x")
    panel.apply_change("openrouter", enabled=False)
    left = sorted(f.name for f in data_dir.glob("engines.yaml.bak-*"))
    assert len(left) == panel.MAX_BACKUPS
    assert old[0].name not in left and old[1].name not in left and old[6].name in left
