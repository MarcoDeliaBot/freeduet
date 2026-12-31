"""D479: deleting a conversation for good removes what this service keeps by thread."""

from __future__ import annotations

import json

from freeduet import checkpoints, eval_trace, forget, team_log
from helpers import MANAGED_TOKEN, SERVER_KEY

GONE, KEPT = "thread-gone", "thread-kept"
MARK = "marker7f3a"


def _rows(path, key):
    return json.loads(path.read_text(encoding="utf-8"))[key]


def _write(path, body):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(body), encoding="utf-8")


def _state(objective):
    return {"objective": objective, **{key: [] for key in checkpoints.LIST_FIELDS}}


def _seed(root):
    state = _state(f"find {MARK}")
    checkpoints.save_checkpoint(root, GONE, "bookkeeper", "complete", state)
    checkpoints.save_checkpoint(root, KEPT, "bookkeeper", "complete", _state("other work"))
    for name in (team_log.LOG_NAME, team_log.ROTATED_NAME, eval_trace.FILE_NAME, eval_trace.ROTATED_NAME):
        (root / name).write_text(
            json.dumps({"thread": GONE, "summary": MARK}) + "\n"
            + f'{{"thread": "{GONE}", "summary": "{MARK}\n'  # a torn line
            + json.dumps({"thread": KEPT, "summary": "other"}) + "\n",
            encoding="utf-8",
        )
    _write(root / "mistakes" / "bookkeeper.json", {"member": "bookkeeper", "mistakes": [
        {"id": "M-1", "thread": GONE, "what": MARK, "correction": MARK},
        {"id": "M-2", "thread": KEPT, "what": "other", "correction": "other"},
    ]})
    note = {"id": "M-1", "day": "2026-12-30", "sentence": MARK}
    _write(root / "lessons" / "bookkeeper.json", {"member": "bookkeeper", "lessons": [
        {"code": "L-AAAA", "status": "pending", "lesson": MARK, "evidence": MARK, "proposed_in": {"thread": GONE}},
        {"code": "L-BBBB", "status": "removed", "lesson": MARK, "evidence": MARK, "proposed_in": {"thread": GONE}},
        {"code": "L-CCCC", "status": "pending", "lesson": "other", "evidence_notes": [note], "proposed_in": {"thread": KEPT}},
        {"code": "L-DDDD", "status": "active", "lesson": "approved " + MARK, "evidence_notes": [note], "proposed_in": {"thread": GONE}},
    ]})


def _holding(root):
    return sorted(
        str(path.relative_to(root))
        for path in root.rglob("*")
        if path.is_file() and (MARK in path.read_text(encoding="utf-8", errors="replace"))
    )


def test_the_words_stay_only_in_a_lesson_in_effect(tmp_path):
    root = tmp_path.resolve()
    _seed(root)
    assert len(_holding(root)) >= 7

    assert forget.forget([GONE], root) is True

    assert _holding(root) == ["lessons/bookkeeper.json"]
    assert [row["code"] for row in _rows(root / "lessons" / "bookkeeper.json", "lessons")] == ["L-CCCC", "L-DDDD"]
    pending, active = _rows(root / "lessons" / "bookkeeper.json", "lessons")
    assert pending["evidence_notes"] == [] and MARK in active["lesson"]
    assert [row["id"] for row in _rows(root / "mistakes" / "bookkeeper.json", "mistakes")] == ["M-2"]
    assert not (root / "handoff" / "bookkeeper" / GONE).exists()
    assert (root / "handoff" / "bookkeeper" / KEPT / "HANDOFF.md").exists()
    for name in (team_log.LOG_NAME, eval_trace.FILE_NAME):
        assert (root / name).read_text(encoding="utf-8") == json.dumps({"thread": KEPT, "summary": "other"}) + "\n"
    assert forget.forget([GONE], root) is True  # again is the same


def test_a_store_that_cannot_be_cleared_is_not_reported_as_removed(tmp_path):
    root = tmp_path.resolve()
    _seed(root)
    (root / "mistakes" / "bookkeeper.json").write_text("{ torn " + MARK, encoding="utf-8")

    assert forget.forget([GONE], root) is False
    assert not (root / "handoff" / "bookkeeper" / GONE).exists()  # the others still went


def test_an_id_that_is_a_path_touches_nothing(tmp_path):
    root = tmp_path.resolve()
    _seed(root)

    assert forget.forget(["..", "../..", "", "a/b"], root) is True
    assert (root / "handoff" / "bookkeeper" / GONE).exists()


def test_the_route_needs_the_server_token_and_key_and_removes(client, fake_cli):
    _seed(fake_cli.data_dir.resolve())
    body = {"threads": [GONE]}
    token = {"x-openbot-agent-token": MANAGED_TOKEN}
    assert client.post("/conversations/forget", json=body, headers={"x-openbot-agent-token": "wrong"}).status_code == 401
    assert client.post("/conversations/forget", json=body, headers={**token, "x-freeduet-learning-key": ""}).status_code == 401
    assert (fake_cli.data_dir / "handoff" / "bookkeeper" / GONE).exists()

    answer = client.post("/conversations/forget", json=body, headers={**token, "x-freeduet-learning-key": SERVER_KEY})
    assert answer.json() == {"removed": True}
    assert not (fake_cli.data_dir / "handoff" / "bookkeeper" / GONE).exists()
    assert client.post("/conversations/forget", json={"threads": "x"}, headers={**token, "x-freeduet-learning-key": SERVER_KEY}).status_code == 400
