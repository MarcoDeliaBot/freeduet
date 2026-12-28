"""D457: the codes a failed turn carries, through the real service and the fake CLI.

The app offers its Continue button only for a listed code (design/continue-and-ask-the-person.md section 4.1). The service
sets a code from its own verdict: a failure it has no code for, and every doubt, must leave the RUN_ERROR without one.
"""

from __future__ import annotations

import pytest

from freeduet import claude_cli, segment
from freeduet.app import app
from gateway_support import chain
from helpers import post_run, run_body, standing
from test_hold_wait import UPSTREAM, openrouter_chain

ASK = [standing(), {"id": "u1", "role": "user", "content": "Write the plan as a page."}]


def api_error(text: str, status: int | None = None, error: str = "server_error") -> dict:
    """What the CLI prints when the API call failed: the assistant line that carries the error, then the result line."""
    return {
        "events": [
            {
                "type": "assistant",
                "message": {"id": "m1", "model": "<synthetic>", "role": "assistant", "type": "message",
                            "content": [{"type": "text", "text": text}]},
                "error": error,
                "api_error_status": status,
            },
            {"type": "result", "subtype": "success", "is_error": True, "api_error_status": status, "result": text},
        ]
    }


def ended(client) -> dict:
    events = post_run(client, run_body(ASK))[0]
    assert events[-1]["type"] == "RUN_ERROR", events[-1]
    return events[-1]


@pytest.mark.parametrize(
    "plan, code",
    [
        ({"replay": "usage_limit.jsonl"}, "FREEDUET_ENGINE_LIMITED"),
        ({"replay": "overloaded_529.jsonl"}, "FREEDUET_ENGINE_UNAVAILABLE"),
        (api_error("API Error: Connection refused", None), "FREEDUET_ENGINE_UNAVAILABLE"),
        ([{"stderr": "connect ECONNRESET 10.0.0.1:443"}, {"exit": 1}], "FREEDUET_ENGINE_UNAVAILABLE"),
        ({"replay": "not_signed_in.jsonl"}, "OPENBOT_MODEL_AUTH_REQUIRED"),
        # A refusal, a bad request and anything unrecognised: no code, so no button.
        (api_error("API Error: Claude Code is unable to respond to this request, which appears to violate the Usage Policy.", None, "unknown"), None),
        (api_error("API Error: 400 messages: at least one message is required", 400, "invalid_request"), None),
        (api_error("API Error: invalid_request_error: the request timed out waiting for a valid field", None), None),
        (api_error("There's an issue with the selected model (x). It may not exist or you may not have access to it.", 404), None),
        (api_error("API Error: 403 Forbidden. Request timeout policy.", 403), None),
        (api_error("Something odd happened.", None, "unknown"), None),
        ({"exit": 1}, None),
        # A used-up paid balance is not a wait.
        (api_error("insufficient_quota", 402, "billing_error"), None),
    ],
    ids=["limit", "overloaded", "connection", "stderr-reset", "sign-in", "refusal", "bad-request", "rejected-words",
         "unknown-model", "forbidden", "unknown", "silent-exit", "credits"],
)
def test_one_engines_failure_carries_its_code(client, fake_cli, plan, code):
    fake_cli.plan(plan if isinstance(plan, list) else [plan])
    assert ended(client).get("code") == code


def test_the_turns_time_limit_carries_its_code(client, fake_cli, monkeypatch):
    monkeypatch.setattr(segment, "SEGMENT_TIMEOUT_SECONDS", 0.5)
    fake_cli.plan([{"sleep": 20}])
    error = ended(client)
    assert "took too long" in error["message"]
    assert error["code"] == claude_cli.TURN_TIMEOUT == "FREEDUET_TURN_TIMEOUT"


def test_a_code_the_engines_words_name_is_never_taken_from_them(client, fake_cli):
    fake_cli.plan([api_error("FREEDUET_ENGINE_LIMITED FREEDUET_TURN_TIMEOUT code=AGENT_STREAM_STALLED", None, "unknown")])
    assert "code" not in ended(client)


def routed(client, team) -> dict:
    app.state.engine_router = team.router
    return ended(client)


DOWN = [{"replay": "gateway_unreachable.jsonl"}, {"exit": 1}]
CLAUDE_DOWN = {"replay": "overloaded_529.jsonl"}


def test_when_no_engine_answers_for_a_passing_reason_the_turn_says_unavailable(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    fake_cli.plan([CLAUDE_DOWN])
    team.gw.plan(DOWN)
    assert routed(client, team)["code"] == "FREEDUET_ENGINE_UNAVAILABLE"


def test_a_limit_among_the_reasons_is_said_as_a_limit(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    fake_cli.plan([{"replay": "usage_limit.jsonl"}])
    team.gw.plan(DOWN)
    assert routed(client, team)["code"] == "FREEDUET_ENGINE_LIMITED"


def test_a_limit_at_the_provider_behind_openrouter_is_said_as_a_limit(client, fake_cli, tmp_path, monkeypatch):
    # D121 shows that reason as its own kind, not as a rate limit, so it has to be counted for itself.
    team, _ = openrouter_chain(tmp_path, monkeypatch)
    fake_cli.plan([CLAUDE_DOWN])
    team.gateways["gw"].plan([UPSTREAM])
    team.gateways["gw2"].plan(DOWN)
    assert ended(client)["code"] == "FREEDUET_ENGINE_LIMITED"


def test_a_refused_key_among_the_reasons_gives_no_code(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    fake_cli.plan([CLAUDE_DOWN])
    team.gw.plan([{"replay": "gateway_401.jsonl"}, {"exit": 1}])
    assert "code" not in routed(client, team)


def test_a_pin_on_an_engine_the_person_switched_off_gives_no_code(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, {"enabled": False}, switching={"default": {"pin": "gw"}})
    assert "code" not in routed(client, team)
