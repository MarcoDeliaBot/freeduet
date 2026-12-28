/**
 * D455: whether a learned skill fits a handed-over task. Pure: no model call, no file, no database.
 *
 * Stricter than the notes' score (`note-score.ts`): a wrong note is one of three a member reads, a wrong skill is
 * steps it is asked to follow. A skill missed here can still be picked with `/`, so a miss is preferred.
 *
 * THE RULE. (1) Only words that carry meaning count: the function words of the app's languages are left out, and so
 * are numbers, Japanese pairs that hold hiragana and Chinese pairs that hold a grammar character. (2) The task holds
 * two or more of the title's meaningful words (a title with one needs that one and one more from "when to use").
 * (3) The title words it holds weigh at least `TITLE_SHARE_MIN` of all of them, a word weighing `ln(1 + N / df)`
 * over the person's notes and skills (N of them, df holding it). With few or none, the words weigh about alike and
 * (1) and (2) still hold.
 */
import { noteWords, TASK_CHARS_MAX } from "../note-score";

/** The part of the title's weight a task must hold: two words of three, three of five, not two of four. */
export const TITLE_SHARE_MIN = 0.6;

/** Words that carry no subject, for each spaced language of the app (catalogs). Under three letters is never a word. */
const FUNCTION_WORDS = [
  // en
  "the and for are but not you all any can her was one our out had has have him his how its may who did get let put too use with this that these those from they them their there then than what when where which while will would could should about into over under some such only also just very more most other each been being were does your please",
  // it
  "che per con non una uno gli del della dei delle dello degli nel nella nei nelle sul sulla sui sulle dal dalla dai dalle alla allo alle agli tra fra come quando dove cosa chi quale quali questo questa questi queste quello quella quelli quelle sono era essere stato hai hanno abbiamo mio mia tuo tua suo sua nostro vostro loro anche ancora molto poco più meno solo ogni tutto tutta tutti tutte fare fai",
  // de
  "der die das den dem des ein eine einen einem einer eines und oder aber nicht mit für von vom zum zur bei aus auf über unter nach vor ist sind war sein hat haben wird werden kann können soll sollen ich wir ihr sie mein dein unser euer wie was wer wenn wann dass auch noch nur sehr mehr alle jede jeden bitte diese dieser dieses",
  // es
  "que por para con sin una uno unos unas los las del como cuando donde quien cual este esta estos estas ese esa esos esas aquel son era ser estar está han hay mis tus sus nuestro vuestro también muy más menos solo cada todo toda todos todas favor hacer haz",
  // fr
  "les des une aux pour par avec sans sur sous dans que qui quoi quand comme mais donc est sont été être avoir ont mon ton son mes tes ses notre votre leur leurs cette ces cet aussi très plus moins seulement chaque tout toute tous toutes fais faire veuillez",
  // pt
  "que por para com sem uma uns umas dos das nos nas aos pelo pela como quando onde quem qual este esta estes estas esse essa isso são era ser estar está tem têm meu minha teu seu sua nosso vosso também muito mais menos cada todo toda todos todas favor fazer faça não",
  // pl
  "dla nie jest są był była być oraz albo ale lub czy jak gdy kiedy gdzie co kto który która które ten ta to te tego tej tym przez przy pod nad przed bez się mnie mój moja twój nasz wasz ich także tylko bardzo więcej każdy wszystkie proszę",
  // tr
  "bir bu şu ve ile için ama veya gibi daha çok az her tüm bütün ben sen biz siz onlar benim senin bizim sizin olan olarak olur değil mi ne nasıl zaman nerede kim hangi lütfen göre kadar sonra önce",
  // ru
  "для что как это этот эта эти тот при или если когда где кто какой которая который которые был была было были быть есть нет все всё весь мой моя мои твой наш ваш его ему она они оно также только очень более менее каждый пожалуйста надо нужно мне нас вас про под над без",
  // ko
  "그리고 그러나 하지만 또는 대한 위해 때문 모든 매우 정말 해주세요 주세요 부탁해",
];
const STOP = new Set(FUNCTION_WORDS.flatMap((words) => [...noteWords(words)]));

const HIRAGANA = /\p{Script=Hiragana}/u;
const CHINESE_GRAMMAR =
  /[的了着吗呢吧啊呀么我你他她它们这那哪个和与或就都也还请把被帮什怎很又之其此]/u;

/** The words of a text that say what it is about. */
export function meaningfulWords(text: string): string[] {
  return [...noteWords(text)].filter(
    (word) =>
      !STOP.has(word) &&
      !/^\p{N}+$/u.test(word) &&
      !HIRAGANA.test(word) &&
      !CHINESE_GRAMMAR.test(word),
  );
}

/** The same word, or one with another short ending ("price", "prices"): four letters alike, at most two after. */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  return at >= 4 && a.length - at <= 2 && b.length - at <= 2;
}

export type SkillWords = { title: string; summary: string };

/**
 * How well each skill fits the task, in the order given; 0 is "does not fit". `notes`: the text of this person's
 * indexed notes, for the weights only.
 */
export function scoreSkills(
  task: string,
  skills: readonly SkillWords[],
  notes: readonly string[],
): number[] {
  const asked = meaningfulWords(task.slice(0, TASK_CHARS_MAX));
  const held = (word: string) => asked.some((other) => sameWord(word, other));
  const documents = [
    ...notes,
    ...skills.map((skill) => `${skill.title}\n${skill.summary}`),
  ].map(noteWords);
  const weight = (word: string) => {
    const df = documents.filter((words) => words.has(word)).length;
    return Math.log(1 + documents.length / Math.max(df, 1));
  };
  return skills.map((skill) => {
    const title = meaningfulWords(skill.title);
    const shared = title.filter(held);
    if (shared.length === 0 || shared.length < Math.min(2, title.length))
      return 0;
    const other = meaningfulWords(skill.summary).filter(
      (word) => !title.includes(word),
    );
    const more = other.filter(held).length;
    if (title.length === 1 && more === 0) return 0;
    const sum = (words: string[]) =>
      words.reduce((total, word) => total + weight(word), 0);
    const share = sum(shared) / sum(title);
    // The margin is for the rounding of the sums: three words of five is 0.6.
    if (share < TITLE_SHARE_MIN - 1e-9) return 0;
    // The title counts more: "when to use" only tells two skills apart.
    return 2 * share + (other.length ? more / other.length : 0);
  });
}
