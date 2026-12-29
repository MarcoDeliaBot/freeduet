"""A secret that a terminal control sequence cuts in two (D467).

A search that colours its match writes control sequences around the part it matched. When that part is a piece of a secret or
of its label, the codes stand inside the secret, or between the label and the value. A secret in these tests is built as it runs.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import time

import pytest

from freeduet.masking import Masker

PASSWORD = "Zq9X" + "k7Vw"
SECRETS = {
    "password": (f"password={PASSWORD}", PASSWORD),
    "json password": (f'"password": "{PASSWORD}"', PASSWORD),
    "bearer": ("Authorization: Bearer " + "abcDEF123456" + "ghiJKL789", "abcDEF123456" + "ghiJKL789"),
    "card": ("card " + "4111 1111 " + "1111 1111", "4111 1111 " + "1111 1111"),
    "key": ("k=" + "sk-" + "abc123def456ghi789jkl012", "sk-" + "abc123def456ghi789jkl012"),
    "github": ("g=" + "ghp_" + "Ab1Cd2Ef3Gh4" * 3, "ghp_" + "Ab1Cd2Ef3Gh4" * 3),
    "email": ("mail " + "a.person@" + "example.org", "a.person@" + "example.org"),
}
#: What GNU grep writes before and after a match, and what git and tput write.
STYLES = {
    "grep": ("\x1b[01;31m\x1b[K", "\x1b[m\x1b[K"),
    "git": ("\x1b[1;31m", "\x1b[m"),
    "tput": ("\x1b[38;5;196m", "\x1b(B\x1b[m"),
}
FORMS = {
    "raw": lambda text: text,
    "json": lambda text: json.dumps({"output": text}),
    "json in json": lambda text: json.dumps(json.dumps({"output": text})),
}
CODE = re.compile(r"(?:\x1b|\\+(?:u001b|x1b|033|e))(?:\[[0-9;:]*m|\[K|\(B)")


def on_screen(text: str) -> str:
    return CODE.sub("", text)


def highlighted(line: str, start: int, length: int, style: str) -> str:
    before, after = STYLES[style]
    return f"{line[:start]}{before}{line[start:start + length]}{after}{line[start + length:]}\n"


@pytest.mark.parametrize("form", FORMS)
@pytest.mark.parametrize("style", STYLES)
@pytest.mark.parametrize("name", SECRETS)
def test_a_match_on_any_part_of_a_line_hides_the_secret_and_a_tool_gets_it_without_codes(name, style, form):
    line, secret = SECRETS[name]
    plain = Masker()
    plain.mask_text(FORMS[form](line + "\n"))
    wanted = list(plain._by_value)  # what the same line hides when nothing colours it
    for start in range(len(line)):
        for length in (1, 3, len(line) - start):
            text = FORMS[form](highlighted(line, start, length, style))
            masker = Masker()
            masked = masker.mask_text(text)
            screen = on_screen(masked)
            for value in wanted:
                assert value[2:8] not in screen, (start, length, masked)
            for value, placeholder in masker._by_value.items():
                assert "\x1b" not in value and "u001b" not in value, (start, length, value)
                arguments = masker.restore_value({"value": placeholder})
                assert arguments == {"value": value}
            assert on_screen(masker.restore_text(masked)) == on_screen(text), (start, length, masked)
    if form == "raw":
        assert secret in wanted


def test_the_codes_follow_the_placeholder_and_the_value_is_the_secret_alone():
    start, stop = STYLES["grep"]
    text = f"password={start}Zq9{stop}Xk7Vw"
    masker = Masker()
    masked = masker.mask_text(text)
    [(value, placeholder)] = masker._by_value.items()
    assert value == PASSWORD
    assert masked == f"password={start}{placeholder}{stop}"
    assert masker.restore_text(masked) == f"password={start}{PASSWORD}{stop}"
    assert masker.mask_text(f"again password={PASSWORD}") == f"again password={placeholder}"


@pytest.mark.parametrize(
    "cut",
    ["\x1b]8;;https://shop.example/a\x07", "\x1b]8;;\x1b\\", "\\u001b]0;title\\u0007", "\\u001b]8;;\\u001b\\\\", "\x1b(B", "\x1b[1C"],
)
def test_other_sequences_inside_a_secret_hide_nothing_either(cut):
    """A link, a title, a character set, a cursor move. What is not a colour stays inside the hidden value."""
    key = SECRETS["key"][1]
    text = f"key {key[:9]}{cut}{key[9:]} end"
    masker = Masker()
    masked = masker.mask_text(text)
    assert key[9:] not in masked and key[:9] not in masked, masked
    assert masked.endswith(" end")


GREP = "/usr/bin/grep"


def gnu_grep() -> bool:
    return os.path.exists(GREP) and "GNU grep" in subprocess.run([GREP, "--version"], capture_output=True, text=True).stdout


@pytest.mark.skipif(not gnu_grep(), reason="needs GNU grep")
@pytest.mark.parametrize("pattern", ["password", "password=", "ssword", "Bearer", "4111", "sk-", "ghp", "Zq9", "example", "=", "[0-9]", "[a-z]"])
@pytest.mark.parametrize("form", FORMS)
def test_what_grep_prints(pattern, form, tmp_path):
    content = "".join(f"{line}\n" for line, _ in SECRETS.values())
    (tmp_path / "notes.txt").write_text(content)
    plain = Masker()
    uncoloured = plain.mask_text(FORMS[form](content))  # what it still shows, a line the patterns do not know included
    wanted = list(plain._by_value)  # what the file hides when nothing colours it
    for flags in ([], ["-rn"]):
        output = subprocess.run(
            [GREP, *flags, "--color=always", "--", pattern, "." if flags else "notes.txt"], cwd=tmp_path, capture_output=True, text=True, check=True
        ).stdout
        masker = Masker()
        screen = on_screen(masker.mask_text(FORMS[form](output)))
        for value in wanted:
            for part in (value[:8], value[-8:]):
                assert screen.count(part) <= uncoloured.count(part), (value, screen)


@pytest.mark.skipif(not (gnu_grep() and shutil.which("git")), reason="needs git and GNU ls")
def test_coloured_listings_and_diffs_without_secrets_are_left_alone(tmp_path):
    def run(*command: str) -> str:
        return subprocess.run(command, cwd=tmp_path, capture_output=True, text=True, check=True).stdout

    def git(*command: str) -> str:
        return run("git", "-c", "user.name=x", "-c", "user.email=x@example.invalid", *command)

    (tmp_path / "folder").mkdir()
    code = 'password = os.getenv("DB")\npasswd: str\n@pytest.mark.slow\ntotal 4111 1111 rows\n'
    (tmp_path / "a.py").write_text(code)
    git("init", "-q")
    git("add", "-A")
    git("commit", "-qm", "first")
    (tmp_path / "a.py").write_text(code.replace("slow", "fast"))
    outputs = [run("ls", "-laR", "--color=always"), git("diff", "--color=always", "--word-diff=color"), git("log", "--color=always", "--stat")]
    for output in outputs:
        for form in FORMS.values():
            text = form(output)
            masked = Masker().mask_text(text)
            assert "PASSWORD" not in masked and "KEY" not in masked and "CARD" not in masked, masked


def test_an_address_whose_name_is_only_a_colour_code_is_none():
    text = "\x1b[32m+\x1b[m\n\x1b[32m@pytest.mark.parametrize\x1b[m("
    assert Masker().mask_text(text) == text


@pytest.mark.parametrize(
    "text",
    [
        r"printf 'x\e[Kpassword: %s\n' \"$PASSWORD\"",
        "\x1b[32mPASSED\x1b[0m tests/test_login.py::test_password_reset \x1b[32m [100%]\x1b[0m",
        "\x1b[1mnpm\x1b[22m \x1b[33mwarn\x1b[39m deprecated password-prompt@1.1.3",
        "\x1b[31m-const token = readToken();\x1b[m\n\x1b[32m+const token = await readToken();\x1b[m",
    ],
)
def test_ordinary_coloured_output_is_left_alone(text):
    assert Masker().mask_text(text) == text


def test_a_backslash_that_escapes_a_quote_stays_with_its_quote():
    start, stop = STYLES["grep"]
    text = json.dumps(json.dumps({"o": f"password={start}Zq9{stop}Xk7Vw\n"}))
    masker = Masker()
    restored = masker.restore_text(masker.mask_text(text))
    assert json.loads(on_screen(restored)) == json.loads(on_screen(text))


def test_a_streamed_answer_cut_anywhere_is_put_back_as_the_whole_one():
    start, stop = STYLES["grep"]
    masker = Masker()
    masked = masker.mask_text(f"{start}pass{stop}word={start}Zq9{stop}Xk7Vw and {start}more{stop}")
    whole = masker.restore_text(masked)
    for at in range(len(masked) + 1):
        stream = masker.stream()
        events = b""
        for piece in (masked[:at], masked[at:]):
            delta = {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": piece}}
            events += stream.feed(f"event: content_block_delta\ndata: {json.dumps(delta)}\n\n".encode())
        events += stream.finish()
        shown = "".join(json.loads(line[6:])["delta"]["text"] for line in events.decode().splitlines() if line.startswith("data: "))
        assert shown == whole, at


@pytest.mark.parametrize(
    "unit",
    ["password=\x1b[m" + "\x1b[m" * 20000, "a\x1b[m", "1\x1b[m", "sk-\x1b[m", "eyJ\x1b[m", "a@b.co\x1b[m", "Bearer \x1b[m", "password=x\x1b[m",
     "\x1b]", "\\e]0;x", "\\u001b]8;;", "\x1b(", "\\" * 100 + "e]" + "\\" * 3, "[[FD_\x1b[m", "\\\\\x1b[m\""],
)
def test_the_time_stays_in_proportion_to_hostile_text(unit):
    text = (unit * (400_000 // len(unit) + 1))[:400_000]
    started = time.perf_counter()
    Masker().mask_text(text)
    assert time.perf_counter() - started < 3
