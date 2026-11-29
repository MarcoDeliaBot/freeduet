"""D276: the live smoke script runs end to end against a fake OpenAI-format server, and prints no key and no long text."""

from __future__ import annotations

import asyncio
import importlib.util
import sys
from pathlib import Path

import pytest

from freeduet import engine_panel as panel
from test_gemini_live import FINAL, call, stream_of
from test_openai_format import KEY, Upstream


def load():
    path = Path(__file__).resolve().parents[1] / "scripts" / "smoke_openai_engine.py"
    spec = importlib.util.spec_from_file_location("smoke_openai_engine", path)
    module = importlib.util.module_from_spec(spec)
    sys.modules["smoke_openai_engine"] = module
    spec.loader.exec_module(module)
    return module


def test_the_smoke_script_makes_both_requests_and_prints_only_the_summary(tmp_path, monkeypatch, capsys):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("FREEDUET_ENGINES_FILE", raising=False)
    smoke = load()
    long_text = "word " * 60 + KEY

    async def go():
        final = [piece.replace("Done.", long_text) for piece in FINAL]
        async with Upstream((200, stream_of(call(0, "call_1", name="get_time", arguments='{"zone": "Europe/Rome"}'))), (200, final)) as up:
            monkeypatch.setattr(panel, "_configured", lambda provider_id, environ: (panel.PROVIDERS["google"], up.url, "gemini-3.1-flash-lite", KEY))
            return await smoke.main("google", None), up.requests

    code, requests = asyncio.run(go())
    out = capsys.readouterr().out
    assert code == 0 and "tool_use came back: yes" in out and "second request succeeded: yes" in out
    assert "HTTP 200" in out and "message_start > content_block_start" in out
    assert KEY not in out and max(len(line) for line in out.splitlines()) < 200
    tool = requests[0][2]["tools"][0]["function"]
    assert tool["name"] == "get_time" and tool["parameters"]["additionalProperties"] is False and "$schema" not in tool["parameters"]
    assert requests[0][1]["authorization"] == f"Bearer {KEY}" and len(requests) == 2


def test_the_smoke_script_stops_with_a_word_when_there_is_no_key(tmp_path, monkeypatch, capsys):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("FREEDUET_ENGINES_FILE", raising=False)
    smoke = load()
    assert asyncio.run(smoke.main("google", None)) == 2
    assert "cannot start" in capsys.readouterr().out
