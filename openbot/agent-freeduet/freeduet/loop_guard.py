"""D392. The loop guard: a member that keeps sending the same refused tool call is stopped.

THE PROBLEM. A model can send one call again and again, unchanged, after it was refused: a validation
error it does not fix, a policy refusal, a card the person answered "no" to. Each try costs a segment, a
card or a hand-off, and the person sees nothing change.

THE IDEA (from Paperclip's repeated-tool-failure guard, see NOTICE.md; the code here is written for this
runtime). The call's identity is its tool name and its arguments, with keys sorted. Two refusals of the same
call in the person's turn, and a third try is not run: the model gets a short refusal and the segment does not
announce it, so no hand-off, card or deployment call is made. Six such stops in one segment end the turn with
a line to the person, at the engine's next request: other work of the same message goes on, and
twice as many stops end the turn whatever else the messages do (segment.py). A call with other arguments is a different call. A timeout, a server error or a lost
connection is not a refusal (it can pass on a second try) and is not counted. A success of the same call
clears its count. A card the person answered "no" counts as the limit at once: the member was told not to try
it again, and the server does not ask again until the person has spoken (`prior?.decision === "deny"` in
server/src/approvals/service.ts).

REFUSALS ONLY. Only a result that is an error (the `error` field set by the server or by the segment) can count, and
only when its text starts with "Refused"/"REFUSED" (this includes the server's "Refused. Invalid ... arguments"), with
"That handoff was not sent", or with the sentence for a declined card. Any other error (a file not found, a failed
build) neither counts nor resets, because the world can change between two tries. Every successful result, whatever
its text says, starts the count again and never counts: a page that begins with "Refused" cannot block a read.
Argument errors are counted only where they carry the "Refused" start; other schema messages are not identifiable
from text and are left out.

WHERE IT SITS, AND WHY. In the segment (`segment.py`, the `call` branch of `_drive_events`), not in the bridge
process and not in the server. The bridge is a child of the CLI and holds nothing between calls; the server
sees only what the segment hands it. The segment holds the whole turn: the conversation so far
(`run.messages`: every call since the person's last message and its result, including what the server decided
on a call it ran) and this segment's own calls (`Story`). So the count is read from the transcript, with no
state to lose when a segment ends, and it ends where the CLI's call arrives, before anything is handed over.
Nothing is changed in the server: the approval gate is not touched, and a refused call is never run, so no
approval is weaker.

LOGS. A stop is logged with the tool's name and the count, never an argument or a result text.
"""

import json
import logging
import re
from collections.abc import Iterable

from .origin import latest_user_message
from .stream_json import MCP_PREFIX

log = logging.getLogger("freeduet.loop_guard")

REPEAT_LIMIT = 2  # refusals of one exact call after which it is not run again
STOP_LIMIT = 6  # calls this guard stopped in one segment, after which the turn ends
_NAME = re.compile(r"[A-Za-z][\w.-]{0,63}")
# What the server tells a member when the person says no: `DECLINED_BY_PERSON` and `HANDOFF_DECLINED_BY_PERSON` in
# server/src/approvals/service.ts, saved as a result with `content` and `error` both set to the sentence (the `denied` branch).
_DECLINE_START = "The person declined this action"
# The server's refusal sentences: "Refused." (the plugin and tool refusals, app.ts, memory/tools.ts, openduet/*.ts, bridge/callback.py)
# and the hand-off's "That handoff was not sent: <reason>" (agents/handoff-tool.ts).
_REFUSAL_START = ("Refused", "REFUSED", "That handoff was not sent")
# A result that can pass on a second try: never counted.
_TRANSIENT = ("could not be completed", "did not answer in time", "timed out", "timeout", "HTTP 5", "HTTP 429", "HTTP 408")

STOPPED_LINE = {
    "en": "I stopped repeating the same refused action: {name} was refused and I kept sending it unchanged. Tell me what you want me to do instead.",
    "it": "Mi sono fermato: continuavo a ripetere la stessa azione rifiutata ({name}). Dimmi cosa vuoi che faccia invece.",
}


def _key(name: str, arguments) -> str:
    return json.dumps([name.removeprefix(MCP_PREFIX), arguments if isinstance(arguments, dict) else {}], sort_keys=True, ensure_ascii=False)


def _arguments(raw) -> dict:
    if isinstance(raw, dict):
        return raw
    try:
        value = json.loads(raw) if isinstance(raw, str) and raw.strip() else {}
    except ValueError:
        return {}
    return value if isinstance(value, dict) else {}


def _weight(result: dict) -> int | None:
    """What one result adds to its call's count. Only a result the server or the segment marked as an error can be a refusal;
    a successful result is tool output (a page, a file) and never matches, whatever its text says.

    None: a success, which starts the call's count again. 0: an error that is not a refusal (a file not found, a failed build)
    or can pass on a second try (a timeout): it neither counts nor resets. 1: a refusal. REPEAT_LIMIT: a card the person declined."""
    text = str(result.get("content") or "")
    if not result.get("error"):
        return None
    if text.startswith(_DECLINE_START):
        return REPEAT_LIMIT
    if any(marker in text for marker in _TRANSIENT):
        return 0
    return 1 if text.startswith(_REFUSAL_START) else 0


def refusals(messages: Iterable[dict]) -> dict[str, int]:
    """Refusals by call key in these messages, in order: a success of the same call starts its count again."""
    messages = list(messages)
    results = {m.get("toolCallId"): m for m in messages if m.get("role") == "tool"}
    counts: dict[str, int] = {}
    for message in messages:
        for call in message.get("toolCalls") or []:
            function = call.get("function") if isinstance(call, dict) else None
            name = function.get("name") if isinstance(function, dict) else None
            result = results.get(call.get("id")) if isinstance(call, dict) else None
            if not isinstance(name, str) or result is None:
                continue  # a call with no result yet (waiting for a card) is neither
            key = _key(name, _arguments(function.get("arguments")))
            weight = _weight(result)
            if weight is None:
                counts.pop(key, None)
            elif weight:
                counts[key] = counts.get(key, 0) + weight
    return counts


class LoopGuard:
    """One segment's guard: the turn's history, this segment's calls, and how many calls it has stopped."""

    def __init__(self, messages: list[dict], language: str = "en"):
        self.messages = messages
        self.language = language if language in STOPPED_LINE else "en"
        self.stopped = 0

    def check(self, name: str, arguments: dict, story_messages: list[dict]) -> str | None:
        """The refusal text for the model when this exact call must not run again, else None."""
        latest = latest_user_message(self.messages)
        start = next((i for i, message in enumerate(self.messages) if message is latest), -1) + 1
        counts = refusals([*self.messages[start:], *story_messages])
        seen = counts.get(_key(name, arguments), 0)
        if seen < REPEAT_LIMIT:
            return None
        self.stopped += 1
        shown = name.removeprefix(MCP_PREFIX)
        log.warning("loop guard: %s was refused %d times with the same arguments; not run (stop %d)", shown if _NAME.fullmatch(shown) else "?", seen, self.stopped)
        return (
            "This call was not run: it was already refused with these exact arguments, and sending it again unchanged cannot work. "
            "Change the arguments, or stop and tell the person what blocked you."
        )

    @property
    def ends_the_turn(self) -> bool:
        return self.stopped >= STOP_LIMIT

    def line(self, name: str) -> str:
        shown = name.removeprefix(MCP_PREFIX)
        return STOPPED_LINE[self.language].format(name=shown if _NAME.fullmatch(shown) else "?")
