"""D386 (phase 3b): the stored Claude plan sign-in reaches the member's `claude -p`, and only that.

Every key and token here is made at run time, never written as one literal (the secret scan). Nothing is answered by the real CLI.
"""

import asyncio
import json
import logging
import os
import subprocess
import sys
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from freeduet import claude_cli, claude_engine, connection_store
from freeduet.app import app
from gateway_support import decoys, rig
from helpers import MANAGED_TOKEN, post_run, run_body, standing
from test_compatible_engine_local import ASK, KEY_FREE, play

HEADERS = {"x-openbot-agent-token": MANAGED_TOKEN}


def plan_token() -> str:
    """Shaped like a plan token (the prefix is joined here, so no literal of it is in the file)."""
    return "sk-ant-" + "oat01-" + uuid.uuid4().hex + uuid.uuid4().hex


@pytest.fixture
def stored(tmp_path_factory, monkeypatch, fake_cli):
    """A stored sign-in in a data folder of this test's own. Returns the token."""
    data = tmp_path_factory.mktemp("connections-data")
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(data))
    monkeypatch.setenv("FREEDUET_CONNECTIONS_KEY", uuid.uuid4().hex + uuid.uuid4().hex)
    token = plan_token()
    connection_store.write("claude", token, None)
    expect_token(fake_cli.dir, token)
    return token


def expect_token(folder: Path, token: str) -> None:
    """The test's own expected value, for the fake CLI to compare with (it records booleans only). A plain file beside the
    fake's records, outside their `*.json` glob."""
    (folder / "expected_plan_token").write_text(token)


def ask(client, fake_cli, plan=None):
    fake_cli.plan(plan or [{"text": "Hi."}])
    return post_run(client, run_body([standing(), {"id": "u1", "role": "user", "content": "Hello"}]))


# ── rule 1: the token comes only from the store ──────────────────────────────────────────────────
def test_the_members_cli_gets_the_stored_token_and_the_bridge_does_not(client, fake_cli, stored):
    ask(client, fake_cli)
    seen = fake_cli.run(0)
    assert seen["plan_token_present"] and seen["plan_token_matches"]
    assert stored not in "".join(path.read_text() for path in fake_cli.dir.glob("*.json"))  # the fake's records hold booleans only
    assert seen["bridge_plan_token_present"] is False  # the mcp.json block blanks it, if the CLI merges its environment into the bridge's


def test_this_services_own_variable_is_still_refused_and_never_wins(client, fake_cli, monkeypatch):
    monkeypatch.setenv("CLAUDE_CODE_OAUTH_TOKEN", plan_token())
    ask(client, fake_cli)
    assert fake_cli.run(0)["plan_token_present"] is False
    assert "CLAUDE_CODE_OAUTH_TOKEN" not in claude_cli.child_env({"CLAUDE_CODE_OAUTH_TOKEN": "x", "PATH": "/bin"})


def test_a_service_variable_does_not_replace_the_stored_token(client, fake_cli, stored, monkeypatch):
    monkeypatch.setenv("CLAUDE_CODE_OAUTH_TOKEN", plan_token())
    ask(client, fake_cli)
    assert fake_cli.run(0)["plan_token_matches"] is True


def test_without_a_stored_sign_in_nothing_changes(client, fake_cli, monkeypatch, tmp_path):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path / "empty"))
    monkeypatch.setenv("FREEDUET_CONNECTIONS_KEY", uuid.uuid4().hex + uuid.uuid4().hex)
    ask(client, fake_cli)
    assert fake_cli.run(0)["plan_token_present"] is False
    assert connection_store.token_for_run("claude") is None


def test_no_key_means_no_token_and_no_error(client, fake_cli, stored, monkeypatch):
    monkeypatch.delenv("FREEDUET_CONNECTIONS_KEY")
    events = ask(client, fake_cli)[0]
    assert fake_cli.run(0)["plan_token_present"] is False
    assert events


# ── rule 2: never a compatible engine, never an Anthropic variable ───────────────────────────────
@pytest.mark.parametrize("entry", [KEY_FREE, None])
def test_a_compatible_engines_cli_never_gets_the_token(fake_cli, tmp_path, monkeypatch, stored, entry):
    decoys(monkeypatch)
    gw = rig(tmp_path, monkeypatch, entry)
    monkeypatch.setenv("FREEDUET_DATA_DIR", os.environ["FREEDUET_DATA_DIR"])
    gw.plan([{"text": "Done."}])
    play(gw.engine, ASK)
    (turn,) = gw.turns()
    assert "CLAUDE_CODE_OAUTH_TOKEN" not in turn["env"]
    assert stored not in json.dumps(turn)


def test_an_environment_with_a_base_url_or_a_key_is_never_given_the_token(stored):
    for name in ("ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"):
        env, token = claude_cli.with_plan_sign_in({"PATH": "/bin", name: "x"})
        assert token is None and "CLAUDE_CODE_OAUTH_TOKEN" not in env
    env, token = claude_cli.with_plan_sign_in({"PATH": "/bin"})
    assert token == stored and env["CLAUDE_CODE_OAUTH_TOKEN"] == stored


def test_a_second_engine_made_of_the_adapter_does_not_get_it(fake_cli, stored):
    assert claude_engine.ClaudeEngine(key="other")._own() is False
    assert claude_engine.ClaudeEngine()._own() is True
    assert "CLAUDE_CODE_OAUTH_TOKEN" not in claude_engine.ClaudeEngine().child_env()  # child_env itself stays strict


def test_the_servers_light_calls_use_the_same_sign_in(fake_cli, stored):
    fake_cli.plan([{"text": "A title."}])
    assert asyncio.run(claude_cli.run_text("Write a title.", "Plan the kitchen.")) == "A title."
    assert fake_cli.run(0)["plan_token_matches"] is True


# ── rule 3: the bridge ────────────────────────────────────────────────────────────────────────────
def test_the_mcp_config_blanks_the_name_for_the_bridge(tmp_path):
    path = claude_cli.write_mcp_config(tmp_path, 4321, "s")
    assert json.loads(path.read_text())["mcpServers"]["freeduet"]["env"]["CLAUDE_CODE_OAUTH_TOKEN"] == ""


def test_the_bridge_entry_point_drops_the_name_at_start(tmp_path):
    token = plan_token()
    code = (
        "import os, sys\n"
        "import freeduet.bridge.mcp_server as m\n"
        "m._main = lambda: None\n"
        "m.asyncio.run = lambda coroutine: coroutine\n"
        "m.main()\n"
        "sys.stdout.write(repr(os.environ.get('CLAUDE_CODE_OAUTH_TOKEN')))\n"
    )
    done = subprocess.run(
        [sys.executable, "-c", code], env={**os.environ, "CLAUDE_CODE_OAUTH_TOKEN": token, "PYTHONPATH": str(claude_cli.PACKAGE_ROOT)},
        capture_output=True, text=True, timeout=30,
    )
    assert done.stdout == "None" and token not in done.stderr


# ── rule 4: in no log, error or timing line ──────────────────────────────────────────────────────
def test_the_token_is_in_no_log_error_timing_line_or_answer(client, fake_cli, stored, caplog):
    caplog.set_level(logging.DEBUG)
    events, _ = ask(client, fake_cli, [{"stderr": f"fatal: env CLAUDE_CODE_OAUTH_TOKEN={stored}"}, {"exit": 1}])
    assert stored not in json.dumps(events)
    assert stored not in caplog.text
    assert any("engine" in record.getMessage() for record in caplog.records)  # the timing line was logged, without the token
    assert stored not in "\n".join(str(getattr(r, "args", "")) for r in caplog.records)


def test_a_text_call_that_echoes_the_token_does_not_show_it(fake_cli, stored):
    fake_cli.plan([{"stderr": f"boom {stored}"}, {"exit": 1}])
    with pytest.raises(claude_cli.TextCallFailed) as raised:
        asyncio.run(claude_cli.run_text("", "Hi"))
    assert stored not in str(raised.value)


# ── rule 5: the probe, expiry, a refusal ─────────────────────────────────────────────────────────
def test_the_probe_says_signed_in_when_a_sign_in_is_stored(fake_cli, stored):
    fake_cli.dir.joinpath("probe.json").write_text(json.dumps({"auth": {"fixture": "auth_status_signed_out.json"}}))
    assert asyncio.run(claude_cli.probe()).signed_in is True
    assert asyncio.run(claude_cli.probe(stored_sign_in=False)).signed_in is False  # the CLI's own answer, as before


def test_the_probe_is_unchanged_without_a_stored_sign_in(fake_cli, monkeypatch, tmp_path):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path / "none"))
    fake_cli.dir.joinpath("probe.json").write_text(json.dumps({"auth": {"fixture": "auth_status_signed_out.json"}}))
    assert asyncio.run(claude_cli.probe()).signed_in is False


def test_the_probe_does_not_hand_the_token_to_the_cli(fake_cli, stored):
    asyncio.run(claude_cli.probe())
    for record in fake_cli.dir.glob("probe-*.json"):
        assert json.loads(record.read_text())["plan_token_present"] is False


def test_an_expired_sign_in_is_not_used_and_reads_as_not_connected(client, fake_cli, stored):
    connection_store.write("claude", stored, 1)
    assert connection_store.status("claude")["connected"] is False
    ask(client, fake_cli)
    assert fake_cli.run(0)["plan_token_present"] is False
    assert connection_store.token_for_run("claude") is None


def test_a_sign_in_that_is_not_yet_expired_is_used(client, fake_cli, stored):
    future = 4_102_444_800_000
    connection_store.write("claude", stored, future)
    ask(client, fake_cli)
    assert fake_cli.run(0)["plan_token_matches"] is True
    assert connection_store.status("claude")["connected"] is True


def test_a_refused_sign_in_falls_back_to_the_clis_own_login_and_is_marked_once(client, fake_cli, stored):
    ask(client, fake_cli, [{"replay": "not_signed_in.jsonl"}, {"text": "Hi again."}])
    assert fake_cli.run(0)["plan_token_matches"] is True
    assert connection_store.status("claude")["connected"] is False  # status only
    assert connection_store.token_for_run("claude") is None
    post_run(client, run_body([standing(), {"id": "u2", "role": "user", "content": "Again"}], run_id="run-2"))
    assert fake_cli.run(1)["plan_token_present"] is False  # its own login: no loop
    connection_store.write("claude", stored, None)  # a new sign-in clears the mark
    assert connection_store.status("claude")["connected"] is True


def test_a_light_call_that_is_refused_marks_the_sign_in_too(fake_cli, stored):
    fake_cli.plan([{"replay": "not_signed_in.jsonl"}])
    with pytest.raises(claude_cli.TextCallFailed):
        asyncio.run(claude_cli.run_text("", "Hi"))
    assert connection_store.status("claude")["connected"] is False


def test_removing_the_sign_in_clears_the_mark(stored):
    connection_store.mark_needs_sign_in("claude")
    assert connection_store.remove("claude") is True
    assert not list(connection_store.connections_dir().glob("*.stale"))
