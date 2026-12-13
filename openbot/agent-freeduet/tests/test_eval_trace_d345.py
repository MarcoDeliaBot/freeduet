"""D345: Iris's local tool calls are written to a file on the eval stack only."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path

from freeduet import eval_trace, segment
from freeduet.agui import RunInput
from freeduet.bridge import ipc
from freeduet.iris_tools import IrisTools


def run_input() -> RunInput:
    return RunInput(thread_id="thread-45", run_id="run-9", messages=[{"role": "user", "content": "hi"}], tools=[])


def answer(name: str, arguments: dict) -> ipc.ToolReply:
    async def go():
        call = ipc.BridgeCall(name, arguments, asyncio.get_running_loop().create_future())
        await segment._answer_locally(IrisTools(run_input(), set()), call, None, run_input())
        return call.reply.result()

    return asyncio.run(go())


def lines(root: Path) -> list[dict]:
    path = root / eval_trace.FILE_NAME
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()] if path.exists() else []


def test_switch_off_writes_nothing(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv(eval_trace.SWITCH, raising=False)
    reply = answer("list_lessons", {})
    assert not reply.is_error
    assert not (tmp_path / eval_trace.FILE_NAME).exists()
    assert not (tmp_path / eval_trace.LOCK_NAME).exists()


def test_switch_not_exactly_one_writes_nothing(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv(eval_trace.SWITCH, "0")
    answer("list_lessons", {})
    assert lines(tmp_path) == []


def test_switch_on_writes_one_line_per_call_with_thread_and_reply(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv(eval_trace.SWITCH, "1")
    first = answer("list_lessons", {})
    second = answer("remove_lesson", {"code": "nope"})
    rows = lines(tmp_path)
    assert [r["tool"] for r in rows] == ["list_lessons", "remove_lesson"]
    assert all(r["thread"] == "thread-45" and r["run"] == "run-9" for r in rows)
    assert rows[0]["reply"] == first.text and rows[0]["is_error"] == first.is_error
    assert rows[1]["arguments"] == {"code": "nope"} and rows[1]["is_error"] == second.is_error
    assert all(r["time"] for r in rows)


def test_a_failed_write_never_reaches_the_turn(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv(eval_trace.SWITCH, "1")
    monkeypatch.setattr(eval_trace, "FILE_NAME", "no/such/folder/x.jsonl")
    assert not answer("list_lessons", {}).is_error


def test_the_file_is_capped(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv(eval_trace.SWITCH, "1")
    monkeypatch.setattr(eval_trace, "MAX_BYTES", 10)
    answer("list_lessons", {})
    answer("list_lessons", {})
    assert (tmp_path / eval_trace.ROTATED_NAME).exists()
    assert len(lines(tmp_path)) == 1
