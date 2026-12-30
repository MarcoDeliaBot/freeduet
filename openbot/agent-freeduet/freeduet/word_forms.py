"""D471: when two words of the older messages are the same word (earlier_messages.py).

Four tiers, each worth less than the one before: the same word; the same stem (Italian and English endings, by a few
rules of our own, no model and no list of verbs); one typing slip away, only for a query word that no message holds; a
word of the short list below (the same thing in the other language, or a near synonym). The words come from
words.meaningful_words, so they are lower case and without accents. A word with a digit is matched only as it is: a code,
a number and a model name are never stemmed or corrected.

Light on purpose: a stem that is too short joins words that are not the same, so no rule leaves fewer than three letters.
"""

from __future__ import annotations

import itertools
from functools import lru_cache

EXACT, STEM, TYPO, LISTED = 1.0, 0.85, 0.7, 0.5

_STEM_MIN = 3
# Italian endings, longest first: what is cut is a verb's or a noun's ending, never a whole suffix that changes the meaning.
_IT = (
    "azioni", "azione", "amenti", "amento", "imenti", "imento", "eranno", "iranno", "assero", "avamo", "evamo", "ivamo",
    "avano", "evano", "ivano", "eremo", "iremo", "erebbe", "ando", "endo", "iamo", "ammo", "emmo", "immo", "erai",
    "irai", "era", "ira", "ato", "ata", "ati", "ate", "uto", "uta", "uti", "ute", "ito", "ita", "iti", "ite", "are",
    "ere", "ire", "ano", "ono", "ava", "eva", "iva", "avo", "evo", "ivo",
)
_VOWELS = "aeio"


def _italian(word: str) -> str:
    for ending in _IT:
        if word.endswith(ending) and len(word) - len(ending) >= 4:
            word = word[: -len(ending)]
            break
    else:
        if len(word) > _STEM_MIN and word[-1] in _VOWELS:
            word = word[:-1]
            if len(word) > _STEM_MIN and word[-1] == "i":  # "bacio", "baci"
                word = word[:-1]
    if len(word) > _STEM_MIN and word.endswith(("ch", "gh")):  # "banche", "banca"
        word = word[:-1]
    return word


def _english(word: str) -> str:
    if len(word) > 4 and word.endswith("ies"):
        word = word[:-3] + "y"
    elif len(word) > 4 and word.endswith(("ches", "shes", "sses", "xes")):
        word = word[:-2]
    elif len(word) > 3 and word.endswith("s") and not word.endswith(("ss", "us", "is")):
        word = word[:-1]
    for ending in ("ing", "ed"):
        if word.endswith(ending) and len(word) - len(ending) >= _STEM_MIN:
            word = word[: -len(ending)]
            if len(word) > _STEM_MIN and word[-1] == word[-2] and word[-1] not in "lsz":  # "planned", "plan"
                word = word[:-1]
            break
    if len(word) > 4 and word.endswith("our"):  # "colour", "color"
        word = word[:-3] + "or"
    if len(word) > _STEM_MIN and word.endswith("e"):
        word = word[:-1]
    return word


@lru_cache(maxsize=50_000)
def stems(word: str) -> frozenset[str]:
    """The stems of a word, by both sets of rules: a conversation mixes the two languages."""
    if not word.isascii() or not word.isalpha():
        return frozenset({word})
    return frozenset({_italian(word), _english(word)})


# Everyday things said in Italian and in English, and a few near synonyms. Kept short: each line is one meaning, and a word
# with a second common meaning is left out ("sale", "camera", "free", "nota"), and so is a word that nearly any message
# holds (price, day, week, booking, order): on the development set such words answered questions that had no answer.
_GROUPS = """
casa appartamento home house flat apartment
affitto rent rental noleggio
chiavi chiave keys
trasloco traslocatori movers removal
cucina kitchen
bagno bathroom
piastrelle tiles
idraulico plumber
falegname falegnameria carpenter joiner
muratore builder builders
imbianchino painter decorator
meccanico mechanic
veterinario vet veterinary
pediatra paediatrician pediatrician
commercialista accountant
fornitore supplier
cliente client customer
preventivo quote estimate offerta
fattura invoice bill
acconto caparra deposit
saldo balance
pagamento pagare payment pay paid
sconto discount
budget tetto
assicurazione polizza insurance premium
revisione inspection
gomme pneumatici tyres tires
freni brakes
macchina auto car
viaggio trip travel journey
volo voli flight flights
treno train
albergo hotel
traghetto ferry
ferie vacanze holiday holidays vacation
passaporto passport
scuola school
gita excursion outing
compito compiti homework
medico dottore doctor
vaccino vaccinazione vaccine vaccination jab
consegna delivery deliver
apertura apre aprire opening open opens
chiusura chiude chiuso closed close closes shut
colore colori colour color colors colours
misure dimensioni size sizes measurements
orario orari hours
lunedi monday mondays
martedi tuesday tuesdays
mercoledi wednesday wednesdays
giovedi thursday thursdays
venerdi friday fridays
sabato saturday saturdays
domenica sunday sundays
cane dog
gatto cat
piante plants
vicino vicini neighbour neighbor
padrone proprietario landlord owner
inquilino tenant
contratto contract
sito website site
foto fotografo photos photographer pictures
menu carta
torta torte cake cakes
pane bread
firma firmare firmato sign signed signature
spedire inviare send sent
relatore relatrice speaker keynote
sala stanza room hall
riunione assemblea meeting
partecipanti attendees participants guests
caldaia boiler
riparazione riparare repair fixed
connessione internet broadband wifi
"""


def _table() -> dict[str, frozenset[int]]:
    table: dict[str, set[int]] = {}
    for number, line in enumerate(_GROUPS.strip().splitlines()):
        for word in line.split():
            for stem in stems(word):
                table.setdefault(stem, set()).add(number)
    return {stem: frozenset(groups) for stem, groups in table.items()}


_LIST = _table()
# The first two letters of the stems of each meaning: an ending is cut or changed at the end only, so a word that shares a
# stem shares them, and no other word of a long conversation need be looked at.
_STARTS = {number: frozenset(stem[:2] for stem, groups in _LIST.items() if number in groups) for group in _LIST.values() for number in group}


def _listed(word: str) -> frozenset[int]:
    return frozenset().union(*(_LIST.get(stem, frozenset()) for stem in stems(word)))


def _one_slip(a: str, b: str) -> bool:
    """One letter left out, added or changed, or two neighbours swapped."""
    if len(a) > len(b):
        a, b = b, a
    if len(b) - len(a) > 1:
        return False
    at = 0
    while at < len(a) and a[at] == b[at]:
        at += 1
    if len(a) == len(b):
        return a[at + 1 :] == b[at + 1 :] or (a[at : at + 2] == b[at : at + 2][::-1] and a[at + 2 :] == b[at + 2 :])
    return a[at:] == b[at + 1 :]


TYPO_MIN = 5  # letters: shorter words are too close to each other
_TYPO_MAX = 40
TYPO_VOCABULARY = 20_000  # words of the messages, the newest first, among which a slip is looked for


# Words of a question that say how it is asked, not what about. Only the query drops them, and never all of them.
_ASKING = frozenset("""
quanto quanta quanti quante adesso entro dopo prima detto deciso avevamo avevo aveva avete deve devo dobbiamo possiamo
posso puoi stato stata stati fatto fatta nostri nostra quel
how much many long now did does ever again
""".split())


def asking(words: list[str]) -> list[str]:
    """The query's words without those that only ask."""
    return [word for word in words if word not in _ASKING] or words


def matches(asked: list[str], vocabulary: dict[str, None], exact: frozenset[str] = frozenset()) -> dict[str, dict[str, float]]:
    """For each word of the query, the words of the messages that stand for it, each with what it is worth.
    `vocabulary` holds the words of the messages, the newest first. A word in `exact` (a name) that a message holds is
    taken as it is: no form, no slip and no listed word stands beside it."""
    wanted = [word for word in asked if not (word in exact and word in vocabulary)]
    starts = {stem[:2] for word in wanted for stem in stems(word)}
    starts = starts.union(*(_STARTS[group] for word in wanted for group in _listed(word)))
    by_stem: dict[str, list[str]] = {}
    by_group: dict[int, list[str]] = {}
    for word in vocabulary:
        if word[:2] not in starts:
            continue
        for stem in stems(word):
            by_stem.setdefault(stem, []).append(word)
        for group in _listed(word):
            by_group.setdefault(group, []).append(word)
    recent = list(itertools.islice(vocabulary, TYPO_VOCABULARY))
    out: dict[str, dict[str, float]] = {}
    for word in asked:
        found: dict[str, float] = {}
        if word not in wanted:
            out[word] = {word: EXACT}
            continue
        for stem in stems(word):
            for other in by_stem.get(stem, ()):
                found[other] = STEM
        if word in vocabulary:
            found[word] = EXACT
        # A slip is looked for only when nothing else answers: a word that is there is never replaced by one like it.
        if not found and TYPO_MIN <= len(word) <= _TYPO_MAX and word.isalpha():
            for other in recent:
                if other[:1] == word[:1] and abs(len(other) - len(word)) <= 1 and other.isalpha() and _one_slip(word, other):
                    found[other] = TYPO
        for group in _listed(word):
            for other in by_group.get(group, ()):
                found.setdefault(other, LISTED)
        out[word] = found
    return out
