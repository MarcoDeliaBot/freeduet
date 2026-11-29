"""The iron rule: Iris hands off what is a colleague's work, on any engine (D265).

THE PROBLEM. On 29 November 2026 Iris, on a free model chosen by the maintainer's own engine order, was asked for a pizza
recipe and wrote the whole recipe herself instead of handing it to Basil. Her prompt says so in a paragraph (D235,
"Whose field it is"); a free model ignores a paragraph. The maintainer's decision (D265): a rule in code, which holds
whatever engine runs her. The engine stays; the server decides.

THE RULE. When the turn of Iris in the person's own chat ends and ALL of these hold, the segment does not show her reply:
it asks her once more (the retry the cannot guard and the hand-off claim guard share, segment.py) with a fixed note,
and shows the person only that second turn.

- the member is Iris (`origin.IRIS_ID`), the run is the person's own live turn (`handoff_claim_guard.is_live_person_turn`:
  the signed statement names the person, the latest message is typed by them and is not an envelope, so a relay, a
  routine, a check-in, a hop and a continuation (D234) never qualify), and `message_bot` was offered;
- the turn made no tool call at all (no `message_bot`, and no other call: a turn that called a tool is not the plain
  answer this rule is about, and an approval card or a connection card is a tool call);
- the reply is longer than BUDGET characters and does not end with a question (a clarifying question);
- the person's message does not ask Iris herself to answer ("rispondi tu", "Iris, dimmi tu", "you answer"), is not a
  bare yes/no/go, does not ask about the team or the work in progress (status), and does not come right after a
  colleague's answer that was relayed in the conversation (the person is reacting to that answer);
- the person's REQUEST is in a colleague's field (FIELDS: cooking to Basil, mail to Otto, and so on; the same list as the
  "Whose field it is" paragraph of her prompt). Her reply's own words are not read.

If the second turn makes a `message_bot` call, the person sees that turn (its text before the call, then the call as
for any hand-off; the first reply is dropped). If it makes none, the person sees the first reply with one fixed line
under it (`fallback`), never nothing. The hand-off goes through the same bridge and approval gate as any other: nothing is
approved here. One nudge per person message (the retry is shared and happens once). `FREEDUET_IRON_RULE=off` switches it off.
It never breaks a turn: an exception is logged and the first reply stands.

COST. One more Iris turn, only when the rule fires. The first reply is held back (not streamed) only when the turn can still
be subject to the rule, which is known from the person's words before she answers: a chat about anything else streams as ever.

NO CLASSIFIER CALL. The test is code: a length, the exceptions above and a list of field words (English, Italian,
Spanish, French, German and Portuguese). A request in another language, or in words not on the list, passes through.
"""

from __future__ import annotations

import logging
import os
import re

from . import cannot_guard, handoff_claim_guard, origin, report_guard, team_log
from .origin import latest_user_message, message_text

log = logging.getLogger("freeduet.iron_rule")

HANDOFF_TOOL = "message_bot"
BUDGET = 600  # characters of a reply that is more than a one-paragraph answer

RETRIED, UNCHANGED, FAILED = team_log.IRON_RULE_VALUES


def enabled(environment: dict[str, str] | None = None) -> bool:
    value = (environment if environment is not None else os.environ).get("FREEDUET_IRON_RULE", "")
    return value.strip().lower() not in {"off", "0", "false", "no"}


def _words(*alternatives: str) -> re.Pattern:
    return re.compile(r"(?<!\w)(?:" + "|".join(alternatives) + r")", re.IGNORECASE)


# (member id in the team file, field words). The members are the ones in Iris's "Whose field it is" paragraph; the names
# are read from the members' own prompts. tests/test_iron_rule.py reads every id in the team file.
FIELDS: tuple[tuple[str, re.Pattern], ...] = (
    ("chef", _words(
        r"recipes?\b", r"ricett", r"receta", r"recette", r"rezept", r"receita", r"ingredient", r"ingredienti", r"ingredientes",
        r"zutaten", r"\bcook", r"cucin", r"\bcocin", r"cuisin", r"kochen", r"cozinh", r"\bmeals?\b", r"\bpasti?\b",
        r"dinner", r"lunch", r"breakfast", r"cena\b", r"pranzo", r"colazione", r"menu\b", r"\bbake\b", r"\bbak(?:e|ing)\b",
        r"\bpizza", r"\bpasta\b", r"\bdish(?:es)?\b", r"\bpiatt[oi]\b", r"mealprep", r"meal plan", r"\bforno\b", r"\boven\b")),
    ("inbox", _words(r"e-?mails?\b", r"\bmail\b", r"inbox", r"gmail", r"posta in arrivo", r"casella di posta")),
    ("bookkeeper", _words(r"invoice", r"fattur", r"receipts?\b", r"ricevut", r"bookkeep", r"contabil", r"expenses?\b", r"\bspese\b")),
    ("counsel", _words(r"contract", r"contratt", r"\blease\b", r"affitto", r"terms and conditions", r"clausol", r"clauses?\b")),
    ("concierge", _words(r"\btravel", r"\bviagg", r"\bflights?\b", r"\bvol[oi]\b", r"\bhotel", r"\bbooking", r"\bprenotaz", r"itinerar", r"reserva")),
    ("writer", _words(r"\bwrite (?:a|an|the|me)\b", r"\bscrivi\b", r"\bbozza\b", r"\bdraft\b", r"\bletter\b", r"\blettera\b", r"\bblog post\b",
                      r"\barticolo\b", r"\bdiscorso\b", r"\bspeech\b", r"\bcaption\b", r"\bcopy\b")),
    ("fixer", _words(r"\bbroken\b", r"\brotto\b", r"\bguasto\b", r"\bleak", r"\bperdit[ae]\b", r"\brepair", r"\briparar", r"\bfix (?:my|the|a)\b",
                     r"\bsistemar[ei]\b", r"\bplumb", r"\bidraulic", r"\bfaucet", r"\brubinetto\b")),
    ("marketer", _words(r"marketing", r"\bcampaign", r"\bcampagna\b", r"\bseo\b", r"\bnewsletter", r"\bsocial media\b", r"\bad copy\b", r"\bfunnel")),
    ("video", _words(r"\bvideo", r"ffmpeg", r"montaggio", r"sottotitol", r"subtitles")),
    ("trainer", _words(r"fine-?tun", r"\btrain(?:ing)? (?:a |the )?model", r"addestra", r"\bdataset\b", r"\blora\b")),
    ("webdev", _words(r"\blanding page\b", r"\bwebsite\b", r"\bsito web\b", r"\bhtml\b", r"\bcss\b", r"\bwordpress\b", r"\bsito\b")),
    ("gamedev", _words(r"\bgames?\b", r"\bgioco\b", r"\bgiochi\b", r"\bmobile app\b", r"\bapp (?:for|per)\b", r"\bandroid app\b")),
    ("designer", _words(r"\blogo\b", r"\bdesign\b", r"\bmockup", r"\bbanner\b", r"\bicon(?:s|a|e)?\b", r"\billustrat", r"\bpalette\b")),
    ("reviewer", _words(r"\breview (?:my|the|this)\b", r"\brivedi\b", r"\bcontrolla (?:il|questo|la)\b", r"\bsecond opinion\b")),
    ("creator", _words(r"\bnew (?:team )?member\b", r"\bnuovo collega\b", r"\bnew colleague\b")),
)

# The person asks Iris herself to answer.
_YOU_ANSWER = _words(
    r"rispondi tu", r"rispondimi tu", r"dimmi tu", r"dillo tu", r"scrivilo tu", r"fallo tu", r"tu stessa", r"rispondi direttamente",
    r"iris,? (?:dimmi|rispondi|dimmelo|dillo|scrivi|fai)", r"non (?:chiedere|passare|girare) (?:a|ad) (?:nessuno|altri|un collega)",
    r"you answer", r"answer (?:it |this )?(?:yourself|directly|me)", r"iris,? (?:you )?(?:tell|answer|write|just)", r"tell me yourself",
    r"don'?t (?:ask|hand|pass)(?: it)? (?:over )?(?:to )?(?:anyone|a colleague|the team|someone)", r"yourself\b",
    r"responde tu", r"dimelo tu", r"contesta tu", r"r[eé]ponds? toi", r"dis-moi toi", r"antworte du", r"sag du mir", r"responda voce", r"diga voce",
)

# A question about the team or the work in progress: a status answer, not a colleague's work.
_STATUS = _words(
    r"status\b", r"stato\b", r"a che punto", r"come (?:sta )?(?:va|procede|andando)", r"come stanno andando", r"progress", r"avanzament", r"chi (?:sta|e|c'?e)\b", r"chi lavora",
    r"who(?:'s| is| are)\b", r"what(?:'s| is) (?:everyone|the team|kai|basil|otto|lumi|ada|jules|penny|portia|gus|vera|mark|cam|rex|leo|wren)\b",
    r"how(?:'s| is) (?:it|the work|the team)\b", r"are you (?:working|done)", r"is \w+ (?:working|done)", r"sta lavorando", r"ha finito",
    r"\bteam\b", r"squadra", r"colleghi", r"colleagues?\b", r"la tua (?:lista|squadra)", r"cosa (?:sai|puoi) fare", r"what can you do",
    r"in corso", r"in progress", r"work status", r"stato dei lavori",
)

# A bare answer to Iris's own question or card: yes, no, go.
_BARE = re.compile(
    r"^\W*(?:s[iì]|yes|y|ok(?:ay)?|va bene|certo|sure|go|via|vai|no|nope|nein|oui|non|ja|claro|dale|procedi|confermo|confirm(?:ed)?|approv\w*|"
    r"approvo|approved|deny|nega|rifiuto|annulla|cancel)\W*$",
    re.IGNORECASE,
)

PERSON_NOTE_WORDS = _YOU_ANSWER  # re-exported for the tests


def _request(messages: list[dict]) -> str:
    latest = latest_user_message(messages)
    return message_text(latest).split(origin.GROUP_TRANSCRIPT, 1)[0].strip() if latest else ""


def _after_a_relay(messages: list[dict]) -> bool:
    """A colleague's answer was relayed between the person's previous typed message and their latest one: the person is
    reacting to that answer, and a long reply is most likely the relay's own account."""
    latest = latest_user_message(messages)
    if latest is None:
        return False
    index = next((i for i, message in enumerate(messages) if message is latest), len(messages))
    for message in reversed(messages[:index]):
        if message.get("role") != "user":
            continue
        if origin.is_envelope(message):
            return True
        return False
    return False


def field_member(request: str, member_id: str = origin.IRIS_ID) -> str | None:
    """The id of the colleague whose field the PERSON'S REQUEST is in (the first that matches), or None. The reply's own words
    are not read: a stray word in a long answer must not name a colleague, and the request is known before the turn starts."""
    for other, pattern in FIELDS:
        if other != member_id and pattern.search(request or ""):
            return other
    return None


def could_apply(member_id: str, messages: list[dict], assertion: str, offered: set[str] | frozenset[str]) -> bool:
    """What is known before the turn is written: the member, the kind of run, the tool and the person's own words. While
    this is true the first reply is held back (segment.py); when it is false the reply streams as ever."""
    if member_id != origin.IRIS_ID or HANDOFF_TOOL not in offered or not enabled():
        return False
    if not handoff_claim_guard.is_live_person_turn(messages, assertion):
        return False
    claims = origin.run_claims(assertion)
    if claims.get("continues"):
        return False
    request = _request(messages)
    if not request or _BARE.match(request) or _YOU_ANSWER.search(request) or _STATUS.search(request):
        return False
    return field_member(request, member_id) is not None and not _after_a_relay(messages)


def applies(
    member_id: str, messages: list[dict], story_messages: list[dict], reply: str, assertion: str,
    offered: set[str] | frozenset[str], prompts: dict[str, str] | None = None, called: bool = False,
) -> str | None:
    """The name of the colleague whose field the turn that ends with `reply` is in, when it gets the nudge; else None."""
    if called or not could_apply(member_id, messages, assertion, offered):
        return None
    latest = latest_user_message(messages)
    start = next((i for i, message in enumerate(messages) if message is latest), -1) + 1
    if handoff_claim_guard.made_handoff_call(story_messages) or handoff_claim_guard.made_handoff_call(messages[start:]):
        return None
    text = (reply or "").strip()
    if len(text) <= BUDGET or report_guard.ends_with_question(text):
        return None
    if prompts is None:
        from . import members
        try:
            prompts = members.load_prompts()
        except members.MemberError:
            return None
    other = field_member(_request(messages), member_id)
    return cannot_guard._name_of(prompts.get(other or "", "")) or None


NOTE = (
    "Your reply is a colleague's work. Hand it to the right colleague with message_bot now, with a brief, and tell the "
    "person in one line who has it. Do not answer it yourself."
)


def reminder(name: str) -> str:
    """The last line of the second turn's prompt (transcript.render, `closing`): the fixed note, then who it is."""
    return f"{NOTE} The colleague whose field this is: {name}."


_FALLBACK = {
    "en": "Iris answered this herself; the colleague who usually does this is {name}. Ask again to pass it on to {name}.",
    "it": "Iris ha risposto da sola: di solito se ne occupa {name}. Chiedi di nuovo per passarlo a lui.",
    "fr": "Iris a répondu seule : d'habitude, c'est {name} qui s'en occupe. Redemande pour lui passer le travail.",
}


def fallback(name: str, language: str = "en") -> str:
    """The one fixed line under the first reply when the second turn still handed nothing over, in the person's language
    (D26: the run's `person_language` code; English for any other language). The note sent to Iris stays English."""
    return _FALLBACK.get(language, _FALLBACK["en"]).format(name=name)
