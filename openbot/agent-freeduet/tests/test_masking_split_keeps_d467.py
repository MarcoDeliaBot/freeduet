"""The look at a copy without control sequences only adds (D467).

What is found in a text as it is stays hidden whatever the copy says, and putting every placeholder back gives the text byte for
byte, unless a control sequence cuts a value in two. The shapes built here are a label, something that reads as code around a
key, and a control sequence in every position. A key in these tests is built as it runs.
"""

from __future__ import annotations

import itertools
import re

import pytest

from helpers import without_tags
from freeduet.masking import Masker

KEYS = {
    "anthropic": "sk-ant-" + "x" * 24,
    "github": "ghp_" + "A1" * 18,
    "jwt": "eyJabcdefgh." + "ijklmnop1." + "qrstuvwx2",
    "card": "4111" * 4,
}
#: Each reads as code, a reference or a name when it is all that stands after "password=".
WRAPPERS = ["{}", "connect({})", "get({})", "{{{{{}}}}}", "process.env.{}", "self.{}", "${{{}}}", "login({})", "os.getenv({})", "%{}%", "env.{}"]
LABELS = ["password=", "pwd=", "passwd: ", '"password": "', ""]
RAW = ["\x1b[31m", "\x1b[K", "\x1b[0m", "\x1b(B", "\x1b[1C"]
WRITTEN = ["\\e[0m", "\\x1b[31m", "\\033[K", "\\u001b[0m"]
ANY_CODE = re.compile(r"(?:\x1b|\\+(?:u001b|x1b|033|e))(?:\[[0-9;:]*[A-Za-z]|\(B)")


@pytest.mark.parametrize("code", RAW + WRITTEN)
@pytest.mark.parametrize("wrapper", WRAPPERS)
def test_a_key_in_something_that_reads_as_code_is_hidden_with_a_sequence_anywhere(wrapper, code):
    for label, (name, key) in itertools.product(LABELS, KEYS.items()):
        plain = label + wrapper.format(key) + ('"' if label.endswith('"') else "")
        # Without a label a card number is a word of its own, which the wrapper may take away.
        if key in Masker().mask_text(plain):
            continue
        for at in range(len(plain) + 1):
            for text in (plain[:at] + code + plain[at:], plain[:at] + code + plain[at:] + code):
                masker = Masker()
                masked = masker.mask_text(text)
                # A sequence inside the card number or the key, written out as source, is read too.
                assert key[-10:] not in ANY_CODE.sub("", masked) and key[:10] not in ANY_CODE.sub("", masked), (text, masked)
                restored = masker.restore_text(masked)
                inside = len(label) < at < len(plain)
                if not inside or code in WRITTEN[:3]:
                    assert restored == text, (text, masked)
                else:
                    assert ANY_CODE.sub("", restored) == ANY_CODE.sub("", text), (text, masked)


@pytest.mark.parametrize("value", ["%x%", "{{x}}", "name(x)", "$ENV", "ab", "str", "[[FD_x", "os.getenv(a.person@example.org)"])
@pytest.mark.parametrize("escape", ["\x1b", "\\u001b"])
def test_what_was_hidden_before_a_colour_code_stays_hidden(value, escape):
    """The old patterns take the code into the value, which hides these; the look at the copy does not undo that."""
    text = f"password={escape}[31m{value}{escape}[0m"
    masker = Masker()
    masked = masker.mask_text(text)
    assert value not in without_tags(masked), masked
    assert masker.restore_text(masked) == text


@pytest.mark.parametrize(
    "text",
    [
        "password=\x1b[32mabc123\x1b[0m/x",
        'printf("password=\\x1b[7m%s\\x1b[27m\\n", pw)',
        'password = "ab\\e[1mcd"',
        "password=\\033[1mabc\\033[0m\\n",
        "\x1b[32m@pytest.mark.parametrize\x1b[m(",
    ],
)
def test_the_text_comes_back_byte_for_byte(text):
    masker = Masker()
    assert masker.restore_text(masker.mask_text(text)) == text


@pytest.mark.parametrize("code", ["\\e[1m", "\\x1b[1m", "\\033[1m"])
def test_a_code_written_out_as_source_stays_in_the_value(code):
    """Such a value is a file somebody edits: its bytes are kept, also where the code cuts it."""
    key = KEYS["anthropic"]
    text = f"token {key[:9]}{code}{key[9:]} end"
    masker = Masker()
    masked = masker.mask_text(text)
    assert key[9:] not in without_tags(masked), masked
    assert list(masker._by_value) == [f"{key[:9]}{code}{key[9:]}"]
    assert masker.restore_text(masked) == text
