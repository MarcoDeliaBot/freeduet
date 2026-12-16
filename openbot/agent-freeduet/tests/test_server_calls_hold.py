"""D372: a free helper that did not answer is skipped for a while by the server's short calls (answer() called directly)."""

from __future__ import annotations

import asyncio

from freeduet import server_calls as aux
from freeduet.assistants import AssistantError
from freeduet.server_calls import Purpose
from test_server_calls import FakeClaude, engines_config, titler_body


class Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


class Helper:
    """Stands in for the assistant client: `complete` raises `error` (or returns `text`) and counts the calls."""

    def __init__(self, error: Exception | None = None, text: str = "Helper answer"):
        self.error, self.text, self.calls = error, text, 0

    async def complete(self, **kwargs):
        self.calls += 1
        if self.error is not None:
            raise self.error
        return self.text


def attempt(call):
    """D385: Claude is first and these tests make it fail, so a helper that fails too leaves no answer."""
    try:
        return call()
    except aux.NoEngineAnswered:
        return None


def run(helper, claude=None, clock=None, hold=None):
    clock = clock or Clock()
    runtime = aux.AuxRuntime(
        run_claude_text=claude or FakeClaude(error=aux.EngineUnavailable("Claude Code is not available")),  # D385: Claude is first, so these tests make it fail to reach the helper
        engines=engines_config(),
        assistant=helper,
        clock=clock,
        engine_hold=hold,
    )
    request = aux.parse_request(titler_body())

    def call():
        return asyncio.run(aux.answer(runtime, request, Purpose.TITLE, runtime.engines_config()))

    return runtime, call, clock


def test_a_helper_that_timed_out_is_not_started_on_the_next_call():
    helper, claude = Helper(AssistantError("no answer within 8 s")), FakeClaude(error=aux.EngineUnavailable("down"))
    _, call, _ = run(helper, claude)
    try:
        call()
    except aux.NoEngineAnswered:
        pass
    claude.error = None  # D385: Claude is first; once it answers, the held helper is not started
    assert call()[1].id == "claude-code"
    assert call()[1].id == "claude-code"
    assert helper.calls == 1
    assert len(claude.calls) == 3


def test_it_is_tried_again_after_the_hold():
    helper = Helper(AssistantError("unreachable (ConnectError)"))
    claude = FakeClaude(error=aux.EngineUnavailable("down"))
    _, call, clock = run(helper, claude)
    attempt(call)
    claude.error = None  # D385: Claude is first, so while it answers the helper is not reached at all
    clock.now += aux.HELPER_HOLD_FAILED_S - 1
    call()
    assert helper.calls == 1
    claude.error = aux.EngineUnavailable("down")
    clock.now += 2
    attempt(call)  # Claude fails again and the hold has ended: the helper is tried again
    assert helper.calls == 2


def test_an_empty_answer_holds_for_the_shorter_time():
    helper = Helper(AssistantError("the engine's answer had no text"))
    _, call, clock = run(helper)
    attempt(call)
    clock.now += aux.HELPER_HOLD_EMPTY_S + 1
    assert aux.HELPER_HOLD_EMPTY_S < aux.HELPER_HOLD_FAILED_S
    attempt(call)
    assert helper.calls == 2


def test_a_whitespace_answer_holds_for_the_shorter_time():
    helper = Helper(text="   ")
    runtime, call, _ = run(helper)
    attempt(call)
    until, _why = runtime.helper_holds["local"]
    assert until == 1000.0 + aux.HELPER_HOLD_EMPTY_S


def test_an_error_status_is_not_remembered():
    helper = Helper(AssistantError("answered 503"))
    _, call, _ = run(helper)
    attempt(call)
    attempt(call)
    assert helper.calls == 2


def test_the_login_and_a_paid_engine_are_never_held_this_way():
    runtime, _, _ = run(Helper())
    engines = runtime.engines_config().engines
    for engine_id in ("claude-code", "anthropic-api"):
        aux._hold_helper(runtime, engines[engine_id], AssistantError("no answer within 8 s"))
    assert runtime.helper_holds == {}
    assert not aux._helper_held(runtime, engines["claude-code"])


def test_when_every_helper_is_held_the_call_still_tries_it():
    helper = Helper(AssistantError("no answer within 8 s"))
    claude = FakeClaude(error=aux.EngineUnavailable("Claude Code is not available"))
    runtime, call, _ = run(helper, claude)
    try:
        call()
    except aux.NoEngineAnswered:
        pass
    assert helper.calls == 1 and "local" in runtime.helper_holds
    helper.error = None  # the helper is back, still inside its hold
    text, engine = call()
    assert (text, engine.id) == ("Helper answer", "local")
    assert helper.calls == 2
    assert "local" not in runtime.helper_holds  # an answer clears the hold


def test_changed_settings_clear_the_holds():
    runtime, call, _ = run(Helper(AssistantError("no answer within 8 s")))
    attempt(call)
    assert runtime.helper_holds
    previous = aux._runtime
    aux._runtime = runtime
    try:
        aux.reload_engines()
    finally:
        aux._runtime = previous
    assert runtime.helper_holds == {}
