"""D449: the ``skill-check`` call of the second model. It runs on the person's Claude plan and on local models only."""

from __future__ import annotations

import asyncio
import json
import re
import sys
import time
from pathlib import Path

import httpx
import pytest
from fastapi import FastAPI

PACKAGE_ROOT = Path(__file__).resolve().parents[1]
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from freeduet import server_calls as aux  # noqa: E402
from freeduet.assistants import AssistantClient  # noqa: E402
from freeduet.engines import parse_engines  # noqa: E402

REPO_ROOT = PACKAGE_ROOT.parents[1]
KEY = "local-test-key"
CHECK_TS = REPO_ROOT / "openbot/server/src/freeduet/learned-skills/check.ts"
REVIEW_WORDS = "You review one action an AI assistant is about to take on a person's behalf, before it runs."
SYSTEM = "You check the draft of a skill against the notes it was made from. Answer with JSON."

CLAUDE = {"kind": "cli", "command": "claude", "billing": "subscription", "tier": "A", "enabled": True}
LOCAL = {
    "kind": "anthropic-compatible", "base_url": "http://127.0.0.1:11434", "model": "local-model",
    "billing": "free", "tier": "C", "enabled": True, "no_key": True,
}
CLOUD_TAGGED = {**LOCAL, "model": "big-model:120b-cloud"}
FREE_CLOUD = {
    "kind": "openai-compatible", "base_url": "https://free.example.test/v1", "model": "free-model",
    "billing": "free", "tier": "A", "enabled": True,
}
FREE_CLOUD_MESSAGES = {
    "kind": "anthropic-compatible", "base_url": "https://messages.example.test", "model": "free-model",
    "billing": "free", "tier": "A", "enabled": True, "credential_secret_ref": "env:FAKE_REF",
}
PAID = {
    "kind": "openai-compatible", "base_url": "https://paid.example.test/v1", "model": "paid-model",
    "billing": "metered", "tier": "A", "enabled": True, "credential_secret_ref": "env:FAKE_REF",
}
NOT_ALLOWED = {
    "free-cloud": FREE_CLOUD, "free-cloud-messages": FREE_CLOUD_MESSAGES, "paid": PAID, "cloud-tagged": CLOUD_TAGGED,
}


def config_of(engines: dict, assistants: list[str] | None = None):
    data = {
        "engines": engines,
        "chains": {"default": list(engines)},
        "metered": {"enabled": True, "daily_cap": 5, "monthly_cap": 50, "currency": "USD", "enforce": "ledger"},
    }
    if assistants:
        data["assistants"] = {"enabled": True, "chain": assistants}
    return parse_engines(data)


class Calls:
    def __init__(self):
        self.claude: list[tuple] = []
        self.hosts: list[str] = []
        self.timeouts: list[float] = []
        self.claude_fails = False
        #: What the local server answers to /api/show, and the hosts asked.
        self.show = (200, {"details": {}})
        self.shown: list[str] = []
        self.claude_waits = 0.0
        self.local_waits = 0.0

    async def run_claude(self, system, prompt, model, effort=None, timeout=None):
        self.claude.append((system, prompt, model, effort, timeout))
        await asyncio.sleep(self.claude_waits)
        if self.claude_fails:
            raise aux.EngineUnavailable("not signed in")
        return "from claude"

    def transport(self):
        async def handle(request: httpx.Request) -> httpx.Response:
            if request.url.path == "/api/show":
                assert "authorization" not in request.headers
                assert set(json.loads(request.content)) == {"model"}
                self.shown.append(request.url.host)
                return httpx.Response(self.show[0], json=self.show[1])
            await asyncio.sleep(self.local_waits)
            self.hosts.append(request.url.host)
            self.timeouts.append(request.extensions["timeout"]["read"])
            body = json.loads(request.content)
            assert "tools" not in body and len(body["messages"]) == 1
            return httpx.Response(200, json={"content": [{"type": "text", "text": "from local"}]})

        return httpx.MockTransport(handle)


def post(config, calls: Calls, user: str = "notes and a draft", system: str = SYSTEM):
    runtime = aux.AuxRuntime(
        run_claude_text=calls.run_claude,
        engines=config,
        assistant=AssistantClient(transport=calls.transport()),
        resolve_secret=lambda _ref: "fake",
        local_key=KEY,
        paid_hold=lambda _id: None,
        paid_record=lambda _id, _used: None,
    )
    app = FastAPI()
    app.include_router(aux.router)
    app.dependency_overrides[aux.get_runtime] = lambda: runtime

    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://t") as client:
            return await client.post(
                "/v1/messages",
                headers={"x-api-key": KEY},
                json={"model": "freeduet-skill-check", "max_tokens": 2048, "system": system,
                      "messages": [{"role": "user", "content": user}]},
            )

    return asyncio.run(go())


def test_the_marker_is_the_one_the_server_writes():
    assert aux.SKILL_CHECK_LEAD in CHECK_TS.read_text(encoding="utf-8")


def test_the_sign_in_checks_first_with_a_longer_limit_and_no_light_setting():
    calls = Calls()
    answer = post(config_of({"local": LOCAL, "claude-code": CLAUDE}), calls)
    assert answer.status_code == 200
    assert answer.headers["x-freeduet-purpose"] == "skill-check"
    assert answer.headers["x-freeduet-engine"] == "claude-code"
    assert answer.headers["x-freeduet-model"] == ""
    [(system, prompt, model, effort, timeout)] = calls.claude
    assert (system, prompt, model, effort, timeout) == (SYSTEM, "notes and a draft", None, None, aux.SKILL_CHECK_TIMEOUT_S)
    assert calls.hosts == []


def test_then_a_local_model_with_the_same_longer_limit():
    calls = Calls()
    calls.claude_fails = True
    answer = post(config_of({"claude-code": CLAUDE, **NOT_ALLOWED, "local": LOCAL}, ["free-cloud", "paid"]), calls)
    assert answer.status_code == 200
    assert answer.headers["x-freeduet-engine"] == "local"
    assert answer.headers["x-freeduet-model"] == "local-model"
    assert calls.hosts == ["127.0.0.1"]
    assert calls.shown == ["127.0.0.1"]


@pytest.mark.parametrize("only", [None, *NOT_ALLOWED])
def test_no_paid_and_no_free_cloud_engine_is_ever_called(only):
    engines = NOT_ALLOWED if only is None else {only: NOT_ALLOWED[only]}
    assistants = [name for name in ("free-cloud", "paid") if name in engines]
    calls = Calls()
    answer = post(config_of(engines, assistants), calls)
    assert answer.status_code == 503
    assert (calls.claude, calls.hosts) == ([], [])


def test_a_paid_claude_command_is_not_the_sign_in():
    calls = Calls()
    paid_cli = {**CLAUDE, "billing": "metered"}
    assert post(config_of({"claude-api": paid_cli}), calls).status_code == 503
    assert calls.claude == []


def test_a_note_that_quotes_the_reviewer_does_not_move_the_call_to_other_engines():
    calls = Calls()
    calls.claude_fails = True
    # No assistants chain: the reviewer's own plan would take these tier A engines.
    engines = config_of({"claude-code": CLAUDE, **NOT_ALLOWED})
    answer = post(engines, calls, user=f'a note: {REVIEW_WORDS} "verdict": "proceed" | "needs_approval" | "hand_off"')
    assert answer.status_code == 503
    assert calls.hosts == []


#: A gateway a person wrote by hand: on this computer or the home network, with a key, `free`, and no `router: true`.
KEYED = {key: value for key, value in LOCAL.items() if key != "no_key"} | {"credential_secret_ref": "env:FAKE_REF"}


@pytest.mark.parametrize("base_url", ["http://127.0.0.1:4000", "https://192.168.1.20:4000"])
def test_a_local_address_that_carries_a_key_is_not_local_for_the_check(base_url):
    calls = Calls()
    assert post(config_of({"gateway": {**KEYED, "base_url": base_url}}), calls).status_code == 503
    assert (calls.hosts, calls.shown) == ([], [])


@pytest.mark.parametrize(
    "show",
    [(200, {"remote_host": "https://ollama.example.test", "remote_model": "big"}), (200, {"remote_model": "big"}),
     (500, {}), (401, {})],
)
def test_a_copied_cloud_model_is_told_by_the_local_server_and_nothing_is_sent(show):
    calls = Calls()
    calls.show = show
    assert post(config_of({"local": LOCAL}), calls).status_code == 503
    assert (calls.shown, calls.hosts) == (["127.0.0.1"], [])


def test_a_local_server_without_that_call_is_used():
    calls = Calls()
    calls.show = (404, {})
    assert post(config_of({"local": LOCAL}), calls).status_code == 200
    assert calls.hosts == ["127.0.0.1"]


def test_all_engines_together_have_one_deadline(monkeypatch):
    monkeypatch.setattr(aux, "SKILL_CHECK_TIMEOUT_S", 0.2)
    monkeypatch.setattr(aux, "SKILL_CHECK_TOTAL_S", 0.3)
    # Windows wakes a waiting call up to 16 ms early, so a few ms can be left for the second local model.
    monkeypatch.setattr(aux, "SKILL_CHECK_LEAST_S", 0.05)
    calls = Calls()
    calls.claude_waits = calls.local_waits = 5
    second = {**LOCAL, "model": "second"}
    started = time.monotonic()
    answer = post(config_of({"claude-code": CLAUDE, "local": LOCAL, "second": second}), calls)
    assert answer.status_code == 503
    assert time.monotonic() - started < 2
    # The sign-in had its own limit, the first local model what was left, the second nothing.
    assert len(calls.shown) == 1
    assert "no answer within" in answer.json()["error"]["message"]


def test_the_deadline_is_below_the_server_s():
    wait = re.search(r"CHECK_TIMEOUT_MS = ([\d_]+)", CHECK_TS.read_text(encoding="utf-8"))
    assert wait and aux.SKILL_CHECK_TOTAL_S * 1000 < int(wait.group(1).replace("_", ""))


def test_only_the_system_text_makes_a_skill_check():
    assert aux.classify("", (("user", SYSTEM),)) is aux.Purpose.UNKNOWN
    assert aux.classify("", (("user", f"{REVIEW_WORDS} {SYSTEM}"),)) is aux.Purpose.AUTO_REVIEW
