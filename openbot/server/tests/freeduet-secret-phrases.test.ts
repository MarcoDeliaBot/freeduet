/**
 * D448: the value that goes with a password word is hidden, in the app's twelve languages; characters that show nothing
 * do not get it through; and the time grows with the length. Every "secret" here is invented.
 */
import { describe, expect, test } from "bun:test";
import { cleanNoteText, NOTE_INPUT_CHARS_MAX } from "../src/freeduet/notebook";
import { FOLLOWERS, hideSecrets } from "../src/freeduet/secret-phrases";
import { plainClip } from "../src/freeduet/work-mirror";

/** Invented values, put together at run time so no line reads like a real credential. */
const WORD = ["Segre", "ta1"].join("");
const LOWER = ["hun", "ter2"].join("");
const PLAIN = ["gira", "sole"].join("");
const DIGITS = ["48", "21"].join("");

const HIDDEN: Record<string, Array<[string, string]>> = {
  en: [
    [`the password is ${LOWER}`, LOWER],
    [`my password for the site is ${LOWER}`, LOWER],
    [`my password for the guest wifi of the office is ${PLAIN}`, PLAIN],
    [`password: ${PLAIN}`, PLAIN],
    [`PASSWORD=${LOWER}`, LOWER],
    [`DB_PASSWORD=${PLAIN}`, PLAIN],
    [`"password": "two ${PLAIN} words"`, PLAIN],
    [`password ${PLAIN}`, PLAIN],
    [`the password is now ${PLAIN}`, PLAIN],
    [`I changed the password to ${LOWER}`, LOWER],
    [`set the password to ${PLAIN}`, PLAIN],
    [`the password\nis ${LOWER}`, LOWER],
    [`password:\n${LOWER}`, LOWER],
    [`the PIN is ${DIGITS}`, DIGITS],
    [`Authorization: Bearer ${PLAIN}`, PLAIN],
    [`pass: ${LOWER}`, LOWER],
    [`password:${" ".repeat(300)}${PLAIN}`, PLAIN],
  ],
  it: [
    [`la password è ${WORD}`, WORD],
    [`la password del sito è ${PLAIN}`, PLAIN],
    [`la password di accesso al pannello e' ${PLAIN}`, PLAIN],
    [`il codice/PIN è ${DIGITS}`, DIGITS],
    [`il codice di accesso è ${DIGITS}`, DIGITS],
    [`la parola d'ordine è ${PLAIN}`, PLAIN],
  ],
  es: [
    [`la contraseña es ${PLAIN}`, PLAIN],
    [`mi contraseña del correo es ${PLAIN}`, PLAIN],
    [`la clave es ${WORD}`, WORD],
  ],
  fr: [
    [`le mot de passe est ${PLAIN}`, PLAIN],
    [`mon mot de passe pour le site est ${PLAIN}`, PLAIN],
    [`mot de passe : ${PLAIN}`, PLAIN],
    [`le code est ${DIGITS}`, DIGITS],
  ],
  de: [
    [`das Passwort ist ${PLAIN}`, PLAIN],
    [`das WLAN-Passwort für das Büro lautet ${PLAIN}`, PLAIN],
    [`Kennwort: ${PLAIN}`, PLAIN],
  ],
  pt: [
    [`a senha é ${PLAIN}`, PLAIN],
    [`a palavra-passe do site é ${PLAIN}`, PLAIN],
    [`senha nova ${WORD}`, WORD],
  ],
  pl: [
    [`hasło to ${PLAIN}`, PLAIN],
    [`moje hasło do strony to ${PLAIN}`, PLAIN],
    [`hasłem jest ${PLAIN}`, PLAIN],
  ],
  tr: [
    [`şifre ${WORD}`, WORD],
    [`şifrem: ${PLAIN}`, PLAIN],
    [`Şifreniz ${LOWER} olarak ayarlandı`, LOWER],
  ],
  ru: [
    [`пароль: ${PLAIN}`, PLAIN],
    [`мой пароль от сайта — ${PLAIN}`, PLAIN],
    [`пароль это ${PLAIN}`, PLAIN],
    [`код ${DIGITS}`, DIGITS],
  ],
  zh: [
    [`密码是${PLAIN}`, PLAIN],
    [`网站的密码是 ${LOWER}`, LOWER],
    [`密码：${LOWER}。`, LOWER],
    [`密碼為「${WORD}」`, WORD],
    [`验证码是${DIGITS}`, DIGITS],
    [`PIN码是${DIGITS}`, DIGITS],
  ],
  ja: [
    [`パスワードは${PLAIN}です`, PLAIN],
    [`サイトのパスワードは「${LOWER}」です`, LOWER],
    [`暗証番号は${DIGITS}`, DIGITS],
    [`passwordは${LOWER}です`, LOWER],
  ],
  ko: [
    [`비밀번호는 ${PLAIN}`, PLAIN],
    [`비밀 번호: ${LOWER}`, LOWER],
    [`암호는 ${WORD}입니다`, WORD],
  ],
};

/** Sentences that name a password and give none: kept word for word. */
const KEPT: Record<string, string[]> = {
  en: [
    "ask for a password reset",
    "the password page is broken",
    "the password field was too small",
    "they forgot the password.",
    "set up password rotation",
    "the token budget was exceeded",
    "the code is broken",
    "the token usage was high",
    "all tests pass now",
    "the tests pass: 137 of 137",
    "error code 404 on the home page",
  ],
  it: [
    "chiedi il reset della password",
    "il codice è pronto",
    "la chiave del successo è la costanza",
    "non dire una parola a nessuno",
  ],
  es: ["restablecer la contraseña", "la clave del éxito es la constancia"],
  fr: ["réinitialiser le mot de passe", "le code est prêt"],
  de: ["das Passwort zurücksetzen", "der Code ist fertig"],
  pt: ["redefinir a senha", "o código está pronto"],
  pl: ["zresetuj hasło", "kod jest gotowy"],
  tr: ["şifre sıfırlama sayfası"],
  ru: ["сброс пароля", "код готов"],
  zh: ["重置密码页面打不开", "请修改密码。"],
  ja: ["パスワードの再設定を依頼する"],
  ko: ["비밀번호를 재설정해 주세요"],
};

describe("D448: the value that goes with a password word", () => {
  test("the twelve languages of the app are in both tables", () => {
    const twelve = "de en es fr it ja ko pl pt ru tr zh";
    expect(Object.keys(HIDDEN).sort().join(" ")).toBe(twelve);
    expect(Object.keys(KEPT).sort().join(" ")).toBe(twelve);
  });
  for (const [language, rows] of Object.entries(HIDDEN))
    test(`${language}: hidden, in a note and on the screen, and once is enough`, () => {
      for (const [input, secret] of rows) {
        const note = cleanNoteText(input, 140);
        expect(note).not.toContain(secret);
        expect(note).toContain("[hidden]");
        expect(plainClip(input, 400)).not.toContain(secret);
        expect(cleanNoteText(note, 140)).toBe(note);
      }
    });
  for (const [language, rows] of Object.entries(KEPT))
    test(`${language}: a sentence with no password in it is kept`, () => {
      for (const input of rows) expect(hideSecrets(input)).toBe(input);
    });
  test("the word stays and only the value goes", () => {
    expect(plainClip(`la password è ${WORD}`, 200)).toBe(
      "la password è [hidden]",
    );
    expect(plainClip(`密码是${PLAIN}。好`, 200)).toBe("密码是[hidden]。好");
  });
});

/**
 * The rule that was on main before D448, kept here only as the yardstick: whatever it hid as a value is still hidden,
 * a listed follower excepted. Group 1 is what stood between the word and the value, group 2 the value.
 */
const BEFORE_D448 =
  /\b(?:password|passcode|passwd|pwd|pin|pw|token|key|secret|bearer|authorization|api[_-]?key)\b((?:\s+(?:is|was|are)\b)?\s*[:=]?\s*(?:bearer\s+)?)(\S+)/gi;

/** A value as it is looked for in the result: without the quotes around it and a sentence's last sign. */
const core = (value: string) =>
  value.replace(/^["'(-]+/, "").replace(/["')]?[.,;]?$/, "");

/** The values main hid in `input` that are still to be read after today's rules. */
function lost(input: string): string[] {
  const out = plainClip(input, 4_000);
  return [...input.matchAll(BEFORE_D448)]
    .map((match) => ({
      between: (match[1] ?? "").trim(),
      value: core(match[2] ?? ""),
    }))
    .filter(
      ({ between, value }) =>
        value !== "" &&
        !(
          between === "" && FOLLOWERS.has(value.toLowerCase().replace(/:$/, ""))
        ) &&
        out.includes(value),
    )
    .map(({ value }) => value);
}

const KEYS = [
  "password",
  "passcode",
  "passwd",
  "pwd",
  "pin",
  "pw",
  "token",
  "key",
  "secret",
  "bearer",
  "authorization",
  "api_key",
  "apikey",
  "api-key",
  "API key",
  "PASSWORD",
];
const SHAPES: Array<(word: string, value: string) => string> = [
  (w, v) => `${w} ${v}`,
  (w, v) => `${w}: ${v}`,
  (w, v) => `${w}:${v}`,
  (w, v) => `${w}=${v}`,
  (w, v) => `${w} = ${v}`,
  (w, v) => `the ${w} is ${v}`,
  (w, v) => `the ${w} was ${v}.`,
  (w, v) => `our ${w} are ${v}, ok`,
  (w, v) => `${w} "${v}"`,
  (w, v) => `${w}: '${v}'`,
  (w, v) => `${w} is "${v}"`,
  (w, v) => `${w} bearer ${v}`,
  (w, v) => `${w}: Bearer ${v}`,
  (w, v) => `${w}-${v}`,
  (w, v) => `${w} (${v})`,
  (w, v) => `${w}\n${v}`,
];

describe("D448: nothing the old rule hid can be read now", () => {
  const sunshine = ["sun", "shine"].join("");
  const rows = [
    `token ${["abc", "def"].join("")}`,
    `key ${["hun", "ter"].join("")}`,
    `password ${sunshine}`,
    ...KEYS.flatMap((word, at) =>
      SHAPES.slice(at % 3).map((shape) => shape(word, sunshine)),
    ),
  ];
  test("the table", () => {
    expect(rows.length).toBeGreaterThanOrEqual(40);
    // the yardstick finds a value in every row, so the table proves something
    for (const row of rows)
      expect([...row.matchAll(BEFORE_D448)]).not.toHaveLength(0);
    expect(rows.flatMap((row) => lost(row).map(() => row))).toEqual([]);
    for (const row of rows) expect(plainClip(row, 400)).not.toContain(sunshine);
  });

  test("random lowercase and mixed values, in every shape", () => {
    // a fixed seed, so a failure comes back
    let seed = 448;
    const next = (below: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % below;
    };
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const mixed = `${lower}${lower.toUpperCase()}0123456789!@#$%^&*_+=~-.?`;
    const word = (from: string, length: number) =>
      Array.from({ length }, () => from[next(from.length)]).join("");
    const failed: string[] = [];
    for (let round = 0; round < 2_000; round += 1) {
      // letters at both ends: a sign there is a sentence's, not the value's
      const value =
        round % 2 === 0
          ? word(lower, 6 + next(8))
          : `${word(lower, 2)}${word(mixed, 3 + next(8))}${word(lower, 2)}`;
      const row = (SHAPES[next(SHAPES.length)] as (typeof SHAPES)[number])(
        KEYS[next(KEYS.length)] as string,
        value,
      );
      if (lost(row).length > 0) failed.push(row);
    }
    expect(failed).toEqual([]);
  });

  test("each follower alone is readable, and a value after it is hidden as before", () => {
    const secret = ["abc", "def"].join("");
    for (const follower of FOLLOWERS) {
      expect(hideSecrets(`the password ${follower}`)).toBe(
        `the password ${follower}`,
      );
      for (const input of [
        `token ${follower} key ${secret}`,
        `password ${follower}: ${secret}`,
        `password ${follower}=${secret}`,
        `password ${follower} token ${secret}`,
        `password ${follower} code is 48213`,
        `password is ${follower}`,
      ]) {
        const out = plainClip(input, 400);
        expect(lost(input)).toEqual([]);
        expect(out).not.toContain(secret);
        expect(out).not.toContain("48213");
      }
      expect(hideSecrets(`password is ${follower}`)).toBe(
        "password is [hidden]",
      );
    }
  });

  test("cleaning twice changes nothing", () => {
    for (const shape of SHAPES)
      for (const key of KEYS) {
        const once = plainClip(shape(key, sunshine), 400);
        expect(plainClip(once, 400)).toBe(once);
      }
  });
});

const chars = (...points: number[]) => String.fromCodePoint(...points);

describe("D448: hidden and control characters", () => {
  test("a character that shows nothing does not split the word or the value", () => {
    for (const point of [
      0xad, 0x200b, 0x200c, 0x200d, 0x2060, 0x202e, 0xfeff, 0x3164, 0xe0041,
      0xfe0f,
    ]) {
      const x = chars(point);
      for (const input of [
        `the pass${x}word is ${LOWER}`,
        `the password is hun${x}ter2`,
        `密${x}码是${LOWER}`,
      ]) {
        const out = cleanNoteText(input, 140);
        expect(out).not.toContain("ter2");
        // a variant selector between two Han characters stays (it picks the shape); the word is still read
        if (!(point === 0xfe0f && input.startsWith("密")))
          expect(out).not.toContain(x);
      }
    }
  });
  test("what an emoji or a script needs is kept", () => {
    const family = chars(0x1f468, 0x200d, 0x1f469);
    const heart = chars(0x2764, 0xfe0f);
    const persian = chars(0x645, 0x6cc, 0x200c, 0x631);
    const text = `${family} ${heart} ${persian}`;
    expect(plainClip(text, 200)).toBe(text);
  });
  test("a control character is a space, and hides nothing from a rule", () => {
    for (const point of [0, 1, 7, 0x1b, 0x7f, 0x85, 0x9f]) {
      const x = chars(point);
      expect(cleanNoteText(`hello${x}world`, 140)).toBe("hello world");
      // It does not join the word to the value...
      expect(cleanNoteText(`password${x}${LOWER}`, 140)).toBe(
        "password [hidden]",
      );
      // ...and does not cut a word, a value, a number or an address past a rule.
      for (const [input, leak] of [
        [`pass${x}word ${LOWER}`, "ter2"],
        [`the password is hun${x}ter2`, "ter2"],
        [`p${x}wd ${LOWER}`, "ter2"],
        [`call 4111 1111 11${x}11 1111`, "1111"],
        [`mail ana${x}@example.com`, "example"],
      ] as const)
        expect(cleanNoteText(input, 140)).not.toContain(leak);
    }
  });
});

describe("D448: the time grows with the length", () => {
  const { replace } = String.prototype;
  test("no filter of a note reads more than the limit, however much NFKC makes of the text", () => {
    let longest = 0;
    String.prototype.replace = function (this: string, ...args: unknown[]) {
      longest = Math.max(longest, this.length);
      return Reflect.apply(replace, this, args);
    } as typeof replace;
    try {
      // U+33C2 and U+FDFA become four and eighteen characters.
      for (const point of [0x33c2, 0xfdfa, 0x2026])
        cleanNoteText(chars(point).repeat(8_000), 140);
    } finally {
      String.prototype.replace = replace;
    }
    expect(longest).toBeLessThanOrEqual(NOTE_INPUT_CHARS_MAX);
    expect(NOTE_INPUT_CHARS_MAX).toBe(2_000);
  });

  /**
   * `plainClip` has no limit on what it reads, so growth is measured: eight times the text takes about eight times as
   * long (64 times with a quadratic rule). The small size is large enough for the clock, and the bound is wide.
   */
  test("runs that made a rule quadratic: eight times the text, far less than 64 times the time", () => {
    const x = chars(1);
    const zero = chars(0x200b);
    const runs: Array<(n: number) => string> = [
      (n) => ".".repeat(n),
      (n) => "a.".repeat(n / 2),
      (n) => "a.m.".repeat(n / 4),
      (n) => "a".repeat(n),
      (n) => "-".repeat(n),
      (n) => `${".".repeat(n)}a`,
      (n) => `password${" ".repeat(n)}`,
      (n) => `password: ${" ".repeat(n)}`,
      (n) => "password:".repeat(n / 9),
      (n) => "password ".repeat(n / 9),
      (n) => "@".repeat(n),
      (n) => "a@".repeat(n / 2),
      (n) => `${"-".repeat(n)}a.com`,
      (n) => "a-".repeat(n / 2),
      (n) => ".-a".repeat(n / 3),
      (n) => "pin[".repeat(n / 4),
      (n) => "密码[hidden]".repeat(n / 10),
      (n) => `password ${"- ".repeat(n / 2)}`,
      (n) => "key-".repeat(n / 4),
      (n) => `password:${"(".repeat(n)}`,
      (n) => "密码".repeat(n / 2),
      (n) => `密码是${"a1".repeat(n / 2)}`,
      (n) => `password is "${"(".repeat(n)}`,
      (n) => `password is a${")".repeat(n)}a`,
      (n) => `a${x}`.repeat(n / 2),
      (n) => `a${zero}`.repeat(n / 2),
    ];
    const time = (text: string) => {
      let best = Number.POSITIVE_INFINITY;
      for (let round = 0; round < 3; round += 1) {
        const from = performance.now();
        plainClip(text, 400);
        best = Math.min(best, performance.now() - from);
      }
      return best;
    };
    const slow: string[] = [];
    for (const [number, run] of runs.entries()) {
      const small = time(run(4_000));
      const large = time(run(32_000));
      if (large > Math.max(small, 2) * 24)
        slow.push(`run ${number}: ${small.toFixed(1)} ${large.toFixed(1)} ms`);
    }
    expect(slow).toEqual([]);
  }, 60_000);
});

/**
 * The whole rule `plainClip` was on main before D448, kept here only as the yardstick for everything it hid: links,
 * addresses, keys and paths, not the password pattern alone. Copied as it was, without the clip.
 */
function mainHid(text: string): string {
  return text
    .replace(/```[\s\S]*?(?:```|$)/g, " [code] ")
    .replace(/`[^`\n]*`/g, " [code] ")
    .replace(
      /\b(?:password|passcode|passwd|pwd|pin|pw|token|key|secret|bearer|authorization|api[_-]?key)\b(?:\s+(?:is|was|are)\b)?\s*[:=]?\s*(?:bearer\s+)?\S+/gi,
      "[hidden]",
    )
    .replace(/\b[a-z][a-z0-9+.-]{1,15}:\/\/\S+/gi, "[link]")
    .replace(/\bwww\.\S+/gi, "[link]")
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[address]")
    .replace(
      /\b[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|io|dev|it|eu|app|ai|co|me|ru|de|fr|uk|us|info|biz|xyz)\b(?:[/:?#]\S*)?/gi,
      "[link]",
    )
    .split(/(\s+)/)
    .map((token) => {
      const bare = token.replace(/^[("'[]+|[)"'\],.;:!?]+$/g, "");
      if (/^(?:sk-|ghp_|gho_|xox[abp]-|AKIA|eyJ)/.test(bare)) return "[secret]";
      if (/[\\/]/.test(bare)) {
        const separators = (bare.match(/[\\/]/g) ?? []).length;
        if (
          /^(?:[~./\\]|[A-Za-z]:)/.test(bare) ||
          separators >= 2 ||
          /[\\/][^\\/]*\.[A-Za-z0-9]{1,8}$/.test(bare)
        )
          return "[path]";
      }
      return token;
    })
    .join("");
}

/** Cleaning a second time changes nothing, on the screen and in a note, clipped short or not. */
function expectStable(input: string) {
  for (const max of [400, 30]) {
    const once = plainClip(input, max);
    expect([input, plainClip(once, max)]).toEqual([input, once]);
  }
  for (const max of [140, 30]) {
    const note = cleanNoteText(input, max);
    expect([input, cleanNoteText(note, max)]).toEqual([input, note]);
  }
}

/** What the independent review of the first version found, each with what is shown now. */
const REVIEWED: Array<[string, string]> = [
  // cleaning again took the next Latin word
  [
    "passwordはabc123に変更しました。次は iPhone",
    "passwordは[hidden]に変更しました。次は iPhone",
  ],
  ["密码是abc123，请访问 Gmail 查看", "密码是[hidden]，请访问 Gmail 查看"],
  // brackets grew at every pass
  ["pin[]", "pin[hidden]"],
  ["token[0]", "token[hidden]"],
  ["key[0]", "key[hidden]"],
  ["pin («è»)", "pin («[hidden]»)"],
  // a domain after a hyphen, a second address
  ["see -internal-host.io/secret-path now", "see -[link] now"],
  ["-mysite.com", "-[link]"],
  ["a@b.com+john.doe@corp.example", "[address][address]"],
  // a link word of another language is a value like any other
  ["token son now", "token [hidden] now"],
  ["password war today", "password [hidden] [hidden]"],
  ["password era", "password [hidden]"],
  ["password sono", "password [hidden]"],
  ["password est", "password [hidden]"],
  ["password ist", "password [hidden]"],
  // a placeholder with more glued to it, a long s, an accented value, a command cut by a control character
  ["password [code]Zreal9secret", "password [hidden]"],
  ["password: [hidden]Zreal9secret", "password: [hidden]"],
  [`${chars(0x17f)}password=hunter2zz`, `${chars(0x17f)}password=[hidden]`],
  ["passwordはSonne-Müller9", "passwordは[hidden]"],
  [`su${chars(1)}do cat f`, "[command]"],
  // "keyword" in Portuguese
  ["a palavra-chave é marketing", "a palavra-chave é marketing"],
  // the common states stay
  ["La password è scaduta", "La password è scaduta"],
  ["Das Passwort ist abgelaufen", "Das Passwort ist abgelaufen"],
  ["La contraseña es demasiado corta", "La contraseña es demasiado corta"],
  ["Hasło jest za krótkie", "Hasło jest za krótkie"],
  ["Le mot de passe est expiré", "Le mot de passe est expiré"],
  ["пароль это неверный", "пароль это неверный"],
];

describe("D448: what the review found", () => {
  test("each input, and cleaning twice", () => {
    for (const [input, shown] of REVIEWED) {
      expect([input, plainClip(input, 400)]).toEqual([input, shown]);
      expectStable(input);
    }
  });

  test("a state is read past only after a foreign word and its is", () => {
    for (const input of [
      "La contraseña es Caducada9",
      "senha: errada",
      "the password is expired",
      "password scaduta",
    ])
      expect(plainClip(input, 400)).toContain("[hidden]");
  });

  test("visible characters are not damaged", () => {
    const selector = chars(0xfe0f);
    for (const text of [
      `1${selector}${chars(0x20e3)}`,
      chars(0x1f3f4, 0xe0067, 0xe0062, 0xe0073, 0xe0063, 0xe0074, 0xe007f),
      chars(0x845b, 0xe0100, 0x57ce),
      chars(0x600, 0x6f1, 0x20, 0x6dd),
      chars(0x628, 0x64e, 0x200c, 0x628),
      chars(0xc95, 0xccd, 0x200d, 0xcb7),
    ]) {
      expect(plainClip(text, 200)).toBe(text);
      expectStable(text);
    }
    // and such a selector between two Han characters does not hide the word from the rule
    expect(plainClip(`密${selector}码是abcdef9`, 200)).not.toContain("abcdef9");
  });

  test("every row of the tables, cleaned twice", () => {
    for (const rows of Object.values(HIDDEN))
      for (const [input] of rows) expectStable(input);
    for (const rows of Object.values(KEPT))
      for (const input of rows) expectStable(input);
    for (const shape of SHAPES)
      for (const key of KEYS) expectStable(shape(key, "abcdef9"));
  });
});

describe("D448: seeded random texts", () => {
  /** Invented; the key shape is put together here so no line reads like a key. */
  const MARKS = [
    "zqmark.com",
    "-zqmark.io/path",
    "zq@zqmark.org",
    "a@b.com+zq.doe@zqmark.org",
    ["sk", "zqmarkzqmarkzq"].join("-"),
    // a sample home folder, put together so this file holds no literal path into one
    ["", "home", "zqmark", "file.txt"].join("/"),
    "https://zqmark.net/a",
    "www.zqmark.it",
    "zqvalue",
    "Qx7zqmark",
    "..zqmark.de",
  ];
  const WORDS = [
    ..."password passwords pw pin token key secret bearer authorization api_key passphrase pass code codice chiave".split(
      " ",
    ),
    "api key",
    "la password",
    ..."contraseña Passwort senha palavra-passe palavra-chave hasło şifre пароль код".split(
      " ",
    ),
    "mot de passe",
    ..."密码 密码是 パスワード パスワードは 暗証番号 비밀번호 비밀번호는 암호".split(
      " ",
    ),
  ];
  const OTHER = [
    ..."is was are to è son war era est ist = : ： - — \" ' ( ) [ ] { } < > « » “ ” 「 」 . , 。 ， ! ? …".split(
      " ",
    ),
    ..."[hidden] [code] [link] [hidden]abc ` ``` reset page for the del scaduta wrong too short expired".split(
      " ",
    ),
    ..."は に変更しました 次は 请访问 Gmail iPhone Abc123 12345 [0] [] («è») $ # // @".split(
      " ",
    ),
    "4111 1111 1111 1111",
    "+39 333 123 4567",
    "\n",
  ];
  const atoms = [...WORDS, ...WORDS, ...MARKS, ...OTHER];
  function random(seed: number) {
    let state = seed;
    return (below: number) => {
      state = (state * 48_271) % 2_147_483_647;
      return state % below;
    };
  }

  test("20,000 texts, glued or not, cleaned twice", () => {
    const next = random(448);
    const glue = [...atoms, chars(0x200b), chars(1), chars(0x845b, 0xe0100)];
    const failed: string[] = [];
    for (let round = 0; round < 20_000; round += 1) {
      const text = Array.from(
        { length: 1 + next(9) },
        () => glue[next(glue.length)],
      ).join(next(3) ? " " : "");
      const max = next(2) ? 400 : 30;
      const once = plainClip(text, max);
      const note = cleanNoteText(text, max);
      if (plainClip(once, max) !== once || cleanNoteText(note, max) !== note)
        failed.push(JSON.stringify(text));
    }
    expect(failed.slice(0, 5)).toEqual([]);
  }, 60_000);

  test("20,000 texts of separate words: nothing main hid is shown", () => {
    const next = random(1033);
    const failed: string[] = [];
    let compared = 0;
    for (let round = 0; round < 20_000; round += 1) {
      const text = Array.from(
        { length: 1 + next(9) },
        () => atoms[next(atoms.length)],
      ).join(" ");
      const shown = plainClip(text, 4_000);
      const before = mainHid(text);
      for (const mark of ["zqmark", "zqvalue", "zq.doe", "zq@"]) {
        if (!text.includes(mark) || before.includes(mark)) continue;
        compared += 1;
        if (shown.includes(mark)) failed.push(JSON.stringify(text));
      }
    }
    // the yardstick hid something often enough for this to prove anything
    expect(compared).toBeGreaterThan(5_000);
    expect(failed.slice(0, 5)).toEqual([]);
  }, 60_000);
});
