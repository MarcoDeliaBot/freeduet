"""D281: a picture the person attaches reaches a compatible engine whose entry says its model sees pictures.

Everything runs against the fake CLI (`fake_claude.py`) through the real segment loop, as `test_compatible_engine.py` does: no
gateway, no network, no model. What is NOT run here: a real model reading a picture through the hop (Google AI Studio, OpenRouter,
Ollama). Every byte string is invented, and the picture's base64 is a long recognisable string so a leak is easy to find."""

from __future__ import annotations

import base64
import json
import logging

import pytest

from freeduet import claude_cli, engines
from freeduet.engine_state import EngineState
from freeduet.engines import parse_engines
from freeduet.transcript import Picture
from fake_engines import NOW
from gateway_support import data_with, rig
from helpers import standing, types
from test_compatible_engine import failure_run, play

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"PICTURE-BYTES-" * 60
PNG_B64 = base64.b64encode(PNG_BYTES).decode()
GOOGLE = "https://generativelanguage.googleapis.com/v1beta/openai"
OTHER = "https://openrouter.ai/api"


def asked(name="holiday-photo.png"):
    part = {"type": "image", "metadata": {"filename": name}, "source": {"type": "data", "mimeType": "image/png", "value": PNG_B64}}
    return [standing(), {"id": "u1", "role": "user", "content": [{"type": "text", "text": "what is on it?"}, part]}]


def stream_json_of(seen: dict) -> bool:
    argv = seen["argv"]
    return "--input-format" in argv and argv[argv.index("--input-format") + 1] == "stream-json"


# ── The adapter ──────────────────────────────────────────────────────────────────────────────────


def test_an_entry_with_pictures_on_gets_them_as_stream_json_on_stdin(fake_cli, tmp_path, monkeypatch, caplog):
    caplog.set_level(logging.INFO)
    gw = rig(tmp_path, monkeypatch, {"pictures": True})
    gw.plan([{"text": "A yellow square."}])
    events = play(gw.engine, asked())
    assert types(events)[-1] == "RUN_FINISHED"
    seen = gw.run(0)
    assert stream_json_of(seen) and seen["stdin_lines"] == 1
    assert seen["pictures"] == [{"type": "base64", "media_type": "image/png", "data": PNG_B64}]
    assert "passed to you as image 1 of 1" in seen["prompt"] and "you cannot see it" not in seen["prompt"]
    # counts and types only: no byte of the picture and not the name the person gave it
    assert "gets 1 picture(s) as stream-json input (image/png, " in caplog.text
    assert PNG_B64 not in caplog.text and "holiday-photo" not in caplog.text
    assert PNG_B64 not in json.dumps(seen["argv"]) + "".join(seen["env"])


def test_the_stdin_of_a_turn_with_pictures_is_picture_input_itself(fake_cli, tmp_path, monkeypatch):
    # the fake CLI parses the line; this pins that the bytes it got are what claude_cli.picture_input builds
    gw = rig(tmp_path, monkeypatch, {"pictures": True})
    gw.plan([{"text": "ok"}])
    play(gw.engine, asked())
    seen = gw.run(0)
    rebuilt = claude_cli.picture_input(seen["prompt"], [Picture("image/png", PNG_B64, "x", len(PNG_BYTES))])
    line = json.loads(rebuilt)
    assert [b["type"] for b in line["message"]["content"]] == ["image", "text"]
    assert line["message"]["content"][1]["text"] == seen["prompt"]


@pytest.mark.parametrize("entry", [{}, {"pictures": False}], ids=["default", "off"])
def test_an_entry_with_pictures_off_gets_the_text_note_exactly_as_before(fake_cli, tmp_path, monkeypatch, entry):
    gw = rig(tmp_path, monkeypatch, entry)
    gw.plan([{"text": "I cannot see it."}])
    play(gw.engine, asked())
    seen = gw.run(0)
    assert not stream_json_of(seen) and "pictures" not in seen and "input_format" not in seen
    assert "This version does not pass pictures on to the engine you run on, so you cannot see it" in seen["prompt"]
    assert PNG_B64 not in json.dumps(seen)


def test_the_switch_turns_the_pictures_off_for_every_engine(fake_cli, tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_PICTURES", "off")
    gw = rig(tmp_path, monkeypatch, {"pictures": True})
    gw.plan([{"text": "I cannot see it."}])
    play(gw.engine, asked())
    seen = gw.run(0)
    assert not stream_json_of(seen) and "pictures" not in seen
    assert "you cannot see it" in seen["prompt"]


def test_a_turn_with_no_picture_is_unchanged_on_an_entry_with_pictures_on(fake_cli, tmp_path, monkeypatch):
    gw = rig(tmp_path, monkeypatch, {"pictures": True})
    gw.plan([{"text": "hi"}])
    play(gw.engine, [standing(), {"id": "u1", "role": "user", "content": "hello"}])
    seen = gw.run(0)
    assert not stream_json_of(seen) and "pictures" not in seen


def test_a_failed_turn_with_pictures_is_a_refused_request_and_the_breaker_records_nothing(fake_cli, tmp_path, monkeypatch):
    gw = rig(tmp_path, monkeypatch, {"pictures": True})
    gw.plan(failure_run("gateway_502.jsonl"))  # without a picture this one is "degraded" (see test_compatible_engine.py)
    state = EngineState(None, now=NOW)
    events = play(state.recorded(gw.engine), asked())
    assert types(events)[-1] == "RUN_ERROR"
    row = state.row("gw")
    assert (row.state, row.last_failure_kind) == ("ready", None)


def test_the_same_failure_without_pictures_still_degrades_the_engine(fake_cli, tmp_path, monkeypatch):
    gw = rig(tmp_path, monkeypatch, {"pictures": False})
    gw.plan(failure_run("gateway_502.jsonl"))
    state = EngineState(None, now=NOW)
    play(state.recorded(gw.engine), asked())
    assert (state.row("gw").state, state.row("gw").last_failure_kind) == ("degraded", "transient")


def test_a_stream_that_ends_without_a_result_after_a_picture_is_a_refused_request_too(fake_cli, tmp_path, monkeypatch, caplog):
    caplog.set_level(logging.DEBUG)
    gw = rig(tmp_path, monkeypatch, {"pictures": True})
    gw.plan([{"stderr": f"cannot read this line: {PNG_B64}"}, {"exit": 1}])
    state = EngineState(None, now=NOW)
    events = play(state.recorded(gw.engine), asked())
    assert events[-1]["type"] == "RUN_ERROR"
    assert (state.row("gw").state, state.row("gw").last_failure_kind) == ("ready", None)
    assert PNG_B64 not in caplog.text and PNG_B64 not in json.dumps(events)
    assert "holiday-photo" not in caplog.text


def test_the_next_engine_in_a_segment_gets_its_own_prompt(fake_cli, tmp_path, monkeypatch):
    # No state is shared between adapters: an engine with pictures off, run after one that carried them, gets the note.
    (tmp_path / "a").mkdir()
    (tmp_path / "b").mkdir()
    first = rig(tmp_path / "a", monkeypatch, {"pictures": True})
    second = rig(tmp_path / "b", monkeypatch, {"pictures": False})
    first.plan([{"text": "one"}])
    second.plan([{"text": "two"}])
    play(first.engine, asked())
    play(second.engine, asked())
    assert stream_json_of(first.run(0)) and not stream_json_of(second.run(0))
    assert "you cannot see it" in second.run(0)["prompt"] and "you cannot see it" not in first.run(0)["prompt"]


# ── The entry's field ────────────────────────────────────────────────────────────────────────────


def entry_of(**fields) -> dict:
    return {"kind": "anthropic-compatible", "billing": "free", "tier": "C", "enabled": False, "model": "gemini-3.8-flash",
            "credential_secret_ref": "env:SOME_KEY", "base_url": GOOGLE, **fields}


def loaded(**fields):
    return parse_engines(data_with(extra={"e": entry_of(**fields)})).engines["e"]


@pytest.mark.parametrize("fields, expected", [
    ({"format": "openai"}, True),
    ({"format": "gemini-live", "model": "gemini-3.8-live"}, True),
    ({}, False),  # Google's address but the Messages format: not translated, so not assumed
    ({"format": "openai", "base_url": OTHER, "model": "x/y:free"}, False),
    ({"format": "openai", "base_url": "http://localhost:11434/v1", "model": "llama", "no_key": True, "credential_secret_ref": None}, False),
    ({"format": "openai", "pictures": False}, False),
    ({"format": "openai", "base_url": OTHER, "model": "x/y:free", "pictures": True}, True),
])
def test_the_pictures_default_and_an_explicit_value(fields, expected):
    assert loaded(**fields).pictures is expected


@pytest.mark.parametrize("value", ["yes", "false", 1, 0, [], {"a": 1}], ids=repr)
def test_a_value_that_is_not_a_boolean_loads_as_false_with_one_warning(value, caplog):
    engines._WARNED_PICTURES.clear()
    caplog.set_level(logging.WARNING, logger="freeduet.engines")
    engine = loaded(format="openai", pictures=value)  # the file stays valid (D278)
    assert engine.pictures is False
    assert caplog.text.count("engine `e`: `pictures` must be true or false") == 1
    loaded(format="openai", pictures=value)  # one warning for the entry, not one for every load
    assert caplog.text.count("engine `e`: `pictures` must be true or false") == 1

