"""D440. Characters that can hide words from the person and still reach the model, taken out of what a model reads.

`clean` is applied where text enters a model: the transcript (transcript.py: messages, tool results, attached files, the notes
and memory rows), the bridge's answers and tool descriptions (bridge/ipc.py), and the server's own text calls
(server_calls.py). Nothing stored, downloaded or shown to the person is changed: only the copy the model gets.

What goes: zero-width and other invisible format characters, fillers and stray variation selectors (silently: they show
nothing), and bidirectional controls in a line with no right-to-left letter (silently, except an override). What is made
visible: a direction override (`[U+202E]`) and text written in Unicode tag characters (`[hidden characters removed: 12]`).

What stays, because a language or an emoji needs it: one joiner (U+200C, U+200D) between emoji or beside a letter of a script
that uses it (Arabic, Persian, the Indic scripts, Hebrew and others); the marks, embeddings and isolates in a line that holds
right-to-left letters; a variation selector after a symbol, a CJK ideograph and the like; a zero width space between Thai,
Lao, Khmer or Myanmar letters; and the three flags written with tags (England, Scotland, Wales).
"""

from __future__ import annotations

import re
import unicodedata

_JOINERS = "\u200c\u200d"
_MARKS = "\u200e\u200f\u061c"
_OVERRIDES = "\u202d\u202e"
_DIRECTION = _MARKS + "\u202a\u202b\u202c\u2066\u2067\u2068\u2069"
_FLAGS = frozenset("".join(chr(0xE0000 + ord(c)) for c in name) + "\U000e007f" for name in ("gbeng", "gbsct", "gbwls"))
#: Scripts written with joiners: Hebrew, Arabic to NKo and their extensions, the Indic scripts, Tibetan, Myanmar, Khmer,
#: Mongolian, the scripts of Indonesia, the presentation forms and the scripts of the supplementary planes.
_JOINING = (
    (0x0590, 0x08FF), (0x0900, 0x0DFF), (0x0F00, 0x109F), (0x1780, 0x18AF), (0x1900, 0x1CFF), (0xA800, 0xABFF),
    (0xFB1D, 0xFDFF), (0xFE70, 0xFEFC), (0x10A00, 0x11FFF), (0x1E800, 0x1E95F),
)
_CJK = ((0x3400, 0x9FFF), (0xF900, 0xFAFF), (0x20000, 0x3FFFF))
_NO_SPACES = ((0x0E00, 0x0EFF), (0x1000, 0x109F), (0x1780, 0x17FF))  # Thai, Lao, Myanmar, Khmer
_HANGUL_JAMO = ((0x1100, 0x11FF),)

#: Everything `clean` looks at; a text with none of these comes back as it is.
_SUSPECT = re.compile(
    "[\u00ad\u034f\u061c\u115f\u1160\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0"
    "\ufff0-\ufffb\U0001bca0-\U0001bca3\U0001d173-\U0001d17a\U000e0000-\U000e0fff]"
)


def _in(char: str, ranges) -> bool:
    return bool(char) and any(low <= ord(char) <= high for low, high in ranges)


def _pictograph(char: str) -> bool:
    return bool(char) and (unicodedata.category(char) == "So" or 0x1F000 <= ord(char) <= 0x1FAFF)


def _joins(before: str, after: str) -> bool:
    if before in _JOINERS:
        return False
    if (_pictograph(before) or before == "\ufe0f" or _in(before, ((0x1F3FB, 0x1F3FF),))) and _pictograph(after):
        return True
    return any(_in(char, _JOINING) and unicodedata.category(char)[0] in "LMN" for char in (before, after))


def _selects(before: str, selector: str) -> bool:
    """Whether a variation selector after ``before`` can change how it is drawn."""
    if not before or before.isspace() or _SUSPECT.match(before):
        return False
    if 0x180B <= ord(selector) <= 0x180F:
        return _in(before, ((0x1800, 0x18AF),))
    if _in(before, _CJK):
        return True
    if ord(selector) > 0xFFFF:
        return False
    return (
        unicodedata.category(before)[0] == "S" or before in "\u203c\u2049\u3030\u303d"
        or _in(before, ((0x1000, 0x109F), (0xA840, 0xA87F), (0x10AC0, 0x10AFF)))
        or (selector == "\ufe0f" and before in "#*0123456789")
    )


def _next_kept(line: str, index: int, right_to_left: bool) -> tuple[int, str]:
    """Where, from ``index`` on, the first character that stays in the text is, and that character: what a joiner or a word
    break really stands before. The markers of an override and of tag characters start with ``[``. The caller keeps the answer
    while its place is still ahead, so a long run of invisible characters is read once, not once for each of them."""
    while index < len(line):
        char = line[index]
        if char in _OVERRIDES or 0xE0000 <= ord(char) <= 0xE007F:
            return index, "["
        if not _SUSPECT.match(char) or (right_to_left and char in _DIRECTION):
            return index, char
        index += 1
    return index, ""


def _line(line: str) -> str:
    if not _SUSPECT.search(line):
        return line
    # A direction mark is what is being judged, so it never makes its own line a right-to-left one.
    right_to_left = any(char not in _MARKS and unicodedata.bidirectional(char) in ("R", "AL") for char in line)
    out: list[str] = []
    index, length = 0, len(line)
    kept_at, kept = -1, ""
    while index < length:
        char = line[index]
        code = ord(char)
        before = out[-1][-1] if out else ""
        after = ""
        if char in "\u200b\u200c\u200d\u115f\u1160":
            if kept_at <= index:
                kept_at, kept = _next_kept(line, index + 1, right_to_left)
            after = kept
        if 0xE0000 <= code <= 0xE007F:
            end = index
            while end < length and 0xE0000 <= ord(line[end]) <= 0xE007F:
                end += 1
            if before == "\U0001f3f4" and line[index:end] in _FLAGS:
                out.append(line[index:end])
            else:
                out.append(f"[hidden characters removed: {end - index}]")
            index = end
            continue
        index += 1
        if not _SUSPECT.match(char):
            out.append(char)
        elif char in _JOINERS:
            if before and _joins(before, after):
                out.append(char)
        elif char in _OVERRIDES:
            out.append(f"[U+{code:04X}]")
        elif char in _DIRECTION:
            if right_to_left and char != before:
                out.append(char)
        elif 0xFE00 <= code <= 0xFE0F or 0x180B <= code <= 0x180F or 0xE0100 <= code <= 0xE01EF:
            if code == 0x180E:
                if _in(before, ((0x1800, 0x18AF),)):
                    out.append(char)
            elif _selects(before, char):
                out.append(char)
        elif char == "\u200b":
            if _in(before, _NO_SPACES) and _in(after, _NO_SPACES):
                out.append(char)
        elif char in "\u115f\u1160":
            if _in(before, _HANGUL_JAMO) or _in(after, _HANGUL_JAMO):
                out.append(char)
        # Everything else in `_SUSPECT` shows nothing and no language needs it: left out.
    return "".join(out)


#: How often a line is read before what is still suspect in it is simply taken out. Two passes settle any line seen in the tests.
_PASSES = 4


def _settled(line: str) -> str:
    """``_line`` until nothing changes, at most ``_PASSES`` times, so the time stays in proportion to the length."""
    for _ in range(_PASSES):
        again = _line(line)
        if again == line:
            return line
        line = again
    return _SUSPECT.sub("", line)


def clean(text: str) -> str:
    """``text`` as the model may read it. The same text back when there is nothing hidden in it; cleaning twice changes
    nothing."""
    if not isinstance(text, str) or text.isascii() or not _SUSPECT.search(text):
        return text
    return "\n".join(_settled(line) for line in text.split("\n"))


def prepare(text: str, masker=None) -> str:
    """``text`` as it goes to a model. With a ``masker`` (masking.Masker) it is masked as it came, cleaned, and masked again: a
    secret that a hidden character had stuck to a word is found by the first pass, and one that a hidden character had split
    by the second. A placeholder of the first pass is not touched by the second."""
    if masker is None:
        return clean(text)
    return masker.mask_text(clean(masker.mask_text(text)))


def clean_descriptions(value):
    """A tool's input schema with every `description` cleaned. Names, enums and defaults are copied back into calls, so they
    are left exactly as they are."""
    if isinstance(value, dict):
        return {
            key: clean(item) if key == "description" and isinstance(item, str) else clean_descriptions(item)
            for key, item in value.items()
        }
    if isinstance(value, list):
        return [clean_descriptions(item) for item in value]
    return value
