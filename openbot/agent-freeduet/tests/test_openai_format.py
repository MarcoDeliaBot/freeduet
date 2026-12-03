"""D273: a member on an OpenAI-format provider, through FreeDuet's own translation in the loopback hop (openai_bridge.py).

Everything runs against a fake OpenAI-format server of this test's own on 127.0.0.1. No real provider is asked and no real key is
used: the key is invented, and built at run time. What is NOT run here: a real Google key, and the real Claude Code CLI against the hop.
"""

from __future__ import annotations

import asyncio
import base64
import json
import logging

import httpx
import pytest
import yaml

from freeduet import engine_panel as panel, openai_bridge
from freeduet.engine_router import SWITCHABLE
from freeduet.engines import EnginesFileError, ordered_chain, parse_engines
from freeduet.failure_classifier import AUTH, RATE_LIMIT, classify_failure
from freeduet.system_role_proxy import SystemRoleProxy
from freeduet.compatible_engine import REDACTED
from gateway_support import chain
from helpers import post_run, run_body, standing, types
from test_compatible_engine_chain import ASK, posted, said

KEY = "canary-" + "oai-key-" + "5d3f9a17c2b84e60"  # built at run time, never one literal
CLI_HEADERS = {
    "authorization": f"Bearer {KEY}",
    "anthropic-version": "2023-06-01",
    "anthropic-beta": "claude-code-20250219,interleaved-thinking-2025-05-14",
    "x-claude-code-session-id": "abc",
    "x-app": "cli",
    "user-agent": "claude-cli/9.9.9",
    "content-type": "application/json",
}


def chunk(delta=None, finish=None, usage=None) -> str:
    body = {"id": "c1", "object": "chat.completion.chunk", "choices": [{"index": 0, "delta": delta or {}, "finish_reason": finish}]}
    if usage:
        body["usage"] = usage
    return "data: " + json.dumps(body) + "\n\n"


class Upstream:
    """A loopback OpenAI-format server. `script` is a list of replies, one per request; a reply is (status, [pieces]) where a
    piece is an SSE text, or an asyncio.Event to wait for, or a float to sleep."""

    def __init__(self, *script):
        self.script, self.requests, self.server, self.url = list(script), [], None, ""
        self.elsewhere = ""

    async def __aenter__(self):
        self.server = await asyncio.start_server(self._serve, "127.0.0.1", 0)
        self.url = f"http://127.0.0.1:{self.server.sockets[0].getsockname()[1]}/v1beta/openai"
        return self

    async def __aexit__(self, *_):
        self.server.close()

    async def _serve(self, reader, writer):
        head = (await reader.readuntil(b"\r\n\r\n")).decode("latin-1").split("\r\n")
        headers = {line.split(":", 1)[0].lower(): line.split(":", 1)[1].strip() for line in head[1:] if ":" in line}
        body = await reader.readexactly(int(headers.get("content-length", "0")))
        self.requests.append((head[0], headers, json.loads(body) if body else None))
        status, pieces, *more = self.script.pop(0)
        try:
            ctype = more[0] if more else "text/event-stream" if status == 200 else "application/json"
            writer.write(f"HTTP/1.1 {status} X\r\ncontent-type: {ctype}\r\nconnection: close\r\n".encode())
            if status == 429:
                writer.write(b"retry-after: 7\r\n")
            if 300 <= status < 400:
                writer.write(f"location: {self.elsewhere}\r\n".encode())
            writer.write(b"\r\n")
            await writer.drain()
            for piece in pieces:
                if isinstance(piece, asyncio.Event):
                    await piece.wait()
                elif isinstance(piece, float):
                    await asyncio.sleep(piece)
                else:
                    writer.write(piece.encode())
                    await writer.drain()
        except (ConnectionError, asyncio.CancelledError):
            pass
        finally:
            writer.close()


def messages_request(**extra) -> dict:
    return {"model": "claude-x", "max_tokens": 100, "stream": True, "messages": [{"role": "user", "content": "hi"}], **extra}


async def ask(upstream: Upstream, request: dict, headers=None, **proxy):
    """The CLI's POST to the hop; the answer's status, headers and SSE events (name, data)."""
    async with SystemRoleProxy(upstream.url, openai_format=True, pinned_model="gemini-3.8-flash", **proxy) as hop:
        async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
            response = await client.post(f"{hop.url}/v1/messages?beta=true", json=request, headers=headers or CLI_HEADERS)
    return response.status_code, response.headers, events_of(response.text)


def events_of(text: str) -> list[tuple[str, dict]]:
    out = []
    for block in text.split("\n\n"):
        lines = [line for line in block.split("\n") if line]
        if lines and lines[0].startswith("event: "):
            out.append((lines[0][7:], json.loads(lines[1][6:])))
    return out


def names(events) -> list[str]:
    return [name for name, _ in events]


TEXT = [chunk({"role": "assistant", "content": "Hel"}), chunk({"content": "lo"}), chunk({}, "stop", {"prompt_tokens": 11, "completion_tokens": 3}), "data: [DONE]\n\n"]


def test_a_streamed_text_answer_is_valid_anthropic_sse_in_order():
    async def go():
        async with Upstream((200, TEXT)) as up:
            return await ask(up, messages_request())

    status, _, events = asyncio.run(go())
    assert status == 200
    assert names(events) == [
        "message_start", "content_block_start", "content_block_delta", "content_block_delta", "content_block_stop", "message_delta", "message_stop",
    ]
    assert [e["delta"]["text"] for n, e in events if n == "content_block_delta"] == ["Hel", "lo"]
    assert events[1][1]["content_block"]["type"] == "text"
    assert events[5][1]["delta"]["stop_reason"] == "end_turn" and events[5][1]["usage"]["output_tokens"] == 3


def test_the_request_upstream_is_chat_completions_with_stream_and_the_pinned_model():
    async def go():
        async with Upstream((200, TEXT)) as up:
            await ask(up, messages_request(system=[{"type": "text", "text": "Be brief.", "cache_control": {"type": "ephemeral"}}],
                                           thinking={"type": "enabled", "budget_tokens": 5}, metadata={"user_id": "u"}, top_k=3))
            return up.requests[0]

    line, headers, body = asyncio.run(go())
    assert line.startswith("POST /v1beta/openai/chat/completions")
    assert body["stream"] is True and body["model"] == "gemini-3.8-flash" and body["max_tokens"] == 100
    assert body["messages"] == [{"role": "system", "content": "Be brief."}, {"role": "user", "content": "hi"}]
    assert not {"thinking", "metadata", "top_k", "system", "cache_control"} & set(body)


def test_a_system_role_message_a_picture_and_a_thinking_block_are_translated_or_dropped():
    request = messages_request(messages=[
        {"role": "user", "content": [{"type": "text", "text": "look"}, {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": "QUJD"}}]},
        {"role": "assistant", "content": [{"type": "thinking", "thinking": "hmm", "signature": "s"}, {"type": "redacted_thinking", "data": "x"}, {"type": "text", "text": "ok", "cache_control": {"type": "ephemeral"}}]},
        {"role": "user", "content": "more"},
        {"role": "system", "content": [{"type": "text", "text": "# Environment"}]},
    ], system="base")

    async def go():
        async with Upstream((200, TEXT)) as up:
            await ask(up, request)
            return up.requests[0][2]

    body = asyncio.run(go())
    assert body["messages"][0] == {"role": "system", "content": "base\n\n# Environment"}
    assert body["messages"][1]["content"] == [
        {"type": "text", "text": "look"}, {"type": "image_url", "image_url": {"url": "data:image/png;base64,QUJD"}},
    ]
    assert body["messages"][2] == {"role": "assistant", "content": "ok"}
    assert "thinking" not in json.dumps(body) and "cache_control" not in json.dumps(body)


TOOLS = [{"name": "write_page", "description": "Write a page", "input_schema": {"$schema": "x", "type": "object", "properties": {"title": {"type": "string"}}}}]


def tool_calls_stream(*calls) -> list[str]:
    return [chunk({"role": "assistant", "tool_calls": [c]}) for c in calls] + [chunk({}, "stop"), "data: [DONE]\n\n"]


def test_a_tool_call_round_trip_out_as_tool_use_and_back_as_a_tool_message():
    first = tool_calls_stream({"index": 0, "id": "call_1", "type": "function", "function": {"name": "write_page", "arguments": '{"title": "Plan"}'}})
    second = [chunk({"content": "Done."}), chunk({}, "stop"), "data: [DONE]\n\n"]

    async def go():
        async with Upstream((200, first), (200, second)) as up:
            _, _, out = await ask(up, messages_request(tools=TOOLS, tool_choice={"type": "auto"}))
            follow = messages_request(tools=TOOLS, messages=[
                {"role": "user", "content": "hi"},
                {"role": "assistant", "content": [{"type": "text", "text": "Writing."}, {"type": "tool_use", "id": "call_1", "name": "write_page", "input": {"title": "Plan"}}]},
                {"role": "user", "content": [{"type": "tool_result", "tool_use_id": "call_1", "is_error": True, "content": [{"type": "text", "text": "disk full"}]}]},
            ])
            await ask(up, follow)
            return out, up.requests

    out, requests = asyncio.run(go())
    start = next(e for n, e in out if n == "content_block_start")
    assert start["content_block"] == {"type": "tool_use", "id": "call_1", "name": "write_page", "input": {}}
    assert "".join(e["delta"]["partial_json"] for n, e in out if n == "content_block_delta") == '{"title": "Plan"}'
    assert [e for n, e in out if n == "message_delta"][0]["delta"]["stop_reason"] == "tool_use"  # even though the provider said "stop"
    sent = requests[0][2]
    assert sent["tools"] == [{"type": "function", "function": {"name": "write_page", "description": "Write a page", "parameters": {"type": "object", "properties": {"title": {"type": "string"}}}}}]
    assert sent["tool_choice"] == "auto"
    messages = requests[1][2]["messages"]
    assert messages[1] == {"role": "assistant", "content": "Writing.", "tool_calls": [
        {"id": "call_1", "type": "function", "function": {"name": "write_page", "arguments": '{"title": "Plan"}'}}]}
    assert messages[2] == {"role": "tool", "tool_call_id": "call_1", "content": "Error: disk full"}


@pytest.mark.parametrize("indexes", [(0, 1), (0, 0)])  # a provider that numbers its calls, and one that gives every call index 0
def test_two_tool_calls_in_one_turn_are_two_tool_use_blocks(indexes):
    stream = tool_calls_stream(
        {"index": indexes[0], "id": "a", "function": {"name": "one", "arguments": "{}"}},
        {"index": indexes[1], "id": "b", "function": {"name": "two", "arguments": '{"x":1}'}},
    )

    async def go():
        async with Upstream((200, stream)) as up:
            return await ask(up, messages_request(tools=TOOLS))

    _, _, events = asyncio.run(go())
    starts = [e["content_block"] for n, e in events if n == "content_block_start"]
    assert [(s["id"], s["name"]) for s in starts] == [("a", "one"), ("b", "two")]
    assert [e["index"] for n, e in events if n == "content_block_start"] == [0, 1]
    assert names(events).count("content_block_stop") == 2
    assert [e["delta"]["stop_reason"] for n, e in events if n == "message_delta"] == ["tool_use"]


def test_arguments_split_across_chunks_arrive_as_input_json_deltas_that_join_to_the_json():
    stream = tool_calls_stream(
        {"index": 0, "id": "a", "function": {"name": "write_page", "arguments": ""}},
        {"index": 0, "function": {"arguments": '{"ti'}},
        {"index": 0, "function": {"arguments": 'tle": "A'}},
        {"index": 0, "function": {"arguments": 'b"}'}},
    )

    async def go():
        async with Upstream((200, stream)) as up:
            return await ask(up, messages_request(tools=TOOLS))

    _, _, events = asyncio.run(go())
    pieces = [e["delta"]["partial_json"] for n, e in events if n == "content_block_delta"]
    assert len(pieces) == 3 and json.loads("".join(pieces)) == {"title": "Ab"}
    assert names(events).count("content_block_start") == 1


def test_the_first_byte_reaches_the_client_before_the_upstream_has_finished():
    async def go():
        gate = asyncio.Event()
        async with Upstream((200, [chunk({"content": "First"}), gate, chunk({"content": "Second"}), chunk({}, "stop"), "data: [DONE]\n\n"])) as up:
            async with SystemRoleProxy(up.url, openai_format=True, pinned_model="m") as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    async with client.stream("POST", f"{hop.url}/v1/messages", json=messages_request(), headers=CLI_HEADERS) as response:
                        seen = b""
                        parts = response.aiter_raw()
                        async for part in parts:
                            seen += part
                            if b"First" in seen:
                                break
                        before = b"Second" not in seen and not gate.is_set()
                        gate.set()
                        async for part in parts:
                            seen += part
                        return before, seen

    before, seen = asyncio.run(go())
    assert before is True and b"Second" in seen and b"message_stop" in seen


@pytest.mark.parametrize(
    ("status", "kind", "http"),
    [(429, "rate_limit_error", 429), (401, "authentication_error", 401), (403, "permission_error", 403), (400, "invalid_request_error", 400),
     (500, "api_error", 500), (503, "overloaded_error", 529)],
)
def test_upstream_errors_become_anthropic_errors_with_the_same_class_of_status_and_never_hold_the_key(status, kind, http):
    async def go():
        async with Upstream((status, [json.dumps({"error": {"message": f"provider said {status} for {KEY}", "code": status}})])) as up:
            async with SystemRoleProxy(up.url, openai_format=True, pinned_model="m") as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    return await client.post(f"{hop.url}/v1/messages", json=messages_request(), headers=CLI_HEADERS)

    response = asyncio.run(go())
    assert response.status_code == http
    body = response.json()
    assert body["type"] == "error" and body["error"]["type"] == kind
    assert KEY not in response.text and REDACTED in body["error"]["message"]
    assert (response.headers.get("retry-after") == "7") == (status == 429)


def test_the_routers_classifier_reads_those_errors_as_a_limit_to_switch_on_and_as_a_refused_key():
    def said(code, kind):  # the sentence the CLI prints for the body the hop sent, built here so no fixed text is pinned
        return f"API Error: {code} " + json.dumps(openai_bridge.error_for(code, "m")[1])

    limited = classify_failure(said(429, "x"), status=429)
    refused = classify_failure(said(401, "x"), status=401)
    assert limited.kind == RATE_LIMIT and limited.kind in SWITCHABLE
    assert refused.kind == AUTH and refused.kind in SWITCHABLE


@pytest.mark.parametrize("bad", ["data: {not json}\n\n", "data: []\n\n", 'data: {"error": {"message": "boom"}}\n\n', 'data: {"choices": 5}\n\n'])
def test_a_malformed_chunk_ends_the_answer_with_an_error_and_never_hangs(bad):
    async def go():
        async with Upstream((200, [chunk({"content": "Hi"}), bad, chunk({"content": "never"}), "data: [DONE]\n\n"])) as up:
            return await asyncio.wait_for(ask(up, messages_request()), 5)

    _, _, events = asyncio.run(go())
    assert names(events)[-1] == "error" and events[-1][1]["error"]["type"] == "api_error"
    assert "message_stop" not in names(events) and "never" not in json.dumps(events)


def test_a_stream_that_ends_before_a_finish_reason_and_a_silent_upstream_both_end_with_an_error():
    async def cut():
        async with Upstream((200, [chunk({"content": "Hi"})])) as up:
            return await asyncio.wait_for(ask(up, messages_request()), 5)

    async def silent():
        async with Upstream((200, [chunk({"content": "Hi"}), 5.0])) as up:
            return await asyncio.wait_for(ask(up, messages_request(), read_seconds=0.3), 5)

    for run in (cut, silent):
        _, _, events = asyncio.run(run())
        assert names(events)[-1] == "error"


def test_the_key_is_sent_only_as_a_bearer_to_the_configured_host_and_the_cli_headers_are_not_forwarded(caplog):
    caplog.set_level(logging.DEBUG)

    async def go():
        async with Upstream((200, TEXT)) as up:
            await ask(up, messages_request(), headers={**CLI_HEADERS, "cookie": "s=1", "x-api-key": "other"})
            return up.requests[0]

    _, headers, _ = asyncio.run(go())
    assert headers["authorization"] == f"Bearer {KEY}"
    assert not [h for h in headers if h.startswith(("anthropic", "x-claude", "x-app", "cookie", "x-api-key"))]
    assert KEY not in caplog.text


def test_the_hop_answers_the_probe_and_count_tokens_and_refuses_a_target_that_would_change_the_host():
    async def go():
        async with Upstream() as up:
            async with SystemRoleProxy(up.url, openai_format=True, pinned_model="m") as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    hello = await client.head(f"{hop.url}/api/hello")
                    count = await client.post(f"{hop.url}/v1/messages/count_tokens", json=messages_request())
                    other = await client.post(f"{hop.url}/v1/other", json={})
                reader, writer = await asyncio.open_connection("127.0.0.1", int(hop.url.rsplit(":", 1)[1]))
                writer.write(b"POST @evil.example/v1/messages HTTP/1.1\r\ncontent-length: 0\r\n\r\n")
                await writer.drain()
                refused = await reader.readline()
                writer.close()
            return hello.status_code, count.status_code, other.status_code, refused, up.requests

    hello, count, other, refused, requests = asyncio.run(go())
    assert (hello, count, other) == (200, 404, 404) and b" 400 " in refused and requests == []


def test_an_openai_format_member_entry_is_refused_unless_it_is_an_anthropic_compatible_one():
    base = {"billing": "free", "tier": "C", "model": "m", "enabled": False}
    chains = {"default": ["a"]}
    for entry, problem in (
        ({"kind": "openai-compatible", "base_url": "https://x.example/v1", "format": "openai", **base}, "`format` is only for"),
        ({"kind": "anthropic-compatible", "base_url": "https://x.example/v1", "credential_secret_ref": "env:K", "format": "grpc", **base}, "`format` must be one of"),
    ):
        with pytest.raises(EnginesFileError) as caught:
            parse_engines({"engines": {"a": entry}, "chains": chains})
        assert problem in str(caught.value)


GOOGLE = "https://generativelanguage.googleapis.com/v1beta/openai"


def google_entry(**over):
    return {"kind": "anthropic-compatible", "base_url": GOOGLE, "credential_secret_ref": "env:GK", "format": "openai", "billing": "free",
            "model": "gemini-3.8-flash", "enabled": False, **over}


@pytest.mark.parametrize("model", ["gemini-3.8-pro", "gemini-2.5-pro", "gemini-3.8-flash,gemini-3.8-pro", "gemma-3"])  # D278: a placeholder on an entry that is off is not judged
def test_a_free_entry_at_google_that_names_a_model_without_a_free_tier_is_refused(model):
    with pytest.raises(EnginesFileError) as caught:
        parse_engines({"engines": {"g": google_entry(model=model)}, "chains": {"default": ["g"]}}, strict_guards=True)
    assert "Flash model" in str(caught.value)


def test_a_flash_model_is_accepted_and_metered_stays_refused_without_the_persons_words():
    config = parse_engines({"engines": {"g": google_entry(model="gemini-3.8-flash-lite")}, "chains": {"default": ["g"]}})
    assert config.engines["g"].format == "openai"
    from freeduet.compatible_engine import adapters_from_config

    paid = parse_engines({"engines": {"g": google_entry(billing="metered", model="gemini-3.8-pro", enabled=True)}, "chains": {"default": ["g"]}})
    assert adapters_from_config(paid) == {}  # PROVIDERS rule 4: a paid gateway does not run, and `metered:` is the person's own


# ── The card ─────────────────────────────────────────────────────────────────────────────────────


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("FREEDUET_ENGINES_FILE", str(tmp_path / "no-such-own-file.yaml"))
    team = tmp_path / "team.yaml"
    team.write_text("agents:\n" + "".join(f"  - id: {m}\n    name: {m}\n    system_prompt: x\n" for m in ("freeduet", "chef")))
    monkeypatch.setenv("FREEDUET_AGENTS_FILE", str(team))
    return tmp_path


def card():
    return next(c for c in panel.panel_state()["providers"] if c["id"] == "google")


def test_the_google_card_is_off_free_for_members_and_for_assistants_with_a_key_field(data):
    assert card()["enabled"] is False and card()["keySaved"] is False and card()["needsKey"] is True
    assert card()["tag"] == "free" and card()["cloud"] is True and card()["forMembers"] is True and card()["addressFixed"] is True
    assert card()["useFor"] == {"available": ["freeduet", "chef"], "chosen": []}


def test_switching_it_on_writes_a_free_tier_c_openai_format_member_entry_that_is_in_no_chain_and_never_first(data):
    panel.save_key("google", KEY)
    panel.apply_change("google", enabled=True, model="gemini-3.8-flash")
    document = yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8"))
    member = document["engines"]["google-member"]
    assert (member["kind"], member["format"], member["billing"], member["tier"], member["base_url"]) == (
        "anthropic-compatible", "openai", "free", "C", GOOGLE)
    assert member["credential_secret_ref"].startswith("file:") and KEY not in (data / "engines.yaml").read_text(encoding="utf-8")
    assert "google-member" not in document["chains"]["default"]  # a cloud engine joins only the members the person ticks
    panel.apply_change("google", members=["chef"])
    config = parse_engines(yaml.safe_load((data / "engines.yaml").read_text(encoding="utf-8")))
    ids = [engine.id for engine in ordered_chain("chef", config)]
    assert "google-member" in ids and ids[0] != "google-member"  # D115: logins first unless the person orders otherwise


def test_the_card_refuses_a_model_that_has_no_free_tier_and_writes_nothing(data):
    panel.save_key("google", KEY)
    before = (data / "engines.yaml").exists()
    with pytest.raises(panel.PanelRefused) as caught:
        panel.apply_change("google", enabled=True, model="gemini-3.8-pro")
    assert caught.value.code == "model_not_flash" and (data / "engines.yaml").exists() == before


def test_the_card_text_warns_about_data_and_the_free_tier_in_the_app_catalogue():
    import re
    from pathlib import Path

    text = (Path(__file__).parents[2] / "app/src/freeduet/i18n/catalogs/en.ts").read_text(encoding="utf-8")
    assert re.search(r'"engines\.providers\.googleData":\s*"On Google.s free tier, Google may use what is sent to improve its products, and people may read it', text)
    assert "engines.providers.cloudWarning" in text


# ── Through the router ───────────────────────────────────────────────────────────────────────────


def test_a_limit_on_an_openai_format_gateway_moves_the_turn_to_the_next_engine(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, {"format": "openai"}, extra_gateways=("gw2",), chains={"default": ["gw", "gw2"]})
    team.gateways["gw"].plan([{"replay": "gateway_429.jsonl"}, {"exit": 1}])
    team.gateways["gw2"].plan([{"text": "Done on gw2."}])
    events = posted(client, team)
    assert "Done on gw2." in said(events) and "RUN_ERROR" not in types(events)
    assert team.gateways["gw"].runs() == 1


def test_a_refused_key_on_an_openai_format_gateway_is_a_key_problem_and_is_not_retried_in_the_same_turn(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, {"format": "openai"}, extra_gateways=("gw2",), chains={"default": ["gw", "gw2"]})
    team.gateways["gw"].plan([{"replay": "gateway_401.jsonl"}, {"exit": 1}])
    team.gateways["gw2"].plan([{"text": "Done on gw2."}])
    events = posted(client, team)
    assert "Done on gw2." in said(events) and team.gateways["gw"].runs() == 1
    assert team.state.row("gw").state == "signed_out"


def test_a_redirect_from_the_provider_is_not_followed_and_the_key_never_goes_there():
    async def go():
        async with Upstream((200, TEXT)) as other, Upstream((302, [""])) as up:
            up.elsewhere = other.url + "/chat/completions"
            result = await ask(up, messages_request())
            return result, other.requests

    (status, _, _), elsewhere = asyncio.run(go())
    assert elsewhere == [] and status >= 400


def test_a_plain_json_completion_to_a_stream_request_becomes_the_same_events():
    plain = json.dumps({"choices": [{"message": {"role": "assistant", "content": "Hi there", "tool_calls": [
        {"id": "t1", "type": "function", "function": {"name": "write_page", "arguments": '{"title": "A"}'}},
        {"id": "t2", "type": "function", "function": {"name": "two", "arguments": "{}"}}]}, "finish_reason": "stop"}],
        "usage": {"prompt_tokens": 5, "completion_tokens": 2}})

    async def go():
        async with Upstream((200, [plain], "application/json")) as up:
            return await ask(up, messages_request(tools=TOOLS))

    _, _, events = asyncio.run(go())
    assert names(events)[0] == "message_start" and names(events)[-1] == "message_stop" and "error" not in names(events)
    assert [e["delta"]["text"] for n, e in events if n == "content_block_delta" and e["delta"]["type"] == "text_delta"] == ["Hi there"]
    assert [e["content_block"]["id"] for n, e in events if n == "content_block_start" and e["content_block"]["type"] == "tool_use"] == ["t1", "t2"]
    assert [e["delta"]["stop_reason"] for n, e in events if n == "message_delta"] == ["tool_use"]


def test_a_plain_body_that_is_not_a_completion_ends_with_an_error():
    async def go():
        async with Upstream((200, ["not json"], "application/json")) as up:
            return await asyncio.wait_for(ask(up, messages_request()), 5)

    _, _, events = asyncio.run(go())
    assert names(events)[-1] == "error"


def test_the_panel_keeps_a_pictures_setting_when_it_rewrites_the_member_entry(data):
    """D281: `pictures` is a field of the person's own file that the panel has no switch for; a model change must not drop it."""
    panel.save_key("google", KEY)
    panel.apply_change("google", enabled=True, model="gemini-3.8-flash")
    path = data / "engines.yaml"
    document = yaml.safe_load(path.read_text(encoding="utf-8"))
    document["engines"]["google-member"]["pictures"] = False
    path.write_text(panel._HEADER + yaml.safe_dump(document, sort_keys=False))  # the page's own marker line stays, as in a file it wrote
    panel.apply_change("google", model="gemini-3.8-flash-lite")
    member = yaml.safe_load(path.read_text(encoding="utf-8"))["engines"]["google-member"]
    assert member["model"] == "gemini-3.8-flash-lite" and member["pictures"] is False
    assert parse_engines(yaml.safe_load(path.read_text(encoding="utf-8"))).engines["google-member"].pictures is False


def test_a_large_picture_in_a_messages_request_reaches_the_upstream_as_one_image_url_data_uri():
    """D281: the whole hop, with a picture near the per-picture limit (5 MiB, about 7 MB as base64): MAX_BODY does not cut it."""
    data = base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"\x00" * (5 * 1024 * 1024 - 8)).decode()
    request = messages_request(messages=[{"role": "user", "content": [
        {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": data}}, {"type": "text", "text": "look"}]}])

    async def go():
        async with Upstream((200, TEXT)) as up:
            status, _, events = await ask(up, request)
            return status, up.requests[0][2]

    status, body = asyncio.run(go())
    assert status == 200
    (content,) = [m["content"] for m in body["messages"] if m["role"] == "user"]
    assert {"type": "image_url", "image_url": {"url": "data:image/png;base64," + data}} in content
