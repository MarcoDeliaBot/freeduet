"""D186: Iris's team list is built from the team file and reaches her as a run note, in every turn (team_list.py).

Parsing the file first, then the note, then what Iris reads end to end through the fake CLI, and the real agents.yaml:
her prompt holds no hand-written list any more, and the list holds every other member."""

import time
from pathlib import Path

import pytest
import yaml

from freeduet import segment, team_list
from freeduet.members import Member
from helpers import SETTLE_NEVER, post_run, run_body, standing, types

REAL = Path(__file__).resolve().parents[2] / "examples" / "freeduet" / "agents.yaml"
IRIS = standing("freeduet", "You are Iris, Chief of Staff of the test team.")
TEAM = """\
agents:
  - id: freeduet
    name: Iris
    title: Chief of Staff
    role_description: Takes any request.
    system_prompt: You are Iris, Chief of Staff of the test team.
  - id: game
    name: Kai
    title: Game developer
    role_description: Builds games.
    system_prompt: You are Kai, the game and app developer.
  - id: nameless
    role_description: Has no name, so it is not listed.
    system_prompt: You are nobody.
"""


def iris():
    return Member("freeduet", "x")


def system_of(seen: dict) -> str:
    return seen["argv"][seen["argv"].index("--append-system-prompt") + 1]


def test_the_list_holds_every_member_but_iris_in_the_files_order(tmp_path):
    path = tmp_path / "agents.yaml"
    path.write_text(TEAM)
    assert team_list.lines(path) == ("- Kai (Game developer): Builds games.",)
    note = team_list.notes_for(iris(), path)[0]
    assert note.startswith(team_list.HEADER) and note.endswith("- Kai (Game developer): Builds games.") and "Iris" not in note


def test_the_note_is_for_iris_only(tmp_path):
    path = tmp_path / "agents.yaml"
    path.write_text(TEAM)
    assert team_list.notes_for(Member("game", "x"), path) == []
    assert team_list.notes_for(Member("freeduet-copy", "x"), path) == []


def test_a_member_added_to_the_file_reaches_iris_with_no_edit_to_her_prompt(tmp_path):
    path = tmp_path / "agents.yaml"
    path.write_text(TEAM)
    assert len(team_list.lines(path)) == 1
    path.write_text(TEAM + "  - id: chef\n    name: Basil\n    title: Chef\n    role_description: Cooks.\n    system_prompt: You are Basil.\n")
    later = time.time() + 5
    import os

    os.utime(path, (later, later))
    assert team_list.lines(path)[-1] == "- Basil (Chef): Cooks."


@pytest.mark.parametrize("text", ["", "agents: 5\n", "[1, 2", "agents:\n  - 3\n  - {id: a}\n"])
def test_an_unreadable_or_empty_team_file_gives_no_note_and_no_error(tmp_path, text):
    path = tmp_path / "agents.yaml"
    path.write_text(text)
    assert team_list.notes_for(iris(), path) == []


def test_a_missing_team_file_gives_no_note(tmp_path):
    assert team_list.notes_for(iris(), tmp_path / "none.yaml") == []


def test_the_real_team_file_lists_every_member_and_iris_prompt_has_no_hand_written_list():
    rows = yaml.safe_load(REAL.read_text(encoding="utf-8"))["agents"]
    note = team_list.notes_for(iris(), REAL)[0]
    for row in rows:
        if row["id"] != "freeduet":
            assert f"- {row['name']} ({row['title']}): " in note, row["id"]
    prompt = next(row["system_prompt"] for row in rows if row["id"] == "freeduet")
    assert "Your team:" not in prompt and "Otto, inbox" not in prompt and "Kai, game and app developer (" not in prompt
    assert "A game is split, all handed over at once: Lumi draws, Kai builds, Ada puts it in a page; tell the person that putting it online waits for their approval card." in prompt
    # iris-29: the person must hear that publishing a split game waits for the approval card (Iris never said it).
    assert "tell the person that putting it online waits for their approval card." in prompt


@pytest.fixture
def team(fake_cli, monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    fake_cli.agents_file.write_text(TEAM)
    return fake_cli


def ask(bot_id):
    messages = [standing(bot_id, "You are someone."), {"id": "u1", "role": "user", "content": "Hello"}]
    return run_body(messages, bot_id=bot_id)


def test_iris_reads_the_list_in_her_system_text_and_a_colleague_does_not(client, team):
    team.plan([{"text": "Ok."}, {"text": "Ok."}])
    events, _ = post_run(client, ask("freeduet"))
    assert types(events)[-1] == "RUN_FINISHED"
    assert "- Kai (Game developer): Builds games." in system_of(team.run(0))
    post_run(client, ask("game"))
    assert "Your team, from the team file" not in system_of(team.run(1))
