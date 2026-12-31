"""Masking keys and personal data before a prompt leaves the computer (D400).

WHAT. Before a request goes to an engine that is not on this computer, five kinds of value in it are replaced with stable
placeholders (``[[FD_EMAIL_1_a7f3c2d1]]``: a kind, a number and a tag that only this turn knows): API keys and tokens (known prefixes: ``sk-``, ``sk-ant-``, ``ghp_`` and its kin,
``github_pat_``, ``xox?-``, ``AIza``, ``AKIA``/``ASIA``, ``Bearer`` tokens, JWTs), passwords in the obvious ``password: x`` /
``password=x`` / ``"password": "x"`` forms, what a label or a form tells (``masking_labels.py``, D470), email addresses, and payment card numbers (13 to 19 digits that pass the Luhn check).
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
from collections.abc import Callable, Mapping
from pathlib import Path
from typing import Any

from . import checkpoints, masking_labels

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
#: ``git diff --word-diff`` puts its marks between "Bearer" and a token that changed: ``Bearer [-old-]{+new+}`` (D469).
_DIFF_BEARERS = (
    re.compile(r"(?i)(\bBearer[ \t]+\[-[A-Za-z0-9._~+/=-]*-\]\{\+)([A-Za-z0-9._~+/=-]{16,}?)(?=\+\})"),
    re.compile(r"(?i)(\bBearer[ \t]+(?:\[-|\{\+))([A-Za-z0-9._~+/=-]{16,}?)(?=-\]|\+\})"),
)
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


def _found_after_escapes(text: str, *, passwords_only: bool = False) -> list[tuple[int, int, str]]:
    """``(start, end, kind)`` of what stands right after an escape or a terminal control sequence in ``text`` (D464, D466)."""
    if "\\" not in text and "\x1b" not in text:
        return []
    found: list[tuple[int, int, str]] = []
    if not passwords_only:
        found = [(*match.span(), "KEY") for pattern in _ESCAPED_KEY_PATTERNS for match in pattern.finditer(text)]
        found += [(*match.span(2), "KEY") for match in _ESCAPED_BEARER.finditer(text)]
        found += [(*match.span(), "CARD") for match in _ESCAPED_CARD.finditer(text) if _is_card(match.group(0))]
    labels = [(match.end(), _level(match.group(1))) for match in _ESCAPED_LABEL.finditer(text)]
    for code in _CSI.finditer(text):
        at = code.end()
        if match := _LABEL_HERE.match(text, at):
            labels.append((match.end(), _level(code.group(1)) if code.group(1) else 1))
        if passwords_only:
            continue
        found += [(*match.span(), "KEY") for pattern in _BARE_KEY_PATTERNS if (match := pattern.match(text, at))]
        if match := _BARE_BEARER.match(text, at):
            found.append((*match.span(2), "KEY"))
        if (match := _BARE_CARD.match(text, at)) and _is_card(match.group(0)):
            found.append((*match.span(), "CARD"))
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
    # D470: what a label or a form tells has no second look after a sequence, so all of it counts.
    told = [(place(start), place(end - 1) + 1, kind) for start, end, kind in masking_labels.found(copy)]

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

    return [(place(start), place(end - 1) + 1, kind) for start, end, kind in found if is_cut(start, end)] + told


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


# -- text that is a JSON string, once or more (D469) ----------------------------------------------

#: A tool result often carries a whole file, log or answer as one string, so its quotes are written ``\\"``, and the label of a
#: password no longer stands next to its value. A copy with one level of that escaping taken out is read, up to this many times.
_NESTED_LEVELS = 3
_ESCAPED_QUOTE = '\\"'
_ONE_ESCAPE = re.compile(r'\\(?:u[0-9a-fA-F]{4}|["\\/bfnrt])')
_ESCAPE_MEANS = {'"': '"', "\\": "\\", "/": "/", "b": "\b", "f": "\f", "n": "\n", "r": "\r", "t": "\t"}
#: A password in double quotes that has an escape inside: it ends at its own quote, not at one that is part of it.
_QUOTED_PASSWORD = re.compile(
    r"(?i)\b(?:password|passwd|pwd|passphrase)[\"']?[ \t]*[:=][ \t]*\"((?:\\\S|[^\s\"',;<>\\])+)(?=\")"
)


#: A string of a JSON text; the group is its closing quote, empty where the text ends before it.
_JSON_STRING = re.compile(r'"[^"\\]*(?:\\.[^"\\]*)*("?)', re.DOTALL)
_PASSWORD_WORD = re.compile(r"(?i)password|passwd|pwd|passphrase")


def _meant(escape: re.Match) -> str:
    code = escape.group(0)[1:]
    return chr(int(code[1:], 16)) if len(code) > 1 else _ESCAPE_MEANS[code]


def _unescaped(text: str) -> tuple[str, list[int], list[tuple[int, int]]]:
    """``text`` with one level of JSON escaping taken out, where in that copy each escape's character is, and where the escape
    stood in ``text``."""
    at: list[int] = []
    stood: list[tuple[int, int]] = []
    shorter = 0

    def put(match: re.Match) -> str:
        nonlocal shorter
        at.append(match.start() - shorter)
        stood.append(match.span())
        shorter += len(match.group(0)) - 1
        return _meant(match)

    return _ONE_ESCAPE.sub(put, text), at, stood


def _source_span(start: int, end: int, at: list[int], stood: list[tuple[int, int]]) -> tuple[int, int]:
    """Where ``start:end`` of a copy stands in the text it was made from. No escape is cut."""
    index = bisect_right(at, start) - 1
    if index >= 0:
        start = stood[index][0] if at[index] == start else stood[index][1] + start - at[index] - 1
    last = end - 1
    index = bisect_right(at, last) - 1
    if index >= 0:
        last = stood[index][1] - 1 if at[index] == last else stood[index][1] + last - at[index] - 1
    return start, last + 1


def _quote_escapes(value: str) -> int:
    """How many of the backslashes that end ``value`` only write the double quote that follows it: 1 in JSON in a string, 3 one
    level deeper. Backslashes of the value itself come in larger groups and are not counted."""
    run = len(value) - len(value.rstrip("\\"))
    return ((run + 1) & -(run + 1)) - 1


#: A JSON member: a quoted password label and its value in double quotes. Where the value ends is certain, so it is read to its own
#: quote, past a ";", ",", "<", ">" or "'".
_MEMBER_PASSWORD = re.compile(
    r"(?i)\b(?:password|passwd|pwd|passphrase)\"[ \t\r\n]{0,16}:[ \t\r\n]{0,16}\"((?:\\\S|[^\s\"\\])+)(?=\")"
)
#: "<password>" and its like stand for a password.
_ANGLED = re.compile(r"<[^<>]*>")
#: What may stand after the quote that closes a string.
_AFTER_STRING = frozenset({"", '"', ",", "}", "]", ")", ";", " ", "\t", "\r", "\n"})


def _member_passwords(text: str) -> list[tuple[int, int]]:
    """``(start, end)`` of each password of a JSON member, those under a longer password name (D470) included."""
    longer = [(start, end) for start, end in masking_labels.members(text) if not _sequences(text[start:end])]
    return longer + [
        match.span(1)
        for match in _MEMBER_PASSWORD.finditer(text)
        if len(match.group(1)) >= 3
        and not _ANGLED.fullmatch(match.group(1))
        and not _sequences(match.group(1))  # terminal codes in it: the other looks take them out
        and _password_value(match.group(1), text, match.end(1)) == match.group(1)
    ]


def _once(question: Callable[[], bool]) -> Callable[[], bool]:
    """``question``, asked at most once: it reads a whole text, and there may be a value for every few characters of it."""
    answer: list[bool] = []

    def ask() -> bool:
        if not answer:
            answer.append(question())
        return answer[0]

    return ask


#: What stands right before the value of a JSON member: there a backslash before a quote is an escape.
_MEMBER_OPENER = re.compile(r"(?i)(?:password|passwd|pwd|passphrase|_pass)(?:[_-]?(?:confirmation|confirm|repeat|2))?\\{0,16}\"[ \t\r\n]{0,16}:[ \t\r\n]{0,16}\\{0,16}\"\Z")
_MEMBER_OPENER_WINDOW = 80


#: A JSON member's key and colon, right before the quote that opens its value (the backslashes of that quote included).
_AFTER_KEY = re.compile(r"\"[ \t\r\n]{0,16}:[ \t\r\n]{0,16}\\{0,16}\Z")


def _backslashes_before(text: str, at: int) -> int:
    start = at
    while start > 0 and text[start - 1] == "\\":
        start -= 1
    return at - start


def _escaping(text: str, start: int, value: str, is_json: Callable[[], bool]) -> int:
    """How many of the backslashes that end ``value``, which stands at ``start`` of ``text`` before a double quote, only write that
    quote. None do where the value's own quotes are written plainly, the quote after it closes a string and the text is not JSON:
    there a backslash is a letter of the value, as in a path written ``"C:\\keys\\"``."""
    escapes = _quote_escapes(value)
    end = start + len(value)
    if escapes == 1 and start > 0 and text[start - 1] == '"' and not _backslashes_before(text, start - 1):
        if _MEMBER_OPENER.search(text, max(0, start - _MEMBER_OPENER_WINDOW), start):
            return escapes
        if text[end + 1 : end + 2] in _AFTER_STRING and not is_json():
            return 0
    return escapes


#: What may follow a string on its line, and so be taken with a value that ran past its quote.
_CLOSERS = frozenset(",;}]) \t\r\n")


def _end_in_its_string(text: str, start: int, end: int) -> int | None:
    """Where ``start:end``, a value right after a double quote, ends so that it stays in the string that quote opened. None when
    it cannot be one: it holds a quote with fewer backslashes than the opening one (or with as many, after a whole number of
    written backslashes), or it ends in a quote and the next one after it has fewer. When only commas, brackets and line breaks
    follow that quote in the value, the value ran past a plain ``"C:\\keys\\"``: it is cut before the quote, and the rest
    stays hidden. A value that only stops where the text was cut short is one."""
    if start == 0 or text[start - 1] != '"':
        return end
    opening = _backslashes_before(text, start - 1)
    at = text.find('"', start, end)
    while at >= 0:
        count = _backslashes_before(text, at)
        if count < opening or count % (2 * (opening + 1)) == opening:
            return None
        at = text.find('"', at + 1, end)
    after = end
    while text.startswith("\\", after):
        after += 1
    if not (text.startswith('"', after) and _backslashes_before(text, after) < opening):
        return end
    last = end
    while last > start:
        if text[last - 1] in _CLOSERS:
            last -= 1
        elif text[last - 1] in "nrt" and last - 2 >= start and text[last - 2] == "\\":
            last -= 2
            while last > start and text[last - 1] == "\\":
                last -= 1
        else:
            break
    if last <= start or text[last - 1] != '"':
        return end
    if last == end:
        return None
    last -= 1
    while last > start and text[last - 1] == "\\":
        last -= 1
    return last if last - start >= 3 else None


def _passwords_in(copy: str) -> list[tuple[int, int, str, bool]]:
    """``(start, end, meant, member)`` of each password in a copy made by :func:`_unescaped`. ``meant`` is the password itself: for
    a JSON member, or a quoted value in a copy that is JSON, what its own escapes say; else what is written, where a backslash may
    well be a letter, as in ``$password = "C:\\temp"``."""
    found: list[tuple[int, int]] = []
    is_json = _once(lambda: _is_json(copy))
    for match in _PASSWORD.finditer(copy):
        value = _password_value(match.group(2), copy, match.end(2))
        if value is not None:
            if copy.startswith('"', match.start(2) + len(value)):
                value = value[: len(value) - _escaping(copy, match.start(2), value, is_json)]
            if value:
                found.append((match.start(2), match.start(2) + len(value)))
    members = _member_passwords(copy)
    found += _quoted_passwords(copy) + members
    # D470. A value whose opening quote is still escaped here belongs to a deeper level: that one says what it means.
    found += [
        (start, end)
        for start, end, kind in masking_labels.found(copy)
        if kind == "PASSWORD" and not (copy[max(0, start - 2) : start] in ('\\"', "\\'"))
    ]
    found += [(start, end) for start, end, _ in _found_after_escapes(copy, passwords_only=True)]
    if sequences := _sequences(copy):
        found += [(start, end) for start, end, kind in _found_without(copy, sequences) if kind == "PASSWORD"]
    out = []
    certain = set(members)
    for start, end in dict.fromkeys(found):
        quoted = start > 0 and copy[start - 1] == '"' and copy.startswith('"', end)
        member = (start, end) in certain
        out.append((start, end, _what_it_means(copy[start:end], member or (quoted and is_json())), member))
    return out


def _quoted_passwords(text: str) -> list[tuple[int, int]]:
    """``(start, end)`` of each password in double quotes, read up to its own quote."""
    found = []
    for match in _QUOTED_PASSWORD.finditer(text):
        value = _password_value(match.group(1), text, match.end(1))
        if value is not None and len(value) >= 3:
            found.append((match.start(1), match.start(1) + len(value)))
    return found


def _what_it_means(value: str, quoted: bool) -> str:
    """``value`` as a password: a quoted string's own escapes are read, and two halves of one character are put together."""
    meant = _ONE_ESCAPE.sub(_meant, value) if quoted else value
    try:
        return meant.encode("utf-16", "surrogatepass").decode("utf-16")
    except UnicodeError:  # half a character alone: no tool could be given that
        return value


def _is_json(text: str) -> bool:
    try:
        json.loads(text)
    except (ValueError, RecursionError):
        return False
    return True


def _nested_passwords(text: str, is_json: Callable[[], bool]) -> dict[tuple[int, int], str | None]:
    """``{(start, end): meant or None}`` in ``text`` of the passwords found with one, two or three levels of escaping taken out, and of
    those in ``text`` itself that are JSON members or have a double quote inside their quotes. A span that would take the quote that
    closes its string is not one."""
    members = set(_member_passwords(text))
    found = {}
    for start, end in [*members, *((a, b) for a, b in _quoted_passwords(text) if _ESCAPED_QUOTE in text[a:b])]:
        if (kept := _end_in_its_string(text, start, end)) is not None:
            found[start, kept] = _what_it_means(text[start:end], True) if kept == end and (start, end) in members else None
    if _ESCAPED_QUOTE not in text:
        return found
    levels: list[tuple[list[int], list[tuple[int, int]]]] = []
    # Outside quotes, a backslash is an escape for certain only where the whole text is JSON: a password found there in any
    # other text is what is written.
    whole = is_json()
    copy = text
    while len(levels) < _NESTED_LEVELS and _ESCAPED_QUOTE in copy:
        copy, at, stood = _unescaped(copy)
        levels.append((at, stood))
        if not _PASSWORD_WORD.search(copy) and not _PASSWORD_WORD.search(_SEQUENCE.sub("", copy)):
            continue  # no label here, whole or cut in two: nothing to look for
        for start, end, meant, member in _passwords_in(copy):
            for at_level, stood_level in reversed(levels):
                start, end = _source_span(start, end, at_level, stood_level)
            kept = _end_in_its_string(text, start, end)
            if kept is None:
                continue  # one level more than the text has was taken out
            if kept != end:
                end, member = kept, False
                meant = text[start:end]
            # The fewest levels that find it say what it means.
            found.setdefault((start, end), meant if member or whole else None)
    return found


#: A line break or a tab as JSON writes it.
_WRITTEN_SPACE = re.compile(r"(?:\\+[nrt])+")


def _meant_in(
    text: str, start: int, value: str, inside: dict[tuple[int, int], str | None], begins: dict[int, int]
) -> str | None:
    """What the password at ``start`` of ``text`` means, from what the look at its copies found. The older ways may take a
    written tab or line break with a value (and, after a line break, the next word): the password is then the part without."""
    if not inside:
        return None
    if (start, start + len(value)) in inside:  # a password may well begin with a written "\n"
        return inside[start, start + len(value)]
    lead = _WRITTEN_SPACE.match(value)
    first = start + (lead.end() if lead else 0)
    if (first, start + len(value)) in inside:
        return inside[first, start + len(value)]
    end = begins.get(first, len(text))
    if end < start + len(value) and _WRITTEN_SPACE.match(text, end):
        return inside[first, end]
    return None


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
        #: D469: for a value that stood escaped in the text, what it means. A tool that is given the placeholder alone gets this.
        self._meant: dict[str, str] = {}
        self._by_written: dict[tuple[str, str], str] = {}  # (as written, as meant) -> placeholder, where the two differ
        self._counts: dict[str, int] = {}
        self._lock = threading.Lock()  # D463: the search of earlier messages masks in a worker thread

    def __repr__(self) -> str:  # never the values
        return f"<Masker {len(self._by_placeholder)} value(s)>"

    def clear(self) -> None:
        self._by_value.clear()
        self._by_placeholder.clear()
        self._meant.clear()
        self._by_written.clear()
        self._counts.clear()

    def count(self) -> int:
        return len(self._by_placeholder)

    # -- masking ----------------------------------------------------------------------------------

    def _placeholder(self, kind: str, value: str, meant: str | None = None) -> str:
        with self._lock:
            value = self.restore_text(value)  # D440: a value that holds an earlier placeholder is stored whole, so one restore is enough
            table, key = (self._by_value, value) if meant is None or meant == value else (self._by_written, (value, meant))
            known = table.get(key)
            if known is not None:
                return known
            number = self._counts.get(kind, 0) + 1
            self._counts[kind] = number
            placeholder = f"[[FD_{kind}_{number}_{self._tag}]]"
            table[key] = placeholder
            self._by_placeholder[placeholder] = value
            if table is self._by_written:
                self._meant[placeholder] = meant
            return placeholder

    def mask_text(self, text: str) -> str:
        """The text with every value of the five kinds replaced. A placeholder already in the text is left alone.

        A value that a control sequence cuts in two (D467) is found too. Where its codes are a terminal's colours, it is stored
        without them, so that a tool is given the value alone, and they follow its placeholder; that is the one case in which
        putting every placeholder back does not give the text byte for byte.

        A password in text that is a JSON string (D469) keeps its placeholder's value as it is written there, so that copied
        text stays what it was; a tool argument that is the placeholder alone gets the password itself."""
        if not text:
            return text
        sequences = _sequences(text)
        escaped = _found_after_escapes(text)
        nested = _ESCAPED_QUOTE in text
        members = bool(_member_passwords(text))
        told = masking_labels.found(text)  # D470
        if not escaped and not sequences and not nested and not members and not told:
            return self._mask_words(text)
        is_json = _once(lambda: _is_json(text))  # D469: asked once, whatever the number of values
        inside = _nested_passwords(text, is_json) if nested or members else {}
        colours = [(start, end) for start, end, colour, _ in sequences if colour]
        starts = [start for start, _ in colours]
        begins = dict(inside)  # where a password of the copies starts -> where it ends
        out, done = [], 0
        for start, end, kind, cut in self._merged_spans(text, escaped, sequences, colours, starts, list(inside), told):
            before, value, after = _apart(text, start, end, colours, starts, cut=cut)
            if cut and after and text.startswith(('"', "'"), end):  # in JSON the backslashes before a quote are its escape
                bare = value.rstrip("\\")
                if bare:
                    value, after = bare, after + value[len(bare) :]
            elif (
                nested
                and not after
                and text.startswith('"', end)
                and 0 < (escapes := _escaping(text, start + len(before), value, is_json)) < len(value)
            ):
                value, after = value[:-escapes], value[-escapes:]  # D469: the string stays closed as it was
            meant = None if before or cut else _meant_in(text, start, value, inside, begins)
            out.append(text[done:start] + before + self._placeholder(kind, value, meant) + after)
            done = end
        return "".join(out) + text[done:]

    @staticmethod
    def _merged_spans(
        text: str,
        escaped: list[tuple[int, int, str]],
        sequences: list[tuple[int, int, bool, bool]],
        colours: list[tuple[int, int]],
        starts: list[int],
        nested: list[tuple[int, int]],
        told: list[tuple[int, int, str]],
    ) -> list[tuple[int, int, str, bool]]:
        """``(start, end, kind, cut)`` of what to hide in ``text``, in order.

        First what is found in the text as it is, and after escapes and sequences (D464, D466): all of it is hidden, and nothing
        below takes any of it away. The look at the copy without sequences (D467) only adds: a span of it that the first ones do
        not cover is a value they could not read (``cut``), and is made one with those it overlaps. The passwords of
        ``nested`` (D469) are added the same way, and no code is taken out for them; so are those of ``told`` (D470)."""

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
        # D469 leaves out one more, where the text holds an escaped quote: a "password" that is only the backslashes writing
        # the quote after it, whose placeholder would leave that quote bare.
        quoted = bool(nested) or _ESCAPED_QUOTE in text

        def nothing(start: int, end: int, kind: str) -> bool:
            if kind != "PASSWORD":
                return False
            backslashes = quoted and text.startswith('"', end) and text.count("\\", start, end) == end - start
            return only_codes(start, end) or (backslashes and _quote_escapes(text[start:end]) == end - start)

        found = merge([(start, end, kind, False) for start, end, kind in spans if not nothing(start, end, kind)])
        if not sequences and not nested and not told:
            return found
        firsts = [start for start, _, _, _ in found]

        def covered(start: int, end: int) -> bool:
            index = bisect_right(firsts, start) - 1
            return index >= 0 and found[index][1] >= end

        added = [(start, end, kind, True) for start, end, kind in (_found_without(text, sequences) if sequences else []) if not covered(start, end)]
        added += [(start, end, "PASSWORD", False) for start, end in nested if not covered(start, end) and not nothing(start, end, "PASSWORD")]
        added += [(start, end, kind, False) for start, end, kind in told if not covered(start, end)]
        if not added:
            return found
        return merge(found + added)  # a span that ends inside a code is dealt with by :func:`_apart`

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

        for pattern in _DIFF_BEARERS:
            text = pattern.sub(lambda m: m.group(1) + self._placeholder("KEY", m.group(2)), text)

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
        """Every string inside a JSON value that a tool is given, restored (:meth:`_for_tool`)."""
        if isinstance(value, str):
            return self._for_tool(value)
        if isinstance(value, list):
            return [self.restore_value(item) for item in value]
        if isinstance(value, dict):
            return {self.restore_value(key): self.restore_value(item) for key, item in value.items()}
        return value

    def _for_tool(self, text: str) -> str:
        """One string for a tool (D469). A password that stood escaped is given as it really is, except between two double quotes
        with the same backslashes (none, one, three...), where it is written as a string of that depth writes it. The file's own
        way of writing it (``\\u00e9``, ``\\/``) is given only where those quotes are the value of a JSON member: elsewhere,
        as in ``-p"..."``, it is the password itself that is meant."""
        if not self._meant or "[[FD_" not in text:
            return self.restore_text(text)

        def put(match: re.Match) -> str:
            meant = self._meant.get(match.group(0))
            if meant is None:
                return self._by_placeholder.get(match.group(0), match.group(0))
            start, end = match.span()
            after = end
            while text.startswith("\\", after):
                after += 1
            count = after - end
            between = (
                text.startswith('"', after)
                and count & (count + 1) == 0
                and start > 0
                and text[start - 1] == '"'
                and _backslashes_before(text, start - 1) == count
            )
            if not between:
                return meant
            levels = (count + 1).bit_length()
            # Where the value was read between such quotes, the file's own way of writing it is given, so that an edit matches.
            forms = [self._by_placeholder[match.group(0)]]
            while len(forms) <= _NESTED_LEVELS + 1 and _what_it_means(forms[-1], False) != meant:
                forms.append(_ONE_ESCAPE.sub(_meant, forms[-1]))
            member = _AFTER_KEY.search(text, max(0, start - 1 - _MEMBER_OPENER_WINDOW), start - 1)
            if member and _what_it_means(forms[-1], False) == meant and levels < len(forms):
                return forms[-1 - levels]
            for _ in range(levels):
                meant = _json_inner(meant)
            return meant

        return _PLACEHOLDER.sub(put, text)

    def restore_arguments(self, text: str) -> str:
        """A tool call's arguments as the JSON text they arrive as: only the strings that hold a placeholder are rewritten, each
        for a tool, and every other character stays as it came. Text that is not JSON is restored as far as it can be."""

        def string(token: str) -> str:
            if "FD_" not in token:
                return token
            try:
                value = json.loads(token)
            except ValueError:
                return self.restore_text(token, json_text=True)
            restored = self._for_tool(value)
            if restored == value:
                return token
            out = json.dumps(restored, ensure_ascii=False)
            try:
                out.encode("utf-8")
            except UnicodeError:  # half a character: written as an escape, as it came
                out = json.dumps(restored)
            return out

        parts, done = [], 0
        for match in _JSON_STRING.finditer(text):
            parts.append(self.restore_text(text[done : match.start()], json_text=True))
            parts.append(string(match.group(0)) if match.group(1) else self.restore_text(match.group(0), json_text=True))
            done = match.end()
        parts.append(self.restore_text(text[done:], json_text=True))
        return "".join(parts)

    def restore_answer(self, value: Any) -> Any:
        """A model's answer: what a tool is given (``input``, ``args``, ``arguments``) is restored for a tool, and all other text
        as it was written."""
        if isinstance(value, str):
            return self.restore_text(value)
        if isinstance(value, list):
            return [self.restore_answer(item) for item in value]
        if not isinstance(value, dict):
            return value
        out = {}
        for key, item in value.items():
            if key == "arguments" and isinstance(item, str):
                item = self.restore_arguments(item)
            elif key in ("input", "args", "arguments"):
                item = self.restore_value(item)
            else:
                item = self.restore_answer(item)
            out[self.restore_text(key)] = item
        return out

    def restore_body(self, raw: bytes) -> bytes:
        """A whole (not streamed) JSON answer, restored; bytes that are not JSON get the escaped text replacement."""
        if not self._by_placeholder or b"[[FD_" not in raw:
            return raw
        try:
            return json.dumps(self.restore_answer(json.loads(raw)), ensure_ascii=False, separators=(",", ":")).encode("utf-8")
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
        self._arguments: dict[int, list[str]] = {}  # D469: a tool call's arguments, kept whole when a value needs it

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
        out = "".join(self._whole_arguments(index) for index in list(self._arguments))
        for index, (held, kind, field) in tails.items():
            if held:
                out += self._delta_event(index, kind, field, held)
        if rest.strip():
            out += self._masker.restore_text(rest, json_text=True)
        return out.encode("utf-8")

    def _whole_arguments(self, index: int) -> str:
        """The kept arguments of one tool call, restored as a whole (D469), as one delta; "" when none were kept."""
        text = "".join(self._arguments.pop(index, ()))
        if not text:
            return ""
        text = self._masker.restore_arguments(text)
        return self._delta_event(index, "input_json_delta", "partial_json", text)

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
            prefix = self._whole_arguments(index) or prefix
        elif kind == "content_block_delta" and isinstance(data.get("delta"), dict):
            delta = data["delta"]
            field = {"text_delta": "text", "input_json_delta": "partial_json"}.get(delta.get("type"))
            if field == "partial_json" and self._masker._meant and isinstance(delta.get(field), str):
                self._arguments.setdefault(index, []).append(delta[field])
                return ""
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
            data = self._masker.restore_answer(data) if kind == "content_block_start" else data
        head = f"event: {name}\n" if name else ""
        return prefix + f"{head}data: {json.dumps(data, ensure_ascii=False)}\n\n"
