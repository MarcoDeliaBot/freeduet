"""D384: a continued turn does not say again what is already on the person's screen.

When a turn moves on after text was said (to the next engine of the chain, or to the same engine after a short hold, D121), the new
attempt gets the earlier text as the end of its transcript and a note not to repeat it. A model may ignore the note. ``RepeatFilter``
reads the first text the new attempt says and drops the part that repeats the earlier text.

How: the start of the first text message is held back while it could still be the start of an earlier text (a whole earlier message,
or the end of the earlier text from a message on). It is held at most as long as the earlier text, so a continuation that does not
repeat is delayed by no more than that. As soon as the words differ, or the repeated text is complete, the held part is decided: a match
of at least ``MIN_REPEAT`` characters is dropped (spacing is compared as one space, and a match that stops inside a word is cut back to
the last space, so a new word is kept whole); anything else is sent as it is. Text after that, and every event that is not text (tool
calls, their results), pass through unchanged. A filter made with no earlier text passes everything through.
"""

from __future__ import annotations

MIN_REPEAT = 24  # a shorter match may be an ordinary opening ("Done.", "Sure, ..."), so it is never dropped


def _match(buffer: str, candidate: str) -> tuple[int, str]:
    """How much of `buffer` (no leading space) repeats `candidate`: (characters of buffer used, "complete" | "open" | "diverged").
    Any run of spaces counts as one space."""
    i = j = 0
    while True:
        if j == len(candidate):
            return i, "complete"
        if i == len(buffer):
            return i, "open"
        a, b = buffer[i], candidate[j]
        if a.isspace() and b.isspace():
            while i < len(buffer) and buffer[i].isspace():
                i += 1
            while j < len(candidate) and candidate[j].isspace():
                j += 1
        elif a == b:
            i += 1
            j += 1
        else:
            return i, "diverged"


def candidates_from(messages: list[dict]) -> list[str]:
    """The earlier texts a repeat may start from: each assistant message, and the end of the earlier text from each message on."""
    texts = []
    for message in messages:
        if message.get("role") != "assistant":
            continue
        content = message.get("content")
        if isinstance(content, list):
            content = "".join(p.get("text", "") for p in content if isinstance(p, dict))
        if isinstance(content, str) and content.strip():
            texts.append(content.strip())
    found: list[str] = []
    for k in range(len(texts)):
        for candidate in (texts[k], " ".join(texts[k:])):
            if candidate not in found:
                found.append(candidate)
    return found


class RepeatFilter:
    def __init__(self, candidates: list[str]):
        self._candidates = [c.strip() for c in candidates if c and len(c.strip()) >= MIN_REPEAT]
        self._state = "idle" if self._candidates else "pass"  # idle: no text yet; holding: deciding; tail: rest of the first message, until it ends; pass: unchanged
        self._start: dict | None = None  # a text message start not yet sent
        self._buffer = ""
        self._open_id: str | None = None

    def _emit_start(self, out: list[dict]) -> None:
        if self._start is not None:
            out.append(self._start)
            self._start = None

    def _content(self, text: str) -> dict:
        return {"type": "TEXT_MESSAGE_CONTENT", "messageId": self._open_id, "delta": text}

    def _decide(self, final: bool) -> str | None:
        """The text to send once the held buffer is decided, or None while it could still be a repeat."""
        buffer = self._buffer
        lead = len(buffer) - len(buffer.lstrip())
        body = buffer[lead:]
        if not body:
            return buffer if final else None
        best = 0
        for candidate in self._candidates:
            used, status = _match(body, candidate)
            if status == "open" and not final:
                return None
            if status != "open" and used < len(body) and not (body[used - 1 : used].isspace() or body[used].isspace()):
                used = max((i + 1 for i, ch in enumerate(body[:used]) if ch.isspace()), default=0)  # stopped inside a word: keep it whole
            best = max(best, used)
        if best < MIN_REPEAT:
            return buffer
        return body[best:]

    def _settle(self, out: list[dict], final: bool) -> None:
        text = self._decide(final)
        if text is None:
            return
        self._state = "tail"  # decided; the rest of this first message follows, then everything passes through
        self._buffer = ""
        if text:
            self._emit_start(out)
            out.append(self._content(text))

    def feed(self, event: dict) -> list[dict]:
        kind = event["type"]
        out: list[dict] = []
        if self._state == "pass":
            return [event]
        if self._state == "tail":
            # The tail lasts until the first message ends (D387): a tool call or a step event in the middle of it passes in order
            # and must not end the tail, or the content that follows would arrive without its start.
            if kind == "TEXT_MESSAGE_CONTENT":
                self._emit_start(out)
                return [*out, event]
            if kind == "TEXT_MESSAGE_END" or (kind == "TEXT_MESSAGE_START" and event.get("messageId") != self._open_id):
                self._state = "pass"
                held = self._start is not None
                self._start = None  # the whole first message was a repeat: no empty message
                if held and kind == "TEXT_MESSAGE_END":
                    return []
            return [event]
        if kind == "TEXT_MESSAGE_START" and self._state == "idle":
            self._state, self._start, self._open_id, self._buffer = "holding", event, event.get("messageId"), ""
            return []
        if self._state == "holding":
            if kind == "TEXT_MESSAGE_CONTENT":
                self._buffer += event.get("delta") or ""
                self._settle(out, final=False)
                return out
            self._settle(out, final=True)  # the message ended, or another event came: decide with what is held
            if kind == "TEXT_MESSAGE_END":
                self._state = "pass"
                if self._start is not None:
                    self._start = None
                    return out
        return [*out, event]

    def flush(self) -> list[dict]:
        """The end of the stream: decide what is still held."""
        out: list[dict] = []
        if self._state == "holding":
            self._settle(out, final=True)
        elif self._state == "tail":
            self._state, self._start = "pass", None  # the stream ended inside a first message that was all repeat
        return out
