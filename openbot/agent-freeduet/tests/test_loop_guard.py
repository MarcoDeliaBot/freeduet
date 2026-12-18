"""D392: a member that keeps sending the same refused tool call is stopped (loop_guard.py).

Every CLI here is the fake one; the history is what OpenBot sends: the refused calls and their results.
"""

import json

from helpers import post_run, run_body, standing, tool, types

from freeduet import loop_guard

ARGS = {"title": "March report", "body": ""}
TOOLS = [tool("make_page", {"title": {"type": "string"}, "body": {"type": "string"}})]
ASK = [standing(), {"id": "u1", "role": "user", "content": "Make the March page."}]
DECLINED = (
    "The person declined this action when you asked for their approval, so it was not done. This was their decision, "
    "not a policy or a boundary."
)


def attempt(number: int, result: str | None, *, arguments=ARGS, error=True) -> list[dict]:
    call = {"id": f"c{number}", "type": "function", "function": {"name": "make_page", "arguments": json.dumps(arguments)}}
    messages = [{"id": f"a{number}", "role": "assistant", "toolCalls": [call]}]
    if result is not None:
        answer = {"id": f"t{number}", "role": "tool", "toolCallId": f"c{number}", "content": result}
        if error:
            answer["error"] = result
        messages.append(answer)
    return messages


def history(*attempts: list[dict]) -> list[dict]:
    return [*ASK, *[message for one in attempts for message in one]]


def run_with(client, fake_cli, messages, plan):
    fake_cli.plan(plan)
    events, _ = post_run(client, run_body(messages, tools=TOOLS))
    return events, fake_cli.run(0)


def said(events) -> str:
    return "".join(e["delta"] for e in events if e["type"] == "TEXT_MESSAGE_CONTENT")


def test_the_same_call_refused_twice_is_not_run_a_third_time(client, fake_cli):
    messages = history(attempt(1, "Refused. The title is required."), attempt(2, "Refused. The title is required."))
    events, run = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}, {"text": "I could not make it."}])
    assert "TOOL_CALL_START" not in types(events)  # nothing was announced, so nothing is handed to OpenBot
    assert run["results"][0]["isError"] is True and "was not run" in run["results"][0]["text"]
    assert said(events) == "I could not make it."
    assert types(events)[-1] == "RUN_FINISHED"


def test_a_call_refused_once_still_runs(client, fake_cli):
    messages = history(attempt(1, "Refused. The title is required."))
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}])
    assert "TOOL_CALL_START" in types(events)


def test_changed_arguments_are_not_counted(client, fake_cli):
    messages = history(attempt(1, "Refused. No."), attempt(2, "Refused. No."))
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": {**ARGS, "title": "April report"}}}])
    assert "TOOL_CALL_START" in types(events)


def test_a_denied_approval_counts_and_the_call_is_not_asked_again(client, fake_cli):
    messages = history(attempt(1, DECLINED))
    events, run = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}, {"text": "Understood."}])
    assert "TOOL_CALL_START" not in types(events)
    assert run["results"][0]["isError"] is True


def test_a_denial_before_the_persons_latest_message_does_not_count(client, fake_cli):
    messages = [*history(attempt(1, DECLINED)), {"id": "u2", "role": "user", "content": "Yes, do it."}]
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}])
    assert "TOOL_CALL_START" in types(events)


def test_a_timeout_is_not_a_refusal(client, fake_cli):
    slow = "The tool callback could not be completed: OpenBot's tool route did not answer in time (agent-freeduet waits 900 s)."
    messages = history(attempt(1, slow), attempt(2, slow), attempt(3, slow))
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}])
    assert "TOOL_CALL_START" in types(events)


def test_a_success_starts_the_count_again(client, fake_cli):
    messages = history(attempt(1, "Refused. No."), attempt(2, "Refused. No."), attempt(3, "Page made.", error=False))
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}])
    assert "TOOL_CALL_START" in types(events)


def test_six_stops_end_the_turn_with_a_line_the_person_can_read(client, fake_cli):
    messages = history(attempt(1, "Refused. No."), attempt(2, "Refused. No."))
    step = {"tool": {"name": "make_page", "input": ARGS}}
    events, run = run_with(client, fake_cli, messages, [step] * 8 + [{"text": "never said"}])
    assert len(run["calls"]) >= loop_guard.STOP_LIMIT  # the CLI may send one more before it is stopped
    assert len(run["calls"]) < 9  # it did not play the whole plan
    assert "TOOL_CALL_START" not in types(events)
    assert types(events).count("RUN_FINISHED") == 1 and types(events)[-1] == "RUN_FINISHED"
    assert "I stopped repeating the same refused action" in said(events)
    assert "never said" not in said(events)


def test_the_line_follows_the_persons_language(client, fake_cli):
    messages = history(attempt(1, "Refused. No."), attempt(2, "Refused. No."))
    fake_cli.plan([{"tool": {"name": "make_page", "input": ARGS}}] * 8)
    body = run_body(messages, tools=TOOLS)
    body["forwardedProps"]["openbotPersonLanguage"] = {"code": "it", "name": "Italian"}
    events, _ = post_run(client, body)
    assert "Mi sono fermato" in said(events)


def test_the_count_keeps_the_order_and_no_text(caplog):
    counts = loop_guard.refusals(history(attempt(1, "Refused. secret-looking text"), attempt(2, "Refused. secret-looking text")))
    assert list(counts.values()) == [2]
    guard = loop_guard.LoopGuard(history(attempt(1, "Refused. secret-looking text"), attempt(2, "Refused. secret-looking text")))
    with caplog.at_level("WARNING"):
        assert guard.check("mcp__freeduet__make_page", ARGS, []) is not None
    assert "make_page" in caplog.text and "secret-looking" not in caplog.text and "March" not in caplog.text


def test_a_success_that_starts_with_refused_is_not_a_refusal(client, fake_cli):
    page = "Refused. This page text only begins like a refusal."
    messages = history(attempt(1, page, error=False), attempt(2, page, error=False))
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}])
    assert "TOOL_CALL_START" in types(events)


def test_a_success_that_starts_with_the_decline_sentence_is_not_counted(client, fake_cli):
    messages = history(attempt(1, DECLINED, error=False))
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}])
    assert "TOOL_CALL_START" in types(events)


def test_an_error_that_is_not_a_refusal_is_never_stopped(client, fake_cli):
    missing = "No such file: out/x"
    messages = history(attempt(1, missing), attempt(2, missing), attempt(3, missing))
    events, _ = run_with(client, fake_cli, messages, [{"tool": {"name": "make_page", "input": ARGS}}])
    assert "TOOL_CALL_START" in types(events)


def test_a_success_with_the_word_timeout_resets_the_count():
    counts = loop_guard.refusals(history(
        attempt(1, "Refused. No."), attempt(2, "Refused. No."), attempt(3, "The timeout setting is saved.", error=False),
    ))
    assert counts == {}


def test_a_non_refusal_error_does_not_reset_the_count():
    counts = loop_guard.refusals(history(attempt(1, "Refused. No."), attempt(2, "No such file"), attempt(3, "Refused. No.")))
    assert list(counts.values()) == [2]
