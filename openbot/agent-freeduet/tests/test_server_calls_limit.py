"""D238: the server's own short calls (the reviewer, titles, routing, tool choice) when Claude is at its limit.

Before: the reviewer chain was Claude Code and nothing else, so every action asked the person while the weekly limit lasted, and a
title or a tool choice failed with a 503 when the free assistant answered 503 too. Now an engine the breaker holds is not started, the
reviewer tries the next TIER A engine of the default chain that runs on this machine, and the light assistants fall back to the person's
local models. Nothing here is a real engine, login or network.
"""

from __future__ import annotations

import copy
import json

import httpx

from freeduet import server_calls as aux
from freeduet.assistants import AssistantClient
from test_server_calls import (  # noqa: F401  (the prompts and the harness of the file that pins the routes)
    ENGINES,
    KEY,
    PURPOSE_CASES,
    FakeClaude,
    engines_config,
    post,
)
from fastapi import FastAPI

LOCAL_MODELS = {
    "kind": "anthropic-compatible",
    "base_url": "http://127.0.0.1:11434",
    "billing": "free",
    "model": "qwen-test",
    "no_key": True,
    "tier": "A",
    "enabled": True,
}
LIMITED = aux.EngineUnavailable("Claude Code is not available")


class FakeMessages:
    """An Anthropic-format server (Ollama's /v1/messages) behind httpx.MockTransport; `status` is what it answers."""

    def __init__(self, status: int = 200, answer: str = "Local answer", free_status: int = 503):
        self.status, self.answer, self.free_status = status, answer, free_status
        self.requests: list[httpx.Request] = []

    def handler(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if request.url.path.endswith("/chat/completions"):  # the free assistant: down
            return httpx.Response(self.free_status, json={"error": "busy"})
        if self.status != 200:
            return httpx.Response(self.status, json={"error": "model not found"})
        return httpx.Response(200, json={"content": [{"type": "text", "text": self.answer}]})

    def on_messages(self) -> list[httpx.Request]:
        return [r for r in self.requests if r.url.path.endswith("/v1/messages")]


def build(*, local_tier="A", hold=None, claude=None, mutate=None, **fake):
    def change(data):
        data["engines"]["local-models"] = {**LOCAL_MODELS, "tier": local_tier}
        data["chains"]["default"] = ["anthropic-api", "local-models", "claude-code"]
        data["assistants"]["chain"] = ["local"]
        if mutate:
            mutate(data)

    server = FakeMessages(**fake)
    claude = claude or FakeClaude(error=LIMITED)
    runtime = aux.AuxRuntime(
        run_claude_text=claude,
        engines=engines_config(change),
        assistant=AssistantClient(transport=httpx.MockTransport(server.handler)),
        local_key=KEY,
        engine_hold=hold,
    )
    app = FastAPI()
    app.include_router(aux.router)
    app.dependency_overrides[aux.get_runtime] = lambda: runtime
    return app, server, claude


REVIEW = PURPOSE_CASES["auto-review"][0]
TITLE = PURPOSE_CASES["title"][0]


# ── the reviewer ──────────────────────────────────────────────────────────────────────────────────


def test_the_reviewer_goes_on_to_the_next_tier_a_engine_when_claude_is_at_its_limit():
    app, server, claude = build()
    response = post(app, REVIEW)
    assert response.status_code == 200, response.text
    assert response.headers["x-freeduet-engine"] == "local-models"
    assert response.json()["content"][0]["text"] == "Local answer"
    assert len(claude.calls) == 1
    sent = server.on_messages()
    assert len(sent) == 1 and sent[0].url.host == "127.0.0.1" and json.loads(sent[0].content)["model"] == "qwen-test"


def test_an_engine_the_breaker_holds_is_not_started_for_the_reviewer():
    app, server, claude = build(hold=lambda engine_id: "held by its limit until it ends" if engine_id == "claude-code" else None)
    response = post(app, REVIEW)
    assert response.status_code == 200 and response.headers["x-freeduet-engine"] == "local-models"
    assert claude.calls == []


def test_the_reviewer_never_runs_on_an_engine_below_tier_a():
    # The person did not promote the local model: the review is not given to it, and the person is asked, as before.
    app, server, claude = build(local_tier="C")
    response = post(app, REVIEW)
    assert response.status_code == 503
    assert server.on_messages() == []


def test_a_local_model_that_does_not_answer_leaves_the_reviewer_with_no_engine_and_a_503():
    app, server, claude = build(status=404)
    assert post(app, REVIEW).status_code == 503


def test_the_server_calls_never_send_their_text_to_a_cloud_engine_even_one_named_an_assistant():
    def cloud(data):
        data["engines"]["local-models"] = {**LOCAL_MODELS, "base_url": "https://gateway.example.test", "no_key": False,
                                           "credential_secret_ref": "env:SOME_KEY_NAME"}

    def named(data):
        cloud(data)
        data["assistants"]["chain"] = ["local", "local-models"]

    for change in (cloud, named):
        app, server, claude = build(mutate=change)
        for body in (REVIEW, TITLE):
            assert post(app, body).status_code == 503
        assert server.on_messages() == []


# ── the light assistants ──────────────────────────────────────────────────────────────────────────


def test_a_title_is_answered_by_a_local_model_when_the_free_assistant_and_claude_are_out():
    app, server, claude = build(local_tier="C")
    response = post(app, TITLE)
    assert response.status_code == 200, response.text
    assert response.headers["x-freeduet-engine"] == "local-models"
    assert len(server.on_messages()) == 1


def test_a_held_claude_is_not_started_for_a_title_either():
    app, server, claude = build(local_tier="C", hold=lambda engine_id: "held" if engine_id == "claude-code" else None)
    assert post(app, TITLE).status_code == 200 and claude.calls == []


def test_no_local_model_and_no_claude_is_still_a_503_that_names_each_engine():
    def none(data):
        data["engines"]["local-models"]["enabled"] = False

    app, server, claude = build(mutate=none)
    response = post(app, TITLE)
    assert response.status_code == 503 and "claude-code" in response.text and "local:" in response.text


# ── the service's wiring: the breaker's own state ────────────────────────────────────────────────


def test_the_service_holds_an_engine_only_while_its_limit_lasts(client, fake_cli, tmp_path, monkeypatch):
    from datetime import UTC, datetime

    from freeduet import app as service
    from freeduet.engine_adapter import Health
    from freeduet.failure_classifier import USAGE_LIMIT, Failure
    from gateway_support import chain

    team = chain(tmp_path, monkeypatch)
    service.app.state.engine_state = team.state
    assert service._engine_hold("claude-code") is None and service._engine_hold("unknown-engine") is None
    team.state.finish("claude-code", team.state.begin("claude-code"), Health(failure=Failure(USAGE_LIMIT, datetime(2100, 1, 1, tzinfo=UTC))))
    assert service._engine_hold("claude-code") == "held by its limit until it ends"
    assert service._engine_hold("gw") is None
