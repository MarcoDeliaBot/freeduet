"""Gemini Live as a member engine, through the written transcript of its spoken answer (D277), for the loopback hop.

WHY. Gemini 3.8 Live has no text output: Google closes a session that asks for ``responseModalities: ["TEXT"]`` with 1007 "The
requested combination of response modalities (TEXT) is not supported by the model" (measured 29 November 2026, 23:28 Berlin time,
on the maintainer's computer). It accepts ``["AUDIO"]`` with ``outputAudioTranscription``, and the transcription is the written text
of what it says. Its limits on the free tier (AI Studio, the maintainer's page): requests per minute and per day unlimited, 65K
tokens per minute. So a member's turn on it is: the CLI sends Anthropic Messages to the hop (D105), the hop speaks the Live
WebSocket, throws the audio away, and streams the transcription back as Anthropic text deltas.

WRITTEN FROM THE PUBLIC DOCUMENTATION of the Live API (``BidiGenerateContent``) and from what was measured live; no gateway code
was read or copied. The field names below are the ones Google documents: ``setup`` (``model``, ``generationConfig``,
``systemInstruction``, ``tools``, ``outputAudioTranscription``), ``clientContent`` (``turns``, ``turnComplete``), ``toolResponse``
(``functionResponses`` with ``id``, ``name``, ``response``), and from the server ``setupComplete``, ``serverContent``
(``outputTranscription``, ``generationComplete``, ``turnComplete``), ``toolCall`` (``functionCalls`` with ``id``, ``name``,
``args``), ``usageMetadata``, ``goAway``. The documentation pages could not be fetched in the session that wrote this (the fetch was
refused), so every field not in the live measurements is marked "to re-check" in docs/M1_PLAN.md (D277).

TOKENS. A member turn's prompt is about 35K tokens and the free tier allows 65K a minute, so sending the whole history on every
request of the CLI would allow about one step a minute. The hop therefore keeps the Live session open across the requests of ONE turn:
when a request is exactly what the session has already seen (a hash of every earlier message) plus the tool results for the calls it
is waiting for, only a ``toolResponse`` is sent. Anything else opens a new session with the whole history. Sessions are bounded
(a count, an idle time, Google's session time) and are all closed when the turn's hop closes.

WHAT NEVER LEAVES. The audio is read and dropped (never kept, never sent on). The key goes only in the ``x-goog-api-key`` header of
the WebSocket handshake to the one host the entry names, never in a URL, a log or an error.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import re
import time
from collections.abc import AsyncIterator
from contextlib import suppress
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlsplit

from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed, InvalidStatus, WebSocketException

from . import google_limits, openai_bridge as bridge
from .engines import GEMINI_LIVE_MODELS

log = logging.getLogger("freeduet.gemini_live")

#: websockets writes the whole handshake, headers included, at DEBUG level to the logger it is given (seen in the tests: the
#: `x-goog-api-key` line, and every message with the audio). This logger is held at WARNING so that never reaches a log.
_wire_log = logging.getLogger("freeduet.gemini_live.wire")
_wire_log.setLevel(logging.WARNING)

ENDPOINT_PATH = "/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"

#: The Live models that were measured to accept AUDIO output with ``outputAudioTranscription`` (29 Nov 2026, 23:28 Berlin time). A
#: ``*-live`` id that is not here is not offered and not accepted: it has not been shown to take that setup.
LIVE_MODELS = GEMINI_LIVE_MODELS

MAX_SESSIONS = 4  # open sessions per hop (one turn); the oldest is closed for a new one
IDLE_SECONDS = 180.0  # how long a session waits for the CLI's next request (a tool may take a while); then it is closed
MAX_SESSION_SECONDS = 540.0  # Google ends a connection after about ten minutes (to re-check): reuse stops a minute before
FIRST_BYTE_SECONDS = 60.0  # how long Google may be silent after a send: a stuck session fails instead of hanging
GENERATION_GRACE_SECONDS = 2.0  # after ``generationComplete``, how long to wait for ``turnComplete`` and the late transcription
MAX_MESSAGE_BYTES = 32 * 1024 * 1024  # one server message (audio comes in pieces; this is far above any)

#: D280. The most input tokens one request may carry, by model: the free tier lists 65K tokens a minute for gemini-3.8-live
#: (AI Studio's limits page, read by the maintainer on 30 November 2026), and a request of about 70,000 tokens was refused at once
#: while one of about 30,000 was answered. 60,000 is that limit less a margin for the estimate. A model that is not here has no
#: check. The hop estimates the tokens before it opens a session; a request over the limit is never sent to Google.
LIVE_INPUT_TOKEN_LIMITS = {"gemini-3.8-live": 60_000}
CHARS_PER_TOKEN = 3.5  # a rough, slightly cautious estimate for English and JSON text; an image counts IMAGE_TOKENS
IMAGE_TOKENS = 1_000

LIVE_NOTE = "Live (voice model; FreeDuet uses the written transcript of its spoken answer)"


def is_live_model(model: str | None) -> bool:
    return isinstance(model, str) and model in LIVE_MODELS


def endpoint(base_url: str) -> str:
    """The WebSocket address for an entry's base address: the same host, ``wss`` for https (``ws`` for a plain http address, which
    only a test or a local fake uses), and the documented path."""
    parts = urlsplit(base_url)
    return f"{'wss' if parts.scheme == 'https' else 'ws'}://{parts.netloc}{ENDPOINT_PATH}"


class LiveError(Exception):
    """A failure with the Anthropic error it maps to. ``message`` never holds the key or an address."""

    def __init__(self, status: int, kind: str, message: str, *, quota: bool = False):
        super().__init__(message)
        self.status, self.kind, self.message = status, kind, message
        #: D280: Google closed with a quota or limit sentence (not a bad key, not a bad request).
        self.quota = quota


_QUOTA = re.compile(r"quota|rate.?limit|resource.?exhausted|too many|limit exceeded|\blimit\b", re.IGNORECASE)
_AUTH = re.compile(r"api key|credential|unauthenticated|unauthorized", re.IGNORECASE)
_DENIED = re.compile(r"permission|denied|forbidden|not allowed", re.IGNORECASE)


def _clean(reason: str, key: str) -> str:
    text = (reason or "").replace(key, "[key]") if key else (reason or "")
    return text[:300]


def error_from_close(code: int | None, reason: str, key: str = "") -> LiveError:
    """A WebSocket close as an Anthropic error the router understands. 1007 (a bad setup or message) is a bad request and is not retried;
    1008 is read by Google's own words (a quota or limit switches engines, a key or permission problem is a key problem, anything
    else is a bad request); 1011, 1013, 1001, 1006 and every other close in the middle of a turn say the service is overloaded or
    gone, which switches to the next engine.

    D280: Google's quota sentence ("You exceeded your current quota ...") closed a session with a code other than 1008 on 30 November
    2026 (a request of about 70,000 tokens against a 65K-a-minute limit). Whatever the code, such a sentence is a RATE LIMIT, with
    the credit words taken out (`google_limits`): `engine_errors` reads those words as "no credits". ``quota`` says so, so `step` can
    tell a turn too big for Live from a limit reached in the middle of a turn."""
    text = _clean(reason, key)
    if code == 1007:
        return LiveError(400, "invalid_request_error", text or "Gemini Live refused the request")
    if code == 1008:
        if _AUTH.search(text):
            return LiveError(401, "authentication_error", text)
        if _QUOTA.search(text):
            return LiveError(429, "rate_limit_error", google_limits.rate_limit_text(text, "Gemini Live"), quota=True)
        if _DENIED.search(text):
            return LiveError(403, "permission_error", text)
        return LiveError(400, "invalid_request_error", text or "Gemini Live refused the request")
    if google_limits.is_quota_text(text):
        return LiveError(429, "rate_limit_error", google_limits.rate_limit_text(text, "Gemini Live"), quota=True)
    return LiveError(529, "overloaded_error", text or "Gemini Live closed the session (overloaded)")


def error_from_status(status: int, key: str = "") -> LiveError:
    code, body = bridge.error_for(status, "")
    return LiveError(code, body["error"]["type"], "Gemini Live did not accept the connection")


# ── The request, as Live messages ─────────────────────────────────────────────────────────────────


def _digest(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).hexdigest()[:20]


@dataclass
class Entry:
    """One message of the conversation, reduced to what the session has to know."""

    role: str  # "user" or "model"
    text: str = ""
    calls: list[tuple[str, str, dict]] = field(default_factory=list)  # (id, name, args) of a model turn
    results: list[tuple[str, str, bool]] = field(default_factory=list)  # (call id, text, is_error) of a user turn
    images: list[tuple[str, str]] = field(default_factory=list)  # (mime type, base64 data)

    def digest(self) -> str:
        if self.role == "model":
            return _digest(["m", self.text.strip(), [[c[0], c[1]] for c in self.calls]])
        return _digest(["u", self.text, [list(r) for r in self.results], [[m, _digest(d)] for m, d in self.images]])


@dataclass
class Plan:
    system: str
    declarations: list[dict]
    entries: list[Entry]
    config: str  # a hash of what a session is set up with: it must be the same for a session to be reused


def _declarations(tools: Any) -> list[dict]:
    out = []
    for tool in tools or []:
        if not isinstance(tool, dict) or not isinstance(tool.get("name"), str):
            continue
        declaration: dict = {"name": tool["name"]}
        if isinstance(tool.get("description"), str):
            declaration["description"] = tool["description"]
        schema = bridge._schema(tool.get("input_schema"))
        if isinstance(schema.get("properties"), dict) and schema["properties"]:
            # Measured live (29 Nov 2026): `parameters` refuses `additionalProperties` ("Unknown name"); `parametersJsonSchema` takes the
            # JSON schema as the CLI wrote it. A function with no arguments carries neither.
            declaration["parametersJsonSchema"] = schema
        out.append(declaration)
    return out


def plan_of(body: dict, model: str) -> Plan:
    system = body.get("system")
    system_text = system if isinstance(system, str) else bridge._text(bridge._blocks(system))
    entries: list[Entry] = []
    for message in body.get("messages") or []:
        if not isinstance(message, dict):
            continue
        blocks = bridge._blocks(message.get("content"))
        role = message.get("role")
        if role in ("system", "developer"):
            extra = bridge._text(blocks)
            system_text = f"{system_text}\n\n{extra}" if system_text and extra else system_text or extra
        elif role == "assistant":
            calls = [
                (str(b.get("id") or ""), str(b.get("name") or ""), b.get("input") if isinstance(b.get("input"), dict) else {})
                for b in blocks
                if b.get("type") == "tool_use"
            ]
            text = bridge._text(blocks)
            if text or calls:
                entries.append(Entry("model", text=text, calls=calls))
        elif role == "user":
            results, images = [], []
            for block in blocks:
                if block.get("type") == "tool_result":
                    inner = bridge._blocks(block.get("content"))
                    text = bridge._text(inner)
                    error = block.get("is_error") is True
                    results.append((str(block.get("tool_use_id") or ""), text or ("Error" if error else ""), error))
                elif block.get("type") == "image":
                    source = block.get("source") if isinstance(block.get("source"), dict) else {}
                    if source.get("type") == "base64" and isinstance(source.get("data"), str):
                        images.append((str(source.get("media_type") or "image/png"), source["data"]))
            text = "\n\n".join(b["text"] for b in blocks if b.get("type") == "text" and isinstance(b.get("text"), str) and b["text"])
            if text or results or images:
                entries.append(Entry("user", text=text, results=results, images=images))
    declarations = _declarations(body.get("tools"))
    return Plan(system_text, declarations, entries, _digest([model, system_text, declarations]))


def estimate_tokens(plan: Plan) -> int:
    """D280. A rough count of the input tokens that opening a session with this plan sends: the system text, the tool declarations and
    every message (text, tool calls and results as JSON), by `CHARS_PER_TOKEN`, and `IMAGE_TOKENS` for each image."""
    chars = len(plan.system) + len(json.dumps(plan.declarations, ensure_ascii=False))
    images = 0
    for entry in plan.entries:
        chars += len(entry.text)
        chars += sum(len(name) + len(json.dumps(args, ensure_ascii=False)) for _, name, args in entry.calls)
        chars += sum(len(text) for _, text, _ in entry.results)
        images += len(entry.images)
    return int(chars / CHARS_PER_TOKEN) + images * IMAGE_TOKENS


def too_big(detail: str) -> LiveError:
    """D280. The error for a turn that Live cannot take at the size it has: an invalid request (400), which the classifier reads as
    ``rejected``: the breaker counts nothing, and the router moves on to the next engine (this request is never sent to Google
    again in the turn). The words hold no limit, credit or timeout wording on purpose."""
    return LiveError(400, "invalid_request_error", f"Gemini Live cannot take this turn: it is too large for the input one request may carry ({detail}).")


def setup_message(plan: Plan, model: str) -> dict:
    setup: dict = {
        "model": model if model.startswith("models/") else f"models/{model}",
        "generationConfig": {"responseModalities": ["AUDIO"]},
        "outputAudioTranscription": {},
    }
    if plan.system:
        setup["systemInstruction"] = {"parts": [{"text": plan.system}]}
    if plan.declarations:
        setup["tools"] = [{"functionDeclarations": plan.declarations}]
    return {"setup": setup}


def _names(entries: list[Entry]) -> dict[str, str]:
    return {call_id: name for entry in entries for call_id, name, _ in entry.calls}


def _turn(entry: Entry, names: dict[str, str]) -> dict | None:
    parts: list[dict] = []
    if entry.role == "model":
        if entry.text:
            parts.append({"text": entry.text})
        parts += [{"functionCall": {"id": i, "name": n, "args": a}} for i, n, a in entry.calls]
        return {"role": "model", "parts": parts} if parts else None
    for call_id, text, error in entry.results:
        parts.append({"functionResponse": {"id": call_id, "name": names.get(call_id, ""), "response": {"error" if error else "output": text}}})
    if entry.text:
        parts.append({"text": entry.text})
    parts += [{"inlineData": {"mimeType": mime, "data": data}} for mime, data in entry.images]
    return {"role": "user", "parts": parts} if parts else None


def history_message(entries: list[Entry]) -> dict:
    names = _names(entries)
    turns = [turn for turn in (_turn(entry, names) for entry in entries) if turn]
    return {"clientContent": {"turns": turns, "turnComplete": True}}


def tool_response_message(entry: Entry, pending: dict[str, str]) -> dict:
    return {
        "toolResponse": {
            "functionResponses": [
                {"id": call_id, "name": pending.get(call_id, ""), "response": {"error" if error else "output": text}}
                for call_id, text, error in entry.results
            ]
        }
    }


# ── Sessions ──────────────────────────────────────────────────────────────────────────────────────


@dataclass
class Session:
    ws: Any
    config: str
    known: list[str]  # digests of every message the session has seen, and of the replies it made
    born: float
    last_used: float
    pending: dict[str, str] = field(default_factory=dict)  # call id -> name, the calls it waits for a result of
    busy: bool = False
    reusable: bool = True
    timer: asyncio.TimerHandle | None = None


@dataclass
class StepStats:
    """What one step cost, from Google's own ``usageMetadata`` (the last one of the step)."""

    new_session: bool
    prompt_tokens: int = 0
    response_tokens: int = 0
    total_tokens: int = 0
    seconds: float = 0.0


def _read_usage(message: dict, stats: StepStats) -> None:
    """Take Google's ``usageMetadata`` of a message, when it has one, into the step's numbers (a field it leaves out keeps its value)."""
    usage = message.get("usageMetadata")
    if isinstance(usage, dict):
        stats.prompt_tokens = int(usage.get("promptTokenCount") or stats.prompt_tokens)
        stats.response_tokens = int(usage.get("responseTokenCount") or stats.response_tokens)
        stats.total_tokens = int(usage.get("totalTokenCount") or stats.total_tokens)


class LiveHub:
    """The Live sessions of ONE turn (one per hop). ``step`` serves one request of the CLI as a stream of Anthropic events."""

    def __init__(
        self,
        base_url: str,
        model: str,
        *,
        use_environment_proxy: bool = False,
        max_sessions: int = MAX_SESSIONS,
        idle_seconds: float = IDLE_SECONDS,
        max_session_seconds: float = MAX_SESSION_SECONDS,
        first_byte_seconds: float = FIRST_BYTE_SECONDS,
        max_input_tokens: int | None = None,
        quota_on_first_is_too_big: bool = True,
    ):
        self._max_input = max_input_tokens if max_input_tokens is not None else LIVE_INPUT_TOKEN_LIMITS.get(model)  # D280
        self._first_quota_is_too_big = quota_on_first_is_too_big  # D280; the card's Test turns it off: it says "rate limited" as before
        self._uri = endpoint(base_url)
        self._model = model
        self._environment_proxy = use_environment_proxy
        self._max = max_sessions
        self._idle = idle_seconds
        self._life = max_session_seconds
        self._first = first_byte_seconds
        self._grace = GENERATION_GRACE_SECONDS
        self.sessions: list[Session] = []
        self.stats: list[StepStats] = []
        self.opened = 0
        self._closing: set[asyncio.Task] = set()

    # -- closing ---------------------------------------------------------------------------------

    def _drop(self, session: Session) -> None:
        """Forget a session and close its socket in the background (a step that is cancelled cannot await)."""
        if session.timer is not None:
            session.timer.cancel()
            session.timer = None
        session.reusable = False
        if session in self.sessions:
            self.sessions.remove(session)
        task = asyncio.get_running_loop().create_task(self._close_socket(session))
        self._closing.add(task)
        task.add_done_callback(self._closing.discard)

    @staticmethod
    async def _close_socket(session: Session) -> None:
        with suppress(Exception):
            await asyncio.wait_for(session.ws.close(), timeout=5)

    async def aclose(self) -> None:
        for session in list(self.sessions):
            self._drop(session)
        if self._closing:
            await asyncio.gather(*list(self._closing), return_exceptions=True)

    def _arm(self, session: Session) -> None:
        if session.timer is not None:
            session.timer.cancel()
        session.timer = asyncio.get_running_loop().call_later(self._idle, self._drop, session)

    # -- opening and finding ---------------------------------------------------------------------

    async def _open(self, plan: Plan, key: str) -> Session:
        while len(self.sessions) >= self._max:
            self._drop(min(self.sessions, key=lambda s: s.last_used))
        try:
            ws = await asyncio.wait_for(
                connect(
                    self._uri,
                    additional_headers={"x-goog-api-key": key},
                    max_size=MAX_MESSAGE_BYTES,
                    open_timeout=10,
                    logger=_wire_log,
                    proxy=True if self._environment_proxy else None,
                ),
                timeout=15,
            )
        except InvalidStatus as error:
            raise error_from_status(error.response.status_code, key) from None
        except (asyncio.TimeoutError, TimeoutError):
            raise LiveError(504, "api_error", "Gemini Live did not answer in time") from None
        except (OSError, WebSocketException):
            raise LiveError(502, "api_error", "Gemini Live could not be reached") from None
        session = Session(ws=ws, config=plan.config, known=[], born=time.monotonic(), last_used=time.monotonic())
        self.sessions.append(session)
        self.opened += 1
        try:
            await ws.send(json.dumps(setup_message(plan, self._model)))
            while True:
                message = await self._receive(session, key)
                if "setupComplete" in message:
                    break
        except BaseException:
            self._drop(session)
            raise
        return session

    def _reusable(self, session: Session, plan: Plan) -> Entry | None:
        """The one user message to send as a ``toolResponse``, when this session has seen exactly the request's earlier messages."""
        now = time.monotonic()
        if session.busy or not session.reusable or session.config != plan.config or not session.pending:
            return None
        if now - session.born > self._life or now - session.last_used > self._idle:
            return None
        digests = [entry.digest() for entry in plan.entries]
        known = len(session.known)
        if len(digests) != known + 1 or digests[:known] != session.known:
            return None
        last = plan.entries[-1]
        if last.role != "user" or last.text or last.images or {r[0] for r in last.results} != set(session.pending):
            return None
        return last

    # -- reading ---------------------------------------------------------------------------------

    async def _trailing_usage(self, session: Session, key: str, stats: StepStats) -> None:
        """D282. After a ``turnComplete`` with no usage: up to two more messages, each within the grace, looking for a ``usageMetadata``.
        A timeout or an error ends the wait quietly (the step is complete, only its count is missing); what else arrives is dropped."""
        for _ in range(2):
            try:
                message = await self._receive(session, key, self._grace)
            except LiveError:
                return
            _read_usage(message, stats)
            if stats.total_tokens or stats.prompt_tokens or stats.response_tokens:
                return

    async def _receive(self, session: Session, key: str, timeout: float | None = None) -> dict:
        """The next server message as a dict. Raises :class:`LiveError` for a close, a silent session or an unreadable message."""
        try:
            raw = await asyncio.wait_for(session.ws.recv(), timeout=timeout or self._first)
        except (asyncio.TimeoutError, TimeoutError):
            raise LiveError(504, "api_error", "Gemini Live did not answer in time") from None
        except ConnectionClosed as closed:
            frame = closed.rcvd
            raise error_from_close(frame.code if frame else 1006, frame.reason if frame else "", key) from None
        except WebSocketException:
            raise LiveError(529, "overloaded_error", "Gemini Live closed the session") from None
        try:
            message = json.loads(raw)
        except ValueError:
            raise LiveError(502, "api_error", "Gemini Live sent a message that is not JSON") from None
        if not isinstance(message, dict):
            raise LiveError(502, "api_error", "Gemini Live sent a message that is not an object")
        return message

    # -- one step --------------------------------------------------------------------------------

    async def step(self, body: dict, key: str) -> AsyncIterator[bytes]:
        """One request of the CLI. The first event is yielded when Google has answered (so a failure before that is raised as
        :class:`LiveError`, before any byte is sent to the CLI); a failure after that is raised too, and the hop turns it into an
        ``error`` event."""
        plan = plan_of(body, self._model)
        if not plan.entries:
            raise LiveError(400, "invalid_request_error", "the request has no message")
        started = time.monotonic()
        reuse = None
        session = next((s for s in self.sessions if (reuse := self._reusable(s, plan)) is not None), None)
        stats = StepStats(new_session=session is None)
        translator = bridge.StreamTranslator(self._model)
        text_parts: list[str] = []
        calls: list[tuple[str, str, dict]] = []
        finished = False
        started_events = False
        try:
            if session is None:
                last = plan.entries[-1]
                if last.role != "user":
                    raise LiveError(400, "invalid_request_error", "the request does not end with a user message")
                if self._max_input is not None:
                    # D280: opening a session sends the whole history. Over the model's per-minute input limit, Google would refuse it
                    # (and would count it against the engine): do not ask, and let the router go on to the next engine.
                    estimate = estimate_tokens(plan)
                    if estimate > self._max_input:
                        log.warning("Gemini Live not asked: about %d input tokens, over the %d set for this model", estimate, self._max_input)
                        raise too_big(f"about {estimate} tokens, over the {self._max_input} set for this model")
                session = await self._open(plan, key)
                session.busy = True
                await session.ws.send(json.dumps(history_message(plan.entries)))
            else:
                session.busy = True
                if session.timer is not None:
                    session.timer.cancel()
                    session.timer = None
                await session.ws.send(json.dumps(tool_response_message(reuse, session.pending)))
            session.pending = {}
            generation_done = False
            while True:
                limit = self._grace if generation_done else None
                try:
                    message = await self._receive(session, key, limit)
                except LiveError as error:
                    if generation_done and error.status == 504:
                        break  # the late ``turnComplete`` never came: the answer is complete
                    raise
                _read_usage(message, stats)
                if "goAway" in message:
                    session.reusable = False  # Google is about to end this connection
                events: list[bytes] = []
                content = message.get("serverContent")
                if isinstance(content, dict):
                    transcript = content.get("outputTranscription")
                    text = transcript.get("text") if isinstance(transcript, dict) else None
                    if isinstance(text, str) and text:
                        text_parts.append(text)
                        events += list(translator.feed(json.dumps({"choices": [{"delta": {"content": text}}]})))
                    # `modelTurn.parts[].inlineData` is the audio: read, dropped, never stored or sent on.
                    if content.get("generationComplete") is True:
                        generation_done = True
                    if content.get("turnComplete") is True:
                        finished = True
                tool_call = message.get("toolCall")
                if isinstance(tool_call, dict) and isinstance(tool_call.get("functionCalls"), list):
                    for position, call in enumerate(tool_call["functionCalls"]):
                        if not isinstance(call, dict) or not isinstance(call.get("name"), str):
                            continue
                        call_id = call["id"] if isinstance(call.get("id"), str) and call["id"] else f"toolu_live_{self.opened}_{len(calls) + 1}"
                        args = call.get("args") if isinstance(call.get("args"), dict) else {}
                        calls.append((call_id, call["name"], args))
                        piece = {"index": len(calls) - 1, "id": call_id, "function": {"name": call["name"], "arguments": json.dumps(args, ensure_ascii=False)}}
                        events += list(translator.feed(json.dumps({"choices": [{"delta": {"tool_calls": [piece]}}]})))
                    if calls:
                        # Measured live: the same generation then sends generationComplete and turnComplete with its usage. Read them
                        # before this step ends (a short grace, never a hang), or the next step would take them for its own answer.
                        generation_done = True
                if not started_events and (events or finished):
                    started_events = True
                    yield translator.start()
                for event in events:
                    yield event
                if finished:
                    break
            if finished and not stats.total_tokens and not stats.prompt_tokens and not stats.response_tokens:
                # D282: the step's usage did not come with its turnComplete (measured live on 30 Nov 2026: the usage of step 2 of a turn
                # was recorded as 0). Google may send it in a message of its own right after: read it, for a short grace, so that it is
                # counted for this step and is not left for the next one.
                await self._trailing_usage(session, key, stats)
            if not started_events:
                yield translator.start()
            translator.usage = {"input_tokens": stats.prompt_tokens, "output_tokens": stats.response_tokens}
            list(translator.feed(json.dumps({"choices": [{"delta": {}, "finish_reason": "tool_calls" if calls else "stop"}]})))
            for event in translator.end():
                yield event
            # What the session now knows: the request's messages and this reply, so the CLI's next request can be matched.
            session.known = [entry.digest() for entry in plan.entries] + [Entry("model", text="".join(text_parts), calls=calls).digest()]
            session.pending = {call_id: name for call_id, name, _ in calls}
            if not finished and calls:
                session.reusable = False  # its turnComplete never came: what is still to arrive cannot be told from the next answer
            session.last_used = time.monotonic()
            session.busy = False
            if calls and session.reusable:
                self._arm(session)
            else:
                self._drop(session)  # the model finished its turn (or Google is closing): nothing is waiting on this session
            session = None
        except LiveError as error:
            if error.quota and self._first_quota_is_too_big and stats.new_session and not started_events:
                # D280: Google closed a NEW session with its quota sentence before it answered a word: the request is bigger than the
                # free tier takes in a minute. It is not the account running dry, so it is no breaker failure and never retried here.
                log.warning("Gemini Live closed a new session with a limit sentence before answering: %s", error.message)
                raise too_big("Google closed the session with a limit before the first word") from None
            raise
        finally:
            stats.seconds = time.monotonic() - started
            self.stats.append(stats)
            if session is not None:
                self._drop(session)  # an error, a cancelled request or an abandoned stream: the session is in an unknown state


async def check(base_url: str, model: str, key: str, *, environment_proxy: bool = False, first_byte_seconds: float = 30.0) -> LiveError | None:
    """The card's Test for a Live model: open a session, ask for "ok", wait for the transcript. ``None`` when the model answered in
    words; otherwise the :class:`LiveError`. No audio is kept, and nothing the provider wrote is returned."""
    hub = LiveHub(base_url, model, use_environment_proxy=environment_proxy, max_sessions=1, first_byte_seconds=first_byte_seconds,
                  quota_on_first_is_too_big=False)
    request = {"system": "", "messages": [{"role": "user", "content": "Reply with the word ok."}]}
    try:
        text = ""
        async for event in hub.step(request, key):
            text += event.decode("utf-8", "replace")
        return None if '"text_delta"' in text else LiveError(502, "api_error", "Gemini Live sent no words")
    except LiveError as error:
        return error
    finally:
        await hub.aclose()


__all__ = ["LIVE_MODELS", "LiveError", "LiveHub", "check", "endpoint", "error_from_close", "is_live_model", "plan_of"]
