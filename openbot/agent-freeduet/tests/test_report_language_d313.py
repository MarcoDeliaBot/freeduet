"""D313: a report's labels and outcome word are written in the language of the reply, whatever the model wrote.

A small local model answered in Italian and closed with "Outcome: done". The readers (report.py and the guards that use it) take both
sets of labels, so nothing broke, but the person read a half-English report. Only the labels and the outcome word change; nothing else.
"""

from __future__ import annotations

import pytest

from freeduet import report
from helpers import post_run, run_body
from test_report_guard import ask, content_of, team_log_of

ITALIAN_BODY = "Ecco l'articolo che hai chiesto, con un tono semplice e per tutti.\n\nIl caffè è una bevanda che nasce in Etiopia e che è arrivata in Italia con i mercanti."
ENGLISH_BODY = "Here is the article that you asked for, with a simple tone for all of you.\n\nCoffee is a drink that comes from Ethiopia and it is loved by most of us."
ENGLISH_LABELS = (
    "- Outcome: done\n- Done: a 250-word article\n- Evidence: 250 words counted\n- Not done and why: nothing\n"
    "- Already: nothing\n- Next step: none"
)
ITALIAN_LABELS = (
    "- Esito: fatto\n- Fatto: un articolo di 250 parole\n- Prove: 250 parole contate\n- Non fatto e perché: niente\n"
    "- Già: niente\n- Prossimo passo: nessuno"
)


def test_english_labels_in_an_italian_reply_become_italian():
    shown = report.localize(f"{ITALIAN_BODY}\n\n{ENGLISH_LABELS}")
    assert shown.startswith(ITALIAN_BODY)
    for label in ("Esito: fatto", "Fatto: a 250-word article", "Prove: 250 words counted", "Non fatto e perché: niente", "Già: niente", "Prossimo passo: niente"):
        assert f"- {label}" in shown
    for old in ("Outcome", "Evidence", "Not done", "Already", "Next step", "Done:"):
        assert old not in shown


def test_a_correct_italian_report_is_left_exactly_as_it_is():
    text = f"{ITALIAN_BODY}\n\n{ITALIAN_LABELS}"
    assert report.localize(text) == text


def test_a_correct_english_report_is_left_exactly_as_it_is_and_italian_labels_in_an_english_reply_become_english():
    text = f"{ENGLISH_BODY}\n\n{ENGLISH_LABELS}"
    assert report.localize(text) == text
    shown = report.localize(f"{ENGLISH_BODY}\n\n{ITALIAN_LABELS.replace('fatto', 'in corso', 1)}")
    assert "- Outcome: in progress" in shown and "- Next step: nothing" in shown and "- Not done and why: nothing" in shown


@pytest.mark.parametrize(
    "outcome, italian",
    [("done", "fatto"), ("partly done", "fatto in parte"), ("in progress", "in corso"), ("blocked", "bloccato"), ("failed", "fallito"), ("needs you", "serve te")],
)
def test_each_outcome_word_has_its_italian_form(outcome, italian):
    shown = report.localize(f"{ITALIAN_BODY}\n\nOutcome: {outcome} (see below)\nDone: x\nEvidence: y\nNot done and why: z\nAlready: nothing\nNext step: w")
    assert f"Esito: {italian} (see below)" in shown


@pytest.mark.parametrize("variant", ["bold", "plain", "heading"])
def test_the_markup_around_a_label_is_kept(variant):
    outcome = {"bold": "**Outcome:** done", "plain": "Outcome: done", "heading": "## Outcome - done"}[variant]
    shown = report.localize(f"{ITALIAN_BODY}\n\n{outcome}\nDone: x\nEvidence: y\nNot done and why: z\nAlready: nothing\nNext step: w")
    assert {"bold": "**Esito:** fatto", "plain": "Esito: fatto", "heading": "## Esito - fatto"}[variant] in shown


def test_everything_that_reads_a_report_reads_the_changed_one_as_it_read_the_first():
    text = f"{ITALIAN_BODY}\n\n{ENGLISH_LABELS}"
    before, after = report.parse_report(text), report.parse_report(report.localize(text))
    assert before is not None and after is not None
    assert after.outcome == before.outcome == "done"
    for name in ("done", "evidence"):
        assert after.items(name) == before.items(name)
    for name in ("not_done", "already", "next_step"):
        assert after.items(name) == before.items(name) == []  # "nothing" and "niente" both read as no items
    assert report.report_block(report.localize(text)) is not None
    assert report.assess(report.SegmentFacts(text=report.localize(text), objective="x")).phase == report.assess(report.SegmentFacts(text=text, objective="x")).phase


@pytest.mark.parametrize(
    "text",
    [
        "Done: the dishes are in the cupboard.\nNext step: nothing.",  # no Outcome line: not a report
        f"{ITALIAN_BODY}\n\nDone: la lista è sopra.\nNext step: niente.",  # the same in Italian
        "Bonjour, voici un article très simple sur le café, que vous pouvez lire avec les enfants.\n\nOutcome: done\nDone: x\nEvidence: y\nNot done and why: z\nAlready: nothing\nNext step: w",
        "OK.\n\nOutcome: done\nDone: x\nEvidence: y\nNot done and why: z\nAlready: nothing\nNext step: w",  # too short to tell
        f"{ITALIAN_BODY}\n\nOutcome: maybe\nDone: x",  # not an outcome word
    ],
)
def test_text_that_is_not_a_report_in_a_known_language_is_never_changed(text):
    assert report.localize(text) == text


@pytest.mark.parametrize("step", [1, 2, 5, 17, 10_000])
def test_the_same_result_when_the_text_comes_in_pieces(step):
    text = f"{ITALIAN_BODY}\n\n**Outcome**: **done**\n{ENGLISH_LABELS.split(chr(10), 1)[1]}\n"
    live = report.LiveLocalizer()
    out = "".join(live.feed(text[i : i + step]) for i in range(0, len(text), step)) + live.flush()
    assert out == report.localize(text) and "Esito**: **fatto**" in out


def test_only_a_line_that_could_be_a_label_of_the_other_language_is_held_and_only_to_its_end():
    live = report.LiveLocalizer(ITALIAN_BODY)
    assert live.feed("Done") == "" and live.feed(" bene, grazie") == ""  # could still be the English label "Done:" in an Italian reply
    assert live.feed("\n") == "Done bene, grazie\n"
    assert live.feed("Ciao a tutti") == "Ciao a tutti" and live.feed(" e buon lavoro") == " e buon lavoro"  # not a label: no wait
    assert live.feed("\nFatto") == "\nFatto" and live.feed(": x") == ": x"  # the reply's own language is never held
    assert live.feed("\nNext") == "\n" and live.flush() == "Next"  # the end of a message lets go of what was held


def test_when_the_language_is_not_known_nothing_is_held_back_or_changed():
    live = report.LiveLocalizer()
    assert live.feed("Outcome") == "Outcome" and live.feed(": done\n") == ": done\n"


# ── through the segment: what the person is shown and what is stored ─────────────────────────────

SORT = "Scrivi un breve articolo sul caffè: [fixture: nessuna]"


def test_an_italian_reply_with_its_own_english_report_is_shown_with_italian_labels(client, fake_cli):
    fake_cli.plan([{"text": f"{ITALIAN_BODY}\n\n{ENGLISH_LABELS}"}])
    events, _ = post_run(client, run_body(ask(SORT), bot_id="chef"))
    shown = content_of(events)
    expected = (
        "- Esito: fatto\n- Fatto: a 250-word article\n- Prove: 250 words counted\n- Non fatto e perché: niente\n"
        "- Già: niente\n- Prossimo passo: niente"
    )
    assert shown == f"{ITALIAN_BODY}\n\n{expected}"
    assert "Outcome" not in shown
    [entry] = team_log_of(fake_cli)
    assert entry["outcome"] == "done"  # the stored outcome is the same canonical word as before


def test_the_report_the_guard_adds_to_an_italian_reply_is_shown_with_italian_labels(client, fake_cli):
    fake_cli.plan([{"text": ITALIAN_BODY}])
    fake_cli.followups([{"text": ENGLISH_LABELS}])
    events, _ = post_run(client, run_body(ask(SORT), bot_id="chef"))
    shown = content_of(events)
    assert shown.startswith(f"{ITALIAN_BODY}\n\n- Esito: fatto") and "Outcome" not in shown and "Prossimo passo: niente" in shown
    [entry] = team_log_of(fake_cli)
    assert entry["outcome"] == "done" and entry["report_guard"] == "added"


def test_an_english_reply_with_an_english_report_is_not_touched(client, fake_cli):
    fake_cli.plan([{"text": f"{ENGLISH_BODY}\n\n{ENGLISH_LABELS}"}])
    events, _ = post_run(client, run_body(ask("Write a short article about coffee: [fixture: none]"), bot_id="chef"))
    assert content_of(events) == f"{ENGLISH_BODY}\n\n{ENGLISH_LABELS}"
