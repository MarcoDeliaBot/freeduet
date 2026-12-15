"""D369. A thinking engine is not a silent engine: the router's first-output limit counts from the engine's last line, not from the
last event the segment let through. The engines are the fakes of tests/fake_engines.py and nothing here is a real engine."""

from __future__ import annotations

import json

import pytest

from freeduet import engine_timing, segment
from freeduet.app import app
from freeduet.engine_adapter import Diagnostics
from fake_engines import build
from helpers import SETTLE_NEVER, post_run, run_body, standing, tool
import test_iron_rule as iron

ASK = [standing(), {"id": "u1", "role": "user", "content": "A one-line question."}]


def said(events) -> str:
    return "".join(e["delta"] for e in events if e["type"] == "TEXT_MESSAGE_CONTENT")


def thought(text: str = "hm") -> dict:
    return {"type": "stream_event", "event": {"type": "content_block_delta", "index": 0, "delta": {"type": "thinking_delta", "thinking": text}}}


def thinking(seconds: float, every: float = 0.4) -> list[dict]:
    """Only thinking lines for `seconds`, one every `every` seconds."""
    steps: list[dict] = []
    for _ in range(round(seconds / every)):
        steps += [{"events": [thought()]}, {"sleep": every}]
    return steps


@pytest.fixture(autouse=True)
def _fresh(monkeypatch, tmp_path):
    monkeypatch.setenv("FREEDUET_FIRST_OUTPUT_SECONDS", "1")  # the smallest the router accepts
    monkeypatch.setenv("FREEDUET_ENGINE_STATE_FILE", str(tmp_path / "state" / "engine-state.json"))
    engine_timing.drop()
    engine_timing.reset_warning()
    yield
    engine_timing.drop()
    engine_timing.reset_warning()


def posted(client, team, messages=ASK, **kwargs):
    app.state.engine_router = team.router
    return post_run(client, run_body(messages, **kwargs))[0]


def test_an_engine_that_only_thinks_past_the_limit_is_not_moved_on(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli)
    fake_cli.plan([*thinking(2.8), {"text": "Claude answered."}])
    team["codex"].plan([{"text": "Codex answered."}])
    events = posted(client, team)
    assert said(events).endswith("Claude answered.") and "not answering" not in said(events)
    assert team["codex"].runs() == 0
    assert team.state.row("claude-code").last_failure_kind is None


def test_a_held_first_reply_and_a_second_turn_that_thinks_past_the_limit_do_not_switch(client, fake_cli, tmp_path, monkeypatch):
    """The iron rule holds the first reply and asks again; the second turn thinks longer than the limit before it answers."""
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    fake_cli.agents_file.write_text(iron.TEAM)
    team = build(tmp_path, fake_cli)
    fake_cli.plan([{"text": iron.RECIPE}], [*thinking(2.8), *iron.HAND_OVER], [{"text": "never played"}])
    team["codex"].plan([{"text": "Codex answered."}])
    app.state.engine_router = team.router
    events, _ = post_run(client, iron.body(iron.conversation()))
    shown = said(events)
    assert "Passo a Basil" in shown and "not answering" not in shown and "farina" not in shown
    assert team["codex"].runs() == 0


def test_an_engine_that_streams_nothing_past_the_limit_still_moves_on(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli)
    fake_cli.plan([{"sleep": 20}])
    team["codex"].plan([{"text": "Codex answered."}])
    events = posted(client, team)
    assert "Claude Code is not answering, so Codex is answering instead." in said(events)
    assert said(events).endswith("Codex answered.")
    assert team.state.row("claude-code").last_failure_kind == "transient"


def test_an_engine_that_thinks_and_then_goes_quiet_moves_on_after_the_limit_from_its_last_line(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli)
    fake_cli.plan([*thinking(1.6), {"sleep": 20}])
    team["codex"].plan([{"text": "Codex answered."}])
    events = posted(client, team)
    assert said(events).endswith("Codex answered.")


def test_an_engine_that_keeps_no_clock_keeps_the_old_wait(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli)
    team.router.adapters["claude-code"].idle_seconds = lambda diagnostics: None  # as a compatible engine: it cannot say
    fake_cli.plan([*thinking(2.8), {"text": "Claude answered."}])
    team["codex"].plan([{"text": "Codex answered."}])
    events = posted(client, team)
    assert said(events).endswith("Codex answered.")


def test_the_default_idle_seconds_is_none():
    about = Diagnostics("t", "r", lambda: False, frozenset())
    from freeduet.engine_adapter import EngineAdapter
    assert EngineAdapter.idle_seconds(None, about) is None
    about.idle = lambda: 2.5
    assert EngineAdapter.idle_seconds(None, about) == 2.5


def test_the_timing_record_names_the_member_on_an_unrouted_turn(client, fake_cli, tmp_path):
    fake_cli.plan([{"text": "Hello."}])
    post_run(client, run_body(ASK, run_id="run-m1", thread_id="thread-m1"))
    lines = (tmp_path / "state" / engine_timing.FILE_NAME).read_text(encoding="utf-8").splitlines()
    assert json.loads(lines[-1])["member"] == "freeduet"
