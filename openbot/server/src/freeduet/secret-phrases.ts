/**
 * D448: what `plainClip` (work-mirror.ts) does to a text before and around its other rules. Pure, no dependency.
 *
 * `visibleText` takes out characters that show nothing, and turns a control character into a space.
 * `hideSecrets` hides the VALUE that goes with a password word, in the twelve languages of the app.
 *
 * The shapes follow agent-freeduet: `password: x`, `password=x`, `"password": "x"` (masking.py) and "password for
 * <something> is x", in Italian too (checkpoints.py `redact`). This file goes further (more words, more languages, a
 * password in a sentence). The two are not the same list: agent-freeduet is not changed.
 *
 * It tries to hide, it is not a proof. The known misses are in docs/M1_PLAN.md section 379.
 *
 * TIME. Each password word is followed through at most `WINDOW` characters, and a value already inside a hidden span is
 * not measured again, so the time grows with the length.
 */

const HIDDEN = "[hidden]";

/** Characters that show nothing (soft hyphen, zero width, direction marks, tags, fillers). */
const INVISIBLE = /[\p{Default_Ignorable_Code_Point}\p{Cf}]/gu;
/**
 * A joiner or a variation selector that an emoji or a script needs: kept, so the person's text is not damaged. None of
 * these places is inside a Latin, Cyrillic or CJK word, so none can split a password word.
 */
const NEEDED =
  /(?<=[\p{Extended_Pictographic}\p{Emoji_Modifier}])\ufe0f|(?<=[\p{Extended_Pictographic}\p{Emoji_Modifier}]|\ufe0f)\u200d(?=\p{Extended_Pictographic})|(?<=[\p{sc=Arabic}\p{sc=Devanagari}\p{sc=Bengali}\p{sc=Tamil}\p{sc=Telugu}\p{sc=Malayalam}\p{sc=Sinhala}])[\u200c\u200d]/uy;

/** Control characters. Tab and the line breaks stay: they are spaces already. */
const CONTROL = /(?![\t\n\v\f\r])\p{Cc}/gu;

/** Latin, Cyrillic and Greek words that name a password or a key. `\p{L}` stands for the endings of a language. */
const STRONG = "passwords?|passwd|pwd|pw|passcode|passphrase|bearer";
const OLD = "api[_-]?keys?|keys?|tokens?|secrets?|authorization|pin|пин";
const FOREIGN = [
  "contrase[ñn]as?",
  "mots?[ -]de[ -]passe",
  "\\p{L}{0,20}(?:passw[oö]rt|kennwort)(?:er|es|e|s)?",
  "geheimzahl",
  "senhas?",
  "palavra[ -](?:passe|chave)",
  "has(?:ł(?:o|a|em|u|ami)|le|śle)",
  "[sş]ifre\\p{L}{0,8}",
  "парол\\p{L}{0,4}",
  "parola[ -]d[’']ordine",
].join("|");
/** Also ordinary words: only a value that looks like a secret is hidden after them. */
const WEAK =
  "codes?|codice|c[óo]digos?|kod(?:u|em)?|код(?:а|ом)?|chiave|claves?|cl[ée]s?|schl[üu]ssel|chaves?|pass|klucz(?:a|em)?|anahtar\\p{L}{0,6}|ключ(?:а|ом)?|parola\\p{L}{0,6}|segreto|secreto";

// Chinese, Japanese or Korean may touch a Latin word ("PIN码是"), so only letters of these alphabets and digits end it.
const LETTER = "[\\p{sc=Latin}\\p{sc=Cyrillic}\\p{sc=Greek}\\p{N}]";
const START = `(?<!${LETTER})`;
const END = `(?!${LETTER})`;
const WORDS = new RegExp(
  `${START}(?:(${STRONG})|(${OLD})|(${FOREIGN})|(${WEAK}))${END}`,
  "giu",
);
/** Chinese, Japanese and Korean: no spaces between words, so no word edges. */
const CJK_WORDS =
  /密码|密碼|口令|验证码|驗證碼|密钥|密鑰|パスワード|パスコード|パスフレーズ|暗証番号|認証コード|確認コード|秘密鍵|비밀\s?번호|패스워드|암호|비번|인증\s?번호/gu;
/** A word that names a password, anywhere: used to decide how a control character is read. */
const ANY_WORD = new RegExp(
  `${START}(?:${STRONG}|${OLD}|${FOREIGN})${END}|${CJK_WORDS.source}`,
  "iu",
);
const ONLY_WORD = new RegExp(`^(?:${STRONG}|${OLD}|${FOREIGN})$`, "iu");

/** How far after a password word its value is looked for. */
const WINDOW = 160;
/** The end of a sentence. A line break is not one: the value may be on the next line. */
const SENTENCE_END = /[.!?;](?=\s|$)|[。！？；]/u;

/** "is", in the languages that write it, and the signs that stand for it. */
const LINK =
  /[:=：＝]|=>|->|(?<![\p{L}\p{N}])(?:is|was|are|è|é|e['’]|era|sono|es|son|est|ist|war|lautet|são|será|jest|brzmi|это|—|–)(?![\p{L}\p{N}])/iu;
/** "to" is "is" in Polish only. In English it is a link only after a verb of changing ("set the password to x"). */
const POLISH_LINK = /(?<![\p{L}\p{N}])to(?![\p{L}\p{N}])/iu;
const CHANGE_TO = /(?<![\p{L}\p{N}])(?:set|changed?|reset|updated?)\b/iu;
/**
 * "password reset", "token budget": technical phrases, the whole list. The word only names a thing, so an "is" after it
 * gives the password only when what follows looks like one.
 */
const THING = new Set(
  (
    "reset page field form manager policy screen change prompt dialog button link email input recovery protection " +
    "strength rules requirements generator budget limit count rotation usage"
  ).split(" "),
);
/**
 * The only words that are NOT hidden right after an English password word. Any other word there is, as before D448.
 * Never after "is", ":" or "=".
 * ASCII edges before the word, as that rule had them: "èpin x" counts.
 */
export const FOLLOWERS: ReadonlySet<string> = new Set([
  ...THING,
  ..."protected for of del della".split(" "),
]);

/**
 * The words of the rule that was there before D448, and what it took as their value: the next word, after an optional
 * "is", sign and "bearer". Only one `\s*` can take a run of spaces, so the time grows with the length.
 */
const PLAIN_WORDS =
  /(?<![A-Za-z0-9])(?:password|passcode|passphrase|passwd|pwd|pin|pw|token|key|secret|bearer|authorization|api[_-]?key)(?![A-Za-z0-9_])/giu;
const PLAIN_VALUE =
  /(\s+(?:is|was|are)(?![A-Za-z0-9_]))?\s*([:=]\s*)?(?:bearer\s+)?(?=\S)/iy;
/** A sentence's own punctuation, and what may stand between the word and its value. */
const PUNCTUATION = /^[.,;:!?)\]}…'"”»]+$/u;
const DASH = /^[-—–("'“„«]{1,2}$/u;
/** How many words may stand between the password word and "is": "the password for the guest wifi is x". */
const WORDS_BEFORE_LINK = 7;

/** Skipped between "is" and the value. */
const FILLER = new Set(
  (
    "is was now still currently actually set to changed not this that the a an bearer ora adesso ancora la il lo " +
    "maintenant toujours le ahora todavía el jetzt noch nun der die das agora ainda o teraz nadal сейчас теперь " +
    "artık şimdi"
  ).split(" "),
);
const PLACEHOLDER =
  /^[:=：＝>"'“(<{./_-]*\[(?:hidden|code|command|link|address|path|secret|number)\]/;
const TRIM_START = /^[("'“„«‘「『《<{]+/u;
const TRIM_END = /(?<![)"'”»’」』》>}\],.;:!?…])[)"'”»’」』》>}\],.;:!?…]+$/u;
const QUOTES: Record<string, string> = {
  '"': '"',
  "'": "'",
  "“": "”",
  "„": "“",
  "«": "»",
  "‘": "’",
  "「": "」",
  "『": "』",
  "《": "》",
};

/** Letters and digits in one word. */
const MIXED = /(?=\S*\p{L})(?=\S*\d)\S{3}/u;

/** Whether a word reads like a password and not like a word of a sentence. */
function looksSecret(word: string, linked: boolean): boolean {
  const bare = word.replace(TRIM_START, "").replace(TRIM_END, "");
  if (bare.length < 3) return false;
  return (
    /\d/.test(bare) ||
    /\p{Ll}\p{Lu}/u.test(bare) ||
    /[!@#$%^&*_+=~]/.test(bare) ||
    (linked && /^\p{Lu}{4,}$/u.test(bare))
  );
}

type Span = [number, number];
type Token = { at: number; text: string };

/** `[^\s]+` from `at`. */
function runEnd(text: string, at: number, run: RegExp): number {
  run.lastIndex = at;
  return run.test(text) ? run.lastIndex : at;
}

/** Add a value that starts at `at`: a quoted value up to its closing quote, else the run of characters. */
function hide(spans: Span[], text: string, at: number, run: RegExp) {
  const last = spans[spans.length - 1];
  if (last && at >= last[0] && at < last[1]) return;
  let from = at;
  let end = -1;
  const closing = QUOTES[text[at] ?? ""];
  if (closing) {
    const found = text.slice(at + 1, at + 80).indexOf(closing);
    if (found > 0) {
      from = at + 1;
      end = at + 1 + found;
    }
  }
  if (end < 0) {
    while (from < text.length && /[("'“„«‘「『《<{]/u.test(text[from] ?? ""))
      from += 1;
    end = runEnd(text, from, run);
    const tail = TRIM_END.exec(text.slice(Math.max(from, end - 40), end))?.[0]
      .length;
    if (tail && end - tail > from) end -= tail;
  }
  if (end > from) spans.push([from, end]);
}

function tokens(part: string, offset: number, most: number): Token[] {
  const found: Token[] = [];
  for (const match of part.matchAll(/\S+/g)) {
    // A value glued to its sign ("password=x") starts after the sign.
    const sign = /^[:=：＝]+(?=.)/u.exec(match[0])?.[0].length ?? 0;
    found.push({
      at: offset + match.index + sign,
      text: match[0].slice(sign),
    });
    if (found.length >= most) break;
  }
  return found;
}

const NON_SPACE = /\S+/y;
/** A particle or "is" and then a value in ASCII: `afterCjkWord` takes that value. */
const PARTICLE_THEN_ASCII =
  /^\s?(?:码|碼|番号|번호)?(?:は|を|是|为|為|은|는|이|가|：)\s?["'「『]?[!-~]{3}/u;
const CJK_NEXT = /^\s?[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u;
/** In Chinese, Japanese and Korean text the value is the run of ASCII that follows. */
const ASCII_RUN = /[!-~]+/y;

/** The spans to hide after a Latin or Cyrillic password word that ends at `after`. */
function afterWord(
  spans: Span[],
  text: string,
  after: number,
  kind: "strong" | "old" | "foreign" | "weak",
  word: string,
) {
  let window = text.slice(after, after + WINDOW);
  const end = SENTENCE_END.exec(window);
  if (end) window = window.slice(0, end.index);
  const first = tokens(window, after, 4);
  const head = first[0];
  if (!head) return;
  const named = THING.has(head.text.toLowerCase().replace(TRIM_END, ""));
  let link = LINK.exec(window);
  if (!link) {
    if (/^(?:has|hasł|klucz|kod)/iu.test(word)) link = POLISH_LINK.exec(window);
    else if (CHANGE_TO.test(text.slice(Math.max(0, after - 40), after)))
      link = POLISH_LINK.exec(window);
  }
  if (
    link &&
    (window.slice(0, link.index).match(/\S+/g)?.length ?? 0) > WORDS_BEFORE_LINK
  )
    link = null;

  let values: Token[] = [];
  if (link) {
    const from = link.index + link[0].length;
    values = tokens(window.slice(from), after + from, 8);
    let index = 0;
    while (
      index < values.length &&
      (FILLER.has((values[index] as Token).text.toLowerCase()) ||
        /^[:=：＝>"'-]+$/u.test((values[index] as Token).text))
    )
      index += 1;
    values = values.slice(index, index + 4);
  }
  const chosen: Token[] = [];
  const value = values[0];
  // "tests pass: 137": after "pass" only letters mixed with digits are a password.
  const pass = word.toLowerCase() === "pass";
  if (value && !PLACEHOLDER.test(value.text)) {
    // "the password page is broken": after a thing, "is" alone does not say that a password follows.
    const plainIs = named && link !== null && !/[:=：＝]/u.test(link[0]);
    if (
      pass
        ? MIXED.test(value.text)
        : (kind !== "weak" && !plainIs) || looksSecret(value.text, true)
    )
      chosen.push(value);
  }
  // Anything near that reads like a password goes too: "password now hunter2", "senha nova Abc123".
  // After an ordinary word ("error code 404") only the next word counts, and only letters with digits, or four digits.
  const near =
    kind === "weak"
      ? first
          .slice(0, pass ? 0 : 1)
          .filter((token) => MIXED.test(token.text) || /\d{4}/.test(token.text))
      : first
          .slice(0, kind === "foreign" ? 2 : 3)
          .filter((token) => looksSecret(token.text, false));
  for (const token of [
    ...near,
    ...values
      .slice(1)
      .filter((token) => !pass && looksSecret(token.text, false)),
  ])
    if (!PLACEHOLDER.test(token.text)) chosen.push(token);
  chosen.sort((a, b) => a.at - b.at);
  for (const token of chosen) hide(spans, text, token.at, NON_SPACE);
}

/**
 * What the rule before D448 hid stays hidden: the word after an English password word. The exceptions are a word of
 * `FOLLOWERS`, punctuation, and an "is" of another language with a word after it (`afterWord` reads past it).
 * `endOf` gives the end of the run of non-space characters, measured once for each run.
 */
function nextWord(
  spans: Span[],
  text: string,
  after: number,
  endOf: (at: number) => number,
) {
  let at = after;
  // "password - x" goes on to x: a few dashes or quotes at most.
  for (let step = 0; step < 4; step += 1) {
    PLAIN_VALUE.lastIndex = at;
    const found = PLAIN_VALUE.exec(text);
    if (!found) return;
    const [whole, is, sign] = found;
    let from = at + whole.length;
    let to = endOf(from);
    // Enough of the value to say what it is: a run can be very long.
    const value = text.slice(from, Math.min(to, from + 40));
    if (PLACEHOLDER.test(value) || /^(?:is|was|are|['’]s)$/iu.test(value))
      return;
    if (
      PUNCTUATION.test(value) &&
      (from === after || value.length === 1) &&
      !DASH.test(value)
    )
      return;
    if (DASH.test(value) && !is && !sign) {
      at = to;
      continue;
    }
    if (!is && !sign) {
      const bare = value
        .replace(/^[-_./("'“„«‘[{<]+/u, "")
        .replace(TRIM_END, "")
        .toLowerCase();
      if (FOLLOWERS.has(bare)) return;
      // "password è x": `afterWord` hides x.
      if (
        LINK.exec(bare)?.[0] === bare &&
        /^\s+\S/u.test(text.slice(to, to + 8))
      )
        return;
    }
    const closing = QUOTES[value[0] ?? ""];
    if (closing) {
      const close = from + 1 + text.slice(from + 1, from + 80).indexOf(closing);
      // A quoted phrase goes up to its closing quote; a quote with more glued behind it goes whole.
      if (
        close > from + 1 &&
        (close >= to || /^[.,;:!?)]*$/u.test(text.slice(close + 1, to)))
      ) {
        spans.push([from + 1, close]);
        return;
      }
    }
    if (/[.,;]/.test(text[to - 1] ?? "") && to - 1 > from) to -= 1;
    const bracket = { "(": ")", "[": "]", "{": "}", "<": ">" }[value[0] ?? ""];
    if (bracket && text[to - 1] === bracket && to - 2 > from) to -= 1;
    while (from < to - 1 && /[-("'“„«‘「『《<{[]/u.test(text[from] ?? ""))
      from += 1;
    spans.push([from, to]);
    return;
  }
}

/** The spans to hide after a Chinese, Japanese or Korean password word that ends at `after`. */
function afterCjkWord(spans: Span[], text: string, after: number): boolean {
  let window = text.slice(after, after + 40);
  const end = SENTENCE_END.exec(window);
  if (end) window = window.slice(0, end.index);
  let found = 0;
  for (const match of window.matchAll(/[!-~]+/g)) {
    // The quote or the sign between the word and the value is not the value.
    const sign = /^[:="'(<[{-]+/.exec(match[0])?.[0].length ?? 0;
    const value = match[0].slice(sign);
    if (value.length < 3 || PLACEHOLDER.test(match[0])) continue;
    if (found === 0 || looksSecret(value, false))
      hide(spans, text, after + match.index + sign, ASCII_RUN);
    found += 1;
    if (found >= 3) break;
  }
  return found > 0;
}

/** `text` with the values that follow a password word replaced by `[hidden]`. Doing it twice changes nothing. */
export function hideSecrets(text: string): string {
  const spans: Span[] = [];
  for (const match of text.matchAll(WORDS)) {
    const [word, strong, old, foreign] = match;
    const after = match.index + word.length;
    if (CJK_NEXT.test(text.slice(after, after + 2)))
      afterCjkWord(spans, text, after);
    else
      afterWord(
        spans,
        text,
        after,
        strong ? "strong" : old ? "old" : foreign ? "foreign" : "weak",
        word,
      );
  }
  let runFrom = 0;
  let runTo = 0;
  const endOf = (at: number) => {
    if (at < runFrom || at >= runTo) {
      runFrom = at;
      runTo = runEnd(text, at, NON_SPACE);
    }
    return runTo;
  };
  for (const match of text.matchAll(PLAIN_WORDS)) {
    const after = match.index + match[0].length;
    // "passwordは x": the Chinese, Japanese or Korean rule hides x, so the particle stays.
    if (
      PARTICLE_THEN_ASCII.test(text.slice(after, after + 12)) &&
      afterCjkWord(spans, text, after)
    )
      continue;
    nextWord(spans, text, after, endOf);
  }
  for (const match of text.matchAll(CJK_WORDS))
    afterCjkWord(spans, text, match.index + match[0].length);
  if (spans.length === 0) return text;
  spans.sort((a, b) => a[0] - b[0]);
  let out = "";
  let written = 0;
  for (let index = 0; index < spans.length; ) {
    const from = (spans[index] as Span)[0];
    let to = (spans[index] as Span)[1];
    for (index += 1; index < spans.length; index += 1) {
      const next = spans[index] as Span;
      if (next[0] > to) break;
      to = Math.max(to, next[1]);
    }
    out += `${text.slice(written, from)}${HIDDEN}`;
    written = to;
  }
  return out + text.slice(written);
}

/** Without the characters that show nothing. */
function withoutInvisible(text: string): string {
  return text.replace(INVISIBLE, (char, at: number) => {
    NEEDED.lastIndex = at;
    return NEEDED.test(text) ? char : "";
  });
}

/**
 * `text` as the rules must read it: nothing invisible in it, and a control character as a space, so it does not join two
 * words. One exception: where a space would break what a rule looks for (a password word, a password, a number, an
 * address cut in two by a control character), the pieces are joined instead. `sensitive` says whether a rule would
 * act on the joined piece.
 */
export function visibleText(
  text: string,
  sensitive: (joined: string) => boolean,
): string {
  const seen = withoutInvisible(text);
  CONTROL.lastIndex = 0;
  if (!CONTROL.test(seen)) return seen;
  const aboutPasswords =
    ANY_WORD.test(seen.replace(CONTROL, "")) ||
    ANY_WORD.test(seen.replace(CONTROL, " "));
  return seen
    .split(/(\s+)/)
    .map((piece) => {
      const spaced = piece.replace(CONTROL, " ");
      if (spaced === piece) return piece;
      const joined = piece.replace(CONTROL, "");
      if (ONLY_WORD.test(joined)) return joined;
      // "password<control>hunter2": the word stands alone once spaced, so the rule finds the value.
      if (ANY_WORD.test(spaced)) return spaced;
      return aboutPasswords || sensitive(joined) ? joined : spaced;
    })
    .join("");
}
