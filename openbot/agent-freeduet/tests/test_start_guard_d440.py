"""D440. The CLI starts only when the final command and environment hold every lock. Each test takes the command the
service really builds, spoils one thing and asks `claude_cli.start` (the one way to start it) for the process: none is made."""

import asyncio
import json
import logging
import os
import sys

import pytest

from freeduet import agui, claude_cli, connection_store, segment, start_guard
from freeduet import compatible_engine as ce
from freeduet.members import resolve_member
from gateway_support import config_with, rig
from helpers import post_run, run_body

SECRET = "value-that-must-not-be-logged"


@pytest.fixture(autouse=True)
def the_gateway_key(monkeypatch):
    monkeypatch.setenv("FREEDUET_TEST_GATEWAY_KEY", "gateway-key-invented")


@pytest.fixture
def launches(monkeypatch):
    """Every process the service tries to create; nothing is really started."""
    seen: list[tuple] = []

    async def refused_by_the_test(*args, **kwargs):
        seen.append(args)
        raise FileNotFoundError("the test starts nothing")

    monkeypatch.setattr(asyncio, "create_subprocess_exec", refused_by_the_test)
    return seen


@pytest.fixture
def segment_dir(tmp_path):
    (tmp_path / "work").mkdir()
    return tmp_path


def member_command(directory, **kwargs):
    config = claude_cli.write_mcp_config(directory, 4321, "per-run-secret")
    return claude_cli.build_command("claude", config, "You are Iris.", directory, **kwargs)


def text_command(directory):
    return claude_cli.build_text_command("claude", "Write a title.", "haiku", directory, "low")


def gateway_env(directory, source=None, windows=None):
    """The environment a gateway's turn really starts with: the engine's own builder, the private folders, the loopback hop."""
    config = config_with()
    engine = ce.CompatibleEngine(config.engines["gw"], config)
    env = engine._environment(os.environ if source is None else source, "gateway-key-invented")
    env = ce._with_private_homes(env, directory, windows)
    env["ANTHROPIC_BASE_URL"] = "http://127.0.0.1:4321"
    ce._bypass_proxy(env, "127.0.0.1", windows)
    return env


def attempt(command, directory, env=None):
    """'started' when the start went through the check (the test then refuses to create it), else what was wrong."""
    try:
        asyncio.run(claude_cli.start(command, directory / "work", env))
    except start_guard.StartRefused as refused:
        return refused.what
    except FileNotFoundError:
        return "started"
    raise AssertionError("neither refused nor started")


def without(argv, option, values):
    at = argv.index(option)
    return argv[:at] + argv[at + 1 + values:]


def replaced(argv, option, value):
    out = list(argv)
    out[out.index(option) + 1] = value
    return out


MEMBER_LOCKS = [
    ("-p", 0), ("--output-format", 1), ("--no-session-persistence", 0), ("--tools", 1), ("--strict-mcp-config", 0),
    ("--disable-slash-commands", 0), ("--permission-mode", 1), ("--allowedTools", 1), ("--mcp-config", 1),
]


def test_the_commands_the_service_builds_pass(launches, segment_dir):
    assert attempt(member_command(segment_dir), segment_dir) == "started"
    assert attempt(member_command(segment_dir, pictures=True, replace_system=True), segment_dir) == "started"
    assert attempt(text_command(segment_dir), segment_dir) == "started"
    assert attempt(["claude", "--version"], segment_dir) == "started"
    assert attempt(["claude", "auth", "status"], segment_dir) == "started"
    assert attempt(member_command(segment_dir), segment_dir, gateway_env(segment_dir)) == "started"
    assert len(launches) == 6


@pytest.mark.parametrize("option,values", MEMBER_LOCKS)
def test_a_member_turn_without_one_lock_is_not_started(launches, segment_dir, option, values):
    what = attempt(without(member_command(segment_dir), option, values), segment_dir)
    assert what.startswith(option)
    assert launches == []


@pytest.mark.parametrize("option,values", MEMBER_LOCKS[:7])
def test_a_text_call_without_one_lock_is_not_started(launches, segment_dir, option, values):
    assert attempt(without(text_command(segment_dir), option, values), segment_dir).startswith(option)
    assert launches == []


@pytest.mark.parametrize("option,value", [
    ("--tools", "Bash"), ("--permission-mode", "bypassPermissions"), ("--allowedTools", "mcp__freeduet,Bash"),
    ("--output-format", "text"),
])
def test_a_lock_with_another_value_is_not_started(launches, segment_dir, option, value):
    assert attempt(replaced(member_command(segment_dir), option, value), segment_dir) == option
    assert launches == []


@pytest.mark.parametrize("extra", [
    ["--permission-mode", "bypassPermissions"], ["--tools", "default"], ["--dangerously-skip-permissions"],
    ["--allow-dangerously-skip-permissions"], ["--allowed-tools", "Bash"], ["--permission-mode=bypassPermissions"],
    ["--settings", "s.json"], ["--setting-sources", "user"], ["--continue"], ["--resume", "x"], ["--session-id", "x"],
    ["--add-dir", "/"], ["--plugin-dir", "p"], ["--mcp-config", "other.json"], ["Bash"], ["--", "x"],
    ["--system-prompt", "other"], ["--effort", "everything"], ["--model", "--bare"],
])
def test_nothing_can_be_added_after_the_locks(launches, segment_dir, extra):
    assert attempt([*member_command(segment_dir), *extra], segment_dir) != "started"
    assert launches == []


def test_an_extra_word_after_the_empty_tool_list_is_not_started(launches, segment_dir):
    argv = member_command(segment_dir)
    at = argv.index("--tools") + 2
    assert attempt([*argv[:at], "Bash", *argv[at:]], segment_dir) != "started"
    assert launches == []


@pytest.mark.parametrize("spoil", [
    lambda c: c["mcpServers"].update(other={"type": "stdio", "command": "x", "args": [], "env": {}}),
    lambda c: c["mcpServers"]["freeduet"].update(command="/tmp/other-python"),
    lambda c: c["mcpServers"]["freeduet"].update(args=["-m", "other"]),
    lambda c: c["mcpServers"]["freeduet"]["env"].update(PYTHONPATH="/tmp"),
    lambda c: c["mcpServers"]["freeduet"]["env"].update(ANTHROPIC_API_KEY=SECRET),
    lambda c: c["mcpServers"]["freeduet"]["env"].update(CLAUDE_CODE_OAUTH_TOKEN=SECRET),
])
def test_an_mcp_config_with_anything_but_the_bridge_is_not_started(launches, segment_dir, spoil):
    command = member_command(segment_dir)
    path = segment_dir / "mcp.json"
    config = json.loads(path.read_text(encoding="utf-8"))
    spoil(config)
    path.write_text(json.dumps(config), encoding="utf-8")
    assert attempt(command, segment_dir).startswith("--mcp-config")
    assert launches == []


@pytest.mark.parametrize("name", [
    "ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL", "CLAUDE_CODE_OAUTH_TOKEN", "MANAGED_AGENT_TOKEN", "AGENT_TOOL_TOKEN",
    "FREEDUET_LOCAL_KEY", "DATABASE_URL", "OPENAI_API_KEY", "NODE_OPTIONS", "PGPASSWORD", "AWS_ACCESS_KEY_ID", "AWS_REGION",
    "CLAUDE_CODE_USE_BEDROCK", "CLAUDE_CODE_USE_VERTEX", "BASH_ENV", "NODE_PATH", "LD_LIBRARY_PATH", "NODE_TLS_REJECT_UNAUTHORIZED",
    "A_NAME_NOBODY_KNOWS",
])
def test_a_credential_variable_stops_every_kind_of_start(launches, segment_dir, caplog, name):
    caplog.set_level(logging.ERROR)
    env = {**claude_cli.child_env(), name: SECRET}
    for command in (member_command(segment_dir), text_command(segment_dir), ["claude", "--version"]):
        assert attempt(command, segment_dir, env) != "started"
    assert launches == []
    assert name in caplog.text and SECRET not in caplog.text


@pytest.mark.parametrize("name", ["DISABLE_AUTOUPDATER", "CLAUDE_CODE_DISABLE_AUTO_MEMORY"])
def test_a_missing_fixed_variable_is_not_started(launches, segment_dir, name):
    env = claude_cli.child_env()
    del env[name]
    assert attempt(member_command(segment_dir), segment_dir, env) == f"the variable {name}"
    assert launches == []


def test_only_the_stored_plan_sign_in_may_ride(launches, segment_dir, monkeypatch):
    monkeypatch.setattr(connection_store, "token_for_run", lambda provider="claude": "stored-one")
    env = {**claude_cli.child_env(), "CLAUDE_CODE_OAUTH_TOKEN": "stored-one"}
    assert attempt(member_command(segment_dir), segment_dir, env) == "started"
    assert attempt(["claude", "auth", "status"], segment_dir, env) != "started"  # never a probe
    assert attempt(member_command(segment_dir), segment_dir, {**env, "CLAUDE_CODE_OAUTH_TOKEN": SECRET}) != "started"
    assert attempt(member_command(segment_dir), segment_dir, {**gateway_env(segment_dir), "CLAUDE_CODE_OAUTH_TOKEN": "stored-one"}) != "started"
    assert len(launches) == 1


@pytest.mark.parametrize("name,value", [
    ("ANTHROPIC_BASE_URL", "https://gateway.example"), ("ANTHROPIC_AUTH_TOKEN", None), ("ANTHROPIC_API_KEY", None),
    ("ANTHROPIC_API_KEY", SECRET), ("CLAUDE_CODE_MCP_ALLOWLIST_ENV", None), ("CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", None),
    ("HOME", "/"), ("HOME", None), ("CLAUDE_CONFIG_DIR", None), ("CLAUDE_CONFIG_DIR", "/"),
])
def test_a_gateway_turn_without_one_of_its_locks_is_not_started(launches, segment_dir, name, value):
    env = gateway_env(segment_dir)
    env.pop(name)
    if value is not None:
        env[name] = value
    assert attempt(member_command(segment_dir), segment_dir, env) != "started"
    assert launches == []


@pytest.mark.parametrize("kind", ["member", "gateway", "probe"])
def test_the_servers_key_never_reaches_the_cli(launches, segment_dir, kind):
    """D442: the key that opens agent-freeduet's routes. The builders do not pass it on, and the check refuses it."""
    key = "invented-server-key"
    assert "FREEDUET_LEARNING_KEY" not in claude_cli.child_env({"PATH": "/usr/bin", "FREEDUET_LEARNING_KEY": key})
    env = gateway_env(segment_dir) if kind == "gateway" else claude_cli.child_env()
    assert "FREEDUET_LEARNING_KEY" not in env
    env["FREEDUET_LEARNING_KEY"] = key
    command = ["claude", "--version"] if kind == "probe" else member_command(segment_dir)
    assert attempt(command, segment_dir, env) == "the variable FREEDUET_LEARNING_KEY"
    assert launches == []


def test_a_gateway_never_runs_a_text_call(launches, segment_dir):
    assert attempt(text_command(segment_dir), segment_dir, gateway_env(segment_dir)) != "started"


@pytest.mark.parametrize("name", [".hidden-settings", ".mcp.json", "CLAUDE.md", "CLAUDE.local.md"])
def test_settings_or_notes_in_the_working_folder_stop_the_start(launches, segment_dir, name):
    (segment_dir / "work" / name).write_text("x", encoding="utf-8")
    assert attempt(member_command(segment_dir), segment_dir).startswith("the working folder")
    assert launches == []


def test_a_check_that_cannot_be_made_refuses(launches, tmp_path):
    with pytest.raises(start_guard.StartRefused):
        asyncio.run(claude_cli.start(["claude", "--version"], tmp_path / "no-such-folder"))
    assert launches == []


def test_the_person_gets_a_plain_message_and_the_log_names_the_option(client, fake_cli, monkeypatch, caplog):
    caplog.set_level(logging.ERROR)
    real = claude_cli.build_command
    monkeypatch.setattr(claude_cli, "build_command", lambda *a, **k: [*real(*a, **k), "--dangerously-skip-permissions"])
    events, _ = post_run(client, run_body([{"id": "u1", "role": "user", "content": "Hello"}]))
    errors = [event for event in events if event["type"] == "RUN_ERROR"]
    assert [event["message"] for event in errors] == [start_guard.REFUSED_MESSAGE]
    assert "--dangerously-skip-permissions" in caplog.text
    assert not list(fake_cli.dir.glob("run-*"))


def test_a_server_text_call_is_refused_in_plain_words(launches, monkeypatch):
    monkeypatch.setattr(claude_cli, "FIXED_ENV", {"DISABLE_AUTOUPDATER": "1"})
    with pytest.raises(claude_cli.TextCallFailed) as raised:
        asyncio.run(claude_cli.run_text("system", "prompt"))
    assert str(raised.value) == start_guard.REFUSED_MESSAGE
    assert launches == []


@pytest.mark.parametrize("windows", [False, True])
def test_the_check_knows_every_variable_the_builders_let_through(windows):
    """Two lists, written apart. A variable added to a builder and not to the check would stop the start in a person's chat:
    this names it first."""
    passed = set(claude_cli._POSIX_ENV) | set(claude_cli._WINDOWS_ENV if windows else ()) | set(claude_cli.FIXED_ENV)
    gateway = passed | set(ce.GATEWAY_ENV) | set(ce.PATIENCE_VARIABLES) | set(ce.MODEL_VARIABLES) | {
        "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_API_KEY", "HOME", "CLAUDE_CONFIG_DIR",
    } | set(ce._WINDOWS_PROFILE_FOLDERS if windows else ())
    fold = str.upper if windows else str
    own = start_guard._ALLOWED | (start_guard._ALLOWED_WINDOWS if windows else set())
    for built, allowed in ((passed, own), (gateway, own | start_guard._GATEWAY_NAMES)):
        missing = sorted({fold(name) for name in built} - {fold(name) for name in allowed})
        assert missing == [], f"start_guard does not know: {', '.join(missing)}"


def windows_service_env(monkeypatch) -> dict[str, str]:
    """This process as a Windows service would see it: the platform, the builders' Windows names, and a value for each."""
    names = claude_cli._POSIX_ENV + claude_cli._WINDOWS_ENV
    monkeypatch.setattr(sys, "platform", "win32")
    monkeypatch.setattr(claude_cli, "PASSED_ENV", names)
    monkeypatch.setattr(ce, "PASSED_ENV", tuple(name for name in names if name not in {"HOME", "CLAUDE_CONFIG_DIR"}))
    return {name: "value" for name in names}


def test_the_real_environments_pass_on_a_simulated_windows(monkeypatch, segment_dir):
    command = member_command(segment_dir)
    source = windows_service_env(monkeypatch)
    start_guard.check(command, segment_dir / "work", claude_cli.child_env(source))
    env = gateway_env(segment_dir, source, windows=True)
    assert "HOMEDRIVE" not in env and "USERPROFILE" in env
    start_guard.check(command, segment_dir / "work", env)
    with pytest.raises(start_guard.StartRefused):
        start_guard.check(command, segment_dir / "work", {**env, "HOMEDRIVE": "C:"})


def test_a_gateway_turn_that_is_refused_ends_in_the_plain_message(fake_cli, tmp_path, monkeypatch):
    gw = rig(tmp_path, monkeypatch)
    real = claude_cli.build_command
    monkeypatch.setattr(claude_cli, "build_command", lambda *a, **k: [*real(*a, **k), "--dangerously-skip-permissions"])

    async def go():
        run = agui.parse_run_input(run_body([{"id": "u1", "role": "user", "content": "Hello"}]))
        member = resolve_member(run.bot_id, run.messages)
        return [event async for event in segment.run_segment(run, member, engine=gw.engine)]

    events = asyncio.run(go())
    assert [e["message"] for e in events if e["type"] == "RUN_ERROR"] == [start_guard.REFUSED_MESSAGE]
    assert gw.starts() == []


def test_only_one_place_creates_the_cli_process():
    """Every start goes through `claude_cli.start`, so through the check: no other module makes a subprocess of its own
    (proc_tree.py runs `taskkill`, to stop one)."""
    package = start_guard.Path(claude_cli.__file__).parent
    found = sorted(
        path.name for path in package.rglob("*.py")
        if any(word in path.read_text(encoding="utf-8") for word in ("create_subprocess", "subprocess.Popen", "os.exec", "os.posix_spawn", "os.system("))
    )
    assert found == ["claude_cli.py"]
    source = (package / "claude_cli.py").read_text(encoding="utf-8")
    assert source.count("create_subprocess_exec(") == 1 and source.count("_spawn(") == 2
