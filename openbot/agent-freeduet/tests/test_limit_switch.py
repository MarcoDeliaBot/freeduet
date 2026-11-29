"""D238: the switch on a subscription limit, made reliable. One turn, Claude's limit, and the next engine that can answer.

Every limit is the recorded `usage_limit.jsonl` (it says it resets at 2100-01-01 00:00 UTC); a gateway that refuses a model that is
not loaded is `gateway_404.jsonl`, and one that cannot be reached is `gateway_unreachable.jsonl`. Nothing here is a real engine,
login or network.
"""

from __future__ import annotations

from datetime import UTC, datetime

from freeduet.app import app
from freeduet.engine_adapter import Health
from freeduet.failure_classifier import USAGE_LIMIT, Failure
from fake_engines import Fake
from gateway_support import chain
from helpers import post_run, run_body, standing, types

ASK = [standing(), {"id": "u1", "role": "user", "content": "Write the plan as a page."}]
LIMIT = {"replay": "usage_limit.jsonl"}
NOT_LOADED = [{"replay": "gateway_404.jsonl"}, {"exit": 1}]
DOWN = [{"replay": "gateway_unreachable.jsonl"}, {"exit": 1}]
UNTIL = "Jan 1, 2100 at 00:00 UTC"
NOT_LOADED_SAID = "gw could not finish this turn: There's an issue with the selected model"


def said(events) -> str:
    return "".join(event["delta"] for event in events if event["type"] == "TEXT_MESSAGE_CONTENT")


def posted(client, team, language=None):
    app.state.engine_router = team.router
    body = run_body(ASK)
    if language:
        body["forwardedProps"]["openbotPersonLanguage"] = {"code": language, "name": language}
    return post_run(client, body)[0]


def limit_now(team, key="claude-code"):
    """Claude is limited until 2100, as the state file leaves it after a turn that hit the limit (no turn is run)."""
    state = team.router.state
    state.finish(key, state.begin(key), Health(failure=Failure(USAGE_LIMIT, datetime(2100, 1, 1, tzinfo=UTC))))


# ── (a) the first engine answers a usage limit in the middle of the turn ──────────────────────────


def test_a_limit_mid_turn_continues_on_the_next_engine_with_one_line_in_italian(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    fake_cli.plan([LIMIT])
    team.gw.plan([{"text": "Fatto."}])
    events = posted(client, team, "it")
    assert "RUN_ERROR" not in types(events) and types(events)[-1] == "RUN_FINISHED"
    assert said(events) == "Claude Code ha raggiunto il limite fino al 1 gennaio 2100 alle 00:00 UTC, quindi risponde gw al suo posto.Fatto."


# ── (b) the circuit is already open: the limited engine is not started at all ─────────────────────


def test_an_open_circuit_is_not_started_and_the_next_engine_answers(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    limit_now(team)
    team.gw.plan([{"text": "Done on gw."}])
    events = posted(client, team)
    assert said(events) == f"Claude Code reached its limit until {UNTIL}, so gw is answering instead.Done on gw."
    assert Fake(fake_cli.dir).runs() == 0


def test_a_limited_first_engine_does_not_use_up_a_switch_of_the_loop_guard(client, fake_cli, tmp_path, monkeypatch):
    # Claude is held at the start, gw and gw2 cannot be reached: the third engine to run is still tried (two engines FAILED).
    team = chain(tmp_path, monkeypatch, extra_gateways=("gw2", "gw3"))
    limit_now(team)
    team.gateways["gw"].plan(DOWN)
    team.gateways["gw2"].plan(DOWN)
    team.gateways["gw3"].plan([{"text": "Done on gw3."}])
    events = posted(client, team)
    assert "RUN_ERROR" not in types(events), events[-1]
    assert said(events).endswith("Done on gw3.")
    assert Fake(fake_cli.dir).runs() == 0


# ── (d) the next engine is a local model that is not loaded (or not running) ──────────────────────


def test_a_local_model_that_is_not_loaded_is_left_and_the_next_engine_answers(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, extra_gateways=("gw2",))
    fake_cli.plan([LIMIT])
    team.gateways["gw"].plan(NOT_LOADED)
    team.gateways["gw2"].plan([{"text": "Done on gw2."}])
    events = posted(client, team)
    assert "RUN_ERROR" not in types(events), events[-1]
    assert said(events) == (
        f"Claude Code reached its limit until {UNTIL}, so gw is answering instead."
        "gw did not accept the request (a model that is not loaded, for example), so gw2 is answering instead."
        "Done on gw2."
    )


def test_a_local_model_that_is_not_loaded_and_the_last_engine_says_why_in_its_own_words(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    fake_cli.plan([LIMIT])
    team.gw.plan(NOT_LOADED)
    events = posted(client, team)
    assert types(events)[-1] == "RUN_ERROR"
    assert events[-1]["message"].startswith(NOT_LOADED_SAID)


def test_a_local_model_that_is_not_running_is_left_and_the_next_engine_answers(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, extra_gateways=("gw2",))
    fake_cli.plan([LIMIT])
    team.gateways["gw"].plan(DOWN)
    team.gateways["gw2"].plan([{"text": "Done on gw2."}])
    events = posted(client, team)
    assert said(events).endswith("gw is not answering, so gw2 is answering instead.Done on gw2.")


def test_a_pinned_gateway_that_refuses_the_request_says_its_own_words(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, switching={"default": {"pin": "gw"}})
    team.gw.plan(NOT_LOADED)
    events = posted(client, team)
    assert types(events)[-1] == "RUN_ERROR" and events[-1]["message"].startswith(NOT_LOADED_SAID)
