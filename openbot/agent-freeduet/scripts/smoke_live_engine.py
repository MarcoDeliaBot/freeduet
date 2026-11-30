"""D277. A live smoke test of Gemini Live as a member engine, through the real loopback hop. Run it INSIDE the agent container:

    docker compose exec agent-freeduet python scripts/smoke_live_engine.py [model]

(from the agent-freeduet folder; the model is ``gemini-3.8-live`` unless you give another tested Live id). It reads the key the Engines
page saved for the Google card through the panel's own reader, starts the same hop a turn uses (``SystemRoleProxy`` with the Live
route), and sends what the Claude Code CLI sends: an Anthropic Messages request with one tool (``get_time``, with ``$schema`` and
``additionalProperties`` in its schema), then, when a tool_use came back, a second request that returns the tool_result in the same
turn (the hop must send only a ``toolResponse`` on the same Live session), and a third request that does NOT match the history and so
opens a new session with the whole history.

It prints ONLY: HTTP statuses, the SSE event types in order, whether a tool_use came back, the timings, the tokens each step used
(Google's ``usageMetadata``), how many sessions were opened, and at most 80 characters of the model's text. Never the key, no audio.
Nothing is written to disk. It uses the Live free quota of the person's key (a few thousand tokens).
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import httpx  # noqa: E402

from freeduet import engine_panel as panel  # noqa: E402
from freeduet.engines import GEMINI_LIVE_MODELS  # noqa: E402
from freeduet.system_role_proxy import SystemRoleProxy  # noqa: E402
from smoke_openai_engine import SYSTEM, TOOL, post, summary  # noqa: E402


def step_line(label: str, step) -> None:
    print(
        f"{label}: {'new session' if step.new_session else 'same session'}, tokens prompt {step.prompt_tokens}, "
        f"answer {step.response_tokens}, total {step.total_tokens}, {step.seconds:.1f} s"
    )


async def main(model: str | None) -> int:
    try:
        provider, base, saved_model, key = panel._configured("google", None)
    except panel.PanelRefused as refusal:
        print(f"cannot start: {refusal.code}")
        return 2
    if not key:
        print("cannot start: no key saved for the Google card")
        return 2
    model = model or (saved_model if saved_model in GEMINI_LIVE_MODELS else "gemini-3.8-live")
    if model not in GEMINI_LIVE_MODELS:
        print("cannot start: this id is not one of the tested Live models")
        return 2
    print(f"provider {provider.id}, Live model {model}")
    first_request = {
        "model": "claude-x", "max_tokens": 200, "stream": True, "system": SYSTEM, "tools": [TOOL],
        "messages": [{"role": "user", "content": "What time is it in Rome?"}],
    }
    async with SystemRoleProxy(base, gemini_live_model=model, pinned_model=model) as hop:
        async with httpx.AsyncClient(trust_env=False, timeout=120) as client:
            status, events, took, _ = await post(client, hop.url, key, first_request)
            summary("step 1", status, events, took, key)
            uses = [d["content_block"] for n, d in events if n == "content_block_start" and d.get("content_block", {}).get("type") == "tool_use"]
            print(f"tool_use came back: {'yes' if uses else 'no'}")
            if not uses:
                print("step 2: not made (no tool call to answer)")
                return 1
            args = "".join(d["delta"].get("partial_json", "") for n, d in events if n == "content_block_delta" and d.get("delta", {}).get("type") == "input_json_delta")
            try:
                tool_input = json.loads(args or "{}")
            except ValueError:
                tool_input = {}
            history = [
                first_request["messages"][0],
                {"role": "assistant", "content": [{"type": "tool_use", "id": uses[0]["id"], "name": uses[0]["name"], "input": tool_input}]},
                {"role": "user", "content": [{"type": "tool_result", "tool_use_id": uses[0]["id"], "content": "2026-11-29T22:30:00+01:00"}]},
            ]
            status2, events2, took2, _ = await post(client, hop.url, key, {**first_request, "messages": history})
            summary("step 2", status2, events2, took2, key)
            said = any(n == "content_block_delta" and d.get("delta", {}).get("type") == "text_delta" and d["delta"].get("text") for n, d in events2)
            worked = status2 == 200 and said and any(n == "message_stop" for n, _ in events2)  # an answer with no words is not an answer
            print(f"step 2 (tool_result answered with text): {'yes' if worked else 'no'}")
            # A request that is not the earlier history plus the tool results: a new session with the whole history.
            changed = {**first_request, "messages": [{"role": "user", "content": "Say hello in one word."}]}
            status3, events3, took3, _ = await post(client, hop.url, key, changed)
            summary("step 3 (not the same history)", status3, events3, took3, key)
            for number, step in enumerate(hop._live.stats, 1):
                step_line(f"tokens of step {number}", step)
            print(f"Live sessions opened: {hop._live.opened}")
            return 0 if worked and status3 == 200 else 1


if __name__ == "__main__":
    if len(sys.argv) > 2:
        print("usage: python scripts/smoke_live_engine.py [model]")
        raise SystemExit(2)
    raise SystemExit(asyncio.run(main(sys.argv[1] if len(sys.argv) == 2 else None)))
