"""A secret right after a terminal control sequence that is not a colour code (D466).

A terminal writes more than colours: ``grep`` clears the rest of the line with ``ESC [ K`` after each colour it sets, so a match it
highlights stands right after that ``K``. D464 looked only after the codes that end in ``m``. A secret in these tests is built as it
runs.
"""

from __future__ import annotations

import time

import pytest

from helpers import without_tags
from freeduet.masking import Masker
from test_masking_marker_d464 import LEAD, SECRETS

#: Raw, and written out as it stands in JSON, in a string inside a string and in source text.
ESCAPES = ["\x1b", "\\u001b", "\\u001B", "\\x1b", "\\033", "\\e", "\\\\u001b"]
#: Parameters, intermediates and the final character of one sequence each.
SEQUENCES = ["[K", "[0K", "[2J", "[1;1H", "[10C", "[?25h", "[?1049l", "[>4;2m", "[2 q", "[!p", "[200~", "[@", "[s"]


@pytest.mark.parametrize("escape", ESCAPES)
@pytest.mark.parametrize("sequence", SEQUENCES)
@pytest.mark.parametrize("name", SECRETS)
def test_a_secret_right_after_a_control_sequence_is_masked_and_put_back_exactly(name, sequence, escape):
    code = escape + sequence
    text = f"ok {code}{LEAD.get(name, '')}{SECRETS[name]}{code} done"
    masker = Masker()
    masked = masker.mask_text(text)
    assert SECRETS[name] not in without_tags(masked), masked
    assert f"ok {code}" in masked and masked.endswith(" done")
    # After "~" or "@" a password label is a word of its own: the usual pattern takes the value and the code that follows, as before.
    assert masked.endswith(f"{code} done") or (name == "password" and not sequence[-1].isalnum())
    assert masker.restore_text(masked).encode() == text.encode()


@pytest.mark.parametrize("name", SECRETS)
@pytest.mark.parametrize("escape", ["\x1b", "\\u001b"])
def test_a_line_as_grep_colours_it_is_masked(name, escape):
    start, stop = f"{escape}[01;31m{escape}[K", f"{escape}[m{escape}[K"
    text = f"{escape}[35m{escape}[Knotes.txt{stop}:{start}{LEAD.get(name, '')}{SECRETS[name]}{stop}"
    masker = Masker()
    masked = masker.mask_text(text)
    assert SECRETS[name] not in without_tags(masked), masked
    assert masker.restore_text(masked).encode() == text.encode()


def test_a_written_code_right_after_a_raw_sequence_is_still_read():
    """A backslash is not taken for the last character of the raw one."""
    text = "\x1b[\\e[32m" + SECRETS["anthropic"]
    assert SECRETS["anthropic"] not in Masker().mask_text(text)


@pytest.mark.parametrize("end", ["\x07", "\x1b\\", "\\u0007", "\\u001b\\\\"])
@pytest.mark.parametrize("name", SECRETS)
def test_a_secret_right_after_a_terminal_link_is_masked(name, end):
    """Guards what already held: the usual ends of a link (BEL, or ESC and a backslash) hide nothing."""
    escape = "\x1b" if end[0] < " " else "\\u001b"
    text = f"{escape}]8;;https://shop.example/{end}{LEAD.get(name, '')}{SECRETS[name]}{escape}]8;;{end}"
    masker = Masker()
    masked = masker.mask_text(text)
    assert SECRETS[name] not in without_tags(masked), masked
    assert masker.restore_text(masked).encode() == text.encode()


@pytest.mark.parametrize(
    "text",
    [
        "\x1b[2K\rDownloading task-list-for-the-second-quarter-2026 \x1b[1A 4 111 files",
        r"C:\e[old]\task-list-for-the-second-quarter-2026\x1b[1]",
        r"ANSI = re.compile(r'\x1b\[[0-?]*[ -/]*[@-~]')  # \e[K clears the line",
        r"printf '\e[Kpassword: %s\n' \"$PASSWORD\"",
        "\\u001b[Kpassword = os.getenv(\"DB\")",
        "\x1b[KBearer of news, \x1b[Hsk-inny-jeans",
    ],
)
def test_ordinary_text_with_sequences_is_left_alone(text):
    assert Masker().mask_text(text) == text


@pytest.mark.parametrize(
    "unit",
    ["\x1b[K", "\x1b[Kpassword=x", "\\e[Kpassword=x", "\\u001b[Ksk-", "\x1b[", "\\e[", "\x1b[" + "1;" * 50, "\x1b[" + " " * 50,
     "\\e[?" + "?" * 50, "\\" * 100 + "e[K", "\\npassword=\x1b[K", "\\e[\\e[Kpassword="],
)
def test_the_time_with_control_sequences_grows_with_the_text_and_no_faster(unit):
    text = (unit * (400_000 // len(unit) + 1))[:400_000]
    started = time.perf_counter()
    Masker().mask_text(text)
    assert time.perf_counter() - started < 3
