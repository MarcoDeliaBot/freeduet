"""What the person is told when an engine cannot take a turn (ENGINES_PLAN section 5, "What the person sees").

Fixed sentences, English and Italian, like D26's person-language table: Italian when the deployment says the person
reads Italian, English otherwise. Nothing here is model text, and nothing here carries an account, an error an
engine printed or a path: only an engine's label, a time and a fixed phrase. Times are UTC, because the service
knows no time zone of the person's (the sentence says so).

One short sentence per switch. Where the plan was silent the choices are named in docs/M1_PLAN.md (D34).
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from datetime import UTC, datetime

from . import person_time_zone
from .engines import GAP_CLOSED, GAP_COST, GAP_PRICE, GAP_SETUP, PAID_GATEWAY_NO_COST, PAID_GATEWAY_NO_PRICE, PAID_GATEWAY_NOT_RUN, PAID_GATEWAY_SETUP
from .failure_classifier import AUTH, CREDITS, RATE_LIMIT, REJECTED, TRANSIENT, USAGE_LIMIT
from .plan_leak import PLAN_LEAK
from .tools_as_text import TOOLS_AS_TEXT
from .ledger import DAILY, MONTHLY

#: D403: the `which` of a `Held` that is not the spend ledger's: the person's cap on the plan's weekly use was reached (plan_cap.py).
PLAN = "plan"

NONE, TEXT, TOOL = "none", "text", "tool"  # how far the turn got on the engine that stopped
class Upstream(str):
    """D121: the kind of an engine whose model the provider behind a router rate-limited (OpenRouter's free models: the
    provider answers 429 to every request for a while). A string, like ``Held``; ``model`` is the model's id."""

    model: str

    def __new__(cls, model: str):
        kind = super().__new__(cls, "upstream-limited")
        kind.model = model
        return kind


def upstream_note(model: str) -> str:
    """What the Engines page shows beside the engine (English, like the other notes of the router)."""
    return f"The free model {model} is rate-limited by its provider; choose another model on the OpenRouter card."


def is_upstream_note(text: str | None) -> bool:
    return isinstance(text, str) and text == upstream_note(text.removeprefix("The free model ").split(" is rate-limited")[0])


#: A kind of its own for an engine that runs on a key (an `anthropic-compatible` gateway): the key is missing or
#: refused, which is not a sign-in the person can do in a terminal. Chosen by the router, never by the classifier.
KEY = "key"
#: D121: a kind of its own for an engine whose context cannot hold the least a turn needs. Chosen by the router, never by the classifier,
#: and never counted by the breaker: a long conversation is not the engine's health.
TOO_LONG = "too_long"


class Held(str):
    """The kind of an engine the spend ledger holds back (ledger.py), in the place of a failure kind: a limit the person set
    was reached, or the ledger cannot tell what was spent. It is a string, so everything that passes a kind around keeps
    working; ``which`` is the ledger's ``DAILY``, ``MONTHLY`` or ``UNKNOWN`` and ``cap`` the limit as the person wrote it
    ("1.00 EUR"; empty when the hold is not a limit)."""

    which: str
    cap: str
    until: datetime | None  # D403: only the plan cap carries the end of the week

    def __new__(cls, which: str, cap: str = "", until: datetime | None = None):
        held = super().__new__(cls, f"held-{which}")
        held.which, held.cap, held.until = which, cap, until
        return held


#: Words the ask-first question always carries, so the answer to it can be told from any other message.
ASK_MARK = {"en": 'Reply "switch"', "it": 'Rispondi "passa"'}


def language_of(run) -> str:
    code = (getattr(run, "person_language", None) or ("en",))[0]
    return "it" if code == "it" else "en"


_MONTHS = {
    "en": ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"),
    "it": ("gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"),
}


def clock(moment: datetime | None) -> str | None:
    return moment.astimezone(UTC).strftime("%H:%M UTC") if moment is not None else None


def zone_of(run) -> str | None:
    """D241: the person's IANA time zone for this run, or None (the notices then say UTC)."""
    return getattr(run, "person_time_zone", None)


def _now(now: datetime | None) -> datetime:
    return datetime.now(UTC) if now is None else now.astimezone(UTC)


def when_of(lang: str, moment: datetime | None, now: datetime | None = None, zone: str | None = None) -> tuple[str | None, str] | None:
    """A time as the notices say it: the clock time in UTC and, when that moment is not on today's date in UTC, the date too
    (D105). A reset a few days away, such as a weekly limit's, said as a bare "06:00 UTC" reads as already past. The year is
    added only when it is not this year's."""
    if moment is None:
        return None
    tz = person_time_zone.load(zone)  # D241: the person's own zone; none known (or an invalid one) means UTC, said as "UTC"
    moment, today = moment.astimezone(tz or UTC), _now(now).astimezone(tz or UTC)
    time = moment.strftime("%H:%M") if tz else moment.strftime("%H:%M UTC")
    if moment.date() == today.date():
        return None, time
    month = _MONTHS[lang][moment.month - 1]
    if lang == "it":
        date = f"{moment.day} {month}" + (f" {moment.year}" if moment.year != today.year else "")
    else:
        date = f"{month} {moment.day}" + (f", {moment.year}" if moment.year != today.year else "")
    return date, time


def _until(lang: str, when: tuple[str | None, str]) -> str:
    date, time = when
    if lang == "it":
        return f"fino al {date} alle {time}" if date else f"fino alle {time}"
    return f"until {date} at {time}" if date else f"until {time}"


def _back(lang: str, when: tuple[str | None, str]) -> str:
    """"at 06:00 UTC", or with the date: "on Nov 22 at 06:00 UTC" (Italian: "alle ..." or "il 22 novembre alle ...")."""
    date, time = when
    if lang == "it":
        return f"il {date} alle {time}" if date else f"alle {time}"
    return f"on {date} at {time}" if date else f"at {time}"


def _held(lang: str, label: str, held: Held) -> str:
    """Why the spend ledger holds `label` back: a limit the person set was reached, or FreeDuet cannot tell what it cost."""
    if lang == "it":
        if held.which == DAILY:
            return f"{label} ha raggiunto il limite giornaliero che hai impostato ({held.cap})"
        if held.which == MONTHLY:
            return f"{label} ha raggiunto il limite mensile che hai impostato ({held.cap})"
        return f"{label} è sospeso perché FreeDuet non sa quanto è costato"
    if held.which == DAILY:
        return f"{label} reached the daily limit you set ({held.cap})"
    if held.which == MONTHLY:
        return f"{label} reached the monthly limit you set ({held.cap})"
    return f"{label} is held back because FreeDuet cannot tell what it has cost"


def _reason(lang: str, label: str, kind: str, until: tuple[str | None, str] | None) -> str:
    """The first half of a notice: why `label` cannot take the turn."""
    if isinstance(kind, Held):
        if kind.which == PLAN:  # D403: the person's own cap on the plan's weekly use, with the end of the week
            if lang == "it":
                tail = f", {_until(lang, until)}" if until else ""
                return f"{label} è tenuto fermo per la tua quota del piano: l'uso settimanale del piano (il tuo lavoro compreso) ha raggiunto il limite che hai impostato ({kind.cap}){tail}"
            tail = f", {_until(lang, until)}" if until else ""
            return f"{label} is held for your share of the plan: the plan's weekly use (your own work included) reached the cap you set ({kind.cap}){tail}"
        return _held(lang, label, kind)
    limited = kind in (RATE_LIMIT, USAGE_LIMIT, CREDITS)
    if kind == TOO_LONG:  # D121: said when the turn moves on from this engine
        if lang == "it":
            return f"La conversazione è troppo lunga per {label}"
        return f"The conversation is too long for {label}"
    if isinstance(kind, Upstream):  # D121
        if lang == "it":
            return f"{label}: il modello gratuito {kind.model} è limitato dal suo fornitore (scegli un altro modello nella scheda OpenRouter)"
        return f"{label}: the free model {kind.model} is rate-limited by its provider (choose another model on the OpenRouter card)"
    if kind == TOOLS_AS_TEXT:  # D116
        if lang == "it":
            return f"{label} ha scritto le chiamate agli strumenti come testo invece di usarle"
        return f"{label} wrote its tool calls as text instead of using them"
    if kind == PLAN_LEAK:  # D331
        if lang == "it":
            return f"{label} ha scritto i propri ragionamenti sugli strumenti al posto della risposta"
        return f"{label} wrote its own planning about tools instead of an answer"
    if kind == REJECTED:  # D238: a gateway or a local model refused the request as sent (a model that is not loaded, a field it does not take)
        if lang == "it":
            return f"{label} non ha accettato la richiesta (un modello non caricato, per esempio)"
        return f"{label} did not accept the request (a model that is not loaded, for example)"
    if lang == "it":
        if limited:
            return f"{label} ha raggiunto il limite {_until(lang, until)}" if until else f"{label} ha raggiunto il limite"
        if kind == AUTH:
            return f"{label} non ha effettuato l'accesso"
        if kind == KEY:
            return f"{label} non ha una chiave accettata dal suo gateway"
        return f"{label} non risponde"
    if limited:
        return f"{label} reached its limit {_until(lang, until)}" if until else f"{label} reached its limit"
    if kind == AUTH:
        return f"{label} is not signed in"
    if kind == KEY:
        return f"{label} has no key its gateway accepts"
    return f"{label} is not answering"


def reason(lang: str, label: str, kind: str, until: datetime | None, now: datetime | None = None, zone: str | None = None) -> str:
    return _reason(lang, label, kind, when_of(lang, until, now, zone))


def switched(lang: str, old: str, kind: str, until: datetime | None, new: str, progress: str, now: datetime | None = None, zone: str | None = None) -> str:
    """The one line shown at a switch. `progress` says how far the turn got, so the person knows whether anything
    was already said or done."""
    why = reason(lang, old, kind, until, now, zone)
    if lang == "it":
        tail = {
            NONE: f"quindi risponde {new} al suo posto.",
            TEXT: f"quindi {new} continua da dove si era fermato, senza ripetere il testo.",
            TOOL: f"quindi {new} continua; ciò che è già stato fatto non viene ripetuto.",
        }[progress]
    else:
        tail = {
            NONE: f"so {new} is answering instead.",
            TEXT: f"so {new} is continuing from where it stopped, without repeating the text.",
            TOOL: f"so {new} is continuing; nothing already done is repeated.",
        }[progress]
    return f"{why}, {tail}"


def free_cloud(lang: str) -> str:
    """D101: one short sentence added to a notice that names an engine which is a free cloud service."""
    if lang == "it":
        return "È un servizio cloud gratuito: potrebbe conservare ciò che gli viene inviato."
    return "It is a free cloud service and may keep what it is sent."


def local_reading(lang: str, label: str) -> str:
    """D108: said once when a local model has been silent for a while, so the wait is not silence: it is reading the prompt."""
    if lang == "it":
        return f"Il modello locale ({label}) sta leggendo la richiesta: può servire qualche minuto prima della risposta."
    return f"The local model ({label}) is reading your request: it can take a few minutes before the answer starts."


def hold_wait(lang: str, label: str, seconds: int) -> str:
    """D121: one line when an engine asks to wait a short while (a per-minute rate limit) and the turn waits for it and tries
    it again, instead of moving to another engine."""
    if lang == "it":
        return f"{label} chiede di attendere {seconds} {'secondo' if seconds == 1 else 'secondi'}; aspetto e riprovo."
    return f"{label} asks to wait {seconds} {'second' if seconds == 1 else 'seconds'}; I wait and try again."


def conversation_too_long(lang: str, label: str) -> str:
    """D121: the least a turn needs (the standing text, the person's memory and their latest message) does not fit the engine's
    context, so nothing is sent to it."""
    if lang == "it":
        return (
            f"Questa conversazione è troppo lunga per {label}, anche lasciando fuori i messaggi precedenti. "
            "Di solito dipende da una conversazione lunga, da una memoria molto grande o dal risultato molto grande di uno strumento in questo turno. "
            "Avvia una nuova conversazione e ripeti la richiesta."
        )
    return (
        f"This conversation is too long for {label}, even with the earlier messages left out. "
        "The likely cause is a long conversation, a large memory, or a large tool result in this turn. "
        "Start a new conversation and ask again."
    )


def without_tools(lang: str, tools: list[str], tier: str) -> str:
    names = ", ".join(tools)
    if lang == "it":
        return f"Qui non posso usare {names}: solo un motore di livello {tier} può farlo."
    return f"I cannot use {names} here: only a tier {tier} engine may."


def asked(lang: str, old: str, kind: str, until: datetime | None, new: str, now: datetime | None = None, zone: str | None = None) -> str:
    why = reason(lang, old, kind, until, now, zone)
    if lang == "it":
        return f'{why}. Passo a {new}, aspetto, o ne scelgo un altro? Rispondi "passa", "aspetta" o scrivi il nome di un altro motore.'
    return f'{why}. Switch to {new}, wait, or pick another? Reply "switch", "wait", or name another engine.'


def waiting(lang: str, label: str, until: datetime | None, now: datetime | None = None, zone: str | None = None) -> str:
    when = when_of(lang, until, now, zone)
    if lang == "it":
        back = f" (torna {_back(lang, when)})" if when else ""
        return f"Va bene, non cambio motore. Aspetto {label}{back}: manda di nuovo il messaggio quando vuoi."
    back = f" (back {_back(lang, when)})" if when else ""
    return f"Understood, I will not switch. Waiting for {label}{back}: send your message again when you like."


def pinned(lang: str, label: str, kind: str, until: datetime | None, now: datetime | None = None, zone: str | None = None) -> str:
    why = reason(lang, label, kind, until, now, zone)
    if lang == "it":
        return f"{why}, e questo assistente è fissato su di esso: mi fermo qui e non passo a un altro motore."
    return f"{why}, and this assistant is pinned to it, so I stopped here and did not switch to another engine."


def pinned_off(lang: str, label: str) -> str:
    if lang == "it":
        return f"Questo assistente è fissato su {label}, ma {label} è spento: mi fermo qui e non passo a un altro motore."
    return f"This assistant is pinned to {label}, but {label} is switched off, so I stopped here and did not switch to another engine."


#: The Italian of `engines.PAID_GATEWAY_NOT_RUN`: what a paid gateway is told while the maintainer's switch is closed, whatever
#: the `metered:` block says.
_PAID_NOT_RUN_IT = (
    "FreeDuet non esegue ancora i gateway a pagamento, perché non può ancora far rispettare i limiti che hai impostato. "
    "I gateway gratuiti e i motori su cui hai effettuato l'accesso funzionano."
)
#: The Italian of `engines.PAID_GATEWAY_SETUP` and `engines.PAID_GATEWAY_NO_COST`: the switch is open, and something else is missing.
_PAID_SETUP_IT = (
    "Funziona solo se engines.yaml attiva `metered`, con un limite giornaliero e uno mensile maggiori di 0 e `enforce: ledger`, "
    "così FreeDuet rispetta i limiti che hai impostato. I gateway gratuiti e i motori su cui hai effettuato l'accesso funzionano."
)
_PAID_NO_COST_IT = (
    "Non indica quanto costa ogni turno, nella valuta dei tuoi limiti, quindi FreeDuet non può tenerlo entro un limite di spesa. "
    "I gateway gratuiti e i motori su cui hai effettuato l'accesso funzionano."
)
#: D287. The Italian of `engines.PAID_GATEWAY_NO_PRICE`: the model has no row in FreeDuet's price table.
_PAID_NO_PRICE_IT = (
    "FreeDuet non ha un prezzo per questo modello presso questo fornitore, quindi non può contare quanto costa un turno e non lo "
    "esegue finché non lo ha. Scegli un modello dall'elenco della scheda. I gateway gratuiti e i motori su cui hai effettuato "
    "l'accesso funzionano."
)
_PAID_WHY = {
    GAP_CLOSED: (PAID_GATEWAY_NOT_RUN, _PAID_NOT_RUN_IT),
    GAP_SETUP: (PAID_GATEWAY_SETUP, _PAID_SETUP_IT),
    GAP_COST: (PAID_GATEWAY_NO_COST, _PAID_NO_COST_IT),
    GAP_PRICE: (PAID_GATEWAY_NO_PRICE, _PAID_NO_PRICE_IT),
}


def _paid_refusal(lang: str, labels: Sequence[str], gap: str = GAP_CLOSED) -> str:
    """"X is a paid gateway. FreeDuet does not run paid gateways yet ..." for one or several gateways, in the words of
    `engines.paid_gateway_refusal` (English) or their Italian. `gap` is why they do not run (`engines.paid_gateway_gap`).
    While the switch is closed nothing here tells the person to set the `metered:` block, because nothing in it makes a paid
    gateway run."""
    names = ", ".join(labels)
    many = len(labels) > 1
    english, italian = _PAID_WHY[gap]
    if lang == "it":
        return f"{names} {'sono gateway a pagamento' if many else 'è un gateway a pagamento'}. {italian}"
    return f"{names} {'are paid gateways' if many else 'is a paid gateway'}. {english}"


def paid_off(lang: str, labels: Sequence[str], gaps: Mapping[str, str] | None = None) -> str:
    """Why a paid gateway of the chain was not used. Empty when there is none. `gaps` says why each did not run (label to
    `engines.paid_gateway_gap`); without it the switch is closed, which is the only reason there was before the ledger."""
    if not labels:
        return ""
    by_gap: dict[str, list[str]] = {}
    for label in labels:
        by_gap.setdefault((gaps or {}).get(label) or GAP_CLOSED, []).append(label)
    return "".join(f" {_paid_refusal(lang, names, gap)}" for gap, names in by_gap.items())


def pinned_paid_off(lang: str, label: str, gap: str = GAP_CLOSED) -> str:
    if lang == "it":
        return f"{_paid_refusal(lang, [label], gap)} Questo assistente è fissato su di esso: mi fermo qui e non passo a un altro motore."
    return f"{_paid_refusal(lang, [label], gap)} This assistant is pinned to it, so I stopped here and did not switch to another engine."


def key_refused(lang: str, labels: Sequence[str]) -> str:
    """The engines of the chain that run on a key and were left because that key is missing or refused: the person can
    mend it, so it is said, and not folded into "unavailable". Empty when there is none."""
    if not labels:
        return ""
    return "".join(f" {reason(lang, label, KEY, None)}." for label in labels)


def held_off(lang: str, held: Sequence[tuple[str, str]]) -> str:
    """The engines of the chain the spend ledger holds back, each with the sentence of why (label and `Held` kind): a limit
    the person set, or a ledger that cannot tell what was spent. They are said, and not folded into "unavailable", because
    the person set the limit and can change it. Empty when there is none."""
    return "".join(f" {reason(lang, label, kind, getattr(kind, 'until', None))}." for label, kind in held)


def all_limited(
    lang: str,
    until: datetime | None,
    paid_off_labels: Sequence[str] = (),
    key_labels: Sequence[str] = (),
    held: Sequence[tuple[str, str]] = (),
    paid_gaps: Mapping[str, str] | None = None,
    now: datetime | None = None,
    zone: str | None = None,
) -> str:
    when = when_of(lang, until, now, zone)
    extra = key_refused(lang, key_labels) + held_off(lang, held) + paid_off(lang, paid_off_labels, paid_gaps)
    if lang == "it":
        back = f" Il primo torna {_back(lang, when)}." if when else ""
        return f"Ora nessun motore è disponibile.{back}{extra} Il tuo messaggio è conservato: rimandalo più tardi."
    back = f" The earliest is back {_back(lang, when)}." if when else ""
    return f"Every engine is unavailable right now.{back}{extra} Your message is kept: send it again later."


def no_engine_with_tools(lang: str, label: str | None, until: datetime | None = None, now: datetime | None = None, zone: str | None = None) -> str:
    """D338: the engines that could run this assistant's own tools did not answer, and the engines left cannot run them, so
    the turn stops here: nothing was done, nothing is made up, and the person is told to send it again shortly."""
    when = when_of(lang, until, now, zone)
    if lang == "it":
        who = f"{label} non risponde" if label else "Ora nessun motore con gli strumenti di questo assistente risponde"
        back = f" Il primo torna {_back(lang, when)}." if when else ""
        return (
            f"{who} e gli altri motori non hanno gli strumenti di questo assistente, quindi non ho fatto nulla e non ho inventato "
            f"nessun risultato.{back} Riprova tra poco: il tuo messaggio è conservato."
        )
    who = f"{label} is not answering" if label else "No engine that has this assistant's own tools is answering right now"
    back = f" The earliest is back {_back(lang, when)}." if when else ""
    return (
        f"{who}, and the other engines do not have this assistant's own tools, so nothing was done and I made nothing up."
        f"{back} Please try again shortly: your message is kept."
    )


def tools_as_text_stop(lang: str, label: str) -> str:
    """D116: the last engine that could answer wrote its tool calls as text, so nothing was done."""
    if lang == "it":
        return (
            f"{label} ha scritto le chiamate agli strumenti come testo invece di usarle, quindi non ha potuto fare il lavoro "
            "(un modello gratuito scelto a caso può non saper usare gli strumenti). Scegli un altro modello o un altro motore "
            "nella pagina Motori e rimanda il messaggio."
        )
    return (
        f"{label} wrote its tool calls as text instead of using them, so it could not do the work (a free model picked at "
        "random may not be able to use tools). Choose another model or engine on the Engines page, then send your message again."
    )


def plan_leak_stop(lang: str, label: str) -> str:
    """D331: the last engine that could answer wrote its own planning about tools as the reply, so nothing was done."""
    if lang == "it":
        return (
            f"{label} ha scritto i propri ragionamenti sugli strumenti al posto della risposta, quindi non ha potuto fare il lavoro. "
            "Scegli un altro modello o un altro motore nella pagina Motori e rimanda il messaggio."
        )
    return (
        f"{label} wrote its own planning about tools instead of an answer, so it could not do the work. "
        "Choose another model or engine on the Engines page, then send your message again."
    )


def unattended_stop(lang: str, label: str, leaked: bool) -> str:
    """D331: a run with no person in it (a routine, a check-in, a colleague's report) and no allowed engine left that did not fail the
    same way. A line, never a question: nobody is there to answer it."""
    if lang == "it":
        what = "ha scritto i propri ragionamenti sugli strumenti al posto della risposta" if leaked else "ha scritto le chiamate agli strumenti come testo invece di usarle"
        return (
            f"{label} {what}, e nella catena di questo assistente non c'è un altro motore consentito: il lavoro non è stato fatto. "
            "Scegli un altro modello o un altro motore nella pagina Motori; la prossima esecuzione riprova."
        )
    what = "wrote its own planning about tools instead of an answer" if leaked else "wrote its tool calls as text instead of using them"
    return (
        f"{label} {what}, and this assistant's chain has no other allowed engine, so the work was not done. "
        "Choose another model or engine on the Engines page; the next run tries again."
    )


def tools_as_text_after_tools(lang: str, label: str) -> str:
    """D116: the engine had already used a tool, then ended with a tool call written as text. Nothing is run or repeated."""
    if lang == "it":
        return f"{label} ha concluso con una chiamata a uno strumento scritta come testo; non è stato fatto altro."
    return f"{label} ended with a tool call written as text; nothing more was done."


def loop_stop(lang: str, switches: int) -> str:
    if lang == "it":
        return (
            f"In questo turno ho cambiato motore {switches} volte e anche l'ultimo si è fermato: "
            "mi fermo invece di provarne altri. Rimanda il messaggio tra poco."
        )
    return (
        f"I switched engines {switches} times in this turn and the last one stopped too, so I stopped "
        "instead of trying more. Send your message again in a moment."
    )


# What the person answers to the ask-first question.
_SWITCH = frozenset({"switch", "yes", "y", "ok", "okay", "go", "sure", "passa", "si", "sì", "vai", "certo"})
_WAIT = frozenset({"wait", "no", "n", "stop", "cancel", "aspetta", "attendi", "annulla"})


def parse_answer(text: str) -> tuple[str, str]:
    """('switch', ''), ('wait', ''), ('name', <what they wrote>) or ('unclear', '')."""
    said = " ".join((text or "").lower().replace('"', " ").replace(".", " ").replace("!", " ").split())
    if not said:
        return "unclear", ""
    if said in _SWITCH:
        return "switch", ""
    if said in _WAIT:
        return "wait", ""
    if len(said) <= 40:
        return "name", said
    return "unclear", ""


__all__ = ["AUTH", "TRANSIENT"]
