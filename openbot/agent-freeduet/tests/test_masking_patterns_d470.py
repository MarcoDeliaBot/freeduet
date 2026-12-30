"""D470: no pattern of the masking takes long on a short text.

A repeated group whose neighbouring parts can take the same character makes a search try every way of sharing it out, and the
time doubles or more with every repeat. So every pattern of the two masking modules, found by looking at the modules, is tried on
strings made of its own words and marks with spaces, line breaks, backslashes and letters between them, repeated a few times and
then a few times more. Masking runs on the server's event loop, so one such pattern stops the whole server.
"""

from __future__ import annotations

import re
import time

import pytest

from freeduet import masking, masking_labels

try:  # the reader of a pattern moved in Python 3.11
    from re import _parser
except ImportError:  # pragma: no cover
    import sre_parse as _parser

FILLERS = ["", " ", " " * 16, "\t" * 16, "\n", "\\n", "\\" * 16, "a" * 16, "A" * 40, "1", '"', "'", ":", "=", "-", ".", "/", "@"]
#: No call may take longer than this, in seconds of processor time. A linear pattern needs microseconds on these strings.
BOUND = 0.2


def _patterns() -> dict[str, re.Pattern]:
    found = {}
    for module in (masking, masking_labels):
        for name, value in vars(module).items():
            values = value if isinstance(value, tuple) else (value,)
            for index, one in enumerate(values):
                if isinstance(one, re.Pattern) and isinstance(one.pattern, str):
                    found[f"{module.__name__.rsplit('.', 1)[-1]}.{name}" + (f"[{index}]" if len(values) > 1 else "")] = one
    return found


PATTERNS = _patterns()


def _pieces(source: str) -> list[str]:
    """Short strings that the parts of a pattern match: its words, its marks and one character of each set."""
    pieces: dict[str, None] = {}

    def of_set(items) -> str:
        if items[0][0] == _parser.NEGATE:
            return "x"
        kind, value = items[0]
        if kind == _parser.LITERAL:
            return chr(value)
        if kind == _parser.RANGE:
            return chr(value[0])
        return {"category_digit": "1", "category_space": " "}.get(str(value).lower(), "a")

    def examples(sequence) -> list[str]:
        out = [""]
        for kind, value in sequence:
            if kind == _parser.LITERAL:
                choices = [chr(value)]
            elif kind == _parser.IN:
                choices = [of_set(value)]
            elif kind == _parser.BRANCH:
                choices = [text for branch in value[1] for text in examples(branch)]
            elif kind == _parser.SUBPATTERN:
                choices = examples(value[3])
            elif kind in (_parser.MAX_REPEAT, _parser.MIN_REPEAT):
                choices = examples(value[2])
            elif kind in (_parser.ASSERT, _parser.ASSERT_NOT):
                examples(value[1])
                choices = [""]
            else:
                choices = [""]
            if kind in (_parser.BRANCH, _parser.SUBPATTERN, _parser.MAX_REPEAT, _parser.MIN_REPEAT):
                pieces.update(dict.fromkeys(choices))
            out = [left + right for left in out for right in choices][:16]
        pieces.update(dict.fromkeys(out))
        return out

    examples(_parser.parse(source))
    words = [piece for piece in pieces if piece]
    return words[:60]


def test_the_patterns_of_both_modules_are_found():
    assert len(PATTERNS) > 40 and "masking_labels._PEM_BODY" in PATTERNS


@pytest.mark.parametrize("name", PATTERNS)
def test_hostile_repeats_of_its_own_words_stay_quick(name):
    pattern = PATTERNS[name]
    pieces = _pieces(pattern.pattern)
    marks = [piece for piece in pieces if len(piece) == 1 and not piece.isalnum()][:6]
    units = {word + mark + filler for word in pieces for mark in ["", *marks] for filler in FILLERS}
    for times in (3, 5, 7):  # the small ones first: a bad pattern is caught before it takes minutes
        for unit in units:
            text = unit * times + "\x00"
            started = time.process_time()
            pattern.match(text)
            pattern.search(text)
            took = time.process_time() - started
            assert took < BOUND, (name, unit, times, took)


@pytest.mark.parametrize("lines", [3, 5, 7])
@pytest.mark.parametrize("line", ["Comment:" + " " * 16, "Version: a \t ", "Proc-Type:\\n" + " " * 16, "DEK-Info: " + "\\" * 16])
def test_header_lines_of_a_key_block_stay_quick(line, lines):
    text = "-----BEGIN " + "PRIVATE KEY-----\n" + line * lines + "."
    started = time.process_time()
    masking.Masker().mask_text(text)
    assert time.process_time() - started < BOUND
