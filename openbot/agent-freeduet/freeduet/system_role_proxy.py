"""A loopback hop between the Claude Code CLI and an Anthropic-compatible endpoint (D105).

WHY. The CLI puts its "# Environment" section (working folder, platform, shell) into the request as a message with
role "system", after the user's message, and sends it to whatever ``ANTHROPIC_BASE_URL`` names. Anthropic's own API
accepts that; Ollama's Anthropic-compatible ``/v1/messages`` answers 500 "no user query found in messages", every
time, so no turn on a local model could start (seen live on 20 November 2026). The CLI is not ours to change, so
this module sits in agent-freeduet's own path to the endpoint: it moves every message whose role is ``system`` or
``developer`` into the request's top-level ``system`` field, which is where the protocol puts system text, and
forwards the request. Of a moved message only its text blocks move, and nothing else in the request is changed. The real Claude engine does not use it: it talks to Anthropic directly.

WHAT IT IS NOT. It has no upstream of its own: the address is the entry's, fixed when it is built. It listens on this
machine's loopback only, on a port the system picks, for one turn. It adds no header. The
``Authorization`` the CLI sends (the entry's own key, or the key-free placeholder) is passed on, so a keyed gateway's key
travels through this hop too; it is never logged, stored or put in an error. It logs no body. End-to-end headers are
passed on (the ones that describe one hop are not), and an answer is passed through as its bytes arrive, so a stream stays
a stream. Each request uses its own connection to the CLI (the answer says ``connection: close``). Only the target's path
and query are taken from the CLI's request, and a target that is not a plain path is refused with 400, so the upstream's
host can never change. Of a moved message only its text blocks move. httpx does not read ``NODE_EXTRA_CA_CERTS``, which
the CLI does, so when that variable names a file it is passed as the CA bundle for the upstream.
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import ssl
from collections.abc import Callable
from contextlib import suppress
from typing import Any
from urllib.parse import urlsplit

import httpx

from . import gemini_live, google_limits, masking, openai_bridge
from .engine_prices import AnthropicUsageReader, UsageMeter, bound_of, host_of, limit_field

log = logging.getLogger("freeduet.system_role_proxy")

SYSTEM_ROLES = frozenset({"system", "developer"})
MAX_HEAD = 64 * 1024  # the stream reader's limit for the request head: a longer one is refused
MAX_BODY = 64 * 1024 * 1024  # a request with pictures is large; past this it is not a Messages request
#: Never copied from one side to the other: they describe the hop, not the message.
_HOP = frozenset(
    {"connection", "keep-alive", "proxy-connection", "transfer-encoding", "te", "trailer", "upgrade", "content-length", "host"}
)


def _verify_with(bundle: str | None):
    """What httpx verifies the upstream with: its own default CAs, plus the file ``NODE_EXTRA_CA_CERTS`` names, which the CLI
    adds to its trust store and httpx does not read. The file ADDS to the default CAs, never replaces them. A file that cannot
    be read or is not a certificate bundle leaves the default, and only the kind of error is logged."""
    if not bundle:
        return True
    try:
        context = httpx.create_ssl_context()
        context.load_verify_locations(cafile=bundle)
    except (ssl.SSLError, OSError) as error:
        log.warning("system-role proxy: NODE_EXTRA_CA_CERTS was not used (%s)", type(error).__name__)
        return True
    return context


def _plain_target(target: str) -> bool:
    """A request target the hop forwards: a path that starts with one "/", with no userinfo marker, backslash, space or control
    character. Anything else (``@host``, an absolute URI, ``//host``) could move the request to another host and is refused."""
    return (
        target.startswith("/")
        and not target.startswith("//")
        and "@" not in target
        and "\\" not in target
        and all(ch.isprintable() and not ch.isspace() for ch in target)
    )


def _text_of(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "\n\n".join(
            block["text"] for block in content if isinstance(block, dict) and isinstance(block.get("text"), str)
        )
    return ""


def normalize(body: dict) -> bool:
    """Move the messages whose role is ``system`` or ``developer`` into ``body["system"]``, in order, after what the
    request already had. True when anything moved. A request with no such message is not touched."""
    messages = body.get("messages")
    if not isinstance(messages, list):
        return False
    moved = [m for m in messages if isinstance(m, dict) and m.get("role") in SYSTEM_ROLES]
    if not moved:
        return False
    body["messages"] = [m for m in messages if not (isinstance(m, dict) and m.get("role") in SYSTEM_ROLES)]
    system = body.get("system")
    blocks = [{"type": "text", "text": system}] if isinstance(system, str) and system else list(system) if isinstance(system, list) else []
    for message in moved:
        text = _text_of(message.get("content"))
        if text:
            blocks.append({"type": "text", "text": text})
    if blocks:
        body["system"] = blocks
    return True


#: Keys of a request body that make OpenRouter try other models than the one named (`models`, `route`) or choose providers
#: (`provider`); a free entry never sends them (D107).
FALLBACK_KEYS = ("models", "route", "provider")


def pin_model(body: dict, model: str) -> bool:
    """Make the request ask for exactly ``model``: set ``body["model"]`` and drop the fallback keys. True when anything changed."""
    changed = body.get("model") != model
    body["model"] = model
    for key in FALLBACK_KEYS:
        if key in body:
            del body[key]
            changed = True
    return changed


#: D316. The CLI's first system block, an accounting line whose last characters change with the first user message (see openai_bridge.BILLING_HEADER).
BILLING_HEADER = "x-anthropic-billing-header:"


def drop_billing_header(body: dict) -> bool:
    """Remove the CLI's billing-header block from ``body["system"]``. True when one was removed. Only a list of blocks is touched."""
    system = body.get("system")
    if not isinstance(system, list):
        return False
    kept = [b for b in system if not (isinstance(b, dict) and str(b.get("text") or "").lstrip().startswith(BILLING_HEADER))]
    if len(kept) == len(system):
        return False
    body["system"] = kept
    return True


def rewrite(raw: bytes, pinned: str | None = None, *, drop_billing: bool = False) -> bytes:
    """The request body with system-role messages moved, and with its model pinned when ``pinned`` is given; the bytes unchanged
    when there is nothing to do or it is not JSON. ``drop_billing`` (D316, a local server only): the billing-header block is removed too."""
    try:
        body = json.loads(raw)
    except ValueError:
        return raw
    if not isinstance(body, dict):
        return raw
    moved = normalize(body)
    fixed = pin_model(body, pinned) if pinned else False
    if drop_billing and drop_billing_header(body):
        fixed = True
    if not moved and not fixed:
        return raw
    return json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


async def _read_request(reader: asyncio.StreamReader) -> tuple[str, str, list[tuple[str, str]], bytes] | None:
    head = await reader.readuntil(b"\r\n\r\n")
    lines = head.decode("latin-1").split("\r\n")
    method, target, _ = lines[0].split(" ", 2)
    headers = [tuple(line.split(":", 1)) for line in lines[1:] if ":" in line]
    headers = [(name.strip(), value.strip()) for name, value in headers]
    lowered = {name.lower(): value for name, value in headers}
    if "chunked" in lowered.get("transfer-encoding", "").lower():
        body = bytearray()
        while True:
            size = int((await reader.readline()).split(b";")[0].strip() or b"0", 16)
            if size == 0:
                while (await reader.readline()).strip():
                    pass
                break
            if len(body) + size > MAX_BODY:
                return None
            body.extend(await reader.readexactly(size))
            await reader.readexactly(2)
        return method, target, headers, bytes(body)
    length = int(lowered.get("content-length", "0") or 0)
    if length > MAX_BODY:
        return None
    return method, target, headers, await reader.readexactly(length) if length else b""


def _may_have_been_billed(error: Exception) -> bool:
    """D287. False when nothing was sent (the connection was never made, or no pool slot came): the provider cannot have billed it."""
    return not isinstance(error, (httpx.ConnectError, httpx.ConnectTimeout, httpx.PoolTimeout, httpx.UnsupportedProtocol, httpx.InvalidURL))


def _max_tokens(body: bytes) -> Any:
    try:
        data = json.loads(body)
    except ValueError:
        return None
    return data.get("max_tokens") if isinstance(data, dict) else None


class SystemRoleProxy:
    """One per turn: ``async with SystemRoleProxy(base_url) as proxy``, then point the CLI at ``proxy.url``."""

    def __init__(
        self, upstream: str, *, use_environment_proxy: bool = False, pinned_model: str | None = None, read_seconds: float = 900.0,
        openai_format: bool = False, thought_signatures: bool = False, gemini_live_model: str | None = None,
        google_limits: bool = False, meter: UsageMeter | None = None, guard: Callable[[], str | None] | None = None,
        cache_prompt: bool = False, drop_billing_header: bool = False, mask: bool = False,
    ):
        """`read_seconds`: how long the upstream may be silent (D108: a local model's first read of a long prompt).
        `meter` (D287): a paid engine's turn. Every request that reaches the provider adds the usage the provider returned to it, and
        a request that returned none marks it incomplete (the cost is then unknown, never zero)."""
        self._meter = meter
        #: D400: set for an engine that is not on this computer: the request is masked on its way out and the reply restored on its way back.
        #: The map lives in this object (one turn) and is dropped in ``__aexit__``.
        self._masker: masking.Masker | None = masking.Masker() if mask else None
        #: D313: the OpenAI-format path only: a local server is asked to reuse the prompt.
        self._cache_prompt = cache_prompt
        #: D316: the Anthropic-format path only, a local server only: the CLI's billing-header block is not forwarded, so the prompt start stays the same.
        self._drop_billing = drop_billing_header
        #: D287: asked before each upstream request of a paid turn; a sentence means the cap was reached and the request is not sent.
        self._guard = guard
        #: The sentence of the cap, once a request was refused; the engine ends the turn with it.
        self.stopped: str | None = None
        self._google = google_limits  # D280: Google AI Studio's host only: its quota answers are limits, never credits (google_limits.py)
        self._signatures = thought_signatures  # D276: Google's host only; a thought signature rides in the tool_use id
        # D277: the upstream is Gemini Live (a WebSocket): the hop keeps the turn's Live sessions (gemini_live.py) and answers from them.
        self._live = (
            gemini_live.LiveHub(upstream, gemini_live_model, use_environment_proxy=use_environment_proxy) if gemini_live_model else None
        )
        self._openai = openai_format or self._live is not None  # D273: the upstream speaks Chat Completions; the hop translates (openai_bridge.py)
        self._pinned = pinned_model  # an OpenRouter free entry's one model (D107): every request is made to ask for it alone
        self._upstream = upstream.rstrip("/")
        parts = urlsplit(self._upstream)
        self._base = f"{parts.scheme}://{parts.netloc}{parts.path}"
        bundle = os.environ.get("NODE_EXTRA_CA_CERTS")
        verify = _verify_with(bundle)
        self._client = httpx.AsyncClient(
            timeout=httpx.Timeout(connect=10.0, read=read_seconds, write=30.0, pool=10.0),
            trust_env=use_environment_proxy,
            verify=verify,
        )
        self._server: asyncio.AbstractServer | None = None
        self._handlers: set[asyncio.Task] = set()
        self.url = ""

    async def __aenter__(self) -> SystemRoleProxy:
        self._server = await asyncio.start_server(self._accept, "127.0.0.1", 0, limit=MAX_HEAD)
        self.url = f"http://127.0.0.1:{self._server.sockets[0].getsockname()[1]}"
        return self

    async def __aexit__(self, *_exc) -> None:
        if self._masker is not None:
            self._masker.clear()
        if self._server is not None:
            self._server.close()
        for task in list(self._handlers):
            task.cancel()
        for task in list(self._handlers):
            with suppress(asyncio.CancelledError, Exception):
                await task
        await self._client.aclose()
        if self._live is not None:
            await self._live.aclose()

    def _accept(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        task = asyncio.get_running_loop().create_task(self._serve(reader, writer))
        self._handlers.add(task)
        task.add_done_callback(self._handlers.discard)

    async def _serve(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        """One request, one answer, then the connection is closed (the answer says so)."""
        try:
            request = await _read_request(reader)
            if request is None:
                await self._refuse(writer, "400 Bad Request", "the request is too large")
            else:
                await self._forward(request, writer)
        except (asyncio.IncompleteReadError, ConnectionError, asyncio.CancelledError):
            return
        except Exception as error:  # noqa: BLE001 - only the kind of failure is logged: no address, header or body
            log.warning("system-role proxy: a request was dropped (%s)", type(error).__name__)
        finally:
            with suppress(Exception):
                writer.close()

    @staticmethod
    async def _refuse(writer: asyncio.StreamWriter, status: str, message: str) -> None:
        data = json.dumps({"type": "error", "error": {"type": "api_error", "message": message}}).encode("utf-8")
        writer.write(
            f"HTTP/1.1 {status}\r\ncontent-type: application/json\r\nconnection: close\r\ncontent-length: {len(data)}\r\n\r\n".encode()
            + data
        )
        await writer.drain()

    async def _forward(self, request, writer: asyncio.StreamWriter) -> None:
        method, target, headers, body = request
        if not _plain_target(target):
            await self._refuse(writer, "400 Bad Request", "the request target is not a plain path")
            return
        if self._openai:
            await self._forward_openai(method, target, headers, body, writer)
            return
        path = urlsplit(target)
        if path.path.rstrip("/").endswith("/v1/messages"):
            body = rewrite(body, self._pinned, drop_billing=self._drop_billing)
        if self._masker is not None and body:
            try:
                body = self._masker.mask_raw(body)  # D400: after the system-role move, so what moved is masked too
            except masking.MaskingError as error:
                await self._held_back(writer, error)
                return
        sent = [(name, value) for name, value in headers if name.lower() not in _HOP]
        if self._masker is not None:
            # D400: the answer is read to put the placeholders back, so its bytes must not be compressed.
            sent = [(name, value) for name, value in sent if name.lower() != "accept-encoding"] + [("accept-encoding", "identity")]
        counting = self._meter is not None and method == "POST" and path.path.rstrip("/").endswith("/v1/messages")
        if counting and await self._stopped(writer):
            return
        bound = bound_of(body, _max_tokens(body)) if counting else None
        if counting:
            # D287: the usage is read from the answer's own bytes, so they must not be compressed.
            sent = [(name, value) for name, value in sent if name.lower() != "accept-encoding"] + [("accept-encoding", "identity")]
        try:
            upstream = self._client.build_request(method, self._base + path.path + (f"?{path.query}" if path.query else ""), headers=sent, content=body)
            response = await self._client.send(upstream, stream=True)
        except asyncio.CancelledError:
            if counting:
                self._meter.unknown(bound)  # D287: cancelled while the request may be on its way (it cannot be told): counted at its bound
            raise
        except httpx.HTTPError as error:
            if counting and _may_have_been_billed(error):
                self._meter.unknown(bound)  # D287: sent, and no answer came back: counted at the most it could have cost
            log.warning("system-role proxy: the endpoint could not be reached (%s)", type(error).__name__)
            await self._refuse(writer, "502 Bad Gateway", "the endpoint could not be reached")
            return
        try:
            head = [f"HTTP/1.1 {response.status_code} {response.reason_phrase}"]
            head += [f"{name}: {value}" for name, value in response.headers.multi_items() if name.lower() not in _HOP]
            head += ["transfer-encoding: chunked", "connection: close"]
            writer.write(("\r\n".join(head) + "\r\n\r\n").encode("latin-1"))
            reader = AnthropicUsageReader() if counting and response.status_code == 200 else None
            kind = response.headers.get("content-type", "").lower()
            restorer = self._masker.stream() if self._masker is not None and kind.startswith("text/event-stream") else None
            whole = self._masker is not None and restorer is None and "json" in kind  # D400: one JSON answer is restored whole
            collected = bytearray()
            try:
                async for chunk in response.aiter_raw():
                    if chunk:
                        if reader is not None:
                            reader.feed(chunk)
                        if whole:
                            collected.extend(chunk)
                            continue
                        if restorer is not None:
                            chunk = restorer.feed(chunk)
                            if not chunk:
                                continue
                        writer.write(f"{len(chunk):x}\r\n".encode() + chunk + b"\r\n")
                        await writer.drain()
                if restorer is not None:
                    chunk = restorer.finish()
                elif whole:
                    chunk = self._masker.restore_body(bytes(collected))
                else:
                    chunk = b""
                if chunk:
                    writer.write(f"{len(chunk):x}\r\n".encode() + chunk + b"\r\n")
                writer.write(b"0\r\n\r\n")
                await writer.drain()
            finally:
                if reader is not None:
                    reader.finish(self._meter, bound)  # also when the answer broke off: what was billed is then not known
        finally:
            await response.aclose()

    async def _held_back(self, writer: asyncio.StreamWriter, error: Exception) -> None:
        """D400. The request could not be masked: it is not sent, and the turn ends with the sentence below. Only the kind of failure
        is logged, never a value."""
        log.warning("system-role proxy: a request was held back, it could not be masked (%s)", type(error).__name__)
        self.stopped = masking.HELD_BACK
        await self._refuse(writer, "400 Bad Request", masking.HELD_BACK)

    @staticmethod
    async def _flush(writer: asyncio.StreamWriter, restorer: masking.SseRestorer) -> None:
        data = restorer.finish()
        if data:
            writer.write(f"{len(data):x}\r\n".encode() + data + b"\r\n")
            await writer.drain()

    async def _stopped(self, writer: asyncio.StreamWriter) -> bool:
        """D287. True (and the request answered with the cap's sentence, never sent) when the guard says the cap was reached."""
        if self._guard is None:
            return False
        try:
            why = self._guard()
        except Exception:  # noqa: BLE001 - a guard that cannot answer stops the request: nothing paid is sent blind
            why = "FreeDuet cannot read what paid engines have cost, so it stopped this turn."
        if not why:
            return False
        self.stopped = why
        await self._refuse(writer, "400 Bad Request", why)
        return True

    # -- D273: an upstream that speaks the OpenAI format ----------------------------------------------

    @staticmethod
    async def _reply(writer: asyncio.StreamWriter, status: int, body: bytes = b"", extra: tuple[tuple[str, str], ...] = ()) -> None:
        head = [f"HTTP/1.1 {status} {'OK' if status < 400 else 'Error'}", "content-type: application/json", "connection: close"]
        head += [f"{name}: {value}" for name, value in extra]
        head.append(f"content-length: {len(body)}")
        writer.write(("\r\n".join(head) + "\r\n\r\n").encode("latin-1") + body)
        await writer.drain()

    async def _fail(self, writer: asyncio.StreamWriter, status: int, message: str, token: str, extra=()) -> None:
        code, body = openai_bridge.error_for(status, message.replace(token, "[key]") if token else message)
        await self._reply(writer, code, json.dumps(body).encode(), tuple(extra))

    async def _forward_openai(self, method: str, target: str, headers, body: bytes, writer: asyncio.StreamWriter) -> None:
        """The three requests the CLI makes of a gateway: ``HEAD /api/hello`` (200), ``/v1/messages/count_tokens`` (404, which the
        protocol allows: the CLI estimates by itself) and ``POST /v1/messages``, which is translated. Of the CLI's headers only
        the bearer key is kept, and it goes to the one upstream this hop was built with and nowhere else."""
        path = urlsplit(target).path.rstrip("/")
        if path.endswith("/api/hello"):
            await self._reply(writer, 200)
            return
        if method != "POST" or not path.endswith("/v1/messages"):
            await self._reply(writer, 404, json.dumps(openai_bridge.error_body("not_found_error", "no such route")).encode())
            return
        lowered = {name.lower(): value for name, value in headers}
        token = lowered.get("authorization", "")
        token = token[7:].strip() if token.lower().startswith("bearer ") else lowered.get("x-api-key", "")
        try:
            request = json.loads(body)
            if not isinstance(request, dict):
                raise ValueError
        except ValueError:
            await self._fail(writer, 400, "the request is not JSON", token)
            return
        if self._masker is not None:
            try:
                self._masker.mask_request(request)  # D400: the Messages-format request, before it is translated or handed to Live
            except Exception as error:  # noqa: BLE001 - whatever went wrong, the request is held back
                await self._held_back(writer, error)
                return
        if self._live is not None:
            await self._stream_live(request, writer, token)
            return
        payload = openai_bridge.to_openai(
            request, self._pinned, signatures=self._signatures, cache_prompt=self._cache_prompt
        )
        if host_of(self._base) == openai_bridge.ANTHROPIC_LAYER_HOST:
            openai_bridge.for_anthropic_layer(payload)  # D299
        if host_of(self._base) == openai_bridge.MOONSHOT_HOST:
            openai_bridge.for_moonshot(payload)  # D304
        if self._meter is not None:
            payload["stream_options"] = {"include_usage": True}
            field = limit_field(self._base)
            if field != "max_tokens" and "max_tokens" in payload:
                payload[field] = payload.pop("max_tokens")  # D287 review: OpenAI's and xAI's current models take the documented replacement  # D287: without it a provider may send no usage, and the cost is unknown
        model = str(payload.get("model") or "")
        if self._meter is not None and await self._stopped(writer):
            return
        serialized = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        bound = bound_of(serialized, request.get("max_tokens")) if self._meter is not None else None
        sent = {"content-type": "application/json", "accept": "text/event-stream"}
        if token:
            sent["authorization"] = f"Bearer {token}"
        try:
            upstream = self._client.build_request(
                "POST", self._base + "/chat/completions", headers=sent, content=serialized
            )
            response = await self._client.send(upstream, stream=True)
        except asyncio.CancelledError:
            if self._meter is not None:
                self._meter.unknown(bound)  # D287: as on the Anthropic path; the cancellation is never swallowed
            raise
        except httpx.TimeoutException as error:
            if self._meter is not None and _may_have_been_billed(error):
                self._meter.unknown(bound)  # D287: the request was sent: the provider may have billed it
            log.warning("system-role proxy: the provider timed out (%s)", type(error).__name__)
            await self._fail(writer, 504, "the provider did not answer in time", token)
            return
        except httpx.HTTPError as error:
            if self._meter is not None and _may_have_been_billed(error):
                self._meter.unknown(bound)
            log.warning("system-role proxy: the provider could not be reached (%s)", type(error).__name__)
            await self._fail(writer, 502, "the provider could not be reached", token)
            return
        try:
            if response.status_code != 200:
                raw = b""
                async for part in response.aiter_raw():
                    raw += part
                    if len(raw) > 65536:
                        break
                extra = (("retry-after", response.headers["retry-after"]),) if response.status_code == 429 and "retry-after" in response.headers else ()
                said = google_limits.limit_from_body(raw) if self._google and response.status_code == 429 else openai_bridge.message_of(raw)
                await self._fail(writer, response.status_code, said, token, extra)
                return
            await self._stream_openai(response, writer, model, token, bound)
        finally:
            await response.aclose()

    @staticmethod
    async def _lines(response: httpx.Response, finished: bool):
        """The upstream's lines, or none when its one plain completion was already translated."""
        if finished:
            return
        async for line in response.aiter_lines():
            yield line

    async def _stream_openai(
        self, response: httpx.Response, writer: asyncio.StreamWriter, model: str, token: str, bound: tuple[int, int] | None = None
    ) -> None:
        translator = openai_bridge.StreamTranslator(model, signatures=self._signatures)
        try:
            await self._stream_openai_with(response, writer, translator, token)
        finally:
            self._count_openai(translator, bound)  # D287: whatever way the answer ended, the provider billed what it billed

    async def _stream_openai_with(
        self, response: httpx.Response, writer: asyncio.StreamWriter, translator: openai_bridge.StreamTranslator, token: str
    ) -> None:

        restorer = self._masker.stream() if self._masker is not None else None  # D400

        async def send(data: bytes) -> None:
            if restorer is not None:
                data = restorer.feed(data)
                if not data:
                    return
            writer.write(f"{len(data):x}\r\n".encode() + data + b"\r\n")
            await writer.drain()

        writer.write(b"HTTP/1.1 200 OK\r\ncontent-type: text/event-stream\r\ncache-control: no-cache\r\ntransfer-encoding: chunked\r\nconnection: close\r\n\r\n")
        await send(translator.start())  # at once: the first byte does not wait for the provider's first word
        problem: str | None = None
        problem_kind = "api_error"
        try:
            if response.headers.get("content-type", "").lower().startswith("application/json"):
                # The provider ignored `stream: true` and sent one completion: the same events, from that body.
                raw = b""
                async for part in response.aiter_raw():
                    raw += part
                    if len(raw) > MAX_BODY:
                        raise openai_bridge.BadChunk("the provider's answer is too large")
                try:
                    payload = openai_bridge.completion_as_chunk(json.loads(raw))
                except ValueError as error:
                    if isinstance(error, openai_bridge.BadChunk):
                        raise
                    raise openai_bridge.BadChunk("the provider's answer is not JSON") from error
                for event in translator.feed(payload):
                    await send(event)
                translator.done = True
            async for line in self._lines(response, translator.done):
                if not line.startswith("data:"):
                    continue  # comments, event names and blank lines
                for event in translator.feed(line[5:].strip()):
                    await send(event)
                if translator.done:
                    break
            if not translator.done and translator.finish is None:
                problem = "the provider's answer ended before it was finished"
        except openai_bridge.BadChunk as error:
            problem = str(error)
            if self._google and google_limits.is_quota_text(problem):
                problem, problem_kind = google_limits.rate_limit_text(problem), "rate_limit_error"
        except httpx.HTTPError as error:
            log.warning("system-role proxy: the provider's stream broke (%s)", type(error).__name__)
            problem = "the provider's answer stopped"
        if problem is None:
            for event in translator.end():
                await send(event)
        else:
            text = problem.replace(token, "[key]") if token else problem
            await send(openai_bridge.sse("error", openai_bridge.error_body(problem_kind, text)))
        if restorer is not None:
            await self._flush(writer, restorer)
        writer.write(b"0\r\n\r\n")
        await writer.drain()

    def _count_openai(self, translator: openai_bridge.StreamTranslator, bound: tuple[int, int] | None = None) -> None:
        """D287. This request's usage, as the provider reported it, to the meter. The output count is the larger of the provider's
        `completion_tokens` and `total_tokens - prompt_tokens`, so thinking tokens that a provider lists in the total and not in
        the completion are counted too; the cached count is part of the prompt count, as in the OpenAI format."""
        if self._meter is None:
            return
        got = translator.reported
        if got is None or not isinstance(got["prompt"], int) or not isinstance(got["completion"], int):
            self._meter.unknown(bound)
            return
        has_total = isinstance(got["total"], int) and not isinstance(got["total"], bool)
        if not has_total and host_of(self._base) == openai_bridge.ANTHROPIC_LAYER_HOST:
            # D299: thinking is on by default there and not returned; without a total the thinking tokens cannot be told, so the
            # request is counted at its bound (the whole prompt and every output token it allowed), never at the completion count.
            self._meter.unknown(bound)
            return
        output = got["completion"]
        if has_total:
            output = max(output, got["total"] - got["prompt"])
        host = host_of(self._base)
        write = got.get("cache_write") if host == openai_bridge.MOONSHOT_HOST else 0 if host == openai_bridge.ANTHROPIC_LAYER_HOST else None  # D304: Moonshot names the field; Anthropic's layer has no caching
        known = isinstance(write, int) and not isinstance(write, bool)
        self._meter.add(got["prompt"], output, got["cached"] or 0, write if known else 0, split_known=known)

    # -- D277: an upstream that is Gemini Live -----------------------------------------------------

    async def _stream_live(self, request: dict, writer: asyncio.StreamWriter, token: str) -> None:
        """One request of the CLI, answered from a Live session. Nothing is sent before Google has answered, so a failure before that
        is a plain HTTP error (the router reads its status); a failure after that is an ``error`` event, as in the OpenAI path."""
        steps = self._live.step(request, token)
        restorer = self._masker.stream() if self._masker is not None else None  # D400

        async def send(data: bytes) -> None:
            if restorer is not None:
                data = restorer.feed(data)
                if not data:
                    return
            writer.write(f"{len(data):x}\r\n".encode() + data + b"\r\n")
            await writer.drain()

        try:
            try:
                first = await steps.__anext__()
            except StopAsyncIteration:
                first = None
            except gemini_live.LiveError as error:
                await self._reply(
                    writer, error.status, json.dumps(openai_bridge.error_body(error.kind, error.message)).encode("utf-8")
                )
                return
            writer.write(b"HTTP/1.1 200 OK\r\ncontent-type: text/event-stream\r\ncache-control: no-cache\r\ntransfer-encoding: chunked\r\nconnection: close\r\n\r\n")
            if first is not None:
                await send(first)
            try:
                async for event in steps:
                    await send(event)
            except gemini_live.LiveError as error:
                text = error.message.replace(token, "[key]") if token else error.message
                await send(openai_bridge.sse("error", openai_bridge.error_body(error.kind, text)))
            if restorer is not None:
                await self._flush(writer, restorer)
            writer.write(b"0\r\n\r\n")
            await writer.drain()
        finally:
            await steps.aclose()
