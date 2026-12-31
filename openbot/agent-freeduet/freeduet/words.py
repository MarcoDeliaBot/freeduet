"""The words of a text that say what it is about: the rules of server/src/freeduet/words.ts (D456), in Python.

The server picks task notes with them; here they rank the older messages of a conversation (D463, earlier_messages.py).
The word lists are copies. tests/test_words.py reads words.ts and fails when a list differs, and both sides read
tests/fixtures/meaningful-words.json, so a change of a rule on one side fails the other.

One difference in how it is written: Python's `re` has no Unicode script classes, so the Chinese and Japanese letters are
ranges. Korean is split at spaces, as in words.ts, so a word with a particle is another word. Thai, Lao, Khmer and Burmese
have no spaces and no rule here: a run of them is one word, and only the same run matches it.
"""

from __future__ import annotations

import re
import unicodedata

_PLACEHOLDER = re.compile(r"\[(?:address|code|command|hidden|link|number|path|secret)\]")
_ACCENTS = re.compile("[\u0300-\u036f]")
# Han, Hiragana and Katakana, with the marks they share (the script extensions words.ts asks for).
_CJK_RANGES = (
    (0x3005, 0x3007), (0x3021, 0x3035), (0x3038, 0x303C), (0x3041, 0x309F), (0x30A1, 0x30FA), (0x30FC, 0x30FF),
    (0x31F0, 0x31FF), (0x3400, 0x4DBF), (0x4E00, 0x9FFF), (0xF900, 0xFAFF), (0x16FE2, 0x16FE3), (0x1AFF0, 0x1B16F),
    (0x20000, 0x3FFFF),
)


def _cjk(char: str) -> bool:
    code = ord(char)
    return code >= 0x3005 and any(low <= code <= high for low, high in _CJK_RANGES)


def note_words(text: str) -> list[str]:
    """The distinct words of a text, in the order they first stand: words of three characters or more, and pairs of
    characters for Chinese and Japanese."""
    plain = _PLACEHOLDER.sub(" ", unicodedata.normalize("NFKC", text)).lower()
    plain = unicodedata.normalize("NFC", _ACCENTS.sub("", unicodedata.normalize("NFD", plain)))
    words: dict[str, None] = {}
    run: list[str] = []
    cjk = False

    def close() -> None:
        if cjk:
            for at in range(1, len(run)):
                words[run[at - 1] + run[at]] = None
        elif len(run) >= 3:
            words["".join(run)] = None
        run.clear()

    for char in plain:
        if unicodedata.category(char)[0] not in "LMN":
            close()
            continue
        here = unicodedata.category(char)[0] in "LM" and _cjk(char)
        if run and here != cjk:
            close()
        cjk = here
        run.append(char)
    close()
    return list(words)


# Function words and brief words of each spaced language of the app. Under three letters is never a word.
LISTS = {
    "en": (
        "the and for are but not you all any can her was one our out had has have him his how its who did get "
        "let put too use with this that these those from they them their there then than what when where "
        "which while will would could should about into over under some such only also just very more most "
        "other each been being were does your please person ask asks asked want wants need needs user"
    ),
    "it": (
        "che per con non una uno gli del della dei delle dello degli nel nella nei nelle sul sulla sui sulle "
        "dal dalla dai dalle alla allo alle agli tra fra come quando dove cosa chi quale quali questo questa "
        "questi queste quello quella quelli quelle sono era essere hai hanno abbiamo mio mia tuo tua suo sua "
        "nostro vostro loro anche ancora molto poco più meno solo ogni tutto tutta tutti tutte fare fai "
        "persona chiede chiedi vuole bisogno richiede utente"
    ),
    "de": (
        "der die das den dem des ein eine einen einem einer eines und oder aber nicht mit für von vom zum zur "
        "bei aus auf über unter nach vor ist sind war sein hat haben wird werden kann können soll sollen ich "
        "wir ihr sie mein dein unser euer wie was wer wenn wann dass auch noch nur sehr mehr alle jede jeden "
        "bitte diese dieser dieses fragt bittet möchte will braucht benötigt nutzer"
    ),
    "es": (
        "que por para con sin una uno unos unas los las del como cuando donde quien cual este esta estos "
        "estas ese esa esos esas aquel son era ser estar está han hay mis tus sus nuestro vuestro también muy "
        "más menos solo cada todo toda todos todas favor hacer haz persona pide quiere necesita usuario"
    ),
    "fr": (
        "les des une aux pour par avec sans sur sous dans que qui quoi quand comme mais donc est sont été "
        "être avoir ont mon ton son mes tes ses notre votre leur leurs cette ces cet aussi très plus moins "
        "seulement chaque tout toute tous toutes fais faire veuillez personne demande veut besoin utilisateur"
    ),
    "pt": (
        "que por para com sem uma uns umas dos das nos nas aos pelo pela como quando onde quem qual este esta "
        "estes estas esse essa isso são era ser estar está tem têm meu minha teu seu sua nosso vosso também "
        "muito mais menos cada todo toda todos todas favor fazer faça não pessoa pede quer precisa usuário "
        "utilizador"
    ),
    "pl": (
        "dla nie jest są był była być oraz albo ale lub czy jak gdy kiedy gdzie co kto który która które ten "
        "ta to te tego tej tym przez przy pod nad przed bez się mnie mój moja twój nasz wasz ich także tylko "
        "bardzo więcej każdy wszystkie proszę osoba prosi chce potrzebuje użytkownik"
    ),
    "tr": (
        "bir bu şu ve ile için ama veya gibi daha çok az her tüm bütün ben sen biz siz onlar benim senin "
        "bizim sizin olan olarak olur değil mi ne nasıl zaman nerede kim hangi lütfen göre kadar sonra önce "
        "kişi ister istiyor istediğinde kullanıcı"
    ),
    "ru": (
        "для что как это этот эта эти тот при или если когда где кто какой которая который которые был была "
        "было были быть есть нет все всё весь мой моя мои твой наш ваш его ему она они оно также только очень "
        "более менее каждый пожалуйста надо нужно мне нас вас про под над без человек просит хочет нужен "
        "пользователь"
    ),
    "ko": (
        "그리고 그러나 하지만 또는 대한 위해 때문 모든 매우 정말 해주세요 주세요 부탁해 사용자 사용자가"
    ),
}
# Function words above that mean something in another of the app's languages ("mes" month, "über" the firm).
COLLIDING = (
    "mes uber war but era solo fare hat son todo favor hay sin pour dove sul die den can ton sur sous est "
    "mais par mon sem nas dos precisa jest ale ten pod most ile biz"
)
# The brief words of Japanese and Chinese: taken out whole, before the text is cut into pairs.
_CJK_BRIEF = re.compile("ユーザー|依頼|用户|使用者|要求|需要")
_HIRAGANA = re.compile("[\u3041-\u3096\u309d-\u309f]")
_CHINESE_GRAMMAR = re.compile("[的了着吗呢吧啊呀么我你他她它们这那哪个和与或就都也还请把被帮什怎很又之其此]")

_LISTED: dict[str, list[str]] = {}
for _language, _list in LISTS.items():
    for _word in note_words(_list):
        _LISTED.setdefault(_word, []).append(_language)
_SHARED = frozenset(note_words(COLLIDING))


def meaningful_words(text: str) -> list[str]:
    """The words of a text that say what it is about, in the order they first stand."""
    words = note_words(_CJK_BRIEF.sub(" ", unicodedata.normalize("NFKC", text)))
    written = {language for word in words if word not in _SHARED for language in _LISTED.get(word, ())}

    def carries(word: str) -> bool:
        listed = _LISTED.get(word)
        if listed and word not in _SHARED:
            return False
        if listed and any(language in written for language in listed):
            return False
        return not (all(unicodedata.category(char)[0] == "N" for char in word) or _HIRAGANA.search(word) or _CHINESE_GRAMMAR.search(word))

    return [word for word in words if carries(word)]
