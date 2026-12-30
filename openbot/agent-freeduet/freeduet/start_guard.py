"""D440. The last check before the Claude Code CLI is started: the final argument list and environment.

`claude_cli.start` calls `check` for every process it creates, right before it creates it. The words below are written out
here on purpose and nothing is imported from the code that builds the command (claude_cli.py, claude_choice.py,
compatible_engine.py): a check that reads the builder's own constants would agree with whatever the builder does. So a change
to the command, or a new variable for the child, is made twice, and until it is, the CLI does not start.

The command is read strictly: every argument must be one this module knows, at most once, with the value it expects. So an
option cannot be cancelled by a later one (a second `--permission-mode`, `--dangerously-skip-permissions`, `--settings`,
`--continue`, `--option=value`, or a second word after `--tools`): each is refused as unknown or repeated.

Three shapes are known: the two probes (`--version`, `auth status`), a member's turn (it has the FreeDuet MCP server) and a
server's text call (it has no MCP server at all). A log line names the option or the variable that was wrong and never a value.
"""

from __future__ import annotations

import json
import logging
import os
import re
import sys
from collections.abc import Mapping
from pathlib import Path
from urllib.parse import urlsplit

from . import connection_store

log = logging.getLogger("freeduet.start_guard")

REFUSED_MESSAGE = (
    "FreeDuet did not start Claude Code: a safety check on how it is started failed, so nothing was sent to it. "
    "The log of the member service names the setting that was wrong."
)

_PROBES = (["--version"], ["auth", "status"])
_SWITCHES = frozenset({
    "-p", "--verbose", "--include-partial-messages", "--no-session-persistence", "--strict-mcp-config",
    "--disable-slash-commands",
})
_PROMPT_OPTIONS = frozenset({
    "--system-prompt", "--system-prompt-file", "--append-system-prompt", "--append-system-prompt-file",
})
#: The options that take exactly this value.
_FIXED_VALUES = {
    "--output-format": "stream-json",
    "--input-format": "stream-json",
    "--tools": "",
    "--allowedTools": "mcp__freeduet",
    "--permission-mode": "dontAsk",
}
_EFFORTS = frozenset({"low", "medium", "high", "xhigh", "max"})
_OPTIONS_WITH_VALUE = _PROMPT_OPTIONS | frozenset(_FIXED_VALUES) | {"--mcp-config", "--model", "--effort"}
_REQUIRED = (
    "-p", "--output-format", "--no-session-persistence", "--tools", "--strict-mcp-config", "--disable-slash-commands",
    "--permission-mode",
)
_MEMBER_ONLY = ("--mcp-config", "--allowedTools")
_OPTION_NAME = re.compile(r"--?[A-Za-z][A-Za-z-]{0,40}")

#: Every variable a child of this service may have, by name. Any other name is refused, whatever it holds. Written out here and
#: not taken from the builders: a test compares the two, so a new variable is added in both places or the test fails.
_ALLOWED = frozenset({
    "PATH", "HOME", "USER", "LOGNAME", "LANG", "LANGUAGE", "LC_ALL", "LC_CTYPE", "TZ", "TMPDIR", "CLAUDE_CONFIG_DIR",
    "HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "http_proxy", "https_proxy", "no_proxy",
    "NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE", "SSL_CERT_DIR",
    "DISABLE_AUTOUPDATER", "CLAUDE_CODE_DISABLE_AUTO_MEMORY",
})
#: Besides, on Windows only (there names are compared without regard to case).
_ALLOWED_WINDOWS = frozenset({
    "SystemRoot", "windir", "SystemDrive", "USERPROFILE", "HOMEDRIVE", "HOMEPATH", "USERNAME", "APPDATA", "LOCALAPPDATA",
    "ProgramData", "TEMP", "TMP", "PATHEXT", "COMSPEC", "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432",
})
#: What a gateway's turn may carry besides: the hop's address, the entry's own key, the blank API key, the model names and
#: the settings of the CLI for a gateway.
_GATEWAY_NAMES = frozenset({
    "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_API_KEY", "ANTHROPIC_MODEL", "ANTHROPIC_DEFAULT_OPUS_MODEL",
    "ANTHROPIC_DEFAULT_SONNET_MODEL", "ANTHROPIC_DEFAULT_HAIKU_MODEL", "ANTHROPIC_SMALL_FAST_MODEL", "CLAUDE_CODE_SUBAGENT_MODEL",
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS", "CLAUDE_CODE_MAX_RETRIES",
    "CLAUDE_CODE_MCP_ALLOWLIST_ENV", "API_TIMEOUT_MS", "CLAUDE_STREAM_FIRST_BYTE_TIMEOUT_MS", "CLAUDE_STREAM_IDLE_TIMEOUT_MS",
})
_ALWAYS = {"DISABLE_AUTOUPDATER": "1", "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1"}
_GATEWAY_ALWAYS = {"CLAUDE_CODE_MCP_ALLOWLIST_ENV": "1", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"}
_PRIVATE_HOMES = ("HOME", "CLAUDE_CONFIG_DIR")
_PRIVATE_HOMES_WINDOWS = ("USERPROFILE", "APPDATA", "LOCALAPPDATA")
_PACKAGE_ROOT = str(Path(__file__).resolve().parents[1])
_BRIDGE_ENV = frozenset({"CLAUDE_CODE_OAUTH_TOKEN", "FREEDUET_BRIDGE_PORT", "FREEDUET_BRIDGE_SECRET", "PYTHONPATH", "PYTHONUTF8"})


class StartRefused(Exception):
    """The CLI was not started. The message is the plain one for the person; `what` names the option, never its value."""

    def __init__(self, what: str):
        super().__init__(REFUSED_MESSAGE)
        self.what = what


def check(command: list[str], cwd: Path, env: Mapping[str, str]) -> None:
    """Raise :class:`StartRefused` (and log the one thing that was wrong) unless this exact start holds every lock."""
    try:
        what = _wrong(command, Path(cwd), env)
    except Exception as error:  # noqa: BLE001 - a check that cannot be made is a failed check
        what = f"the check itself ({type(error).__name__})"
    if what is not None:
        log.error("Claude Code was not started: %s is missing or wrong", what)
        raise StartRefused(what)


def _wrong(command: list[str], cwd: Path, env: Mapping[str, str]) -> str | None:
    args = list(command[1:])
    gateway = any(name.upper().startswith("ANTHROPIC_") for name in env)
    if args in _PROBES:
        return _environment(env, cwd, gateway=False, probe=True) or _folder(cwd)
    found: dict[str, str | None] = {}
    index = 0
    while index < len(args):
        option = args[index]
        if option in _SWITCHES:
            value, step = None, 1
        elif option in _OPTIONS_WITH_VALUE:
            if index + 1 >= len(args):
                return option
            value, step = args[index + 1], 2
        else:
            name = str(option).split("=", 1)[0]
            return f"an unexpected argument ({name})" if _OPTION_NAME.fullmatch(name) else "an unexpected argument"
        if option in found or (option in _PROMPT_OPTIONS and _PROMPT_OPTIONS & found.keys()):
            return f"{option} (given more than once)"
        found[option] = value
        index += step
    member = any(option in found for option in _MEMBER_ONLY)
    for option in (*_REQUIRED, *(_MEMBER_ONLY if member else ())):
        if option not in found:
            return option
    for option, value in found.items():
        if option in _FIXED_VALUES and value != _FIXED_VALUES[option]:
            return option
    if "--effort" in found and found["--effort"] not in _EFFORTS:
        return "--effort"
    if "--model" in found and (not found["--model"] or found["--model"].startswith("-")):
        return "--model"
    if gateway and not member:
        return "ANTHROPIC_BASE_URL (a gateway runs a member's turn only)"
    if member and not _only_the_bridge(Path(found["--mcp-config"])):
        return "--mcp-config (the file's content)"
    return _environment(env, cwd, gateway=gateway, probe=False) or _folder(cwd)


def _environment(env: Mapping[str, str], cwd: Path, *, gateway: bool, probe: bool) -> str | None:
    windows = sys.platform == "win32"
    allowed = _ALLOWED | (_ALLOWED_WINDOWS if windows else frozenset()) | (_GATEWAY_NAMES if gateway else frozenset())
    if windows:
        allowed = frozenset(name.upper() for name in allowed)
    for name, value in env.items():
        if (name.upper() if windows else name) in allowed:
            continue
        # D386: the one credential a child may get is the stored plan sign-in, on Anthropic's own address, and never a probe.
        if name == "CLAUDE_CODE_OAUTH_TOKEN" and not gateway and not probe and value == connection_store.token_for_run("claude"):
            continue
        return f"the variable {name}"
    for name, expected in (_ALWAYS | (_GATEWAY_ALWAYS if gateway else {})).items():
        if env.get(name) != expected:
            return f"the variable {name}"
    if not gateway:
        return None
    address = urlsplit(env.get("ANTHROPIC_BASE_URL", ""))
    if address.scheme != "http" or address.hostname != "127.0.0.1":
        return "the variable ANTHROPIC_BASE_URL"
    token = env.get("ANTHROPIC_AUTH_TOKEN", "")
    if not token or "sk-ant-oat" in token or "sk-ant-ort" in token:
        return "the variable ANTHROPIC_AUTH_TOKEN"
    if env.get("ANTHROPIC_API_KEY") != "":
        return "the variable ANTHROPIC_API_KEY"
    for name in (*_PRIVATE_HOMES, *(_PRIVATE_HOMES_WINDOWS if windows else ())):
        if not _inside(env.get(name), cwd.parent):
            return f"the variable {name}"
    if windows and any(name.upper() in {"HOMEDRIVE", "HOMEPATH"} for name in env):
        return "the variable HOMEDRIVE or HOMEPATH"
    return None


def _inside(path: str | None, folder: Path) -> bool:
    if not path:
        return False
    child, base = (os.path.normcase(os.path.realpath(value)) for value in (path, folder))
    return child.startswith(base.rstrip(os.sep) + os.sep)


def _folder(cwd: Path) -> str | None:
    """No project settings, MCP file or notes in the folder the CLI starts in: nothing hidden and nothing named CLAUDE*."""
    with os.scandir(cwd) as entries:
        for entry in entries:
            if entry.name.startswith(".") or entry.name.upper().startswith("CLAUDE"):
                return "the working folder (it holds settings or notes)"
    return None


def _only_the_bridge(path: Path) -> bool:
    """The `--mcp-config` file names one server, FreeDuet's own bridge, started by this Python from this package."""
    try:
        config = json.loads(path.read_text(encoding="utf-8"))
        if set(config) != {"mcpServers"} or set(config["mcpServers"]) != {"freeduet"}:
            return False
        server = config["mcpServers"]["freeduet"]
        return (
            set(server) == {"type", "command", "args", "env"}
            and server["type"] == "stdio"
            and server["command"] == sys.executable
            and server["args"] == ["-m", "freeduet.bridge"]
            and set(server["env"]) <= _BRIDGE_ENV
            and server["env"].get("CLAUDE_CODE_OAUTH_TOKEN", "") == ""
            and server["env"].get("PYTHONPATH") == _PACKAGE_ROOT
        )
    except (OSError, ValueError, TypeError, AttributeError, KeyError):
        return False
