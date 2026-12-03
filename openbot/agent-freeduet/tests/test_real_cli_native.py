"""D293: the REAL Claude Code CLI, started with FreeDuet's own lock-down, with NO login.

Skipped unless `FREEDUET_REAL_CLAUDE_BIN` names a `claude` program: the Windows job of
`.github/windows` installs one and sets it. It holds no credential and needs none: the CLI is started
with an empty config folder of its own (`CLAUDE_CONFIG_DIR`) and the service's allowlisted environment, so
the only thing it can do is refuse. What it proves, and what it cannot:

- it starts with the exact lock-down flags, and `claude --version` / `claude auth status` answer;
- with no login it ends the run with an error that FreeDuet's own classifier reads as "sign in" (the
  RUN_ERROR the app turns into the Connect-your-AI card), and it does not hang;
- when the CLI prints its `init` line before it refuses, the tools in it are only the freeduet bridge's,
  never a built-in one (`--tools ""`). If it refuses before any `init`, the list is not observable without
  a login: the test says so (a skip, not a pass) and the check is left to a live run with a login.

Every line the CLI printed is shown in the test output (it holds no account data: there is no account).
"""

import asyncio
import os
import tempfile
from pathlib import Path

import pytest

from freeduet import claude_cli
from freeduet.stream_json import StreamParser

BIN = os.environ.get("FREEDUET_REAL_CLAUDE_BIN", "")

pytestmark = pytest.mark.skipif(not BIN, reason="FREEDUET_REAL_CLAUDE_BIN names no claude program")

PROMPT = "Say hello."


@pytest.fixture
def empty_login(monkeypatch):
    """A config folder with nothing in it, and no key of any kind in the environment."""
    with tempfile.TemporaryDirectory(prefix="freeduet-nologin-") as folder:
        for name in list(os.environ):
            if name.startswith("ANTHROPIC_") or name in {"CLAUDE_CODE_OAUTH_TOKEN"}:
                monkeypatch.delenv(name, raising=False)
        monkeypatch.setenv("CLAUDE_CONFIG_DIR", folder)
        monkeypatch.setenv("CLAUDE_BIN", BIN)
        yield folder


async def _run_lockdown(tmp: Path, env: dict[str, str], system: str = "You are a test member."):
    config = claude_cli.write_mcp_config(tmp, 9, "no-secret")
    command = claude_cli.build_command(BIN, config, system, tmp)
    process = await claude_cli.start(command, tmp, env)
    try:
        out, err = await asyncio.wait_for(process.communicate(PROMPT.encode("utf-8")), 120)
    finally:
        await claude_cli.stop(process)
    return command, process.returncode, out, err


def _parse(out: bytes) -> StreamParser:
    parser = StreamParser()
    for line in out.splitlines():
        parser.feed(line)
    return parser


def _show(label: str, command, code, out: bytes, err: bytes) -> None:
    print(f"--- {label}: exit {code}")
    print("command:", [arg if len(arg) < 80 else arg[:80] + "..." for arg in command])
    print("stdout:", out.decode("utf-8", "replace")[:3000])
    print("stderr:", err.decode("utf-8", "replace")[:1500])


def test_the_probe_starts_the_cli_and_finds_no_login(empty_login):
    result = asyncio.run(claude_cli.probe(timeout=60))
    print("probe:", result)
    assert result.installed is True
    assert result.version
    assert result.signed_in is not True  # False, or None where `auth status` says nothing; never signed in


def test_the_lockdown_run_refuses_cleanly_without_a_login(empty_login, tmp_path):
    env = claude_cli.child_env()
    assert "ANTHROPIC_API_KEY" not in env and env["CLAUDE_CONFIG_DIR"] == empty_login
    command, code, out, err = asyncio.run(_run_lockdown(tmp_path, env))
    _show("lock-down, no login", command, code, out, err)
    assert "--tools" in command and command[command.index("--tools") + 1] == ""
    parser = _parse(out)
    event = claude_cli.failure_event(parser, err.decode("utf-8", "replace"), code)
    assert event is not None, "a run with no login did not fail"
    assert event["type"] == "RUN_ERROR"
    assert event.get("code") == claude_cli.AUTH_REQUIRED, event
    assert event["message"] == claude_cli.SIGN_IN_MESSAGE
    assert code != 0


def test_no_built_in_tool_is_offered(empty_login, tmp_path):
    command, code, out, err = asyncio.run(_run_lockdown(tmp_path, claude_cli.child_env()))
    parser = _parse(out)
    if not parser.init_seen:
        pytest.skip("the CLI refused before its init line, so its tool list is not observable without a login")
    print("init tools:", parser.init_tools, "mcp:", parser.mcp_servers)
    built_in = [name for name in parser.init_tools if not name.startswith(f"mcp__{claude_cli.SERVER_NAME}")]
    assert built_in == [], f"built-in tools offered under --tools '': {built_in}"


def test_the_run_still_refuses_with_no_git_in_the_path(empty_login, tmp_path):
    """Git for Windows is optional for the CLI. The hosted runner has it, so this takes every Git folder out of
    the PATH the CLI is given (an approximation of a PC without it: the CLI may also look in the usual folders)."""
    env = claude_cli.child_env()
    parts = [part for part in env.get("PATH", "").split(os.pathsep) if "git" not in part.lower()]
    env["PATH"] = os.pathsep.join(parts)
    env.pop("CLAUDE_CODE_GIT_BASH_PATH", None)
    command, code, out, err = asyncio.run(_run_lockdown(tmp_path, env))
    _show("lock-down, no login, no git in PATH", command, code, out, err)
    event = claude_cli.failure_event(_parse(out), err.decode("utf-8", "replace"), code)
    assert event is not None and event.get("code") == claude_cli.AUTH_REQUIRED, event


def test_a_member_text_past_the_inline_limit_goes_through_a_file_and_the_cli_still_starts(empty_login, tmp_path):
    """Past MAX_INLINE_SYSTEM_BYTES (12,000 on Windows, where a whole command line may not exceed 32,767 characters) the
    text goes in a file. The CLI must accept that flag in the same lock-down."""
    system = "You are a test member. " + ("A line with \"quotes\" and a backslash \\ in it.\n" * 400)
    assert len(system.encode("utf-8")) > claude_cli.MAX_INLINE_SYSTEM_BYTES
    command, code, out, err = asyncio.run(_run_lockdown(tmp_path, claude_cli.child_env(), system))
    _show("lock-down, long member text", command, code, out, err)
    assert "--append-system-prompt-file" in command and "--append-system-prompt" not in command
    event = claude_cli.failure_event(_parse(out), err.decode("utf-8", "replace"), code)
    assert event is not None and event.get("code") == claude_cli.AUTH_REQUIRED, event
