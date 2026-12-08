"""FreeDuet's own translation between Anthropic Messages and OpenAI Chat Completions (D273), for the loopback hop.

WHY. A member runs on the unmodified Claude Code CLI, which speaks Anthropic Messages. Some free providers (Google AI Studio
and others) speak only the OpenAI Chat Completions format. The loopback hop (``system_role_proxy``, D105) translates: the CLI
sends Messages to the hop, the hop sends ``POST {base_url}/chat/completions`` upstream with ``stream: true``, and the
answer goes back as Anthropic server-sent events.

WRITTEN FROM THE PUBLIC SPECIFICATIONS. The Anthropic Messages streaming format (platform.claude.com, "Streaming Messages"),
Claude Code's gateway protocol (code.claude.com, "LLM gateway protocol") and the OpenAI Chat Completions reference
(``messages``, ``tools``, ``tool_calls``, ``stream``, ``finish_reason``). No code of any gateway or proxy project was read or copied.

REQUEST, what goes across. ``system`` (a string or blocks) becomes one ``system`` message. A user turn's text becomes a ``user``
message; its ``image`` blocks become ``image_url`` parts (a data URI for base64). Each ``tool_result`` becomes a ``tool`` message
(``tool_call_id``; text kept; an error result is prefixed ``Error: ``) placed before the rest of that user turn. An assistant
turn's text becomes ``content`` and each ``tool_use`` a ``tool_calls`` entry (several in one turn are several entries).
``tools`` become ``{"type": "function", ...}`` with the JSON schema as ``parameters``. ``max_tokens``, ``temperature``, ``top_p``,
``stop_sequences`` (as ``stop``) and ``tool_choice`` cross.

PROMPT REUSE (D313). A local server (llama-server) reuses the part of a prompt that starts the same as the last one, byte for byte; the
first different byte ends the reuse. Two things the CLI puts at the front of every request differ from one turn to the next and are
therefore fixed here: (1) its first ``system`` block, a line ``x-anthropic-billing-header: cc_version=...<3 characters from the first user
message>; ...``, which is an Anthropic accounting line and means nothing upstream: it is dropped; (2) the "Primary working directory" of
its environment section, the random folder of the turn: the caller may give ``stable_paths`` (that folder -> a fixed name), applied to the
system text only. Measured on CLI 2.1.339 (8 December 2026): two runs of the same prompt in two folders differ in nothing else that is
sent upstream (``metadata`` carries a session id, and is dropped). ``cache_prompt: true`` is sent only when the caller asks (a local
server), because a provider that checks its fields may refuse an unknown one.

WHAT IS DROPPED. ``thinking`` and ``redacted_thinking`` blocks and the ``thinking`` setting, ``cache_control`` everywhere,
``metadata``, ``top_k``, ``context_management``, ``anthropic_beta``, ``service_tier``, ``container``, ``mcp_servers`` and any other key
not listed above; images inside a tool result move into the user message that follows. The ``anthropic-*`` and ``x-claude-code-*``
headers are not sent upstream: the only headers sent are ``Authorization: Bearer <key>``, ``Content-Type`` and ``Accept``.

RESPONSE, streamed and never buffered: ``message_start``; for text ``content_block_start``/``text_delta``/``content_block_stop``;
for a tool call a ``tool_use`` block with ``input_json_delta`` pieces built from the streamed ``arguments``; then ``message_delta`` with
``stop_reason`` (``stop`` -> ``end_turn``, ``length`` -> ``max_tokens``, ``tool_calls`` -> ``tool_use``, and ``tool_use`` whenever a call
was made) and the usage, then ``message_stop``. A chunk that is not JSON, an ``error`` object, a silent upstream and a stream that
ends before a finish reason each end the answer with an Anthropic ``error`` event, never with a hang.

THOUGHT SIGNATURES (D276, Google host only). Gemini 3 answers a function call with ``extra_content.google.thought_signature`` on the
``tool_calls`` entry and refuses the next request when a call of the current turn comes back without it (400 "Function call ... is
missing a thought_signature", seen live 2026-11-29). The CLI knows nothing of it, so the signature is carried STATELESSLY inside the
Anthropic ``tool_use`` id, which the CLI stores and returns unchanged in its ``tool_result``: ``<upstream id>_gts_<base64url>``
(only ``[A-Za-z0-9_-]``). On the way back the id is split again: the upstream sees its own id, and the signature goes on that
assistant ``tool_calls`` entry as ``extra_content: {google: {thought_signature: ...}}``. Stateless on purpose: the hop lives for one
turn, so a map held in it would not know a call of an earlier turn that the CLI resumes from its own history. A signature on a
text part cannot be carried (a text block has no id) and is dropped. No placeholder signature is ever invented.
"""

from __future__ import annotations

import base64
import binascii
import json
import re
from collections.abc import Iterator, Mapping
from typing import Any

#: Between the upstream's own tool-call id and its signature, in the id the CLI sees (D276).
SIGNATURE_MARK = "_gts_"
MAX_SIGNATURE = 16384  # characters; a longer value is not a signature and is not carried

#: Request keys that cross, from Anthropic's name to OpenAI's. Everything else is dropped.
_SCALARS = {"temperature": "temperature", "top_p": "top_p", "max_tokens": "max_tokens"}


def sse(event: str, data: dict) -> bytes:
    """One server-sent event in Anthropic's framing."""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False, separators=(',', ':'))}\n\n".encode()


def error_body(kind: str, message: str) -> dict:
    return {"type": "error", "error": {"type": kind, "message": message}}


def pack_id(call_id: str, signature: Any) -> str:
    """The id the CLI is given for a tool call: the upstream's own id, then the signature (base64url, no padding)."""
    if not isinstance(signature, str) or not signature or len(signature) > MAX_SIGNATURE:
        return call_id
    packed = base64.urlsafe_b64encode(signature.encode("utf-8")).decode("ascii").rstrip("=")
    return f"{call_id}{SIGNATURE_MARK}{packed}"


def unpack_id(packed: str) -> tuple[str, str | None]:
    """The upstream's own id and the signature of an id made by :func:`pack_id`; ``(id, None)`` for any other id."""
    call_id, mark, rest = packed.partition(SIGNATURE_MARK)
    if not mark or not rest or re.fullmatch(r"[A-Za-z0-9_-]+", rest) is None:
        return packed, None
    try:
        signature = base64.urlsafe_b64decode(rest + "=" * (-len(rest) % 4)).decode("utf-8")
    except (binascii.Error, ValueError):
        return packed, None
    return call_id, signature or None


def signature_of(piece: Any) -> str | None:
    """``extra_content.google.thought_signature`` of a tool-call entry, when it is a plain string."""
    extra = piece.get("extra_content") if isinstance(piece, dict) else None
    google = extra.get("google") if isinstance(extra, dict) else None
    value = google.get("thought_signature") if isinstance(google, dict) else None
    return value if isinstance(value, str) and value and len(value) <= MAX_SIGNATURE else None


def _blocks(content: Any) -> list[dict]:
    if isinstance(content, str):
        return [{"type": "text", "text": content}] if content else []
    if isinstance(content, list):
        return [block for block in content if isinstance(block, dict)]
    return []


def _text(blocks: list[dict]) -> str:
    return "\n\n".join(b["text"] for b in blocks if b.get("type") == "text" and isinstance(b.get("text"), str) and b["text"])


def _image_part(block: dict) -> dict | None:
    source = block.get("source")
    if not isinstance(source, dict):
        return None
    if source.get("type") == "base64" and isinstance(source.get("data"), str):
        return {"type": "image_url", "image_url": {"url": f"data:{source.get('media_type') or 'image/png'};base64,{source['data']}"}}
    if source.get("type") == "url" and isinstance(source.get("url"), str):
        return {"type": "image_url", "image_url": {"url": source["url"]}}
    return None


def _tool_result(block: dict, signatures: bool = False) -> tuple[dict, list[dict]]:
    """The ``tool`` message for one ``tool_result``, and the image parts that were inside it."""
    inner = _blocks(block.get("content"))
    text = _text(inner)
    images = [part for b in inner if b.get("type") == "image" and (part := _image_part(b))]
    if block.get("is_error") is True:
        text = f"Error: {text}" if text else "Error"
    elif not text and images:
        text = "(the picture follows)"
    call_id = str(block.get("tool_use_id") or "")
    return {"role": "tool", "tool_call_id": unpack_id(call_id)[0] if signatures else call_id, "content": text}, images


def _schema(schema: Any) -> dict:
    if not isinstance(schema, dict):
        return {"type": "object", "properties": {}}
    return {key: value for key, value in schema.items() if key != "$schema"}


def _tool_choice(choice: Any) -> Any:
    if not isinstance(choice, dict):
        return None
    kind = choice.get("type")
    if kind == "auto":
        return "auto"
    if kind == "any":
        return "required"
    if kind == "none":
        return "none"
    if kind == "tool" and isinstance(choice.get("name"), str):
        return {"type": "function", "function": {"name": choice["name"]}}
    return None


def _call(block: dict, signatures: bool) -> dict:
    call_id, signature = unpack_id(str(block.get("id") or "")) if signatures else (str(block.get("id") or ""), None)
    call = {
        "id": call_id,
        "type": "function",
        "function": {"name": str(block.get("name") or ""), "arguments": json.dumps(block.get("input") or {}, ensure_ascii=False)},
    }
    if signature:
        call["extra_content"] = {"google": {"thought_signature": signature}}
    return call


#: D313. The CLI's first system block: an accounting line whose fingerprint changes with the first user message.
BILLING_HEADER = "x-anthropic-billing-header:"


def _stable(text: str, stable_paths: Mapping[str, str] | None) -> str:
    for real, fixed in (stable_paths or {}).items():
        if real:
            text = text.replace(real, fixed)
    return text


def to_openai(
    body: dict, model: str | None = None, *, signatures: bool = False, stable_paths: Mapping[str, str] | None = None,
    cache_prompt: bool = False,
) -> dict:
    """The Chat Completions request for an Anthropic Messages request. ``model``, when given, replaces the request's own.
    ``signatures`` (the Google host only, D276): a signature packed in a ``tool_use`` id goes back on its ``tool_calls`` entry.
    ``stable_paths`` and ``cache_prompt`` (D313, a local server only): see "PROMPT REUSE" above."""
    messages: list[dict] = []
    system = body.get("system")
    if isinstance(system, str):
        system_text = system
    else:
        system_text = _text([b for b in _blocks(system) if not str(b.get("text") or "").lstrip().startswith(BILLING_HEADER)])
    for message in body.get("messages") or []:
        # The CLI may put its environment section in a "system"-role message (D105): it is system text here too.
        if isinstance(message, dict) and message.get("role") in ("system", "developer"):
            extra = _text(_blocks(message.get("content")))
            system_text = f"{system_text}\n\n{extra}" if system_text and extra else system_text or extra
    if system_text:
        messages.append({"role": "system", "content": _stable(system_text, stable_paths)})
    pending_images: list[dict] = []
    for message in body.get("messages") or []:
        if not isinstance(message, dict) or message.get("role") not in ("user", "assistant"):
            continue
        blocks = _blocks(message.get("content"))
        if message["role"] == "assistant":
            calls = [_call(b, signatures) for b in blocks if b.get("type") == "tool_use"]
            text = _text(blocks)
            if not text and not calls:
                continue
            entry: dict = {"role": "assistant", "content": text or None}
            if calls:
                entry["tool_calls"] = calls
            messages.append(entry)
            continue
        parts: list[dict] = []
        for block in blocks:
            kind = block.get("type")
            if kind == "tool_result":
                tool, images = _tool_result(block, signatures)
                messages.append(tool)
                pending_images.extend(images)
            elif kind == "text" and isinstance(block.get("text"), str) and block["text"]:
                parts.append({"type": "text", "text": block["text"]})
            elif kind == "image" and (part := _image_part(block)):
                parts.append(part)
        parts = pending_images + parts
        pending_images = []
        if parts:
            only_text = all(p["type"] == "text" for p in parts)
            messages.append({"role": "user", "content": "\n\n".join(p["text"] for p in parts) if only_text else parts})
    request: dict = {"model": model or body.get("model"), "messages": messages, "stream": True}
    if cache_prompt:
        request["cache_prompt"] = True  # D313: llama-server's per-request switch for reusing the last prompt's start
    for ours, theirs in _SCALARS.items():
        if isinstance(body.get(ours), (int, float)) and not isinstance(body.get(ours), bool):
            request[theirs] = body[ours]
    stops = body.get("stop_sequences")
    if isinstance(stops, list) and stops and all(isinstance(s, str) for s in stops):
        request["stop"] = stops[:4]
    tools = [
        {
            "type": "function",
            "function": {
                "name": tool["name"],
                **({"description": tool["description"]} if isinstance(tool.get("description"), str) else {}),
                "parameters": _schema(tool.get("input_schema")),
            },
        }
        for tool in body.get("tools") or []
        if isinstance(tool, dict) and isinstance(tool.get("name"), str)
    ]
    if tools:
        request["tools"] = tools
        choice = _tool_choice(body.get("tool_choice"))
        if choice is not None:
            request["tool_choice"] = choice
    return request


ANTHROPIC_LAYER_HOST = "api.anthropic.com"


def for_anthropic_layer(payload: dict) -> dict:
    """D299. Anthropic's OpenAI-compatibility layer answers 400 to what its page lists: a `temperature` below 1 or any `top_p` on the
    current models (and both together), and a forced tool (`required` or a named function) on Opus 5.5 and Sonnet 5.5. None of these
    is needed for a member to work, so the request leaves them out and asks for `auto`. Everything else crosses unchanged."""
    payload.pop("temperature", None)
    payload.pop("top_p", None)
    if payload.get("tool_choice") not in (None, "auto", "none"):
        payload["tool_choice"] = "auto"
    return payload


MOONSHOT_HOST = "api.moonshot.ai"


def for_moonshot(payload: dict) -> dict:
    """D304. Moonshot's K3 guide ("Important limits"): `temperature` and `top_p` are fixed and "omit them from requests". They are left out
    here (the exact host only, like :func:`for_anthropic_layer`); the output limit is renamed `max_completion_tokens` by the caller."""
    payload.pop("temperature", None)
    payload.pop("top_p", None)
    return payload


# ── The way back ─────────────────────────────────────────────────────────────────────────────────

_STOP = {"stop": "end_turn", "length": "max_tokens", "tool_calls": "tool_use", "function_call": "tool_use", "content_filter": "end_turn"}


def error_for(status: int, message: str) -> tuple[int, dict]:
    """An upstream error as an Anthropic error body, with a status of the same class: 429 rate_limit_error, 401
    authentication_error, 403 permission_error, 400 (and 422) invalid_request_error, 404 not_found_error, 5xx and a timeout
    api_error (or overloaded_error for 503 and 529)."""
    message = message or f"the provider answered {status}"
    if status == 429:
        return 429, error_body("rate_limit_error", message)
    if status == 401:
        return 401, error_body("authentication_error", message)
    if status == 403:
        return 403, error_body("permission_error", message)
    if status in (400, 422):
        return 400, error_body("invalid_request_error", message)
    if status == 404:
        return 404, error_body("not_found_error", message)
    if status == 413:
        return 413, error_body("request_too_large", message)
    if status in (503, 529):
        return 529, error_body("overloaded_error", message)
    if status >= 500:
        return status, error_body("api_error", message)
    return 400, error_body("invalid_request_error", message)


def message_of(raw: bytes) -> str:
    """The provider's own sentence from an error body (``error.message``, or a list's first), else ``""``. Bounded."""
    try:
        data = json.loads(raw)
    except ValueError:
        return ""
    if isinstance(data, list) and data:
        data = data[0]
    error = data.get("error") if isinstance(data, dict) else None
    text = error.get("message") if isinstance(error, dict) else error if isinstance(error, str) else None
    return text[:500] if isinstance(text, str) else ""


class StreamTranslator:
    """Feeds on upstream ``data:`` payloads (already split from the SSE lines) and yields Anthropic events as bytes."""

    def __init__(self, model: str, *, signatures: bool = False):
        self.model = model
        #: D276: a tool call is held until it is complete, so the signature (which may come in a later piece of it) goes into its id.
        self.signatures = signatures
        self.held: dict | None = None
        self.index = -1  # the index of the last block opened
        self.open: str | None = None  # "text" or "tool" while a block is open
        self.call: dict | None = None  # the tool call being written: id, upstream index, name, whether it had arguments
        self.calls = 0
        self.finish: str | None = None
        self.usage = {"input_tokens": 0, "output_tokens": 0}
        #: D287. What the provider's last `usage` object said, as it said it (prompt, completion, total, cached prompt tokens), or
        #: None when no chunk carried one. The spend meter (engine_prices.py) reads it; nothing else does.
        self.reported: dict[str, int | None] | None = None
        self.done = False

    def start(self) -> bytes:
        message = {"id": "msg_freeduet", "type": "message", "role": "assistant", "model": self.model, "content": [],
                   "stop_reason": None, "stop_sequence": None, "usage": {"input_tokens": 0, "output_tokens": 0}}
        return sse("message_start", {"type": "message_start", "message": message})

    def _release(self) -> Iterator[bytes]:
        """The held tool call as one block: start (with the id that carries the signature), its whole arguments, stop."""
        held, self.held = self.held, None
        if held is None:
            return
        self.index += 1
        yield sse("content_block_start", {"type": "content_block_start", "index": self.index,
                                          "content_block": {"type": "tool_use", "id": pack_id(held["id"], held["signature"]),
                                                            "name": held["name"], "input": {}}})
        yield sse("content_block_delta", {"type": "content_block_delta", "index": self.index,
                                          "delta": {"type": "input_json_delta", "partial_json": "".join(held["args"]) or "{}"}})
        yield sse("content_block_stop", {"type": "content_block_stop", "index": self.index})

    def _hold(self, piece: dict) -> Iterator[bytes]:
        function = piece.get("function") if isinstance(piece.get("function"), dict) else {}
        call_id = piece.get("id") if isinstance(piece.get("id"), str) and piece.get("id") else None
        name = function.get("name") if isinstance(function.get("name"), str) and function.get("name") else None
        at = piece.get("index") if isinstance(piece.get("index"), int) else 0
        held = self.held
        if held is None or (call_id is not None and call_id != held["id"] and held["id_given"]) or at != held["at"] or (
            name is not None and held["name"]
        ):
            yield from self._close()
            yield from self._release()
            self.calls += 1
            held = self.held = {"id": call_id or f"toolu_{self.calls}", "id_given": call_id is not None, "at": at,
                                "name": name or "", "args": [], "signature": None}
        elif call_id is not None and not held["id_given"]:
            held["id"], held["id_given"] = call_id, True
        if name and not held["name"]:
            held["name"] = name
        arguments = function.get("arguments")
        if isinstance(arguments, str) and arguments:
            held["args"].append(arguments)
        held["signature"] = signature_of(piece) or held["signature"]

    def _close(self) -> Iterator[bytes]:
        if self.open is None:
            return
        if self.open == "tool" and self.call is not None and not self.call["args"]:
            yield sse("content_block_delta", {"type": "content_block_delta", "index": self.index,
                                              "delta": {"type": "input_json_delta", "partial_json": "{}"}})
        yield sse("content_block_stop", {"type": "content_block_stop", "index": self.index})
        self.open = None
        self.call = None

    def _text(self, text: str) -> Iterator[bytes]:
        if self.open != "text":
            yield from self._close()
            yield from self._release()
            self.index += 1
            self.open = "text"
            yield sse("content_block_start", {"type": "content_block_start", "index": self.index,
                                              "content_block": {"type": "text", "text": ""}})
        yield sse("content_block_delta", {"type": "content_block_delta", "index": self.index,
                                          "delta": {"type": "text_delta", "text": text}})

    def _tool(self, piece: dict) -> Iterator[bytes]:
        function = piece.get("function") if isinstance(piece.get("function"), dict) else {}
        call_id = piece.get("id") if isinstance(piece.get("id"), str) and piece.get("id") else None
        name = function.get("name") if isinstance(function.get("name"), str) and function.get("name") else None
        at = piece.get("index") if isinstance(piece.get("index"), int) else 0
        current = self.call
        # A new call starts on a new id, a new upstream index, or a second name; arguments continue the one being written.
        fresh = (
            self.open != "tool"
            or current is None
            or (call_id is not None and call_id != current["id"])
            or at != current["at"]
            or (name is not None and current["named"])
        )
        if fresh:
            yield from self._close()
            self.index += 1
            self.calls += 1
            self.open = "tool"
            self.call = {"id": call_id or f"toolu_{self.calls}", "at": at, "named": name is not None, "args": False}
            yield sse("content_block_start", {"type": "content_block_start", "index": self.index,
                                              "content_block": {"type": "tool_use", "id": self.call["id"], "name": name or "", "input": {}}})
        arguments = function.get("arguments")
        if isinstance(arguments, str) and arguments:
            self.call["args"] = True
            yield sse("content_block_delta", {"type": "content_block_delta", "index": self.index,
                                              "delta": {"type": "input_json_delta", "partial_json": arguments}})

    def feed(self, payload: str) -> Iterator[bytes]:
        """One ``data:`` payload. Raises :class:`BadChunk` for what is not a Chat Completions chunk."""
        if payload.strip() == "[DONE]":
            self.done = True
            return
        try:
            chunk = json.loads(payload)
        except ValueError as error:
            raise BadChunk("the provider sent a chunk that is not JSON") from error
        if not isinstance(chunk, dict):
            raise BadChunk("the provider sent a chunk that is not an object")
        if "error" in chunk and "choices" not in chunk:
            error = chunk["error"]
            raise BadChunk((error.get("message") if isinstance(error, dict) else str(error))[:300] or "the provider sent an error")
        usage = chunk.get("usage")
        if isinstance(usage, dict):
            for ours, theirs in (("input_tokens", "prompt_tokens"), ("output_tokens", "completion_tokens")):
                if isinstance(usage.get(theirs), int):
                    self.usage[ours] = usage[theirs]
            details = usage.get("prompt_tokens_details")
            self.reported = {
                "prompt": usage.get("prompt_tokens"),
                "completion": usage.get("completion_tokens"),
                "total": usage.get("total_tokens"),
                "cached": details.get("cached_tokens") if isinstance(details, dict) else None,
                "cache_write": details.get("cache_write_tokens") if isinstance(details, dict) else None,  # D304: used only for a host that names it
            }
        choices = chunk.get("choices")
        if not isinstance(choices, list):
            raise BadChunk("the provider sent a chunk with no choices list")
        for choice in choices[:1]:
            if not isinstance(choice, dict):
                raise BadChunk("the provider sent a malformed choice")
            delta = choice.get("delta") if isinstance(choice.get("delta"), dict) else {}
            text = delta.get("content")
            if isinstance(text, str) and text:
                yield from self._text(text)
            for piece in delta.get("tool_calls") or []:
                if isinstance(piece, dict):
                    yield from (self._hold(piece) if self.signatures else self._tool(piece))
            if isinstance(choice.get("finish_reason"), str):
                self.finish = choice["finish_reason"]

    def end(self) -> Iterator[bytes]:
        """The stream ended well: close the block, then ``message_delta`` and ``message_stop``."""
        yield from self._close()
        yield from self._release()
        reason = "tool_use" if self.calls else _STOP.get(self.finish or "stop", "end_turn")
        yield sse("message_delta", {"type": "message_delta", "delta": {"stop_reason": reason, "stop_sequence": None},
                                    "usage": {"output_tokens": self.usage["output_tokens"], "input_tokens": self.usage["input_tokens"]}})
        yield sse("message_stop", {"type": "message_stop"})


def completion_as_chunk(data: Any) -> str:
    """D273 (review): a provider that answers ``stream: true`` with one plain chat completion. Its ``message`` becomes the one chunk
    the stream path reads (text, tool calls with their own index, finish reason, usage), so both paths make the same events."""
    if not isinstance(data, dict) or not isinstance(data.get("choices"), list) or not data["choices"]:
        raise BadChunk("the provider's answer is not a chat completion")
    choice = data["choices"][0]
    message = choice.get("message") if isinstance(choice, dict) else None
    if not isinstance(message, dict):
        raise BadChunk("the provider's answer is not a chat completion")
    delta: dict = {"content": message.get("content")}
    calls = message.get("tool_calls")
    if isinstance(calls, list):
        delta["tool_calls"] = [{**c, "index": i} for i, c in enumerate(calls) if isinstance(c, dict)]
    chunk = {"choices": [{"delta": delta, "finish_reason": choice.get("finish_reason") or "stop"}]}
    if isinstance(data.get("usage"), dict):
        chunk["usage"] = data["usage"]
    return json.dumps(chunk)


class BadChunk(ValueError):
    """The upstream's stream is not a Chat Completions stream. Carries a sentence with no key and no address in it."""
