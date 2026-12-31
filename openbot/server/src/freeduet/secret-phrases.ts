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
 * The ones that stay, so the person's text is not damaged: an emoji's selector, joiner and keycap, the tag letters of a
 * flag, the selector that picks the shape of a Han character, the Arabic number and verse signs, and the joiners of
 * Arabic and Indian scripts. None of these places is inside a password word, except a selector between two Han
 * characters, which the Chinese, Japanese and Korean words allow for.
 */
const NEEDED = new RegExp(
  [
    "(?<=[\\p{Extended_Pictographic}\\p{Emoji_Modifier}])\\ufe0f",
    "(?<=[#*0-9])\\ufe0f(?=\\u20e3)",
    "(?<=[\\p{Extended_Pictographic}\\p{Emoji_Modifier}]|\\ufe0f)\\u200d(?=\\p{Extended_Pictographic})",
    "(?<=\\u{1f3f4}[\\u{e0020}-\\u{e007e}]{0,12})[\\u{e0020}-\\u{e007f}]",
    "(?<=\\p{sc=Han})[\\ufe00-\\ufe0f\\u{e0100}-\\u{e01ef}]",
    "[\\u0600-\\u0605\\u06dd\\u070f\\u08e2]",
    `(?<=[${[
      "Arabic",
      "Devanagari",
      "Bengali",
      "Gurmukhi",
      "Gujarati",
      "Oriya",
      "Tamil",
      "Telugu",
      "Kannada",
      "Malayalam",
      "Sinhala",
    ]
      .map((script) => `\\p{scx=${script}}`)
      .join("")}])[\\u200c\\u200d]`,
  ].join("|"),
  "uy",
);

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
  "palavra[ -]passe",
  "has(?:ł(?:o|a|em|u|ami)|le|śle)",
  "[sş]ifre\\p{L}{0,8}",
  "парол\\p{L}{0,4}",
  "parola[ -]d[’']ordine",
].join("|");
/** Also ordinary words: only a value that looks like a secret is hidden after them. */
const WEAK =
  "codes?|codice|c[óo]digos?|kod(?:u|em)?|код(?:а|ом)?|chiave|claves?|cl[ée]s?|schl[üu]ssel|palavra[ -]chave|chaves?|pass|klucz(?:a|em)?|anahtar\\p{L}{0,6}|ключ(?:а|ом)?|parola\\p{L}{0,6}|segreto|secreto";

// Chinese, Japanese or Korean may touch a Latin word ("PIN码是"), so only letters of these alphabets and digits end it.
const LETTER = "[\\p{sc=Latin}\\p{sc=Cyrillic}\\p{sc=Greek}\\p{N}]";
const START = `(?<!${LETTER})`;
const END = `(?!${LETTER})`;
const WORDS = new RegExp(
  `${START}(?:(${STRONG})|(${OLD})|(${FOREIGN})|(${WEAK}))${END}`,
  "giu",
);
/** Chinese, Japanese and Korean: no spaces between words, so no word edges. */
const CJK_SOURCE = (
  "密码 密碼 口令 验证码 驗證碼 密钥 密鑰 パスワード パスコード パスフレーズ 暗証番号 認証コード 確認コード 秘密鍵 " +
  "비밀번호 패스워드 암호 비번 인증번호"
)
  .split(" ")
  .map((word) => [...word].join("[\\ufe00-\\ufe0f\\u{e0100}-\\u{e01ef}]*"))
  .join("|")
  // Korean also writes two of them with a space.
  .replace(/(밀|증)(\[[^\]]*\]\*)/gu, "$1$2\\s?");
const CJK_WORDS = new RegExp(CJK_SOURCE, "gu");
/** A word that names a password, anywhere: used to decide how a control character is read. */
const ANY_WORD = new RegExp(
  `${START}(?:${STRONG}|${OLD}|${FOREIGN})${END}|${CJK_SOURCE}`,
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
  /(?<![A-Za-z0-9])(?:password|passcode|passphrase|passwd|pwd|pin|pw|token|key|secret|bearer|authorization|api[_-]?key)(?![A-Za-z0-9_])/gi;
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
/**
 * Already hidden by a rule: whatever signs, quotes and opening brackets stand before it, and then a space, punctuation,
 * Chinese, Japanese or Korean, or the end. "[hidden]abc" is not one. A clip may have cut it short ("[hidd…").
 */
const PLACEHOLDER =
  /^[:=：＝>"'“”„«»‘’「」『』《》<{([./_-]*\[(?:(?:hidden|code|command|link|address|path|secret|number)\](?=[^\p{sc=Latin}\p{sc=Cyrillic}\p{sc=Greek}\p{N}\s]*(?:$|\s|[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]))|[a-z]{0,7}(?:…|\.\.\.)$)/u;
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

/**
 * The common states of a password, in the languages that write "is". After a password word of the other rules and its
 * "is", one of these is not the password: without this list "La password è scaduta" lost the word for good.
 */
const STATES = new Set(
  [
    "expired wrong correct short weak missing required changed valid invalid empty same",
    "scaduta scaduto sbagliata errata corretta giusta corta debole mancante obbligatoria richiesta cambiata modificata valida invalida vuota stessa",
    "caducada expirada incorrecta equivocada correcta corta débil obligatoria requerida cambiada válida inválida vacía misma",
    "expirée expiré incorrect incorrecte fausse correct correcte courte court faible manquant manquante obligatoire requis requise changé modifié valide invalide vide même",
    "abgelaufen falsch richtig korrekt kurz schwach erforderlich geändert gültig ungültig leer gleich",
    "expirada incorreta errada correta curta fraca obrigatória necessária alterada mudada válida inválida vazia mesma",
    "błędne niepoprawne poprawne krótkie słabe wymagane zmienione ważne nieważne puste",
    "неверный неправильный правильный короткий слабый обязателен изменён изменен действителен недействителен пустой просрочен",
  ]
    .join(" ")
    .split(" "),
);
/** "too short", "non valida": read past only when a state follows. */
const BEFORE_STATE = new Set(
  "too very not non troppo molto demasiado muy no trop très pas zu sehr nicht muito não za bardzo nie слишком не".split(
    " ",
  ),
);

/** Whether `values` starts with a state, written as a word of a sentence. */
function isState(values: readonly Token[]): boolean {
  const word = (token: Token | undefined) =>
    token?.text.replace(TRIM_END, "") ?? "";
  const first = word(values[0]);
  return STATES.has(BEFORE_STATE.has(first) ? word(values[1]) : first);
}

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
    const tail = TRIM_END.exec(text.slice(Math.max(from, end - 40), end))?.[0];
    // "[x]" keeps its closing bracket inside what is hidden, so no odd bracket is left.
    const cut = text[from] === "[" ? tail?.replace(/^\]/, "") : tail;
    if (cut && end - cut.length > from) end -= cut.length;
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
/** A value among Chinese, Japanese or Korean: letters of any other script, digits and signs, "Müller9" whole. */
const VALUE_CHAR =
  "[^\\s\\p{scx=Han}\\p{scx=Hiragana}\\p{scx=Katakana}\\p{scx=Hangul}\\u3000-\\u303f\\uff00-\\uffef\\u2010-\\u2027]";
/** A particle or "is" and then such a value: `afterCjkWord` takes it. */
const PARTICLE_THEN_VALUE = new RegExp(
  `^\\s?(?:码|碼|番号|번호)?(?:は|を|是|为|為|은|는|이|가|：)\\s?["'「『]?${VALUE_CHAR}{3}`,
  "u",
);
const CJK_NEXT = /^\s?[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u;
const CJK_VALUE = new RegExp(`${VALUE_CHAR}+`, "gu");
const CJK_VALUE_AT = new RegExp(`${VALUE_CHAR}+`, "uy");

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
  // Cleaned before: this word is done. Looking further would take more of the text at every pass.
  if (value && PLACEHOLDER.test(value.text)) return;
  const state = link !== null && !/[:=：＝]/u.test(link[0]) && isState(values);
  // After "is", signs alone ("pin («è»)") are no value.
  const signs =
    value &&
    link !== null &&
    !/[:=：＝]/u.test(link[0]) &&
    !/[\p{L}\p{N}]/u.test(value.text);
  if (value && !state && !signs) {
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
      // "password è x": `afterWord` hides x. One accented letter is never a password; every longer word of another
      // language is hidden here, as before D448.
      if (/^[èé]$/u.test(bare) && /^\s+\S/u.test(text.slice(to, to + 8)))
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
    // Signs only, or "[x]": the whole of it, so no odd bracket is left.
    if (value.startsWith("[") || !/[\p{L}\p{N}]/u.test(value)) {
      spans.push([from, to]);
      return;
    }
    const bracket = { "(": ")", "{": "}", "<": ">" }[value[0] ?? ""];
    if (bracket && text[to - 1] === bracket && to - 2 > from) to -= 1;
    const start = from;
    while (from < to - 1 && /[-("'“„«‘「『《<{]/u.test(text[from] ?? ""))
      from += 1;
    // What opened it and closes it again stays, both.
    if (from > start)
      while (to - 1 > from && /[)}>"'”“»’」』》]/u.test(text[to - 1] ?? ""))
        to -= 1;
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
  for (const match of window.matchAll(CJK_VALUE)) {
    // The quote or the sign between the word and the value is not the value.
    const sign = /^[:="'(<{-]+/.exec(match[0])?.[0].length ?? 0;
    const value = match[0].slice(sign);
    // Cleaned before: it counts as the value found, or the next word would go at the next pass.
    if (PLACEHOLDER.test(match[0])) {
      found += 1;
      continue;
    }
    if (value.length < 3) continue;
    if (found === 0 || looksSecret(value, false))
      hide(spans, text, after + match.index + sign, CJK_VALUE_AT);
    found += 1;
    if (found >= 3) break;
  }
  return found > 0;
}

const SPACE_AT = /\s/;

/**
 * A hidden span grows to the whole run of characters around it when a rule of the caller's would hide that run: with
 * part of it gone, the rest of a path or a key would no longer look like one.
 */
function wholeRuns(
  spans: Span[],
  text: string,
  hidesRun: (run: string) => boolean,
) {
  let from = 0;
  let to = 0;
  let whole = false;
  for (const span of spans) {
    if (span[0] >= to) {
      from = span[0];
      while (from > to && !SPACE_AT.test(text[from - 1] ?? "")) from -= 1;
      // A space inside the span (a quoted phrase) is not the start of the run.
      to = Math.max(span[1], runEnd(text, span[0], NON_SPACE));
      whole = hidesRun(text.slice(from, to));
    }
    if (whole) {
      span[0] = Math.min(span[0], from);
      span[1] = Math.max(span[1], to);
    }
  }
}

/** `text` with the values that follow a password word replaced by `[hidden]`. */
export function hideSecrets(
  text: string,
  hidesRun: (run: string) => boolean = () => false,
): string {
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
      PARTICLE_THEN_VALUE.test(text.slice(after, after + 12)) &&
      afterCjkWord(spans, text, after)
    )
      continue;
    nextWord(spans, text, after, endOf);
  }
  for (const match of text.matchAll(CJK_WORDS))
    afterCjkWord(spans, text, match.index + match[0].length);
  if (spans.length === 0) return text;
  spans.sort((a, b) => a[0] - b[0]);
  wholeRuns(spans, text, hidesRun);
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

/** Spaces between pieces. Not U+FEFF, which JavaScript counts as one and which shows nothing. */
const BETWEEN = /([^\S\ufeff]+)/;

/**
 * `text` as the rules must read it: nothing invisible in it, and a control character as a space, so it does not join two
 * words. In both cases the choice goes the other way where it lets a rule see something: pieces a control character cut
 * apart are joined ("pass<control>word", a number, an address), and pieces that an invisible character stood between
 * stay apart when only then a rule acts on them ("token<zero width>Abc123"). `sensitive` says whether one would.
 */
export function visibleText(
  text: string,
  sensitive: (piece: string) => boolean,
): string {
  const seen = text
    .split(BETWEEN)
    .map((piece) => {
      const joined = withoutInvisible(piece);
      if (joined === piece || ONLY_WORD.test(joined) || sensitive(joined))
        return joined;
      const spaced = piece.replace(INVISIBLE, (char, at: number) => {
        NEEDED.lastIndex = at;
        return NEEDED.test(piece) ? char : " ";
      });
      return sensitive(spaced) ? spaced : joined;
    })
    .join("");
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
      if (sensitive(joined)) return joined;
      return aboutPasswords && !sensitive(spaced) ? joined : spaced;
    })
    .join("");
}
