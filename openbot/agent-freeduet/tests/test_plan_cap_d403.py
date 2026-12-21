"""D403: the cap on the plan's weekly use. Nothing here is a real login: the reading is the one `rate_limit_event` leaves in memory
(D375), the CLI is the fake, and every time is a fixed one (the router's clock is 31 December 2099, 19:00 UTC; the week ends 1 January 2100)."""

import json
from datetime import UTC, datetime

import pytest

from freeduet import plan_cap, usage_counter
from freeduet.app import app
from freeduet.stream_json import StreamParser
from fake_engines import Fake
from gateway_support import chain
from helpers import MANAGED_TOKEN, post_run, run_body, standing, types

AUTH = {"x-openbot-agent-token": MANAGED_TOKEN}
ASK = [standing(), {"id": "u1", "role": "user", "content": "Write the plan as a page."}]
WEEK_END = datetime(2100, 1, 1, tzinfo=UTC).timestamp()
PAID = {"billing": "metered"}
OPT_IN = {"enabled": True, "daily_cap": 5, "monthly_cap": 50}


@pytest.fixture(autouse=True)
def _clean():
    usage_counter._limits.clear()
    plan_cap._week.clear()
    yield
    usage_counter._limits.clear()
    plan_cap._week.clear()


def read(used: float, resets: float | None = WEEK_END, name: str = "seven_day") -> None:
    window = {"name": name, "utilization": used}
    if resets is not None:
        window["resets_at"] = resets
    reading = {"status": "allowed", "windows": [window]}
    usage_counter.note_limit("claude-code", reading, at=1000.0)
    plan_cap.note("claude-code", reading)  # what the engine does after each turn


def said(events) -> str:
    return "".join(event["delta"] for event in events if event["type"] == "TEXT_MESSAGE_CONTENT")


def posted(client, team, language=None):
    app.state.engine_router = team.router
    body = run_body(ASK)
    if language:
        body["forwardedProps"]["openbotPersonLanguage"] = {"code": language, "name": language}
    return post_run(client, body)[0]


# ── the hold ─────────────────────────────────────────────────────────────────────────────────────


def test_the_budget_reached_moves_the_turn_to_the_next_engine_and_says_why(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    plan_cap.set_cap("claude-code", 50)
    read(0.6)
    team.gw.plan([{"text": "Done on gw."}])
    events = posted(client, team)
    assert said(events) == (
        "Claude Code is held for your share of the plan: the plan's weekly use (your own work included) reached the cap you set (50%), until Jan 1, 2100 at 00:00 UTC, "
        "so gw is answering instead.Done on gw."
    )
    assert Fake(fake_cli.dir).runs() == 0  # the login was not started


def test_the_same_in_italian(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    plan_cap.set_cap("claude-code", 50)
    read(0.5)
    team.gw.plan([{"text": "Fatto."}])
    text = said(posted(client, team, "it"))
    assert text.startswith("Claude Code è tenuto fermo per la tua quota del piano")
    assert "(50%)" in text and "1 gennaio 2100" in text and text.endswith("Fatto.")


def test_below_the_cap_nothing_changes(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    plan_cap.set_cap("claude-code", 50)
    read(0.49)
    fake_cli.plan([{"text": "Claude answered."}])
    assert said(posted(client, team)) == "Claude answered."
    assert team.gw.runs() == 0


def test_default_off_never_holds_whatever_the_plan_says(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    read(0.99)
    assert plan_cap.cap_of("claude-code") is None
    fake_cli.plan([{"text": "Claude answered."}])
    assert said(posted(client, team)) == "Claude answered."
    assert plan_cap.view()["held"] is False


def test_after_the_reset_time_the_login_is_used_again(client, fake_cli, tmp_path, monkeypatch):
    late = lambda: datetime(2100, 1, 1, 0, 5, tzinfo=UTC)  # noqa: E731 - five minutes after the week ended
    team = chain(tmp_path, monkeypatch, now=late)
    plan_cap.set_cap("claude-code", 50)
    read(0.9)
    fake_cli.plan([{"text": "Claude answered."}])
    assert said(posted(client, team)) == "Claude answered."
    assert plan_cap.hold_of("claude-code", datetime(2099, 12, 31, 19, 0, tzinfo=UTC)) is not None  # held before it
    assert plan_cap.hold_of("claude-code", late()) is None


def test_a_reading_with_no_reset_time_or_not_the_week_holds_nothing(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    plan_cap.set_cap("claude-code", 10)
    now = datetime(2099, 12, 31, tzinfo=UTC)
    read(0.9, resets=None)
    assert plan_cap.hold_of("claude-code", now) is None
    read(0.9, name="five_hour")
    assert plan_cap.hold_of("claude-code", now) is None
    plan_cap._week.clear()
    (tmp_path / plan_cap.WEEK_FILE).unlink(missing_ok=True)
    assert plan_cap.hold_of("claude-code", now) is None  # no reading at all: not held


# ── the money check ──────────────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("top", [{}, {"metered": OPT_IN}])
def test_a_paid_engine_next_in_the_chain_is_not_started_and_the_member_stops_with_a_message(client, fake_cli, tmp_path, monkeypatch, top):
    team = chain(tmp_path, monkeypatch, PAID, **top)
    plan_cap.set_cap("claude-code", 50)
    read(0.8)
    team.gw.plan([{"text": "This would have been billed."}])
    events = posted(client, team)
    assert said(events) == "" and types(events)[-1] == "RUN_ERROR" and events[-1]["code"] == "FREEDUET_ENGINE_LIMITED"
    message = events[-1]["message"]
    assert "held for your share of the plan" in message and "(50%)" in message and "gw is a paid gateway" in message
    assert team.gw.runs() == 0 and team.gw.starts() == []
    assert Fake(fake_cli.dir).runs() == 0


def test_a_free_engine_after_the_login_still_answers_and_a_single_login_chain_stops_at_the_cap(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, chains={"default": ["claude-code"]})
    plan_cap.set_cap("claude-code", 50)
    read(0.8)
    events = posted(client, team)
    assert types(events)[-1] == "RUN_ERROR" and "held for your share of the plan" in events[-1]["message"]
    assert Fake(fake_cli.dir).runs() == 0


def test_the_cap_module_imports_nothing_that_can_reach_a_paid_engine_or_a_login():
    import ast

    tree = ast.parse(open(plan_cap.__file__, encoding="utf-8").read())
    imported = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom):
            imported.add(("." * node.level) + (node.module or "") + ":" + ",".join(sorted(a.name for a in node.names)))
        elif isinstance(node, ast.Import):
            imported.update(a.name for a in node.names)
    assert {name for name in imported if name.startswith(".")} == {".:checkpoints"}


# ── the setting ──────────────────────────────────────────────────────────────────────────────────


def test_the_setting_is_read_written_and_refused_out_of_range(client):
    assert client.get("/engines/plan-cap", headers=AUTH).json()["percent"] is None
    for bad in ({"percent": 0}, {"percent": 100}, {"percent": "50"}, {"percent": True}, {"percent": 12.5}, {}):
        assert client.put("/engines/plan-cap", json=bad, headers=AUTH).status_code == 400
    assert client.get("/engines/plan-cap", headers=AUTH).json()["percent"] is None
    answer = client.put("/engines/plan-cap", json={"percent": 60}, headers=AUTH)
    assert answer.status_code == 200 and answer.json()["percent"] == 60
    assert client.put("/engines/plan-cap", json={"percent": None}, headers=AUTH).json()["percent"] is None
    assert client.get("/engines/plan-cap").status_code in (401, 403)


def test_the_view_shows_use_and_reset_and_nothing_else(client):
    soon = datetime.now(UTC).timestamp() + 3 * 86400  # the view reads the real clock: a week's end three days away
    read(0.42, resets=soon)
    plan_cap.set_cap("claude-code", 40)
    body = client.get("/engines/plan-cap", headers=AUTH).json()
    shown = datetime.fromtimestamp(soon, UTC).date().isoformat()
    assert body["used"] == 0.42 and body["held"] is True and body["resets_at"].startswith(shown)
    assert set(body) == {"engine", "percent", "used", "resets_at", "seen_at", "held", "in_force"}


def test_only_a_login_that_reports_the_plan_can_carry_a_cap(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    with pytest.raises(ValueError):
        plan_cap.set_cap("local", 50)


def test_the_stream_reading_feeds_the_cap():
    parser = StreamParser()
    parser.feed(
        '{"type":"rate_limit_event","rate_limit_info":{"status":"allowed","unifiedWindows":{"seven_day":{"utilization":0.7,"resetsAt":4102444800}}}}'
    )
    assert plan_cap.weekly(parser.rate_limit) == (0.7, 4102444800.0, None)


# ── the last weekly reading, kept apart and kept across a restart ────────────────────────────────


def test_a_later_reading_with_only_the_five_hour_window_keeps_the_hold(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    plan_cap.set_cap("claude-code", 50)
    read(0.7)
    read(0.1, name="five_hour")  # the next turn's report has no weekly window
    assert plan_cap.hold_of("claude-code", datetime(2099, 12, 31, tzinfo=UTC)) is not None
    assert plan_cap.view(now=datetime(2099, 12, 31, tzinfo=UTC))["held"] is True


def test_after_a_restart_the_file_holds_without_waiting_for_a_turn(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    plan_cap.set_cap("claude-code", 50)
    read(0.7)
    plan_cap._week.clear()  # a fresh process
    usage_counter._limits.clear()
    hold = plan_cap.hold_of("claude-code", datetime(2099, 12, 31, tzinfo=UTC))
    assert hold is not None and hold.used == 0.7
    saved = json.loads((tmp_path / plan_cap.WEEK_FILE).read_text())
    assert saved == {"claude-code": {"used": 0.7, "resets_at": WEEK_END}}  # two numbers, nothing else


def test_a_file_whose_week_has_ended_holds_nothing(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    plan_cap.set_cap("claude-code", 50)
    read(0.9)
    plan_cap._week.clear()
    assert plan_cap.hold_of("claude-code", datetime(2100, 1, 1, 0, 1, tzinfo=UTC)) is None
    (tmp_path / plan_cap.WEEK_FILE).write_text("not json")
    assert plan_cap.hold_of("claude-code", datetime(2099, 12, 31, tzinfo=UTC)) is None


def test_the_view_says_when_the_cap_is_not_in_force(client):
    read(0.9)
    plan_cap.set_cap("claude-code", 50)
    app.state.engine_router = None
    body = client.get("/engines/plan-cap", headers=AUTH).json()
    assert body["in_force"] is False and body["held"] is False


@pytest.mark.parametrize("resets", [253402300799, 1e30, "Infinity"])
def test_a_week_end_too_far_ahead_or_not_finite_holds_nothing_and_the_view_still_answers(tmp_path, monkeypatch, resets):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    plan_cap.set_cap("claude-code", 50)
    value = resets if isinstance(resets, str) else repr(float(resets))
    (tmp_path / plan_cap.WEEK_FILE).write_text('{"claude-code": {"used": 0.9, "resets_at": ' + value + "}}")
    now = datetime(2099, 12, 31, 19, 0, tzinfo=UTC)
    assert plan_cap.hold_of("claude-code", now) is None  # a damaged file never holds a login for longer than a week
    shown = plan_cap.view(now=now)
    assert shown["held"] is False and shown["used"] is None and shown["resets_at"] is None
    read(0.9, resets=now.timestamp() + 9 * 86400)  # nine days ahead, from the stream itself: not believed either
    assert plan_cap.hold_of("claude-code", now) is None
