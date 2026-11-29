"""D276. A live smoke test of one OpenAI-format provider card, as a member's turn would use it. Run it INSIDE the agent container:

    docker compose exec agent-freeduet python scripts/smoke_openai_engine.py <provider-id> [model]

(from the agent-freeduet folder; for example ``google gemini-3.1-flash-lite``). It reads the key the Engines page saved through the
panel's own reader, starts the same loopback hop a turn uses (``SystemRoleProxy`` with the translation), and sends what the Claude
Code CLI sends: an Anthropic Messages request with one tool (``get_time``, with a JSON schema like an MCP tool's, ``$schema`` and
``additionalProperties`` included), and then, when a tool call came back, a second request that returns the tool result in the same turn.

It prints ONLY: the HTTP status, the sequence of SSE event types, whether a tool_use came back, whether the second request worked, and
the timings. Never the key, never more than 80 characters of the model's text. Nothing is written to disk. It sends two small requests
to the provider's own address (the card's), and uses the provider's free quota, if any.
"""

from __future__ import annotations

import asyncio
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import httpx  # noqa: E402

from freeduet import engine_panel as panel  # noqa: E402
from freeduet.engines import is_google_ai_studio  # noqa: E402
from freeduet.system_role_proxy import SystemRoleProxy  # noqa: E402

TOOL = {
    "name": "get_time",
    "description": "Return the current time in a time zone.",
    "input_schema": {
        "$schema": "http://json-schema.org/draft-07/schema#",
        "type": "object",
        "properties": {"zone": {"type": "string", "description": "An IANA time zone, for example Europe/Rome."}},
        "required": ["zone"],
        "additionalProperties": False,
    },
}
SYSTEM = "You are a test. Always call the get_time tool first, with zone Europe/Rome, then answer in one short sentence."


def events_of(text: str) -> list[tuple[str, dict]]:
    out = []
    for block in text.split("\n\n"):
        lines = [line for line in block.split("\n") if line]
        if len(lines) >= 2 and lines[0].startswith("event: ") and lines[1].startswith("data: "):
            try:
                out.append((lines[0][7:], json.loads(lines[1][6:])))
            except ValueError:
                out.append((lines[0][7:], {}))
    return out


def sequence(events: list[tuple[str, dict]]) -> str:
    """The event names in order, a run of the same name shown once with its count."""
    runs: list[list] = []
    for name, _ in events:
        if runs and runs[-1][0] == name:
            runs[-1][1] += 1
        else:
            runs.append([name, 1])
    return " > ".join(name if count == 1 else f"{name}x{count}" for name, count in runs)


def scrub(text: str, key: str) -> str:
    return text.replace(key, "[key]") if key else text


async def post(client: httpx.AsyncClient, url: str, key: str, body: dict) -> tuple[int, list[tuple[str, dict]], float, str]:
    started = time.monotonic()
    response = await client.post(f"{url}/v1/messages?beta=true", json=body, headers={"authorization": f"Bearer {key}"})
    return response.status_code, events_of(response.text), time.monotonic() - started, scrub(response.text, key)


def summary(label: str, status: int, events: list[tuple[str, dict]], took: float, key: str) -> None:
    print(f"{label}: HTTP {status}, {took:.1f} s")
    print(f"{label}: events: {sequence(events) or '(none)'}")
    for name, data in events:
        if name == "error":
            error = data.get("error") if isinstance(data.get("error"), dict) else {}
            print(f"{label}: error event of type {str(error.get('type'))[:40]}")
            break
    text = "".join(d.get("delta", {}).get("text", "") for n, d in events if n == "content_block_delta")
    if text:
        print(f"{label}: text: {scrub(text, key)[:80]!r}")


async def main(provider_id: str, model: str | None) -> int:
    try:
        provider, base, saved_model, key = panel._configured(provider_id, None)
    except panel.PanelRefused as refusal:
        print(f"cannot start: {refusal.code}")
        return 2
    if not key:
        print("cannot start: no key saved for this card")
        return 2
    model = model or saved_model
    if not model:
        print("cannot start: no model (give one as the second argument, or choose it on the card)")
        return 2
    print(f"provider {provider.id}, model {model}")
    request = {
        "model": "claude-x", "max_tokens": 200, "stream": True, "system": SYSTEM, "tools": [TOOL],
        "messages": [{"role": "user", "content": "What time is it in Rome?"}],
    }
    async with SystemRoleProxy(
        base, openai_format=True, pinned_model=model, thought_signatures=is_google_ai_studio(base), read_seconds=60.0
    ) as hop:
        async with httpx.AsyncClient(trust_env=False, timeout=90) as client:
            status, events, took, _ = await post(client, hop.url, key, request)
            summary("first request", status, events, took, key)
            uses = [d["content_block"] for n, d in events if n == "content_block_start" and d.get("content_block", {}).get("type") == "tool_use"]
            print(f"tool_use came back: {'yes' if uses else 'no'}")
            if not uses:
                print("second request: not made (no tool call to answer)")
                return 1
            args = "".join(d["delta"].get("partial_json", "") for n, d in events if n == "content_block_delta" and d.get("delta", {}).get("type") == "input_json_delta")
            try:
                tool_input = json.loads(args or "{}")
            except ValueError:
                tool_input = {}
            follow = {
                **request,
                "messages": [
                    request["messages"][0],
                    {"role": "assistant", "content": [{"type": "tool_use", "id": uses[0]["id"], "name": uses[0]["name"], "input": tool_input}]},
                    {"role": "user", "content": [{"type": "tool_result", "tool_use_id": uses[0]["id"], "content": "2026-11-29T22:30:00+01:00"}]},
                ],
            }
            status2, events2, took2, _ = await post(client, hop.url, key, follow)
            summary("second request", status2, events2, took2, key)
            worked = status2 == 200 and any(n == "message_stop" for n, _ in events2)
            print(f"second request succeeded: {'yes' if worked else 'no'}")
            return 0 if worked else 1


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        print("usage: python scripts/smoke_openai_engine.py <provider-id> [model]")
        raise SystemExit(2)
    raise SystemExit(asyncio.run(main(sys.argv[1], sys.argv[2] if len(sys.argv) == 3 else None)))
