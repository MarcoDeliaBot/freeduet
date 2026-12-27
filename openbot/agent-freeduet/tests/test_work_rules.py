"""D436: the working rules every member gets, whatever its prompt says."""

from pathlib import Path

import pytest

from freeduet import members, transcript

AGENTS = Path(__file__).parents[2] / "examples" / "freeduet" / "agents.yaml"
ASK = [{"role": "user", "id": "u1", "content": "Do it."}]
IDS = sorted(members.load_prompts(AGENTS))


@pytest.mark.parametrize("light", [False, True])
@pytest.mark.parametrize("bot_id", IDS)
def test_every_member_is_given_the_working_rules_once(bot_id, light):
    system = transcript.render(members.resolve_member(bot_id, ASK, AGENTS), ASK, [], light=light).system
    assert system.count(transcript.WORK_RULES) == 1


def test_a_member_of_the_persons_own_is_given_them_too_and_its_lessons_come_after():
    row = {"role": "system", "id": "standing-role:mine", "content": "You are Ugo, an imported member."}
    system = transcript.render(members.Member("mine", row["content"]), [row, *ASK], [], lessons=["Be short."]).system
    assert system.index(row["content"]) < system.index(transcript.WORK_RULES) < system.index("Be short.")


def test_the_rules_say_each_of_the_three_things():
    rules = transcript.WORK_RULES
    assert "look at the real result, not only that a call ran; name what you saw, or say what you did not check" in rules
    assert "After at most three failed tries at the same step, stop and report each try, what it gave and what you need" in rules
    assert "never retry what was refused, and check an action that may have happened before you try it again" in rules
    assert "On a screen, check that your last action had its effect before the next one." in rules
