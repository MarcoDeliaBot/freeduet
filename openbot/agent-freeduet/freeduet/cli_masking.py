"""Masking for Claude Code with the person's own plan (D402; the engine is `claude_engine.py`).

The CLI talks to Anthropic by itself, so FreeDuet has no hop between the two (and never builds one: it would carry the plan's own
Authorization header through FreeDuet's code). The masking of D400 (`masking.py`) is therefore done on FreeDuet's own side of the CLI:

- OUT, to the CLI: the system text and the prompt that agent-freeduet writes (`segment.py` renders them, `claude_cli.build_command`
  puts the system text on the command line or in `system.txt`, and `claude_engine.py` writes the prompt to stdin), and every result
  the MCP bridge hands back (`bridge/ipc.py`, `BridgeHost`), are masked with ONE :class:`masking.Masker` for the segment.
- IN, from the CLI: the text it streams, the arguments of its tool calls (both the `tool_use` line and the call that reaches the
  bridge) and its result text are restored here, before `segment.py` builds an event from them. So the approval card, the server's
  approval policy and the stored messages see the real values, exactly as before.

The map lives in the segment's `Masker`, in memory, and is cleared when the segment ends on any path. Nothing here logs a value.
A masking error holds the turn back (one sentence, nothing sent). The switch is the one of D400 (`masking.is_on`).

NOT COVERED, exactly: pictures (their bytes go to the CLI as they are); the tool definitions the bridge lists; the CLI's own thinking
(not restored, never shown); anything the CLI could read by itself outside the MCP bridge (the command is locked down to no built-in
tool, `claude_cli.LOCKDOWN_ARGS` `--tools ""`, and only `mcp__freeduet` is allowed); a secret the patterns do not know.
"""

from __future__ import annotations

import dataclasses
from typing import Any

from . import masking
from .masking import Masker, MaskingError, TextRestorer
from .engine_adapter import Finished
from .stream_json import Refused, TextDelta, ToolUse


def for_claude_code(engine_key: str) -> Masker | None:
    """The segment's Masker for Claude Code on the person's own plan (engine key `claude-code`), or None: another engine (a
    local model, a compatible entry with its own hop in `system_role_proxy.py`) is not masked here, and nothing is masked when the
    switch is off. Read at the start of each segment, like the switch of D400."""
    return Masker() if engine_key == "claude-code" and masking.is_on() else None


def for_engine(engine) -> Masker | None:
    """The segment's Masker: for Claude Code on the person's own plan, and (D440) for an engine whose own hop masks, because
    the hop only ever sees text that is already cleaned. The hop leaves this Masker's placeholders as they are."""
    masked = getattr(engine, "masked", None)
    return Masker() if masked is not None and masked() else for_claude_code(engine.key)


def mask_input(masker: Masker, *texts: str | None) -> tuple[str | None, ...]:
    """The texts handed to the CLI, masked. Raises :class:`MaskingError` for any error (fail closed): the CLI is then not started."""
    try:
        return tuple(None if text is None else masker.mask_text(text) for text in texts)
    except Exception as error:  # noqa: BLE001 - whatever went wrong, nothing is sent
        raise MaskingError(type(error).__name__) from None


def mask_reply(masker: Masker, text: str) -> str:
    """A tool result on its way to the CLI. Raises :class:`MaskingError` like :func:`mask_input`."""
    return mask_input(masker, text)[0] or ""


def restore_arguments(masker: Masker, arguments: dict) -> dict:
    """The arguments of a tool call the CLI made, with every placeholder of this segment put back (before any check or card)."""
    restored = masker.restore_value(arguments)
    return restored if isinstance(restored, dict) else arguments


class RestoringSink:
    """Wraps the segment's sink: what the engine reads from the CLI is restored before the segment sees it. Text arrives in pieces, so
    a piece that ends inside a possible placeholder is held until the next piece, the next item or the end of the stream."""

    def __init__(self, inner: Any, masker: Masker):
        self._inner, self._masker = inner, masker
        self._pieces: dict[str | None, TextRestorer] = {}

    @property
    def ready(self):  # the segment's `_InboxSink` future, read by the guards' second turn
        return self._inner.ready

    def started(self) -> None:
        self._inner.started()

    async def _flush(self) -> None:
        pieces, self._pieces = self._pieces, {}
        for message_id, restorer in pieces.items():
            rest = restorer.finish()
            if rest:
                await self._inner.put(TextDelta(message_id, rest))

    def _restored(self, item):
        masker = self._masker
        if isinstance(item, ToolUse):
            return dataclasses.replace(item, input=restore_arguments(masker, item.input))
        if isinstance(item, Refused) and isinstance(item.input, dict):
            return dataclasses.replace(item, input=restore_arguments(masker, item.input))
        if isinstance(item, Finished):
            failure = item.failure
            return dataclasses.replace(
                item,
                text=masker.restore_text(item.text) if isinstance(item.text, str) else item.text,
                failure=lambda: masker.restore_value(failure()),
            )
        return item

    async def put(self, item) -> None:
        if isinstance(item, TextDelta):
            restorer = self._pieces.setdefault(item.message_id, TextRestorer(self._masker))
            shown = restorer.feed(item.text)
            if shown:
                await self._inner.put(TextDelta(item.message_id, shown))
            return
        await self._flush()
        await self._inner.put(self._restored(item))

    async def end(self) -> None:
        await self._flush()
        await self._inner.end()
