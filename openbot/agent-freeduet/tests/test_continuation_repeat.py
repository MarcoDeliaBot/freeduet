"""D384: a continued turn does not repeat what is already on the person's screen.

Engine A says some text and then reaches a limit; engine B (or the same engine after a short hold, D121) is a model that ignores the note
and says the same words again before the new ones. The person must read the earlier text once. Every engine here is a fake CLI.
"""

from __future__ import annotations

from fake_engines import build
from helpers import post_run, run_body, standing, types
from test_hold_wait import team_with

from freeduet import repeat_filter
from freeduet.app import app

ASK = [standing(), {"id": "u1", "role": "user", "content": "Write the plan as a page."}]
LIMIT = {"replay": "usage_limit.jsonl"}
EARLIER = "The plan has three parts. First we collect the facts, then we draft the page."
NOTICE = "Claude Code reached its limit until Jan 1, 2100 at 00:00 UTC, so Codex is continuing from where it stopped, without repeating the text."


def said(events) -> str:
    return "".join(e["delta"] for e in events if e["type"] == "TEXT_MESSAGE_CONTENT")


def run_switch(client, tmp_path, fake_cli, second):
    team = build(tmp_path, fake_cli)
    fake_cli.plan([{"text": EARLIER}, LIMIT])
    team["codex"].plan([{"text": second}])
    app.state.engine_router = team.router
    return post_run(client, run_body(ASK))[0]


def test_a_whole_repeat_is_said_once_and_the_new_text_follows(client, fake_cli, tmp_path):
    events = run_switch(client, tmp_path, fake_cli, EARLIER + " Last we publish it.")
    assert said(events) == EARLIER + NOTICE + " Last we publish it."
    assert types(events)[-1] == "RUN_FINISHED"


def test_a_repeat_with_other_spacing_is_still_a_repeat(client, fake_cli, tmp_path):
    spaced = EARLIER.replace(" ", "  ").replace("parts. ", "parts.\n")
    events = run_switch(client, tmp_path, fake_cli, spaced + " Last we publish it.")
    assert said(events) == EARLIER + NOTICE + " Last we publish it."


def test_a_repeat_of_the_first_part_only_then_new_text(client, fake_cli, tmp_path):
    events = run_switch(client, tmp_path, fake_cli, "The plan has three parts. First we collect the facts, and then we test it.")
    assert said(events) == EARLIER + NOTICE + "and then we test it."


def test_a_continuation_that_does_not_repeat_is_kept_whole(client, fake_cli, tmp_path):
    events = run_switch(client, tmp_path, fake_cli, "Last we publish it.")
    assert said(events) == EARLIER + NOTICE + "Last we publish it."


def test_a_continuation_that_starts_mid_sentence_keeps_its_new_words(client, fake_cli, tmp_path):
    events = run_switch(client, tmp_path, fake_cli, "then we draft the page and publish it.")
    assert said(events) == EARLIER + NOTICE + "then we draft the page and publish it."


def test_a_short_hold_retry_does_not_repeat_the_text_either(client, fake_cli, tmp_path):
    team, _clock = team_with(tmp_path, fake_cli, 45)
    fake_cli.plan([{"text": EARLIER}, LIMIT], [{"text": EARLIER + " Last we publish it."}])
    events = post_run(client, run_body(ASK))[0]
    assert said(events) == EARLIER + "Claude Code asks to wait 45 seconds; I wait and try again." + " Last we publish it."
    assert team["claude-code"].runs() == 2


def test_a_turn_that_is_not_continued_is_not_filtered(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli)
    fake_cli.plan([{"text": EARLIER + " " + EARLIER}])
    app.state.engine_router = team.router
    assert said(post_run(client, run_body(ASK))[0]) == EARLIER + " " + EARLIER


# ── the helper on its own ───────────────────────────────────────────────────────────────────────


def feed_all(filt, deltas):
    out = []
    for event in [{"type": "TEXT_MESSAGE_START", "messageId": "m"}, *[{"type": "TEXT_MESSAGE_CONTENT", "messageId": "m", "delta": d} for d in deltas],
                  {"type": "TEXT_MESSAGE_END", "messageId": "m"}]:
        out += filt.feed(event)
    return out + filt.flush()


def test_the_helper_holds_back_only_as_much_as_the_earlier_text(client):
    filt = repeat_filter.RepeatFilter([EARLIER])
    out = []
    out += filt.feed({"type": "TEXT_MESSAGE_START", "messageId": "m"})
    out += filt.feed({"type": "TEXT_MESSAGE_CONTENT", "messageId": "m", "delta": "Something else entirely."})
    assert said(out) == "Something else entirely."


def test_the_helper_passes_tool_events_and_a_short_match_through():
    filt = repeat_filter.RepeatFilter(["Done."])
    out = feed_all(filt, ["Done. And more."])
    assert said(out) == "Done. And more."
    call = {"type": "TOOL_CALL_START", "toolCallId": "t", "toolCallName": "x"}
    assert repeat_filter.RepeatFilter([EARLIER]).feed(call) == [call]


def test_the_helper_drops_a_repeat_split_over_many_small_deltas():
    out = feed_all(repeat_filter.RepeatFilter([EARLIER]), list(EARLIER + " New.") )
    assert said(out) == " New."


# ── D384 review: nothing to compare, only the first message, a match that ends inside a word ───────


def test_a_filter_with_nothing_to_compare_changes_no_event():
    filt = repeat_filter.RepeatFilter([])
    events = [
        {"type": "TEXT_MESSAGE_START", "messageId": "a"}, {"type": "TEXT_MESSAGE_END", "messageId": "a"},
        {"type": "TEXT_MESSAGE_START", "messageId": "b"}, {"type": "STEP_STARTED", "stepName": "x"},
        {"type": "TEXT_MESSAGE_CONTENT", "messageId": "b", "delta": "Hi"}, {"type": "TEXT_MESSAGE_END", "messageId": "b"},
    ]
    assert [filt.feed(e) for e in events] == [[e] for e in events] and filt.flush() == []


def test_only_the_first_message_of_a_continuation_is_held_or_dropped():
    filt = repeat_filter.RepeatFilter([EARLIER])
    first = feed_all(filt, [EARLIER])
    assert first == []
    later = [{"type": "TEXT_MESSAGE_START", "messageId": "n"}, {"type": "TEXT_MESSAGE_END", "messageId": "n"},
             {"type": "TEXT_MESSAGE_START", "messageId": "o"}, {"type": "TEXT_MESSAGE_CONTENT", "messageId": "o", "delta": EARLIER},
             {"type": "TEXT_MESSAGE_END", "messageId": "o"}]
    assert [e for ev in later for e in filt.feed(ev)] == later


def test_a_match_that_ends_inside_a_word_keeps_the_whole_word():
    candidate = "Here is the answer for the whole world"
    out = feed_all(repeat_filter.RepeatFilter([candidate]), [candidate + "wide view"])
    assert said(out) == "worldwide view"


# ── D387: the tail lasts until the first message ends ───────────────────────────────────────────────


def test_a_tool_event_inside_the_first_message_does_not_lose_its_start():
    filt = repeat_filter.RepeatFilter([EARLIER])
    call = {"type": "TOOL_CALL_START", "toolCallId": "t", "toolCallName": "x"}
    events = [
        {"type": "TEXT_MESSAGE_START", "messageId": "m"},
        {"type": "TEXT_MESSAGE_CONTENT", "messageId": "m", "delta": EARLIER},  # the whole earlier text: decided, start still held
        call,
        {"type": "TEXT_MESSAGE_CONTENT", "messageId": "m", "delta": " New words."},
        {"type": "TEXT_MESSAGE_END", "messageId": "m"},
    ]
    out = [e for event in events for e in filt.feed(event)]
    assert [e["type"] for e in out] == ["TOOL_CALL_START", "TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_END"]
    assert said(out) == " New words."
    assert out[1]["messageId"] == "m" and filt.flush() == []


def test_a_first_message_that_was_all_repeat_leaves_no_empty_message_after_a_tool_event():
    filt = repeat_filter.RepeatFilter([EARLIER])
    call = {"type": "TOOL_CALL_START", "toolCallId": "t", "toolCallName": "x"}
    events = [
        {"type": "TEXT_MESSAGE_START", "messageId": "m"},
        {"type": "TEXT_MESSAGE_CONTENT", "messageId": "m", "delta": EARLIER},
        call,
        {"type": "TEXT_MESSAGE_END", "messageId": "m"},
    ]
    assert [e["type"] for event in events for e in filt.feed(event)] == ["TOOL_CALL_START"]
