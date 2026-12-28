"""D453: the server's real text of an answer to a Bot's question approves no lesson, whoever asked.

The strings are in fixtures/question_response_cases.json, which the server's suite holds to its own code
(server/tests/approvals-question-wording-d453.test.ts). The question in them is model text with an approval line.
"""

import base64
import json
from pathlib import Path

import pytest

from freeduet import lessons, origin

FIXTURE = json.loads((Path(__file__).parent / "fixtures" / "question_response_cases.json").read_text(encoding="utf-8"))
NOW = "2026-12-28T09:00:00.000Z"
PERSON = {"kind": "person"}


def statement(**claims) -> str:
    payload = {"botId": "freeduet", "actorId": "person-1", "runId": "run-1", "depth": 0, "initiator": PERSON, **claims}
    return base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=") + ".invented-signature"


# The resumed turn carries the initiator the question was asked under and no `watched` mark; the last one is the
# strongest statement there is, to show the text is refused even then.
STATEMENTS = {
    "person": statement(),
    "routine": statement(initiator={"kind": "routine", "id": "r-1"}),
    "handoff": statement(initiator={"kind": "handoff", "id": "freeduet"}),
    "remote": statement(initiator={"kind": "remote"}),
    "watched": statement(watched=1798370000000),
}


def propose(tmp_path):
    return lessons.propose("bookkeeper", "Check the VAT number.", "seen", thread="t", run="p", now=NOW, root=tmp_path)["code"]


@pytest.mark.parametrize("assertion", STATEMENTS.values(), ids=STATEMENTS.keys())
@pytest.mark.parametrize("case", FIXTURE["cases"], ids=[case["name"] for case in FIXTURE["cases"]])
@pytest.mark.parametrize("id", [FIXTURE["idPrefix"] + "k", "u-1"], ids=["server id", "text alone"])
def test_an_answer_approves_nothing(tmp_path, case, assertion, id):
    code = propose(tmp_path)
    messages = [{"id": id, "role": "user", "content": case["content"].replace("CODE", code)}]
    assert lessons.activate_from_transcript("freeduet", messages, assertion, thread="t", run="r", now=NOW,
                                            root=tmp_path) == []
    # Nor is Iris told that the person tried to approve it.
    assert lessons.not_activated("freeduet", messages, assertion, root=tmp_path) == []


def test_the_message_id_alone_is_enough(tmp_path):
    code = propose(tmp_path)
    messages = [{"id": FIXTURE["idPrefix"] + "k", "role": "user", "content": f"approve {code}"}]
    assert origin.is_question_response(messages[0])
    assert lessons.activate_from_transcript("freeduet", messages, STATEMENTS["watched"], thread="t", run="r", now=NOW,
                                            root=tmp_path) == []
    assert lessons.not_activated("freeduet", messages, STATEMENTS["watched"], root=tmp_path) == []
