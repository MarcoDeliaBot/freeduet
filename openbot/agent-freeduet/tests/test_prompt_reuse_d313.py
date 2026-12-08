"""D313: two turns of one thread must start the same, byte for byte, upstream, or a local server reads the whole prompt again.

The CLI writes two things near the front of every request that change from one turn to the next: its first system block (an accounting
line with a fingerprint of the first user message) and the random working folder of the turn, inside its environment section (a
message with the role "system", which the bridge moves into the system text). Shapes measured with CLI 2.1.339 on 8 December 2026.
"""

from __future__ import annotations

import asyncio
import json
import os.path

import httpx

from freeduet import compatible_engine as ce, openai_bridge
from freeduet.system_role_proxy import SystemRoleProxy
from gateway_support import rig
from test_compatible_engine_local import ASK, KEY_FREE, play
from test_openai_format import CLI_HEADERS, TEXT, Upstream

MAIN = "You are Claude Code.\n" + "A long part of the CLI's own instructions. " * 200
MEMBER = "You are Wren, the writer. " * 40
HEAD = "<conversation>\n<user>\nScrivi un breve articolo sul caffe.\n</user>"


def environment(folder: str) -> dict:
    text = (
        f"# Environment\nYou have been invoked in the following environment: \n - Primary working directory: {folder}\n"
        " - Is a git repository: false\n - Platform: linux\n\nYou are powered by the model named Opus 5.5."
    )
    return {"role": "system", "content": [{"type": "text", "text": text}]}


def cli_request(folder: str, fingerprint: str, prompt: str) -> dict:
    """What the CLI sends for one turn: the system blocks, the user message, then the environment as a system-role message."""
    return {
        "model": "claude-x", "max_tokens": 1000, "stream": True,
        "system": [
            {"type": "text", "text": f"x-anthropic-billing-header: cc_version=2.1.339.{fingerprint}; cc_entrypoint=sdk-cli;"},
            {"type": "text", "text": MAIN},
            {"type": "text", "text": MEMBER},
        ],
        "messages": [{"role": "user", "content": [{"type": "text", "text": prompt}]}, environment(folder)],
        "tools": [{"name": "mcp__freeduet__send_mail", "description": "d", "input_schema": {"type": "object"}}],
    }


TURN_1 = cli_request("/tmp/freeduet-segment-aaaa1111/work", "e4c", HEAD + "\n\nReply to the last user message, as the assistant.")
TURN_2 = cli_request(
    "/tmp/freeduet-segment-bbbb2222/work", "4f5",
    HEAD + "\n\n<assistant>\nChe tono vuoi?\n</assistant>\n\n<user>\nScrivilo.\n</user>\n\nReply to the last user message, as the assistant.",
)


def common_prefix(a: str, b: str) -> int:
    return len(os.path.commonprefix([a, b]))


def system_of(payload: dict) -> str:
    return payload["messages"][0]["content"]


def test_the_billing_header_is_not_sent_upstream():
    payload = openai_bridge.to_openai(TURN_1)
    assert "x-anthropic-billing-header" not in json.dumps(payload) and "cc_version" not in json.dumps(payload)
    assert system_of(payload).startswith("You are Claude Code.")  # the rest of the system text is kept, in order
    assert MEMBER.strip() in system_of(payload)


def test_a_string_system_and_a_system_without_the_header_are_unchanged():
    assert system_of(openai_bridge.to_openai({"system": "plain", "messages": []})) == "plain"
    body = {"system": [{"type": "text", "text": "one"}, {"type": "text", "text": "two"}], "messages": []}
    assert system_of(openai_bridge.to_openai(body)) == "one\n\ntwo"


def test_two_turns_of_one_thread_share_the_whole_system_text_and_the_start_of_the_user_message():
    folders = {"/tmp/freeduet-segment-aaaa1111/work": "/work"}
    one = openai_bridge.to_openai(TURN_1, stable_paths=folders)
    two = openai_bridge.to_openai(TURN_2, stable_paths={"/tmp/freeduet-segment-bbbb2222/work": "/work"})
    assert system_of(one) == system_of(two)
    assert "freeduet-segment" not in system_of(one) and "Primary working directory: /work\n" in system_of(one)
    first, second = json.dumps(one["messages"], ensure_ascii=False), json.dumps(two["messages"], ensure_ascii=False)
    # The system message, then the user message of turn 1 up to the point where turn 2 goes on (the rest of the thread).
    shared = len(json.dumps([one["messages"][0]])) - 1 + len(', {"role": "user", "content": "') + len(json.dumps(HEAD)) - 2
    assert common_prefix(first, second) >= shared
    assert one["tools"] == two["tools"]


def test_what_the_cli_sends_differs_at_the_front_between_two_turns_which_is_the_cause_measured():
    """Evidence, not a fix: as the CLI sends them, the two turns part inside the first 100 characters (the fingerprint) and again at
    the folder, so a server that reuses only what starts the same re-reads everything after the first difference."""
    raw_one, raw_two = json.dumps(TURN_1["system"]), json.dumps(TURN_2["system"])
    assert common_prefix(raw_one, raw_two) < 100
    assert TURN_1["messages"][1] != TURN_2["messages"][1]


def test_cache_prompt_is_sent_only_when_asked():
    assert "cache_prompt" not in openai_bridge.to_openai(TURN_1)
    assert openai_bridge.to_openai(TURN_1, cache_prompt=True)["cache_prompt"] is True


def test_through_the_hop_two_requests_reach_the_upstream_with_the_same_start_and_a_local_server_is_asked_to_cache():
    async def go(**proxy):
        async with Upstream((200, TEXT), (200, TEXT)) as up:
            async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                for request, folder in ((TURN_1, "/tmp/freeduet-segment-aaaa1111/work"), (TURN_2, "/tmp/freeduet-segment-bbbb2222/work")):
                    async with SystemRoleProxy(up.url, openai_format=True, pinned_model="m", stable_paths={folder: "/work"}, **proxy) as hop:
                        await client.post(f"{hop.url}/v1/messages?beta=true", json=request, headers=CLI_HEADERS)
        return [body for _, _, body in up.requests]

    one, two = asyncio.run(go(cache_prompt=True))
    assert system_of(one) == system_of(two)
    assert one["cache_prompt"] is True and two["cache_prompt"] is True
    other = asyncio.run(go())[0]
    assert "cache_prompt" not in other


def test_the_engine_gives_the_hop_the_folder_of_the_turn_and_asks_a_local_server_to_cache(fake_cli, tmp_path, monkeypatch):
    seen: list[dict] = []

    class Spy(SystemRoleProxy):
        def __init__(self, upstream, **kwargs):
            seen.append({"upstream": upstream, **kwargs})
            super().__init__(upstream, **kwargs)

    monkeypatch.setattr(ce, "SystemRoleProxy", Spy)
    gw = rig(tmp_path, monkeypatch, {**KEY_FREE, "format": "openai", "model": "m", "base_url": "http://127.0.0.1:8080/v1"}, key=None)
    gw.plan([{"text": "Done."}])
    play(gw.engine)
    (call,) = seen
    assert call["cache_prompt"] is True
    assert list(call["stable_paths"].values()) == ["/work"] and all("/work" in key for key in call["stable_paths"])


def test_the_engine_does_not_send_cache_prompt_to_a_provider_in_the_cloud(fake_cli, tmp_path, monkeypatch):
    seen: list[dict] = []

    class Spy(SystemRoleProxy):
        def __init__(self, upstream, **kwargs):
            seen.append(kwargs)
            super().__init__(upstream, **kwargs)

    monkeypatch.setattr(ce, "SystemRoleProxy", Spy)
    gw = rig(tmp_path, monkeypatch, {"format": "openai", "model": "m", "base_url": "https://example.invalid/v1"})
    gw.plan([{"text": "Done."}])
    play(gw.engine)
    assert seen and seen[0]["cache_prompt"] is False
