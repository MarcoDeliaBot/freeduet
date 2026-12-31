"""A password in text that is a JSON string, once or more (D469).

A tool result often carries a whole file, log or answer as one string, so its quotes are written ``\\"`` and a password's label
no longer stands next to its value. A password in these tests is built as it runs.
"""

from __future__ import annotations

import json
import time

import pytest

from helpers import without_tags
from freeduet.masking import Masker

PASSWORD = "Zq9X" + "k7Vw"
LABELS = ["password", "passwd", "pwd", "passphrase", "Password", "PASSWORD"]
FORMS = [
    '{{"{l}": "{p}"}}', '{{"{l}":"{p}"}}', "{{'{l}': '{p}'}}", "{l}: {p}", "{l}={p}", '{l}="{p}"', "{l}='{p}'", '{l} = "{p}"',
    "host: a\n{l}: {p}\nuser: b", "{l}:\t{p}", '"{l}" : "{p}"',
]
#: What stands in the value, with the characters that JSON writes another way.
SPECIAL = {
    "quote": 'Zq9"Xk7Vw', "two quotes": 'a"b"Zq9Xk7Vw', "short before the quote": 'a"Zq9Xk7', "backslash": "Zq9\\Xk7Vw",
    "ends in a backslash": "Zq9Xk7Vw\\", "both": 'Zq9\\"Xk7Vw', "new line": "Zq9\nXk7Vw", "tab": "Zq9\tXk7Vw",
    "accent": "Zq9é€Xk7Vw", "two halves": "Zq9\U0001f511Xk7Vw", "slash": "Zq9/Xk7Vw",
}


def wrapped(text: str, depth: int, *, ascii_only: bool = True) -> str:
    for _ in range(depth):
        text = json.dumps({"o": text}, ensure_ascii=ascii_only)
    return text


def unwrapped(text: str, depth: int) -> str:
    for _ in range(depth):
        text = json.loads(text)["o"]
    return text


@pytest.mark.parametrize("depth", [0, 1, 2, 3])
@pytest.mark.parametrize("label", LABELS)
@pytest.mark.parametrize("form", FORMS)
def test_every_form_is_hidden_at_every_depth_and_the_text_around_it_stays(form, label, depth):
    text = wrapped(form.format(l=label, p=PASSWORD), depth)
    masker = Masker()
    masked = masker.mask_text(text)
    assert PASSWORD not in without_tags(masked), masked
    [placeholder] = masker._by_placeholder
    expected = form.format(l=label, p=placeholder)
    if depth and ":\t" in form:
        expected = expected.replace("\t", "")  # the older ways take a written tab with the value, and what they hide stays hidden
    assert unwrapped(masked, depth) == expected
    assert masker.restore_text(masked) == text
    if not (depth and ":\t" in form):  # there a tool is given what is written, the tab included, as before
        assert masker.restore_value({"typed": placeholder}) == {"typed": PASSWORD}


@pytest.mark.parametrize("ascii_only", [True, False])
@pytest.mark.parametrize("depth", [1, 2, 3])
@pytest.mark.parametrize("name", SPECIAL)
def test_a_password_json_writes_another_way_ends_at_its_quote_and_a_tool_gets_it(name, depth, ascii_only):
    password = SPECIAL[name]
    document = json.dumps({"user": "bob", "password": password, "n": 1}, ensure_ascii=ascii_only)
    text = wrapped(document, depth, ascii_only=ascii_only)
    masker = Masker()
    masked = masker.mask_text(text)
    inner = json.loads(unwrapped(masked, depth))  # valid at every depth
    assert (inner["user"], inner["n"]) == ("bob", 1)
    assert inner["password"] in masker._by_placeholder, inner
    assert masker.restore_value(inner["password"]) == password
    assert masker.restore_text(masked) == text  # a copied text is what it was


def test_one_password_at_several_depths_keeps_one_placeholder():
    document = json.dumps({"password": PASSWORD})
    masker = Masker()
    seen = {json.loads(unwrapped(masker.mask_text(wrapped(document, depth)), depth))["password"] for depth in range(4)}
    assert len(seen) == 1 and seen.pop() in masker._by_placeholder


@pytest.mark.parametrize(
    "value", ["str", "true", "null", "1", "", "${DB_PASSWORD}", "os.getenv(DB)", "get_password()", "process.env.DB", "{{ password }}"]
)
@pytest.mark.parametrize("depth", [1, 2, 3])
def test_what_is_no_secret_in_plain_json_is_none_when_wrapped(value, depth):
    document = json.dumps({"password": value})
    assert Masker().mask_text(document) == document
    text = wrapped(document, depth)
    assert Masker().mask_text(text) == text


def test_an_unquoted_backslash_is_an_escape_only_where_the_whole_text_is_json():
    written = "Zq9X\\\\k7Vw"  # two backslashes
    for text, meant in ((f'say \\"hi\\" password={written}', written), (json.dumps(f'"hi" password={written}'), written)):
        masker = Masker()
        masker.mask_text(text)
        [placeholder] = masker._by_placeholder
        assert masker.restore_value(placeholder) == meant


@pytest.mark.parametrize("escape", ["password=\\\\\\", 'pwd: \\\\\\'])
def test_backslashes_that_write_a_quote_are_not_taken_for_a_password(escape):
    text = wrapped(wrapped(f'{escape.split(chr(92))[0]}"abc"', 1), 1)
    masked = Masker().mask_text(text)
    assert unwrapped(masked, 2).startswith(escape.split(chr(92))[0])


@pytest.mark.parametrize("depth", [0, 2])
def test_a_secret_the_older_ways_hide_stays_hidden_beside_what_reads_as_code(depth):
    key = "sk-ant-" + "x" * 24
    for text in (f"password=connect({key})", f'say \\"hi\\" password={{{{{key}}}}}', f"password=os.getenv({key})\x1b[0m"):
        assert key not in Masker().mask_text(wrapped(text, depth))


@pytest.mark.parametrize("depth", [0, 1, 2])
def test_a_bearer_token_between_the_marks_of_a_word_diff_is_hidden(depth):
    old, new = "abcDEF123456" + "ghiJKL789", "zyxWVU987654" + "tsrQPO321"
    for line in (f"Authorization: Bearer [-{old}-]{{+{new}+}}", f"Authorization: Bearer {{+{new}+}}", f"Bearer [-{old}-]"):
        text = wrapped(line, depth)
        masker = Masker()
        masked = masker.mask_text(text)
        assert old not in without_tags(masked) and new not in without_tags(masked), masked
        assert masker.restore_text(masked) == text


def events(masker: Masker, arguments: str, step: int) -> dict:
    stream = masker.stream()
    out = b""
    for at in range(0, len(arguments), step):
        delta = {"type": "content_block_delta", "index": 0, "delta": {"type": "input_json_delta", "partial_json": arguments[at : at + step]}}
        out += stream.feed(f"event: content_block_delta\ndata: {json.dumps(delta)}\n\n".encode())
    out += stream.feed(b'event: content_block_stop\ndata: {"type": "content_block_stop", "index": 0}\n\n') + stream.finish()
    data = [json.loads(line[6:]) for line in out.decode().splitlines() if line.startswith("data: ")]
    assert data[-1]["type"] == "content_block_stop"
    return json.loads("".join(item["delta"]["partial_json"] for item in data[:-1]))


@pytest.mark.parametrize("step", [1, 7, 1000])
def test_streamed_tool_arguments_give_the_password_and_keep_a_copied_body(step):
    password = 'Zq9\\"Xk7Vw'
    body = wrapped(json.dumps({"password": password}), 1)
    masker = Masker()
    masked = masker.mask_text(body)
    [placeholder] = masker._by_placeholder
    arguments = json.dumps({"typed": placeholder, "body": masked})
    assert events(masker, arguments, step) == {"typed": password, "body": body}


@pytest.mark.parametrize(
    "unit",
    ['\\"', "\\" * 100 + '"', "\\" * 100 + "n", 'password=\\"', 'password\\": \\"a', 'password=\\\\\\"', 'password: \\"\\\\', "\\u0022", "\\", 'pwd=\\"a\\"'],
)
def test_the_time_stays_in_proportion_to_hostile_text(unit):
    for text in ((unit * (400_000 // len(unit) + 1))[:400_000], '\\"password=\\"' + "\\" * 399_000):
        started = time.perf_counter()
        Masker().mask_text(text)
        assert time.perf_counter() - started < 3


@pytest.mark.parametrize("separators", [None, (",", ":")])
@pytest.mark.parametrize("code", ["\x1b[m", "\x1b[31m", "\x1b[K", "\x1b(B", "\\e[31m"])
@pytest.mark.parametrize("value", ["%abc123%", "{{abc123}}", "$ABC123", "name(abc)", "Zq9Xk7Vw"])
def test_a_value_beside_a_colour_code_leaves_the_json_around_it_valid(value, code, separators):
    """A code between the label and the colon, or after the value: the string closes where it did."""
    for body in (f"passwd{code}: {value}", f"passwd={value}{code}"):
        for depth in (1, 2, 3):
            text = wrapped(json.dumps({"log": body, "n": 1}, separators=separators), depth - 1)
            masker = Masker()
            masked = masker.mask_text(text)
            assert json.loads(unwrapped(masked, depth - 1))["n"] == 1, masked
            assert masker.restore_text(masked) == text
            if value.startswith("Zq9"):  # the others read as code where nothing is glued to them, and are left as such
                assert value not in without_tags(masked), masked


def _only_placeholder(masked: str) -> str:
    return "[[FD_" + masked.split("[[FD_")[1].split("]]")[0] + "]]"


@pytest.mark.parametrize("depth", [0, 1, 2, 3])
@pytest.mark.parametrize("password", [PASSWORD + "\\", PASSWORD + "\\\\", PASSWORD + '"', PASSWORD + '\\"', PASSWORD + '"\\'])
def test_a_last_field_that_ends_in_a_backslash_or_a_quote_leaves_the_json_whole(password, depth):
    text = wrapped(json.dumps({"password": password}), depth)
    masker = Masker()
    masked = masker.mask_text(text)
    inner = json.loads(unwrapped(masked, depth))
    assert inner["password"].startswith("[[FD_PASSWORD_1_") and inner["password"].endswith("]]")
    assert masker.restore_value(inner["password"]) == password
    assert masker.restore_text(masked) == text


@pytest.mark.parametrize("tail", ["", " user=x"])
def test_a_path_that_ends_in_a_backslash_in_plain_quotes_is_whole(tail):
    path = "C:\\keys\\"
    for depth in (0, 1, 2):
        text = wrapped(f'password="{path}"{tail}', depth)
        masker = Masker()
        masked = masker.mask_text(text)
        placeholder = _only_placeholder(masked)
        assert unwrapped(masked, depth) == f'password="{placeholder}"{tail}'
        assert masker.restore_value(placeholder) == path
        assert masker.restore_text(masked) == text


@pytest.mark.parametrize("password", ["ab;cdefg", "ab,cd<ef>'gh", PASSWORD + ";x"])
@pytest.mark.parametrize("depth", [0, 1, 2])
def test_a_json_member_is_read_to_its_own_quote(password, depth):
    text = wrapped(json.dumps({"password": password}), depth)
    masker = Masker()
    masked = masker.mask_text(text)
    assert json.loads(unwrapped(masked, depth))["password"].startswith("[[FD_PASSWORD_1_")
    assert masker.restore_value(_only_placeholder(masked)) == password


def test_a_word_that_stands_for_a_password_stays():
    text = '{"password": "<password>"}'
    assert Masker().mask_text(text) == text


@pytest.mark.parametrize("password", ['Zq9"Xk7Vw', "Zq9éXk7Vw"])
@pytest.mark.parametrize("depth", [0, 1])
def test_a_tool_is_given_the_password_by_what_stands_round_the_placeholder(password, depth):
    masker = Masker()
    placeholder = _only_placeholder(masker.mask_text(wrapped(json.dumps({"password": password}), depth)))
    for command in ("mysql -p'{}'", "PASS={}", "{}", 'say "{} now"'):
        assert masker.restore_value({"c": command.format(placeholder)}) == {"c": command.format(password)}
    for levels in (1, 2, 3):
        written = wrapped(json.dumps({"k": placeholder}, ensure_ascii=False), levels - 1, ascii_only=False)
        restored = masker.restore_value(written)
        assert json.loads(unwrapped(restored, levels - 1))["k"] == password
    assert masker.restore_value({placeholder: 1}) == {password: 1}


def test_streamed_arguments_change_only_the_strings_that_hold_a_placeholder():
    masker = Masker()
    placeholder = _only_placeholder(masker.mask_text(wrapped(json.dumps({"password": 'Zq9"Xk7Vw'}), 1)))
    raw = '{"a": "\\ud800", "b": 1.50e400, "%s": 1, "c": "\\ud800 %s"}' % (placeholder, placeholder)
    restored = masker.restore_arguments(raw)
    assert restored.startswith('{"a": "\\ud800", "b": 1.50e400, "Zq9\\"Xk7Vw": 1, "c": "')
    restored.encode("utf-8")
    assert json.loads(restored)["c"] == '\ud800 Zq9"Xk7Vw'
    for cut in (raw[:-1], raw[:-4], '"' * 50_000 + placeholder, '"' + '\\"' * 50_000):
        masker.restore_arguments(cut).encode("utf-8")


def test_a_whole_answer_keeps_its_text_and_gives_a_tool_the_password():
    masker = Masker()
    text = wrapped(json.dumps({"password": 'Zq9"Xk7Vw'}), 1)
    masked = masker.mask_text(text)
    placeholder = _only_placeholder(masked)
    answer = {
        "content": [{"type": "text", "text": placeholder}, {"type": "tool_use", "input": {"p": placeholder}}],
        "choices": [{"message": {"tool_calls": [{"function": {"arguments": json.dumps({"c": f"-p'{placeholder}'"})}}]}}],
    }
    out = json.loads(masker.restore_body(json.dumps(answer).encode()))
    assert out["content"][0]["text"] == masker.restore_text(placeholder)
    assert out["content"][1]["input"] == {"p": 'Zq9"Xk7Vw'}
    assert json.loads(out["choices"][0]["message"]["tool_calls"][0]["function"]["arguments"]) == {"c": "-p'Zq9\"Xk7Vw'"}


@pytest.mark.parametrize("depth", [1, 2])
def test_a_backslash_is_a_letter_where_nothing_says_it_is_an_escape(depth):
    path = "C:" + "\\temp\\new"
    text = wrapped(f'$password = "{path}"', depth)
    masker = Masker()
    masked = masker.mask_text(text)
    assert masker.restore_value(_only_placeholder(masked)) == path
    assert masker.restore_text(masked) == text


@pytest.mark.parametrize("written", ["Zq9\\u00e9Xk7", "Zq9\\/Xk7", "Zq9\\u0026Xk7", 'Zq9\\"Xk7'])
def test_between_quotes_the_files_own_way_of_writing_is_given_so_an_edit_matches(written):
    text = '{"password": "' + written + '"}'
    masker = Masker()
    masked = masker.mask_text(text)
    old = '"password": "' + _only_placeholder(masked) + '"'
    assert masker.restore_value({"old_string": old})["old_string"] in text
    assert masker.restore_value(_only_placeholder(masked)) == json.loads(text)["password"]


@pytest.mark.parametrize("depth", [0, 1, 2])
@pytest.mark.parametrize("password", ['abc" y', 'abc\n" y', '\n" y', 'ab\n" y', 'abc", y', 'abc") y'])
def test_a_quote_and_a_space_in_a_value_leave_the_json_whole(password, depth):
    text = wrapped(json.dumps({"password": password}), depth)
    masked = Masker().mask_text(text)
    assert json.loads(unwrapped(masked, depth))["password"].startswith("[[FD_PASSWORD_1_")


@pytest.mark.parametrize("depth", [0, 1, 2])
@pytest.mark.parametrize("password", ["\\nabc", "\\tabcd", "\\r\\nabc"])
def test_a_password_that_begins_with_a_written_line_break_is_given_as_it_is(password, depth):
    masker = Masker()
    masked = masker.mask_text(wrapped(json.dumps({"password": password}), depth))
    assert masker.restore_value(_only_placeholder(masked)) == password
