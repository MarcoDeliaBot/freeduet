"""D277: a member on Gemini Live, through the written transcript of its spoken answer (gemini_live.py, in the loopback hop).

Everything runs against a fake Live WebSocket server of this test's own on 127.0.0.1. No real Google service is asked and no real
key is used: the key is invented, and built at run time. What is NOT run here: the real Live API (the field names come from Google's
documentation and from the measurements of 29 Nov 2026, 23:28 Berlin time, noted in docs/M1_PLAN.md), and the real Claude Code CLI.
The token numbers below are the fake server's own, not Google's.
"""

from __future__ import annotations

import asyncio
import json
import logging

import httpx
import pytest
import yaml
from websockets.asyncio.server import serve

from freeduet import engine_panel as panel, gemini_live, openai_bridge
from freeduet.engine_router import SWITCHABLE
from freeduet.engines import EnginesFileError, ordered_chain, parse_engines
from freeduet.failure_classifier import AUTH, RATE_LIMIT, classify_failure
from freeduet.system_role_proxy import SystemRoleProxy
from gateway_support import chain
from helpers import types
from test_compatible_engine_chain import posted, said

KEY = "canary-" + "live-key-" + "7c1e4b90d2a35f68"  # built at run time, never one literal
AUDIO = "QVVESU8tQllURVMtMTIzNDU2Nzg5MA=="  # the fake audio the server sends; it must never come out of the hop
GOOGLE = "https://generativelanguage.googleapis.com/v1beta/openai"
CLI_HEADERS = {"authorization": f"Bearer {KEY}", "anthropic-version": "2023-06-01", "content-type": "application/json"}

TOOL = {
    "name": "get_time",
    "description": "The time in a zone.",
    "input_schema": {
        "$schema": "http://json-schema.org/draft-07/schema#", "type": "object",
        "properties": {"zone": {"type": "string"}}, "required": ["zone"], "additionalProperties": False,
    },
}
NO_ARGS = {"name": "ping", "description": "No arguments.", "input_schema": {"type": "object", "properties": {}}}


# ── What the fake server says ────────────────────────────────────────────────────────────────────


def audio():
    return {"serverContent": {"modelTurn": {"parts": [{"inlineData": {"mimeType": "audio/pcm;rate=24000", "data": AUDIO}}]}}}


def words(text):
    return [audio(), {"serverContent": {"outputTranscription": {"text": text}}}]


def done(prompt=100, response=5):
    return [
        {"serverContent": {"generationComplete": True}},
        {"serverContent": {"turnComplete": True}, "usageMetadata": {"promptTokenCount": prompt, "responseTokenCount": response, "totalTokenCount": prompt + response}},
    ]


def calls(*pairs, prompt=100, response=3):
    """What Google sent, measured live: the toolCall, then the SAME generation's generationComplete and turnComplete with its usage."""
    functions = [{"id": i, "name": n, "args": a} for i, n, a in pairs]
    return [{"toolCall": {"functionCalls": functions}}, *done(prompt, response)]


class Close:
    def __init__(self, code, reason=""):
        self.code, self.reason = code, reason


class Silence:
    pass


class FakeLive:
    """A Live WebSocket server. `script` is a list of replies, one per client message that asks for an answer (a `clientContent` or a
    `toolResponse`), in order across every connection; a reply is a list of server messages, a Close, or Silence. Binary frames are
    used for half of the messages, as Google does."""

    def __init__(self, *script, reject: int | None = None):
        self.script, self.connections, self.server, self.url = list(script), [], None, ""
        self.reject = reject
        self.closed: list[bool] = []

    async def __aenter__(self):
        async def handler(ws):
            record = {"path": ws.request.path, "headers": dict(ws.request.headers), "messages": []}
            self.connections.append(record)
            try:
                async for raw in ws:
                    message = json.loads(raw)
                    record["messages"].append(message)
                    if "setup" in message:
                        await ws.send(json.dumps({"setupComplete": {}}))
                        continue
                    reply = self.script.pop(0)
                    if isinstance(reply, Close):
                        await ws.close(reply.code, reply.reason)
                        return
                    if isinstance(reply, Silence):
                        await ws.wait_closed()
                        return
                    for count, item in enumerate(reply):
                        if isinstance(item, Close):
                            await ws.close(item.code, item.reason)
                            return
                        payload = json.dumps(item)
                        await ws.send(payload.encode() if count % 2 else payload)
            finally:
                self.closed.append(True)

        kwargs = {}
        if self.reject is not None:
            async def refuse(connection, request):
                return connection.respond(self.reject, "no\n")

            kwargs["process_request"] = refuse
        self.server = await serve(handler, "127.0.0.1", 0, **kwargs)
        self.url = f"http://127.0.0.1:{self.server.sockets[0].getsockname()[1]}/v1beta/openai"
        return self

    async def __aexit__(self, *_):
        self.server.close()
        await self.server.wait_closed()


def events_of(text: str) -> list[tuple[str, dict]]:
    out = []
    for block in text.split("\n\n"):
        lines = [line for line in block.split("\n") if line]
        if lines and lines[0].startswith("event: "):
            out.append((lines[0][7:], json.loads(lines[1][6:])))
    return out


def names(events) -> list[str]:
    return [name for name, _ in events]


def request(messages=None, **extra) -> dict:
    return {"model": "claude-x", "max_tokens": 100, "stream": True, "system": "You are Leo.", "tools": [TOOL],
            "messages": messages or [{"role": "user", "content": "What time is it in Rome?"}], **extra}


def use(call_id="c1", name="get_time", args=None) -> dict:
    return {"role": "assistant", "content": [{"type": "tool_use", "id": call_id, "name": name, "input": args or {"zone": "Europe/Rome"}}]}


def result(call_id="c1", text="22:30", error=False) -> dict:
    block = {"type": "tool_result", "tool_use_id": call_id, "content": text}
    if error:
        block["is_error"] = True
    return {"role": "user", "content": [block]}


class Rig:
    """The hop over a fake Live server, with one httpx client posting what the CLI posts."""

    def __init__(self, live: FakeLive, **hub):
        self.live, self.hub = live, hub

    async def __aenter__(self):
        self.hop = await SystemRoleProxy(self.live.url, gemini_live_model="gemini-3.8-live", pinned_model="gemini-3.8-live").__aenter__()
        self.hop._live._grace = 0.1
        for name, value in self.hub.items():
            setattr(self.hop._live, name, value)
        self.client = httpx.AsyncClient(trust_env=False, timeout=15)
        return self

    async def __aexit__(self, *exc):
        await self.client.aclose()
        await self.hop.__aexit__(*exc)

    async def post(self, body, headers=None):
        response = await self.client.post(f"{self.hop.url}/v1/messages?beta=true", json=body, headers=headers or CLI_HEADERS)
        return response.status_code, response.text, events_of(response.text)


def run(coroutine):
    return asyncio.run(asyncio.wait_for(coroutine, 30))


# ── The setup ────────────────────────────────────────────────────────────────────────────────────


def test_the_session_is_set_up_with_audio_output_a_transcription_the_system_text_and_the_tools():
    async def go():
        async with FakeLive(words("Ok.") + done()) as live, Rig(live) as rig:
            await rig.post(request(tools=[TOOL, NO_ARGS]))
            return live.connections

    connections = run(go())
    setup = connections[0]["messages"][0]["setup"]
    assert setup["model"] == "models/gemini-3.8-live"
    assert setup["generationConfig"]["responseModalities"] == ["AUDIO"] and "TEXT" not in json.dumps(setup)
    assert setup["outputAudioTranscription"] == {}
    assert setup["systemInstruction"] == {"parts": [{"text": "You are Leo."}]}
    declarations = setup["tools"][0]["functionDeclarations"]
    assert [d["name"] for d in declarations] == ["get_time", "ping"]
    assert "parameters" not in declarations[0] and "parameters" not in declarations[1]  # `parameters` refuses additionalProperties (measured)
    schema = declarations[0]["parametersJsonSchema"]
    assert schema == {k: v for k, v in TOOL["input_schema"].items() if k != "$schema"} and schema["additionalProperties"] is False
    assert "parametersJsonSchema" not in declarations[1]  # a function with no arguments carries none
    assert connections[0]["path"].endswith("/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent")
    history = connections[0]["messages"][1]["clientContent"]
    assert history == {"turns": [{"role": "user", "parts": [{"text": "What time is it in Rome?"}]}], "turnComplete": True}


def test_a_system_role_message_goes_to_the_system_instruction_and_a_picture_goes_as_inline_data():
    body = request([
        {"role": "system", "content": [{"type": "text", "text": "# Environment"}]},
        {"role": "user", "content": [{"type": "text", "text": "Look."}, {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": "AAAA"}}]},
    ])

    async def go():
        async with FakeLive(words("Ok.") + done()) as live, Rig(live) as rig:
            await rig.post(body)
            return live.connections[0]["messages"]

    messages = run(go())
    assert messages[0]["setup"]["systemInstruction"]["parts"][0]["text"] == "You are Leo.\n\n# Environment"
    assert messages[1]["clientContent"]["turns"][0]["parts"] == [{"text": "Look."}, {"inlineData": {"mimeType": "image/png", "data": "AAAA"}}]


# ── The answer ───────────────────────────────────────────────────────────────────────────────────


def test_the_transcription_is_streamed_as_anthropic_sse_in_order_and_the_audio_is_dropped():
    async def go():
        script = words("Hel") + words("lo ") + words("there.") + done(prompt=40, response=4)
        async with FakeLive(script) as live, Rig(live) as rig:
            return await rig.post(request())

    status, text, events = run(go())
    assert status == 200
    assert names(events) == ["message_start", "content_block_start", *["content_block_delta"] * 3, "content_block_stop", "message_delta", "message_stop"]
    assert [e["delta"]["text"] for n, e in events if n == "content_block_delta"] == ["Hel", "lo ", "there."]
    delta = events[-2][1]
    assert delta["delta"]["stop_reason"] == "end_turn" and delta["usage"] == {"output_tokens": 4, "input_tokens": 40}
    assert AUDIO not in text and "inlineData" not in text and "audio" not in text.lower()


def test_a_function_call_is_a_tool_use_block_with_the_same_id_and_text_before_it_comes_first():
    async def go():
        script = words("Let me look.") + calls(("call-9", "get_time", {"zone": "Europe/Rome"}))
        async with FakeLive(script) as live, Rig(live) as rig:
            return await rig.post(request())

    _, _, events = run(go())
    starts = [d["content_block"] for n, d in events if n == "content_block_start"]
    assert [b["type"] for b in starts] == ["text", "tool_use"] and starts[1]["id"] == "call-9" and starts[1]["name"] == "get_time"
    arguments = "".join(d["delta"]["partial_json"] for n, d in events if n == "content_block_delta" and d["delta"]["type"] == "input_json_delta")
    assert json.loads(arguments) == {"zone": "Europe/Rome"}
    assert events[-2][1]["delta"]["stop_reason"] == "tool_use" and names(events)[-1] == "message_stop"


def test_two_function_calls_in_one_message_are_two_tool_use_blocks_and_both_must_be_answered_to_reuse_the_session():
    async def go():
        first = calls(("a", "get_time", {"zone": "Europe/Rome"}), ("b", "get_time", {"zone": "Asia/Tokyo"}))
        async with FakeLive(first, words("Done.") + done()) as live, Rig(live) as rig:
            _, _, one = await rig.post(request())
            history = [request()["messages"][0], {"role": "assistant", "content": [use("a")["content"][0], use("b", args={"zone": "Asia/Tokyo"})["content"][0]]}]
            both = {"role": "user", "content": [result("a")["content"][0], result("b", "07:30")["content"][0]]}
            await rig.post(request(history + [both]))
            return one, live.connections

    one, connections = run(go())
    assert [d["content_block"]["id"] for n, d in one if n == "content_block_start"] == ["a", "b"]
    assert len(connections) == 1
    sent = connections[0]["messages"][-1]["toolResponse"]["functionResponses"]
    assert sent == [{"id": "a", "name": "get_time", "response": {"output": "22:30"}}, {"id": "b", "name": "get_time", "response": {"output": "07:30"}}]


# ── One session for the steps of one turn ────────────────────────────────────────────────────────


def turn_requests():
    first = request()
    second = request(first["messages"] + [use(), result()])
    third = request(second["messages"] + [{"role": "assistant", "content": [{"type": "text", "text": "It is 22:30."}]}, {"role": "user", "content": "And Tokyo?"}])
    return first, second, third


def test_a_tool_result_goes_back_as_a_tool_response_on_the_same_session_and_only_that_is_sent():
    first, second, _ = turn_requests()

    async def go():
        script = calls(("c1", "get_time", {"zone": "Europe/Rome"}), prompt=300) + []
        async with FakeLive(script, words("It is 22:30.") + done(prompt=330, response=6)) as live, Rig(live) as rig:
            await rig.post(first)
            status, _, events = await rig.post(second)
            return status, events, live.connections, rig.hop._live.stats, live.closed[:]

    status, events, connections, stats, closed_during = run(go())
    assert status == 200 and len(connections) == 1
    kinds = [list(message) for message in connections[0]["messages"]]
    assert kinds == [["setup"], ["clientContent"], ["toolResponse"]]
    response = connections[0]["messages"][2]["toolResponse"]["functionResponses"]
    assert response == [{"id": "c1", "name": "get_time", "response": {"output": "22:30"}}]
    assert "".join(d["delta"]["text"] for n, d in events if n == "content_block_delta") == "It is 22:30."
    # What a step costs, from the (fake) server's usageMetadata: the second step carries no history again.
    assert [(s.new_session, s.prompt_tokens, s.response_tokens) for s in stats] == [(True, 300, 3), (False, 330, 6)]


def usage_only(prompt, response):
    return {"usageMetadata": {"promptTokenCount": prompt, "responseTokenCount": response, "totalTokenCount": prompt + response}}


def test_the_usage_of_a_later_step_that_comes_in_its_own_message_after_turn_complete_is_counted_for_that_step():
    """D282: measured live on 30 Nov 2026, step 2 of a turn was recorded as 0 input and 0 output. Its usage is read for the step
    even when it is not on the turnComplete message, and is not left to the next step."""
    first, second, _ = turn_requests()
    later = [*words("It is 22:30."), {"serverContent": {"generationComplete": True}}, {"serverContent": {"turnComplete": True}}, usage_only(330, 6)]

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"}), prompt=300), later) as live, Rig(live) as rig:
            await rig.post(first)
            status, _, events = await rig.post(second)
            return status, events, rig.hop._live.stats

    status, events, stats = run(go())
    assert status == 200 and names(events)[-1] == "message_stop"
    assert [(s.new_session, s.prompt_tokens, s.response_tokens) for s in stats] == [(True, 300, 3), (False, 330, 6)]
    stops = [d for n, d in events if n == "message_delta"]
    assert stops and stops[-1]["usage"]["output_tokens"] == 6


def test_a_step_whose_usage_never_comes_still_ends_after_a_short_wait_and_counts_zero():
    first, second, _ = turn_requests()
    later = [*words("It is 22:30."), {"serverContent": {"generationComplete": True}}, {"serverContent": {"turnComplete": True}}]

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"}), prompt=300), later) as live, Rig(live) as rig:
            await rig.post(first)
            status, _, events = await rig.post(second)
            return status, events, rig.hop._live.stats

    status, events, stats = run(go())
    assert status == 200 and names(events)[-1] == "message_stop"
    assert [(s.prompt_tokens, s.response_tokens) for s in stats] == [(300, 3), (0, 0)]


def test_an_error_result_goes_back_as_an_error_response():
    first, _, _ = turn_requests()
    second = request(first["messages"] + [use(), result(text="no such zone", error=True)])

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "x"})), words("Sorry.") + done()) as live, Rig(live) as rig:
            await rig.post(first)
            await rig.post(second)
            return live.connections[0]["messages"][-1]

    assert run(go())["toolResponse"]["functionResponses"][0]["response"] == {"error": "no such zone"}


def test_a_request_that_is_not_the_previous_history_plus_the_tool_results_opens_a_new_session_with_the_whole_history():
    first, second, _ = turn_requests()
    changed = request([{"role": "user", "content": "A different question first."}] + second["messages"][1:])

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("Fresh.") + done()) as live, Rig(live) as rig:
            await rig.post(first)
            await rig.post(changed)
            return live.connections

    connections = run(go())
    assert len(connections) == 2
    turns = connections[1]["messages"][1]["clientContent"]["turns"]
    assert [t["role"] for t in turns] == ["user", "model", "user"]
    assert turns[1]["parts"][0]["functionCall"] == {"id": "c1", "name": "get_time", "args": {"zone": "Europe/Rome"}}
    assert turns[2]["parts"][0]["functionResponse"] == {"id": "c1", "name": "get_time", "response": {"output": "22:30"}}


def test_a_different_system_text_or_tool_list_does_not_reuse_a_session():
    first, second, _ = turn_requests()

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("Ok.") + done()) as live, Rig(live) as rig:
            await rig.post(first)
            await rig.post({**second, "system": "You are Otto."})
            return len(live.connections)

    assert run(go()) == 2


def test_a_result_with_extra_text_next_to_it_is_not_sent_as_a_bare_tool_response():
    first, second, _ = turn_requests()
    second["messages"][-1]["content"].append({"type": "text", "text": "<reminder>"})

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("Ok.") + done()) as live, Rig(live) as rig:
            await rig.post(first)
            await rig.post(second)
            return live.connections

    connections = run(go())
    assert len(connections) == 2 and connections[1]["messages"][1]["clientContent"]["turns"][-1]["parts"][-1] == {"text": "<reminder>"}


def test_the_model_finishing_its_turn_closes_that_session_and_the_end_of_the_turn_closes_the_rest():
    first, second, _ = turn_requests()

    async def go():
        live = FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("Done.") + done())
        async with live:
            async with Rig(live) as rig:
                await rig.post(first)
                assert len(rig.hop._live.sessions) == 1
                await rig.post(second)
                after_answer = len(rig.hop._live.sessions)
            await asyncio.sleep(0.2)
            return after_answer, live.closed

    after_answer, closed = run(go())
    assert after_answer == 0 and closed == [True]


def test_an_idle_session_is_closed_and_the_next_request_opens_a_new_one_with_the_whole_history():
    first, second, _ = turn_requests()

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("Ok.") + done()) as live:
            async with Rig(live, _idle=0.15) as rig:
                await rig.post(first)
                await asyncio.sleep(0.5)
                still_open = len(rig.hop._live.sessions)
                await rig.post(second)
                return still_open, live.connections

    still_open, connections = run(go())
    assert still_open == 0 and len(connections) == 2
    assert len(connections[1]["messages"][1]["clientContent"]["turns"]) == 3


def test_a_session_past_googles_time_limit_is_not_reused():
    first, second, _ = turn_requests()

    async def go():
        async with FakeLive(calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("Ok.") + done()) as live:
            async with Rig(live, _life=0.1) as rig:
                await rig.post(first)
                await asyncio.sleep(0.3)
                await rig.post(second)
                return len(live.connections)

    assert run(go()) == 2


def test_the_number_of_open_sessions_is_bounded_and_the_oldest_is_closed():
    def fresh(n):
        return request([{"role": "user", "content": f"question {n}"}])

    async def go():
        script = [calls((f"c{n}", "get_time", {"zone": "x"})) for n in range(5)]
        async with FakeLive(*script) as live, Rig(live, _max=2) as rig:
            for n in range(5):
                await rig.post(fresh(n))
            await asyncio.sleep(0.2)
            return len(rig.hop._live.sessions), len(live.connections), len(live.closed)

    open_now, opened, closed = run(go())
    assert open_now == 2 and opened == 5 and closed == 3


def test_a_goaway_message_stops_the_reuse_of_that_session():
    first, second, _ = turn_requests()

    async def go():
        script = [[{"goAway": {"timeLeft": "50s"}}] + calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("Ok.") + done()]
        async with FakeLive(*script) as live, Rig(live) as rig:
            await rig.post(first)
            await asyncio.sleep(0.2)
            await rig.post(second)
            return len(live.connections)

    assert run(go()) == 2


# ── Errors ───────────────────────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "close, status, kind",
    [
        (Close(1007, "The requested combination of response modalities (TEXT) is not supported by the model"), 400, "invalid_request_error"),
        (Close(1011, "Internal error"), 529, "overloaded_error"),
        (Close(1008, "Quota exceeded for this model"), 400, "invalid_request_error"),  # D280: a limit on the first generation: this turn is too big
        (Close(1008, "API key not valid"), 401, "authentication_error"),
        (Close(1008, "Operation is not implemented, or supported, or enabled"), 400, "invalid_request_error"),
        (Close(1013, "try again later"), 529, "overloaded_error"),
    ],
)
def test_a_session_that_closes_before_any_answer_is_an_http_error_the_router_reads(close, status, kind):
    async def go():
        async with FakeLive(close) as live, Rig(live) as rig:
            response = await rig.client.post(f"{rig.hop.url}/v1/messages", json=request(), headers=CLI_HEADERS)
            return response.status_code, response.json()

    code, body = run(go())
    assert code == status and body["error"]["type"] == kind and KEY not in json.dumps(body)


def test_a_session_that_closes_in_the_middle_of_an_answer_ends_it_with_an_error_event_and_no_message_stop():
    async def go():
        async with FakeLive(words("Half an answer") + [Close(1011, "boom")]) as live, Rig(live) as rig:
            return await rig.post(request())

    status, text, events = run(go())
    assert status == 200 and names(events)[-1] == "error" and "message_stop" not in names(events)
    assert events[-1][1]["error"]["type"] == "overloaded_error" and "Half an answer" in text


def test_a_silent_session_times_out_instead_of_hanging():
    async def go():
        async with FakeLive(Silence()) as live, Rig(live, _first=0.4) as rig:
            response = await rig.client.post(f"{rig.hop.url}/v1/messages", json=request(), headers=CLI_HEADERS)
            return response.status_code, response.json()

    code, body = run(go())
    assert code == 504 and body["error"]["type"] == "api_error"


@pytest.mark.parametrize("status, kind", [(401, "authentication_error"), (403, "permission_error"), (429, "rate_limit_error"), (503, "overloaded_error")])
def test_a_refused_handshake_maps_by_its_status(status, kind):
    async def go():
        async with FakeLive(reject=status) as live, Rig(live) as rig:
            response = await rig.client.post(f"{rig.hop.url}/v1/messages", json=request(), headers=CLI_HEADERS)
            return response.status_code, response.json()

    code, body = run(go())
    assert body["error"]["type"] == kind and code == openai_bridge.error_for(status, "")[0]


def test_the_routers_classifier_reads_those_errors_as_a_limit_or_overload_to_switch_on_and_a_bad_request_is_not_switched():
    def said_by(code, text=""):
        status, body = code
        return f"API Error: {status} " + json.dumps(body)

    overloaded = classify_failure(said_by((529, openai_bridge.error_body("overloaded_error", "Gemini Live closed the session (overloaded)"))), status=529)
    limited = classify_failure(said_by((429, openai_bridge.error_body("rate_limit_error", "Quota exceeded"))), status=429)
    refused = classify_failure(said_by((401, openai_bridge.error_body("authentication_error", "API key not valid"))), status=401)
    assert overloaded.kind in SWITCHABLE and limited.kind == RATE_LIMIT and limited.kind in SWITCHABLE
    assert refused.kind == AUTH
    bad = classify_failure(said_by((400, openai_bridge.error_body("invalid_request_error", "response modalities (TEXT) is not supported"))), status=400)
    assert bad.kind not in SWITCHABLE or bad.kind == "unknown"


def entry(**over):
    return {"format": "gemini-live", "base_url": GOOGLE, "model": "gemini-3.8-live", **over}


def test_a_limit_on_a_live_member_moves_the_turn_to_the_next_engine(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, entry(), extra_gateways=("gw2",), chains={"default": ["gw", "gw2"]})
    team.gateways["gw"].plan([{"replay": "gateway_429.jsonl"}, {"exit": 1}])
    team.gateways["gw2"].plan([{"text": "Done on gw2."}])
    events = posted(client, team)
    assert "Done on gw2." in said(events) and "RUN_ERROR" not in types(events) and team.gateways["gw"].runs() == 1


def test_a_refused_key_on_a_live_member_is_a_key_problem_and_is_not_retried_in_the_same_turn(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, entry(), extra_gateways=("gw2",), chains={"default": ["gw", "gw2"]})
    team.gateways["gw"].plan([{"replay": "gateway_401.jsonl"}, {"exit": 1}])
    team.gateways["gw2"].plan([{"text": "Done on gw2."}])
    events = posted(client, team)
    assert "Done on gw2." in said(events) and team.gateways["gw"].runs() == 1
    assert team.state.row("gw").state == "signed_out"


# ── What never leaves ────────────────────────────────────────────────────────────────────────────


def test_the_key_goes_only_in_the_header_of_the_handshake_to_the_configured_host_and_no_audio_is_logged_or_forwarded(caplog, tmp_path, monkeypatch):
    caplog.set_level(logging.DEBUG)
    monkeypatch.chdir(tmp_path)

    async def go():
        script = calls(("c1", "get_time", {"zone": "Europe/Rome"})), words("All done.") + done()
        async with FakeLive(*script) as live, Rig(live) as rig:
            _, one, _ = await rig.post(request(), headers={**CLI_HEADERS, "cookie": "s=1", "x-api-key": "other"})
            _, two, _ = await rig.post(request(turn_requests()[1]["messages"]))
            return one + two, live.connections

    text, connections = run(go())
    head = connections[0]["headers"]
    assert head["x-goog-api-key"] == KEY and "authorization" not in head and "cookie" not in head
    assert KEY not in connections[0]["path"] and head["host"].startswith("127.0.0.1")
    assert all(KEY not in json.dumps(message) for message in connections[0]["messages"])
    # The fake server's own library logs what it receives; what the hop's side logs (the client and this service) must be clean.
    ours = "\n".join(r.getMessage() for r in caplog.records if r.name != "websockets.server")
    assert KEY not in text and KEY not in ours and AUDIO not in text and AUDIO not in ours and "x-goog-api-key" not in ours.lower()
    assert list(tmp_path.iterdir()) == []  # no audio file, no cache


def test_the_probe_and_count_tokens_are_answered_by_the_hop_and_never_reach_google():
    async def go():
        async with FakeLive() as live, Rig(live) as rig:
            probe = await rig.client.head(f"{rig.hop.url}/api/hello")
            count = await rig.client.post(f"{rig.hop.url}/v1/messages/count_tokens", json=request(), headers=CLI_HEADERS)
            return probe.status_code, count.status_code, live.connections

    assert run(go()) == (200, 404, [])


# ── The loader and the card ──────────────────────────────────────────────────────────────────────


def google_entry(**over):
    return {"kind": "anthropic-compatible", "base_url": GOOGLE, "credential_secret_ref": "env:GK", "format": "gemini-live", "billing": "free",
            "model": "gemini-3.8-live", "enabled": False, **over}


def test_a_free_live_entry_at_google_is_accepted_and_reads_as_the_live_format():
    config = parse_engines({"engines": {"g": google_entry()}, "chains": {"default": ["g"]}})
    assert config.engines["g"].format == "gemini-live"


@pytest.mark.parametrize(
    "over, problem",
    [
        ({"model": "gemini-3.8-flash"}, "needs one of the Live models that were tested"),
        ({"model": "gemini-9-live"}, "needs one of the Live models that were tested"),
        ({"base_url": "https://x.example/v1"}, "only for Google AI Studio"),
        ({"format": "openai"}, "only used through `format: gemini-live`"),
        ({"format": "anthropic"}, "only used through `format: gemini-live`"),
    ],
)
def test_a_live_entry_is_refused_on_another_host_with_another_model_or_the_wrong_format(over, problem):
    with pytest.raises(EnginesFileError) as caught:
        parse_engines({"engines": {"g": google_entry(**over)}, "chains": {"default": ["g"]}})
    assert problem in str(caught.value)


def test_metered_is_refused_outright_for_a_live_entry():
    # D287 review 2: the Live route has no spend guard and no usage count, so the file itself is refused (it used to load and get no adapter)
    from freeduet.engines import EnginesFileError

    with pytest.raises(EnginesFileError) as caught:
        parse_engines({"engines": {"g": google_entry(billing="metered", enabled=True)}, "chains": {"default": ["g"]}})
    assert "cannot be `billing: metered`" in str(caught.value)


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    team = tmp_path / "team.yaml"
    team.write_text("agents:\n" + "".join(f"  - id: {m}\n    name: {m}\n    system_prompt: x\n" for m in ("freeduet", "chef")))
    monkeypatch.setenv("FREEDUET_AGENTS_FILE", str(team))
    return tmp_path


def test_choosing_the_live_model_writes_a_live_format_member_entry_and_no_chat_assistant(data):
    panel.save_key("google", KEY)
    panel.apply_change("google", enabled=True, model="gemini-3.8-live")
    document = yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8"))
    member, assist = document["engines"]["google-member"], document["engines"]["google-assist"]
    assert (member["format"], member["billing"], member["tier"], member["base_url"], member["model"]) == ("gemini-live", "free", "C", GOOGLE, "gemini-3.8-live")
    assert assist["enabled"] is False and KEY not in (data / "engines.yaml").read_text(encoding="utf-8")
    assert [c for c in panel.panel_state()["providers"] if c["id"] == "google"][0]["enabled"] is True
    panel.apply_change("google", members=["chef"])
    config = parse_engines(yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8")))
    ids = [engine.id for engine in ordered_chain("chef", config)]
    assert "google-member" in ids and ids[0] != "google-member"


def test_choosing_a_flash_model_afterwards_goes_back_to_the_chat_route(data):
    panel.save_key("google", KEY)
    panel.apply_change("google", enabled=True, model="gemini-3.8-live")
    panel.apply_change("google", model="gemini-3.8-flash")
    document = yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8"))
    assert document["engines"]["google-member"]["format"] == "openai" and document["engines"]["google-assist"]["enabled"] is True


def test_another_live_id_and_a_pro_model_are_still_refused_by_the_card(data):
    panel.save_key("google", KEY)
    for model in ("gemini-3.1-flash-live", "gemini-3.8-pro", "gemini-3.8-live-preview"):
        with pytest.raises(panel.PanelRefused) as caught:
            panel.apply_change("google", enabled=True, model=model)
        assert caught.value.code == "model_not_flash"


def test_the_model_list_keeps_only_the_live_id_that_was_tested(data):
    panel.save_key("google", KEY)
    ids = ["models/gemini-3.8-live", "models/gemini-3.1-flash-live-preview", "models/gemini-3.1-flash-lite", "models/gemini-3.8-flash-tts", "models/text-embedding-004"]

    def handler(request):
        return httpx.Response(200, json={"data": [{"id": name} for name in ids]})

    answer = asyncio.run(panel.list_models("google", transport=httpx.MockTransport(handler)))
    assert answer["models"] == ["gemini-3.1-flash-lite", "gemini-3.8-live"]


@pytest.mark.parametrize(
    "script, code",
    [
        ([words("Ok.") + done()], "ok"),
        ([Close(1011, "overloaded")], "busy"),
        ([Close(1008, "Quota exceeded")], "rate_limited"),
        ([Close(1008, "API key not valid")], "key_rejected"),
        ([Close(1007, "bad")], "model_missing"),
    ],
)
def test_the_test_for_a_live_model_opens_a_session_asks_for_ok_and_reads_the_transcript(data, monkeypatch, script, code):
    async def go():
        async with FakeLive(*script) as live:
            monkeypatch.setattr(panel, "_configured", lambda provider_id, environ: (panel.PROVIDERS["google"], live.url, "gemini-3.8-live", KEY))
            return await panel.test_provider("google"), live.connections

    answer, connections = run(go())
    assert answer == {"ok": code == "ok", "code": code} and KEY not in json.dumps(answer)
    turn = connections[0]["messages"][1]["clientContent"]["turns"][0]
    assert turn["parts"][0]["text"] == "Reply with the word ok."
    assert connections[0]["messages"][0]["setup"]["generationConfig"]["responseModalities"] == ["AUDIO"]


def test_the_test_for_a_chat_model_still_uses_the_chat_route(data, monkeypatch):
    seen = []

    async def fake(url, key, body, transport):
        seen.append(url)
        return "ok"

    monkeypatch.setattr(panel, "_ask_first_chunk", fake)
    monkeypatch.setattr(panel, "_configured", lambda provider_id, environ: (panel.PROVIDERS["google"], GOOGLE, "gemini-3.8-flash", KEY))
    assert asyncio.run(panel.test_provider("google"))["ok"] is True and seen == [f"{GOOGLE}/chat/completions"]


def test_the_generation_that_made_a_tool_call_is_read_to_its_end_so_the_next_step_gets_the_real_answer():
    first, second, _ = turn_requests()

    async def go():
        stale = calls(("c1", "get_time", {"zone": "Europe/Rome"}), prompt=645, response=14)
        async with FakeLive(stale, words("It is 22:30.") + done(prompt=700, response=6)) as live, Rig(live) as rig:
            await rig.post(first)
            status, text, events = await rig.post(second)
            return events, rig.hop._live.stats

    events, stats = run(go())
    assert "".join(d["delta"]["text"] for n, d in events if n == "content_block_delta") == "It is 22:30."
    assert events[-2][1]["usage"] == {"output_tokens": 6, "input_tokens": 700} and names(events)[-1] == "message_stop"
    assert [(s.prompt_tokens, s.response_tokens) for s in stats] == [(645, 14), (700, 6)]
