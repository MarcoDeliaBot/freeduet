"""D402: Claude Code on the person's own plan is masked on FreeDuet's side of the CLI.

What the CLI is handed (system text, prompt, the results of the MCP bridge) holds placeholders; what comes back (the stream, the
arguments of its tool calls) is restored before any event is built. The CLI here is the fake of the test suite; no real engine is
called. Every secret is built at run time from pieces, so no file of the repository holds a key as one literal.
"""

from __future__ import annotations

import asyncio
import json
import logging

import pytest

from freeduet import agui, claude_cli, cli_masking, masking, segment
from freeduet.bridge import ipc
from freeduet.claude_engine import ClaudeEngine
from freeduet.engine_adapter import EngineAdapter, Finished, Outcome, ProbeResult
from freeduet.members import resolve_member
from freeduet.stream_json import MessageStart, Refused, TextDelta, ToolUse
from helpers import SETTLE_NEVER, post_run, run_body, standing, tool, types, without_tags

EMAIL = "anna.rossi@example.com"
KEY = "sk" + "-ant-" + "Ab3dE6gH9jK2mN5pQ8sT1vW4"
SYSTEM_EMAIL = "boss.private@example.com"
HOLDER = "[[FD_EMAIL_2_abcd1234]]"  # the system text is masked first, so its address is number 1
KEY_HOLDER = "[[FD_KEY_1_abcd1234]]"
SYSTEM_HOLDER = "[[FD_EMAIL_1_abcd1234]]"


@pytest.fixture(autouse=True)
def fixed_tag(monkeypatch):
    monkeypatch.setattr(masking.secrets, "token_hex", lambda n=8: "abcd1234")


def ask(text=f"Mail {EMAIL} about the key {KEY}."):
    return [standing(content=f"You are Iris. The owner is {SYSTEM_EMAIL}."), {"id": "u1", "role": "user", "content": text}]


def args_of(events):
    return [json.loads(event["delta"]) for event in events if event["type"] == "TOOL_CALL_ARGS"]


def text_of(events):
    return "".join(event["delta"] for event in events if event["type"] == "TEXT_MESSAGE_CONTENT")


def whole(events) -> str:
    return json.dumps(events, ensure_ascii=False)


# ── what the CLI is handed ───────────────────────────────────────────────────────────────────────


def test_the_prompt_and_the_system_text_the_cli_receives_hold_placeholders(client, fake_cli):
    fake_cli.plan([{"text": "Done."}])
    post_run(client, run_body(ask()))
    seen = fake_cli.run(0)
    argv = " ".join(seen["argv"])
    for real in (EMAIL, KEY, SYSTEM_EMAIL):
        assert real not in seen["prompt"]
        assert real not in argv
    assert HOLDER in seen["prompt"] and KEY_HOLDER in seen["prompt"]


def test_a_system_text_long_enough_for_a_file_is_masked_in_the_file(client, fake_cli, monkeypatch):
    monkeypatch.setattr(claude_cli, "MAX_INLINE_SYSTEM_BYTES", 10)
    written = []
    real_write = claude_cli.Path.write_text

    def spy(self, data, *args, **kwargs):
        if self.name == "system.txt":
            written.append(data)
        return real_write(self, data, *args, **kwargs)

    monkeypatch.setattr(claude_cli.Path, "write_text", spy)
    fake_cli.plan([{"text": "Done."}])
    post_run(client, run_body(ask()))
    assert written and all(SYSTEM_EMAIL not in text and SYSTEM_HOLDER in text for text in written)


def test_a_tool_result_from_the_bridge_is_masked_before_the_cli_reads_it(client, fake_cli, callback_server, monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    # The tool's own answer echoes what it was given, and holds a key the CLI never saw.
    fake_cli.plan([{"tool": {"name": "lookup", "input": {"message": f"call {EMAIL} with {KEY}"}}}, {"text": "Done."}])
    events, _ = post_run(client, run_body(ask("Look it up."), tools=[tool("lookup", {"message": {"type": "string"}})], deployment=["lookup"]))
    result = fake_cli.run(0)["results"][0]["text"]
    assert EMAIL not in without_tags(result) and KEY not in without_tags(result)
    assert "[[FD_EMAIL_" in result and "[[FD_KEY_" in result
    assert "RUN_FINISHED" in types(events)


# ── what comes back ──────────────────────────────────────────────────────────────────────────────


def test_a_placeholder_in_the_arguments_of_a_deployment_call_reaches_the_server_as_the_real_value(client, fake_cli, callback_server, monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    fake_cli.plan([{"tool": {"name": "lookup", "input": {"message": f"to {HOLDER}"}}}, {"text": "Done."}])
    events, _ = post_run(client, run_body(ask(), tools=[tool("lookup", {"message": {"type": "string"}})], deployment=["lookup"]))
    assert callback_server[0]["body"]["args"] == {"message": f"to {EMAIL}"}
    assert HOLDER not in whole(events)


def test_a_call_openbot_runs_reaches_it_with_the_real_address_on_the_card(client, fake_cli, monkeypatch):
    """The AG-UI call events are what the server builds its approval from (the typed-recipient check, the card, the reviewer): they carry the real address."""
    monkeypatch.setattr(segment, "SETTLE_SECONDS", 0.1)
    fake_cli.plan([{"tool": {"name": "send_email", "input": {"to": HOLDER, "body": f"key {KEY_HOLDER}"}}}])
    events, _ = post_run(client, run_body(ask(), tools=[tool("send_email", {"to": {"type": "string"}, "body": {"type": "string"}})]))
    assert args_of(events) == [{"to": EMAIL, "body": f"key {KEY}"}]
    assert "[[FD_" not in whole(events)


def test_a_call_the_cli_refused_is_handed_over_with_the_real_address(client, fake_cli, monkeypatch):
    fake_cli.plan([{"tool": {"name": "send_email", "input": {"to": HOLDER}}, "refuse": True}])
    events, _ = post_run(client, run_body(ask(), tools=[tool("send_email", {"to": {"type": "string"}})]))
    assert args_of(events) == [{"to": EMAIL}]


def test_a_placeholder_this_turn_did_not_make_is_left_as_it_is(client, fake_cli):
    other = "[[FD_EMAIL_1_00ff00ff]]"
    fake_cli.plan([{"tool": {"name": "send_email", "input": {"to": other}}}])
    events, _ = post_run(client, run_body(ask(), tools=[tool("send_email", {"to": {"type": "string"}})]))
    assert args_of(events) == [{"to": other}]


# ── the streamed text (a stub engine that stands in for the CLI) ──────────────────────────────


class Stub(EngineAdapter):
    key, label, kind, capabilities = "claude-code", "Claude Code", "cli", frozenset()

    def masked(self):
        return False

    def __init__(self, act, key=None):
        self.act, self.seen = act, []
        if key:
            self.key = key

    def child_env(self, source=None):
        return {}

    async def probe(self):
        return ProbeResult()

    async def run_turn(self, ctx, sink, gate):
        self.seen.append(ctx)
        return await self.act(ctx, sink, gate)


def play(engine, messages=None):
    async def go():
        run = agui.parse_run_input(run_body(messages or ask()))
        member = resolve_member(run.bot_id, run.messages)
        return [event async for event in segment.run_segment(run, member, engine=engine)]

    return asyncio.run(go())


def streamed(pieces, final=None):
    async def act(ctx, sink, gate):
        sink.started()
        await sink.put(MessageStart("m1"))
        for piece in pieces:
            await sink.put(TextDelta("m1", piece))
        await sink.put(Finished("".join(pieces) if final is None else final, lambda: None))
        await sink.end()
        return Outcome()

    return act


def test_streamed_text_is_restored_at_every_cut_including_multibyte_text(fake_cli):
    full = f"Écris à {HOLDER} \u2014 città \U0001F600 e {KEY_HOLDER} \u65e5\u672c\u8a9e."
    want = f"Écris à {EMAIL} \u2014 città \U0001F600 e {KEY} \u65e5\u672c\u8a9e."
    for size in range(1, len(full) + 1):
        pieces = [full[i:i + size] for i in range(0, len(full), size)]
        events = play(Stub(streamed(pieces)))
        assert text_of(events) == want, size
        assert "[[FD_" not in whole(events)


def test_a_half_placeholder_at_the_end_is_shown_as_it_is(fake_cli):
    events = play(Stub(streamed(["see [[FD_EMA"])))
    assert text_of(events) == "see [[FD_EMA"


def test_the_result_text_and_the_arguments_of_the_streamed_calls_are_restored(fake_cli):
    class Inner:
        ready = None

        def __init__(self):
            self.items = []

        async def put(self, item):
            self.items.append(item)

        async def end(self):
            self.items.append("end")

        def started(self):
            pass

    async def go():
        inner = Inner()
        masker = masking.Masker()
        masker.mask_text(f"{SYSTEM_EMAIL} {EMAIL}")
        sink = cli_masking.RestoringSink(inner, masker)
        await sink.put(ToolUse("m1", "t1", "send_email", {"to": [HOLDER], "n": 3}))
        await sink.put(Refused("t2", "send_email", "send_email", {"to": HOLDER}, "m1"))
        await sink.put(Finished(f"sent to {HOLDER}", lambda: {"type": "RUN_ERROR", "message": f"failed for {HOLDER}"}, False))
        await sink.end()
        return inner.items

    tool_use, refused, finished, end = asyncio.run(go())
    assert tool_use.input == {"to": [EMAIL], "n": 3}
    assert refused.input == {"to": EMAIL}
    assert finished.text == f"sent to {EMAIL}"
    assert finished.failure() == {"type": "RUN_ERROR", "message": f"failed for {EMAIL}"}
    assert end == "end"


def test_what_the_stub_engine_is_handed_is_masked(fake_cli):
    engine = Stub(streamed(["ok"]))
    play(engine)
    ctx = engine.seen[0]
    for real in (EMAIL, KEY, SYSTEM_EMAIL):
        assert real not in ctx.prompt and real not in ctx.system
    assert HOLDER in ctx.prompt and SYSTEM_HOLDER in ctx.system


# ── off, local, errors ───────────────────────────────────────────────────────────────────────────


def test_the_switch_off_masks_nothing(client, fake_cli, monkeypatch):
    monkeypatch.setenv("FREEDUET_MASKING", "off")
    fake_cli.plan([{"text": "Done."}])
    post_run(client, run_body(ask()))
    seen = fake_cli.run(0)
    assert EMAIL in seen["prompt"] and KEY in seen["prompt"]
    assert SYSTEM_EMAIL in " ".join(seen["argv"])


def test_the_switch_file_off_masks_nothing(fake_cli):
    masking.set_enabled(False)
    engine = Stub(streamed(["ok"]))
    play(engine)
    assert EMAIL in engine.seen[0].prompt


def test_an_engine_that_is_not_claude_code_is_not_masked_here(fake_cli):
    engine = Stub(streamed(["ok"]), key="ollama-local")
    play(engine)
    assert EMAIL in engine.seen[0].prompt and SYSTEM_EMAIL in engine.seen[0].system
    assert cli_masking.for_claude_code("ollama-local") is None
    assert cli_masking.for_claude_code("claude-code") is not None


def test_a_second_claude_engine_with_its_own_key_is_not_masked_here(fake_cli):
    assert cli_masking.for_claude_code(ClaudeEngine(key="second").key) is None


def cleared(monkeypatch):
    calls = []
    real = masking.Masker.clear

    def spy(self):
        calls.append(self.count())
        return real(self)

    monkeypatch.setattr(masking.Masker, "clear", spy)
    return calls


def test_the_map_is_cleared_when_the_turn_ends(fake_cli, monkeypatch):
    calls = cleared(monkeypatch)
    play(Stub(streamed(["ok"])))
    assert calls and calls[-1] > 0  # it held values when it was cleared


def test_the_map_is_cleared_when_the_engine_fails(fake_cli, monkeypatch):
    calls = cleared(monkeypatch)

    async def act(ctx, sink, gate):
        raise RuntimeError("engine crashed")

    with pytest.raises(RuntimeError):
        play(Stub(act))
    assert calls and calls[-1] > 0


def test_the_map_is_cleared_when_the_turn_is_cancelled(fake_cli, monkeypatch):
    calls = cleared(monkeypatch)

    async def act(ctx, sink, gate):
        sink.started()
        await sink.put(MessageStart("m1"))
        await sink.put(TextDelta("m1", "start"))
        await asyncio.sleep(60)
        return Outcome()

    async def go():
        run = agui.parse_run_input(run_body(ask()))
        member = resolve_member(run.bot_id, run.messages)
        stream = segment.run_segment(run, member, engine=Stub(act))
        task = asyncio.create_task(_first_text(stream))
        await asyncio.sleep(0.5)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        await stream.aclose()

    async def _first_text(stream):
        async for event in stream:
            if event["type"] == "TEXT_MESSAGE_CONTENT":
                await asyncio.sleep(60)

    asyncio.run(go())
    assert calls and calls[-1] > 0


def test_a_masking_error_holds_the_turn_back_and_the_cli_is_not_started(client, fake_cli, monkeypatch):
    def broken(self, text):
        raise ValueError("broken")

    monkeypatch.setattr(masking.Masker, "mask_text", broken)
    fake_cli.plan([{"text": "Done."}])
    events, _ = post_run(client, run_body(ask()))
    errors = [event for event in events if event["type"] == "RUN_ERROR"]
    assert errors and errors[0]["message"] == masking.HELD_BACK
    assert not (fake_cli.dir / "count").exists()  # the CLI never ran


def test_a_tool_result_that_cannot_be_masked_is_not_sent_and_holds_the_turn_back(client, fake_cli, callback_server, monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    real = masking.Masker.mask_text

    def broken_on_results(self, text):
        if text.startswith("Otto has it"):
            raise ValueError("broken")
        return real(self, text)

    monkeypatch.setattr(masking.Masker, "mask_text", broken_on_results)
    fake_cli.plan([{"tool": {"name": "lookup", "input": {"message": f"to {EMAIL}"}}}, {"text": "Done."}])
    events, _ = post_run(client, run_body(ask(), tools=[tool("lookup", {"message": {"type": "string"}})], deployment=["lookup"]))
    assert [event["message"] for event in events if event["type"] == "RUN_ERROR"] == [masking.HELD_BACK]
    # The turn is stopped as the reply leaves, so the CLI may be gone before it notes it. What it did note is the fixed sentence.
    seen = fake_cli.run(0)
    assert [call["name"] for call in seen["calls"]] == ["lookup"]
    assert seen.get("results", []) in ([], [{"name": "lookup", "text": masking.HELD_BACK, "isError": True}])
    assert "Otto has it" not in json.dumps(seen)


def test_the_bridge_sends_the_fixed_sentence_when_a_reply_cannot_be_masked(monkeypatch):
    class Broken(masking.Masker):
        def mask_text(self, text):
            raise ValueError("broken")

    failures: list[bool] = []

    async def on_call(call):
        call.reply.set_result(ipc.ToolReply("Otto has it", False))

    async def ask_once():
        host = ipc.BridgeHost([], on_call, Broken(), lambda: failures.append(True))
        monkeypatch.setenv(ipc.PORT_ENV, str(await host.start()))
        monkeypatch.setenv(ipc.SECRET_ENV, host.secret)
        try:
            return await ipc.ask_parent({"op": "call", "name": "lookup", "arguments": {}})
        finally:
            await host.close()

    assert asyncio.run(ask_once()) == {"text": masking.HELD_BACK, "isError": True}
    assert failures == [True]


def test_no_value_and_no_map_reach_the_logs(client, fake_cli, callback_server, monkeypatch, caplog):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    caplog.set_level(logging.DEBUG)
    fake_cli.plan([{"tool": {"name": "lookup", "input": {"message": f"to {HOLDER} {KEY}"}}}, {"text": "Done."}])
    post_run(client, run_body(ask(), tools=[tool("lookup", {"message": {"type": "string"}})], deployment=["lookup"]))
    broken = pytest.MonkeyPatch()
    broken.setattr(masking.Masker, "mask_text", lambda self, text: (_ for _ in ()).throw(ValueError("x")))
    try:
        post_run(client, run_body(ask(), run_id="run-2"))
    finally:
        broken.undo()
    logged = "\n".join(record.getMessage() for record in caplog.records)
    for real in (EMAIL, KEY, SYSTEM_EMAIL):
        assert real not in logged
    assert "_by_value" not in logged


# ── the server's small calls through the CLI ────────────────────────────────────────────────────


def test_a_text_call_through_the_cli_is_masked_and_its_answer_restored(fake_cli):
    fake_cli.plan([{"text": f"Reply to {HOLDER}."}])
    answer = asyncio.run(claude_cli.run_text(f"Owner {SYSTEM_EMAIL}", f"Mail {EMAIL} with {KEY}."))
    seen = fake_cli.run(0)
    for real in (EMAIL, KEY, SYSTEM_EMAIL):
        assert real not in seen["prompt"] and real not in " ".join(seen["argv"])
    assert answer == f"Reply to {EMAIL}."


def test_a_text_call_with_masking_off_sends_the_text_as_it_is(fake_cli, monkeypatch):
    monkeypatch.setenv("FREEDUET_MASKING", "off")
    fake_cli.plan([{"text": "ok"}])
    asyncio.run(claude_cli.run_text("s", f"Mail {EMAIL}."))
    assert EMAIL in fake_cli.run(0)["prompt"]


def test_a_text_call_that_cannot_be_masked_is_not_sent(fake_cli, monkeypatch):
    monkeypatch.setattr(masking.Masker, "mask_text", lambda self, text: (_ for _ in ()).throw(ValueError("x")))
    with pytest.raises(claude_cli.TextCallFailed) as held:
        asyncio.run(claude_cli.run_text("s", f"Mail {EMAIL}."))
    assert str(held.value) == masking.HELD_BACK
    assert not (fake_cli.dir / "count").exists()
