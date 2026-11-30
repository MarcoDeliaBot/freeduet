"""D276: Gemini for a real member turn. Thought signatures, a faster Test, chat models only, a busy provider, translated refusals.

Everything runs against a fake OpenAI-format server of these tests' own on 127.0.0.1 (the one of test_openai_format.py). No real
Google key is used: the key is invented and built at run time. NOT run here: a real Gemini answer (the smoke script does that).
"""

from __future__ import annotations

import asyncio
import json

import httpx
import pytest

from freeduet import engine_panel as panel, openai_bridge
from freeduet.engine_router import SWITCHABLE
from freeduet.failure_classifier import TRANSIENT, classify_failure
from freeduet.system_role_proxy import SystemRoleProxy
from fake_engines import build
from test_engine_router import ASK, posted, said
from test_openai_format import KEY, TOOLS, Upstream, ask, chunk, events_of, messages_request, names

SIG_A = "Cg0KC3NpZ25hdHVyZS1B+/=="  # base64 with the characters an id may not carry
SIG_B = "Cg0KC3NpZ25hdHVyZS1C"


def call(index, call_id, name="write_page", arguments='{"title": "Plan"}', signature=None, **more):
    piece = {"index": index, "id": call_id, "type": "function", "function": {"name": name, "arguments": arguments}, **more}
    if signature:
        piece["extra_content"] = {"google": {"thought_signature": signature}}
    return piece


def stream_of(*pieces) -> list[str]:
    return [chunk({"role": "assistant", "tool_calls": list(pieces)}), chunk({}, "tool_calls"), "data: [DONE]\n\n"]


def tool_ids(events) -> list[str]:
    return [e["content_block"]["id"] for n, e in events if n == "content_block_start" and e["content_block"]["type"] == "tool_use"]


def follow_up(ids, results=("done",)):
    """The CLI's next request: the assistant turn with its tool_use blocks (ids as it was given them) and the tool results."""
    uses = [{"type": "tool_use", "id": i, "name": "write_page", "input": {"title": "Plan"}} for i in ids]
    back = [{"type": "tool_result", "tool_use_id": i, "content": [{"type": "text", "text": r}]} for i, r in zip(ids, results * len(ids))]
    return messages_request(tools=TOOLS, messages=[
        {"role": "user", "content": "hi"}, {"role": "assistant", "content": uses}, {"role": "user", "content": back},
    ])


FINAL = [chunk({"content": "Done."}), chunk({}, "stop"), "data: [DONE]\n\n"]


# ── thought signatures ───────────────────────────────────────────────────────────────────────────


def test_a_signature_from_the_stream_is_sent_back_on_the_matching_tool_call_and_the_upstream_sees_its_own_id():
    async def go():
        async with Upstream((200, stream_of(call(0, "call_1", signature=SIG_A))), (200, FINAL)) as up:
            _, _, out = await ask(up, messages_request(tools=TOOLS), thought_signatures=True)
            ids = tool_ids(out)
            await ask(up, follow_up(ids), thought_signatures=True)
            return ids, up.requests

    ids, requests = asyncio.run(go())
    assert len(ids) == 1 and ids[0].startswith("call_1") and ids[0] != "call_1"
    assert set(ids[0]) <= set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-")  # what an Anthropic id may hold
    second = requests[1][2]["messages"]
    assistant = next(m for m in second if m["role"] == "assistant")
    assert assistant["tool_calls"][0]["id"] == "call_1"
    assert assistant["tool_calls"][0]["extra_content"] == {"google": {"thought_signature": SIG_A}}
    assert next(m for m in second if m["role"] == "tool")["tool_call_id"] == "call_1"
    assert ids[0] not in json.dumps(second)  # the packed id never goes upstream


def test_a_signature_from_a_plain_json_completion_is_carried_the_same_way():
    plain = {"choices": [{"message": {"role": "assistant", "content": None, "tool_calls": [
        {"id": "call_9", "type": "function", "function": {"name": "write_page", "arguments": "{}"},
         "extra_content": {"google": {"thought_signature": SIG_B}}}]}, "finish_reason": "tool_calls"}]}

    async def go():
        async with Upstream((200, [json.dumps(plain)], "application/json"), (200, FINAL)) as up:
            _, _, out = await ask(up, messages_request(tools=TOOLS), thought_signatures=True)
            ids = tool_ids(out)
            await ask(up, follow_up(ids), thought_signatures=True)
            return ids, up.requests

    ids, requests = asyncio.run(go())
    assistant = next(m for m in requests[1][2]["messages"] if m["role"] == "assistant")
    assert ids[0].startswith("call_9") and assistant["tool_calls"][0]["extra_content"] == {"google": {"thought_signature": SIG_B}}


def test_two_tool_calls_with_two_signatures_each_go_back_on_its_own_call_and_a_late_signature_is_found():
    first = [
        chunk({"role": "assistant", "tool_calls": [call(0, "call_1", arguments='{"title"', signature=None)]}),
        chunk({"tool_calls": [{"index": 0, "function": {"arguments": ': "A"}'}, "extra_content": {"google": {"thought_signature": SIG_A}}}]}),
        chunk({"tool_calls": [call(1, "call_2", arguments='{"title": "B"}', signature=SIG_B)]}),
        chunk({}, "tool_calls"), "data: [DONE]\n\n",
    ]

    async def go():
        async with Upstream((200, first), (200, FINAL)) as up:
            _, _, out = await ask(up, messages_request(tools=TOOLS), thought_signatures=True)
            ids = tool_ids(out)
            await ask(up, follow_up(ids, ("one", "two")), thought_signatures=True)
            return out, ids, up.requests

    out, ids, requests = asyncio.run(go())
    assert len(ids) == 2
    assert "".join(e["delta"]["partial_json"] for n, e in out if n == "content_block_delta" and e["index"] == 0) == '{"title": "A"}'
    calls = next(m for m in requests[1][2]["messages"] if m["role"] == "assistant")["tool_calls"]
    assert [c["id"] for c in calls] == ["call_1", "call_2"]
    assert [c["extra_content"]["google"]["thought_signature"] for c in calls] == [SIG_A, SIG_B]
    assert [m["tool_call_id"] for m in requests[1][2]["messages"] if m["role"] == "tool"] == ["call_1", "call_2"]


def test_a_call_with_no_signature_gets_none_and_no_placeholder_is_invented():
    async def go():
        async with Upstream((200, stream_of(call(0, "call_1"))), (200, FINAL)) as up:
            _, _, out = await ask(up, messages_request(tools=TOOLS), thought_signatures=True)
            ids = tool_ids(out)
            await ask(up, follow_up(ids), thought_signatures=True)
            return ids, up.requests

    ids, requests = asyncio.run(go())
    assert ids == ["call_1"]
    assert "extra_content" not in next(m for m in requests[1][2]["messages"] if m["role"] == "assistant")["tool_calls"][0]
    assert "thought_signature" not in json.dumps(requests[1][2])


def test_no_signature_is_read_or_added_for_a_host_that_is_not_googles():
    async def go():
        async with Upstream((200, stream_of(call(0, "call_1", signature=SIG_A))), (200, FINAL)) as up:
            _, _, out = await ask(up, messages_request(tools=TOOLS))  # thought_signatures stays off
            ids = tool_ids(out)
            # even an id that looks packed is sent as it is, with nothing added
            packed = openai_bridge.pack_id("call_1", SIG_A)
            await ask(up, follow_up([packed]))
            return ids, packed, up.requests

    ids, packed, requests = asyncio.run(go())
    assert ids == ["call_1"]
    assistant = next(m for m in requests[1][2]["messages"] if m["role"] == "assistant")
    assert assistant["tool_calls"][0]["id"] == packed and "extra_content" not in assistant["tool_calls"][0]
    assert "thought_signature" not in json.dumps(requests[1][2])


def test_the_id_helpers_round_trip_and_ignore_what_is_not_theirs():
    packed = openai_bridge.pack_id("call_1", SIG_A)
    assert openai_bridge.unpack_id(packed) == ("call_1", SIG_A)
    assert openai_bridge.unpack_id("call_1") == ("call_1", None)
    assert openai_bridge.unpack_id("call_1_gts_%%%") == ("call_1_gts_%%%", None)
    assert openai_bridge.pack_id("call_1", None) == "call_1" == openai_bridge.pack_id("call_1", "")
    assert openai_bridge.pack_id("call_1", "x" * (openai_bridge.MAX_SIGNATURE + 1)) == "call_1"


def test_a_text_answer_and_a_tool_call_after_it_keep_their_order_when_signatures_are_on():
    text_then_call = [chunk({"content": "Writing."}), chunk({"tool_calls": [call(0, "call_1", signature=SIG_A)]}), chunk({}, "tool_calls"), "data: [DONE]\n\n"]

    async def go():
        async with Upstream((200, text_then_call)) as up:
            return await ask(up, messages_request(tools=TOOLS), thought_signatures=True)

    _, _, events = asyncio.run(go())
    assert names(events) == [
        "message_start", "content_block_start", "content_block_delta", "content_block_stop",
        "content_block_start", "content_block_delta", "content_block_stop", "message_delta", "message_stop",
    ]
    assert [e["index"] for n, e in events if n == "content_block_start"] == [0, 1]


# ── the Test button ──────────────────────────────────────────────────────────────────────────────


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("FREEDUET_ENGINES_FILE", raising=False)
    return tmp_path


def google(data, model="gemini-3.1-flash-lite"):
    panel.save_key("google", KEY)
    panel.apply_change("google", enabled=True, model=model)


def test_the_test_button_streams_and_reads_only_the_first_chunk(data):
    google(data)
    seen = []

    def handler(request):
        seen.append(json.loads(request.content))
        return httpx.Response(200, headers={"content-type": "text/event-stream"}, content=chunk({"content": "ok"}).encode())

    result = asyncio.run(panel.test_provider("google", transport=httpx.MockTransport(handler)))
    assert result == {"ok": True, "code": "ok"} and seen[0]["stream"] is True


@pytest.mark.parametrize(
    ("status", "body", "code"),
    [
        (503, {"error": {"code": 503, "message": "This model is currently experiencing high demand.", "status": "UNAVAILABLE"}}, "busy"),
        (529, {"error": {"message": "x"}}, "busy"),
        (500, {"error": {"message": "overloaded", "status": "UNAVAILABLE"}}, "busy"),
        (500, {"error": {"message": "boom"}}, "unreachable"),
        (404, {"error": {"message": "This model is no longer available to new users."}}, "model_missing"),
        (429, {}, "rate_limited"),
        (401, {}, "key_rejected"),
    ],
)
def test_the_test_button_maps_an_overloaded_provider_to_busy_and_a_missing_model_to_model_missing(data, status, body, code):
    google(data)
    result = asyncio.run(panel.test_provider("google", transport=httpx.MockTransport(lambda r: httpx.Response(status, json=body))))
    assert result == {"ok": False, "code": code}
    assert KEY not in json.dumps(result)


def test_a_busy_provider_is_reported_within_the_limit_not_after_a_hang(data):
    """Over a real socket: the 503 arrives at once, and the Test says so at once. A provider that only answers after 3 s still
    does not make the Test wait for the end of an answer: with a first-byte limit of 0.5 s it says unreachable at 0.5 s."""
    google(data)

    async def go(server_reply):
        async def serve(reader, writer):
            await reader.readuntil(b"\r\n\r\n")
            await server_reply(writer)
            writer.close()

        server = await asyncio.start_server(serve, "127.0.0.1", 0)
        port = server.sockets[0].getsockname()[1]
        started = asyncio.get_running_loop().time()
        code = await panel._ask_first_chunk(f"http://127.0.0.1:{port}/chat/completions", KEY, {"stream": True}, None)
        took = asyncio.get_running_loop().time() - started
        server.close()
        return code, took

    async def busy(writer):
        body = b'{"error":{"status":"UNAVAILABLE","message":"high demand"}}'
        writer.write(b"HTTP/1.1 503 X\r\ncontent-type: application/json\r\ncontent-length: %d\r\n\r\n" % len(body) + body)
        await writer.drain()

    async def silent(writer):
        await asyncio.sleep(3)

    code, took = asyncio.run(go(busy))
    assert code == "busy" and took < 2
    original = panel.FIRST_BYTE_S
    panel.FIRST_BYTE_S = 0.5
    try:
        code, took = asyncio.run(go(silent))
    finally:
        panel.FIRST_BYTE_S = original
    assert code == "unreachable" and took < 2


def test_the_model_list_for_google_holds_only_text_chat_models_the_free_guard_allows(data):
    google(data)
    ids = [
        "models/gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-3.8-live", "gemini-3.1-flash-tts", "gemini-embedding-001",
        "gemini-3.1-flash-image", "imagen-4.0-generate", "veo-3.1", "gemini-3.1-flash-audio", "gemini-3.1-flash-transcribe",
        "gemini-3.1-flash-translate", "lyria-3", "aqa", "gemini-robotics-er-1.5", "gemini-3.1-computer-use", "GEMINI-3.8-FLASH-LIVE",
        "gemini-3.1-pro", "gemini-flash-latest",
    ]
    body = {"data": [{"id": i} for i in ids]}
    result = asyncio.run(panel.list_models("google", transport=httpx.MockTransport(lambda r: httpx.Response(200, json=body))))
    # D277: `gemini-3.8-live`, the one Live id measured to take AUDIO with a transcription, is offered; no other `*-live` id is.
    assert result["models"] == ["gemini-3.1-flash-lite", "gemini-3.8-flash", "gemini-3.8-live"]


# ── the router and the classifier ────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("text", "status"),
    [
        ("API Error: 529 " + json.dumps(openai_bridge.error_for(503, "This model is currently experiencing high demand.")[1]), 529),
        ("503 UNAVAILABLE: This model is currently experiencing high demand. Spikes in demand are usually temporary.", None),
        ("This model is currently experiencing high demand.", None),
    ],
)
def test_an_upstream_503_or_high_demand_is_a_transient_failure_the_router_switches_on(text, status):
    failure = classify_failure(text, status=status)
    assert failure.kind == TRANSIENT and failure.kind in SWITCHABLE


def test_a_turn_whose_first_engine_says_overloaded_moves_on_to_the_next_engine(client, fake_cli, tmp_path):
    team = build(tmp_path, fake_cli)
    fake_cli.plan([{"replay": "overloaded_529.jsonl"}])
    team["codex"].plan([{"text": "Codex answered."}])
    events = posted(client, team, ASK)
    assert said(events).endswith("Codex answered.") and team["codex"].runs() == 1
    assert team.state.row("claude-code").last_failure_kind == "transient"


# ── review of #770 ───────────────────────────────────────────────────────────────────────────────


def _hop_flags(tmp_path, monkeypatch, entry):
    """The `thought_signatures` flag CompatibleEngine gives the hop it starts for an entry."""
    from freeduet import compatible_engine
    from gateway_support import chain

    seen = []

    class Recording(SystemRoleProxy):
        def __init__(self, upstream, **kwargs):
            seen.append(kwargs.get("thought_signatures"))
            super().__init__(upstream, **kwargs)

    monkeypatch.setattr(compatible_engine, "SystemRoleProxy", Recording)
    return chain, seen


@pytest.mark.parametrize(
    ("entry", "expected"),
    [
        ({"format": "openai"}, False),
        ({"format": "openai", "base_url": "https://generativelanguage.googleapis.com/v1beta/openai", "billing": "free",
          "model": "gemini-3.1-flash-lite"}, True),
    ],
)
def test_the_hop_gets_signatures_only_for_googles_host(client, fake_cli, tmp_path, monkeypatch, entry, expected):
    chain, seen = _hop_flags(tmp_path, monkeypatch, entry)
    team = chain(tmp_path, monkeypatch, entry, extra_gateways=("gw2",), chains={"default": ["gw", "gw2"]})
    team.gateways["gw"].plan([{"text": "Done."}])
    from test_compatible_engine_chain import posted as chain_posted

    chain_posted(client, team)
    assert seen == [expected]


def test_a_signature_in_an_id_is_not_replayed_to_another_engine_as_a_transcript():
    from freeduet import transcript

    packed = openai_bridge.pack_id("call_1", SIG_A * 200)
    messages = [
        {"id": "u1", "role": "user", "content": "go"},
        {"id": "a1", "role": "assistant", "toolCalls": [{"id": packed, "type": "function", "function": {"name": "write_page", "arguments": "{}"}}]},
        {"id": "t1", "role": "tool", "toolCallId": packed, "content": "done"},
    ]
    from freeduet.members import Member

    rendered = transcript.render(Member(id="freeduet", system_prompt="You are Iris."), messages)
    text = rendered.prompt if hasattr(rendered, "prompt") else str(rendered)
    assert "call_1" in text and "_gts_" not in text
