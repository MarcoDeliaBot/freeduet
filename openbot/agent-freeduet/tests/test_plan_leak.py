"""D331: a reply that is the model's own planning about tools and instructions is not an answer (like a tool call written as text,
D116), and in a run with no person in it a model-choice failure passes to the next allowed engine with no question.
Nothing here is a real model or network."""

from __future__ import annotations

import base64
import dataclasses
import json
from pathlib import Path

import pytest

from freeduet import engine_notices as notices
from freeduet import plan_leak
from freeduet.plan_leak import is_leaked_planning, tool_names
from test_compatible_engine_chain import ASK, LIMIT, TOOLS, said, types
from test_tools_as_text import CALL, three
from gateway_support import chain
from freeduet.app import app
from helpers import post_run, run_body, standing, tool

HERE = Path(__file__).parent
LEAK = (HERE / "fixtures" / "planning_leak_1209.txt").read_text()
NAMES = tool_names([tool("suggest_replies"), tool("get_channel_info"), tool("message_bot"), tool("search_web_pages")])
SYSTEM = "You are Iris, Chief of Staff. Every question to the person ends with a call to suggest_replies, and the greeting comes after it."
RUNS = plan_leak.instruction_runs([SYSTEM])

REAL_ANSWERS = [
    "Let me explain how the export works. First you pick the month, then the file is built, and you get a download link.",
    "Let me explain: the report has three parts. Wait, no, four: totals, per-member counts, the engines used and the notes.",
    "I'll call Dana tomorrow morning and tell her Thursday works. Actually, Thursday at 10 suits her better, so I put it in the page.",
    "I will search your inbox once you approve the card. The tool call is read-only, so nothing in the mailbox changes.",
    "Here is what I did: I used suggest_replies to give you three quick answers, and the greeting is above them.",
    "The instruction says nothing about this, so I answered from what the mail says: the invoice is due on the 15th.",
    "Hello! I found three new mails. Wait for my next message and I will tell you which one needs an answer.",
    "To use message_bot you hand a task to a colleague; I will do that for you when you ask. Let me know which one.",
    "Actually, the meeting moved to Friday. I'll call it Friday in the page so nobody is confused.",
    "Ciao! Ho trovato tre mail nuove. Vuoi che le riassuma?",
    "A tool call is a request the model makes to a program. Let me explain it with an example: asking for the weather.",
    "I'll output the table as CSV, as you asked. Wait, do you want the totals row too?",
    "Actually, I'll call search_web_pages for you and then summarise what I find. The tool call returns results in a list.",
]


def test_the_9_december_planning_text_is_leaked_planning():
    assert is_leaked_planning(LEAK, NAMES, RUNS)
    assert is_leaked_planning(LEAK, NAMES)  # and without the quotation signal, on the tool names alone


@pytest.mark.parametrize("text", REAL_ANSWERS)
def test_real_answers_are_not_leaked_planning(text):
    assert not is_leaked_planning(text, NAMES, RUNS)


def test_a_text_with_no_tools_and_no_instructions_is_never_judged():
    assert not is_leaked_planning(LEAK, frozenset(), frozenset())


def test_the_real_answers_of_the_team_evals_are_not_leaked_planning():
    """The negatives that are in the repository: every assistant message of every team-eval fixture and report."""
    root = HERE.parents[2] / "evals" / "team"
    texts: list[str] = []

    def walk(node):
        if isinstance(node, dict):
            if node.get("type") == "assistant" and isinstance(node.get("text"), str):
                texts.append(node["text"])
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    for path in root.rglob("*.json"):
        try:
            walk(json.loads(path.read_text()))
        except ValueError:
            continue
    names = tool_names([tool(n) for n in ("gmail_search_threads", "gmail_send_message", "message_bot", "write_page", "suggest_replies")])
    assert len(texts) >= 10  # the corpus is there
    assert [t for t in texts if is_leaked_planning(t, names)] == []


# ── the router ───────────────────────────────────────────────────────────────────────────────────

REPLIES = [tool("suggest_replies"), tool("get_channel_info")]


def assertion(kind: str) -> str:
    payload = base64.urlsafe_b64encode(json.dumps({"initiator": {"kind": kind}}).encode()).decode().rstrip("=")
    return f"{payload}.signature"


def post(client, team, *, kind=None, tools=REPLIES, messages=ASK):
    app.state.engine_router = team.router
    body = run_body(messages, tools=list(tools))
    if kind is not None:
        body["forwardedProps"]["openbotRun"] = assertion(kind)
    return post_run(client, body)[0]


def test_the_planning_text_is_not_shown_and_the_next_engine_answers(client, fake_cli, tmp_path, monkeypatch):
    team = three(tmp_path, monkeypatch)
    fake_cli.plan([LIMIT])
    team.gw.plan([{"text": LEAK}])
    team.gateways["gw2"].plan([{"text": "Ciao! Come posso aiutarti?"}])
    events = post(client, team)
    text = said(events)
    assert "suggest_replies" not in text and "the instruction says" not in text
    assert "gw wrote its own planning about tools instead of an answer, so gw2 is answering instead." in text
    assert text.endswith("Ciao! Come posso aiutarti?") and types(events)[-1] == "RUN_FINISHED"
    rows = {row["id"]: row for row in team.state.snapshot().as_json()["engines"]}
    assert rows["gw"]["note"] == "tools_as_text" and rows["gw"]["state"] == "ready"  # a model choice is not the engine's health


def test_a_real_english_answer_with_tools_offered_is_shown_unchanged(client, fake_cli, tmp_path, monkeypatch):
    answer = REAL_ANSWERS[1]
    team = three(tmp_path, monkeypatch)
    fake_cli.plan([LIMIT])
    team.gw.plan([{"text": answer}])
    assert said(post(client, team)).endswith(answer)
    assert team.gateways["gw2"].runs() == 0


def test_a_long_answer_without_signals_still_streams_before_it_ends(client, fake_cli, tmp_path, monkeypatch):
    team = three(tmp_path, monkeypatch)
    fake_cli.plan([LIMIT])
    long_answer = "The totals for the month are in the page. " * 60
    team.gw.plan([{"text": long_answer}])
    assert said(post(client, team)).endswith(long_answer)


def test_the_last_engine_that_leaks_ends_with_a_plain_message(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    fake_cli.plan([LIMIT])
    team.gw.plan([{"text": LEAK}])
    text = said(post(client, team))
    assert "suggest_replies" not in text and "wrote its own planning about tools" in text and "Choose another model" in text


# ── no person in the run (B) ─────────────────────────────────────────────────────────────────────

ASK_FIRST = {"default": {"mode": "ask-first"}}


@pytest.mark.parametrize("first", [CALL, LEAK])
@pytest.mark.parametrize("kind", ["routine", "responsibility"])
def test_a_routine_moves_on_without_a_question(client, fake_cli, tmp_path, monkeypatch, first, kind):
    team = three(tmp_path, monkeypatch, chains={"default": ["gw", "gw2"]}, switching=ASK_FIRST)
    team.gw.plan([{"text": first}])
    team.gateways["gw2"].plan([{"text": "Morning brief: three mails."}])
    events = post(client, team, kind=kind)
    text = said(events)
    assert "Switch to" not in text and "pick another" not in text and 'Reply "switch"' not in text
    assert text.endswith("Morning brief: three mails.") and team.gateways["gw2"].runs() == 1
    assert types(events)[-1] == "RUN_FINISHED" and "RUN_ERROR" not in types(events)


@pytest.mark.parametrize("kind", ["person", None])
def test_a_live_turn_or_an_unreadable_statement_still_asks(client, fake_cli, tmp_path, monkeypatch, kind):
    team = three(tmp_path, monkeypatch, chains={"default": ["gw", "gw2"]}, switching=ASK_FIRST)
    team.gw.plan([{"text": CALL}])
    text = said(post(client, team, kind=kind))
    assert text.startswith("gw wrote its tool calls as text instead of using them. Switch to gw2, wait, or pick another?")
    assert team.gateways["gw2"].runs() == 0


def test_a_routine_never_moves_to_a_paid_engine_without_the_metered_words(client, fake_cli, tmp_path, monkeypatch):
    team = three(tmp_path, monkeypatch, chains={"default": ["gw", "gw2"]}, switching=ASK_FIRST)
    config = team.router.config
    object.__setattr__(config, "engines", {**config.engines, "gw2": dataclasses.replace(config.engines["gw2"], billing="metered")})  # paid; no `metered:` words
    team.gw.plan([{"text": CALL}])
    team.gateways["gw2"].plan([{"text": "must not run"}])
    text = said(post(client, team, kind="routine"))
    assert team.gateways["gw2"].runs() == 0 and "must not run" not in text and "<tool_call" not in text
    assert "Switch to" not in text  # a line, not a question


def test_a_routine_with_no_other_engine_ends_with_a_line_in_the_persons_language(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch)
    fake_cli.plan([LIMIT])
    team.gw.plan([{"text": CALL}])
    app.state.engine_router = team.router
    body = run_body(ASK, tools=list(REPLIES))
    body["forwardedProps"]["openbotRun"] = assertion("routine")
    body["forwardedProps"]["openbotPersonLanguage"] = {"code": "it", "name": "Italian"}
    events = post_run(client, body)[0]
    text = said(events)
    assert "non c'è un altro motore consentito" in text and "?" not in text
    assert types(events)[-1] == "RUN_FINISHED"


def test_the_unattended_lines_exist_in_both_languages():
    assert "next run tries again" in notices.unattended_stop("en", "gw", False)
    assert "riprova" in notices.unattended_stop("it", "gw", True)


@pytest.mark.parametrize("messages", [
    [ASK[0], {"id": "u1", "role": "user", "content": "Please summarise this mail. Do not hand it to another Bot."}],
    [ASK[0], {"id": "handoff-1", "role": "user", "content": "Write the plan as a page."}],
])
def test_a_person_turn_with_hand_off_looking_text_or_id_still_asks(client, fake_cli, tmp_path, monkeypatch, messages):
    """The run statement alone says who is in the turn: words or ids in a message never remove the question."""
    team = three(tmp_path, monkeypatch, chains={"default": ["gw", "gw2"]}, switching=ASK_FIRST)
    team.gw.plan([{"text": CALL}])
    team.gateways["gw2"].plan([{"text": "must not run"}])
    text = said(post(client, team, kind="person", messages=messages))
    assert text.startswith("gw wrote its tool calls as text instead of using them. Switch to gw2, wait, or pick another?")
    assert team.gateways["gw2"].runs() == 0
