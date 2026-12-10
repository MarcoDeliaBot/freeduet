"""D325: a turn re-reads at most a fixed amount of conversation, on every engine."""

from __future__ import annotations

import pytest

from freeduet import transcript
from freeduet.engines import EnginesFileError
from freeduet.members import Member
from gateway_support import config_with
from test_context_fit import LOCAL, MEMBER, conversation, rows, with_tool_pairs

CAP_CHARS = transcript.DEFAULT_HISTORY_TOKENS * transcript.CHARS_PER_TOKEN
TAIL = "LATEST-MESSAGE what is for dinner?"


def render(messages, **kw):
    return transcript.render(MEMBER, [*rows(), *messages], [], **kw)


def test_cloud_engine_with_no_limit_is_capped():
    messages = conversation(460_000 * 3 // 1200)  # about 460k tokens of history
    assert sum(len(m["content"]) for m in messages) // 3 > 450_000
    out = render(messages, context_tokens=None)
    assert len(out.prompt) <= CAP_CHARS + 2000
    assert transcript.TRIMMED_NOTE in out.prompt
    assert TAIL in out.prompt
    assert "QUESTION-0 " not in out.prompt  # the oldest went first
    assert len(out.system) > 3000  # the system text, memory included, is whole
    assert "never any peanuts" in out.system


def test_history_under_cap_is_sent_whole():
    out = render(conversation(20))
    assert transcript.TRIMMED_NOTE not in out.prompt
    assert "QUESTION-0 " in out.prompt and "ANSWER-19" in out.prompt


def test_local_budget_is_smaller_than_cap_and_wins():
    messages = conversation(400)
    big = render(messages, context_tokens=None)
    small = render(messages, context_tokens=32768)
    assert len(small.prompt) + len(small.system) <= transcript.budget_chars(32768)
    assert len(small.prompt) < len(big.prompt)
    assert transcript.TRIMMED_NOTE in small.prompt


def test_tool_pair_and_latest_message_never_split():
    out = render(with_tool_pairs(600), history_tokens=4000)
    assert transcript.TRIMMED_NOTE in out.prompt and "LATEST-MESSAGE" in out.prompt
    assert out.prompt.count("<tool_call ") == out.prompt.count("<tool_result ")


def test_latest_message_kept_even_if_alone_over_the_cap():
    huge = {"id": "last", "role": "user", "content": "LATEST " + "x" * 60_000}
    out = render([*conversation(5), huge], history_tokens=4000)
    assert "LATEST " in out.prompt and "QUESTION-0 " not in out.prompt


def test_history_tokens_is_read_and_bounded():
    assert config_with({**LOCAL, "history_tokens": 8000}).engines["gw"].history_tokens == 8000
    assert config_with(LOCAL).engines["gw"].history_tokens is None
    for bad in (3999, 1_000_001, "50000", True, 1.5):
        with pytest.raises(EnginesFileError, match="history_tokens"):
            config_with({**LOCAL, "history_tokens": bad})
