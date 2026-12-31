"""D385: the server's light model jobs run on the Claude plan first (logins, free assistants, local models, paid last)."""

from __future__ import annotations

import asyncio

import pytest

from freeduet import claude_cli
from freeduet import server_calls as aux
from freeduet.assistants import AssistantClient
from freeduet.server_calls import Purpose
from test_server_calls import FakeClaude, engines_config, titler_body

# D449: the skill check is not a light call: it has its own list of engines (test_server_calls_skill_check_d449.py).
LIGHT = [p for p in Purpose if p not in aux.STRICT_PURPOSES and p is not Purpose.SKILL_CHECK]


def ids(purpose, config=None):
    return [engine.id for engine in aux.plan(purpose, config or engines_config())]


@pytest.mark.parametrize("purpose", LIGHT)
def test_the_login_is_first_then_the_free_assistant(purpose):
    order = ids(purpose)
    assert order[0] == "claude-code"
    assert order.index("local") == 1


def test_strict_purposes_are_unchanged():
    for purpose in aux.STRICT_PURPOSES:
        assert "local" not in ids(purpose)
        assert ids(purpose)[0] == "claude-code"


def request():
    return aux.parse_request(titler_body())


def run_answer(claude, purpose=Purpose.TITLE, config=None, **kw):
    runtime = aux.AuxRuntime(run_claude_text=claude, engines=config or engines_config(), assistant=AssistantClient(), **kw)
    return asyncio.run(aux.answer(runtime, request(), purpose, runtime.engines_config()))


def test_a_light_call_asks_claude_for_haiku_and_low_effort():
    seen = []

    def claude(system, prompt, model, effort=None):
        seen.append((model, effort))
        return "ok"

    assert run_answer(claude)[1].id == "claude-code"
    assert seen == [("haiku", "low")]


def test_a_model_named_in_the_engines_file_wins():
    def mutate(data):
        data["engines"]["claude-code"]["model"] = "sonnet"

    seen = []

    def claude(system, prompt, model, effort=None):
        seen.append(model)
        return "ok"

    run_answer(claude, config=engines_config(mutate))
    assert seen == ["sonnet"]


def test_a_strict_call_keeps_the_servers_model_and_no_effort():
    seen = []

    def claude(system, prompt, model, effort=None):
        seen.append((model, effort))
        return "ok"

    run_answer(claude, purpose=Purpose.AUTO_REVIEW)
    assert seen == [("claude-sonnet-5-5", None)]


def test_a_three_argument_runner_still_works():
    assert run_answer(FakeClaude())[0] == "Claude answer"


def test_a_held_claude_is_skipped_without_being_started():
    claude = FakeClaude()
    runtime = aux.AuxRuntime(
        run_claude_text=claude, engines=engines_config(), assistant=AssistantClient(),
        engine_hold=lambda engine_id: "held by its limit until it ends" if engine_id == "claude-code" else None,
    )

    class Helper:
        async def complete(self, **kw):
            return "Helper answer"

    runtime.assistant = Helper()
    text, engine = asyncio.run(aux.answer(runtime, request(), Purpose.TITLE, runtime.engines_config()))
    assert (text, engine.id) == ("Helper answer", "local") and claude.calls == []


def test_a_slow_claude_falls_through_to_the_next_engine(monkeypatch):
    monkeypatch.setattr(aux, "LIGHT_CLAUDE_TIMEOUT_S", 0.05)

    async def slow(system, prompt, model):
        await asyncio.sleep(5)
        return "late"

    class Helper:
        async def complete(self, **kw):
            return "Helper answer"

    runtime = aux.AuxRuntime(run_claude_text=slow, engines=engines_config(), assistant=Helper())
    text, engine = asyncio.run(aux.answer(runtime, request(), Purpose.TITLE, runtime.engines_config()))
    assert (text, engine.id) == ("Helper answer", "local")


def test_the_bound_is_one_the_code_already_uses():
    from freeduet.assistants import DEFAULT_TIMEOUT_S

    assert aux.LIGHT_CLAUDE_TIMEOUT_S == DEFAULT_TIMEOUT_S < claude_cli.TEXT_TIMEOUT_SECONDS


def test_the_command_is_the_locked_down_one_with_model_and_effort(tmp_path):
    command = claude_cli.build_text_command("claude", "", "haiku", tmp_path, "low")
    assert command[: len(claude_cli.TEXT_ARGS)] == ["claude", *claude_cli.TEXT_ARGS][: len(claude_cli.TEXT_ARGS)]
    assert "--tools" in command and command[command.index("--tools") + 1] == ""
    assert command[command.index("--model") + 1] == "haiku"
    assert command[command.index("--effort") + 1] == "low"
    assert "--effort" not in claude_cli.build_text_command("claude", "", "haiku", tmp_path)
    assert "--effort" not in claude_cli.build_text_command("claude", "", None, tmp_path, "free text; rm")


def test_one_timing_line_per_light_call(caplog):
    caplog.set_level("INFO", logger="freeduet.server_calls")
    run_answer(FakeClaude("secret answer"))
    lines = [r.getMessage() for r in caplog.records if " took " in r.getMessage()]
    assert len(lines) == 1 and "title" in lines[0] and "claude-code" in lines[0]
    assert "secret answer" not in lines[0]
