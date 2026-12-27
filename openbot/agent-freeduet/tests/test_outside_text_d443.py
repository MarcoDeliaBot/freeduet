"""D443. The server cleans the text of the models that do not go through this service (server/src/freeduet/outside-text.ts).
The two must not drift: both read the cases in fixtures/outside_text_cases.json, and the server's table of right-to-left
characters, which JavaScript cannot ask Unicode for, is compared here with `unicodedata`."""

import json
import re
import time
import unicodedata
from pathlib import Path

import pytest

from freeduet.outside_text import clean

CASES = json.loads((Path(__file__).parent / "fixtures" / "outside_text_cases.json").read_text(encoding="utf-8"))
SERVER = Path(__file__).parents[2] / "server" / "src" / "freeduet" / "outside-text.ts"


def built(segments):
    return "".join(piece * count for piece, count in segments)


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
def test_the_shared_cases(case):
    text = built(case["input"])
    started = time.perf_counter()
    cleaned = clean(text)
    assert time.perf_counter() - started < 2.0
    assert cleaned == built(case["expected"])
    assert clean(cleaned) == cleaned


def test_the_servers_right_to_left_table_is_unicodes():
    source = SERVER.read_text(encoding="utf-8")
    block = source.split("const RIGHT_TO_LEFT_TABLE =", 1)[1].split(";", 1)[0]
    listed = set()
    for item in "".join(re.findall(r'"([^"]*)"', block)).split():
        low, _, high = item.partition("-")
        listed.update(range(int(low, 16), int(high or low, 16) + 1))
    assert listed == {code for code in range(0x110000) if unicodedata.bidirectional(chr(code)) in ("R", "AL")}
