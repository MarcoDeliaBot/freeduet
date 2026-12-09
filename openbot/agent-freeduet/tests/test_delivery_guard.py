"""The delivery guard (delivery_guard.py, D207): a builder's turn ends with a file offered, or says what is missing.
The rule first, then the segment through the fake CLI. The recorded case is Kai's turn of 27-28 November 2026: an
HTML game written into the reply, cut in the middle of the script, no file."""

import base64
import json

import pytest

from freeduet import delivery_guard as guard, segment
from freeduet.stream_json import StreamParser
from helpers import SETTLE_NEVER, post_run, run_body, standing, tool

TEAM = """\
agents:
  - id: gamedev
    system_prompt: You are Kai, the game and app developer.
  - id: chef
    system_prompt: You are Basil, the chef.
"""
KAI = standing("gamedev", "You are Kai, the game and app developer.")
BASIL = standing("chef", "You are Basil, the chef.")
OFFER = tool("offer_file", {"path": {"type": "string"}})
WRITE = tool("computer_write_file", {"path": {"type": "string"}, "content": {"type": "string"}})

LINES = "  var x = 1;\n" * 600  # about 7,800 characters of script
HALF_GAME = f"Here is the game, one file.\n\n```html\n<html><body><script>\n{LINES}"  # cut: the fence never closes
WHOLE_GAME = f"Here is the game.\n\n```html\n<html><body><script>\n{LINES}</script></body></html>\n```\n\nEnjoy."
SHORT_SNIPPET = "Run it like this:\n\n```sh\nbun test\n```"


def assertion(kind="person"):
    payload = base64.urlsafe_b64encode(json.dumps({"initiator": {"kind": kind}}).encode()).decode().rstrip("=")
    return f"{payload}.signature"


def ask(text="build me an Out Run game as one HTML file", member=KAI):
    return [member, {"id": "u1", "role": "user", "content": text}]


def body(messages, bot_id="gamedev", kind="person"):
    run = run_body(messages, bot_id=bot_id, tools=[OFFER, WRITE])
    run["forwardedProps"]["openbotRun"] = assertion(kind)
    return run


def texts(events):
    return ["".join(e["delta"] for e in events if e["type"] == "TEXT_MESSAGE_CONTENT" and e["messageId"] == mid)
            for mid in dict.fromkeys(e["messageId"] for e in events if e["type"] == "TEXT_MESSAGE_START")]


def runs(fake_cli):
    return len(list(fake_cli.dir.glob("run-*.json")))


def called(events):
    return [e["toolCallName"] for e in events if e["type"] == "TOOL_CALL_START"]


@pytest.fixture
def team(fake_cli, monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    fake_cli.agents_file.write_text(TEAM)
    return fake_cli


# ── the rule ─────────────────────────────────────────────────────────────────────────────────────


def test_a_half_script_is_cut_and_a_whole_one_is_pasted():
    assert guard.ends_in_open_block(HALF_GAME) and not guard.ends_in_open_block(WHOLE_GAME)
    assert guard.applies("gamedev", HALF_GAME, False, [], []) == guard.CUT
    assert guard.applies("gamedev", WHOLE_GAME, False, [], []) == guard.PASTED
    assert guard.applies("gamedev", "Short answer.", True, [], []) == guard.CUT  # the output limit said so


def test_a_short_block_a_plain_reply_and_other_members_are_left_alone():
    assert guard.applies("gamedev", SHORT_SNIPPET, False, [], []) is None
    assert guard.applies("gamedev", "I need to know the size of the screen.", False, [], []) is None
    assert guard.applies("chef", HALF_GAME, True, [], []) is None
    assert guard.applies(None, HALF_GAME, True, [], []) is None
    assert guard.applies("gamedev", "", True, [], []) is None


@pytest.mark.parametrize("member", ["gamedev", "webdev", "designer", "video"])
def test_the_four_builders(member):
    assert guard.applies(member, HALF_GAME, False, [], []) == guard.CUT


def call_message(name):
    return {"id": "a", "role": "assistant", "content": "", "toolCalls": [
        {"id": "c1", "type": "function", "function": {"name": name, "arguments": "{}"}}]}


@pytest.mark.parametrize("name", ["offer_file", "mcp__freeduet__offer_file", "computer_write_file"])
def test_a_file_made_or_offered_in_the_turn_is_a_delivery(name):
    messages = [*ask(), call_message(name)]
    assert guard.applies("gamedev", WHOLE_GAME, False, messages, []) is None
    assert guard.applies("gamedev", WHOLE_GAME, False, ask(), [call_message(name)]) is None


def test_a_file_offered_before_the_persons_message_does_not_count():
    messages = [call_message("offer_file"), *ask()]
    assert guard.applies("gamedev", WHOLE_GAME, False, messages, []) == guard.PASTED


def test_the_stream_reads_the_output_limit():
    def feed(*events):
        parser = StreamParser()
        for event in events:
            parser.feed(json.dumps(event))
        return parser

    start = {"type": "stream_event", "event": {"type": "message_start", "message": {"id": "m1"}}}

    def delta(reason):
        return {"type": "stream_event", "event": {"type": "message_delta", "delta": {"stop_reason": reason}, "usage": {"output_tokens": 9}}}

    assert feed(start, delta("max_tokens")).cut_off
    assert not feed(start, delta("end_turn")).cut_off
    assert not feed(start, delta("max_tokens"), start, delta("end_turn")).cut_off  # the last message counts
    assert feed({"type": "result", "result": "x", "is_error": False, "stop_reason": "max_tokens"}).cut_off
    assert not feed({"type": "result", "result": "x", "is_error": False}).cut_off


def test_the_fixed_report_is_a_six_line_report_and_closes_an_open_fence():
    from freeduet import report
    text, separator = guard.fixed_report(guard.CUT, HALF_GAME, HALF_GAME)
    assert separator == "\n```\n\n" and guard.fixed_report(guard.PASTED, WHOLE_GAME, WHOLE_GAME)[1] == "\n\n"
    parsed = report.parse_report(text)
    assert parsed is not None and parsed.outcome == "failed"
    assert "cut by the output limit" in text and "nothing is delivered" in text
    assert "not a file" in guard.fixed_report(guard.PASTED, WHOLE_GAME, WHOLE_GAME)[0]


def test_the_switch():
    assert guard.enabled({}) and not guard.enabled({"FREEDUET_DELIVERY_GUARD": "off"})


# ── the segment ──────────────────────────────────────────────────────────────────────────────────


def test_kais_half_script_is_asked_again_and_ends_with_the_report_when_no_file_comes(client, team):
    """The recorded case. On main: one run, and the reply that is half a script is the whole answer."""
    team.plan([{"text": HALF_GAME}], [{"text": "Sorry, I will try again later."}])
    events, _ = post_run(client, body(ask()))

    assert runs(team) == 2
    second = team.run(1)["prompt"]
    assert "cut off where the output limit stopped it" in second and "offer_file" in second
    last = texts(events)[-1]
    assert "- Outcome: failed" in last and "nothing is delivered" in last
    assert last.index("- Outcome: failed") > last.index("Sorry, I will try again later.")
    assert called(events) == []


def test_a_half_script_with_no_second_answer_gets_the_report_after_a_closed_fence(client, team):
    team.plan([{"text": HALF_GAME}], [{"result": {"is_error": False, "result": ""}}])
    events, _ = post_run(client, body(ask()))
    last = texts(events)[-1]
    assert "- Outcome: failed" in last and last.count("```") % 2 == 0  # the report is never inside an open fence


def test_a_script_pasted_whole_is_also_not_a_delivery(client, team):
    team.plan([{"text": WHOLE_GAME}], [{"text": "I cannot write files now."}])
    events, _ = post_run(client, body(ask()))
    assert runs(team) == 2
    assert "holds a long block of code and no file" in team.run(1)["prompt"]
    assert "the code is only text in the reply" in texts(events)[-1]


def test_when_the_second_turn_writes_and_offers_the_file_there_is_no_report(client, team):
    team.plan(
        [{"text": HALF_GAME}],
        [{"tool": {"name": "offer_file", "input": {"path": "out/out-run.html"}}, "text": "Writing the file."}],
    )
    events, _ = post_run(client, body(ask()))
    assert runs(team) == 2
    assert called(events) == ["offer_file"]  # still under OpenBot's own gate: the call is handed over, not run here
    assert not any("- Outcome: failed" in text for text in texts(events))


def test_a_turn_that_offered_a_file_passes_unchanged(client, team):
    team.plan([{"tool": {"name": "offer_file", "input": {"path": "out/a.html"}}, "text": "Here it is."}])
    events, _ = post_run(client, body(ask()))
    assert runs(team) == 1 and called(events) == ["offer_file"]
    assert not any("Outcome: failed" in text for text in texts(events))


def test_a_short_answer_with_a_short_block_passes_unchanged(client, team):
    team.plan([{"text": SHORT_SNIPPET}])
    events, _ = post_run(client, body(ask("how do I run the tests?")))
    assert runs(team) == 1
    assert texts(events)[-1].startswith(SHORT_SNIPPET) and "Outcome: failed" not in texts(events)[-1]


def test_the_output_limit_alone_is_asked_again(client, team):
    team.plan(
        [{"text": "The plan is: one file with"}, {"result": {"is_error": False, "result": "The plan is: one file with", "stop_reason": "max_tokens"}}],
        [{"text": "Never mind, again"}, {"result": {"is_error": False, "result": "Never mind, again", "stop_reason": "max_tokens"}}],
    )
    events, _ = post_run(client, body(ask()))
    assert runs(team) == 2
    assert "- Outcome: failed" in texts(events)[-1] and "cut by the output limit" in texts(events)[-1]


def test_another_member_is_never_touched(client, team):
    team.plan([{"text": HALF_GAME}])
    events, _ = post_run(client, body(ask("a recipe", BASIL), bot_id="chef"))
    assert runs(team) == 1 and "Outcome: failed" not in texts(events)[-1]


def test_a_hand_off_turn_gets_it_too(client, team):
    """Kai's answer to Iris is a hop: no person's live turn, and the guard still applies."""
    team.plan([{"text": HALF_GAME}], [{"text": "No file."}])
    events, _ = post_run(client, body(ask(), kind="handoff"))
    assert runs(team) == 2 and "- Outcome: failed" in texts(events)[-1]


def test_the_switch_turns_it_off(client, team, monkeypatch):
    monkeypatch.setenv("FREEDUET_DELIVERY_GUARD", "off")
    team.plan([{"text": HALF_GAME}])
    events, _ = post_run(client, body(ask()))
    assert runs(team) == 1 and "Outcome: failed" not in texts(events)[-1]


def test_a_guard_that_raises_never_breaks_the_turn(client, team, monkeypatch):
    def boom(*args):
        raise RuntimeError("boom")

    monkeypatch.setattr(guard, "applies", boom)
    team.plan([{"text": HALF_GAME}])
    events, _ = post_run(client, body(ask()))
    assert events[-1]["type"] == "RUN_FINISHED" and runs(team) == 1


def test_a_cut_answer_that_the_second_turn_finishes_in_words_is_left_as_it_is(client, team):
    team.plan(
        [{"text": "The plan is: one file with"}, {"result": {"is_error": False, "result": "The plan is: one file with", "stop_reason": "max_tokens"}}],
        [{"text": "one page, one script and one style sheet. Shall I start?"}],
    )
    events, _ = post_run(client, body(ask()))
    assert runs(team) == 2 and "Outcome: failed" not in texts(events)[-1]


def test_a_second_turn_cut_again_gets_its_fence_closed_before_the_report(client, team):
    team.plan([{"text": HALF_GAME}], [{"text": HALF_GAME}])
    events, _ = post_run(client, body(ask()))
    last = texts(events)[-1]
    assert runs(team) == 2 and "\n```\n\n- Outcome: failed" in last and last.count("```") % 2 == 0


# ── the third trigger (D318): a file made in out/ and never offered ──────────────────────────────

CAM = standing("video", "You are Cam, the video maker.")
RENDER = "rsvg-convert -w 1080 s.svg -o out/f1.png && ffmpeg -y -framerate 30 -i out/f%d.png -pix_fmt yuv420p out/reel.mp4"
TEAM_CAM = TEAM + "  - id: video\n    system_prompt: You are Cam, the video maker.\n"


def command_call(command, name="computer_run_command"):
    arguments = json.dumps({"command": command} if name == "computer_run_command" else {"path": command, "contents": "x"})
    return {"id": "a", "role": "assistant", "content": "", "toolCalls": [
        {"id": "c1", "type": "function", "function": {"name": name, "arguments": arguments}}]}


def test_a_render_into_out_with_no_offer_is_asked_again_and_a_read_is_not():
    ask_cam = [CAM, {"id": "u1", "role": "user", "content": "make a reel"}]
    for member in ("video", "gamedev", "webdev", "designer"):
        assert guard.applies(member, "Reel done.", False, [*ask_cam, command_call(RENDER)], []) == guard.UNOFFERED
    assert guard.applies("video", "Reel done.", False, ask_cam, [command_call("mcp__freeduet__computer_run_command".removeprefix("mcp__freeduet__") and RENDER)]) == guard.UNOFFERED
    assert guard.applies("video", "Done.", False, [*ask_cam, command_call("out/page.html", "computer_write_file")], []) == guard.UNOFFERED
    assert guard.applies("chef", "Done.", False, [*ask_cam, command_call(RENDER)], []) is None  # not a builder
    for command in ("ffprobe -v error out/reel.mp4", "ls out/*.mp4", "ffmpeg -i out/reel.mp4 -f null -", "cat out/a.svg",
                    "ffmpeg -i in.mp4 /tmp/x.mp4", "ffmpeg -i in.mp4 out/../x.mp4", "echo hi > notes.txt"):
        assert guard.applies("video", "Checked.", False, [*ask_cam, command_call(command)], []) is None, command
    assert guard.applies("video", "Done.", False, [*ask_cam, command_call("echo hi > out/a.txt")], []) == guard.UNOFFERED
    assert guard.applies("video", "Done.", False, [*ask_cam, command_call("a.py", "computer_write_file")], []) is None
    # a render BEFORE the message that asked does not count
    assert guard.applies("video", "Done.", False, [command_call(RENDER), *ask_cam], []) is None


def test_an_offer_or_a_stated_reason_ends_the_third_trigger():
    ask_cam = [CAM, {"id": "u1", "role": "user", "content": "make a reel"}]
    rendered = [*ask_cam, command_call(RENDER)]
    assert guard.applies("video", "Done.", False, [*rendered, call_message("offer_file")], []) is None
    for reply in ("I did not offer it: the file is over 100 MB.", "offer_file refused it, too large.", "Non l'ho offerto: troppo grande."):
        assert guard.applies("video", reply, False, rendered, []) is None, reply
    assert "offer_file" in guard.reminder(guard.UNOFFERED) and "one line" in guard.reminder(guard.UNOFFERED)


def cam_body(messages):
    run = run_body(messages, bot_id="video", tools=[OFFER, WRITE, tool("computer_run_command", {"command": {"type": "string"}})])
    run["forwardedProps"]["openbotRun"] = assertion()
    return run


@pytest.fixture
def cam_team(fake_cli, monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    fake_cli.agents_file.write_text(TEAM_CAM)
    return fake_cli


def rendered_turn():
    return [CAM, {"id": "u1", "role": "user", "content": "make the reel"}, command_call(RENDER),
            {"id": "r1", "role": "tool", "toolCallId": "c1", "content": "ok"}]


def test_cams_render_with_a_short_reply_is_asked_once_to_offer_the_file(client, cam_team):
    """The live case of 10 December 2026. On main: one run, the hop ends 'done' with no file card."""
    cam_team.plan([{"text": "Reel rendered, 15 s."}], [{"tool": {"name": "offer_file", "input": {"path": "out/reel.mp4"}}, "text": "Offered."}])
    events, _ = post_run(client, cam_body(rendered_turn()))
    assert runs(cam_team) == 2
    assert "offer_file" in cam_team.run(1)["prompt"] and "did not offer it" in cam_team.run(1)["prompt"]
    assert called(events) == ["offer_file"]
    assert not any("- Outcome: failed" in text for text in texts(events))


def test_when_the_second_turn_still_offers_nothing_the_reply_stands_and_it_is_asked_only_once(client, cam_team):
    cam_team.plan([{"text": "Reel rendered, 15 s."}], [{"text": "Fine, it is in out/reel.mp4."}])
    events, _ = post_run(client, cam_body(rendered_turn()))
    assert runs(cam_team) == 2
    assert not any("nothing is delivered" in text for text in texts(events))  # a file was made: no false report


def test_a_turn_that_says_why_it_did_not_offer_is_not_asked_again(client, cam_team):
    cam_team.plan([{"text": "Rendered. I did not offer it: the file is over 100 MB."}])
    post_run(client, cam_body(rendered_turn()))
    assert runs(cam_team) == 1
