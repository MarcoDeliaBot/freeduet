"""D469: the work of masking grows with the length of a text, never with its square.

It runs on the server's event loop, so a step that reads the whole text once for each value found in it stops everything. The work
is counted, not timed: the characters handed to every function of the two masking modules that reads a text, and to the JSON
reader, on a text and on one twice as long, for a family of generated shapes. A function that only looks near a position is
named in ``NEAR``; a new one that reads the whole text for each value fails here whatever its shape.
"""

from __future__ import annotations

import inspect
import itertools
import json

import pytest

from freeduet import masking

#: These are given a whole text and a place in it, and look only around that place (or ask their question once).
NEAR = frozenset(
    {
        "_backslashes_before", "_escaping", "_closes_its_string", "_password_value", "_meant_in", "_apart", "_escaped_password",
        "_source_span", "_name_before", "_last_before_closers",
    }
)

LABELS = ['"password": "', 'password="', "password='", "password: ", '\\"password\\": \\"', 'password=\\"', "Bearer ", "\\npassword="]
#: The names and forms of D470.
LABELS += [
    "DB_PASSWORD=", 'DB_PASSWORD="', '"db_password": "', '\\"dbPassword\\": \\"', "api_key: ", '"api_key": "', "--token ", "--password ",
    "://u:", "Authorization: Basic ", "machine h login u password ", "-----BEGIN " + "PRIVATE KEY-----\n",
]
VALUES = ["abc", 'abc\\"', "abc\\\\", 'abc" y', 'abc",', 'abc")', "ab\\n", "ab;c", "a\x1b[mbcd", "\\u00e9ab", "C:\\keys\\", "zk9Qw2mLp7Xc4v", "A" * 40]
ENDS = ['" ', '", ', '"}', '\\" ', "\n", "\\n", "@h "]


def _counted(monkeypatch) -> list[int]:
    read = [0]

    def wrap(function):
        def counting(*args, **kwargs):
            read[0] += sum(len(arg) for arg in (*args, *kwargs.values()) if isinstance(arg, str))
            return function(*args, **kwargs)

        return counting

    for module in (masking, masking.masking_labels):
        for name, function in list(vars(module).items()):
            if inspect.isfunction(function) and function.__module__ == module.__name__ and name not in NEAR:
                monkeypatch.setattr(module, name, wrap(function))
    monkeypatch.setattr(masking.json, "loads", wrap(json.loads))
    return read


def _texts(label: str, value: str, end: str, times: int) -> list[str]:
    one = label + value + end
    lines = "".join(f"{one}{index}\n" for index in range(times))
    return [lines, json.dumps([{"password": value, "id": index} for index in range(times)]), json.dumps({"o": lines})]


@pytest.mark.parametrize("value", VALUES)
def test_twice_the_text_is_not_four_times_the_work(value, monkeypatch):
    read = _counted(monkeypatch)
    for label, end in itertools.product(LABELS, ENDS):
        work = []
        for times in (40, 80):
            total = 0
            for text in _texts(label, value, end, times):
                read[0] = 0
                masking.Masker().mask_text(text)
                total += read[0]
            work.append(total)
        assert work[1] <= 2.6 * work[0] + 2000, (label, value, end, work)


def test_restoring_is_not_four_times_the_work_either(monkeypatch):
    read = _counted(monkeypatch)
    work = []
    for times in (200, 400):
        masker = masking.Masker()
        masked = masker.mask_text(json.dumps([{"password": f"Zq9\\u00e9{index}x"} for index in range(times)]))
        read[0] = 0
        masker.restore_arguments(json.dumps({"old": masked}))
        for value in json.loads(masked):
            masker.restore_value(f'"{value["password"]}"')
        work.append(read[0])
    assert work[1] <= 2.6 * work[0] + 2000, work
