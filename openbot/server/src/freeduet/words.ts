/**
 * The words of a text, for choosing which notes a member reads (`note-score.ts`, D446) and which learned skill fits a
 * task (`learned-skills/match.ts`, D455). Pure: no model call, no file, no database.
 *
 * WHICH CARRY MEANING (D456). Left out: function words of the app's languages, the words that "when to use" and a brief
 * are written with ("the person asks"), numbers, Japanese pairs that hold hiragana and Chinese pairs that hold a
 * grammar character. A word that is a function word in one language and means something in another (`COLLIDING`) is
 * left out only where the same text holds another function word of a language that lists it: "war" goes from a German
 * sentence and stays in "War report".
 */

/** The cleaning's own placeholders ("[number]", "[link]" ...): they are not words of the note. */
const PLACEHOLDER =
  /\[(?:address|code|command|hidden|link|number|path|secret)\]/g;
/**
 * The accents of Latin, Greek and Cyrillic letters, once split off by NFD. Only this block: a mark elsewhere
 * (a Japanese voicing mark, an Indian vowel sign) is part of the word.
 */
const ACCENTS = /[\u0300-\u036f]/g;
/** A letter or mark of Chinese or Japanese writing (not its punctuation). */
const CJK = "(?=[\\p{L}\\p{M}])[\\p{scx=Hani}\\p{scx=Hira}\\p{scx=Kana}]";
const TOKEN = new RegExp(
  `((?:${CJK})+)|((?:(?!${CJK})[\\p{L}\\p{M}\\p{N}])+)`,
  "gu",
);

/** The distinct words of a text. */
export function noteWords(text: string): Set<string> {
  const plain = text
    .normalize("NFKC")
    .replace(PLACEHOLDER, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(ACCENTS, "")
    .normalize("NFC");
  const words = new Set<string>();
  for (const [, cjk, word] of plain.matchAll(TOKEN)) {
    if (cjk) {
      const characters = Array.from(cjk);
      for (let at = 1; at < characters.length; at += 1)
        words.add(`${characters[at - 1]}${characters[at]}`);
    } else if (word && Array.from(word).length >= 3) words.add(word);
  }
  return words;
}

/** Function words and brief words of each spaced language of the app. Under three letters is never a word. */
const LISTS: Record<string, string> = {
  en: "the and for are but not you all any can her was one our out had has have him his how its who did get let put too use with this that these those from they them their there then than what when where which while will would could should about into over under some such only also just very more most other each been being were does your please person ask asks asked want wants need needs user",
  it: "che per con non una uno gli del della dei delle dello degli nel nella nei nelle sul sulla sui sulle dal dalla dai dalle alla allo alle agli tra fra come quando dove cosa chi quale quali questo questa questi queste quello quella quelli quelle sono era essere hai hanno abbiamo mio mia tuo tua suo sua nostro vostro loro anche ancora molto poco più meno solo ogni tutto tutta tutti tutte fare fai persona chiede chiedi vuole bisogno richiede utente",
  de: "der die das den dem des ein eine einen einem einer eines und oder aber nicht mit für von vom zum zur bei aus auf über unter nach vor ist sind war sein hat haben wird werden kann können soll sollen ich wir ihr sie mein dein unser euer wie was wer wenn wann dass auch noch nur sehr mehr alle jede jeden bitte diese dieser dieses fragt bittet möchte will braucht benötigt nutzer",
  es: "que por para con sin una uno unos unas los las del como cuando donde quien cual este esta estos estas ese esa esos esas aquel son era ser estar está han hay mis tus sus nuestro vuestro también muy más menos solo cada todo toda todos todas favor hacer haz persona pide quiere necesita usuario",
  fr: "les des une aux pour par avec sans sur sous dans que qui quoi quand comme mais donc est sont été être avoir ont mon ton son mes tes ses notre votre leur leurs cette ces cet aussi très plus moins seulement chaque tout toute tous toutes fais faire veuillez personne demande veut besoin utilisateur",
  pt: "que por para com sem uma uns umas dos das nos nas aos pelo pela como quando onde quem qual este esta estes estas esse essa isso são era ser estar está tem têm meu minha teu seu sua nosso vosso também muito mais menos cada todo toda todos todas favor fazer faça não pessoa pede quer precisa usuário utilizador",
  pl: "dla nie jest są był była być oraz albo ale lub czy jak gdy kiedy gdzie co kto który która które ten ta to te tego tej tym przez przy pod nad przed bez się mnie mój moja twój nasz wasz ich także tylko bardzo więcej każdy wszystkie proszę osoba prosi chce potrzebuje użytkownik",
  tr: "bir bu şu ve ile için ama veya gibi daha çok az her tüm bütün ben sen biz siz onlar benim senin bizim sizin olan olarak olur değil mi ne nasıl zaman nerede kim hangi lütfen göre kadar sonra önce kişi ister istiyor istediğinde kullanıcı",
  ru: "для что как это этот эта эти тот при или если когда где кто какой которая который которые был была было были быть есть нет все всё весь мой моя мои твой наш ваш его ему она они оно также только очень более менее каждый пожалуйста надо нужно мне нас вас про под над без человек просит хочет нужен пользователь",
  ko: "그리고 그러나 하지만 또는 대한 위해 때문 모든 매우 정말 해주세요 주세요 부탁해 사용자 사용자가",
};
/** Function words above that mean something in another of the app's languages ("mes" month, "über" the firm). */
const COLLIDING =
  "mes uber war but era solo fare hat son todo favor hay sin pour dove sul die den can ton sur sous est mais par mon sem nas dos precisa jest ale ten pod most ile biz";
/** The brief words of Japanese and Chinese: taken out whole, before the text is cut into pairs. */
const CJK_BRIEF = /ユーザー|依頼|用户|使用者|要求|需要/g;

const HIRAGANA = /\p{Script=Hiragana}/u;
const CHINESE_GRAMMAR =
  /[的了着吗呢吧啊呀么我你他她它们这那哪个和与或就都也还请把被帮什怎很又之其此]/u;

/** A function word, to the languages that list it. */
const LISTED = new Map<string, string[]>();
for (const [language, list] of Object.entries(LISTS))
  for (const word of noteWords(list))
    LISTED.set(word, [...(LISTED.get(word) ?? []), language]);
const SHARED = noteWords(COLLIDING);

/** The words of a text that say what it is about, in the order they first stand. */
export function meaningfulWords(text: string): string[] {
  const words = [...noteWords(text.normalize("NFKC").replace(CJK_BRIEF, " "))];
  const written = new Set(
    words.flatMap((word) => (SHARED.has(word) ? [] : (LISTED.get(word) ?? []))),
  );
  return words.filter((word) => {
    const listed = LISTED.get(word);
    if (listed && !SHARED.has(word)) return false;
    if (listed?.some((language) => written.has(language))) return false;
    return (
      !/^\p{N}+$/u.test(word) &&
      !HIRAGANA.test(word) &&
      !CHINESE_GRAMMAR.test(word)
    );
  });
}
