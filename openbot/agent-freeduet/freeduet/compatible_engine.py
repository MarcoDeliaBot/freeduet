"""The same locked-down Claude Code CLI, pointed at an Anthropic-compatible endpoint the person names
(docs/ENGINES_PLAN.md slice 5, constraint 1 to 7 of section 4.1).

WHAT IT IS. A gateway such as OpenRouter's Anthropic endpoint, or a free local router, that speaks the Messages
protocol. The member runs exactly as on the Claude engine: the same CLI, the same lockdown (``claude_cli.build_command``
is called, not copied), the same MCP bridge, the same D4 segments and the same approval gate. Only three things differ,
and they are all in the process's environment: where it sends its requests, which key it sends, and which model name.

WHAT IT IS NOT. It is off unless the person wrote an ``anthropic-compatible`` entry with ``enabled: true`` in
engines.yaml, and it is never first in a chain by default: ``engines.order_logins_first`` puts every login first,
whatever order the file lists. A metered (paid) endpoint runs only when FreeDuet can hold it to the limits the person set
(the spend ledger, ledger.py, docs/ENGINES_PLAN.md slice 12): the maintainer's switch open, the person's words in the
``metered:`` block, and a kind that reports what each turn costs (:func:`engines.paid_gateway_gap`). None of the three holds
today, because this kind reports no cost it can vouch for (``engines.COST_REPORTING_KINDS``), so a paid endpoint gets no
adapter and nothing can start it; the refusal is said in plain words to the person, in the log and by ``GET /engines``
(:func:`engines.paid_gateway_refusal`). ``billing`` is the person's own statement: FreeDuet cannot see what a gateway
charges. Nothing here ever calls the network itself: the CLI does, and a probe never starts a turn (see ``probe``).

TOKENS, NOT MONEY. The turn's token counts, as far as the CLI printed them, go to the ledger through ``Health.usage``
(:func:`note_usage`). The cost the CLI prints (``total_cost_usd``) is never read: Anthropic's documentation calls it a
client-side estimate from a price table bundled with the CLI and says not to take financial decisions from it, and the CLI
prints one even for a model it does not know, so it is not what the gateway charged.

THE KEY. It is the person's own key at the gateway, never a subscription credential. It is read from an environment
variable of this service or from a file the person names (``credential_secret_ref``: ``env:NAME`` or
``file:/absolute/path``), once per turn, and it goes to the CLI through the environment and nowhere else: never
into a file, an argument, the state file, a log line, a notice, an error message or the transcript. Whatever the CLI
or the gateway prints, the exact key is replaced by ``[key]`` before anything reads it (:class:`Scrubber`). A value that
is not a bearer token as RFC 6750 writes it (so no sign-in file, which is JSON), or that holds a Claude plan token
(``sk-ant-oat`` or ``sk-ant-ort``), is treated as no key: the person pointed at the wrong thing, and it is not sent
anywhere. A file in a folder whose name starts with a dot, or in this service's own ``CLAUDE_CONFIG_DIR``, is not even
opened (:func:`read_key`).

THE SUBSCRIPTION STAYS OUT. Claude Code, given a base URL alone, keeps using the saved Claude sign-in and sends that
token to the new address. So this kind never starts the CLI without a key of its own, never copies ``HOME`` or
``CLAUDE_CONFIG_DIR`` from this service (the child gets empty ones inside the segment's private folder, deleted with
it), never copies any ``ANTHROPIC_*`` name from this service, and sets the key as the bearer token with the other
credential variable blank, which is what OpenRouter's documentation asks for. This module opens no file but the key
file the person named.

THE KEY-FREE ENTRY. An entry with ``no_key: true`` is a local server that takes no key, such as Ollama's Anthropic-compatible
endpoint. ``engines.py`` accepts it only at a plain http address on this machine or at host.docker.internal. Its CLI gets
the placeholder ``NO_KEY_TOKEN`` as the bearer token; everything else above is unchanged (the same empty folders, the same
allowlist, no ``ANTHROPIC_*`` name from this service, no Claude sign-in in reach). Nothing is replaced in its output,
because the placeholder is not a secret.

WHAT THE PROBE CAN SAY. There is no free health call on an arbitrary gateway: any request to it is a request it may
bill, count or refuse. So the probe is "the CLI is installed (``claude --version``, run with no key and no base URL
in its environment) and a usable key is configured". It says exactly that and nothing about whether the gateway
answers: the first real turn does, and its failure is classified like any other (``claude_cli.turn_failure``).
A key-free entry is the one place where this module asks an address itself: ``answers_on_this_machine`` sends one
``GET /api/version`` to the entry's own host and port, for at most two seconds, with no key and no body. Any HTTP status
line counts as an answer; silence, a refused connection and a reply that is not HTTP do not.

WHAT IT CANNOT PROMISE. Which model answers, and how well it calls tools, is the gateway's. Anthropic and OpenRouter
do not promise it for a non-Claude model, so an entry's ``tier`` defaults to C and the router's quality floor keeps
a skill that needs A or B off it. ``capabilities`` says what the CLI can do mechanically, not what the model behind
the endpoint does reliably.
"""

from __future__ import annotations

import dataclasses
import asyncio
import json
import logging
import os
import re
import sys
import tempfile
from collections.abc import Mapping
from contextlib import suppress
from pathlib import Path
from urllib.parse import urlsplit

from . import agui, claude_cli
from . import masking
from .claude_engine import MAX_STDERR, PIPE_DRAIN_SECONDS, _not_the_engines, mcp_state, pictures_on
from .engine_adapter import (
    COULD_NOT_RUN,
    NOT_ANSWERING,
    NOT_INSTALLED,
    TIMED_OUT,
    EngineAdapter,
    Finished,
    Gate,
    Health,
    Outcome,
    ProbeResult,
    Sink,
    TurnContext,
    Usage,
)
from .engine_errors import EngineLimit, describe
from . import spend_guard
from .engine_prices import UsageMeter, paid_usage
from .engines import (
    COMPATIBLE_KIND,
    Engine,
    EnginesConfig,
    exclusion_reason,
    first_answer_limit,
    in_hidden_folder,
    is_google_ai_studio,
    is_local_host,
    is_openrouter,
    paid_gateway_refused,
    parse_secret_ref,
)
from .failure_classifier import AUTH, LIMIT_KINDS, RATE_LIMIT, TRANSIENT, UNKNOWN, Failure, classify_failure, is_upstream_rate_limit
from .stream_json import Final, StreamParser
from .system_role_proxy import SystemRoleProxy

log = logging.getLogger("freeduet.compatible_engine")

#: A key is a bearer token as RFC 6750 writes it, which is how it travels: letters, digits and `- . _ ~ + /`, then any
#: number of `=`. It has no space, quote, brace or comma, so a file that holds a sign-in (JSON) or any other text is
#: never a key, whatever its size. At least 8 characters (a shorter one cannot be scrubbed safely: it would be found
#: inside the stream's own field names) and at most 512.
KEY_SHAPE = re.compile(r"[A-Za-z0-9\-._~+/]+=*")
KEY_MIN_LENGTH, KEY_MAX_LENGTH = 8, 512
#: A key file larger than this is not a key file.
KEY_FILE_MAX_BYTES = 4096
#: What a Claude plan's own tokens start with: the long-lived token `claude setup-token` prints, and the refresh token
#: kept beside it. Neither is ever a gateway key, and sending one to a third party would hand over a subscription
#: credential.
SUBSCRIPTION_TOKEN_MARKERS = ("sk-ant-oat", "sk-ant-ort")
REDACTED = "[key]"
#: The bearer token of a key-free entry (`no_key: true`). It is not a secret: it is written in this file, and a local server
#: that takes no key ignores it (docs.ollama.com/api/anthropic-compatibility: "required but ignored"). Setting it as the bearer
#: is also what keeps the CLI from looking for a sign-in of its own.
NO_KEY_TOKEN = "no-key-needed"
#: What a key-free entry's probe asks its own address for: Ollama's documented version route (docs.ollama.com/api-reference/
#: get-version), which takes no key and does no model work, and the time it may take.
LOCAL_PROBE_PATH = "/api/version"
LOCAL_PROBE_SECONDS = 2.0

#: What the CLI process may see of this service's environment: the Claude engine's allowlist, without the two names
#: that say where a Claude sign-in lives. Every ANTHROPIC_* name is absent by construction.
PASSED_ENV = tuple(name for name in claude_cli.PASSED_ENV if name not in {"HOME", "CLAUDE_CONFIG_DIR"})
#: Settings Claude Code documents for a gateway (code.claude.com, environment variables): no other traffic than the
#: requests to the gateway (updates, telemetry, error reports, surveys), and no pre-release `anthropic-beta` header or
#: body field, which is what a gateway that does not know them answers with a 400.
#: `CLAUDE_CODE_MAX_RETRIES` (code.claude.com, errors, "Tune retry behavior"; default 10): a gateway that answers 401 is
#: asked again, with growing waits, for about two minutes before the CLI gives up (seen against a loopback test
#: double, CLI 2.1.325). A turn that has another engine to go to cannot wait that long, and a refused key does not
#: pass. Two retries ride out a blip and then fail, so the router can move on.
#: `CLAUDE_CODE_MCP_ALLOWLIST_ENV` (same page): the bridge, the only MCP server, is started with a baseline environment
#: plus the port and secret its entry names, and not with the CLI's own environment, which here holds the gateway key.
#: Seen with the real CLI 2.1.325: the bridge still gets its port and secret, and no `ANTHROPIC_*` name or key. A CLI that
#: does not know the name ignores it, and the bridge then inherits the environment as it does on the Claude engine.
#: `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` is NOT set: it makes the CLI refuse to start unless `bubblewrap` is installed.
GATEWAY_ENV = {
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1",
    "CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS": "1",
    "CLAUDE_CODE_MAX_RETRIES": "2",
    "CLAUDE_CODE_MCP_ALLOWLIST_ENV": "1",
}
#: Every model name the CLI may ask for (the main one, the aliases, and the small one it uses for background work) is
#: the one model the entry names: a default name such as a Claude model id would not exist on the gateway.
MODEL_VARIABLES = (
    "ANTHROPIC_MODEL",
    "ANTHROPIC_DEFAULT_OPUS_MODEL",
    "ANTHROPIC_DEFAULT_SONNET_MODEL",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL",
    "ANTHROPIC_SMALL_FAST_MODEL",  # D107: the older name of the background model
    "CLAUDE_CODE_SUBAGENT_MODEL",  # D107: a sub-agent asks for the entry's model too
)
HOME_FOLDER = "gateway-home"
CONFIG_FOLDER = "gateway-config"


class NoKey(ValueError):
    """The entry names no usable key. Carries no value, and no name of where it looked."""


def _inside(path: str, folder: str | None) -> bool:
    """Whether ``path`` is ``folder`` or lies below it, symbolic links resolved. Looks at names only: it opens nothing."""
    if not folder:
        return False
    base = os.path.realpath(folder).rstrip("/")
    if sys.platform == "win32":  # D293: backslashes, and names that differ only in case are the same name
        path, base = os.path.normcase(path), os.path.normcase(base).rstrip("\\")
        return path == base or path.startswith(base + "\\")
    return path == base or path.startswith(base + "/")


def read_key(reference: str | None, environ: Mapping[str, str]) -> str | None:
    """The key ``reference`` names, or None when there is none or it is not usable. Never raises, and never says
    what it read: not in an exception, not in a log line.

    A file is opened only after its real path (links resolved) is known to lie in no folder whose name starts with a
    dot and not in this service's own ``CLAUDE_CONFIG_DIR``: a Claude sign-in is kept in such a place, and this module
    never opens it, whatever engines.yaml names. What was read must then look like a key (``KEY_SHAPE``) and must not
    be a Claude plan token."""
    parsed = parse_secret_ref(reference)
    if parsed is None:
        return None
    scheme, where = parsed
    try:
        if scheme == "env":
            raw = environ.get(where) or ""
        else:
            path = os.path.realpath(where)
            if in_hidden_folder(path) or _inside(path, environ.get("CLAUDE_CONFIG_DIR")):
                return None
            with open(path, "rb") as handle:
                data = handle.read(KEY_FILE_MAX_BYTES + 1)
            if len(data) > KEY_FILE_MAX_BYTES:
                return None
            raw = data.decode("ascii")
    except (OSError, UnicodeDecodeError, ValueError):
        return None
    key = raw.strip()
    if not KEY_MIN_LENGTH <= len(key) <= KEY_MAX_LENGTH or not KEY_SHAPE.fullmatch(key):
        return None
    if any(marker in key for marker in SUBSCRIPTION_TOKEN_MARKERS):
        return None
    return key


class Scrubber:
    """Replaces the key with ``[key]`` wherever a captured output holds it: the exact value, and the form it takes
    inside a JSON string. What it does not recognise is a key that was changed on its way out (cut in two, encoded)."""

    def __init__(self, key: str | None):
        """``None`` for a key-free entry: its placeholder is not a secret, so nothing is replaced."""
        forms = sorted({key, json.dumps(key)[1:-1]}, key=len, reverse=True) if key else []
        self._text = tuple(forms)
        self._data = tuple(form.encode("utf-8") for form in forms)

    def text(self, value: str) -> str:
        for form in self._text:
            value = value.replace(form, REDACTED)
        return value

    def data(self, value: bytes) -> bytes:
        for form in self._data:
            value = value.replace(form, REDACTED.encode("utf-8"))
        return value


#: D108. The CLI's own waits, which it honours from its environment: the whole request (default 600 s, and it retries
#: after) and the wait for the first byte. A local model that reads a long prompt first needs them as long as the router's.
PATIENCE_VARIABLES = ("API_TIMEOUT_MS", "CLAUDE_STREAM_FIRST_BYTE_TIMEOUT_MS", "CLAUDE_STREAM_IDLE_TIMEOUT_MS")
PATIENCE_SLACK_SECONDS = 60.0


def patience_env(engine: Engine) -> dict[str, str]:
    """Nothing for a cloud engine or a login (their limits are never lengthened); for a local model, the three waits
    set to its first-answer limit and a minute."""
    limit = first_answer_limit(engine)
    if limit is None:
        return {}
    milliseconds = str(int((limit + PATIENCE_SLACK_SECONDS) * 1000))
    return {name: milliseconds for name in PATIENCE_VARIABLES}


def _passed_env(source: Mapping[str, str], windows: bool | None = None) -> dict[str, str]:
    """What the allowlist lets through. D293: on Windows the names are one per name ignoring case (the first spelling
    stays), because a mapping that ignores case answers both `NO_PROXY` and `no_proxy` and the child would get two
    spellings of one variable. Elsewhere exactly what it was."""
    windows = sys.platform == "win32" if windows is None else windows
    env = {name: source[name] for name in PASSED_ENV if source.get(name)}
    return claude_cli._one_per_name_ignoring_case(env) if windows else env


def _bypass_proxy(env: dict[str, str], host: str, windows: bool | None = None) -> None:
    """A gateway on this machine is not reached through the service's proxy: add its host to NO_PROXY, when a proxy is set.
    D293: on Windows `NO_PROXY` and `no_proxy` are one variable, so one spelling is written: the one already there, else NO_PROXY."""
    windows = sys.platform == "win32" if windows is None else windows
    if not any(env.get(name) for name in ("HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy")):
        return
    entry = f"[{host}]" if ":" in host else host
    spellings = ("NO_PROXY", "no_proxy")
    if windows:
        spellings = (next((name for name in ("no_proxy", "NO_PROXY") if name in env), "NO_PROXY"),)
    for name in spellings:
        names = [part.strip() for part in env.get(name, "").split(",") if part.strip()]
        if entry not in names:
            names.append(entry)
        env[name] = ",".join(names)


# D293. On Windows a child finds a sign-in under USERPROFILE, APPDATA and LOCALAPPDATA, not under HOME alone.
_WINDOWS_PROFILE_FOLDERS = {"USERPROFILE": "profile", "APPDATA": "appdata", "LOCALAPPDATA": "localappdata"}
_WINDOWS_PROFILE_DROPPED = ("HOMEDRIVE", "HOMEPATH")


def _private_homes(directory: Path, windows: bool | None = None) -> dict[str, str]:
    """An empty ``HOME`` and an empty ``CLAUDE_CONFIG_DIR`` inside ``directory``: the child finds no sign-in anywhere.
    On Windows (D293) also an empty USERPROFILE, APPDATA and LOCALAPPDATA there; see ``_without_profile`` for the names to drop."""
    windows = sys.platform == "win32" if windows is None else windows
    home, config = directory / HOME_FOLDER, directory / CONFIG_FOLDER
    folders = {"HOME": home, "CLAUDE_CONFIG_DIR": config}
    if windows:
        folders.update({name: directory / f"gateway-{leaf}" for name, leaf in _WINDOWS_PROFILE_FOLDERS.items()})
    for folder in folders.values():
        folder.mkdir(mode=0o700, exist_ok=True)
    return {name: str(folder) for name, folder in folders.items()}


def _with_private_homes(env: dict[str, str], directory: Path, windows: bool | None = None) -> dict[str, str]:
    """``env`` with the private folders of ``_private_homes`` in, and on Windows without the home drive and path (D293)."""
    windows = sys.platform == "win32" if windows is None else windows
    kept = {name: value for name, value in env.items() if not (windows and name.upper() in _WINDOWS_PROFILE_DROPPED)}
    return {**kept, **_private_homes(directory, windows)}


def turn_verdict(parser: StreamParser, stderr: str = "", exit_code: int | None = None, openrouter: bool = False) -> Failure | None:
    """How the turn went, for the breaker and for the person: None when the CLI answered, else the classifier's verdict
    on what the CLI said (``claude_cli.turn_failure``), with the HTTP status the CLI reports (``api_error_status``)
    asked when the words alone say nothing. The status is what tells a gateway's 502 or 400 from a failure nobody can
    name; the Claude engine never needed it.

    A 403 is not taken for a refused key. The CLI calls every 403 ``authentication_failed``, and OpenRouter's
    documentation lists a 403 as insufficient permissions, a guardrail block or a moderation flag, which are
    facts about one request: signing the engine out for it would be a guess. Only a 401 is a refused key."""
    failure = claude_cli.turn_failure(parser, stderr, exit_code)
    if failure is None:
        return None
    status = parser.api_error_status
    if status == 403:
        return Failure(UNKNOWN)
    if openrouter and failure.kind == RATE_LIMIT and is_upstream_rate_limit(" ".join(part for part in (_reported(parser), stderr) if part)):
        # D121: the model's own provider limited it, behind OpenRouter (only its wording is read; another gateway keeps the wait it
        # stated); waiting a little does not help, so no wait is carried.
        return dataclasses.replace(failure, retry_at=None, upstream=True)
    if failure.kind == UNKNOWN and status is not None:
        said = " ".join(part for part in (_reported(parser), stderr) if part)
        return classify_failure(said, status=status)
    return failure


def _reported(parser: StreamParser) -> str:
    """What the CLI said about how the turn ended, once: its result text and the API error it reported are usually
    the same sentence."""
    parts: list[str] = []
    for part in (parser.final.text if parser.final else None, parser.api_error):
        if part and part not in parts:
            parts.append(part)
    return " ".join(parts)


def note_result(health: Health, parser: StreamParser, openrouter: bool = False, pictures=()) -> None:
    """The CLI's result line was read: say how the turn went. Only notes; whatever goes wrong here is swallowed, because
    the turn must run exactly as it would have before anyone recorded it (as ``claude_engine.note_result``)."""
    try:
        failure = turn_verdict(parser, openrouter=openrouter)
    except Exception:  # noqa: BLE001
        return
    health.failure = _not_the_engines(failure, pictures)  # D281: a turn with pictures that failed is a refused request
    health.answered = health.answered or failure is None


def note_stream_end(
    health: Health, parser: StreamParser, said: str, exit_code: int | None, openrouter: bool = False, pictures=()
) -> None:
    """The output ended with no result line: the verdict is what the CLI said on stderr and how it exited."""
    try:
        if parser.final is not None:
            return  # the result line already said how it went
        health.failure = _not_the_engines(turn_verdict(parser, said, exit_code, openrouter), pictures)
    except Exception:  # noqa: BLE001
        return


def note_usage(health: Health, parser: StreamParser) -> None:
    """The token counts the CLI printed, as far as it did, go to ``health.usage`` for the spend ledger: tokens only, never a
    cost (see the module docstring). Called however the turn ends, so a segment that stops the engine before its result line
    still leaves what the stream had said. Swallows whatever goes wrong, as ``note_result`` does."""
    try:
        used = parser.usage()
        if used is not None:
            cached = parser.cache_usage() or (None, None)
            health.usage = Usage(input_tokens=used[0], output_tokens=used[1], cache_read_tokens=cached[0], cache_write_tokens=cached[1])
    except Exception:  # noqa: BLE001
        return


def note_paid_usage(health: Health, meter: UsageMeter, engine: Engine, entry: object = None) -> None:
    """D287. A PAID engine's turn: what the provider returned for every request of the turn (``meter``, filled by the hop), and the
    cost worked out from it with the price of this exact model (:func:`engine_prices.paid_usage`). A turn in which no request reached
    the provider with success reports nothing (nothing was billed). A request that returned no usage, or a model with no price, leaves
    the cost unknown, and the ledger holds the engine. Swallows whatever goes wrong, as ``note_usage`` does."""
    try:
        used = paid_usage(meter, engine.base_url, engine.model, entry)
        if used is not None:
            health.usage = used
    except Exception:  # noqa: BLE001
        return


def failure_event(
    parser: StreamParser, label: str, scrub: Scrubber, stderr: str = "", exit_code: int | None = None, *, keyless: bool = False,
    openrouter: bool = False, pictures=(),
) -> dict | None:
    """The RUN_ERROR this turn ended in, or None when it answered. The verdict is :func:`turn_verdict`, so what the
    person is told and what the breaker records are one; the words are this engine's label and the gateway's,
    scrubbed. A refused key is not Claude's sign-in: the message never carries ``OPENBOT_MODEL_AUTH_REQUIRED``, which
    would send the person to a Claude login that has nothing to do with it. ``stderr`` is text already scrubbed."""
    failure = turn_verdict(parser, stderr, exit_code, openrouter)
    if failure is None:
        return None
    reported = claude_cli.without_pictures(_reported(parser), pictures)  # D281: never a byte of a picture in what the chat shows
    stderr = claude_cli.without_pictures(stderr, pictures)
    if failure.kind == AUTH:
        if keyless:
            message = (
                f"{label} refused the request, and its entry says it takes no key (`no_key: true` in engines.yaml). If that "
                "endpoint asks for a key, write `credential_secret_ref` for it instead, then send your message again."
            )
        else:
            message = (
                f"{label} did not accept its key. Check the key that `credential_secret_ref` names in engines.yaml, "
                "then send your message again."
            )
        return agui.run_error(scrub.text(message))
    if failure.kind in LIMIT_KINDS:
        said = masking.cut(" ".join((reported or stderr).split()), 300)
        limit = EngineLimit(kind=failure.kind, resets_at=failure.retry_at, said=said)
        return agui.run_error(scrub.text(describe(label, limit)), claude_cli.limit_code(failure.kind))
    # D457: the verdict above is the engine's own; `unavailable_code` adds that nothing in it refuses the request.
    code = claude_cli.unavailable_code(reported or stderr, parser.api_error_status) if failure.kind == TRANSIENT else None
    if reported:
        return agui.run_error(scrub.text(f"{label} could not finish this turn: {claude_cli._clip(reported)}"), code)
    exit_said = f" (exit code {exit_code})" if exit_code not in (None, 0) else ""
    return agui.run_error(f"{label} ended without an answer{exit_said}.", code)


async def _answered(host: str, port: int, request: bytes) -> bool:
    """One request on one connection, read as far as the status line: True when the reply starts like HTTP."""
    reader, writer = await asyncio.open_connection(host, port)  # a direct connection: no proxy is ever used
    try:
        writer.write(request)
        await writer.drain()
        status = await reader.readline()
    finally:
        writer.close()
        with suppress(Exception):
            await writer.wait_closed()
    return status.startswith(b"HTTP/1.")


async def answers_on_this_machine(base_url: str | None, seconds: float = LOCAL_PROBE_SECONDS) -> bool:
    """Whether a key-free endpoint answers HTTP within ``seconds``: ``GET /api/version`` on the entry's own host and port,
    with no key and no body. Any status line is an answer, because a server that lacks that route still answers; a refused
    connection, a silence past the bound and a reply that is not HTTP are not. Only an address on this machine is ever
    asked (``engines.py`` allows nothing else for such an entry), no redirect is followed. Never raises."""
    try:
        parts = urlsplit(base_url or "")
        host = parts.hostname
        if parts.scheme != "http" or not is_local_host(host):
            return False
        port = parts.port or 80
        shown = f"[{host}]" if ":" in host else host
        request = (
            f"GET {parts.path.rstrip('/')}{LOCAL_PROBE_PATH} HTTP/1.1\r\nHost: {shown}:{port}\r\nConnection: close\r\n\r\n"
        ).encode("ascii")
        return await asyncio.wait_for(_answered(host, port, request), seconds)
    except Exception:  # noqa: BLE001 - asked in a failure path: whatever went wrong, it did not answer
        return False


class CompatibleEngine(EngineAdapter):
    kind = COMPATIBLE_KIND
    capabilities = frozenset({"tools", "approvals", "mcp"})

    def __init__(self, engine: Engine, config: EnginesConfig, binary: str | None = None):
        """One configured entry. ``config`` is read only to ask, at the start of every turn, whether the entry may run
        at all (``exclusion_reason``): the person's switch and the refusal of a paid gateway are checked here as well as
        by the router, so no caller can run a refused engine. ``binary`` is for tests, as on ``ClaudeEngine``."""
        self.key = engine.id
        self.label = engine.id  # the person's own name for it, as written in engines.yaml
        self._engine, self._config, self._binary = engine, config, binary
        self._spend: tuple | None = None  # D287: (ledger, limits), set by the router for a paid engine
        self._stopped: str | None = None

    def masked(self) -> bool:
        return masking.should_mask(self._engine)  # D400: its hop masks; D440: the segment masks first, before the cleaning

    def hold_to(self, ledger, limits) -> None:
        """D287. The router attaches the ledger and the limits this paid engine is held to; the hop asks it before every request."""
        self._spend = (ledger, limits)

    # -- the process's environment ---------------------------------------------------------------

    def _environment(self, source: Mapping[str, str], key: str) -> dict[str, str]:
        """The allowlist, the fixed settings, then the entry's own endpoint, key and model. The base is from the
        entry, never from ``source``; the key is the one argument."""
        env = _passed_env(source)
        env.update(claude_cli.FIXED_ENV)
        env.update(GATEWAY_ENV)
        env.update(patience_env(self._engine))  # D108
        base_url = self._engine.base_url or ""
        env["ANTHROPIC_BASE_URL"] = base_url
        env["ANTHROPIC_AUTH_TOKEN"] = key  # sent as `Authorization: Bearer`
        env["ANTHROPIC_API_KEY"] = ""  # blank on purpose: the other credential variable would take precedence
        for name in MODEL_VARIABLES:
            env[name] = self._engine.model or ""
        host = urlsplit(base_url).hostname
        if host and is_local_host(host):
            _bypass_proxy(env, host)
        return env

    def _token(self, source: Mapping[str, str]) -> str | None:
        """The bearer token the CLI is started with: the placeholder of a key-free entry, else the key the entry names.
        None when the entry names no usable key, and then the CLI is not started."""
        if self._engine.no_key:
            return NO_KEY_TOKEN
        return read_key(self._engine.credential_secret_ref, source)

    def child_env(self, source: dict[str, str] | None = None) -> dict[str, str]:
        """The environment the CLI is started with, less the two private folders ``run_turn`` adds. Raises
        :class:`NoKey` when the entry names no usable key, because a CLI started without one would have nothing to
        authenticate with but whatever sign-in it could find."""
        source = os.environ if source is None else source
        key = self._token(source)
        if key is None:
            raise NoKey(f"{self.label} has no usable key")
        return self._environment(source, key)

    # -- the probe -------------------------------------------------------------------------------

    async def probe(self) -> ProbeResult:
        """Installed, its version, and ``signed_in`` meaning "a usable key is configured" (for a key-free entry: that its own
        address answered). Never a model call and never a request to a gateway. The probe's one request of its own is
        ``GET /api/version`` to a key-free entry's address on this machine; otherwise ``claude --version`` only, with no key
        and no base URL in its environment. Never raises."""
        try:
            return await self._probe()
        except Exception:  # noqa: BLE001 - asked in a failure path: whatever went wrong, the answer is "could not tell"
            return ProbeResult(problem=COULD_NOT_RUN)

    async def _probe(self) -> ProbeResult:
        loop = asyncio.get_running_loop()
        deadline = loop.time() + claude_cli.PROBE_TIMEOUT_SECONDS
        has_key = read_key(self._engine.credential_secret_ref, os.environ) is not None
        with tempfile.TemporaryDirectory(prefix="freeduet-probe-") as folder:
            base = Path(folder)
            work = base / "work"
            work.mkdir()
            env = _passed_env(os.environ)
            env.update(claude_cli.FIXED_ENV)
            env = _with_private_homes(env, base)
            binary = self._binary or claude_cli.claude_bin()
            try:
                printed = await claude_cli._short([binary, *claude_cli.VERSION_ARGS], work, deadline - loop.time(), env)
            except claude_cli._NotStarted:
                return ProbeResult(installed=False, problem=NOT_INSTALLED)
            except TimeoutError:
                return ProbeResult(problem=TIMED_OUT)
        version = claude_cli._version_of(printed)
        if self._engine.no_key:
            # A key-free endpoint has no sign-in to check: "signed in" here means that its own address answered.
            if await answers_on_this_machine(self._engine.base_url, LOCAL_PROBE_SECONDS):
                return ProbeResult(installed=True, version=version, signed_in=True)
            return ProbeResult(installed=True, version=version, problem=NOT_ANSWERING)
        return ProbeResult(installed=True, version=version, signed_in=has_key)

    # -- the turn --------------------------------------------------------------------------------

    def _refusal(self) -> str | None:
        reason = exclusion_reason(self._engine, self._config)
        if reason is None:
            return None
        if paid_gateway_refused(self._engine, self._config):
            return reason  # the whole sentence: it names the entry and says what works
        return f"{self.label} is not used: {reason}."

    async def run_turn(self, ctx: TurnContext, sink: Sink, gate: Gate) -> Outcome:
        health = ctx.diagnostics.health
        refusal = self._refusal()
        if refusal is not None:
            # The person's switch (or the refusal of a paid gateway), not the engine's health: nothing is recorded
            # against it, and nothing was started, so nothing was billed.
            if paid_gateway_refused(self._engine, self._config):
                log.warning("%s", refusal)
            return Outcome(agui.run_error(refusal))
        key = self._token(os.environ)
        if key is None:
            health.failure = Failure(AUTH)
            log.warning("engine %s: its credential_secret_ref names no usable key; no turn was started", self.key)
            return Outcome(
                agui.run_error(
                    f"{self.label} has no key it can use. Set the key that `credential_secret_ref` names in "
                    "engines.yaml, then send your message again."
                )
            )
        keyless = self._engine.no_key
        via_openrouter = is_openrouter(self._engine.base_url)  # D121: only OpenRouter's wording of an upstream limit is read
        scrub = Scrubber(None if keyless else key)
        paid = self._engine.billing == "metered"
        meter = UsageMeter() if paid else None  # D287: every request of this turn is counted at the hop
        if paid and self._spend is None:
            # D287: a paid engine the ledger does not hold to the limits (the router attaches it) is never started.
            return Outcome(agui.run_error(f"{self.label} is not held to your limits, so FreeDuet did not start it."))
        entry = spend_guard.track(meter, self._engine.base_url, self._engine.model) if meter is not None else None
        guard = (lambda: spend_guard.stop_reason(self._spend[0], self._spend[1], self.label)) if entry is not None else None
        parser = StreamParser()
        stderr = bytearray()  # raw, bounded, and only ever read through said()
        tasks: set[asyncio.Task] = set()
        readers: tuple[asyncio.Task, ...] = ()
        process = None
        proxy: SystemRoleProxy | None = None

        # D281: the same rule as Claude Code: pictures only when the turn has them to show, the switch is on, and the entry says so.
        pictures = ctx.pictures if ctx.picture_prompt is not None and pictures_on() and self._engine.pictures else ()

        def said() -> str:
            # The picture's bytes are taken out before the key is scrubbed and before anything logs or shows the text.
            return scrub.text(claude_cli.without_pictures(bytes(stderr).decode("utf-8", errors="replace"), pictures))

        def log_the_end() -> None:
            if stderr and parser.final is None:
                if pictures:
                    log.info("%s wrote %d bytes on stderr (not logged: the turn carried pictures)", self.key, len(stderr))
                else:
                    log.info("%s stderr: %s", self.key, said()[-2000:])
            if parser.unavailable:
                # The call went nowhere: the CLI answered it itself, so no stored transcript shows it.
                about = ctx.diagnostics
                log.warning(
                    "%s answered \"No such tool available\" for %s (called as %s; handed to OpenBot: %s): "
                    "this %s run offered only %s; mcp: %s (thread %s, run %s)",
                    self.key,
                    ", ".join(parser.unavailable),
                    ", ".join(parser.unavailable_as),
                    ", ".join(about.handed_over) or "nothing",
                    "hand-off" if about.handoff() else "person's",
                    ", ".join(sorted(about.offered)) or "no tool",
                    mcp_state(parser, about.offered),
                    about.thread_id,
                    about.run_id,
                )

        def cap_event():
            # D287: the hop refused a request because the cap was reached during this turn: the person is told that, in its words.
            return agui.run_error(proxy.stopped) if proxy is not None and proxy.stopped else None

        ctx.diagnostics.at_close.append(log_the_end)
        try:
            config = claude_cli.write_mcp_config(ctx.directory, gate.port, gate.secret)
            command = claude_cli.build_command(
                self._binary or claude_cli.claude_bin(), config, ctx.system, ctx.directory, pictures=bool(pictures), replace_system=ctx.light
            )
            env = _with_private_homes(self._environment(os.environ, key), ctx.directory)
            # D105: the CLI sends its environment section as a message with role "system"; an endpoint such as Ollama
            # refuses that. A loopback hop of this turn moves it into the top-level `system` field and changes nothing else.
            host = urlsplit(self._engine.base_url or "").hostname
            # D107: an OpenRouter entry that says free is pinned to its one model at the hop, with no fallback keys in the body.
            live = self._engine.format == "gemini-live"  # D277: Gemini Live's WebSocket; the hop speaks it and keeps the turn's sessions
            openai_format = self._engine.format == "openai"  # D273: the hop translates; the model is pinned to the entry's one
            pinned = (
                self._engine.model
                if openai_format or live or paid or (self._engine.billing == "free" and is_openrouter(self._engine.base_url))
                else None  # D287: a paid engine asks for the one model that was priced, whatever the CLI asks for
            )
            patience = first_answer_limit(self._engine)  # D108: None for anything that is not a local model
            proxy = await SystemRoleProxy(
                self._engine.base_url or "",
                use_environment_proxy=not (host and is_local_host(host)),
                pinned_model=pinned,
                openai_format=openai_format,
                gemini_live_model=self._engine.model if live else None,
                thought_signatures=openai_format and is_google_ai_studio(self._engine.base_url),  # D276
                google_limits=(openai_format or live) and is_google_ai_studio(self._engine.base_url),  # D280
                read_seconds=max(900.0, patience + PATIENCE_SLACK_SECONDS) if patience is not None else 900.0,
                meter=meter,
                guard=guard,
                cache_prompt=bool(openai_format and host and is_local_host(host)),  # a local server only (llama-server's switch)
                drop_billing_header=bool(not openai_format and not live and host and is_local_host(host)),  # D316: a local Anthropic-format server only
                mask=masking.should_mask(self._engine),  # D400: keys and personal data hidden for an engine that is not on this computer
            ).__aenter__()
            env["ANTHROPIC_BASE_URL"] = proxy.url
            _bypass_proxy(env, "127.0.0.1")
            try:
                process = await claude_cli.start(command, ctx.work, env)
            except OSError:
                return Outcome(agui.run_error(f"{self.label} cannot start: the Claude Code CLI is not installed in this service."))
            except claude_cli.start_guard.StartRefused as refused:
                return Outcome(agui.run_error(str(refused)))
            sink.started()
            if pictures:
                # Counts and types only: never a byte of a picture, and never a name the person gave it.
                log.info(
                    "%s gets %d picture(s) as stream-json input (%s, %d bytes; thread %s, run %s)",
                    self.key, len(pictures), ", ".join(sorted({p.media_type for p in pictures})),
                    sum(p.size for p in pictures), ctx.diagnostics.thread_id, ctx.diagnostics.run_id,
                )

            async def feed_stdin():
                with suppress(BrokenPipeError, ConnectionError):
                    # stdin only (D7): the pictures are in this one write and in no file, argument or variable of the CLI.
                    process.stdin.write(
                        claude_cli.picture_input(ctx.picture_prompt, pictures) if pictures else ctx.prompt.encode("utf-8")
                    )
                    await process.stdin.drain()
                    process.stdin.close()

            async def read_stdout():
                with suppress(ValueError, ConnectionError):  # ValueError: a line past MAX_LINE
                    while line := await process.stdout.readline():
                        for item in parser.feed(scrub.data(line)):
                            if isinstance(item, Final):
                                note_result(health, parser, via_openrouter, pictures)
                                item = Finished(item.text, lambda: cap_event() or failure_event(parser, self.label, scrub, keyless=keyless, openrouter=via_openrouter, pictures=pictures))
                            else:
                                health.answered = True  # a message started, text came, or a tool was called
                            await sink.put(item)
                await sink.end()

            async def read_stderr():
                while chunk := await process.stderr.read(65536):
                    stderr.extend(chunk)
                    del stderr[:-MAX_STDERR]

            stderr_task = asyncio.create_task(read_stderr())
            readers = (asyncio.create_task(read_stdout()), stderr_task)
            tasks.update(readers)
            tasks.add(asyncio.create_task(feed_stdin()))

            # The stream ends without a result line: wait for the exit, then say why.
            await asyncio.shield(readers[0])
            with suppress(TimeoutError):
                await asyncio.wait_for(process.wait(), 5)
            with suppress(TimeoutError, asyncio.CancelledError):
                await asyncio.wait_for(asyncio.shield(stderr_task), 2)
            note_stream_end(health, parser, said(), process.returncode, via_openrouter, pictures)
            return Outcome(
                cap_event()
                or failure_event(parser, self.label, scrub, said(), process.returncode, keyless=keyless, openrouter=via_openrouter, pictures=pictures)
                or agui.run_error(f"{self.label} ended without an answer.")
            )
        finally:
            if meter is None:
                note_usage(health, parser)  # whatever the stream said so far, even when the segment stops this engine early
            await claude_cli.stop(process)
            # The CLI's process group is gone: let its pipes reach end of file, so the subprocess
            # transport closes with the segment rather than some time after it.
            pending = [task for task in readers if not task.done()]
            if pending:
                await asyncio.wait(pending, timeout=PIPE_DRAIN_SECONDS)
            for task in list(tasks):
                task.cancel()
            for task in list(tasks):
                with suppress(asyncio.CancelledError, Exception):
                    await task
            if proxy is not None:
                await proxy.__aexit__(None, None, None)
            if meter is not None:
                # D287: the hop's own count, read once the hop has closed (a request still open then counts as unknown). The CLI's
                # stream is not used for a paid engine: it can miss the small background requests the CLI makes, which the provider
                # bills all the same.
                note_paid_usage(health, meter, self._engine, entry)
                spend_guard.ended(entry)
                if health.usage is None or getattr(health.usage, "settles", None) is None:
                    spend_guard.settle(entry)  # nothing to write down: it is not in flight any more


def adapters_from_config(config: EnginesConfig, binary: str | None = None) -> dict[str, EngineAdapter]:
    """One adapter for each ``anthropic-compatible`` entry that may run: on, not locked, and, if it is a paid gateway, one
    that meets :func:`engines.paid_gateway_gap` (the maintainer's switch, the person's words, cost reporting). A paid gateway
    that is switched on and does not is named in one log line, in the words the person is told, and given no adapter, so
    nothing can start it and it is not a link of any chain; the router still lists it, as refused (``refused_paid_gateways``).
    A default install has no such entry and gets none."""
    built: dict[str, EngineAdapter] = {}
    for engine in config.engines.values():
        if engine.kind != COMPATIBLE_KIND:
            continue
        reason = exclusion_reason(engine, config)
        if reason is not None:
            if paid_gateway_refused(engine, config):
                log.warning("%s", reason)
            continue
        built[engine.id] = CompatibleEngine(engine, config, binary)
    return built
