"""D293: the Windows-native changes of the service. The helpers are tested on every platform (with the
platform named, where the code asks for it); the two real process trees run on Linux and on Windows."""

import asyncio
import json
import os
import subprocess
import sys
import time
from contextlib import suppress

import pytest

from freeduet import claude_cli, proc_tree
from freeduet.bridge import ipc, mcp_server
from wrapper_support import alive

WINDOWS = sys.platform == "win32"

WINDOWS_NAMES_THE_PROGRAMS_NEED = {"SystemRoot", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "TEMP", "PATHEXT", "COMSPEC"}


# ---- the group of a child ----


def test_on_linux_the_child_still_gets_a_session_of_its_own():
    assert proc_tree.new_group_kwargs("linux") == {"start_new_session": True}
    assert proc_tree.new_group_kwargs("darwin") == {"start_new_session": True}


def test_on_windows_the_child_gets_a_process_group_and_no_console_window():
    kwargs = proc_tree.new_group_kwargs("win32")
    assert kwargs == {"creationflags": 0x00000200 | 0x08000000}
    assert "start_new_session" not in kwargs


def test_taskkill_kills_the_tree_by_pid_from_the_system_folder():
    command = proc_tree.taskkill_command(1234, "C:\\Windows")
    assert command[1:] == ["/PID", "1234", "/T", "/F"]
    assert command[0].startswith("C:\\Windows") and command[0].endswith("taskkill.exe")
    assert proc_tree.taskkill_command(7, "")[0] == "taskkill"
    with pytest.raises(ValueError):
        proc_tree.taskkill_command("1; calc")  # a pid is a number, never text


def test_adopt_does_nothing_off_windows():
    class Process:
        pid = 1

    proc_tree.adopt(Process(), "linux")
    assert proc_tree._JOBS == {}


@pytest.mark.skipif(WINDOWS, reason="signal.SIGKILL does not exist on Windows, where this branch is never taken")
def test_off_windows_the_stop_is_the_process_group_kill(monkeypatch):
    calls = []
    monkeypatch.setattr(os, "killpg", lambda pid, sig: calls.append((pid, sig)), raising=False)

    class Process:
        pid = 4321

    asyncio.run(proc_tree.kill_tree(Process(), "linux"))
    import signal

    assert calls == [(4321, signal.SIGKILL)]


def test_on_windows_without_a_job_the_stop_falls_back_to_taskkill(monkeypatch):
    seen = []

    def run(command, **kwargs):
        seen.append((command, kwargs))
        return subprocess.CompletedProcess(command, 0)

    monkeypatch.setattr(subprocess, "run", run)
    monkeypatch.setenv("SystemRoot", "C:\\Windows")

    class Process:
        pid = 99

    asyncio.run(proc_tree.kill_tree(Process(), "win32"))
    assert len(seen) == 1
    assert seen[0][0][1:] == ["/PID", "99", "/T", "/F"]
    assert seen[0][1]["timeout"] == 10


# ---- the environment of the CLI ----


def test_the_windows_names_are_listed_and_none_of_them_is_a_key_or_a_token():
    names = set(claude_cli._WINDOWS_ENV)
    assert WINDOWS_NAMES_THE_PROGRAMS_NEED <= names
    assert not [name for name in names if claude_cli._key_or_token(name)]
    assert not names & set(claude_cli._POSIX_ENV)


def test_off_windows_the_allowlist_is_exactly_what_it_was():
    if WINDOWS:
        pytest.skip("this one pins the Linux and macOS tuple")
    assert claude_cli.PASSED_ENV == claude_cli._POSIX_ENV
    assert not set(claude_cli.PASSED_ENV) & set(claude_cli._WINDOWS_ENV)
    assert claude_cli._BRIDGE_EXTRA_ENV == {}


def test_with_the_windows_names_added_a_key_still_never_passes(monkeypatch):
    monkeypatch.setattr(claude_cli, "PASSED_ENV", claude_cli._POSIX_ENV + claude_cli._WINDOWS_ENV)
    source = {
        "SystemRoot": "C:\\Windows", "USERPROFILE": "C:\\Users\\someone", "APPDATA": "C:\\a", "LOCALAPPDATA": "C:\\l",
        "TEMP": "C:\\t", "PATHEXT": ".EXE", "COMSPEC": "C:\\cmd.exe", "PATH": "C:\\bin",
        "ANTHROPIC_API_KEY": "x", "ANTHROPIC_AUTH_TOKEN": "x", "CLAUDE_CODE_OAUTH_TOKEN": "x",
        "MANAGED_AGENT_TOKEN": "x", "AGENT_TOOL_TOKEN": "x", "FREEDUET_LOCAL_KEY": "x", "OPENAI_API_KEY": "x", "COMPUTERNAME": "box",
    }
    env = claude_cli.child_env(source)
    assert WINDOWS_NAMES_THE_PROGRAMS_NEED <= set(env)
    assert not [name for name in env if name.startswith("ANTHROPIC_") or name.endswith("_TOKEN") or name.endswith("_KEY")]
    assert "COMPUTERNAME" not in env and "OPENAI_API_KEY" not in env
    assert env["DISABLE_AUTOUPDATER"] == "1"


@pytest.mark.skipif(not WINDOWS, reason="the real names of a Windows environment")
def test_on_windows_the_real_environment_gives_the_cli_what_it_needs():
    env = claude_cli.child_env()
    assert {"SystemRoot", "PATH", "TEMP"} <= {name for name in env if name in env}
    assert claude_cli.PASSED_ENV == claude_cli._POSIX_ENV + claude_cli._WINDOWS_ENV
    assert claude_cli._BRIDGE_EXTRA_ENV == {"PYTHONUTF8": "1"}


def test_the_bridge_config_names_the_bridge_and_nothing_else(tmp_path):
    path = claude_cli.write_mcp_config(tmp_path, 4321, "s3cret")
    config = json.loads(path.read_text(encoding="utf-8"))
    assert list(config["mcpServers"]) == ["freeduet"]
    env = config["mcpServers"]["freeduet"]["env"]
    assert env[ipc.PORT_ENV] == "4321" and env[ipc.SECRET_ENV] == "s3cret" and "PYTHONPATH" in env
    assert ("PYTHONUTF8" in env) == WINDOWS


# ---- the bridge's stdin ----


def test_a_thread_reads_the_stdin_pipe_into_the_stream_reader():
    read_end, write_end = os.pipe()
    stream = os.fdopen(read_end, "rb")
    lines = [b'{"jsonrpc":"2.0","id":1,"method":"ping"}\n', ("x" * 70_000).encode() + b"\n", "caf\u00e9\n".encode()]

    async def scenario():
        loop = asyncio.get_running_loop()
        reader = asyncio.StreamReader(limit=ipc.MAX_LINE)
        thread = mcp_server.feed_from_thread(stream, reader, loop)
        assert thread.daemon is True
        os.write(write_end, lines[0])

        def send_rest():
            for line in lines[1:]:
                os.write(write_end, line)
            os.close(write_end)

        await loop.run_in_executor(None, send_rest)
        got = [await asyncio.wait_for(reader.readline(), 5) for _ in lines]
        end = await asyncio.wait_for(reader.readline(), 5)
        return got, end

    got, end = asyncio.run(scenario())
    stream.close()
    assert got == lines
    assert end == b""  # the pipe closed: the stream ended, and serve() stops


def test_the_thread_ends_the_stream_when_the_pipe_is_already_closed():
    read_end, write_end = os.pipe()
    os.close(write_end)
    stream = os.fdopen(read_end, "rb")

    async def scenario():
        reader = asyncio.StreamReader()
        mcp_server.feed_from_thread(stream, reader, asyncio.get_running_loop())
        return await asyncio.wait_for(reader.readline(), 5)

    assert asyncio.run(scenario()) == b""
    stream.close()


def test_the_bridge_program_answers_over_real_pipes_on_this_platform():
    """`python -m freeduet.bridge` as the CLI starts it: JSON-RPC lines in, lines out, on this platform's own stdin path."""
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env = {**os.environ, "PYTHONPATH": root, ipc.PORT_ENV: "9", ipc.SECRET_ENV: "x"}
    process = subprocess.Popen(
        [sys.executable, "-m", "freeduet.bridge"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env,
    )
    try:
        process.stdin.write(b'{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}\n')
        process.stdin.write(b'{"jsonrpc":"2.0","id":2,"method":"ping"}\n')
        process.stdin.flush()
        first = json.loads(process.stdout.readline())
        second = json.loads(process.stdout.readline())
        assert first["id"] == 1 and first["result"]["serverInfo"]["name"] == "freeduet"
        assert second == {"jsonrpc": "2.0", "id": 2, "result": {}}
        process.stdin.close()
        assert process.wait(timeout=15) == 0
    finally:
        if process.poll() is None:
            process.kill()
        process.wait()


# ---- the real tree ----

PARENT = """
import subprocess, sys, time
child = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(120)"])
open(sys.argv[1], "w").write(str(child.pid))
if sys.argv[2] == "exit":
    sys.exit(0)
time.sleep(120)
"""


def _alive(pid: int) -> bool:
    if WINDOWS or not alive(pid):
        return alive(pid)
    # A zombie is dead for this purpose (a sandbox without a reaper leaves the orphans of a killed group as zombies).
    try:
        with open(f"/proc/{pid}/stat", encoding="utf-8") as stat:
            return stat.read().rsplit(")", 1)[1].split()[0] != "Z"
    except OSError:
        # /proc/<pid> is gone: the process was reaped between the two checks. It is dead, not alive (reading it
        # as alive made the cleanup below kill a pid that no longer existed, CI of 19 December 2026).
        return False


def _until(predicate, seconds=15.0):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        if predicate():
            return True
        time.sleep(0.1)
    return predicate()


@pytest.mark.parametrize("parent_exits_first", [False, True])
def test_stop_ends_the_cli_and_the_bridge_it_launched(tmp_path, parent_exits_first):
    pid_file = tmp_path / "child.pid"
    script = tmp_path / "parent.py"
    script.write_text(PARENT, encoding="utf-8")
    env = {name: value for name, value in os.environ.items()}

    async def scenario():
        process = await claude_cli._spawn(  # not the CLI: the process tree alone, past the start check (D440)
            [sys.executable, str(script), str(pid_file), "exit" if parent_exits_first else "stay"], tmp_path, env
        )
        assert await asyncio.get_running_loop().run_in_executor(None, _until, pid_file.exists)
        assert await asyncio.get_running_loop().run_in_executor(None, _until, lambda: pid_file.read_text(encoding="utf-8").strip() != "")
        child = int(pid_file.read_text(encoding="utf-8"))
        assert _alive(child)
        await claude_cli.stop(process)
        return process, child

    process, child = asyncio.run(scenario())
    try:
        assert _until(lambda: not _alive(child)), "the bridge outlived the stop"
        assert process.returncode is not None
    finally:
        if _alive(child):  # never leave a sleeper behind
            if WINDOWS:
                subprocess.run(proc_tree.taskkill_command(child), capture_output=True)
            else:
                with suppress(ProcessLookupError):  # it may exit between the check and the kill
                    os.kill(child, 9)


def test_a_process_reaped_between_the_two_checks_is_dead(monkeypatch):
    # kill(pid, 0) still sees the zombie, then its reaper removes it before /proc/<pid>/stat is read.
    if WINDOWS:
        pytest.skip("reads /proc")
    monkeypatch.setattr(sys.modules[__name__], "alive", lambda pid: True)
    assert _alive(2**22 + 12345) is False


# ---- the key files and the folders a key may not be read from ----

from freeduet import compatible_engine, engines  # noqa: E402

HIDDEN = "." + "cli-login"  # any folder whose name starts with a dot; never the name of a real login folder


def test_on_windows_a_part_of_a_path_ends_at_a_backslash_too():
    assert engines.in_hidden_folder(f"C:\\work\\data\\{HIDDEN}\\key", windows=True) is True
    assert engines.in_hidden_folder(f"C:/work/data/{HIDDEN}/key", windows=True) is True
    assert engines.in_hidden_folder("C:\\work\\data\\keys\\groq", windows=True) is False


def test_elsewhere_only_a_slash_ends_a_part_as_before():
    assert engines.in_hidden_folder(f"/srv/data/{HIDDEN}/key", windows=False) is True
    assert engines.in_hidden_folder("/srv/data/keys/groq", windows=False) is False
    # A backslash is a letter of a name on Linux: this path has one part with a dot inside, not at its start.
    assert engines.in_hidden_folder("/srv/data/a\\.b/key", windows=False) is False


def test_a_file_reference_is_absolute_by_the_rules_of_the_platform():
    ok = engines._absolute_secret_path
    assert ok("/data/keys/groq", windows=False) and ok("/data/keys/groq", windows=True)
    assert ok("C:\\data\\keys\\groq", windows=True) and ok("c:/data/keys/groq", windows=True)
    assert not ok("C:\\data\\keys\\groq", windows=False)  # on Linux this is not a path
    assert not ok("//server/share/groq", windows=True)  # a network path
    assert not ok("keys\\groq", windows=True) and not ok("C:groq", windows=True) and not ok("\\keys\\groq", windows=True)
    assert not ok("keys/groq", windows=False) and not ok("", windows=True)


def test_a_windows_key_file_in_a_hidden_folder_is_not_a_reference_at_all():
    assert engines.parse_secret_ref("file:/data/keys/groq") == ("file", "/data/keys/groq")
    assert engines.parse_secret_ref(f"file:/home/me/{HIDDEN}/key") is None
    if WINDOWS:
        assert engines.parse_secret_ref("file:C:\\data\\keys\\groq") == ("file", "C:\\data\\keys\\groq")
        assert engines.parse_secret_ref(f"file:C:\\Users\\me\\{HIDDEN}\\key") is None


def test_the_config_folder_of_the_cli_is_still_never_read_as_a_key(tmp_path):
    folder = tmp_path / "cli-config"
    folder.mkdir()
    key = folder / "key"
    key.write_text("k" * 40, encoding="ascii")
    assert compatible_engine._inside(os.path.realpath(key), str(folder)) is True
    assert compatible_engine._inside(os.path.realpath(tmp_path / "elsewhere"), str(folder)) is False
    # The same rule through the one reader of a key file: a key inside the CLI's own folder is not read.
    assert compatible_engine.read_key(f"file:{key}", {"CLAUDE_CONFIG_DIR": str(folder)}) is None
    if WINDOWS:  # the folder written in another case, and with the other slash
        upper = str(folder).upper().replace("\\", "/")
        assert compatible_engine._inside(os.path.realpath(key), upper) is True


def test_one_spelling_per_name_where_windows_ignores_case():
    env = {"HTTP_PROXY": "a", "http_proxy": "b", "PATH": "p", "Path": "q", "TZ": "UTC"}
    assert claude_cli._one_per_name_ignoring_case(env) == {"HTTP_PROXY": "a", "PATH": "p", "TZ": "UTC"}
    assert claude_cli._one_per_name_ignoring_case({}) == {}


def test_an_empty_argument_and_awkward_text_reach_the_child_as_they_were(tmp_path):
    """`--tools ""` is the heart of the lock-down: an empty argument must arrive as an empty argument, and a long
    system text with quotes, line breaks and backslashes must arrive whole, on every platform."""
    probe = tmp_path / "argv.py"
    probe.write_text("import json, sys\nsys.stdout.write(json.dumps(sys.argv[1:]))\n", encoding="utf-8")
    awkward = 'He said "go"\nthen C:\\path\\ and \\" more\n' + "x" * 9000
    args = ["--tools", "", "--strict-mcp-config", "--append-system-prompt", awkward, "--last", ""]

    async def run():
        process = await asyncio.create_subprocess_exec(
            sys.executable, str(probe), *args, stdout=asyncio.subprocess.PIPE, **proc_tree.new_group_kwargs()
        )
        out, _ = await process.communicate()
        return json.loads(out)

    assert asyncio.run(run()) == args


def test_a_long_member_text_reaches_the_cli_file_with_its_own_line_ends(tmp_path):
    text = "line one\nline two\n" + "x" * (claude_cli.MAX_INLINE_SYSTEM_BYTES + 10) + "\nlast\n"
    args = claude_cli._system_args(text, tmp_path)
    assert args[0].endswith("-file")
    assert (tmp_path / "system.txt").read_bytes() == text.encode("utf-8")  # on Windows a plain write_text made it CRLF


# -- D293 review fixes ---------------------------------------------------------------------------------------------

def test_a_gateway_child_on_windows_finds_nothing_of_the_persons_profile(tmp_path):
    from freeduet import compatible_engine

    real = tmp_path / "real"
    source = {
        "USERPROFILE": str(real / "u"), "APPDATA": str(real / "u" / "AppData" / "Roaming"),
        "LOCALAPPDATA": str(real / "u" / "AppData" / "Local"), "HOMEDRIVE": "C:", "HOMEPATH": "\\Users\\u",
        "SYSTEMROOT": "C:\\Windows", "PATH": "x",
    }
    segment = tmp_path / "segment"
    segment.mkdir()
    env = compatible_engine._with_private_homes(dict(source), segment, windows=True)
    for name in ("USERPROFILE", "APPDATA", "LOCALAPPDATA", "HOME", "CLAUDE_CONFIG_DIR"):
        assert str(real) not in env[name] and env[name].startswith(str(segment)), name
        assert os.path.isdir(env[name]) and os.listdir(env[name]) == []
    assert "HOMEDRIVE" not in env and "HOMEPATH" not in env
    assert env["SYSTEMROOT"] == "C:\\Windows" and env["PATH"] == "x"  # the rest is untouched


def test_a_gateway_child_elsewhere_gets_the_same_environment_as_before(tmp_path):
    from freeduet import compatible_engine

    source = {"HOME": "/home/p", "HOMEDRIVE": "C:", "HOMEPATH": "x", "USERPROFILE": "/p", "PATH": "x"}
    env = compatible_engine._with_private_homes(dict(source), tmp_path, windows=False)
    assert env == {**source, "HOME": str(tmp_path / "gateway-home"), "CLAUDE_CONFIG_DIR": str(tmp_path / "gateway-config")}
    assert sorted(p.name for p in tmp_path.iterdir()) == ["gateway-config", "gateway-home"]


def test_on_windows_the_gateway_host_lands_in_the_one_no_proxy_entry():
    from freeduet import compatible_engine

    env = {"HTTP_PROXY": "http://p:1", "no_proxy": "a.example"}
    compatible_engine._bypass_proxy(env, "127.0.0.1", windows=True)
    assert env == {"HTTP_PROXY": "http://p:1", "no_proxy": "a.example,127.0.0.1"}
    env = {"HTTPS_PROXY": "http://p:1"}
    compatible_engine._bypass_proxy(env, "::1", windows=True)
    assert env == {"HTTPS_PROXY": "http://p:1", "NO_PROXY": "[::1]"}
    env = {"HTTP_PROXY": "http://p:1"}
    compatible_engine._bypass_proxy(env, "127.0.0.1", windows=False)  # elsewhere both spellings, as before
    assert env["NO_PROXY"] == env["no_proxy"] == "127.0.0.1"


def test_on_windows_a_mixed_separator_network_path_is_not_a_key_file():
    from freeduet import engines

    for rest in ("/\\server\\share\\k", "\\/server/share/k", "//server/share/k", "\\\\server\\share\\k"):
        assert engines._absolute_secret_path(rest, windows=True) is False, rest
        assert engines.parse_secret_ref("file:" + rest) is None or sys.platform != "win32"
    assert engines._absolute_secret_path("/\\server\\share\\k", windows=False) is True  # a name on Linux, as before
    assert engines._absolute_secret_path("/srv/k", windows=True) is True


def test_a_key_name_is_found_without_regard_to_case_on_windows_only():
    assert claude_cli._key_or_token("anthropic_api_key", windows=True)
    assert claude_cli._key_or_token("Claude_Code_Oauth_Token", windows=True)
    assert not claude_cli._key_or_token("anthropic_api_key", windows=False)  # Linux: as it was
    assert claude_cli._key_or_token("ANTHROPIC_API_KEY", windows=False)
    assert not claude_cli._key_or_token("PATH", windows=True)


class _CaseBlind(dict):
    """A mapping that ignores case, as os.environ does on Windows."""

    def __init__(self, items):
        super().__init__({name.upper(): value for name, value in items.items()})

    def get(self, name, default=None):
        return super().get(name.upper(), default)

    def __getitem__(self, name):
        return super().__getitem__(name.upper())

    def __contains__(self, name):
        return super().__contains__(name.upper())


def test_on_windows_a_gateway_environment_has_one_spelling_of_each_proxy_variable(monkeypatch):
    from freeduet import compatible_engine

    monkeypatch.setattr(compatible_engine.sys, "platform", "win32")  # the engine's own platform checks read it
    source = _CaseBlind({"HTTP_PROXY": "http://p:1", "NO_PROXY": "a.example", "PATH": "x"})
    env = compatible_engine._passed_env(source, windows=True)
    for base in ("http_proxy", "https_proxy", "no_proxy"):
        assert len([n for n in env if n.lower() == base]) <= 1, base
    assert len([n for n in env if n.lower() == "http_proxy"]) == 1
    compatible_engine._bypass_proxy(env, "127.0.0.1", windows=True)
    spellings = [n for n in env if n.lower() == "no_proxy"]
    assert len(spellings) == 1 and "127.0.0.1" in env[spellings[0]] and "a.example" in env[spellings[0]]


def test_elsewhere_the_allowlist_is_read_as_before():
    from freeduet import compatible_engine

    source = {"HTTP_PROXY": "a", "http_proxy": "b", "NO_PROXY": "c", "PATH": "x"}
    assert compatible_engine._passed_env(source, windows=False) == {n: source[n] for n in compatible_engine.PASSED_ENV if source.get(n)}
