"""D400: keys and personal data are hidden before a prompt leaves the computer, and put back in the reply.

Everything runs against an upstream of this test's own on 127.0.0.1. Every secret here is built at run time from pieces, so no
file of the repository holds a key as one literal. Nothing is sent to a real engine.
"""

from __future__ import annotations

import asyncio
import json
import logging

import httpx
import pytest

import freeduet.compatible_engine as ce
from helpers import SERVER_AUTH, without_tags
from freeduet import masking
from freeduet.assistants import AssistantClient, AssistantError
from freeduet.engines import Engine
from freeduet.masking import Masker, MaskingError
from freeduet.system_role_proxy import SystemRoleProxy
from test_system_role_proxy import Upstream, reply_with

ANT_KEY = "sk" + "-ant-" + "Ab3dE6gH9jK2mN5pQ8sT1vW4"
OPENAI_KEY = "sk" + "-proj-" + "Zy9xW8vU7tS6rQ5pO4nM3lK2"
GITHUB = "gh" + "p_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"
GITHUB_PAT = "github" + "_pat_" + "11AbCdEfG0hIjKlMnOpQr_stUvWxYz0123456789"
SLACK = "xox" + "b-" + "1234567890-abcdefghij"
GOOGLE = "AI" + "za" + "Sy" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6q"
AWS = "AK" + "IA" + "ABCDEFGHIJ012345"
JWT = ".".join(["eyJ" + "hbGciOiJIUzI1NiJ9", "eyJ" + "zdWIiOiIxMjM0NTY3", "SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV"])
BEARER = "Bearer " + "q7Wd3Lp9Zx2Vn8Bk5Hs1Yc4T"
EMAIL = "anna.rossi@example.com"
CARD = "4111 1111 1111 1111"  # a documented test number: it passes the Luhn check


@pytest.fixture(autouse=True)
def fixed_tag(monkeypatch):
    """The tag is random per Masker; the tests fix it so a placeholder can be written out."""
    monkeypatch.setattr(masking.secrets, "token_hex", lambda n=8: "abcd1234")


# ── each kind of value ───────────────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("secret", [ANT_KEY, OPENAI_KEY, GITHUB, GITHUB_PAT, SLACK, GOOGLE, AWS, JWT])
def test_a_key_or_token_of_a_known_kind_is_masked(secret):
    masker = Masker()
    out = masker.mask_text(f"use {secret} for the call")
    assert secret not in without_tags(out) and "[[FD_KEY_1_abcd1234]]" in out
    assert masker.restore_text(out) == f"use {secret} for the call"


def test_a_bearer_token_is_masked_and_the_word_bearer_stays():
    out = Masker().mask_text(f"Authorization: {BEARER}")
    assert out == "Authorization: Bearer [[FD_KEY_1_abcd1234]]"


@pytest.mark.parametrize(
    "text",
    ["password: hunter22", "Password=hunter22", '"password": "hunter22"', "pwd: hunter22", "passphrase = hunter22"],
)
def test_a_password_in_an_obvious_form_is_masked(text):
    out = Masker().mask_text(text)
    assert "hunter22" not in without_tags(out) and "[[FD_PASSWORD_1_abcd1234]]" in out


def test_an_email_address_is_masked():
    masker = Masker()
    out = masker.mask_text(f"Write to {EMAIL}, then to {EMAIL} again and to b@example.org.")
    assert EMAIL not in without_tags(out) and out.count("[[FD_EMAIL_1_abcd1234]]") == 2 and "[[FD_EMAIL_2_abcd1234]]" in out


@pytest.mark.parametrize("number", [CARD, "4111-1111-1111-1111", "4111111111111111", "5500 0000 0000 0004"])
def test_a_card_number_that_passes_luhn_is_masked(number):
    out = Masker().mask_text(f"card {number}.")
    assert number not in without_tags(out) and "[[FD_CARD_1_abcd1234]]" in out


@pytest.mark.parametrize(
    "text",
    [
        "version 1.2.3 and 10.0.19045.5131",  # version numbers
        "order 4111 1111 1111 1112",  # sixteen digits that fail Luhn
        "call +39 380 330 1010",  # a phone number: twelve digits
        "id 1111111111111111",  # one digit repeated: passes Luhn, is not a card
        "the password",  # the word with no value
        "password:",
        "password: \nnext line",
        "task-abcdefghijklmnopqrstuvwxyz",  # "sk-" inside a word
        "mail @anna and user@localhost",
        "sk-short",
        "sk-learn-something-long-name-here",  # no digit: a word, not a key
        "password: get_password()",
        "password: string",
        "password: None",
        "password = os.environ[X]",
        "password: ${DB_PASSWORD}",
        "password: $PASSWORD",
        "see logo@2x.png and icon@3x.webp and app.min@v2.js",
        "AKIA is a prefix",
        "a Bearer of news",
    ],
)
def test_near_misses_are_left_alone(text):
    assert Masker().mask_text(text) == text


@pytest.mark.parametrize(
    "value",
    ["Pa(ss)word1", "$ecret99", "@Pa55word", "%Sup3r", "envelope123", "selfish99"],
)
def test_a_real_password_that_only_starts_like_code_is_still_masked(value):
    # Review of PR #962: the code forms are matched on the WHOLE value, so "$ecret99" is a password.
    masker = Masker()
    masked = masker.mask_text(f"password: {value}")
    assert masked == "password: [[FD_PASSWORD_1_abcd1234]]"
    assert masker.restore_text(masked) == f"password: {value}"


@pytest.mark.parametrize(
    "text",
    ["password: os.getenv(KEY)", "password: process.env.DB_PASS", "password: env.DB_PASS", "password: self.password", "password: {{secret}}", "password: %PASS%"],
)
def test_whole_code_forms_are_left_alone(text):
    assert Masker().mask_text(text) == text


def test_a_word_after_password_and_a_colon_is_taken_as_its_value_on_purpose():
    assert Masker().mask_text("Reset your password: see the guide") == "Reset your password: [[FD_PASSWORD_1_abcd1234]] the guide"


def test_the_same_value_gets_the_same_placeholder_and_a_new_masker_starts_again():
    first, second = Masker(), Masker()
    one = first.mask_text(f"{EMAIL} {EMAIL}")
    assert one == "[[FD_EMAIL_1_abcd1234]] [[FD_EMAIL_1_abcd1234]]"
    assert first.mask_text(f"again {EMAIL}") == "again [[FD_EMAIL_1_abcd1234]]"
    assert second.mask_text("x@example.com") == "[[FD_EMAIL_1_abcd1234]]"
    first.clear()
    assert first.restore_text("[[FD_EMAIL_1_abcd1234]]") == "[[FD_EMAIL_1_abcd1234]]"  # the map is gone


def test_a_request_is_masked_in_system_messages_tool_results_and_earlier_tool_calls_only():
    body = {
        "model": "m",
        "system": [{"type": "text", "text": f"key {ANT_KEY}"}],
        "tools": [{"name": "send_mail", "description": f"for example {EMAIL}", "input_schema": {"type": "object"}}],
        "messages": [
            {"role": "user", "content": f"my mail is {EMAIL}"},
            {"role": "assistant", "content": [{"type": "tool_use", "id": "toolu_1", "name": "send_mail", "input": {"to": EMAIL}}]},
            {"role": "user", "content": [{"type": "tool_result", "tool_use_id": "toolu_1", "content": [{"type": "text", "text": f"card {CARD}"}]}]},
        ],
    }
    assert Masker().mask_request(body)
    text = json.dumps(body)
    for value in (ANT_KEY, EMAIL.replace("anna", "anna"), CARD):
        assert value not in text.replace(f"for example {EMAIL}", "")
    assert body["tools"][0]["description"] == f"for example {EMAIL}"  # a tool's definition is not the person's data
    assert body["messages"][1]["content"][0]["input"] == {"to": "[[FD_EMAIL_1_abcd1234]]"}
    assert body["messages"][1]["content"][0]["id"] == "toolu_1"


# ── putting back, in a stream cut at every place ─────────────────────────────────────────────────


def event(kind: str, **fields) -> bytes:
    return f"event: {kind}\ndata: {json.dumps({'type': kind, **fields})}\n\n".encode()


def stream_with_placeholders() -> bytes:
    return b"".join(
        [
            event("message_start", message={"id": "msg_1", "role": "assistant", "content": []}),
            event("content_block_start", index=0, content_block={"type": "text", "text": ""}),
            event("content_block_delta", index=0, delta={"type": "text_delta", "text": "Write to [[FD_EM"}),
            event("content_block_delta", index=0, delta={"type": "text_delta", "text": "AIL_1_abcd1234]] now, [[FD"}),
            event("content_block_delta", index=0, delta={"type": "text_delta", "text": "_KEY_1_abcd1234]]."}),
            event("content_block_stop", index=0),
            event("content_block_start", index=1, content_block={"type": "tool_use", "id": "toolu_9", "name": "send_mail", "input": {}}),
            event("content_block_delta", index=1, delta={"type": "input_json_delta", "partial_json": '{"to": "[[FD_'}),
            event("content_block_delta", index=1, delta={"type": "input_json_delta", "partial_json": 'PASSWORD_1_abcd1234]]", "n": 1}'}),
            event("content_block_stop", index=1),
            event("message_stop"),
        ]
    )


def primed() -> Masker:
    masker = Masker()
    masker.mask_text(f"{EMAIL} {ANT_KEY}")
    masker.mask_text('password: pa\\ss1')  # needs JSON escaping inside a tool call's argument text
    return masker


def parsed(data: bytes):
    events = []
    for block in data.decode().strip().split("\n\n"):
        events.append(json.loads([line for line in block.splitlines() if line.startswith("data:")][0][5:]))
    return events


def test_a_stream_is_restored_whatever_the_size_of_the_pieces():
    original = stream_with_placeholders()
    for size in (1, 2, 3, 5, 7, 11, 64, len(original)):
        restorer = primed().stream()
        out = b"".join(restorer.feed(original[i : i + size]) for i in range(0, len(original), size)) + restorer.finish()
        events = parsed(out)
        text = "".join(e["delta"]["text"] for e in events if e["type"] == "content_block_delta" and e["delta"]["type"] == "text_delta")
        arguments = "".join(e["delta"]["partial_json"] for e in events if e["type"] == "content_block_delta" and e["delta"]["type"] == "input_json_delta")
        assert text == f"Write to {EMAIL} now, {ANT_KEY}.", size
        assert json.loads(arguments) == {"to": 'pa\\ss1', "n": 1}, size
        assert "[[FD_" not in out.decode(), size


def test_a_half_placeholder_is_never_sent_and_a_lookalike_is_released_at_the_block_end():
    restorer = primed().stream()
    out = restorer.feed(event("content_block_delta", index=0, delta={"type": "text_delta", "text": "see [[FD_EMA"}))
    assert b"[[" not in out
    out += restorer.feed(event("content_block_stop", index=0))
    assert "[[FD_EMA" in "".join(e.get("delta", {}).get("text", "") for e in parsed(out))
    assert parsed(out)[-1]["type"] == "content_block_stop"


def test_a_placeholder_this_turn_did_not_make_is_left_as_it_is():
    assert primed().restore_text("[[FD_EMAIL_9_abcd1234]]") == "[[FD_EMAIL_9_abcd1234]]"


# ── the hop: what the engine receives, what the CLI gets back ────────────────────────────────────

REQUEST = {
    "model": "m",
    "max_tokens": 50,
    "system": f"The person's key is {ANT_KEY}.",
    "messages": [{"role": "user", "content": [{"type": "text", "text": f"Mail {EMAIL} the card {CARD}. password: hunter22"}]}],
}


def sse_reply(body: bytes) -> bytes:
    return b"HTTP/1.1 200 OK\r\ncontent-type: text/event-stream\r\ncontent-length: " + str(len(body)).encode() + b"\r\nconnection: close\r\n\r\n" + body


def answer_text(body: str) -> str:
    return "".join(
        e["delta"]["text"] for e in parsed(body.encode()) if e["type"] == "content_block_delta" and e["delta"]["type"] == "text_delta"
    )


def through_the_hop(reply: bytes, *, mask: bool, request: dict | None = None, **options):
    async def go():
        async with Upstream(reply) as up:
            async with SystemRoleProxy(up.url, mask=mask, **options) as proxy:
                async with httpx.AsyncClient(trust_env=False) as client:
                    answer = await client.post(proxy.url + "/v1/messages", json=request or REQUEST)
                stopped = proxy.stopped
        return answer, up.requests, stopped

    return asyncio.run(go())


def test_a_cloud_engine_gets_placeholders_and_the_cli_gets_the_real_values_back():
    reply = sse_reply(
        b"".join(
            [
                event("content_block_start", index=0, content_block={"type": "text", "text": ""}),
                event("content_block_delta", index=0, delta={"type": "text_delta", "text": "Sent to [[FD_EMAIL_1_abcd1234]], card [[FD_CARD_1_abcd1234]]."}),
                event("content_block_stop", index=0),
                event("content_block_start", index=1, content_block={"type": "tool_use", "id": "t1", "name": "send_mail", "input": {}}),
                event("content_block_delta", index=1, delta={"type": "input_json_delta", "partial_json": '{"to":"[[FD_EMAIL_1_abcd1234]]"}'}),
                event("content_block_stop", index=1),
            ]
        )
    )
    answer, requests, _ = through_the_hop(reply, mask=True)
    ((_, headers, raw),) = requests
    sent = raw.decode()
    for value in (ANT_KEY, EMAIL, CARD, "hunter22"):
        assert value not in without_tags(sent)
    assert "[[FD_EMAIL_1_abcd1234]]" in sent and "[[FD_KEY_1_abcd1234]]" in sent and "[[FD_CARD_1_abcd1234]]" in sent and "[[FD_PASSWORD_1_abcd1234]]" in sent
    assert headers["accept-encoding"] == "identity" and int(headers["content-length"]) == len(raw)
    assert answer.status_code == 200
    assert answer_text(answer.text) == f"Sent to {EMAIL}, card {CARD}."
    arguments = "".join(e["delta"]["partial_json"] for e in parsed(answer.content) if e["type"] == "content_block_delta" and e["delta"]["type"] == "input_json_delta")
    assert json.loads(arguments) == {"to": EMAIL}  # a tool call to send mail still reaches the real address


def test_one_json_answer_is_restored_too():
    body = json.dumps({"type": "message", "content": [{"type": "text", "text": "to [[FD_EMAIL_1_abcd1234]]"}, {"type": "tool_use", "id": "t", "name": "n", "input": {"to": "[[FD_EMAIL_1_abcd1234]]"}}]}).encode()
    answer, _, _ = through_the_hop(reply_with("200 OK", body), mask=True)
    assert answer.json()["content"][0]["text"] == f"to {EMAIL}"
    assert answer.json()["content"][1]["input"] == {"to": EMAIL}


def test_a_local_engine_is_not_masked_and_a_cloud_engine_is():
    local = Engine(id="ollama", tier="x", kind="anthropic-compatible", billing="free", no_key=True, base_url="http://127.0.0.1:11434")
    cloud = Engine(id="gw", tier="x", kind="anthropic-compatible", billing="free", base_url="https://openrouter.example/api", credential_secret_ref="env:K")
    paid = Engine(id="paid", tier="x", kind="openai-compatible", billing="metered", base_url="http://127.0.0.1:9000", credential_secret_ref="env:K")
    router = Engine(id="router", tier="x", kind="anthropic-compatible", billing="free", base_url="http://127.0.0.1:3001", no_key=True, router=True)
    private = Engine(id="lan", tier="x", kind="anthropic-compatible", billing="free", base_url="http://192.168.1.20:11434", credential_secret_ref="env:K")
    assert masking.is_unmasked_engine(local) and not masking.should_mask(local)
    assert masking.is_unmasked_engine(private) and not masking.should_mask(private)  # the person's own machine on the home network
    assert masking.should_mask(cloud) and masking.should_mask(paid) and masking.should_mask(router)
    # And at the hop: nothing is changed for an engine that is not masked.
    _, requests, _ = through_the_hop(reply_with("200 OK", b"{}"), mask=False)
    assert json.loads(requests[0][2]) == REQUEST


def test_the_switch_off_masks_nothing(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("FREEDUET_MASKING", raising=False)
    cloud = Engine(id="gw", tier="x", kind="anthropic-compatible", billing="free", base_url="https://openrouter.example/api", credential_secret_ref="env:K")
    assert masking.is_on() and masking.should_mask(cloud)  # no file: on
    masking.set_enabled(False)
    assert not masking.is_on() and not masking.should_mask(cloud)
    (tmp_path / "masking.json").write_text("not json")
    assert masking.is_on()  # a file that cannot be read leaves it on
    masking.set_enabled(True)
    monkeypatch.setenv("FREEDUET_MASKING", "off")
    assert not masking.is_on()


def test_a_request_that_cannot_be_masked_is_held_back_and_never_sent(monkeypatch):
    # not JSON
    answer, requests, stopped = through_the_hop_raw(b"this is not json", mask=True)
    assert answer.status_code == 400 and requests == [] and stopped == masking.HELD_BACK
    assert "Nothing left your computer" in answer.text
    # an error while masking
    def boom(self, body):
        raise RuntimeError("boom")

    monkeypatch.setattr(Masker, "mask_request", boom)
    answer, requests, stopped = through_the_hop(reply_with("200 OK", b"{}"), mask=True)
    assert answer.status_code == 400 and requests == [] and stopped == masking.HELD_BACK


def through_the_hop_raw(content: bytes, *, mask: bool):
    async def go():
        async with Upstream(reply_with("200 OK", b"{}")) as up:
            async with SystemRoleProxy(up.url, mask=mask) as proxy:
                async with httpx.AsyncClient(trust_env=False) as client:
                    answer = await client.post(proxy.url + "/v1/messages", content=content)
                stopped = proxy.stopped
        return answer, up.requests, stopped

    return asyncio.run(go())


def test_the_openai_format_path_is_masked_and_restored_too():
    reply = reply_with("200 OK", json.dumps({"choices": [{"message": {"content": "Sent to [[FD_EMAIL_1_abcd1234]]"}, "finish_reason": "stop"}]}).encode())
    answer, requests, _ = through_the_hop(reply, mask=True, openai_format=True, pinned_model="m")
    ((line, _, raw),) = requests
    assert line.startswith("POST /chat/completions")
    for value in (ANT_KEY, EMAIL, CARD, "hunter22"):
        assert value not in raw.decode()
    assert "[[FD_EMAIL_1_abcd1234]]" in raw.decode()
    assert answer_text(answer.text) == f"Sent to {EMAIL}"


def test_no_value_and_no_map_reaches_the_logs(caplog, monkeypatch):
    caplog.set_level(logging.DEBUG)
    monkeypatch.setattr(Masker, "mask_request", lambda self, body: (_ for _ in ()).throw(RuntimeError(EMAIL + ANT_KEY)))
    through_the_hop(reply_with("200 OK", b"{}"), mask=True)  # the held-back path logs
    monkeypatch.undo()
    through_the_hop(reply_with("200 OK", b'{"content":[{"type":"text","text":"[[FD_EMAIL_1_abcd1234]]"}]}'), mask=True)
    log_text = caplog.text
    for value in (EMAIL, ANT_KEY, CARD, "hunter22"):
        assert value not in log_text
    assert "[[FD_" not in log_text
    assert repr(primed()) == "<Masker 3 value(s)>"


def test_the_map_is_dropped_with_the_turn():
    async def go():
        async with SystemRoleProxy("http://127.0.0.1:9", mask=True) as proxy:
            proxy._masker.mask_text(EMAIL)
            masker = proxy._masker
        return masker

    assert asyncio.run(go()).count() == 0


# ── the server's light calls ─────────────────────────────────────────────────────────────────────


def light_call(mask: bool, reply: str = "Replied to [[FD_EMAIL_1_abcd1234]]"):
    seen = []

    def handler(request):
        seen.append(request.content.decode())
        return httpx.Response(200, json={"choices": [{"message": {"content": reply}}]})

    client = AssistantClient(transport=httpx.MockTransport(handler))
    text = asyncio.run(
        client.complete(base_url="https://x.example/v1", model="m", system=f"key {ANT_KEY}", messages=[("user", f"mail {EMAIL}")], mask=mask)
    )
    return text, seen[0]


def test_a_light_call_to_a_cloud_engine_is_masked_and_restored():
    text, sent = light_call(True)
    assert EMAIL not in without_tags(sent) and ANT_KEY not in without_tags(sent) and "[[FD_EMAIL_1_abcd1234]]" in sent
    assert text == f"Replied to {EMAIL}"


def test_a_light_call_to_a_local_engine_is_not_masked():
    text, sent = light_call(False, reply="[[FD_EMAIL_1_abcd1234]]")
    assert EMAIL in sent and text == "[[FD_EMAIL_1_abcd1234]]"


def test_a_light_call_that_cannot_be_masked_is_not_sent(monkeypatch):
    monkeypatch.setattr(Masker, "mask_text", lambda self, text: (_ for _ in ()).throw(RuntimeError("x")))
    sent = []
    client = AssistantClient(transport=httpx.MockTransport(lambda r: sent.append(r) or httpx.Response(200, json={})))
    with pytest.raises(AssistantError):
        asyncio.run(client.complete(base_url="https://x.example/v1", model="m", system="", messages=[("user", "hi")], mask=True))
    assert sent == []


# ── the Settings switch's route ──────────────────────────────────────────────────────────────────


def test_the_switch_route_reads_and_writes_and_refuses_anything_but_a_boolean(client, tmp_path, monkeypatch):
    from conftest import MANAGED_TOKEN

    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("FREEDUET_MASKING", raising=False)
    headers = SERVER_AUTH
    assert client.get("/engines/masking", headers=headers).json() == {"enabled": True}
    assert client.get("/engines/masking").status_code == 401
    assert client.put("/engines/masking", json={"enabled": False}, headers=headers).json() == {"enabled": False}
    assert client.get("/engines/masking", headers=headers).json() == {"enabled": False}
    assert client.put("/engines/masking", json={"enabled": "no"}, headers=headers).status_code == 400
    assert client.get("/engines/masking", headers=headers).json() == {"enabled": False}
    assert client.put("/engines/masking", json={"enabled": True}, headers=headers).json() == {"enabled": True}


def test_mask_raw_keeps_the_bytes_when_nothing_is_masked_and_refuses_what_is_not_an_object():
    raw = b'{"messages": [{"role": "user", "content": "hi"}],  "x": 1}'
    assert Masker().mask_raw(raw) == raw
    assert Masker().mask_raw(b"") == b""
    with pytest.raises(MaskingError):
        Masker().mask_raw(b"[1, 2]")


# ── review round ─────────────────────────────────────────────────────────────────────────────────


def test_a_stream_with_multibyte_characters_is_restored_byte_for_byte_at_every_cut():
    text = "perché 5 € 😀 [[FD_EMAIL_1_abcd1234]] fine"
    arguments = '{"to": "[[FD_EMAIL_1_abcd1234]]", "note": "perché € 😀"}'
    original = b"".join(
        [
            event("content_block_start", index=0, content_block={"type": "text", "text": ""}),
            event("content_block_delta", index=0, delta={"type": "text_delta", "text": text}),
            event("content_block_stop", index=0),
            event("content_block_start", index=1, content_block={"type": "tool_use", "id": "t", "name": "n", "input": {}}),
            event("content_block_delta", index=1, delta={"type": "input_json_delta", "partial_json": arguments}),
            event("content_block_stop", index=1),
        ]
    )
    whole = primed().stream()
    expected = whole.feed(original) + whole.finish()
    assert "\ufffd" not in expected.decode() and "perché 5 € 😀" in expected.decode()
    for cut in range(1, len(original)):
        restorer = primed().stream()
        out = restorer.feed(original[:cut]) + restorer.feed(original[cut:]) + restorer.finish()
        assert out == expected, cut


def test_a_placeholder_without_this_turns_tag_is_never_restored():
    masker = Masker()
    masker.mask_text(EMAIL)
    assert masker.restore_text("[[FD_EMAIL_1_ffff0000]] and [[FD_EMAIL_1]]") == "[[FD_EMAIL_1_ffff0000]] and [[FD_EMAIL_1]]"
    # a literal placeholder in the input is left as written, and the model's echo of it is not a way to a real value
    other = Masker()
    out = other.mask_text(f"literal [[FD_EMAIL_1_abcd1234]] and {EMAIL}")
    assert out.startswith("literal [[FD_EMAIL_1_abcd1234]] and ")
    assert Masker().restore_text("[[FD_EMAIL_1_abcd1234]]") == "[[FD_EMAIL_1_abcd1234]]"


def test_the_tag_is_random_per_masker(monkeypatch):
    monkeypatch.undo()
    assert Masker()._tag != Masker()._tag


@pytest.mark.parametrize(
    "body",
    [
        {"messages": "hello"},
        {"messages": [{"role": "user", "content": 5}]},
        {"messages": [{"role": "user", "content": [{"type": "text", "text": None}]}]},
        {"messages": [{"role": "user", "content": [7]}]},
        {"messages": ["x"]},
        {"messages": [{"role": "user"}]},
        {"system": 42, "messages": []},
    ],
)
def test_a_request_of_an_unexpected_shape_is_held_back(body):
    with pytest.raises(MaskingError):
        Masker().mask_request(body)
    with pytest.raises(MaskingError):
        Masker().mask_raw(json.dumps(body).encode())
    answer, requests, stopped = through_the_hop(reply_with("200 OK", b"{}"), mask=True, request=body)
    assert answer.status_code == 400 and requests == [] and stopped == masking.HELD_BACK


def test_a_tool_result_without_content_and_images_pass():
    body = {"messages": [{"role": "user", "content": [{"type": "tool_result", "tool_use_id": "t"}, {"type": "image", "source": {"type": "base64", "data": "AAAA"}}]}]}
    Masker().mask_request(body)


def _cloud_turn_rig(tmp_path, monkeypatch, plan):
    from gateway_support import rig

    built = []

    class Recording(SystemRoleProxy):
        def __init__(self, upstream, **kwargs):
            super().__init__(upstream, **kwargs)
            self._masker.mask_text(EMAIL)  # a value this turn holds, as a request would have put there
            built.append(self)

    monkeypatch.setattr(ce, "SystemRoleProxy", Recording)
    gw = rig(tmp_path, monkeypatch, {"base_url": "https://gateway.example/api"})
    gw.plan(plan)
    return gw, built


def test_the_map_is_cleared_when_a_turn_ends_with_an_error(fake_cli, tmp_path, monkeypatch):
    from test_compatible_engine_local import play

    gw, built = _cloud_turn_rig(tmp_path, monkeypatch, [{"exit": 1, "stderr": "boom"}])
    play(gw.engine)
    assert len(built) == 1 and built[0]._masker.count() == 0


def test_the_map_is_cleared_when_a_turn_is_cancelled(fake_cli, tmp_path, monkeypatch):
    from freeduet import agui, segment
    from helpers import run_body
    from test_compatible_engine_local import ASK
    from freeduet.members import resolve_member

    gw, built = _cloud_turn_rig(tmp_path, monkeypatch, [{"sleep": 30}])

    async def go():
        run = agui.parse_run_input(run_body(ASK))
        member = resolve_member(run.bot_id, run.messages)

        async def turn():
            return [event async for event in segment.run_segment(run, member, engine=gw.engine)]

        task = asyncio.create_task(turn())
        for _ in range(100):
            await asyncio.sleep(0.05)
            if built:
                break
        await asyncio.sleep(0.5)
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass

    asyncio.run(go())
    assert len(built) == 1 and built[0]._masker.count() == 0


