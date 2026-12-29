"""Masking keys and personal data before a prompt leaves the computer (D400).

WHAT. Before a request goes to an engine that is not on this computer, five kinds of value in it are replaced with stable
placeholders (``[[FD_EMAIL_1_a7f3c2d1]]``: a kind, a number and a tag that only this turn knows): API keys and tokens (known prefixes: ``sk-``, ``sk-ant-``, ``ghp_`` and its kin,
``github_pat_``, ``xox?-``, ``AIza``, ``AKIA``/``ASIA``, ``Bearer`` tokens, JWTs), passwords in the obvious ``password: x`` /
``password=x`` / ``"password": "x"`` forms, email addresses, and payment card numbers (13 to 19 digits that pass the Luhn check).
The same value gets the same placeholder for as long as one :class:`Masker` lives, which is one turn at the loopback hop
(``system_role_proxy.py``) or one light call (``assistants.py``). The engine's reply is read on its way back and every
placeholder in it, in text and in a tool call's arguments, is put back before the Claude Code CLI (and so before any tool, card
or screen) sees it. A tool call to send mail to a masked address therefore reaches the real address, and the approval gate
still sees the real address.

WHERE. Only on the paths that pass through FreeDuet's own code to a provider: the loopback hop of an ``anthropic-compatible``
entry (in the Messages format, the OpenAI format and Gemini Live) and the server's light calls through ``assistants.py`` to an
``openai-compatible`` entry (the reviewer and the other small calls decide on masked input when they run on such an engine).
NOT MASKED, exactly (:func:`is_unmasked_engine`): a ``billing: free`` entry that takes no key, whatever its address, and a
``billing: free`` entry whose address is a loopback or private (home network) one. A paid entry, a router entry and any entry with
a key on a public address are masked. CLAUDE CODE WITH THE PERSON'S OWN PLAN (D402, ``cli_masking.py``): its CLI talks to Anthropic
itself and FreeDuet has no hop there, so it is masked on FreeDuet's own side of the CLI: what agent-freeduet hands to the CLI (system
text, prompt, the results the MCP bridge returns) is masked, and what comes back (the stream, the arguments of the CLI's tool calls) is
restored before anything else sees it. Pictures, tool definitions and the CLI's thinking are not covered (docs/M1_PLAN.md D402).

WHAT IT DOES NOT TOUCH. Only text the model reads is masked: ``system``, the text of ``messages`` (text blocks, tool results,
the arguments of earlier tool calls, plain-text documents). Tool definitions, ids, names, media and thinking blocks are left as
they are. The placeholder map lives in the ``Masker`` object, in memory, for the turn, and is dropped with it: it is never
written to a file, a log, the ledger, a trace or the database, and the log lines of this module and its callers carry no value.

A request that cannot be masked (a body that is not a JSON object, or any error while masking) raises :class:`MaskingError`;
the callers then do not send it.

ONE LIMIT, SAID PLAINLY. Masking is pattern based. A secret in a form that the patterns do not know (a password in a sentence, a
key with no known prefix, a card number split by other words) is not caught. It lowers what a provider sees; it does not make a
request safe to send.
"""

from __future__ import annotations

import json
import os
import codecs
import re
import secrets
import threading
from bisect import bisect_left, bisect_right
from collections.abc import Mapping
from pathlib import Path
from typing import Any

from . import checkpoints

#: The file the Settings switch writes: ``{"enabled": false}`` in the data directory. Absent or unreadable means ON.
SETTING_FILE = "masking.json"
ENV_OFF = "FREEDUET_MASKING"
HELD_BACK = (
    "FreeDuet did not send this request: it could not hide your keys and personal data in it first. "
    "Nothing left your computer. Send your message again, or turn masking off in Settings if you accept that."
)


class MaskingError(Exception):
    """The request could not be masked safely, so it must not be sent as written."""


# ── the switch ───────────────────────────────────────────────────────────────────────────────────


def setting_path() -> Path:
    return checkpoints.default_root() / SETTING_FILE


def is_on() -> bool:
    """Whether masking is on for this installation. ON unless the environment says off (``FREEDUET_MASKING=off``) or the
    file the Settings switch writes says ``{"enabled": false}``. A file that cannot be read leaves it ON."""
    if os.environ.get(ENV_OFF, "").strip().lower() in {"off", "0", "false", "no"}:
        return False
    try:
        data = json.loads(setting_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return True
    return not (isinstance(data, dict) and data.get("enabled") is False)


def set_enabled(enabled: bool) -> None:
    """Write the switch (the Settings page, through agent-freeduet's ``PUT /engines/masking``)."""
    path = setting_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps({"enabled": bool(enabled)}), encoding="utf-8")
    os.replace(temporary, path)


def is_unmasked_engine(engine: Any) -> bool:
    """True for an engine that FreeDuet does not mask: an entry that says ``billing: free`` and takes no key (whatever its host), or
    ``billing: free`` with a loopback or private (home network) address (the same test as ``engines.is_local_model``, for both
    ``anthropic-compatible`` and ``openai-compatible`` entries). A router entry (a gateway that forwards to a provider) is never
    unmasked, even on this computer."""
    from . import engines

    if getattr(engine, "router", False):
        return False
    return engines._local_endpoint(getattr(engine, "billing", None), getattr(engine, "base_url", None), getattr(engine, "no_key", False))


def should_mask(engine: Any) -> bool:
    """Whether a request to this engine is masked: the switch is on and the engine is not on this computer."""
    return is_on() and not is_unmasked_engine(engine)


# ── what is a secret ─────────────────────────────────────────────────────────────────────────────

_EDGE = r"(?<![A-Za-z0-9_-])"  # a prefix is a prefix only at the start of a word: "task-..." is not "sk-..."
_KEY_PATTERNS = (
    re.compile(_EDGE + r"sk-ant-[A-Za-z0-9_-]{20,}"),
    # D400 review: the body must hold a digit, so a long hyphenated word after "sk-" is not taken for a key.
    re.compile(_EDGE + r"sk-(?=[A-Za-z0-9_-]{20,})(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{20,}"),
    re.compile(_EDGE + r"(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}"),
    re.compile(_EDGE + r"github_pat_[A-Za-z0-9_]{30,}"),
    re.compile(_EDGE + r"xox[abeoprs]-[A-Za-z0-9-]{10,}"),
    re.compile(_EDGE + r"AIza[0-9A-Za-z_-]{35}"),
    re.compile(_EDGE + r"(?:AKIA|ASIA)[0-9A-Z]{16}(?![A-Za-z0-9])"),
    re.compile(_EDGE + r"eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}"),
)
_BEARER = re.compile(r"(?i)(\bBearer[ \t]+)([A-Za-z0-9._~+/=-]{16,})")
_PASSWORD = re.compile(
    r"(?i)(\b(?:password|passwd|pwd|passphrase)[\"']?[ \t]*[:=][ \t]*[\"']?)([^\s\"',;<>]{3,})"
)
_EMAIL = re.compile(r"(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
_CARD = re.compile(r"(?<![\w.-])\d(?:[ -]?\d){12,18}(?![\w-]|\.\d)")

#: D464: in escaped text (a tool result as JSON, a string inside a string) a new line is a backslash and "n". The letter then sits
#: right before the next word, so the patterns above, which want the start of a word, miss a key, a Bearer token, a password label or
#: a card number there. Each is also looked for right after such an escape, in any text, and that only adds to what is masked.
_AFTER_ESCAPE = r"(?:(?<=\\[nrtbf])|(?<=\\u[0-9a-fA-F]{4}))"


def _also_after_escape(pattern: re.Pattern, edge: str) -> re.Pattern:
    """``pattern`` with its start-of-word test ``edge`` replaced by "right after an escape"."""
    if edge not in pattern.pattern:
        raise ValueError("the pattern does not start a word this way")
    return re.compile(pattern.pattern.replace(edge, _AFTER_ESCAPE, 1), pattern.flags & re.IGNORECASE)


_ESCAPED_KEY_PATTERNS = tuple(_also_after_escape(pattern, _EDGE) for pattern in _KEY_PATTERNS)
_ESCAPED_BEARER = _also_after_escape(_BEARER, r"\b")
_ESCAPED_CARD = _also_after_escape(_CARD, r"(?<![\w.-])")
_LABEL = r"(?:password|passwd|pwd|passphrase)[\"']?[ \t]*[:=]"
#: A password label that stands right after an escape. The group is the run of backslashes, read from its start so that a long run
#: is looked at once.
_ESCAPED_LABEL = re.compile(rf"(?i)(?<!\\)(\\+)(?:[nrtbf]|u[0-9a-f]{{4}}){_LABEL}")
_LABEL_HERE = re.compile(rf"(?i){_LABEL}")
#: A terminal control sequence (CSI: a colour code, or one that clears a line or moves the cursor), raw or written out. Its last
#: character sits before the next word as an escape's letter does, and it has no fixed length, so what follows it is matched where
#: it ends (D464, D466). After ``ESC [`` come parameters (``0`` to ``?``), intermediates (space to ``/``) and one final character
#: (``@`` to ``~``). A backslash is not taken for the final one: it may start the next written code.
_WRITTEN_ESC = r"(?:u001[bB]|x1[bB]|033|e)"
_CSI = re.compile(rf"(?:\x1b|(?<!\\)(\\+){_WRITTEN_ESC})\[[0-?]*[ -/]*[@-\[\]-~]")
_BARE_KEY_PATTERNS = tuple(re.compile(pattern.pattern.replace(_EDGE, "", 1), pattern.flags) for pattern in _KEY_PATTERNS)
_BARE_BEARER = re.compile(_BEARER.pattern.replace(r"\b", "", 1))
_BARE_CARD = re.compile(_CARD.pattern.replace(r"(?<![\w.-])", "", 1))
#: Where a password found after an escape or a control sequence may end. An escape before the next label always ends it, so that each
#: stretch of text is read for one label only.
_VALUE_END = re.compile(
    rf"[\s\"',;<>\x1b]|(?<!\\)(\\+)(?:((?:[nrtbf]|u[0-9a-fA-F]{{4}})(?=(?i:{_LABEL})))|([nrt])|(?={_WRITTEN_ESC}\[))"
)
_OPENING_QUOTE = re.compile(r"\\*[\"']")
#: The line that the browser's reader writes before text a page does not show (``agent-computer/src/page-links.ts``), after its
#: first character. A password value never takes that first character.
_MARKER_REST = " HIDDEN TEXT: a person does not see what follows \u27e7"
_ONLY_ESCAPES = re.compile(r"(?:\\[nrt])*")
_PLACEHOLDER = re.compile(r"\[\[FD_[A-Z]+_\d+_[0-9a-f]+\]\]")
_PLACEHOLDERS = re.compile(f"({_PLACEHOLDER.pattern})")
#: A password "value" that is code or a reference, not a secret: a call, a bare type name, a variable or environment reference.
#: A password "value" that is code, not a secret: the WHOLE value must be one of these forms. A real
#: password that only starts with "$", "@", "%" or a word and "(" is still masked (review of PR #962).
_CODE_VALUE = re.compile(
    r"^(?:[A-Za-z_][\w.]*\([^()]*\)"  # a whole call: get_password(), os.getenv(KEY)
    r"|\$\{[A-Za-z_]\w*\}|\$[A-Z_][A-Z0-9_]*"  # ${NAME}, $UPPER_NAME
    r"|\{\{.*\}\}"  # {{ template }}
    r"|%[A-Za-z_]\w*%"  # %NAME%
    r"|(?:process\.env|os\.environ|os\.getenv)[\w.\[\]()]*"
    r"|(?:env|self|this)\.[\w.\[\]()]+"
    r")$"
)
_TYPE_NAMES = frozenset({"string", "str", "int", "integer", "bool", "boolean", "none", "null", "nil", "undefined", "true", "false", "secret", "required"})
#: "name@2x.png" is a file name, not an address.
_FILE_EXTENSIONS = frozenset({"png", "jpg", "jpeg", "gif", "svg", "webp", "css", "js", "ts", "tsx", "jsx", "json", "map", "ico", "avif"})
_OPEN = "[[FD_"
_MAX_PLACEHOLDER = 40


def split_placeholders(text: str) -> list[str]:
    """``text`` cut at its placeholders (D440): the odd items are placeholders, to be left exactly as they are."""
    return _PLACEHOLDERS.split(text)


def cut(text: str, limit: int) -> str:
    """The first ``limit`` characters of ``text``, or fewer: never half a placeholder, which nothing could put back."""
    if len(text) <= limit:
        return text
    for match in _PLACEHOLDER.finditer(text):
        if match.start() < limit < match.end():
            return text[: match.start()]
    return text[:limit]


def _is_card(value: str) -> bool:
    digits = re.sub(r"\D", "", value)
    return 13 <= len(digits) <= 19 and luhn(digits) and len(set(digits)) > 1


def _password_value(value: str, text: str, end: int) -> str | None:
    """The secret in ``value``, which stops at ``end`` of ``text``, or None when it holds none. It starts where ``value`` does."""
    if value.startswith("[[FD_") or _CODE_VALUE.match(value) or value.lower() in _TYPE_NAMES:
        return None
    if value.endswith("\u27e6") and text.startswith(_MARKER_REST, end):
        value = value[:-1]  # D464: the reader's marker stays whole
        if _ONLY_ESCAPES.fullmatch(value):
            return None
    return value


def _level(backslashes: str) -> int:
    """How many backslashes write one escape here: 1 in JSON, 2 in a string inside a string. A literal backslash takes twice that."""
    return len(backslashes) & -len(backslashes)


def _escaped_password(text: str, start: int, level: int) -> tuple[int, int] | None:
    """Where the password of a label that ends at ``start`` stands, when the label follows an escape or a control sequence (D464).
    It ends with its line: before the next escaped line break or tab, control sequence or quote."""
    tab = "\\" * level + "t"
    while text.startswith((" ", "\t", tab), start):
        start += len(tab) if text.startswith(tab, start) else 1
    quote = _OPENING_QUOTE.match(text, start)
    if quote:
        start = quote.end()
    at, end = start, len(text)
    while stop := _VALUE_END.search(text, at):
        run = stop.group(1)
        if run is None:
            end = stop.start()
        elif stop.group(3) is None:  # before a label, or a written control sequence
            end = max(stop.start(), stop.end(1) - level) if stop.group(2) else stop.start()
        elif len(run) < level:
            end = stop.start()
        elif len(run) % (2 * level) == level:
            end = stop.end(1) - level
        else:  # a literal backslash in the password, before an "n", "r" or "t"
            at = stop.end()
            continue
        break
    if text.startswith(('"', "'"), end):
        value = text[start:end]
        end -= (len(value) - len(value.rstrip("\\"))) % (2 * level)
    value = _password_value(text[start:end], text, end) if end - start >= 3 else None
    return None if value is None or len(value) < 3 else (start, start + len(value))


def _found_after_escapes(text: str) -> list[tuple[int, int, str]]:
    """``(start, end, kind)`` of what stands right after an escape or a terminal control sequence in ``text`` (D464, D466)."""
    if "\\" not in text and "\x1b" not in text:
        return []
    found = [(*match.span(), "KEY") for pattern in _ESCAPED_KEY_PATTERNS for match in pattern.finditer(text)]
    found += [(*match.span(2), "KEY") for match in _ESCAPED_BEARER.finditer(text)]
    found += [(*match.span(), "CARD") for match in _ESCAPED_CARD.finditer(text) if _is_card(match.group(0))]
    labels = [(match.end(), _level(match.group(1))) for match in _ESCAPED_LABEL.finditer(text)]
    for code in _CSI.finditer(text):
        at = code.end()
        found += [(*match.span(), "KEY") for pattern in _BARE_KEY_PATTERNS if (match := pattern.match(text, at))]
        if match := _BARE_BEARER.match(text, at):
            found.append((*match.span(2), "KEY"))
        if (match := _BARE_CARD.match(text, at)) and _is_card(match.group(0)):
            found.append((*match.span(), "CARD"))
        if match := _LABEL_HERE.match(text, at):
            labels.append((match.end(), _level(code.group(1)) if code.group(1) else 1))
    for after, level in labels:
        if span := _escaped_password(text, after, level):
            found.append((*span, "PASSWORD"))
    return found


#: D467: a control sequence can also stand INSIDE a secret, or between its label and its value: a search that colours its match
#: writes codes around part of a word. What is read here, raw or written out: CSI, OSC up to its BEL or ``ESC \\``, and the
#: choice of a character set (``ESC ( B``). ``colour`` names the few that only say how text looks (a colour, "clear to the end of
#: the line", the plain character set). Only those, and only as a terminal writes them (the raw character, or ``u001b`` in
#: JSON), are ever left outside a placeholder: ``\\e``, ``\\x1b`` and ``\\033`` are letters of a file somebody edits.
_SEQUENCE = re.compile(
    rf"(?:\x1b|(?<!\\)\\+{_WRITTEN_ESC})"
    r"(?:(?P<colour>\[[0-9;:]{0,40}m|\[[012]?K|\(B)"
    r"|(?P<csi>\[[0-?]*[ -/]*[@-\[\]-~])"
    r"|\][^\\\x07\x1b\n\"]{0,2048}"
    rf"(?:\x07|\x1b\\|\\+(?:u0007|x07|007|a)|(?P<st>\\+){_WRITTEN_ESC}(?P=st)(?P=st))"
    r"|[()][0-2AB])"
)
#: What a value's label is, when the value stands right after it: ``password=`` and ``Bearer ``.
_LEAD_IN = re.compile(r"(?i)(?:(?:password|passwd|pwd|passphrase)[\"']?[ \t]*[:=][ \t]*[\"']?|Bearer[ \t]+)\Z")
_LEAD_IN_WINDOW = 64


def _sequences(text: str) -> list[tuple[int, int, bool, bool]]:
    """``(start, end, terminal colour, csi)`` of each terminal control sequence in ``text``, in order."""
    if "\x1b" not in text and "\\" not in text:
        return []
    found = []
    for match in _SEQUENCE.finditer(text):
        code = match.group(0)
        run = len(code) - len(code.lstrip("\\"))  # of a longer run, what is over one escape is the text's own backslashes
        colour = match.group("colour")
        csi = match.group("csi") is not None or (colour or "").startswith("[")
        terminal = code[run : run + 1] == "\x1b" or (run > 0 and code[run : run + 4].lower() == "u001")
        found.append((match.start() + run - (run & -run), match.end(), terminal and colour is not None, csi))
    return found


def _found_without(text: str, sequences: list[tuple[int, int, bool, bool]]) -> list[tuple[int, int, str]]:
    """``(start, end, kind)`` in ``text`` of what a control sequence cuts, as found in a copy of the text that has none (D467). A
    span runs from the first character of its value to the last, with whatever stands between them.

    A value that stands after a label (a password, a Bearer token) is taken only when a sequence is inside it or between it and
    the label: what merely follows one is the business of :func:`_found_after_escapes`, which ends such a password with its
    line."""
    pieces: list[str] = []
    in_copy: list[int] = []  # where each piece starts in the copy, and in the text
    in_text: list[int] = []
    cuts: list[int] = []  # where in the copy a sequence was taken out, and whether the last one there was a CSI
    after_csi: list[bool] = []
    done = length = 0
    for start, end, _, csi in [*sequences, (len(text), len(text), False, False)]:
        if start > done:
            pieces.append(text[done:start])
            in_copy.append(length)
            in_text.append(done)
            length += start - done
        done = end
        if start < len(text):
            if cuts and cuts[-1] == length:
                after_csi[-1] = csi
            else:
                cuts.append(length)
                after_csi.append(csi)
    copy = "".join(pieces)

    def place(at: int) -> int:
        piece = bisect_right(in_copy, at) - 1
        return in_text[piece] + at - in_copy[piece]

    look = Masker()
    found = look._spans_of(copy, look._mask_words(copy)) + _found_after_escapes(copy)

    def is_cut(start: int, end: int) -> bool:
        lead = _LEAD_IN.search(copy, max(0, start - _LEAD_IN_WINDOW), start)
        if lead is None:
            return True
        first = lead.start()
        at = bisect_left(cuts, first)
        if at < len(cuts) and cuts[at] == first:
            if not after_csi[at]:  # a link or a character set: the second look of D466 does not start there
                return True
            at += 1
        return at < len(cuts) and cuts[at] < end

    return [(place(start), place(end - 1) + 1, kind) for start, end, kind in found if is_cut(start, end)]


def _apart(
    text: str, start: int, end: int, colours: list[tuple[int, int]], starts: list[int], *, cut: bool
) -> tuple[str, str, str]:
    """The span ``start:end`` of ``text`` as (codes before the value, the value, codes after it).

    ``cut``: a code stands where the value could not be read, so every code is taken out of the value and those inside it follow
    it. Otherwise only what the span starts and ends with of codes (whole, or a piece where the old patterns stopped in the
    middle of one) is set aside, so before + value + after is the span as written."""
    head = bisect_right(starts, start) - 1
    at = start
    if head >= 0 and colours[head][1] > start:
        at = colours[head][1]
    head += 1
    while head < len(colours) and colours[head][0] == at and at < end:
        at = colours[head][1]
        head += 1
    tail = bisect_left(starts, end)
    to = end
    if tail > 0 and colours[tail - 1][1] > end:
        tail -= 1
        to = colours[tail][0]
    while tail > head and colours[tail - 1][1] == to:
        tail -= 1
        to = colours[tail][0]
    before, after = text[start:at], text[to:end]
    if at >= to:  # codes and nothing else: the span stays as it is
        return "", text[start:end], ""
    if not cut:
        return before, text[at:to], after
    pieces, inside = [], []
    for code_start, code_end in colours[head:tail]:
        pieces.append(text[at:code_start])
        inside.append(text[code_start:code_end])
        at = code_end
    pieces.append(text[at:to])
    return before, "".join(pieces), "".join(inside) + after


def luhn(digits: str) -> bool:
    """The Luhn check of a card number written as digits only."""
    total, flip = 0, False
    for char in reversed(digits):
        number = int(char)
        if flip:
            number *= 2
            if number > 9:
                number -= 9
        total += number
        flip = not flip
    return total % 10 == 0


def _json_inner(text: str) -> str:
    """A value as it must be written inside a JSON string (no outer quotes)."""
    return json.dumps(text, ensure_ascii=False)[1:-1]


class Masker:
    """One turn's map between real values and placeholders. In memory only; ``clear()`` forgets it."""

    def __init__(self) -> None:
        #: A tag that only this Masker knows: a placeholder written in the input or guessed by a model never carries it, so it is never restored.
        self._tag = secrets.token_hex(4)
        self._by_value: dict[str, str] = {}
        self._by_placeholder: dict[str, str] = {}
        self._counts: dict[str, int] = {}
        self._lock = threading.Lock()  # D463: the search of earlier messages masks in a worker thread

    def __repr__(self) -> str:  # never the values
        return f"<Masker {len(self._by_value)} value(s)>"

    def clear(self) -> None:
        self._by_value.clear()
        self._by_placeholder.clear()
        self._counts.clear()

    def count(self) -> int:
        return len(self._by_value)

    # -- masking ----------------------------------------------------------------------------------

    def _placeholder(self, kind: str, value: str) -> str:
        with self._lock:
            value = self.restore_text(value)  # D440: a value that holds an earlier placeholder is stored whole, so one restore is enough
            known = self._by_value.get(value)
            if known is not None:
                return known
            number = self._counts.get(kind, 0) + 1
            self._counts[kind] = number
            placeholder = f"[[FD_{kind}_{number}_{self._tag}]]"
            self._by_value[value] = placeholder
            self._by_placeholder[placeholder] = value
            return placeholder

    def mask_text(self, text: str) -> str:
        """The text with every value of the five kinds replaced. A placeholder already in the text is left alone.

        A value that a control sequence cuts in two (D467) is found too. Where its codes are a terminal's colours, it is stored
        without them, so that a tool is given the value alone, and they follow its placeholder; that is the one case in which
        putting every placeholder back does not give the text byte for byte."""
        if not text:
            return text
        sequences = _sequences(text)
        escaped = _found_after_escapes(text)
        if not escaped and not sequences:
            return self._mask_words(text)
        colours = [(start, end) for start, end, colour, _ in sequences if colour]
        starts = [start for start, _ in colours]
        out, done = [], 0
        for start, end, kind, cut in self._merged_spans(text, escaped, sequences, colours, starts):
            before, value, after = _apart(text, start, end, colours, starts, cut=cut)
            if cut and after and text.startswith(('"', "'"), end):  # in JSON the backslashes before a quote are its escape
                bare = value.rstrip("\\")
                if bare:
                    value, after = bare, after + value[len(bare) :]
            out.append(text[done:start] + before + self._placeholder(kind, value) + after)
            done = end
        return "".join(out) + text[done:]

    @staticmethod
    def _merged_spans(
        text: str,
        escaped: list[tuple[int, int, str]],
        sequences: list[tuple[int, int, bool, bool]],
        colours: list[tuple[int, int]],
        starts: list[int],
    ) -> list[tuple[int, int, str, bool]]:
        """``(start, end, kind, cut)`` of what to hide in ``text``, in order.

        First what is found in the text as it is, and after escapes and sequences (D464, D466): all of it is hidden, and nothing
        below takes any of it away. The look at the copy without sequences (D467) only adds: a span of it that the first ones do
        not cover is a value they could not read (``cut``), and is made one with those it overlaps."""

        def merge(spans: list[tuple[int, int, str, bool]]) -> list[tuple[int, int, str, bool]]:
            merged: list[tuple[int, int, str, bool]] = []
            for start, end, kind, cut in sorted(spans):
                if merged and start < merged[-1][1]:
                    first, last, known, was_cut = merged[-1]
                    merged[-1] = (first, max(last, end), known, was_cut or cut)
                else:
                    merged.append((start, end, kind, cut))
            return merged

        # D464: a second Masker says where the usual way finds its values, so that neither can get in the other's way.
        usual = Masker()
        spans = usual._spans_of(text, usual._mask_words(text)) + escaped

        def only_codes(start: int, end: int) -> bool:
            """Whether every character of ``start:end`` belongs to a terminal's colour codes: there is nothing to hide."""
            index = bisect_right(starts, start) - 1
            if index < 0:
                return False
            at = colours[index][1]
            while at < end and index + 1 < len(colours) and colours[index + 1][0] == at:
                index += 1
                at = colours[index][1]
            return start < at and end <= at

        # The one thing left out of what was found: a "password" that is nothing but (a piece of) colour codes, as when the old
        # pattern stops at the ";" inside one. A key or a card number never is one.
        found = merge([(start, end, kind, False) for start, end, kind in spans if kind != "PASSWORD" or not only_codes(start, end)])
        if not sequences:
            return found
        firsts = [start for start, _, _, _ in found]
        added = []
        for start, end, kind in _found_without(text, sequences):
            index = bisect_right(firsts, start) - 1
            if index < 0 or found[index][1] < end:
                added.append((start, end, kind, True))
        if not added:
            return found
        widened = []
        for start, end, kind, cut in merge(found + added):
            if cut:  # no code is cut in half before the codes are taken out
                index = bisect_right(starts, start) - 1
                if index >= 0 and start < colours[index][1]:
                    start = colours[index][0]
                index = bisect_left(starts, end) - 1
                if index >= 0 and end < colours[index][1]:
                    end = colours[index][1]
            widened.append((start, end, kind, cut))
        return merge(widened)

    def _spans_of(self, text: str, masked: str) -> list[tuple[int, int, str]]:
        """``(start, end, kind)`` in ``text`` of each value that this Masker replaced to make ``masked``."""
        spans, at = [], 0
        for part in split_placeholders(masked):
            value = self._by_placeholder.get(part)
            if value is None:
                at += len(part)
                continue
            spans.append((at, at + len(value), part[len(_OPEN) :].split("_", 1)[0]))
            at += len(value)
        return spans

    def _mask_words(self, text: str) -> str:
        """The values that stand as words of their own."""
        for pattern in _KEY_PATTERNS:
            text = pattern.sub(lambda match: self._placeholder("KEY", match.group(0)), text)
        text = _BEARER.sub(lambda m: m.group(1) + self._placeholder("KEY", m.group(2)) if not m.group(2).startswith("[[FD_") else m.group(0), text)

        def password(match: re.Match) -> str:
            value = _password_value(match.group(2), match.string, match.end(2))
            if value is None:
                return match.group(0)
            return match.group(1) + self._placeholder("PASSWORD", value) + match.group(2)[len(value) :]

        def email(match: re.Match) -> str:
            if match.group(0).rsplit(".", 1)[-1].lower() in _FILE_EXTENSIONS:
                return match.group(0)
            return self._placeholder("EMAIL", match.group(0))

        text = _PASSWORD.sub(password, text)
        text = _EMAIL.sub(email, text)

        def card(match: re.Match) -> str:
            if not _is_card(match.group(0)):
                return match.group(0)
            return self._placeholder("CARD", match.group(0))

        return _CARD.sub(card, text)

    def _mask_value(self, value: Any) -> Any:
        """Every string inside a JSON value (the arguments of a tool call)."""
        if isinstance(value, str):
            return self.mask_text(value)
        if isinstance(value, list):
            return [self._mask_value(item) for item in value]
        if isinstance(value, dict):
            return {key: self._mask_value(item) for key, item in value.items()}
        return value

    def _mask_blocks(self, content: Any, *, optional: bool = False) -> Any:
        """Text or a list of blocks, masked. A shape that is not one of those raises :class:`MaskingError` (fail closed): text of
        an unknown shape is never forwarded unmasked."""
        if content is None and optional:
            return content
        if isinstance(content, str):
            return self.mask_text(content)
        if not isinstance(content, list):
            raise MaskingError("content of an unexpected shape")
        out = []
        for block in content:
            if isinstance(block, str):
                out.append(self.mask_text(block))
            elif not isinstance(block, dict):
                raise MaskingError("a block of an unexpected shape")
            else:
                block = dict(block)
                kind = block.get("type")
                if kind == "text":
                    if not isinstance(block.get("text"), str):
                        raise MaskingError("a text block without text")
                    block["text"] = self.mask_text(block["text"])
                elif kind == "tool_result":
                    block["content"] = self._mask_blocks(block.get("content"), optional=True)
                elif kind == "tool_use":
                    block["input"] = self._mask_value(block.get("input"))
                elif kind == "document" and isinstance(block.get("source"), dict) and block["source"].get("type") == "text":
                    source = dict(block["source"])
                    source["data"] = self._mask_blocks(source.get("data"))
                    block["source"] = source
                out.append(block)
        return out

    def mask_request(self, body: dict) -> bool:
        """Mask a Messages-format request in place: ``system`` and the content of ``messages``. True when anything changed. A request
        of an unexpected shape raises :class:`MaskingError`: it is not sent."""
        before = self.count()
        changed = False
        if body.get("system") is not None:
            masked = self._mask_blocks(body["system"])
            changed = changed or masked != body["system"]
            body["system"] = masked
        messages = body.get("messages")
        if messages is not None:
            if not isinstance(messages, list):
                raise MaskingError("messages is not a list")
            for message in messages:
                if not isinstance(message, dict) or "content" not in message:
                    raise MaskingError("a message of an unexpected shape")
                masked = self._mask_blocks(message["content"])
                changed = changed or masked != message["content"]
                message["content"] = masked
        return changed or self.count() != before

    def mask_raw(self, raw: bytes) -> bytes:
        """The request body, masked. The same bytes when nothing was masked. Raises :class:`MaskingError` for a body that is not a
        JSON object (it cannot be masked, so it is not sent), and for any error while masking."""
        if not raw.strip():
            return raw
        try:
            body = json.loads(raw)
        except ValueError as error:
            raise MaskingError("the body is not JSON") from error
        if not isinstance(body, dict):
            raise MaskingError("the body is not a JSON object")
        try:
            if not self.mask_request(body):
                return raw
            return json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        except MaskingError:
            raise
        except Exception as error:  # noqa: BLE001 - whatever went wrong, the request is held back
            raise MaskingError(type(error).__name__) from None

    # -- putting back -----------------------------------------------------------------------------

    def restore_text(self, text: str, *, json_text: bool = False) -> str:
        """The text with every placeholder this turn made replaced by its value. ``json_text``: the text is a piece of JSON (a tool
        call's argument being streamed), so the value goes in escaped. A placeholder this turn did not make is left as it is."""
        if not self._by_placeholder or "[[FD_" not in text:
            return text

        def put(match: re.Match) -> str:
            value = self._by_placeholder.get(match.group(0))
            if value is None:
                return match.group(0)
            return _json_inner(value) if json_text else value

        return _PLACEHOLDER.sub(put, text)

    def restore_value(self, value: Any) -> Any:
        """Every string inside a JSON value, restored."""
        if isinstance(value, str):
            return self.restore_text(value)
        if isinstance(value, list):
            return [self.restore_value(item) for item in value]
        if isinstance(value, dict):
            return {key: self.restore_value(item) for key, item in value.items()}
        return value

    def restore_body(self, raw: bytes) -> bytes:
        """A whole (not streamed) JSON answer, restored; bytes that are not JSON get the escaped text replacement."""
        if not self._by_placeholder or b"[[FD_" not in raw:
            return raw
        try:
            return json.dumps(self.restore_value(json.loads(raw)), ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        except ValueError:
            return self.restore_text(raw.decode("utf-8", errors="replace"), json_text=True).encode("utf-8")

    def stream(self) -> SseRestorer:
        return SseRestorer(self)


class TextRestorer:
    """Puts the placeholders back in text that arrives in pieces (the CLI's text deltas). A piece that ends inside what may become a
    placeholder is held until the next piece (or :meth:`finish`), so a placeholder cut in two is never shown half. The pieces are whole
    strings, so a multi-byte character is never cut."""

    def __init__(self, masker: Masker):
        self._masker = masker
        self._held = ""

    def feed(self, text: str) -> str:
        joined = self._held + text
        cut = _held_tail(joined)
        if cut >= 0:
            self._held, joined = joined[cut:], joined[:cut]
        else:
            self._held = ""
        return self._masker.restore_text(joined)

    def held(self) -> bool:
        return bool(self._held)

    def finish(self) -> str:
        """What was held at the end: it never became a placeholder, so it is given as it is."""
        held, self._held = self._held, ""
        return self._masker.restore_text(held)


def _held_tail(text: str) -> int:
    """Where the end of ``text`` starts a placeholder that may be completed by the next piece, or -1."""
    index = text.rfind("[")
    if index < 0:
        return -1
    if index > 0 and text[index - 1] == "[":
        index -= 1
    tail = text[index:]
    if len(tail) > _MAX_PLACEHOLDER or "]]" in tail:
        return -1
    if _OPEN.startswith(tail) or (tail.startswith(_OPEN) and not tail.endswith("]]")):
        return index
    return -1


class SseRestorer:
    """Puts the placeholders back in a stream of Messages-format events (``event:`` and ``data:`` lines, a blank line between). The
    text of a ``text_delta`` and the argument text of an ``input_json_delta`` are restored; a placeholder cut in two pieces is held
    until its end comes (or the block stops), so it is never sent half. Everything else passes through as it came."""

    def __init__(self, masker: Masker):
        self._masker = masker
        self._buffer = ""
        #: A character cut in two by the network is completed by the next piece, never turned into U+FFFD.
        self._decoder = codecs.getincrementaldecoder("utf-8")(errors="replace")
        self._hold: dict[int, tuple[str, str, str]] = {}  # index -> (held text, delta type, field)

    def feed(self, data: bytes) -> bytes:
        self._buffer += self._decoder.decode(data)
        out: list[str] = []
        while True:
            match = re.search(r"\r?\n\r?\n", self._buffer)
            if match is None:
                break
            event, self._buffer = self._buffer[: match.start()], self._buffer[match.end():]
            out.append(self._event(event))
        return "".join(out).encode("utf-8")

    def finish(self) -> bytes:
        """What is left at the end of the stream: a half event and any held tail, restored as far as it can be."""
        rest, self._buffer = self._buffer + self._decoder.decode(b"", final=True), ""
        tails, self._hold = self._hold, {}
        out = ""
        for index, (held, kind, field) in tails.items():
            if held:
                out += self._delta_event(index, kind, field, held)
        if rest.strip():
            out += self._masker.restore_text(rest, json_text=True)
        return out.encode("utf-8")

    @staticmethod
    def _delta_event(index: int, kind: str, field: str, text: str) -> str:
        data = {"type": "content_block_delta", "index": index, "delta": {"type": kind, field: text}}
        return f"event: content_block_delta\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"

    def _event(self, event: str) -> str:
        lines = event.splitlines()
        name = next((line[6:].strip() for line in lines if line.startswith("event:")), None)
        data_lines = [line for line in lines if line.startswith("data:")]
        if len(data_lines) != 1:
            return self._masker.restore_text(event, json_text=True) + "\n\n"
        try:
            data = json.loads(data_lines[0][5:].strip())
        except ValueError:
            return self._masker.restore_text(event, json_text=True) + "\n\n"
        if not isinstance(data, dict):
            return event + "\n\n"
        kind = data.get("type")
        index = data.get("index") if isinstance(data.get("index"), int) else -1
        prefix = ""
        if kind == "content_block_stop":
            held, held_kind, held_field = self._hold.pop(index, ("", "", ""))
            if held:
                prefix = self._delta_event(index, held_kind, held_field, held)  # sent as it is: it never became a placeholder
        elif kind == "content_block_delta" and isinstance(data.get("delta"), dict):
            delta = data["delta"]
            field = {"text_delta": "text", "input_json_delta": "partial_json"}.get(delta.get("type"))
            if field is not None and isinstance(delta.get(field), str):
                joined = self._hold.pop(index, ("", "", ""))[0] + delta[field]
                cut = _held_tail(joined)
                if cut >= 0:
                    self._hold[index] = (joined[cut:], delta["type"], field)
                    joined = joined[:cut]
                if not joined:
                    return ""
                delta[field] = self._masker.restore_text(joined, json_text=field == "partial_json")
        elif kind in {"content_block_start", "message_start", "message_delta"}:
            data = self._masker.restore_value(data) if kind == "content_block_start" else data
        head = f"event: {name}\n" if name else ""
        return prefix + f"{head}data: {json.dumps(data, ensure_ascii=False)}\n\n"
