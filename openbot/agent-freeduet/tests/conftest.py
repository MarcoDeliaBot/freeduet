"""Shared fixtures: an invented team, the fake CLI, a fake OpenBot callback route.

Nothing here is real: tokens, ids and prompts are invented, and no CLI configuration or
credential folder is ever read.
"""

import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from freeduet import segment
from freeduet.app import app
from helpers import MANAGED_TOKEN, TOOL_TOKEN
from wrapper_support import WINDOWS, rewrite, write_wrapper

TESTS = Path(__file__).parent

# D287. On 2 December 2026 the maintainer opened the paid-gateway switch (`engines.PAID_GATEWAYS_OPEN`) and the cost kinds were listed.
# The tests written before that day pin the MECHANICS of the closed gate (what a refused paid engine says, how the ledger holds an
# engine) and open the gate for themselves where they need it. So that they keep pinning exactly that, they run against the closed
# gate of the earlier releases, unless a file is named in OPEN_GATE_FILES (the D287 tests: the real, open gate). `REAL_GATE` is what
# the code says, read before any test changed it, for the tests that pin the release as it is.
from freeduet import engines as _engines  # noqa: E402

REAL_GATE = (_engines.PAID_GATEWAYS_OPEN, dict(_engines.COST_REPORTING_KINDS))
OPEN_GATE_FILES = frozenset({"test_paid_credits_d287.py", "test_price_table_d287.py", "test_usage_meter_d287.py", "test_paid_card_d287.py"})


@pytest.fixture(autouse=True)
def _the_gate_of_the_earlier_releases(request, monkeypatch):
    if request.node.path.name in OPEN_GATE_FILES:
        return
    from types import MappingProxyType

    monkeypatch.setattr(_engines, "PAID_GATEWAYS_OPEN", False)
    monkeypatch.setattr(_engines, "COST_REPORTING_KINDS", MappingProxyType({}))

AGENTS_YAML = """\
agents:
  - id: freeduet
    name: Iris
    type: ${FREEDUET_MEMBER_TYPE:-remote-ag-ui}
    endpoint: ${MANAGED_AGENT_AG_UI_URL:-}
    system_prompt: >-
      You are Iris, Chief of Staff of the test team.
  - id: chef
    name: Basil
    type: ${FREEDUET_MEMBER_TYPE:-remote-ag-ui}
    endpoint: ${MANAGED_AGENT_AG_UI_URL:-}
    system_prompt: You are Basil, the test chef.
"""


@pytest.fixture(autouse=True)
def _a_stand_in_cli_is_a_program_on_windows(monkeypatch):
    """D293. See wrapper_support.py: on Windows a stand-in `claude` is started as `python fake_claude.py`."""
    if not WINDOWS:
        return
    import asyncio

    real = asyncio.create_subprocess_exec

    async def shimmed(*args, **kwargs):
        args, kwargs = rewrite(args, kwargs)
        process = await real(*args, **kwargs)
        wait = process.wait  # DEBUG(D293), removed before the pull request is final

        async def waited():
            code = await wait()
            print(f"DEBUG wait -> {code} pid {process.pid}", file=sys.stderr)
            return code

        process.wait = waited
        return process

    monkeypatch.setattr(asyncio, "create_subprocess_exec", shimmed)


@pytest.fixture
def fake_cli(tmp_path, monkeypatch):
    """The fake CLI behind CLAUDE_BIN. `fake_cli.plan([...], [...])` sets one plan per run;
    `fake_cli.run(n)` reads what run n saw."""
    state = tmp_path / "fake-cli"
    state.mkdir()
    # A wrapper, so the fake learns where its plans are without this service passing it any
    # environment the real CLI would not get.
    wrapper = write_wrapper(tmp_path / "claude", TESTS / "fake_claude.py", {"FAKE_CLAUDE_DIR": str(state)})
    agents = tmp_path / "agents.yaml"
    agents.write_text(AGENTS_YAML)
    data = tmp_path / "data"  # checkpoints, the team log and lessons
    data.mkdir()
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(data))
    monkeypatch.setenv("CLAUDE_BIN", str(wrapper))
    monkeypatch.setenv("FREEDUET_AGENTS_FILE", str(agents))
    monkeypatch.setenv("MANAGED_AGENT_TOKEN", MANAGED_TOKEN)
    monkeypatch.setenv("AGENT_TOOL_TOKEN", TOOL_TOKEN)
    # Passed through to the CLI by name only; nothing in this service opens it.
    monkeypatch.setenv("CLAUDE_CONFIG_DIR", str(tmp_path / "cli-config-never-opened"))
    monkeypatch.setattr(segment, "SETTLE_SECONDS", 0.1)

    class Fake:
        dir = state
        agents_file = agents
        data_dir = data

        def plan(self, *plans):
            (state / "plans.json").write_text(json.dumps(list(plans)))

        def followups(self, *plans):
            """One plan per report-guard follow-up (fake_claude.py)."""
            (state / "followups.json").write_text(json.dumps(list(plans)))

        def run(self, index=0) -> dict:
            return json.loads((state / f"run-{index}.json").read_text(encoding="utf-8"))

        def followup(self, index=0) -> dict:
            return json.loads((state / f"followup-{index}.json").read_text(encoding="utf-8"))

        def followup_count(self) -> int:
            counter = state / "followup-count"
            return int(counter.read_text(encoding="utf-8")) if counter.exists() else 0

    return Fake()


@pytest.fixture
def client(fake_cli):
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def callback_server(monkeypatch):
    """A stand-in for OpenBot's POST /api/agent-tools/call that records what it was sent."""
    seen: list[dict] = []

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers["content-length"])))
            seen.append({"path": self.path, "headers": {k.lower(): v for k, v in self.headers.items()}, "body": body})
            answer = json.dumps({"text": f"Otto has it: {body['args'].get('message', '')}", "isError": False}).encode()
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(answer)))
            self.end_headers()
            self.wfile.write(answer)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    monkeypatch.setenv("OPENBOT_TOOL_URL", f"http://127.0.0.1:{server.server_address[1]}/api/agent-tools/call")
    yield seen
    server.shutdown()
