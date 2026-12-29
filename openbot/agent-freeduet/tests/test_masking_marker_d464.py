"""The masker and the browser's marker for text that is not shown (D464).

A member reads a page as a JSON tool result, where a new line is the two characters backslash and "n". The password pattern read
those as part of the value and took the start of the marker with it, so the words that say the text is hidden were lost. The real
page is masked in ``agent-computer/tests/shown-text-browser.test.ts``; here are the rules themselves.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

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
    "password",
    [
        "hunter2",
        r"C:\new\temp",  # a backslash in a password, before the very letters JSON escapes use
        r"ab\ncd",
        r"ends\\",
        "p\u00e0ssw\u00f2rd",
    ],
)
def test_a_password_is_masked_whole_in_json_and_in_plain_text(password):
    for text in (f"password: {password}", tool_result(f"Password: {password}\nNext line"), f'{{"password": {json.dumps(password, ensure_ascii=False)}}}'):
        masker = Masker()
        masked = masker.mask_text(text)
        assert password not in masked and json.dumps(password, ensure_ascii=False)[1:-1] not in masked, text
        assert masker.count() == 1
        assert masker.restore_text(masked) == text


@pytest.mark.parametrize("gap", ["\n", "\t", "\n\n"])
def test_a_password_on_the_next_line_of_a_tool_result_is_still_masked(gap):
    masker = Masker()
    masked = masker.mask_text(tool_result(f"Password:{gap}hunter2{gap}Sign in"))
    assert "hunter2" not in masked
    assert json.loads(masked)["text"].endswith(f"{gap}Sign in")


def test_two_passwords_on_two_lines_are_both_masked():
    masker = Masker()
    masked = masker.mask_text(tool_result("password: first-one\npassword: second-one"))
    assert "first-one" not in masked and "second-one" not in masked


def test_an_address_after_an_escaped_new_line_leaves_the_escape_whole():
    masker = Masker()
    masked = masker.mask_text(tool_result("Write to\nsomeone@mail.example"))
    assert json.loads(masked)["text"].startswith("Write to\n[[FD_EMAIL_1_")
    assert read_back(masker, masked) == "Write to\nsomeone@mail.example"


def test_plain_text_is_read_as_before():
    """Outside JSON a backslash is only itself: the whole run is the password, as it was."""
    masker = Masker()
    assert masker.mask_text(r'He typed "password: a\nb"') .count("[[FD_PASSWORD") == 1
    assert masker.restore_text(masker.mask_text(r"pwd=x\nyz")) == r"pwd=x\nyz"
    assert r"x\nyz" not in masker.mask_text(r"pwd=x\nyz")
