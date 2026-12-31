"""Secrets told by the label next to them, or by the form around them (D470).

:func:`found` says where they stand in a text: only the value, never the name, so a model still reads which setting it is.
``masking.py`` adds these spans to its own. A value after a label is taken only when it looks
like a secret: code, names, placeholders, paths and counts stay as they are. A search starts at a fixed word or mark, and what is
read before it is bounded. ``tests/test_masking_patterns_d470.py`` tries each pattern on hostile repeats of its own words.
"""

from __future__ import annotations

import base64
import re

#: Between a name and its value: the closing quote of the name (with the backslashes of any depth), then ``=``, ``:``, ``:=``
#: or ``=>``, then the opening quote of the value.
_BETWEEN = r"(?:\\{0,16}[\"'])?[ \t]{0,16}(?::=|=>|[:=])[ \t]{0,16}(\\{0,16}[\"'])?"
_PASSWORD_LABEL = re.compile(
    r"(?i)(password|passwd|pwd|passphrase|(?<=_)pass)((?:[_-]?(?:confirmation|confirm|repeat|2))?)" + _BETWEEN
)
_KEY_LABEL = re.compile(
    r"(?i)(?:api[_-]?key|access[_-]?key|private[_-]?key|secret(?:[_-]?(?:access[_-]?)?key(?:[_-]?base)?)?|token)" + _BETWEEN
)
_MEMBER = re.compile(
    r"(?i)(password|passwd|pwd|passphrase|(?<=_)pass)((?:[_-]?(?:confirmation|confirm|repeat|2))?)"
    r"\"[ \t\r\n]{0,16}:[ \t\r\n]{0,16}\"((?:\\\S|[^\s\"\\])+)(?=\")"
)
_FLAG = re.compile(r"(?i)(?<![\w-])--(?:[a-z]{1,20}-){0,3}(password|passwd|token|secret|api-key|access-key)[ \t]{1,16}([\"'])?")

#: A value ends at a space, a quote, or an escape that writes a line break, a tab, a quote or the escape character.
_STOP = r"\\(?![nrt\"']|u001[bB]|x1[bB]|033|e\[)"
_SECRET_VALUE = re.compile(rf"(?:{_STOP}|[^\s\"',;<>&?\\\x1b]){{1,4096}}")
_PASSWORD_VALUE = re.compile(rf"(?:{_STOP}|[^\s\"',;<>\\\x1b]){{1,512}}")
_QUOTED_WORDS = re.compile(r"[^\"'\\\r\n\x1b]{3,200}(?=[\"'])")

_PLACEHOLDER_WORDS = re.compile(r"(?i)change[_-]?me|example|sample|your|xxx|\*\*\*|dummy|placeholder|redacted|insert|replace|\.\.\.")
_PASSWORD_WORD = re.compile(r"(?i)password|passwd|pwd|passphrase")
_NOT_VALUES = frozenset(
    {"string", "str", "secretstr", "int", "integer", "bool", "boolean", "none", "null", "nil", "undefined", "true", "false", "secret", "required", "optional", "void"}
)
_DOTTED_NAME = re.compile(r"[A-Za-z_]\w*(?:\??\.[A-Za-z_]\w*)+[;:!?)\]}]*")
_CALL = re.compile(r"[A-Za-z_$][\w.$]{0,80}[(\[{]")
#: A short number is a length or a code, and words joined by "/" are the name of a thing.
_NUMBER_OR_PATH = re.compile(r"\d{1,4}|0x[0-9a-fA-F]{1,4}|[a-z]+(?:[-_][a-z]+)*(?:/[a-z]+(?:[-_][a-z]+)*)+")
_LETTERS = re.compile(r"[A-Za-z_]+[;:!?.)\]}]*")
_WORD_PART = re.compile(r"[A-Za-z]+\d{0,4}|\d{1,4}|v\d+|")

_URL = re.compile(r"://[^\s/:@\"'<>`\\]{0,100}:([^\s/@\"'<>`\\]{3,200})@(?=[A-Za-z0-9\[])")
_URL_WORDS = frozenset({"pass", "password", "passwd", "pwd", "secret", "token", "pword"})
_BASIC = re.compile(
    r"(?i)\bauthorization(?:\\{0,16}[\"'])?[ \t]{0,16}[:=,][ \t]{0,16}(?:\\{0,16}[\"'])?basic[ \t]{1,16}([A-Za-z0-9+/_-]{8,4096}={0,2})"
)
_GAP = r"(?:[ \t\r\n]|\\{1,16}[rnt])"
_BASE64 = r"(?:[A-Za-z0-9+/=]|\\{1,16}/)"
_PEM_HEADER = re.compile(r"-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----")
# A header line ends with a line break that it must have: were spaces enough, they could belong to the line or follow it, and
# the ways to share them out would double with every line.
_PEM_BODY = re.compile(
    rf"{_GAP}{{0,64}}(?:(?:Proc-Type|DEK-Info|Version|Comment):[^\r\n\\]{{0,120}}(?:[\r\n]|\\{{1,16}}[rn]){_GAP}{{0,16}}){{0,6}}"
    rf"({_BASE64}{{32,}}(?:{_GAP}{{1,64}}{_BASE64}+(?![^\s\\\"'-]))*)"
)
_NETRC = re.compile(
    rf"\b(?:machine{_GAP}{{1,64}}[^\s\\]{{1,200}}|default){_GAP}{{1,64}}login{_GAP}{{1,64}}[^\s\\]{{1,200}}{_GAP}{{1,64}}"
    rf"password{_GAP}{{1,64}}([^\s\\\"']{{3,200}})"
)


def _looks_secret(value: str) -> bool:
    """Whether what follows a key, secret or token label is a secret and not a name, a path, code, a count or a placeholder."""
    if not 12 <= len(value) <= 4096 or value[0] in "/.~-[" or "://" in value:
        return False
    if any(char in value for char in "(){}[]<>$`|?*#@") or _PLACEHOLDER_WORDS.search(value):
        return False
    if sum(char.isdigit() for char in value) < 2 or sum(char.isalpha() for char in value) < 2:
        return False
    if _DOTTED_NAME.fullmatch(value) or (value[0].isupper() and value.isalnum() and value.endswith(("Key", "Secret", "Token"))):
        return False  # a dotted name, or the name of a class
    return not all(_WORD_PART.fullmatch(part) for part in re.split(r"[-_./:]", value))


def _is_password(value: str, *, upper: bool, closed: bool) -> bool:
    """Whether what follows a longer password label (``DB_PASSWORD``, ``dbPassword``) is a password. ``upper``: the name is written
    in capitals, as in a settings file. ``closed``: the value is all that stands in its quotes."""
    if len(value) < 3 or value.startswith(("[[FD_", "$", "`", "(", "[", "{", "<", "%", "&", "*", "/", ".", "~", "-", "=")):
        return False
    if value.lower().rstrip(";:!?.)]}") in _NOT_VALUES or "://" in value or _PLACEHOLDER_WORDS.search(value):
        return False
    if _CALL.match(value) or _DOTTED_NAME.fullmatch(value) or _NUMBER_OR_PATH.fullmatch(value):
        return False
    if _PASSWORD_WORD.search(value) and not any(char.isdigit() for char in value):
        return False
    if _LETTERS.fullmatch(value):  # one word: a variable's name in code, unless the file says it is a setting
        return upper or (closed and len(value) >= 8)
    return True


def _name_before(text: str, at: int) -> str:
    """The letters, digits and underscores that stand right before ``at``, without an escape's letter."""
    start = at
    while start > 0 and at - start < 64 and (text[start - 1].isascii() and (text[start - 1].isalnum() or text[start - 1] == "_")):
        start -= 1
    if start > 0 and text[start - 1] == "\\":
        start += 1
    return text[start:at]


# Each of the two below skips a label that stands inside the value of the one before it: so no stretch of text is read twice.


def _passwords(text: str) -> list[tuple[int, int, str]]:
    spans, read = [], 0
    for label in _PASSWORD_LABEL.finditer(text):
        if label.start() < read:
            continue
        before = _name_before(text, label.start(1))
        if (not before and not label.group(2)) or before.upper().endswith("NO"):  # "password" alone, and sudo's NOPASSWD
            continue
        name = before + label.group(1) + label.group(2)
        upper = name.isupper()
        if label.group(1).lower() == "pass" and not upper:  # "did_not_pass" in code
            continue
        quote = label.group(3)
        value = _PASSWORD_VALUE.match(text, label.end())
        if value is None:
            continue
        read = value.end()
        end = value.start() + len(value.group(0).rstrip("\\"))
        closed = bool(quote) and text[end : end + 40].lstrip("\\").startswith(quote[-1])
        if quote and not closed and text.startswith(" ", end):
            # Words in quotes: a sentence, except in a settings file, where the whole of it is the password.
            words = _QUOTED_WORDS.match(text, label.end()) if upper else None
            if words and not any(char in words.group(0) for char in "${<") and not _PLACEHOLDER_WORDS.search(words.group(0)):
                if text.startswith("=", label.end() - len(quote) - 1):
                    spans.append((words.start(), words.end(), "PASSWORD"))
            continue
        if _is_password(text[value.start() : end], upper=upper, closed=closed):
            spans.append((value.start(), end, "PASSWORD"))
    return spans


def members(text: str) -> list[tuple[int, int]]:
    """``(start, end)`` of each password of a JSON member under a longer password name: inside its quotes, where it ends is
    certain, so it is read whole, past a ";", ",", "<", ">" or "'"."""
    spans = []
    for match in _MEMBER.finditer(text):
        before = _name_before(text, match.start(1))
        if (not before and not match.group(2)) or before.upper().endswith("NO"):
            continue
        name = before + match.group(1) + match.group(2)
        if match.group(1).lower() == "pass" and not name.isupper():
            continue
        if _is_password(match.group(3), upper=name.isupper(), closed=True):
            spans.append(match.span(3))
    return spans


def _keys(text: str) -> list[tuple[int, int, str]]:
    spans, read = [], 0
    for label in _KEY_LABEL.finditer(text):
        if label.start() >= read and (value := _SECRET_VALUE.match(text, label.end())):
            read = value.end()
            secret = value.group(0).rstrip("\\.:")
            if _looks_secret(secret):
                spans.append((value.start(), value.start() + len(secret), "KEY"))
    return spans


def _flags(text: str) -> list[tuple[int, int, str]]:
    spans, read = [], 0
    for flag in _FLAG.finditer(text):
        if flag.start() < read:
            continue
        password = flag.group(1).lower() in {"password", "passwd"}
        value = (_PASSWORD_VALUE if password else _SECRET_VALUE).match(text, flag.end())
        if value is None:
            continue
        read = value.end()
        secret = value.group(0).rstrip("\\")
        end = value.start() + len(secret)
        if password:
            closed = bool(flag.group(2)) and text.startswith(flag.group(2), end)
            if _is_password(secret, upper=False, closed=closed):
                spans.append((value.start(), end, "PASSWORD"))
        elif _looks_secret(secret):
            spans.append((value.start(), end, "KEY"))
    return spans


def _in_urls(text: str) -> list[tuple[int, int, str]]:
    spans = []
    for url in _URL.finditer(text):
        password = url.group(1)
        if password.startswith(("$", "{", "<", "%s", "%(", "*", "[[FD_")) or "${" in password:
            continue
        if password.lower() not in _URL_WORDS and not _PLACEHOLDER_WORDS.search(password):
            spans.append((*url.span(1), "PASSWORD"))
    return spans


def _is_basic(value: str) -> bool:
    try:
        plain = base64.b64decode(value + "=" * (-len(value) % 4)).decode("utf-8")
    except (ValueError, UnicodeError):
        return False
    return ":" in plain and plain.isprintable()


def found(text: str) -> list[tuple[int, int, str]]:
    """``(start, end, kind)`` of each secret in ``text`` that its label or its form tells, the kind ``KEY`` or ``PASSWORD``."""
    spans: list[tuple[int, int, str]] = []
    if "=" in text or ":" in text:
        spans += _passwords(text) + _keys(text)
    if "--" in text:
        spans += _flags(text)
    if "://" in text:
        spans += _in_urls(text)
    if "asic" in text or "ASIC" in text:
        spans += [(*match.span(1), "KEY") for match in _BASIC.finditer(text) if _is_basic(match.group(1))]
    if "PRIVATE KEY" in text:
        for header in _PEM_HEADER.finditer(text):
            if body := _PEM_BODY.match(text, header.end()):
                spans.append((*body.span(1), "KEY"))
    if "login" in text:
        spans += [(*match.span(1), "PASSWORD") for match in _NETRC.finditer(text)]
    return spans
