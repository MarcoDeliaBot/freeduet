"""D277: the Live smoke script runs end to end against a fake Live server, and prints no key, no audio and no long text."""

from __future__ import annotations

import asyncio
import importlib.util
import sys
from pathlib import Path

from freeduet import engine_panel as panel
from test_live_engine import AUDIO, KEY, FakeLive, calls, done, words


def load():
    scripts = str(Path(__file__).resolve().parents[1] / "scripts")
    sys.path.insert(0, scripts)
    spec = importlib.util.spec_from_file_location("smoke_live_engine", Path(scripts) / "smoke_live_engine.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules["smoke_live_engine"] = module
    spec.loader.exec_module(module)
    return module


def test_the_smoke_script_makes_three_steps_on_two_sessions_and_prints_only_the_summary(tmp_path, monkeypatch, capsys):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("FREEDUET_ENGINES_FILE", raising=False)
    smoke = load()
    long_text = "word " * 60 + KEY

    async def go():
        script = [
            calls(("c1", "get_time", {"zone": "Europe/Rome"}), prompt=300),
            words(long_text) + done(prompt=320, response=9),
            words("Hello.") + done(prompt=40, response=2),
        ]
        async with FakeLive(*script) as live:
            monkeypatch.setattr(panel, "_configured", lambda provider_id, environ: (panel.PROVIDERS["google"], live.url, "gemini-3.8-live", KEY))
            return await smoke.main(None), live.connections

    code, connections = asyncio.run(asyncio.wait_for(go(), 30))
    out = capsys.readouterr().out
    assert code == 0 and "tool_use came back: yes" in out and "step 2 (tool_result answered with text): yes" in out
    assert "tokens of step 2: same session, tokens prompt 320" in out and "Live sessions opened: 2" in out
    assert KEY not in out and AUDIO not in out and max(len(line) for line in out.splitlines()) < 200
    assert len(connections) == 2 and connections[0]["headers"]["x-goog-api-key"] == KEY


def test_the_smoke_script_stops_with_a_word_when_there_is_no_key(tmp_path, monkeypatch, capsys):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("FREEDUET_ENGINES_FILE", raising=False)
    smoke = load()
    assert asyncio.run(smoke.main(None)) == 2
    assert "cannot start" in capsys.readouterr().out
