# Copyright the open-duet authors (https://github.com/Anil-matcha/open-duet).
# Licensed under the Apache License, Version 2.0; see LICENSE-APACHE-2.0 in openbot/agent-freeduet.
#
# Ported from Anil-matcha/open-duet, backend/app/services/local_claude_runner.py (LOCKDOWN_ARGS,
# build_args, mcp_config, _kill_tree, the child environment) and claude_adapter.py (_outcome).
# Modified for FreeDuet: one command shape only, D7's lockdown with the `freeduet` MCP server as
# the only tool source and no session (`--no-session-persistence`); an asyncio process instead of
# threads; an allowlisted child environment that never carries an API key or this service's
# tokens; the outcome is an AG-UI RUN_ERROR, with OPENBOT_MODEL_AUTH_REQUIRED for sign-in (D12).
"""The official Claude Code CLI, started locked down for one segment.

Verified against Claude Code 2.1.311's `--help`: every flag below exists there, `--tools ""`
disables every built-in tool, and `--strict-mcp-config` ignores every MCP server but the ones in
`--mcp-config`. FreeDuet never reads the CLI's config directory (PROVIDERS.md rule 1, D9): the CLI
finds its own sign-in there, and this module only passes `CLAUDE_CONFIG_DIR` through unchanged.
"""

import asyncio
import json
import os
import re
import sys
import logging
import tempfile
from contextlib import suppress
from pathlib import Path

from . import agui, claude_choice, connection_store, masking, proc_tree, start_guard
from .bridge import ipc
from .claude_status import MISSING_SENTENCE, NOT_SIGNED_IN_SENTENCE
from .engine_adapter import COULD_NOT_RUN, NOT_INSTALLED, TIMED_OUT, UNREADABLE, ProbeResult
from .engine_errors import classify, describe, is_sign_in_failure
from .failure_classifier import AUTH, CREDITS, LIMIT_KINDS, TRANSIENT, Failure, classify_failure, refuses_the_request
from .outside_text import clean, prepare
from .stream_json import StreamParser, TextDelta

log = logging.getLogger("freeduet.claude_cli")
SERVER_NAME = "freeduet"
AUTH_REQUIRED = "OPENBOT_MODEL_AUTH_REQUIRED"
ENGINE_LIMITED = "FREEDUET_ENGINE_LIMITED"
# D457. The two other codes the app may offer to carry a stopped turn on for. Both are constants this service sets from its own
# verdict; neither is ever read out of what a model or a provider said. A failure with no code gets no button.
TURN_TIMEOUT = "FREEDUET_TURN_TIMEOUT"  # the turn's own time limit (segment.py)
ENGINE_UNAVAILABLE = "FREEDUET_ENGINE_UNAVAILABLE"  # no answer: a failure that usually passes
LABEL = "Claude Code"
# What a person reads when Claude Code holds no sign-in: plain words, and until S5 the one command (claude_status.py).
SIGN_IN_MESSAGE = NOT_SIGNED_IN_SENTENCE

# D7. The prompt is never on the command line: it goes in on stdin.
LOCKDOWN_ARGS = [
    "-p",
    "--output-format", "stream-json",
    "--verbose",
    "--include-partial-messages",
    "--no-session-persistence",
    "--tools", "",
    "--strict-mcp-config",
    "--disable-slash-commands",
    # Every tool of the freeduet server is allowed up front: approvals are OpenBot's, and a
    # headless CLI has nobody to ask. dontAsk refuses anything else instead of prompting.
    "--allowedTools", f"mcp__{SERVER_NAME}",
    "--permission-mode", "dontAsk",
]

# The server's own short calls: text in, text out, nothing to stream to a person.
TEXT_ARGS = [
    "-p",
    "--output-format", "stream-json",
    "--verbose",
    "--no-session-persistence",
    "--tools", "",
    "--strict-mcp-config",
    "--disable-slash-commands",
    "--permission-mode", "dontAsk",
]
# The server gives up on these calls after 10 s; answer, or say why, before it does.
TEXT_TIMEOUT_SECONDS = 9.0

# The probe (ENGINES_PLAN section 5, ARCHITECTURE 3.1): `claude --version` and `claude auth status`. Neither
# sends a prompt, so neither spends the person's subscription. The deadline is for both together.
VERSION_ARGS = ["--version"]
AUTH_STATUS_ARGS = ["auth", "status"]
PROBE_TIMEOUT_SECONDS = 8.0
# `auth status` prints about 200 bytes. Past this the answer is not read at all.
PROBE_MAX_BYTES = 16 * 1024
_VERSION = re.compile(r"\A(\d{1,4}(?:\.\d{1,4}){1,3})(?![\w.])")

# One argument may not exceed 128 KiB on Linux (MAX_ARG_STRLEN). Past this, the member prompt goes
# through the CLI's `--append-system-prompt-file` (present in 2.1.311, not listed by --help).
MAX_INLINE_SYSTEM_BYTES = 100_000
# D293. On Windows the whole command line of a process may not exceed 32,767 characters (CreateProcess), and a quote or a
# backslash in the text costs a second one, so the text goes through the file from a size no member's turn needs to
# exceed. Linux and macOS keep the limit above, exactly.
if sys.platform == "win32":
    MAX_INLINE_SYSTEM_BYTES = 12_000

# What the CLI process may see of this service's environment. An allowlist, so ANTHROPIC_API_KEY,
# CLAUDE_CODE_OAUTH_TOKEN, MANAGED_AGENT_TOKEN, AGENT_TOOL_TOKEN and FREEDUET_LOCAL_KEY never reach
# it: the CLI must run on the person's own sign-in, never on a key (PROVIDERS.md, logins first).
_POSIX_ENV = (
    "PATH", "HOME", "USER", "LOGNAME", "LANG", "LANGUAGE", "LC_ALL", "LC_CTYPE", "TZ", "TMPDIR",
    "CLAUDE_CONFIG_DIR",
    "HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "http_proxy", "https_proxy", "no_proxy",
    "NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE", "SSL_CERT_DIR",
)
# D293. A Windows program needs these to start at all (a Node program without SystemRoot cannot open its
# network stack). They name folders and the shell, never a credential. Added on Windows only: on any other
# platform PASSED_ENV is exactly the tuple above.
_WINDOWS_ENV = (
    "SystemRoot", "windir", "SystemDrive", "USERPROFILE", "HOMEDRIVE", "HOMEPATH", "USERNAME",
    "APPDATA", "LOCALAPPDATA", "ProgramData", "TEMP", "TMP", "PATHEXT", "COMSPEC",
    "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432",
)
PASSED_ENV = _POSIX_ENV + (_WINDOWS_ENV if sys.platform == "win32" else ())
FIXED_ENV = {
    # The image pins the CLI version; it must not replace itself.
    "DISABLE_AUTOUPDATER": "1",
    # No notes written outside the conversation for runs this service starts.
    "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1",
}

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
MAX_LINE = ipc.MAX_LINE


def claude_bin() -> str:
    return os.environ.get("CLAUDE_BIN") or "claude"


def _key_or_token(name: str, windows: bool | None = None) -> bool:
    windows = sys.platform == "win32" if windows is None else windows
    if windows:
        name = name.upper()  # D293: Windows does not tell names apart by case
    return name.startswith("ANTHROPIC_") or name == "CLAUDE_CODE_OAUTH_TOKEN"


def child_env(source: dict[str, str] | None = None) -> dict[str, str]:
    """The CLI's environment: the allowlist, then every ANTHROPIC_* name and the plan-token name
    stripped again, so a future allowlist entry can never let an API key in."""
    source = os.environ if source is None else source
    env = {name: source[name] for name in PASSED_ENV if source.get(name)}
    env.update(FIXED_ENV)
    if sys.platform == "win32":
        env = _one_per_name_ignoring_case(env)
    return {name: value for name, value in env.items() if not _key_or_token(name)}


PLAN_TOKEN_ENV = "CLAUDE_CODE_OAUTH_TOKEN"
_PLAN_TOKEN = re.compile(r"sk-ant-oat01[\w\-]*")


def without_plan_token(text: str) -> str:
    """D386. `text` with anything shaped like a Claude plan token taken out, for whatever may be logged or shown: the CLI could
    echo part of its environment on stderr."""
    return _PLAN_TOKEN.sub("[sign-in]", text) if text else text


def with_plan_sign_in(env: dict[str, str]) -> tuple[dict[str, str], str | None]:
    """D386 (phase 3b). `env` plus the plan sign-in the person stored on the Connect page, and that token (None when there is
    none to use). The token comes ONLY from `connection_store.token_for_run`, never from this service's own environment (which
    `child_env` strips). Call it for the child that talks to Anthropic's own address and for no other: an `env` that names any
    ANTHROPIC_* variable (a base URL, a key) or already holds a plan token gets nothing, so a gateway's child can never receive it."""
    if any(_key_or_token(name) for name in env):
        return env, None
    token = connection_store.token_for_run("claude")
    if token is None:
        return env, None
    return {**env, PLAN_TOKEN_ENV: token}, token


def note_refused(token: str | None, failure: dict | None = None, *, kind_is_auth: bool = False) -> None:
    """D386. The CLI refused a run that carried the stored sign-in: mark it (a status only), so the next run uses the CLI's own
    login and nothing asks again. Never raises."""
    if token is None:
        return
    if kind_is_auth or (failure is not None and failure.get("code") == AUTH_REQUIRED):
        connection_store.mark_needs_sign_in("claude")


def _one_per_name_ignoring_case(env: dict[str, str]) -> dict[str, str]:
    """D293. Windows names an environment variable without regard to case, so `HTTP_PROXY` and `http_proxy` are one
    variable there, and the allowlist's two spellings would put one name in the block twice. The first spelling stays."""
    seen: set[str] = set()
    kept: dict[str, str] = {}
    for name, value in env.items():
        if name.upper() not in seen:
            seen.add(name.upper())
            kept[name] = value
    return kept


# D293. On Windows the bridge's pipes must be UTF-8, not the console code page. Nothing is added elsewhere.
_BRIDGE_EXTRA_ENV = {"PYTHONUTF8": "1"} if sys.platform == "win32" else {}


def write_mcp_config(directory: Path, port: int, secret: str) -> Path:
    """The `--mcp-config` file naming the freeduet bridge and nothing else. It holds the run's
    loopback secret, so it is written owner-only, in the segment's private folder."""
    config = {
        "mcpServers": {
            SERVER_NAME: {
                "type": "stdio",
                "command": sys.executable,
                "args": ["-m", "freeduet.bridge"],
                "env": {
                    # D386. If the CLI merges this block into its own environment, the bridge's own process environment is cleared of it (the bridge also removes it at start; see mcp_server.main).
                    PLAN_TOKEN_ENV: "",
                    ipc.PORT_ENV: str(port),
                    ipc.SECRET_ENV: secret,
                    "PYTHONPATH": str(PACKAGE_ROOT),
                    **_BRIDGE_EXTRA_ENV,
                },
            }
        }
    }
    path = directory / "mcp.json"
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as file:
        json.dump(config, file)
    return path


def _system_args(system_text: str, directory: Path, replace: bool = False) -> list[str]:
    """`replace` (D108, the light turn) puts the text in place of the CLI's own default prompt, about 4.5 thousand
    characters of coding-agent instructions; otherwise it is added after it."""
    if not system_text:
        return []
    flag = "--system-prompt" if replace else "--append-system-prompt"
    if len(system_text.encode("utf-8")) <= MAX_INLINE_SYSTEM_BYTES:
        return [flag, system_text]
    path = directory / "system.txt"
    path.write_text(system_text, encoding="utf-8", newline="")  # D293: no CRLF on Windows: the member text is written as it is
    return [f"{flag}-file", str(path)]


# D72. A turn that carries a picture reads stdin as stream-json: one user line, then end of file.
PICTURE_INPUT_ARGS = ["--input-format", "stream-json"]


def build_command(
    executable: str, mcp_config: Path, system_text: str, directory: Path, pictures: bool = False, replace_system: bool = False,
    choice: "claude_choice.ClaudeChoice | None" = None,
) -> list[str]:
    """A member's segment: the lockdown, the freeduet bridge as the only MCP server. With `pictures` the
    CLI reads its input as stream-json (D72); without, the command is what it always was. `choice` (D139) adds `--model` and
    `--effort` for the words of the closed lists only (claude_choice.py); None adds nothing."""
    extra = PICTURE_INPUT_ARGS if pictures else []
    return [executable, *LOCKDOWN_ARGS, *extra, *claude_choice.args(choice), "--mcp-config", str(mcp_config), *_system_args(system_text, directory, replace_system)]


def picture_input(prompt: str, pictures) -> bytes:
    """The one stdin line of a turn with pictures: the user's message as the pictures (image blocks, base64,
    in order) and then the rendered prompt as one text block. The shape the CLI was shown to read on
    17 November 2026 (D72). Built in memory and written to the pipe; it is never logged or put in a file."""
    content = [
        {"type": "image", "source": {"type": "base64", "media_type": picture.media_type, "data": picture.data}}
        for picture in pictures
    ]
    content.append({"type": "text", "text": prompt})
    line = {"type": "user", "message": {"role": "user", "content": content}}
    return (json.dumps(line, ensure_ascii=False) + "\n").encode("utf-8")


_LONG_BASE64 = re.compile(r"[A-Za-z0-9+/=]{64,}")


def without_pictures(text: str, pictures) -> str:
    """`text` with every picture's bytes taken out, for anything that may be logged or shown: the CLI could
    echo part of a line it could not read on its stderr."""
    for picture in pictures:
        text = text.replace(picture.data, "[picture data]")
    return _LONG_BASE64.sub("[picture data]", text) if pictures else text


def build_text_command(executable: str, system_text: str, model: str | None, directory: Path, effort: str | None = None) -> list[str]:
    """A server-side text call (stream B's `/v1/messages`): the same lockdown with no MCP server
    at all, so no tool exists. `--strict-mcp-config` without `--mcp-config` loads none."""
    command = [executable, *TEXT_ARGS]
    if model:
        command += ["--model", model]  # a word of the closed list, or a full model name from the engines file or the server
    command += claude_choice.args(claude_choice.ClaudeChoice(effort=effort))  # D385: `--effort` for a word of the closed list only
    return [*command, *_system_args(system_text, directory)]


async def start(command: list[str], cwd: Path, env: dict[str, str] | None = None) -> asyncio.subprocess.Process:
    """The one way this service starts the CLI. D440: the final command and environment are checked first (start_guard.py);
    raises `start_guard.StartRefused`, and nothing is started, when a lock is missing or wrong."""
    env = child_env() if env is None else env
    start_guard.check(command, cwd, env)
    return await _spawn(command, cwd, env)


async def _spawn(command: list[str], cwd: Path, env: dict[str, str]) -> asyncio.subprocess.Process:
    # A session of its own, so stopping it stops the bridge it launched as well (on Windows: a process
    # group and a Job Object, proc_tree.py).
    process = await asyncio.create_subprocess_exec(
        *command,
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        cwd=cwd,
        env=env,
        limit=MAX_LINE,
        **proc_tree.new_group_kwargs(),
    )
    proc_tree.adopt(process)
    return process


async def stop(process: asyncio.subprocess.Process | None) -> None:
    if process is None:
        return
    # The whole session, even when the CLI has already exited on its own: the bridge it launched
    # is in the same process group, holds the CLI's stderr open and would otherwise outlive the
    # segment (the group id stays reserved while any member of it is alive).
    await proc_tree.kill_tree(process)
    if process.returncode is None:
        with suppress(ProcessLookupError):
            process.kill()
    with suppress(Exception):
        await asyncio.wait_for(process.wait(), 10)


def _clip(text: str, limit: int = 300) -> str:
    text = " ".join(text.split())
    return text if len(text) <= limit else masking.cut(text, limit) + "…"


def failure_event(parser: StreamParser, stderr: str = "", exit_code: int | None = None, pictures=()) -> dict | None:
    """The RUN_ERROR this run ended in, or None when it answered. With `pictures` (D72), what the CLI said is
    cleaned of their bytes before it can reach the chat."""
    clean = lambda text: without_plan_token(without_pictures(text, pictures)) if text else text  # noqa: E731
    final = parser.final
    failed = final is None or final.is_error or parser.api_error_kind == "authentication_failed"
    if not failed:
        return None
    said = " ".join(part for part in (clean(final.text) if final else None, clean(parser.api_error), clean(stderr)) if part)
    if parser.api_error_kind == "authentication_failed" or is_sign_in_failure(said):
        return agui.run_error(SIGN_IN_MESSAGE, AUTH_REQUIRED)
    limit = classify(said, resets_at=parser.limit_resets_at)
    if limit is None and (parser.limit_refused or parser.api_error_kind in {"rate_limit", "billing_error"}):
        # The CLI said the account's limit refused the call, in words that do not say so.
        limit = classify(f"Usage limit reached. {said}", resets_at=parser.limit_resets_at)
    if limit is not None:
        return agui.run_error(describe(LABEL, limit), limit_code(limit.kind))
    reported = " ".join(part for part in (clean(final.text) if final else None, clean(parser.api_error)) if part)
    code = unavailable_code(reported or clean(stderr), parser.api_error_status)
    if reported:
        return agui.run_error(f"{LABEL} could not finish this turn: {_clip(reported)}", code)
    exit_said = f" (exit code {exit_code})" if exit_code not in (None, 0) else ""
    return agui.run_error(f"{LABEL} ended without an answer{exit_said}.", code)


def limit_code(kind: str) -> str | None:
    """D457. The code of a limit: none for a paid balance or quota that is used up, which waiting does not bring back."""
    return None if kind == CREDITS else ENGINE_LIMITED


def unavailable_code(said: str | None, status: int | None) -> str | None:
    """D457. `ENGINE_UNAVAILABLE` for a transient failure, else None. Every doubt is None: a status that refuses the request
    (4xx, save 408), words that refuse it, or nothing recognisable."""
    if status is not None and 400 <= status < 500 and status != 408:
        return None
    if refuses_the_request(said):
        return None
    return ENGINE_UNAVAILABLE if classify_failure(said, status=status).kind == TRANSIENT else None


def turn_failure(parser: StreamParser, stderr: str = "", exit_code: int | None = None) -> Failure | None:
    """How this run went, for the engine breaker: None when the CLI answered, else the classifier's verdict on
    what the CLI itself said (its result text, the API error it reported, its stderr), with the reset time it
    stated. It decides from the same facts as `failure_event`, in the same order (sign-in, then a limit, the
    CLI's own hint that an account limit refused the call included), so the sign-in and the limit a person is
    told about are the ones recorded. It reads and writes nothing, and never raises on what the CLI printed."""
    final = parser.final
    failed = final is None or final.is_error or parser.api_error_kind == "authentication_failed"
    if not failed:
        return None
    if parser.api_error_kind == "authentication_failed":
        return Failure(AUTH)
    said = " ".join(part for part in (final.text if final else None, parser.api_error, stderr) if part)
    failure = classify_failure(said, resets_at=parser.limit_resets_at)
    refused = parser.limit_refused or parser.api_error_kind in {"rate_limit", "billing_error"}
    if refused and failure.kind != AUTH and failure.kind not in LIMIT_KINDS:
        # The CLI said the account's limit refused the call, in words that do not say so.
        failure = classify_failure(f"Usage limit reached. {said}", resets_at=parser.limit_resets_at)
    return failure


class TextCallFailed(Exception):
    """A server-side text call got no answer. The message is plain and safe to show."""


async def run_text(system: str, prompt: str, model: str | None = None, timeout: float = TEXT_TIMEOUT_SECONDS, effort: str | None = None) -> str:
    """One text-only answer from the person's Claude Code login, for the server's own calls. D440: without hidden characters
    (outside_text.py). D402: with masking on, the system
    text and the prompt are masked before the CLI reads them and the placeholders in its answer are put back (cli_masking.py);
    a text that cannot be masked is not sent. The map is dropped when the call ends."""
    if not masking.is_on():
        return await _run_text(clean(system), clean(prompt), model, timeout, effort)
    masker = masking.Masker()
    try:
        try:
            system, prompt = (prepare(system, masker), prepare(prompt, masker))  # D440: masked before the cleaning and after
        except Exception:  # noqa: BLE001 - fail closed: nothing real is sent
            log.warning("masking: a text call to Claude Code was held back (nothing was sent)")
            raise TextCallFailed(masking.HELD_BACK) from None
        return masker.restore_text(await _run_text(system, prompt, model, timeout, effort))
    finally:
        masker.clear()


async def _run_text(system: str, prompt: str, model: str | None, timeout: float, effort: str | None) -> str:
    with tempfile.TemporaryDirectory(prefix="freeduet-text-") as folder:
        directory = Path(folder)
        work = directory / "work"
        work.mkdir()
        env, token = with_plan_sign_in(child_env())  # D386: Anthropic's own address, so the stored sign-in goes too
        try:
            process = await start(build_text_command(claude_bin(), system, model, directory, effort), work, env)
        except OSError:
            raise TextCallFailed(MISSING_SENTENCE) from None
        except start_guard.StartRefused as refused:
            raise TextCallFailed(str(refused)) from None
        try:
            stdout, stderr = await asyncio.wait_for(process.communicate(prompt.encode("utf-8")), timeout)
        except TimeoutError:
            raise TextCallFailed(f"{LABEL} did not answer in time.") from None
        finally:
            await stop(process)
    parser = StreamParser()
    streamed = [item.text for line in stdout.splitlines() for item in parser.feed(line) if isinstance(item, TextDelta)]
    failure = failure_event(parser, stderr.decode("utf-8", errors="replace"), process.returncode)
    if failure is not None:
        note_refused(token, failure)
        raise TextCallFailed(failure["message"])
    final = parser.final.text if parser.final and parser.final.text else ""
    return final.strip() or "".join(streamed).strip()


class _NotStarted(Exception):
    """The CLI could not be started: no such file, not executable, or an argument no process can take. A
    TimeoutError is an OSError, so a start that failed is told apart from a deadline by this class."""


async def _short(args: list[str], cwd: Path, timeout: float, env: dict[str, str] | None = None) -> bytes:
    """What one short CLI command printed on stdout: at most PROBE_MAX_BYTES and one byte more, so that a
    caller can tell an answer that is too long (reading stops there). Started like any turn (`start`: the
    allowlisted environment, or the `env` an engine of its own gives, a folder of its own, its own process group),
    its stdin closed at once, its stderr read and dropped, and stopped, with everything it started, whatever
    happens. Raises _NotStarted when it cannot start, and TimeoutError at the deadline."""
    try:
        process = await start(args, cwd, env)
    except (OSError, ValueError) as error:
        raise _NotStarted from error
    dropping: asyncio.Task | None = None
    try:
        with suppress(Exception):
            process.stdin.close()
        kept = bytearray()

        async def read_stdout() -> None:
            while len(kept) <= PROBE_MAX_BYTES and (chunk := await process.stdout.read(4096)):
                kept.extend(chunk)

        async def drop_stderr() -> None:
            while await process.stderr.read(4096):
                pass

        dropping = asyncio.create_task(drop_stderr())
        await asyncio.wait_for(read_stdout(), timeout)
        return bytes(kept[: PROBE_MAX_BYTES + 1])
    finally:
        if dropping is not None:
            dropping.cancel()
            with suppress(asyncio.CancelledError, Exception):
                await dropping
        await stop(process)


def _version_of(stdout: bytes) -> str | None:
    found = _VERSION.match(stdout.decode("utf-8", errors="replace").strip())
    return found.group(1) if found else None


def _signed_in(stdout: bytes) -> bool | None:
    """`loggedIn` from `claude auth status`, and nothing else of what it prints: the account's email, its
    organisation and the folders it names are never read out of the answer. None when it is not an answer."""
    if not stdout or len(stdout) > PROBE_MAX_BYTES:
        return None
    try:
        document = json.loads(stdout.decode("utf-8"))
    except (ValueError, RecursionError):
        return None
    logged_in = document.get("loggedIn") if isinstance(document, dict) else None
    return logged_in if isinstance(logged_in, bool) else None


async def probe(timeout: float = PROBE_TIMEOUT_SECONDS, stored_sign_in: bool = True) -> ProbeResult:
    """Whether the CLI is installed, its version, and whether it holds a sign-in: `claude --version`, then
    `claude auth status`, under one deadline. No prompt goes in and no model answers, so a probe costs the
    person's subscription nothing; about a quarter of a second each on a laptop. What the CLI's sign-in
    holds is read by the CLI itself, as in any turn: this module never opens its config directory.

    It judges the sign-in, not the model path. Whether the engine answers right now is told by the real turns
    (the half-open turn is the probe, ENGINES_PLAN section 5). `auth status` can say "signed in" for a login
    the provider has since revoked; the next turn then reports it. Never raises; says "could not tell" (None)
    for what it could not read, and never what the CLI printed.
    """
    try:
        return await _probe(timeout, stored_sign_in)
    except Exception:  # noqa: BLE001 - asked in a failure path: whatever went wrong, the answer is "could not tell"
        return ProbeResult(problem=COULD_NOT_RUN)


async def _probe(timeout: float, stored_sign_in: bool = True) -> ProbeResult:
    loop = asyncio.get_running_loop()
    deadline = loop.time() + max(timeout, 0.0)
    with tempfile.TemporaryDirectory(prefix="freeduet-probe-") as folder:
        work = Path(folder) / "work"
        work.mkdir()
        try:
            printed = await _short([claude_bin(), *VERSION_ARGS], work, deadline - loop.time())
        except _NotStarted:
            return ProbeResult(installed=False, problem=NOT_INSTALLED)
        except TimeoutError:
            return ProbeResult(problem=TIMED_OUT)
        version = _version_of(printed)
        try:
            printed = await _short([claude_bin(), *AUTH_STATUS_ARGS], work, deadline - loop.time())
        except _NotStarted:
            return ProbeResult(installed=False, problem=NOT_INSTALLED)
        except TimeoutError:
            return ProbeResult(installed=True, version=version, problem=TIMED_OUT)
        signed_in = _signed_in(printed)
        if stored_sign_in and connection_store.token_for_run("claude") is not None:
            signed_in = True  # D386: the stored sign-in is what the members' runs use, so it is the sign-in that counts
        return ProbeResult(
            installed=True, version=version, signed_in=signed_in, problem=None if signed_in is not None else UNREADABLE
        )
