"""D463: words.py follows the rules of the server's words.ts. Both sides read the same fixture
(openbot/server/tests/freeduet-words-fixture.test.ts), and the word lists are compared with the TypeScript source."""

from __future__ import annotations

import json
import re
from pathlib import Path

from freeduet import words

FIXTURE = Path(__file__).parent / "fixtures" / "meaningful-words.json"
SOURCE = Path(__file__).resolve().parents[2] / "server" / "src" / "freeduet" / "words.ts"


def test_both_sides_read_these_texts_the_same_way():
    rows = json.loads(FIXTURE.read_text(encoding="utf-8"))
    assert len(rows) >= 20
    for row in rows:
        assert words.note_words(row["text"]) == row["words"], row["text"]
        assert words.meaningful_words(row["text"]) == row["meaningful"], row["text"]


def test_the_word_lists_are_the_ones_of_words_ts():
    source = SOURCE.read_text(encoding="utf-8")
    block = source[source.index("const LISTS") : source.index("/** Function words above")]
    assert dict(re.findall(r'^  (\w\w): "([^"]*)",$', block, re.M)) == words.LISTS
    assert re.search(r'const COLLIDING =\s*"([^"]*)";', source).group(1) == words.COLLIDING
