"""D338: a member turn that needs the member's own tools never FALLS BACK to an engine that cannot run them.

A light engine (D108) offers only transcript.LIGHT_TOOLS. When the turn offers any other tool, that engine is left out of
the walk after a full engine was tried (it is skipped, never reordered), and when nothing else is left the person gets one plain line and the turn
ends. A pin, the person's own naming of an engine and a turn that offers no other tool are as before.
"""

from __future__ import annotations

import pytest

from fake_engines import build
from helpers import post_run, run_body, standing, tool
from freeduet.app import app

ASK = [standing(), {"id": "u1", "role": "user", "content": "Sell my position in the paper simulation."}]
OWN = [tool("message_bot"), tool("markets_paper_sell")]  # the second one is the member's own
PLAIN = [tool("message_bot"), tool("ask_person")]
SLOW = {"sleep": 20}


@pytest.fixture(autouse=True)
def quick(monkeypatch):
    monkeypatch.setenv("FREEDUET_FIRST_OUTPUT_SECONDS", "1")


def light(data):
    data["engines"]["local"].update({"kind": "anthropic-compatible", "base_url": "http://127.0.0.1:11434", "no_key": True, "light": True})


def go(client, team, tools, lang=None):
    app.state.engine_router = team.router
    body = run_body(ASK, tools=tools)
    if lang:
        body["forwardedProps"]["openbotPersonLanguage"] = {"code": lang, "name": "Italian"}
    return post_run(client, body)[0]


def said(events):
    return "".join(e.get("delta", "") for e in events if e["type"] == "TEXT_MESSAGE_CONTENT")


def test_a_light_engine_does_not_take_a_turn_that_has_the_members_own_tools(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli, ("claude-code", "local"), mutate=light)
    fake_cli.plan([SLOW])
    team["local"].plan([{"text": "Local answer."}])
    events = go(client, team, OWN)
    assert team["local"].runs() == 0
    assert "Local answer." not in said(events)
    assert "nothing was done" in said(events) and "try again" in said(events)


def test_the_line_is_in_the_persons_language(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli, ("claude-code", "local"), mutate=light)
    fake_cli.plan([SLOW])
    team["local"].plan([{"text": "Local answer."}])
    text = said(go(client, team, OWN, "it"))
    assert "non ho fatto nulla" in text and "riprova" in text.lower()


def test_the_walk_still_reaches_a_full_engine_after_the_skipped_one(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli, ("claude-code", "local", "codex"), mutate=light)
    fake_cli.plan([SLOW])
    team["codex"].plan([{"text": "Codex answer."}])
    events = go(client, team, OWN)
    assert team["local"].runs() == 0
    assert said(events).endswith("Codex answer.")
    assert "Local model is answering" not in said(events)


def test_a_turn_with_only_the_light_tools_still_falls_back_to_the_light_engine(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli, ("claude-code", "local"), mutate=light)
    fake_cli.plan([SLOW])
    team["local"].plan([{"text": "Local answer."}])
    assert said(go(client, team, PLAIN)).endswith("Local answer.")


def test_a_pin_on_the_light_engine_is_the_persons_choice_and_is_kept(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli, ("claude-code", "local"), mutate=light, switching={"freeduet": {"pin": "local"}})
    team["local"].plan([{"text": "Local answer."}])
    assert said(go(client, team, OWN)).endswith("Local answer.")


def test_a_light_engine_first_in_the_persons_own_order_answers_as_today(client, fake_cli, tmp_path):
    def first(data):
        light(data)
        data["own_order"] = ["freeduet"]
        data["chains"] = {"default": ["local", "claude-code"]}

    team = build(tmp_path, fake_cli, ("claude-code", "local"), mutate=first)
    team["local"].plan([{"text": "Local answer."}])
    assert said(go(client, team, OWN)) == "Local answer."
    assert team["claude-code"].runs() == 0


def test_claude_fails_google_answers_and_the_light_engine_after_it_is_never_reached(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli, ("claude-code", "gemini-cli", "local"), mutate=light)
    fake_cli.plan([SLOW])
    team["gemini-cli"].plan([{"text": "Gemini answer."}])
    assert said(go(client, team, OWN)).endswith("Gemini answer.")
    assert team["local"].runs() == 0
