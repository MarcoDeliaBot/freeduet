"""D475: a member reads a skill it holds without the person typing "/". The server sends the member's package skills
(server/tests/freeduet-package-skills.test.ts); the prompt gets a line for each and `read_skill` gives one body."""

import asyncio
import dataclasses

import pytest

import test_cannot_guard as cannot
from freeduet import segment, skills
from freeduet.agui import parse_run_input
from freeduet.members import Member
from helpers import post_run, run_body, standing, tool, types
from test_cannot_guard import team  # noqa: F401 - the fixture

NAME = "mcp__freeduet__read_skill"
CHEF = standing("chef", "You are the chef of the test team.")
BODY = "Score each hook by five yes or no rules. XRULES"
SENT = [
    {"slug": "hook-and-title-check", "title": "Hook and title check", "summary": "Write five hooks and score them.", "instructions": BODY},
    {"slug": "game-loop", "title": "Game loop", "summary": "Build a game in passes.", "instructions": "Name the level. XLOOP"},
]


@pytest.fixture(autouse=True)
def forget():
    skills._read.clear()


def body(messages=None, *, value=SENT, tools=(), run_id="run-1"):
    given = run_body([CHEF, *(messages or [{"id": "u1", "role": "user", "content": "Check my hooks."}])],
                     bot_id="chef", tools=tools, run_id=run_id)
    given["forwardedProps"][skills.PROP] = value
    return given


def turn(client, fake_cli, *plan, index=0, **more):
    fake_cli.plan(*[[{"text": "Ok."}]] * index, list(plan) or [{"text": "Ok."}])
    events, _ = post_run(client, body(**more))
    return events, fake_cli.run(index)


def system_of(run):
    argv = run["argv"]
    return argv[argv.index("--append-system-prompt") + 1]


def read(name):
    return {"tool": {"name": "read_skill", "input": {"name": name}}}


def listed(run):
    return {entry["name"] for entry in run.get("tools", [])}


def test_a_plain_message_lists_the_skills_and_offers_read_skill(client, fake_cli):
    _, run = turn(client, fake_cli)
    assert "- hook-and-title-check: Write five hooks and score them." in system_of(run)
    assert "- game-loop: Build a game in passes." in system_of(run) and NAME in system_of(run)
    assert "XRULES" not in system_of(run) + run["prompt"]  # the body is loaded only when it is used
    assert "read_skill" in listed(run)


def test_read_skill_gives_the_body_inside_the_service(client, fake_cli):
    events, run = turn(client, fake_cli, read("/hook-and-title-check"), {"text": "Kept two."})
    reply = run["results"][0]
    assert BODY in reply["text"] and not reply["isError"]
    assert types(events)[-1] == "RUN_FINISHED" and "TOOL_CALL_START" not in types(events)


def test_a_name_that_is_not_held_is_refused(client, fake_cli):
    _, run = turn(client, fake_cli, read("reel-study"), {"text": "No."})
    assert run["results"][0]["isError"] and "XRULES" not in run["results"][0]["text"]


def test_a_later_segment_of_the_turn_has_the_text_and_the_next_turn_does_not(client, fake_cli):
    turn(client, fake_cli, read("game-loop"), {"text": "Ok."})
    asked = {"id": "u1", "role": "user", "content": "Check my hooks."}
    later = [asked, {"id": "a", "role": "assistant", "toolCalls": [
        {"id": "c1", "type": "function", "function": {"name": "computer_snapshot", "arguments": "{}"}}]},
        {"id": "t", "role": "tool", "toolCallId": "c1", "content": "a page"}]
    _, run = turn(client, fake_cli, index=1, messages=later, run_id="run-2")
    assert "XLOOP" in system_of(run) and "XRULES" not in system_of(run)
    _, run = turn(client, fake_cli, index=2, messages=[*later, {"id": "u2", "role": "user", "content": "Thanks."}], run_id="run-3")
    assert "XLOOP" not in system_of(run) and "- game-loop:" in system_of(run)


def test_a_skill_no_longer_held_is_not_carried_on(client, fake_cli):
    turn(client, fake_cli, read("game-loop"), {"text": "Ok."})
    _, run = turn(client, fake_cli, index=1, value=SENT[:1], run_id="run-2")
    assert "XLOOP" not in system_of(run)


def test_no_list_means_no_tool_and_no_note(client, fake_cli):
    _, run = turn(client, fake_cli, value=None)
    assert "Your skills." not in system_of(run) and "read_skill" not in listed(run)


def test_a_deployment_tool_of_the_same_name_wins(client, fake_cli):
    _, run = turn(client, fake_cli, tools=[tool("read_skill")])
    assert "Your skills." not in system_of(run)


def test_a_read_is_not_work_that_asks_for_a_report(client, fake_cli):
    # A message that ends with a question and a turn with no tool call asks for no report (report_guard.turn_did_work).
    fake_cli.followups([{"text": "Outcome: done"}])
    asked = [{"id": "u1", "role": "user", "content": "Which level is best?"}]
    turn(client, fake_cli, read("game-loop"), {"text": "Arcade."}, messages=asked)
    assert fake_cli.followup_count() == 0


def test_reads_are_limited_in_one_run():
    reader = skills.Skills(parse_run_input(body()), "chef")
    for _ in range(skills.MAX_CALLS):
        assert not reader.call("read_skill", {"name": "game-loop"}).is_error
    assert reader.call("read_skill", {"name": "game-loop"}).is_error and not reader.spent


@pytest.mark.parametrize("light,metered", [(True, False), (False, True)], ids=["light turn", "paid engine"])
def test_the_light_turn_and_a_paid_engine_get_neither(light, metered):
    run = parse_run_input(body())
    assert skills.for_turn(run, "chef", set(), light=light, metered=metered) is None
    assert skills.for_turn(run, "chef", set(), light=False, metered=False) is not None


def test_a_bad_entry_is_left_out():
    bad = [None, {"slug": "../x", "title": "", "summary": "", "instructions": "a"}, {"slug": "a"}, SENT[0], SENT[0]]
    assert [s.slug for s in skills.from_props(bad)] == ["hook-and-title-check"]


def test_the_list_stays_under_the_cap_however_many_skills():
    many = tuple(skills.Skill(f"skill-number-{n}", "T", "A long description of what it is for " * 5, "b") for n in range(80))
    text = skills.catalogue(many)
    assert len(text) <= skills.CATALOGUE_CHARS and text.count("\n- ") == 80 and "..." in text
    names_only = skills.catalogue(many, room=100)
    assert names_only.endswith("- skill-number-79")


def test_an_engine_too_small_for_the_list_goes_on_without_it(client, fake_cli, monkeypatch):
    from freeduet import transcript

    real = transcript.render

    def render(*args, **kwargs):
        if "read_skill" in kwargs.get("served", ()):
            raise transcript.ContextTooSmall(10, 1)
        return real(*args, **kwargs)

    monkeypatch.setattr(transcript, "render", render)
    events, run = turn(client, fake_cli)
    assert types(events)[-1] == "RUN_FINISHED" and "Your skills." not in system_of(run) and "read_skill" not in listed(run)
    assert skills.NO_READ in system_of(run)


def test_a_text_read_again_counts_as_the_newest(client, fake_cli):
    many = [{"slug": name, "title": name, "summary": name, "instructions": f"X{name.upper()}"} for name in "abcd"]
    turn(client, fake_cli, read("a"), read("b"), read("c"), read("a"), read("d"), {"text": "Ok."}, value=many)
    _, run = turn(client, fake_cli, index=1, value=many, run_id="run-2")
    system = system_of(run)
    assert "XA" in system and "XC" in system and "XD" in system and "XB" not in system


def test_a_text_read_is_dropped_when_it_would_push_history_out(client, fake_cli, monkeypatch):
    from freeduet import transcript

    real = transcript.render

    def render(*args, **kwargs):
        rendered = real(*args, **kwargs)
        if "XLOOP" in rendered.system:
            rendered = dataclasses.replace(rendered, left_out=rendered.left_out + 1)
        return rendered

    turn(client, fake_cli, read("game-loop"), {"text": "Ok."})
    monkeypatch.setattr(transcript, "render", render)
    _, run = turn(client, fake_cli, index=1, run_id="run-2")
    assert "XLOOP" not in system_of(run) and "- game-loop:" in system_of(run)


def test_the_second_turn_of_a_guard_has_the_texts_already_read(client, team):
    team.plan([read("game-loop"), {"text": cannot.ENGLISH}], cannot.HAND_OVER)
    given = cannot.body(cannot.ask())
    given["forwardedProps"][skills.PROP] = SENT
    post_run(client, given)
    assert "XLOOP" not in system_of(team.run(0))
    assert "XLOOP" in system_of(team.run(1))


def in_segment(fake_cli, *, value=SENT, **how):
    fake_cli.plan([{"text": "Ok."}])
    run = parse_run_input(body(value=value))
    member = Member("chef", "You are the chef of the test team.")

    async def go():
        return [event async for event in segment.run_segment(run, member, **how)]

    assert types(asyncio.run(go()))[-1] == "RUN_FINISHED"
    return fake_cli.run(0)


@pytest.mark.parametrize("how", [{"light": True}, {"metered": True}], ids=["light turn", "paid engine"])
def test_a_turn_without_read_skill_is_told_not_to_claim_one(fake_cli, how):
    run = in_segment(fake_cli, **how)
    assert system_of(run).count(skills.NO_READ) == 1
    assert "Your skills." not in system_of(run) and "read_skill" not in listed(run)


@pytest.mark.parametrize("how", [{"light": True}, {"metered": True}, {}], ids=["light turn", "paid engine", "plain"])
def test_a_member_with_no_skills_is_told_nothing_about_them(fake_cli, how):
    assert skills.NO_READ not in system_of(in_segment(fake_cli, value=None, **how))


def test_a_turn_with_read_skill_does_not_get_that_sentence(fake_cli):
    assert skills.NO_READ not in system_of(in_segment(fake_cli))
