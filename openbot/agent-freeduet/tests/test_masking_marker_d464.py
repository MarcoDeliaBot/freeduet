"""The masker, the browser's marker for text that is not shown, and secrets right after an escape (D464).

A member reads a page as a JSON tool result, where a new line is the two characters backslash and "n". The password pattern read
those as part of the value and took the start of the marker with it. And the letter of an escape sits right before the next word,
so a key, a Bearer token or a card number there was not seen. The real page is masked in
``agent-computer/tests/shown-text-browser.test.ts``; here are the rules themselves. A secret in these tests is built as it runs.
"""

from __future__ import annotations

import json
import random
import re
import time
from pathlib import Path

import pytest

from helpers import without_tags
from freeduet.masking import Masker

MARKER = "\u27e6 HIDDEN TEXT: a person does not see what follows \u27e7"
READER = Path(__file__).resolve().parents[2] / "agent-computer" / "src" / "page-links.ts"


def tool_result(text: str, **options) -> str:
    return json.dumps({"url": "https://shop.example/", "text": text}, ensure_ascii=False, **options)


def read_back(masker: Masker, masked: str) -> str:
    return masker.restore_text(json.loads(masked)["text"])


def test_the_marker_here_is_the_readers_own():
    written = READER.read_text(encoding="utf-8")
    assert MARKER == json.loads(f'"{written.split("export const NOT_SHOWN_MARKER =")[1].split(chr(34))[1]}"')


@pytest.mark.parametrize(
    "before",
    [
        "Password:",
        "password =",
        "Password:\t",
        "Bearer",
        "api key sk-ant-" + "a1" * 15,
        "write to someone@mail.example",
        "card 4111 1111 1111 1111",
    ],
)
@pytest.mark.parametrize("gap", ["\n", "\n\n", "\t", "\r\n"])
@pytest.mark.parametrize("indent", [None, 2])
def test_the_marker_survives_whatever_stands_before_it(before, gap, indent):
    masker = Masker()
    text = f"{before}{gap}{MARKER}\nmore"
    masked = masker.mask_text(tool_result(text, indent=indent))
    assert f"{gap}{MARKER}\nmore" in json.loads(masked)["text"]
    assert read_back(masker, masked) == text


@pytest.mark.parametrize(
    "text",
    [
        'cfg = {"a": 1}; s = "password=ab\\tZq9Xk7Vw"',
        'd = {"k": "v", "dsn": "password=C:\\temp\\Zq9Xk7Vw"}',
        'line = "password=Sup3r\\nZq9Xk7Vw"',
        '{"text": "password: ab\\nZq9Xk7Vw"}',
    ],
)
def test_a_password_with_a_backslash_is_masked_whole_whatever_it_looks_like(text):
    masker = Masker()
    masked = masker.mask_text(text)
    assert "Zq9Xk7Vw" not in without_tags(masked)
    assert masker.restore_text(masked) == text


@pytest.mark.parametrize("gap", ["\n", "\t", "\n\n"])
def test_a_password_on_the_next_line_of_a_tool_result_is_masked(gap):
    masked = Masker().mask_text(tool_result(f"Password:{gap}hunter2{gap}Sign in"))
    assert "hunter2" not in without_tags(masked)


def test_two_passwords_on_two_lines_are_both_masked():
    masked = Masker().mask_text(tool_result("password: first-one\npassword: second-one"))
    assert "first-one" not in without_tags(masked) and "second-one" not in without_tags(masked)


def test_a_password_before_the_marker_is_masked_and_the_marker_is_not():
    text = tool_result(f"password: hunter2\n\n{MARKER}")
    masker = Masker()
    masked = masker.mask_text(text)
    assert "hunter2" not in without_tags(masked) and MARKER in masked
    assert masker.restore_text(masked) == text


FILL = "a1b2c3d4" * 6
SECRETS = {
    "anthropic": "sk-" + "ant-" + FILL,
    "openai": "sk-" + FILL,
    "github": "ghp" + "_" + FILL,
    "github-fine": "github" + "_pat_" + FILL,
    "slack": "xox" + "b-" + FILL,
    "google": "AI" + "za" + FILL[:35],
    "aws": "AK" + "IA" + "A1B2C3D4" * 2,
    "jwt": ".".join(["ey" + "J" + FILL[:12], FILL[:12], FILL[:12]]),
    "bearer": FILL,
    "card": "4111 1111" + " 1111 1111",
    "password": "Zq9Xk7Vw",
}
LEAD = {"bearer": "Bearer ", "password": "password: "}
ESCAPED = ["\\n", "\\t", "\\r", "\\b", "\\f", "\\u00e9", "\\\\n", "\\\\t"]


@pytest.mark.parametrize("escape", ESCAPED)
@pytest.mark.parametrize("name", SECRETS)
def test_a_secret_right_after_an_escape_is_masked_and_put_back_exactly(name, escape):
    text = f'{{"text": "one{escape}{LEAD.get(name, "")}{SECRETS[name]}{escape}two"}}'
    masker = Masker()
    masked = masker.mask_text(text)
    assert SECRETS[name] not in without_tags(masked), masked
    assert f"one{escape}" in masked
    assert masker.restore_text(masked).encode() == text.encode()


def test_ordinary_words_after_a_backslash_are_left_alone():
    text = r"C:\new\task-list-for-the-second-quarter-2026 C:\temp\risk-register \n4 111 \nbearer of news"
    assert Masker().mask_text(text) == text


def covered(masker: Masker, text: str, masked: str) -> set[int]:
    return {index for start, end, _ in masker._spans_of(text, masked) for index in range(start, end)}


def test_looking_after_escapes_never_shows_what_the_usual_way_hides():
    atoms = ["password", "Password:", "=", ":", " ", "\\n", "\\t", "\n", '"', ".", "-", "@", "n", "abc", "example.com", "a@b.io",
             "4111 1111 1111 1111", "1", " ", "Bearer ", SECRETS["anthropic"], SECRETS["jwt"], SECRETS["aws"], "Zq9Xk7Vw"]
    random.seed(464)
    for _ in range(4000):
        text = "".join(random.choice(atoms) for _ in range(random.randint(1, 12)))
        usual, both = Masker(), Masker()
        before = covered(usual, text, usual._mask_words(text))
        masked = both.mask_text(text)
        assert before <= covered(both, text, masked), text
        assert both.restore_text(masked) == text


@pytest.mark.parametrize(
    "unit",
    ['{"a":"password: x\\n","b":1} ', "password: x ", "\\npassword=", "\\npassword: x ", "\\nsk-", "\\n4 ", "n@a.bc ", " ", "\\"],
)
def test_the_time_grows_with_the_text_and_no_faster(unit):
    text = (unit * (400_000 // len(unit) + 1))[:400_000]
    started = time.perf_counter()
    Masker().mask_text(text)
    assert time.perf_counter() - started < 3


def test_plain_text_is_read_as_before():
    """A backslash is part of a password: the whole run is the value."""
    masker = Masker()
    assert masker.mask_text(r'He typed "password: a\nb"').count("[[FD_PASSWORD") == 1
    assert r"x\nyz" not in masker.mask_text(r"pwd=x\nyz")


def only_the_password_is_taken(text: str, secret: str) -> None:
    masker = Masker()
    masked = masker.mask_text(text)
    assert re.sub(r"\[\[FD_PASSWORD_1_[0-9a-f]+\]\]", secret.replace("\\", "\\\\"), masked) == text, masked
    assert list(masker._by_value) == [secret]
    assert masker.restore_text(masked).encode() == text.encode()


@pytest.mark.parametrize("wraps", [1, 2])
@pytest.mark.parametrize(
    "lines",
    [
        "Account\nPassword: {}\nLogin: ann",
        "HOST=x\npassword={}\nPORT=5432\n",
        "x\npassword={}\r\nPORT=5432",
        'x\npassword="{}"\n',
        "x\npassword:\t{}\tnext",
        "x\npassword={}",
    ],
)
def test_a_password_after_a_line_break_ends_with_its_line(lines, wraps):
    text = lines.format("Zq9Xk7Vw")
    for _ in range(wraps):
        text = json.dumps({"text": text})
    only_the_password_is_taken(text, "Zq9Xk7Vw")


@pytest.mark.parametrize("wraps", [1, 2])
def test_a_backslash_inside_such_a_password_stays_part_of_it(wraps):
    password = "C:\\new\\Zq9"
    text = f"x\npassword={password}\nq"
    for _ in range(wraps):
        text, password = json.dumps(text)[1:-1], json.dumps(password)[1:-1]
    only_the_password_is_taken(text, password)


@pytest.mark.parametrize("wraps", [1, 2])
@pytest.mark.parametrize(
    "code",
    [
        'x\npassword = os.getenv("DB")\ny = 1',
        "x\npassword: ${DB_PASSWORD}\n  host: x",
        "x\nPassword:\nForgot it?",
        "x\npassword: str\nname: str",
        "x\npassword=\n",
    ],
)
def test_what_is_no_password_after_a_line_break_is_left_alone(code, wraps):
    text = code
    for _ in range(wraps):
        text = json.dumps({"text": text})
    assert Masker().mask_text(text) == text


COLOURS = ["\x1b[32m", "\x1b[1;38;5;208m", "\\u001b[32m", "\\u001B[m", "\\x1b[32m", "\\033[0;32m", "\\e[32m", "\\\\u001b[32m"]


@pytest.mark.parametrize("colour", COLOURS)
@pytest.mark.parametrize("name", SECRETS)
def test_a_secret_right_after_a_colour_code_is_masked_and_put_back_exactly(name, colour):
    text = f"ok {colour}{LEAD.get(name, '')}{SECRETS[name]}{colour} done"
    masker = Masker()
    masked = masker.mask_text(text)
    assert SECRETS[name] not in without_tags(masked), masked
    assert f"ok {colour}" in masked and masked.endswith(f"{colour} done")
    assert masker.restore_text(masked).encode() == text.encode()


@pytest.mark.parametrize(
    "unit",
    ["\x1b[32m", "\x1b[32mpassword=", "\x1b[32mpassword=x", "\\u001b[32msk-", "\\u00e9password=x", "\\bpassword=", "\\\\npassword=x",
     "\\npassword:\\t", "\\npassword=\\", "\\npassword=a\\\\n", "\x1b[" + "1;" * 50, "\\" * 100 + "n"],
)
def test_the_time_with_colour_codes_and_labels_grows_with_the_text_and_no_faster(unit):
    text = (unit * (400_000 // len(unit) + 1))[:400_000]
    started = time.perf_counter()
    Masker().mask_text(text)
    assert time.perf_counter() - started < 3
