"""D287: what the loopback hop counts for a paid engine, from the usage the PROVIDER returned (never from the CLI's own figures).

A fake provider of this test's own on 127.0.0.1 answers; no real provider is asked, and the key is invented at run time.
"""

from __future__ import annotations

import asyncio
import json

import httpx

from freeduet.engine_prices import AnthropicUsageReader, UsageMeter
from freeduet.system_role_proxy import SystemRoleProxy
from test_openai_format import CLI_HEADERS, Upstream, chunk, messages_request


def totals(meter: UsageMeter):
    return (meter.input, meter.output, meter.cache_read, meter.cache_write, meter.requests, meter.unmetered)


async def ask_openai(up, meter, request=None):
    async with SystemRoleProxy(up.url, openai_format=True, pinned_model="m1", meter=meter) as hop:
        async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
            response = await client.post(f"{hop.url}/v1/messages?beta=true", json=request or messages_request(), headers=CLI_HEADERS)
    return response


def answer(usage):
    return [chunk({"role": "assistant", "content": "Hi"}), chunk({}, "stop", usage), "data: [DONE]\n\n"]


def test_the_usage_the_provider_returned_is_counted_cached_tokens_included_in_the_input():
    meter = UsageMeter()

    async def go():
        async with Upstream((200, answer({"prompt_tokens": 1000, "completion_tokens": 40, "total_tokens": 1040,
                                          "prompt_tokens_details": {"cached_tokens": 600}}))) as up:
            return await ask_openai(up, meter), up.requests[0][2]

    response, sent = asyncio.run(go())
    assert response.status_code == 200
    assert totals(meter) == (1000, 40, 600, 0, 1, 0) and meter.complete
    assert sent["stream_options"] == {"include_usage": True}  # asked for, so a provider that needs it sends the usage


def test_thinking_tokens_a_provider_lists_only_in_the_total_are_counted_as_output():
    meter = UsageMeter()

    async def go():
        async with Upstream((200, answer({"prompt_tokens": 100, "completion_tokens": 10, "total_tokens": 190}))) as up:
            await ask_openai(up, meter)

    asyncio.run(go())
    assert totals(meter)[:2] == (100, 90)  # 190 - 100, not the 10 the completion count alone says


def test_two_requests_of_one_turn_are_added():
    meter = UsageMeter()

    async def go():
        async with Upstream((200, answer({"prompt_tokens": 10, "completion_tokens": 1})), (200, answer({"prompt_tokens": 20, "completion_tokens": 2}))) as up:
            await ask_openai(up, meter)
            await ask_openai(up, meter)

    asyncio.run(go())
    assert totals(meter) == (30, 3, 0, 0, 2, 0)


def _without_max_tokens():
    request = messages_request()
    request.pop("max_tokens", None)
    return request


def test_an_answer_that_carries_no_usage_is_counted_at_its_bound_when_the_request_had_a_max_tokens():
    # D287 review: the whole prompt (in bytes, never fewer than its tokens) at the input price and every output token the request allowed.
    meter = UsageMeter()

    async def go():
        async with Upstream((200, answer(None))) as up:
            await ask_openai(up, meter)

    asyncio.run(go())
    assert meter.complete and meter.bounded == 1 and meter.requests == 1
    assert meter.output == messages_request()["max_tokens"] and meter.input > 0


def test_an_answer_that_carries_no_usage_and_no_bound_makes_the_turn_unmetered_so_its_cost_is_unknown():
    meter = UsageMeter()

    async def go():
        async with Upstream((200, answer(None))) as up:
            await ask_openai(up, meter, _without_max_tokens())

    asyncio.run(go())
    assert meter.unmetered == 1 and not meter.complete and meter.bounded == 0


def test_a_stream_that_breaks_off_before_the_usage_is_counted_at_its_bound_or_unmetered_without_one():
    for request, complete in ((None, True), (_without_max_tokens(), False)):
        meter = UsageMeter()

        async def go():
            async with Upstream((200, [chunk({"role": "assistant", "content": "Hi"})])) as up:  # closes: no usage, no [DONE]
                await ask_openai(up, meter, request)

        asyncio.run(go())
        assert meter.complete is complete


def test_a_request_the_provider_refused_is_not_counted_and_costs_nothing():
    meter = UsageMeter()

    async def go():
        async with Upstream((401, ['{"error": {"message": "bad key"}}'])) as up:
            return await ask_openai(up, meter)

    response = asyncio.run(go())
    assert response.status_code == 401 and totals(meter) == (0, 0, 0, 0, 0, 0) and meter.complete


def test_without_a_meter_nothing_changes_the_request_has_no_stream_options():
    async def go():
        async with Upstream((200, answer({"prompt_tokens": 1, "completion_tokens": 1}))) as up:
            async with SystemRoleProxy(up.url, openai_format=True, pinned_model="m1") as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    await client.post(f"{hop.url}/v1/messages", json=messages_request(), headers=CLI_HEADERS)
            return up.requests[0][2]

    assert "stream_options" not in asyncio.run(go())


# ── The Anthropic format: the bytes pass unchanged and are read as they go ───────────────────────

SSE = (
    'event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":25,"cache_creation_input_tokens":10,'
    '"cache_read_input_tokens":100,"output_tokens":1}}}\n\n'
    'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}\n\n'
    'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":15}}\n\n'
    'event: message_stop\ndata: {"type":"message_stop"}\n\n'
)


def test_the_anthropic_stream_gives_input_with_the_cache_counts_added_back_and_the_last_output_count():
    meter = UsageMeter()
    reader = AnthropicUsageReader()
    for part in (SSE[:77], SSE[77:310], SSE[310:]):  # cut anywhere: a line may arrive in pieces
        reader.feed(part.encode())
    reader.finish(meter)
    assert totals(meter) == (135, 15, 100, 10, 1, 0)  # 25 plain + 100 read + 10 written


def test_a_plain_json_answer_is_read_for_its_usage():
    meter = UsageMeter()
    reader = AnthropicUsageReader()
    reader.feed(json.dumps({"content": [], "usage": {"input_tokens": 7, "output_tokens": 3}}).encode())
    reader.finish(meter)
    assert totals(meter) == (7, 3, 0, 0, 1, 0)


def test_an_anthropic_answer_with_no_usage_is_unmetered():
    for body in (b"", b"not json", b'{"content": []}', b'event: ping\ndata: {"type":"ping"}\n\n'):
        meter = UsageMeter()
        reader = AnthropicUsageReader()
        reader.feed(body)
        reader.finish(meter)
        assert not meter.complete, body


def test_the_anthropic_path_counts_through_the_hop_and_asks_for_no_compression():
    meter = UsageMeter()
    seen: dict = {}

    async def go():
        async def serve(reader, writer):
            head = (await reader.readuntil(b"\r\n\r\n")).decode("latin-1").split("\r\n")
            headers = {line.split(":", 1)[0].lower(): line.split(":", 1)[1].strip() for line in head[1:] if ":" in line}
            await reader.readexactly(int(headers.get("content-length", "0")))
            seen.update(headers)
            body = SSE.encode()
            writer.write(b"HTTP/1.1 200 OK\r\ncontent-type: text/event-stream\r\nconnection: close\r\n\r\n" + body)
            await writer.drain()
            writer.close()

        server = await asyncio.start_server(serve, "127.0.0.1", 0)
        url = f"http://127.0.0.1:{server.sockets[0].getsockname()[1]}"
        try:
            async with SystemRoleProxy(url, meter=meter, pinned_model="m1") as hop:
                async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                    response = await client.post(f"{hop.url}/v1/messages", json=messages_request(),
                                                 headers={**CLI_HEADERS, "accept-encoding": "gzip, br"})
            return response
        finally:
            server.close()

    response = asyncio.run(go())
    assert response.text == SSE  # the answer is passed on as it came
    assert seen["accept-encoding"] == "identity"
    assert totals(meter) == (135, 15, 100, 10, 1, 0)
