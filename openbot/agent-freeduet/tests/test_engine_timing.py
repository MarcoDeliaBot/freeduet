"""D366. The record of why an engine was silent: the parser's counts, the line per attempt, the file, and what they never hold."""

from __future__ import annotations

import json
import logging

import pytest

from freeduet import engine_timing
from freeduet.stream_json import StreamParser
from helpers import post_run, run_body, standing

MARKER = "PRIVATE-" + "marker-" + "4242"  # built at run time: one recognisable string for every field that may carry content.
# Named MARKER, not after a credential: CodeQL tracks a variable with such a name into the log calls below and reports the test itself.
ASK = [standing(), {"id": "u1", "role": "user", "content": "Say hello."}]


@pytest.fixture(autouse=True)
def _fresh_record():
    engine_timing.drop()
    engine_timing.reset_warning()
    yield
    engine_timing.drop()
    engine_timing.reset_warning()


def line(event) -> str:
    return json.dumps(event)


def stream(inner) -> str:
    return line({"type": "stream_event", "event": inner})


def parser_on(times):
    ticks = iter(times)
    return StreamParser(clock=lambda: next(ticks))


# ── the parser's counts ────────────────────────────────────────────────────────────────────────────


def test_the_parser_counts_labels_and_notes_the_first_time_of_each_kind():
    parser = parser_on([1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0])
    parser.feed(line({"type": "system", "subtype": "init", "tools": []}))  # 1.0
    parser.feed(line({"type": "system", "subtype": "api_retry", "attempt": 2, "error_status": 529, "error": "overloaded"}))  # 2.0
    parser.feed(stream({"type": "message_start", "message": {"id": "m1"}}))  # 3.0
    parser.feed(stream({"type": "content_block_start", "content_block": {"type": "thinking"}}))  # 4.0
    parser.feed(stream({"type": "content_block_delta", "delta": {"type": "thinking_delta", "thinking": "hm"}}))  # 5.0
    parser.feed(stream({"type": "content_block_delta", "delta": {"type": "thinking_delta", "thinking": "hm"}}))  # 6.0
    parser.feed(stream({"type": "content_block_delta", "delta": {"type": "text_delta", "text": "Hi"}}))  # 7.0, then output at 8.0
    parser.feed("not json")  # 9.0
    summary = parser.timing(0.0)
    assert summary["events"] == {
        "system/init": 1, "system/api_retry": 1, "stream_event/message_start": 1,
        "stream_event/content_block_start/thinking": 1, "stream_event/content_block_delta/thinking_delta": 2,
        "stream_event/content_block_delta/text_delta": 1, "other": 1,
    }
    assert (summary["first_line"], summary["init"], summary["message_start"], summary["thinking"]) == (1.0, 1.0, 3.0, 5.0)
    assert summary["output"] == 8.0 and summary["last_line"] == 9.0 and summary["last_label"] == "other"
    assert summary["retries"] == [[2, 529]]
    assert summary["first_line"] <= summary["init"] <= summary["message_start"] <= summary["thinking"] <= summary["output"] <= summary["last_line"]


def test_a_label_part_that_is_not_a_fixed_word_counts_as_other():
    parser = StreamParser()
    for event in (
        {"type": "system", "subtype": "Has-Odd 1"},
        {"type": "weird type"},
        {"type": "stream_event", "event": {"type": "content_block_delta", "delta": {"type": "x" * 41}}},
        {"type": "stream_event", "event": {"type": "content_block_start", "content_block": {"type": "A/B"}}},
        {"type": "stream_event", "event": "not a dict"},
        {"type": "user"},
    ):
        parser.feed(line(event))
    assert parser.timing(0.0)["events"] == {"other": 5, "user": 1}


def test_counting_changes_nothing_that_feed_returns():
    lines = [
        line({"type": "system", "subtype": "init", "tools": ["mcp__freeduet__make_page"]}),
        stream({"type": "message_start", "message": {"id": "m1"}}),
        stream({"type": "content_block_delta", "delta": {"type": "text_delta", "text": "Hello"}}),
        line({"type": "assistant", "message": {"id": "m2", "content": [{"type": "tool_use", "id": "t1", "name": "mcp__freeduet__make_page", "input": {"a": 1}}]}}),
        line({"type": "result", "result": "Hello", "is_error": False}),
        stream({"type": "content_block_delta", "delta": {"type": "text_delta", "text": "after the result"}}),
    ]
    counted, broken = StreamParser(), StreamParser()
    broken.clock = lambda: 1 / 0  # even a clock that fails is invisible to the turn
    assert [counted.feed(raw) for raw in lines] == [broken.feed(raw) for raw in lines]
    assert counted.final == broken.final


def test_the_number_of_labels_is_bounded():
    parser = StreamParser()
    for number in range(200):
        parser.feed(line({"type": "system", "subtype": "kind_" + "a" * (number % 30) + "_" * (number // 30)}))
    assert len(parser.timing(0.0)["events"]) <= 41


# ── the line and the file ──────────────────────────────────────────────────────────────────────────


def timing_file(tmp_path):
    return tmp_path / "state" / engine_timing.FILE_NAME


def test_a_turn_writes_one_json_line_in_the_data_folder_of_the_state_file(client, fake_cli, tmp_path, monkeypatch, caplog):
    monkeypatch.setenv("FREEDUET_ENGINE_STATE_FILE", str(tmp_path / "state" / "engine-state.json"))
    fake_cli.plan([{"text": "Hello."}])
    with caplog.at_level(logging.INFO):
        post_run(client, run_body(ASK, run_id="run-t1", thread_id="thread-t1"))
    lines = timing_file(tmp_path).read_text(encoding="utf-8").splitlines()
    assert len(lines) == 1
    entry = json.loads(lines[0])
    print(lines[0])  # the example line of the report: pytest -s
    assert (entry["engine"], entry["thread"], entry["run"], entry["outcome"]) == ("Claude Code", "thread-t1", "run-t1", "answered")
    seconds = entry["seconds"]
    assert 0 <= seconds["started"] <= seconds["first_line"] <= seconds["output"] <= seconds["end"]
    assert entry["prompt_chars"] > 0 and entry["system_chars"] > 0 and entry["stderr_bytes"] == 0
    assert entry["seconds"]["events"]
    assert any(r.name == "engine_timing" and "engine timing" in r.getMessage() for r in caplog.records)


def test_the_file_rotates_at_one_mebibyte_with_two_backups_in_utf8(client, fake_cli, tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_ENGINE_STATE_FILE", str(tmp_path / "state" / "engine-state.json"))
    engine_timing.record({"engine": "e"})
    handler = engine_timing._handler
    assert (handler.maxBytes, handler.backupCount, handler.encoding) == (1024 * 1024, 2, "utf-8")


def test_a_record_that_cannot_be_written_never_fails_the_turn_and_warns_once(client, fake_cli, tmp_path, monkeypatch, caplog):
    blocker = tmp_path / "a-file"
    blocker.write_text("not a folder")
    monkeypatch.setenv("FREEDUET_ENGINE_STATE_FILE", str(blocker / "engine-state.json"))
    fake_cli.plan([{"text": "Hello."}], [{"text": "Hello again."}])
    with caplog.at_level(logging.WARNING):
        first = post_run(client, run_body(ASK, run_id="run-a"))[0]
        second = post_run(client, run_body(ASK, run_id="run-b"))[0]
    for events in (first, second):
        assert events[-1]["type"] == "RUN_FINISHED"
    warned = [r for r in caplog.records if r.name == "freeduet.engine_timing" and r.levelno == logging.WARNING]
    assert len(warned) == 1


def test_a_write_that_fails_after_the_file_is_open_is_one_warning_too(tmp_path, monkeypatch, caplog):
    monkeypatch.setenv("FREEDUET_ENGINE_STATE_FILE", str(tmp_path / "state" / "engine-state.json"))
    engine_timing.record({"engine": "first"})
    monkeypatch.setattr(engine_timing._handler, "emit", lambda record: engine_timing._handler.handleError(record))
    with caplog.at_level(logging.WARNING):
        engine_timing.record({"engine": "second"})
        engine_timing.record({"engine": "third"})
    assert len([r for r in caplog.records if r.levelno == logging.WARNING]) == 1


# ── what the record never holds ────────────────────────────────────────────────────────────────────


def test_no_content_reaches_a_log_record_or_the_file(tmp_path, monkeypatch, caplog):
    monkeypatch.setenv("FREEDUET_ENGINE_STATE_FILE", str(tmp_path / "state" / "engine-state.json"))
    parser = StreamParser()
    for event in (
        {"type": "system", "subtype": "init", "tools": [MARKER], "mcp_servers": [{"name": MARKER, "status": MARKER}], "cwd": "/home/" + MARKER},
        {"type": "system", "subtype": "api_retry", "attempt": 1, "error_status": 529, "error": MARKER, "message": MARKER},
        {"type": "system", "subtype": MARKER, "message": MARKER},
        {"type": MARKER, "text": MARKER},
        {"type": "stream_event", "event": {"type": "message_start", "message": {"id": MARKER, "content": [{"type": "text", "text": MARKER}]}}},
        {"type": "stream_event", "event": {"type": "content_block_start", "content_block": {"type": MARKER, "text": MARKER}}},
        {"type": "stream_event", "event": {"type": "content_block_delta", "delta": {"type": "thinking_delta", "thinking": MARKER}}},
        {"type": "stream_event", "event": {"type": "content_block_delta", "delta": {"type": "text_delta", "text": MARKER}}},
        {"type": "stream_event", "event": {"type": "content_block_delta", "delta": {"type": MARKER, "text": MARKER}}},
        {"type": "assistant", "message": {"id": "m", "content": [{"type": "tool_use", "id": "t", "name": "mcp__freeduet__x", "input": {"to": MARKER}}]}},
        {"type": "assistant", "error": MARKER, "message": {"content": [{"type": "text", "text": MARKER}]}, "api_error_status": 500},
        {"type": "result", "is_error": True, "result": MARKER},
    ):
        parser.feed(line(event))
    seconds = parser.timing(0.0)
    seconds["started"], seconds["end"] = 0.1, 1.0
    with caplog.at_level(logging.DEBUG):
        engine_timing.record(engine_timing.attempt_line(
            engine="Claude Code", member="member-1", thread="thread-1", run="run-1", outcome="stopped", seconds=seconds,
            prompt_chars=10, system_chars=20, stderr_bytes=0,
        ))
        engine_timing.warn_silent(engine="Claude Code", member="member-1", thread="thread-1", run="run-1", waited=180.0, summary=seconds)
    assert MARKER not in caplog.text
    assert all(MARKER not in record.getMessage() and MARKER not in str(record.args) for record in caplog.records)
    written = timing_file(tmp_path).read_text(encoding="utf-8")
    assert written.strip() and MARKER not in written
    assert json.loads(written)["seconds"]["events"]["other"] >= 3
    print(written)  # the example line of the report: pytest -s


def test_the_router_adapter_default_keeps_no_timing():
    from freeduet.engine_adapter import Diagnostics
    from freeduet.claude_engine import ClaudeEngine

    about = Diagnostics("t", "r", lambda: False, frozenset())
    assert ClaudeEngine().timing_summary(about) is None
    about.timing = lambda: {"first_line": None}
    assert ClaudeEngine().timing_summary(about) == {"first_line": None}
