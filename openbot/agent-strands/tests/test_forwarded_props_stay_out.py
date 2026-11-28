"""Nothing a run's sender adds to its forwarded props changes the tools a Strands Bot holds.

OpenBot's server passes a run's forwarded props on to the Bot as the browser sent them, less its own
`openbot*` keys. `ag_ui_strands` reads `injectA2UITool` from them: it adds a `generate_a2ui` tool that
calls the Bot's model again, and, given a tool's name, takes that tool away from the run. The model
must be offered the same tools with that prop as without it.

Through the production endpoint, at the model, with a synthetic OpenAI-compatible provider.
"""

import asyncio
import importlib
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from threading import Thread
from uuid import uuid4

import httpx
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

TOKEN = "test-managed-token"
GRANTED = "web_lookup"
GRANT = {
    "name": GRANTED,
    "description": "Look something up",
    "parameters": {"type": "object", "properties": {"q": {"type": "string"}}},
}
USER = {"id": "user", "role": "user", "content": "Plan my week."}


@pytest.fixture
def provider():
    seen = []

    class Provider(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers["content-length"])))
            seen.append(body)
            base = {"id": "chat_probe", "object": "chat.completion.chunk", "created": 0, "model": body["model"]}
            chunks = [
                {**base, "choices": [{"index": 0, "delta": {"role": "assistant", "content": "ok"}, "finish_reason": None}]},
                {**base, "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}]},
            ]
            data = ("".join(f"data: {json.dumps(chunk)}\n\n" for chunk in chunks) + "data: [DONE]\n\n").encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Provider)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/v1", seen
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


def offered_to_the_model(monkeypatch, provider, props, thread):
    base_url, seen = provider
    seen.clear()
    for name, value in {
        "OPENAI_API_KEY": "synthetic-test-key",
        "OPENAI_BASE_URL": base_url,
        "BOT_PROVIDER": "openai",
        "BOT_MODEL": "gpt-4.1-mini",
        "MANAGED_AGENT_TOKEN": TOKEN,
        "OTEL_SDK_DISABLED": "true",
    }.items():
        monkeypatch.setenv(name, value)
    monkeypatch.delenv("OPENAI_API_BASE", raising=False)
    from src import main

    app = importlib.reload(main).app
    body = {
        "threadId": thread,
        "runId": f"{thread}-run",
        "state": {},
        "context": [],
        "forwardedProps": props,
        "messages": [USER],
        "tools": [GRANT],
    }

    async def run():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://harness"
        ) as client:
            response = await client.post("/", headers={"x-openbot-agent-token": TOKEN}, json=body)
        assert response.status_code == 200
        events = [json.loads(line[5:]) for line in response.text.splitlines() if line.startswith("data:")]
        assert any(event["type"] == "RUN_FINISHED" for event in events), events
        return events

    asyncio.run(asyncio.wait_for(run(), timeout=60))
    assert seen, "the model was never called"
    return sorted(
        tool.get("function", {}).get("name") or tool.get("name")
        for tool in seen[0].get("tools") or []
    )


@pytest.mark.parametrize("inject", [True, GRANTED])
def test_the_sender_cannot_add_or_take_away_a_tool(monkeypatch, provider, inject):
    # One thread per run: the adapter keeps a thread's state for the life of the process.
    plain = offered_to_the_model(monkeypatch, provider, {}, f"props-plain-{uuid4()}")
    added = offered_to_the_model(
        monkeypatch, provider, {"injectA2UITool": inject}, f"props-added-{uuid4()}"
    )

    assert GRANTED in plain
    assert added == plain
