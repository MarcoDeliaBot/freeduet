# Copyright the open-duet authors (https://github.com/Anil-matcha/open-duet).
# Licensed under the Apache License, Version 2.0; see LICENSE-APACHE-2.0 in openbot/agent-freeduet.
#
# Ported from Anil-matcha/open-duet, backend/app/services/local_claude_stream.py.
# Modified for FreeDuet: the parser returns typed items (message start, text delta, tool use,
# final result) in stream order instead of strings plus side lists; tool uses are kept only for the
# `freeduet` MCP server and carry their input; approval control requests, tool summaries, usage and
# the stored-message bookkeeping were removed (approvals belong to OpenBot, D4); the structured
# `error` an API-error assistant message carries is kept, for the sign-in check (D12). Token counts are read again,
# for the spend ledger only (ledger.py): the numbers the CLI reports, nothing else of `usage`, no cost.
"""Claude Code's `--output-format stream-json` lines as the few things a segment acts on.

The CLI interleaves many other events with the ones that matter (`system/init`, `system/status`,
`rate_limit_event`, and whatever a newer version adds). This parser acts on an allowlist and skips
everything else, so an unknown event, a malformed line or a missing field never fails a run.
"""

import json
import re
import time
from collections.abc import Callable
from dataclasses import dataclass, field

MCP_PREFIX = "mcp__freeduet__"
# The CLI's own answer to a call for a name it has no tool under (cli.js): the call never reaches the
# bridge, so this line is the only trace it leaves. The name is word characters and hyphens: newer
# CLIs add ". <name> is not a tool you can call" after it.
NO_SUCH_TOOL = re.compile(r"No such tool available: ([\w-]+)")


@dataclass(frozen=True)
class MessageStart:
    message_id: str | None


@dataclass(frozen=True)
class TextDelta:
    message_id: str | None
    text: str


@dataclass(frozen=True)
class ToolUse:
    message_id: str | None
    id: str
    name: str  # without the MCP prefix: the OpenBot tool name
    input: dict


@dataclass(frozen=True)
class Final:
    text: str | None
    is_error: bool


@dataclass(frozen=True)
class Refused:
    """A call the CLI answered itself with "No such tool available". The bridge never heard of it.

    `called_as` is the name exactly as the model sent it (`mcp__freeduet__make_page`, or a plain
    `make_page` the CLI has no tool under), `name` the same without the MCP prefix. `input` and
    `message_id` come from the call's own tool_use line, None when that line was not read.
    """

    id: str | None
    called_as: str
    name: str
    input: dict | None
    message_id: str | None


Item = MessageStart | TextDelta | ToolUse | Final | Refused

# D366. What a run looked like from outside, never what it said: each raw line gets a short label made of fixed words, counted.
LABEL_PART = re.compile(r"^[a-z_]{1,40}$")
MAX_LABELS = 40  # distinct labels kept; the rest count as "other"
MAX_RETRIES = 10  # retry notices kept (attempt number and HTTP status, integers)
OTHER = "other"

# D375. The plan's own report, as `rate_limit_event` carries it: kept as an allowlist of plain fields, never the whole object.
FIELD_PART = re.compile(r"^[A-Za-z_]{1,40}$")
MAX_WINDOWS = 6
MAX_FIELD_NAMES = 40
MAX_EPOCH_MS = 1e11  # a reset time above this is in milliseconds


def _text_of(content) -> str:
    if not isinstance(content, list):
        return ""
    return "".join(
        block.get("text", "")
        for block in content
        if isinstance(block, dict) and block.get("type") == "text" and isinstance(block.get("text"), str)
    )


def _count(value) -> int | None:
    """A token count as the CLI reports it: a whole number of 0 or more, else None (never a guess)."""
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None


_GIVEN = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens")


def _given(usage) -> int | None:
    """Every token the model was given in one call, cached ones included: the three input counts of a `usage` block
    that are numbers, added. None when the block has none of them."""
    if not isinstance(usage, dict):
        return None
    found = [count for count in (_count(usage.get(name)) for name in _GIVEN) if count is not None]
    return sum(found) if found else None


def _cache(usage) -> tuple[int | None, int | None]:
    """The cached part of one call's input, as the CLI reports it: (read, written), each None when it gave no number.
    Both are already inside :func:`_given`'s total; they are kept apart only so the token counter can show them."""
    if not isinstance(usage, dict):
        return (None, None)
    return (_count(usage.get("cache_read_input_tokens")), _count(usage.get("cache_creation_input_tokens")))


def _sum_known(values) -> int | None:
    found = [value for value in values if value is not None]
    return sum(found) if found else None


def _whole(value) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) else None


def _part(value) -> str | None:
    return value if isinstance(value, str) and LABEL_PART.match(value) else None


def _utilization(value) -> float | None:
    """A share of a window used, as the CLI reports it: a number from 0 to 1, else None (never a guess, never a percentage made up)."""
    if isinstance(value, bool) or not isinstance(value, (int, float)) or value != value:
        return None
    return float(value) if 0 <= value <= 1 else None


def _epoch(value) -> float | None:
    """A reset time as seconds since 1970 (the CLI's own seconds; milliseconds are turned into seconds), else None."""
    if isinstance(value, bool) or not isinstance(value, (int, float)) or value != value or value <= 0 or value > 4e12:
        return None
    return float(value) / 1000 if value > MAX_EPOCH_MS else float(value)


def _word(value) -> str | None:
    return value if isinstance(value, str) and LABEL_PART.match(value) else None


def reduce_rate_limit(info) -> dict | None:
    """D375. One `rate_limit_info`, cut down to plain fields: `status`, `type` (rateLimitType), `resets_at`, `utilization`,
    `using_overage` and `windows` (a list of `name`, `utilization`, `resets_at`, from `unifiedWindows`). A field that is not the
    expected kind of number or short word is left out; anything not listed here is dropped. None when nothing is left."""
    if not isinstance(info, dict):
        return None
    out: dict = {}
    for key, value in (
        ("status", _word(info.get("status"))), ("type", _word(info.get("rateLimitType"))),
        ("resets_at", _epoch(info.get("resetsAt"))), ("utilization", _utilization(info.get("utilization"))),
        ("using_overage", info.get("isUsingOverage") if isinstance(info.get("isUsingOverage"), bool) else None),
    ):
        if value is not None:
            out[key] = value
    windows = info.get("unifiedWindows")
    kept: list[dict] = []
    if isinstance(windows, dict):
        for name, window in windows.items():
            if len(kept) >= MAX_WINDOWS:
                break
            if _word(name) is None or not isinstance(window, dict):
                continue
            entry = {"name": name}
            share, resets = _utilization(window.get("utilization")), _epoch(window.get("resetsAt"))
            if share is not None:
                entry["utilization"] = share
            if resets is not None:
                entry["resets_at"] = resets
            if len(entry) > 1:
                kept.append(entry)
    if kept:
        out["windows"] = kept
    return out or None


def rate_limit_fields(info) -> list[str]:
    """D375. The NAMES of the fields a `rate_limit_info` carried (`status`, `unifiedWindows.five_hour.utilization`), never a value, so the
    timing record tells which fields this CLI sends. A name that is not letters and underscores is left out."""
    names: list[str] = []

    def add(*parts) -> None:
        if len(names) < MAX_FIELD_NAMES and all(isinstance(p, str) and FIELD_PART.match(p) for p in parts):
            name = ".".join(parts)
            if name not in names:
                names.append(name)

    if not isinstance(info, dict):
        return names
    for key, value in info.items():
        add(key)
        if key == "unifiedWindows" and isinstance(value, dict):
            for window, body in value.items():
                add(key, window)
                if isinstance(body, dict):
                    for inner in body:
                        add(key, window, inner)
    return names


def _label(event: dict) -> str:
    """A fixed-form label for one line: `type`, `system/<subtype>`, `stream_event/<inner>`, `.../content_block_delta/<delta type>`,
    `.../content_block_start/<block type>`. A part that is not 1 to 40 lowercase letters or underscores makes it `other`: a label
    is never a way for a byte of content to reach a log."""
    kind = _part(event.get("type"))
    if kind is None:
        return OTHER
    if kind == "system":
        if event.get("subtype") is None:
            return "system"
        sub = _part(event.get("subtype"))
        return f"system/{sub}" if sub else OTHER
    if kind != "stream_event":
        return kind
    inner = event.get("event")
    inner_type = _part(inner.get("type")) if isinstance(inner, dict) else None
    if inner_type is None:
        return OTHER
    if inner_type == "content_block_delta":
        delta = inner.get("delta")
        sub = _part(delta.get("type")) if isinstance(delta, dict) else None
        return f"stream_event/{inner_type}/{sub}" if sub else OTHER
    if inner_type == "content_block_start":
        block = inner.get("content_block")
        sub = _part(block.get("type")) if isinstance(block, dict) else None
        return f"stream_event/{inner_type}/{sub}" if sub else OTHER
    return f"stream_event/{inner_type}"


@dataclass
class StreamParser:
    """Feed it one raw line at a time; it returns the items that line adds, in order.

    Text comes from stream deltas, or from a full `assistant` snapshot for a message that produced
    no deltas, never both for the same message.
    """

    skipped_lines: int = 0
    init_seen: bool = False
    # An API error the CLI reported as a synthetic assistant message: its text and its kind
    # (`authentication_failed`, `rate_limit`, `billing_error`, ...), never shown as the answer.
    api_error: str | None = None
    api_error_kind: str | None = None
    # The HTTP status the CLI says that error had (`api_error_status`), when it says one: a gateway's answer, as an int.
    api_error_status: int | None = None
    # A usage or rate limit refusing this account (`rate_limit_event`, status "rejected").
    limit_refused: bool = False
    limit_resets_at: float | None = None
    # D375. The last `rate_limit_event` of the turn, reduced (:func:`reduce_rate_limit`), and the names of its fields.
    rate_limit: dict | None = None
    rate_limit_names: list = field(default_factory=list)
    # D207. The last message of the turn ended because the model reached its output limit (stop_reason
    # "max_tokens"): the answer was cut where it stands. Read from `message_delta` and from the result line.
    cut_off: bool = False
    # Tools the model called that the CLI answered with "No such tool available" (names without the
    # MCP prefix, then the names as the model sent them): the call went nowhere.
    unavailable: list[str] = field(default_factory=list)
    unavailable_as: list[str] = field(default_factory=list)
    # What the init event said: each MCP server's status, and the tools it listed (with their prefix).
    mcp_servers: dict[str, str] = field(default_factory=dict)
    init_tools: list[str] = field(default_factory=list)
    final: Final | None = None
    _current_message: str | None = None
    _messages_with_deltas: set = field(default_factory=set)
    _snapshot_seen: dict = field(default_factory=dict)
    _tools_seen: set = field(default_factory=set)
    _calls: dict = field(default_factory=dict)  # tool_use id -> (message id, name as sent, input), any name
    # Token use, for the spend ledger (read through :meth:`usage`). Per message: [given, wrote], from the stream's
    # `message_start` (what the model was given) and `message_delta` (what it wrote, final), else from the `assistant`
    # snapshot (whose count of what the model wrote is a placeholder while the message is still streaming). The result
    # line's own totals for the whole run win when that line was read; a segment that ends on a tool never reads it.
    _use_by_message: dict = field(default_factory=dict)
    _use_key: str | None = None
    _result_use: tuple | None = None
    # The cached part of that input, for the token counter (:meth:`cache_usage`): the same sources, read the same way.
    _cache_by_message: dict = field(default_factory=dict)
    _result_cache: tuple | None = None
    # D366. The record of the lines seen (see :meth:`timing`): counts by label and the monotonic time of the first of each kind.
    clock: Callable[[], float] = time.monotonic
    label_counts: dict = field(default_factory=dict)
    first_line_at: float | None = None
    init_at: float | None = None
    message_start_at: float | None = None
    thinking_at: float | None = None
    output_at: float | None = None
    last_line_at: float | None = None
    last_label: str | None = None
    retries: list = field(default_factory=list)  # [attempt, HTTP status] pairs; integers only, None when the line has none

    def feed(self, raw: bytes | str) -> list[Item]:
        items = self._feed(raw)
        if self.output_at is None and any(isinstance(item, (TextDelta, ToolUse)) for item in items):
            try:
                self.output_at = self.clock()
            except Exception:  # noqa: BLE001  # the record never changes what a turn gets
                pass
        return items

    def _feed(self, raw: bytes | str) -> list[Item]:
        if self.final is not None:
            # The result line ends the turn. Nothing after it may change what the turn amounted
            # to, which the segment reads from this parser after the reader has moved on.
            return []
        event = self._decode(raw)
        self._observe(event)
        if event is None:
            return []
        if event.get("parent_tool_use_id"):
            return []  # a sub-agent's output, not this conversation's
        kind = event.get("type")
        if kind == "stream_event":
            return self._stream_event(event.get("event"))
        if kind == "system" and event.get("subtype") == "init":
            self._init(event)
        elif kind == "user":
            return self._tool_errors(event.get("message"))
        elif kind == "rate_limit_event":
            self._rate_limit(event.get("rate_limit_info"))
        elif kind == "assistant":
            if self._api_error(event):
                return []
            self._usage_of_snapshot(event.get("message"))
            return self._assistant(event.get("message"))
        elif kind == "result":
            self._usage_of_result(event.get("usage"))
            text = event.get("result")
            if event.get("stop_reason") == "max_tokens":
                self.cut_off = True
            self.final = Final(text=text if isinstance(text, str) else None, is_error=bool(event.get("is_error")))
            return [self.final]
        return []

    def _observe(self, event: dict | None) -> None:
        """Count the line by its label. Records no content, and never raises or changes what `feed` returns."""
        try:
            now = self.clock()
            label = _label(event) if event is not None else OTHER
            if label not in self.label_counts and len(self.label_counts) >= MAX_LABELS:
                label = OTHER
            self.label_counts[label] = self.label_counts.get(label, 0) + 1
            self.last_line_at, self.last_label = now, label
            if self.first_line_at is None:
                self.first_line_at = now
            if label == "system/init" and self.init_at is None:
                self.init_at = now
            elif label == "stream_event/message_start" and self.message_start_at is None:
                self.message_start_at = now
            elif label.endswith("/thinking_delta") and self.thinking_at is None:
                self.thinking_at = now
            elif label == "system/api_retry" and len(self.retries) < MAX_RETRIES and event is not None:
                self.retries.append([_whole(event.get("attempt")), _whole(event.get("error_status"))])
        except Exception:  # noqa: BLE001  # the record must never change a turn
            return

    def timing(self, start: float) -> dict:
        """Seconds from `start` (a reading of this parser's clock) to the first line, `init`, the first message start, the first
        thinking delta, the first output (text or a tool call) and the last line, each None when it never came; the line counts
        by label; the last label; the retry notices as [attempt, status]. Numbers and fixed labels only."""
        def since(moment: float | None) -> float | None:
            return None if moment is None else round(max(moment - start, 0.0), 3)

        return {
            "first_line": since(self.first_line_at), "init": since(self.init_at), "message_start": since(self.message_start_at),
            "thinking": since(self.thinking_at), "output": since(self.output_at), "last_line": since(self.last_line_at),
            "last_label": self.last_label, "events": dict(self.label_counts), "retries": [list(r) for r in self.retries],
            "limit_fields": list(self.rate_limit_names),
        }

    def _decode(self, raw: bytes | str) -> dict | None:
        try:
            text = raw.decode("utf-8", errors="replace") if isinstance(raw, bytes) else raw
            text = text.strip()
            if not text:
                return None
            decoded = json.loads(text)
        except (ValueError, TypeError, RecursionError):
            self.skipped_lines += 1
            return None
        if not isinstance(decoded, dict):
            self.skipped_lines += 1
            return None
        return decoded

    def _rate_limit(self, info) -> None:
        try:
            reduced = reduce_rate_limit(info)
            if reduced is not None:
                self.rate_limit = reduced
                self.rate_limit_names = rate_limit_fields(info)
        except Exception:  # noqa: BLE001  # what the plan reports never changes a turn
            pass
        if not isinstance(info, dict) or info.get("status") != "rejected" or info.get("isUsingOverage") is True:
            return
        self.limit_refused = True
        resets = info.get("resetsAt")
        if isinstance(resets, (int, float)) and not isinstance(resets, bool) and resets > 0:
            self.limit_resets_at = float(resets)

    def _init(self, event: dict) -> None:
        self.init_seen = True
        servers, tools = event.get("mcp_servers"), event.get("tools")
        self.mcp_servers = {
            server["name"]: str(server.get("status"))
            for server in servers if isinstance(server, dict) and isinstance(server.get("name"), str)
        } if isinstance(servers, list) else {}
        self.init_tools = [tool for tool in tools if isinstance(tool, str)] if isinstance(tools, list) else []

    def _tool_errors(self, message) -> list[Item]:
        refused: list[Item] = []
        content = message.get("content") if isinstance(message, dict) else None
        for block in content if isinstance(content, list) else []:
            if not isinstance(block, dict) or block.get("type") != "tool_result" or block.get("is_error") is not True:
                continue
            found = NO_SUCH_TOOL.search(block["content"]) if isinstance(block.get("content"), str) else None
            if not found:
                continue
            called_as = found.group(1)
            name = called_as.removeprefix(MCP_PREFIX)
            self.unavailable.append(name)
            self.unavailable_as.append(called_as)
            tool_id = block.get("tool_use_id") if isinstance(block.get("tool_use_id"), str) else None
            message_id, _, tool_input = self._calls.get(tool_id) or (None, called_as, None)
            refused.append(Refused(tool_id, called_as, name, tool_input, message_id))
        return refused

    def _api_error(self, event: dict) -> bool:
        message = event.get("message") if isinstance(event.get("message"), dict) else {}
        flagged = (
            isinstance(event.get("error"), str)
            or event.get("isApiErrorMessage") is True
            or message.get("isApiErrorMessage") is True
        )
        if not flagged:
            return False
        error = event.get("error")
        self.api_error_kind = error if isinstance(error, str) else None
        self.api_error = _text_of(message.get("content")).strip() or self.api_error_kind or "API error"
        status = event.get("api_error_status")
        self.api_error_status = status if isinstance(status, int) and not isinstance(status, bool) else None
        return True

    def _stream_event(self, inner) -> list[Item]:
        if not isinstance(inner, dict):
            return []
        inner_type = inner.get("type")
        if inner_type == "message_start":
            message = inner.get("message")
            message_id = message.get("id") if isinstance(message, dict) else None
            self._current_message = message_id if isinstance(message_id, str) else None
            self._usage_of_start(message)
            return [MessageStart(self._current_message)]
        if inner_type == "message_delta":
            self._usage_of_delta(inner.get("usage"))
            delta = inner.get("delta")
            reason = delta.get("stop_reason") if isinstance(delta, dict) else None
            if isinstance(reason, str):
                self.cut_off = reason == "max_tokens"  # the last message's reason is the one that counts
            return []
        if inner_type == "content_block_delta":
            delta = inner.get("delta")
            if not isinstance(delta, dict) or delta.get("type") != "text_delta":
                return []
            chunk = delta.get("text")
            if not isinstance(chunk, str) or not chunk:
                return []
            if self._current_message is not None:
                self._messages_with_deltas.add(self._current_message)
            return [TextDelta(self._current_message, chunk)]
        return []

    def _assistant(self, message) -> list[Item]:
        if not isinstance(message, dict) or not isinstance(message.get("content"), list):
            return []
        message_id = message.get("id") if isinstance(message.get("id"), str) else None
        items: list[Item] = []
        if message_id is None or message_id not in self._messages_with_deltas:
            snapshot = _text_of(message["content"])
            key = message_id or ""
            previous = self._snapshot_seen.get(key, "")
            # A later snapshot of the same message may repeat what an earlier one carried.
            new_text = snapshot[len(previous):] if snapshot.startswith(previous) else snapshot
            self._snapshot_seen[key] = snapshot if snapshot.startswith(previous) else previous + snapshot
            if new_text:
                items.append(TextDelta(message_id, new_text))
        for block in message["content"]:
            if not isinstance(block, dict) or block.get("type") != "tool_use":
                continue
            tool_id, name = block.get("id"), block.get("name")
            if not isinstance(tool_id, str) or not isinstance(name, str):
                continue
            tool_input = block.get("input") if isinstance(block.get("input"), dict) else {}
            # Every call is remembered, whatever its name: one the CLI refuses is told apart from the
            # model's own words only by this line.
            self._calls.setdefault(tool_id, (message_id, name, tool_input))
            if not name.startswith(MCP_PREFIX):
                continue
            if tool_id in self._tools_seen:
                continue  # the same call can appear in more than one snapshot
            self._tools_seen.add(tool_id)
            items.append(ToolUse(message_id, tool_id, name[len(MCP_PREFIX):], tool_input))
        return items

    # -- token use (the spend ledger) -----------------------------------------------------------

    def _usage_of_start(self, message) -> None:
        message = message if isinstance(message, dict) else {}
        message_id = message.get("id") if isinstance(message.get("id"), str) else None
        self._use_key = message_id if message_id is not None else f"#{len(self._use_by_message)}"
        usage = message.get("usage")
        entry = self._use_by_message.setdefault(self._use_key, [None, None])
        given = _given(usage)
        wrote = _count(usage.get("output_tokens")) if isinstance(usage, dict) else None
        entry[0] = given if given is not None else entry[0]
        entry[1] = wrote if entry[1] is None else entry[1]  # a placeholder: `message_delta` says the real one
        self._note_cache(self._use_key, usage)

    def _usage_of_delta(self, usage) -> None:
        entry = self._use_by_message.get(self._use_key) if self._use_key is not None else None
        if entry is None or not isinstance(usage, dict):
            return
        wrote, given = _count(usage.get("output_tokens")), _given(usage)
        entry[1] = wrote if wrote is not None else entry[1]
        entry[0] = given if given is not None else entry[0]
        if self._use_key is not None:
            self._note_cache(self._use_key, usage)

    def _note_cache(self, key: str, usage) -> None:
        read, wrote = _cache(usage)
        if read is None and wrote is None:
            return
        entry = self._cache_by_message.setdefault(key, [None, None])
        entry[0] = read if read is not None else entry[0]
        entry[1] = wrote if wrote is not None else entry[1]

    def _usage_of_snapshot(self, message) -> None:
        """A message the stream events did not carry (no partial messages): its snapshot's own counts, once."""
        if not isinstance(message, dict) or not isinstance(message.get("id"), str):
            return
        if message["id"] in self._use_by_message:
            return
        usage = message.get("usage")
        if isinstance(usage, dict):
            self._use_by_message[message["id"]] = [_given(usage), _count(usage.get("output_tokens"))]
            self._note_cache(message["id"], usage)

    def _usage_of_result(self, usage) -> None:
        if not isinstance(usage, dict):
            return
        given, wrote = _given(usage), _count(usage.get("output_tokens"))
        if given is not None or wrote is not None:
            self._result_use = (given, wrote)
        if any(count is not None for count in _cache(usage)):
            self._result_cache = _cache(usage)

    def cache_usage(self) -> tuple[int | None, int | None] | None:
        """The cached part of the input the CLI reported so far: (read, written), each None when it reported no number, or
        None when it reported nothing. Same rule as :meth:`usage`: the result line's totals, else the sum over the messages."""
        if self._result_cache is not None:
            return self._result_cache
        if not self._cache_by_message:
            return None
        entries = list(self._cache_by_message.values())
        return (_sum_known(entry[0] for entry in entries), _sum_known(entry[1] for entry in entries))

    def usage(self) -> tuple[int | None, int | None] | None:
        """What the CLI reported about token use so far: (given, wrote), each None when it reported no number, or None
        when it reported nothing at all. The result line's totals when it was read, else the sum over the messages seen."""
        if self._result_use is not None:
            return self._result_use
        if not self._use_by_message:
            return None
        given = [entry[0] for entry in self._use_by_message.values() if entry[0] is not None]
        wrote = [entry[1] for entry in self._use_by_message.values() if entry[1] is not None]
        if not given and not wrote:
            return None
        return (sum(given) if given else None, sum(wrote) if wrote else None)
