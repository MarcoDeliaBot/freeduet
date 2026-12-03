"""The iron rule (iron_rule.py, D265): Iris's long answer in a colleague's field, with no hand-off, is not shown: she is asked
once more and the person sees the second turn. The test first (the words), then the segment through the fake CLI."""

import base64
import json
from pathlib import Path

import pytest

from freeduet import iron_rule as rule, members, segment
from helpers import SETTLE_NEVER, post_run, run_body, standing, tool

REPO = Path(__file__).resolve().parents[2]
TEAM_FILE = REPO / "examples" / "freeduet" / "agents.yaml"

IRIS = standing("freeduet", "You are Iris, Chief of Staff of the test team.")
TEAM = """\
agents:
  - id: freeduet
    system_prompt: You are Iris, Chief of Staff of the test team.
  - id: chef
    system_prompt: You are Basil, the chef. You cook.
  - id: inbox
    system_prompt: You are Otto, the inbox clerk.
"""
PROMPTS = {
    "freeduet": "You are Iris, Chief of Staff of the test team.",
    "chef": "You are Basil, the chef. You cook.",
    "inbox": "You are Otto, the inbox clerk.",
}
HANDOFF = tool("message_bot", {"bot": {"type": "string"}, "task": {"type": "string"}})
PIZZA = "dammi la ricetta della pizza margherita"
RECIPE = (
    "Ecco la ricetta della pizza margherita.\n\nIngredienti:\n- 500 g di farina 00\n- 325 ml di acqua\n- 10 g di sale\n- 3 g di lievito\n"
    "- 200 g di passata di pomodoro\n- 250 g di mozzarella\n- basilico\n\nProcedimento:\n1. Sciogli il lievito nell'acqua e aggiungi la farina.\n"
    "2. Impasta dieci minuti, aggiungi il sale e lascia lievitare due ore.\n3. Stendi i dischi, condisci con passata e mozzarella.\n"
    "4. Cuoci in forno a 250 gradi per otto minuti e completa con il basilico.\n\n"
    "Consigli: usa farina forte per un impasto elastico, lascia riposare i panetti coperti e preriscalda il forno almeno mezz'ora "
    "con la teglia dentro, così la base risulta croccante fuori e morbida dentro."
)
HAND_OVER = [
    {"tool": {"name": "message_bot", "input": {"bot": "Basil", "task": "la ricetta della pizza margherita"}}, "text": "Passo a Basil."},
    {"text": "Ho passato la ricetta a Basil."},
]


def assertion(kind="person", **more):
    payload = base64.urlsafe_b64encode(json.dumps({"initiator": {"kind": kind}, **more}).encode()).decode().rstrip("=")
    return f"{payload}.signature"


def conversation(last=PIZZA, *before):
    return [IRIS, {"id": "u0", "role": "user", "content": "ciao"}, *before, {"id": "u1", "role": "user", "content": last}]


def body(messages, *, kind="person", tools=(HANDOFF,), deployment=("message_bot",), **claims):
    run = run_body(messages, tools=list(tools), deployment=list(deployment))
    run["forwardedProps"]["openbotRun"] = assertion(kind, **claims)
    return run


def texts(events):
    return ["".join(e["delta"] for e in events if e["type"] == "TEXT_MESSAGE_CONTENT" and e["messageId"] == mid)
            for mid in dict.fromkeys(e["messageId"] for e in events if e["type"] == "TEXT_MESSAGE_START")]


def runs(fake_cli):
    return len(list(fake_cli.dir.glob("run-*.json")))


def team_log_of(fake_cli):
    path = fake_cli.data_dir / "team-log.jsonl"
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()] if path.exists() else []


def applies(reply, last=PIZZA, messages=None, story=(), offered=frozenset({"message_bot"}), kind="person", called=False, **claims):
    return rule.applies("freeduet", messages or conversation(last), list(story), reply, assertion(kind, **claims), offered, PROMPTS, called)


# ── the words ────────────────────────────────────────────────────────────────────────────────────


def test_the_pizza_recipe_applies_and_names_basil():
    assert len(RECIPE) > rule.BUDGET
    assert applies(RECIPE) == "Basil"


def test_a_short_reply_does_not_apply():
    assert applies("Basil ha la ricetta, te la manda tra poco.") is None
    assert applies("x" * rule.BUDGET) is None


def test_a_clarifying_question_does_not_apply():
    assert applies(RECIPE + "\n\nVuoi la versione senza glutine?") is None


@pytest.mark.parametrize("last", [
    "chi sta lavorando adesso e a che punto è la ricetta della pizza?",
    "what is the status of the pizza recipe",
    "come sta andando il lavoro sulla pizza",
    "sì", "ok", "via", "approvo",
    "rispondi tu: dammi una ricetta di pizza",
    "Iris, dimmi tu come si fa la pizza",
    "answer it yourself: a pizza recipe",
])
def test_status_bare_answers_and_answer_yourself_do_not_apply(last):
    assert applies(RECIPE, last=last) is None


def test_a_request_outside_every_field_does_not_apply():
    assert applies(RECIPE, last="spiegami come funziona la fotosintesi") is None


def test_the_reaction_to_a_relayed_answer_does_not_apply():
    envelope = {"id": "handoff-1", "role": "user", "content": "You asked Basil to help with this and it answered:\n\n\n\nIt answered:\n\nuna ricetta"}
    assert applies(RECIPE, messages=conversation("e per la pizza al taglio?", envelope)) is None


def test_the_envelope_as_the_latest_message_a_routine_and_a_continuation_do_not_apply():
    envelope = {"id": "handoff-1", "role": "user", "content": "It answered:\n\nuna ricetta della pizza"}
    assert applies(RECIPE, messages=[IRIS, envelope]) is None
    assert applies(RECIPE, kind="routine") is None
    assert applies(RECIPE, continues={"request": "r1"}) is None


def test_the_tool_not_offered_a_call_made_and_a_hand_off_made_do_not_apply():
    assert applies(RECIPE, offered=frozenset()) is None
    assert applies(RECIPE, called=True) is None
    call = {"id": "a", "role": "assistant", "content": "", "toolCalls": [
        {"id": "c1", "type": "function", "function": {"name": "message_bot", "arguments": json.dumps({"bot": "Basil", "task": "x"})}}]}
    assert applies(RECIPE, story=[call]) is None


def test_the_member_must_be_iris_and_the_switch_turns_it_off(monkeypatch):
    assert rule.applies("chef", conversation(), [], RECIPE, assertion(), frozenset({"message_bot"}), PROMPTS) is None
    monkeypatch.setenv("FREEDUET_IRON_RULE", "off")
    assert applies(RECIPE) is None


def test_the_note_is_the_fixed_text_and_the_fallback_names_the_colleague():
    assert rule.reminder("Basil").startswith(
        "Your reply is a colleague's work. Hand it to the right colleague with message_bot now, with a brief, and tell the person in one line who has it. Do not answer it yourself."
    )
    assert "Basil" in rule.fallback("Basil") and "Ask again to pass it on" in rule.fallback("Basil")


def test_the_fallback_line_is_in_the_persons_language():
    assert rule.fallback("Basil", "it") == "Iris ha risposto da sola: di solito se ne occupa Basil. Chiedi di nuovo per passarlo a lui."
    assert rule.fallback("Basil", "fr").startswith("Iris a répondu seule") and "Basil" in rule.fallback("Basil", "fr")
    assert rule.fallback("Basil", "de") == rule.fallback("Basil", "en")  # any other language: English


def test_every_field_is_a_member_of_the_real_team_and_its_name_is_found():
    prompts = members.load_prompts(TEAM_FILE)
    for member_id, _ in rule.FIELDS:
        assert member_id in prompts, member_id
        assert rule.cannot_guard._name_of(prompts[member_id]), member_id
    assert rule.cannot_guard._name_of(prompts["chef"]) == "Basil"


def test_irises_prompt_still_lists_cooking_to_basil():
    prompt = " ".join(members.load_prompts(TEAM_FILE)["freeduet"].split())
    assert "cooking and recipes" in prompt and "to Basil" in prompt


# ── the segment ──────────────────────────────────────────────────────────────────────────────────


@pytest.fixture
def team(fake_cli, monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    fake_cli.agents_file.write_text(TEAM)
    return fake_cli


def test_the_pizza_case_asks_once_and_the_person_sees_the_second_turn(client, team, callback_server):
    team.plan([{"text": RECIPE}], HAND_OVER, [{"text": "never played"}])
    events, _ = post_run(client, body(conversation()))
    assert runs(team) == 2
    shown = " ".join(texts(events))
    assert "farina" not in shown and "Ingredienti" not in shown  # the first reply is never shown
    assert "Passo a Basil" in shown
    assert any(e["type"] == "TOOL_CALL_START" and e["toolCallName"] == "message_bot" for e in events)
    second_prompt = sorted(team.dir.glob("run-*.json"))[1].read_text(encoding="utf-8")
    assert "Your reply is a colleague's work" in second_prompt and "Basil" in second_prompt
    assert events[-1]["type"] == "RUN_FINISHED"
    assert team_log_of(team)[-1]["iron_rule"] == "retried"


def test_a_second_turn_with_no_hand_off_shows_the_first_reply_and_one_fixed_line(client, team):
    team.plan([{"text": RECIPE}], [{"text": "La ricetta e' semplice, te la scrivo io."}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation()))
    assert runs(team) == 2  # no loop
    shown = texts(events)
    assert "farina" in shown[0] and shown[-1].strip() == rule.fallback("Basil")
    assert not any("te la scrivo io" in text for text in shown)
    assert events[-1]["type"] == "RUN_FINISHED"
    assert team_log_of(team)[-1]["iron_rule"] == "unchanged"


def test_a_short_reply_streams_and_gets_no_nudge(client, team):
    team.plan([{"text": "Passo la pizza a Basil."}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation()))
    assert runs(team) == 1
    assert texts(events) == ["Passo la pizza a Basil."]
    assert "iron_rule" not in team_log_of(team)[-1]


def test_a_hand_off_in_the_turn_gets_no_nudge(client, team, callback_server):
    team.plan(HAND_OVER, [{"text": "never played"}])
    post_run(client, body(conversation()))
    assert runs(team) == 1


@pytest.mark.parametrize("last", ["come sta andando il lavoro sulla pizza", "rispondi tu: ricetta della pizza", "sì"])
def test_status_and_answer_yourself_get_no_nudge_and_stream_whole(client, team, last):
    team.plan([{"text": RECIPE}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation(last)))
    assert runs(team) == 1
    assert texts(events) == [RECIPE]


def test_a_clarifying_question_gets_no_nudge(client, team):
    question = RECIPE + "\n\nPreferisci la base sottile?"
    team.plan([{"text": question}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation()))
    assert runs(team) == 1 and texts(events) == [question]


def test_routines_are_untouched(client, team):
    team.plan([{"text": RECIPE}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation(), kind="routine"))
    assert runs(team) == 1 and texts(events) == [RECIPE]


def test_continuations_are_untouched(client, team):
    team.plan([{"text": RECIPE}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation(), continues={"request": "r1"}))
    assert runs(team) == 1 and texts(events) == [RECIPE]


def test_a_relayed_answer_as_the_latest_message_is_untouched(client, team):
    envelope = {"id": "handoff-1", "role": "user", "content": "You asked Basil to help with this and it answered:\n\n\n\nIt answered:\n\nuna ricetta della pizza"}
    team.plan([{"text": RECIPE}], [{"text": "never played"}])
    events, _ = post_run(client, body([IRIS, envelope]))
    assert runs(team) == 1 and texts(events) == [RECIPE]


def test_the_switch_turns_it_off(client, team, monkeypatch):
    monkeypatch.setenv("FREEDUET_IRON_RULE", "off")
    team.plan([{"text": RECIPE}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation()))
    assert runs(team) == 1 and texts(events) == [RECIPE]


def test_a_rule_that_raises_never_breaks_the_turn(client, team, monkeypatch):
    def boom(*args, **kwargs):
        raise RuntimeError("boom")
    monkeypatch.setattr(rule, "applies", boom)
    team.plan([{"text": RECIPE}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation()))
    assert events[-1]["type"] == "RUN_FINISHED" and texts(events) == [RECIPE]


@pytest.mark.parametrize("code", ["it", "fr", "en", "de"])
def test_the_fallback_in_the_stream_follows_the_run_language(client, team, code):
    team.plan([{"text": RECIPE}], [{"text": "Te la scrivo io."}], [{"text": "never played"}])
    run = body(conversation())
    run["forwardedProps"]["openbotPersonLanguage"] = {"code": code, "name": code}
    events, _ = post_run(client, run)
    assert texts(events)[-1].strip() == rule.fallback("Basil", code)


def test_a_second_turn_with_a_non_hand_off_tool_call_stands_and_loses_nothing(client, team, callback_server):
    other = tool("show_app_access", {"app": {"type": "string"}})
    team.plan([{"text": RECIPE}], [{"tool": {"name": "show_app_access", "input": {"app": "gmail"}}, "text": "Ti mostro la scheda."}, {"text": "Fatto."}], [{"text": "never played"}])
    events, _ = post_run(client, body(conversation(), tools=(HANDOFF, other), deployment=("message_bot", "show_app_access")))
    shown = " ".join(texts(events))
    assert "Ti mostro la scheda" in shown and rule.fallback("Basil") not in shown and "farina" not in shown
    assert events[-1]["type"] == "RUN_FINISHED" and runs(team) == 2


@pytest.mark.parametrize("last", ["fammi un menu", "che sito è meglio?", "cena stasera?", "a design question", "copy this"])
def test_a_short_ordinary_request_with_a_broad_word_streams_without_buffering(last):
    messages = conversation(last)
    assert not rule.could_apply("freeduet", messages, assertion(), frozenset({"message_bot"}))
