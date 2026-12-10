/**
 * D321: what a reply reads as, in pieces a local speech server can say one after the other.
 *
 * Pure, so the cleaning, the splitting and the language guess are tested without a browser. The reply is
 * Markdown: bold marks and headings go, a link keeps its words, a code block and a web address are dropped
 * (read aloud they are noise), and a list mark is not said. Each sentence gets a language by a small
 * stop-word score (a word shared by two languages counts for none, and a change of language needs a clear lead, D324) among the languages the voice has; a sentence with no clear winner takes the previous
 * sentence's language, and the first one takes the app's.
 */

export type SpeakChunk = { text: string; lang: string };

/** Very common words that say which language a sentence is in. Lower case, accents kept. */
const STOP_WORDS: Readonly<Record<string, readonly string[]>> = {
  en: "the and is are was were to of in that it for with as on be this you your have has not but they what which we i can will do does how from or an at my me would should could there their about".split(
    " ",
  ),
  it: "il lo la le gli un una uno di del della dei delle che e è sono sei siamo per con non ma come più questo questa quello in da su si mi ti ci ho hai ha abbiamo hanno anche molto bene cosa dove quando perché grazie ciao prima poi io tu lui lei noi voi loro al nel alla a o ed ad se ne sì già però quale quali vuoi voglio puoi posso può dimmi fammi questi queste nelle nei sul sulla sulle dal dalla dalle dai degli ai alle mio mia tuo tua suo sua cui quindi allora ancora sempre mai oggi ora qui dopo".split(
    " ",
  ),
  es: "el la los las un una unos unas de del que y es son está están por con no pero como más esto esta eso en se me te nos lo al muy bien qué dónde cuándo porque gracias hola yo tú usted ellos para".split(
    " ",
  ),
  fr: "le la les un une des du de et est sont pas pour avec mais comme plus ce cette ces dans que qui je tu il elle nous vous ils elles au aux très bien quoi où quand parce merci bonjour être avoir suis".split(
    " ",
  ),
  pt: "o a os as um uma uns umas de do da dos das que e é são não para com mas como mais isto isso esta este em se me te nos muito bem o que onde quando porque obrigado olá eu você ele ela nós eles estou está".split(
    " ",
  ),
};

const WORD_SETS: Readonly<Record<string, ReadonlySet<string>>> =
  Object.fromEntries(
    Object.entries(STOP_WORDS).map(([language, words]) => [
      language,
      new Set(words),
    ]),
  );

/** Words of a sentence, lower case, letters and apostrophes (l'amico reads as l and amico). */
function wordsOf(sentence: string): string[] {
  return sentence.toLowerCase().match(/[\p{L}]+/gu) ?? [];
}

/**
 * The language of one sentence among `languages`, or null when no one stands clear: the best score must
 * be above zero and above every other language's.
 *
 * D324: a word that is in the lists of two or more of `languages` (a, o, se, e, de, que ...) says nothing
 * and scores for none. With `current` (the language the sentence before was read in, or the app's for the
 * first), a different language wins only with at least `SWITCH_LEAD` points more than `current` has; else
 * the result is null and the caller keeps its language.
 */
export const SWITCH_LEAD = 2;

export function guessLanguage(
  sentence: string,
  languages: readonly string[],
  current?: string,
): string | null {
  const words = wordsOf(sentence);
  const known = languages.filter((language) => WORD_SETS[language]);
  const scores = new Map<string, number>();
  for (const language of known) {
    const set = WORD_SETS[language] as ReadonlySet<string>;
    let score = 0;
    for (const word of words) {
      if (!set.has(word)) continue;
      const shared = known.some(
        (other) => other !== language && WORD_SETS[other]?.has(word),
      );
      if (!shared) score++;
    }
    scores.set(language, score);
  }
  let best: string | null = null;
  let bestScore = 0;
  let tie = false;
  for (const [language, score] of scores) {
    if (score > bestScore) {
      best = language;
      bestScore = score;
      tie = false;
    } else if (score === bestScore && score > 0) {
      tie = true;
    }
  }
  if (tie || best === null) return null;
  if (
    current !== undefined &&
    best !== current &&
    scores.has(current) &&
    bestScore - (scores.get(current) ?? 0) < SWITCH_LEAD
  )
    return null;
  return best;
}

/** The reply as plain lines of words: one line per paragraph, list item or heading. */
export function plainLines(markdown: string): string[] {
  return markdown
    .replace(/```[\s\S]*?(?:```|$)/g, "\n")
    .replace(/~~~[\s\S]*?(?:~~~|$)/g, "\n")
    .split("\n")
    .filter((line) => !/^\s*\|/.test(line))
    .map((line) =>
      line
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/https?:\/\/\S*[^\s.,;:!?)\]]/g, " ")
        .replace(/\bwww\.\S+/g, " ")
        .replace(/`([^`]*)`/g, "$1")
        .replace(/^\s{0,3}#{1,6}\s+/, "")
        .replace(/^\s*>\s?/, "")
        .replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, "")
        .replace(/^\s*(?:[-*_]\s*){3,}$/, " ")
        .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, "$1")
        .replace(/[*_~#]+/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((line) => /[\p{L}\p{N}]/u.test(line));
}

/** Sentences of one line, split after . ! ? or an ellipsis that is followed by a space. */
function sentencesOf(line: string): string[] {
  return line
    .split(/(?<=[.!?…。])\s+/u)
    .map((sentence) => sentence.trim())
    .filter((sentence) => /[\p{L}\p{N}]/u.test(sentence));
}

/** A sentence longer than `max` is cut at the last comma or space before it. */
function cut(sentence: string, max: number): string[] {
  const out: string[] = [];
  let rest = sentence;
  while (rest.length > max) {
    const window = rest.slice(0, max);
    const at = Math.max(
      window.lastIndexOf(", "),
      window.lastIndexOf("; "),
      window.lastIndexOf(" "),
    );
    const end = at > max / 2 ? at + 1 : max;
    out.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trim();
  }
  if (rest) out.push(rest);
  return out;
}

export const CHUNK_SOFT_LIMIT = 280;
export const CHUNK_HARD_LIMIT = 500;

/**
 * The reply as chunks to say in order. The first chunk is one sentence, so the voice starts soon; later
 * sentences of the same language are joined up to `CHUNK_SOFT_LIMIT` characters so a long reply is a few
 * requests and not one for every sentence. A chunk never holds two languages and never passes the
 * server's 600 characters.
 */
export function speakableChunks(
  markdown: string,
  options: { languages: readonly string[]; appLanguage: string },
): SpeakChunk[] {
  const { languages } = options;
  if (languages.length === 0) return [];
  const first = languages.includes(options.appLanguage)
    ? options.appLanguage
    : languages[0];
  const sentences: SpeakChunk[] = [];
  let previous = first;
  for (const line of plainLines(markdown)) {
    for (const sentence of sentencesOf(line)) {
      const lang = guessLanguage(sentence, languages, previous) ?? previous;
      previous = lang;
      for (const piece of cut(sentence, CHUNK_HARD_LIMIT))
        sentences.push({ text: piece, lang });
    }
  }
  const chunks: SpeakChunk[] = [];
  for (const sentence of sentences) {
    const last = chunks[chunks.length - 1];
    if (
      chunks.length > 1 &&
      last &&
      last.lang === sentence.lang &&
      last.text.length + 1 + sentence.text.length <= CHUNK_SOFT_LIMIT
    ) {
      last.text = `${last.text} ${sentence.text}`;
    } else {
      chunks.push({ ...sentence });
    }
  }
  return chunks;
}
