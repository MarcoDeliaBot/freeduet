/**
 * FreeDuet, D243 (docs/M1_PLAN.md section 189): a fixed, deterministic list of READ-ONLY commands that run
 * in a member's own computer without a card and without the reviewer.
 *
 * This is a parser, not a classifier. It reads the command text the way the shell's quoting rules do and
 * says "yes" only when it can prove, from the text alone, that EVERY part is one of a short list of
 * commands, each with a short list of options, each argument a plain literal that names a place inside
 * the workspace and nothing that looks like a secret. It never evaluates anything. Anything it does not
 * understand is "no", and "no" is not a refusal: the command goes the way it always went (the reviewer,
 * then the card).
 *
 * What the text may contain, outside quotes: letters, digits and `_ . / : , @ % + = -`, spaces, and the
 * joins `&&`, `||`, `;` and `|`. Inside single quotes: anything. Inside double quotes: anything except
 * `$`, a backtick, a backslash and `!`. Everything else is refused, which covers redirections,
 * substitutions, subshells, groups, variables, braces, globs, tilde, comments, backgrounding, newlines and
 * backslashes. A glob is refused (a quoted one, as in `find . -name "*.html"`, is a literal and is fine)
 * because a pattern can match a name the text does not show. One exception (D256, docs/M1_PLAN.md
 * section 195): an unquoted `*`, `?` or `[...]` is allowed as a place of `ls`, `du`, `find`, `stat` and
 * `tree`, or as the value of find's `-name`, `-iname` and `-path`, whose output is names, sizes and
 * metadata and never the contents of a file. The pattern text passes every path rule.
 */

export type ReadOnlyVerdict = { ok: true } | { ok: false; why: string };

const no = (why: string): ReadOnlyVerdict => ({ ok: false, why });
const YES: ReadOnlyVerdict = { ok: true };

/** The longest command read; a longer one goes the ordinary way. */
const MAX_COMMAND_LENGTH = 1500;

/** The workspace as the member's computer names it (the scope the gate puts on its commands). */
const WORKSPACE_ROOT = "/workspace";

/**
 * A word that names a place likely to hold a secret, whatever its position. Matched on the lower-cased
 * word. Deliberately broad: a false "no" costs the person the card they would have had anyway.
 */
const SECRETS_LIKE =
  /\.env|key|\.pem|\.p12|\.pfx|credential|cookie|secret|token|passw|shadow|sudoers|id_rsa|id_dsa|id_ecdsa|id_ed25519|\.ssh|\.gnupg|\.aws|\.kube|\.docker|\.netrc|\.npmrc|\.pypirc|\.config|\.mozilla|chrome|chromium|firefox|profile|login data|local state|\/proc|\/sys|\/etc|\/dev|\/root|\/home/;

/** A path component that holds a secret: a repository's own folder (its config holds tokens), key and config files. */
const SECRET_PARTS = /^(\.git.*|config\.json|settings\.json|id_.*)$/;

/** Whether one literal word is a place the member's own workspace holds and nothing secret. */
function pathOk(word: string): boolean {
  if (word === "") return false;
  if (word === "-") return true;
  if (word.startsWith("/")) {
    if (word !== WORKSPACE_ROOT && !word.startsWith(`${WORKSPACE_ROOT}/`))
      return false;
  }
  if (word.split("/").includes("..")) return false;
  const lower = word.toLowerCase();
  if (SECRETS_LIKE.test(lower)) return false;
  for (const part of lower.split("/"))
    if (SECRET_PARTS.test(part)) return false;
  return true;
}

/**
 * D256: an unquoted glob character (`*`, `?`, `[`, `]`) is read as one of these four marks, which cannot
 * appear in the command text (control characters are refused first), so a glob is told apart from the
 * same character in quotes, which is a literal. A glob is allowed only in the commands of `GLOB_OK`.
 */
const MARK_STAR = String.fromCharCode(1);
const MARK_ANY = String.fromCharCode(2);
const MARK_OPEN = String.fromCharCode(3);
const MARK_CLOSE = String.fromCharCode(4);
const GLOB_MARKS: Record<string, string> = {
  "*": MARK_STAR,
  "?": MARK_ANY,
  "[": MARK_OPEN,
  "]": MARK_CLOSE,
};
const UNMARK: Record<string, string> = {
  [MARK_STAR]: "*",
  [MARK_ANY]: "?",
  [MARK_OPEN]: "[",
  [MARK_CLOSE]: "]",
};
const MARKS = new RegExp(`[${MARK_STAR}${MARK_ANY}${MARK_OPEN}${MARK_CLOSE}]`);
const MARKS_ALL = new RegExp(MARKS.source, "g");
const HAS_GLOB = MARKS;
const unmark = (word: string): string =>
  word.replace(MARKS_ALL, (mark) => UNMARK[mark] as string);

/** The commands whose output is names, sizes or metadata and never the contents of a file. */
const GLOB_OK = new Set(["ls", "du", "find", "stat", "tree"]);

/**
 * A word that may hold an unquoted glob and names a place. Without a glob it is `pathOk`. With one, the
 * pattern text must pass every path rule, and also: its first character is a literal and not `-` (a file named `-delete` must not become an option), no `**`, no component that starts with `.` (`.*`
 * matches `..`), no `.` inside a bracket (`[.]`).
 */
function placeOk(word: string): boolean {
  if (!HAS_GLOB.test(word)) return pathOk(word);
  // The shell turns a glob into real file names before the command runs: a file named `-delete` or
  // `-o` would become an option the parser never saw. So the first character must be a literal and not
  // a dash: every name the pattern can match then starts with that character.
  const first = word.charAt(0);
  if (HAS_GLOB.test(first) || first === "-") return false;
  const text = unmark(word);
  if (text.includes("**")) return false;
  for (const part of text.split("/")) {
    if (!/[*?[\]]/.test(part)) continue;
    if (part.startsWith(".")) return false;
    if (/\[[^\]]*\./.test(part)) return false;
  }
  return pathOk(text);
}

type LongKind = "none" | "opt" | "req";

type Spec = {
  /** Short options that take no value. */
  short?: string;
  /** Short options that take a value (`-n 5`, `-n5`); "path" values are checked as places. */
  shortArg?: Record<string, "data" | "path">;
  /** Long options: none = no value, opt = `--name=value`, req = `--name=value` or the next word. */
  long?: Record<string, LongKind>;
  /** `-5` is allowed (head, tail, uniq's older form). */
  numeric?: true;
  /** Every non-option word names a place and is checked as one. False: the words are only data. */
  paths: boolean;
  /** Any word at all is accepted, options included (echo, true): the words are only printed. */
  anyWords?: true;
  /** The most operands (non-option words) it takes. */
  maxOperands?: number;
  /** The fewest operands it takes. */
  minOperands?: number;
};

const none = (...names: string[]): Record<string, LongKind> =>
  Object.fromEntries(names.map((name) => [name, "none" as const]));
const opt = (...names: string[]): Record<string, LongKind> =>
  Object.fromEntries(names.map((name) => [name, "opt" as const]));
const req = (...names: string[]): Record<string, LongKind> =>
  Object.fromEntries(names.map((name) => [name, "req" as const]));

const GREP: Spec = {
  // No -r, -R or --recursive (a walk reads every file under a place, and the words of one name nothing), no -f.
  paths: true,
  short: "EFGiIvwxcLlnobqshHTUzaZy",
  shortArg: { e: "data", A: "data", B: "data", C: "data", m: "data" },
  long: {
    ...none(
      "ignore-case",
      "no-ignore-case",
      "invert-match",
      "word-regexp",
      "line-regexp",
      "count",
      "files-with-matches",
      "files-without-match",
      "line-number",
      "only-matching",
      "quiet",
      "silent",
      "no-messages",
      "with-filename",
      "no-filename",
      "text",
      "extended-regexp",
      "fixed-strings",
      "basic-regexp",
      "null",
      "null-data",
      "byte-offset",
      "initial-tab",
    ),
    ...opt("color", "colour"),
    ...req(
      "regexp",
      "after-context",
      "before-context",
      "context",
      "max-count",
      "include",
      "exclude",
      "exclude-dir",
      "binary-files",
    ),
  },
};

const SPECS: Record<string, Spec> = {
  // `cd`, `pwd`, `true`, `echo` and `printf` are handled in `checkSimple`; these are the options.
  ls: {
    paths: true,
    short: "aAbBcCdFghHiklLmnNopqQrRsStuUvxX1",
    shortArg: { I: "data", w: "data", T: "data" },
    long: {
      ...none(
        "all",
        "almost-all",
        "human-readable",
        "classify",
        "recursive",
        "reverse",
        "size",
        "directory",
        "inode",
        "numeric-uid-gid",
        "escape",
        "literal",
        "group-directories-first",
        "si",
      ),
      ...opt("color", "time-style", "sort", "format", "time"),
    },
  },
  cat: {
    paths: true,
    short: "AbeEnstTuv",
    long: none(
      "number",
      "number-nonblank",
      "show-all",
      "show-ends",
      "show-tabs",
      "squeeze-blank",
      "show-nonprinting",
    ),
  },
  head: {
    paths: true,
    short: "qvz",
    shortArg: { n: "data", c: "data" },
    numeric: true,
    long: { ...none("quiet", "silent", "verbose"), ...req("lines", "bytes") },
  },
  tail: {
    // No -f, -F, --follow: they never end.
    paths: true,
    short: "qvz",
    shortArg: { n: "data", c: "data" },
    numeric: true,
    long: { ...none("quiet", "silent", "verbose"), ...req("lines", "bytes") },
  },
  wc: {
    paths: true,
    short: "lwcmL",
    long: none("lines", "words", "bytes", "chars", "max-line-length"),
  },
  grep: GREP,
  egrep: GREP,
  fgrep: GREP,
  file: {
    // No -L (follows symlinks), no -C (writes a file), no -m, no -f.
    paths: true,
    short: "bhikNsz",
    long: none("brief", "mime", "mime-type", "mime-encoding"),
  },
  stat: {
    paths: true,
    short: "ft",
    shortArg: { c: "data" },
    long: { ...none("terse", "file-system"), ...req("format", "printf") },
  },
  du: {
    paths: true,
    short: "ahkmsScxb",
    shortArg: { d: "data", B: "data", t: "data" },
    long: {
      ...none(
        "summarize",
        "human-readable",
        "total",
        "all",
        "apparent-size",
        "bytes",
        "si",
        "one-file-system",
        "count-links",
      ),
      ...req("max-depth", "block-size", "threshold"),
      ...opt("time"),
    },
  },
  df: {
    paths: true,
    short: "ahHkmiPTl",
    shortArg: { B: "data", t: "data", x: "data" },
    long: {
      ...none(
        "all",
        "human-readable",
        "si",
        "inodes",
        "local",
        "print-type",
        "portability",
        "total",
      ),
      ...req("block-size"),
    },
  },
  sort: {
    // No -o / --output, no -T (a temporary directory), no --compress-program, no --files0-from.
    paths: true,
    short: "bdfghiMnRrsuVzcC",
    shortArg: { k: "data", t: "data", S: "data" },
    long: {
      ...none(
        "reverse",
        "numeric-sort",
        "unique",
        "ignore-case",
        "version-sort",
        "human-numeric-sort",
        "month-sort",
        "general-numeric-sort",
        "ignore-leading-blanks",
        "dictionary-order",
        "ignore-nonprinting",
        "stable",
        "check",
        "zero-terminated",
      ),
      ...req("key", "field-separator"),
    },
  },
  uniq: {
    // At most one operand: a second one is an OUTPUT FILE.
    paths: true,
    short: "cdDiuz",
    shortArg: { f: "data", s: "data", w: "data" },
    numeric: true,
    maxOperands: 1,
    long: none("count", "repeated", "unique", "ignore-case", "zero-terminated"),
  },
  diff: {
    paths: true,
    short: "qsuiwBbEZNayc",
    shortArg: { U: "data", C: "data" },
    long: {
      ...none(
        "brief",
        "unified",
        "context",
        "ignore-case",
        "report-identical-files",
        "ignore-all-space",
        "ignore-space-change",
        "ignore-blank-lines",
        "side-by-side",
        "new-file",
        "text",
      ),
      ...opt("color"),
    },
  },
  cmp: {
    paths: true,
    short: "lsb",
    shortArg: { i: "data", n: "data" },
    long: none("verbose", "silent", "quiet", "print-bytes"),
  },
  tree: {
    // No -o / --output (writes a file), no --fromfile.
    paths: true,
    short: "aCdfFghilnNpqrsuvDxtU",
    shortArg: { L: "data", P: "data", I: "data" },
    long: none(
      "dirsfirst",
      "noreport",
      "du",
      "prune",
      "matchdirs",
      "ignore-case",
    ),
  },
  basename: {
    paths: true,
    short: "az",
    shortArg: { s: "data" },
    long: none("multiple", "zero"),
  },
  dirname: { paths: true, short: "z", long: none("zero") },
  realpath: {
    paths: true,
    short: "emsqLPz",
    long: none(
      "canonicalize-existing",
      "canonicalize-missing",
      "no-symlinks",
      "quiet",
      "logical",
      "physical",
      "zero",
    ),
  },
  which: { paths: false, short: "a", long: none("all") },
  type: { paths: false, short: "afptP" },
  nl: {
    paths: true,
    short: "p",
    shortArg: {
      b: "data",
      d: "data",
      f: "data",
      h: "data",
      i: "data",
      l: "data",
      n: "data",
      s: "data",
      v: "data",
      w: "data",
    },
  },
  cut: {
    paths: true,
    short: "sz",
    shortArg: { d: "data", f: "data", c: "data", b: "data" },
    long: {
      ...none("only-delimited", "zero-terminated", "complement"),
      ...req("delimiter", "fields", "characters", "bytes"),
    },
  },
  tr: {
    // Reads its input and no file: every word is a set of characters.
    paths: false,
    short: "cdsCt",
  },
  md5sum: {
    // No -c / --check: it reads the names to check out of a file, and they may be anywhere.
    paths: true,
    short: "btwz",
    long: none("binary", "text", "zero", "tag"),
  },
  sha256sum: {
    paths: true,
    short: "btwz",
    long: none("binary", "text", "zero", "tag"),
  },
};

/** The commands that are neither in `SPECS` nor `find`; each has its own check below. */
const OTHER = new Set(["cd", "pwd", "true", "echo", "printf", "date", "find"]);

/** The one thing `printf` can do besides print: a `%n` in its format. Refused wherever it could sit. */
const PRINTF_N = /%[-+ #0-9.*$lhjzt']*n/;

type Tokens = string[][];

/** An own property only: a command called `constructor` is not on the list. */
function own<T>(
  table: Record<string, T> | undefined,
  key: string,
): T | undefined {
  return table && Object.hasOwn(table, key) ? table[key] : undefined;
}

/** Splits the command into simple commands, or says why it cannot. No evaluation of any kind. */
function tokenise(text: string): Tokens | string {
  for (let at = 0; at < text.length; at++) {
    const code = text.charCodeAt(at);
    if ((code < 32 && code !== 9) || code === 127)
      return "a control character or a newline";
  }
  const segments: Tokens = [];
  let words: string[] = [];
  let word = "";
  let started = false;
  const endWord = () => {
    if (started) words.push(word);
    word = "";
    started = false;
  };
  const endSegment = (): string | undefined => {
    endWord();
    if (words.length === 0) return "an empty command next to a join";
    segments.push(words);
    words = [];
    return undefined;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (c === " " || c === "\t") {
      endWord();
      continue;
    }
    if (c === "&") {
      if (text.charAt(i + 1) !== "&") return "a background run";
      const problem = endSegment();
      if (problem) return problem;
      i += 1;
      continue;
    }
    if (c === "|") {
      if (text.charAt(i + 1) === "&") return "a pipe of the error output";
      const problem = endSegment();
      if (problem) return problem;
      if (text.charAt(i + 1) === "|") i += 1;
      continue;
    }
    if (c === ";") {
      if (text.charAt(i + 1) === ";") return "a double semicolon";
      const problem = endSegment();
      if (problem) return problem;
      continue;
    }
    if (c === "'") {
      const end = text.indexOf("'", i + 1);
      if (end === -1) return "a quote that does not close";
      word += text.slice(i + 1, end);
      started = true;
      i = end;
      continue;
    }
    if (c === '"') {
      const end = text.indexOf('"', i + 1);
      if (end === -1) return "a quote that does not close";
      const inner = text.slice(i + 1, end);
      if (/[$`\\!]/.test(inner)) return "an expansion inside double quotes";
      word += inner;
      started = true;
      i = end;
      continue;
    }
    const mark = GLOB_MARKS[c];
    if (mark !== undefined) {
      word += mark;
      started = true;
      continue;
    }
    if (/[A-Za-z0-9_./:,@%+=-]/.test(c)) {
      // `=cmd` is an expansion in some shells; `a=b` after the first character is only a word.
      if (c === "=" && !started) return "a word that starts with =";
      word += c;
      started = true;
      continue;
    }
    return `the character ${JSON.stringify(c)} outside quotes`;
  }
  const problem = endSegment();
  if (problem) return problem;
  return segments;
}

/** Checks the words after a command name against its spec. Returns why not, or undefined. */
function checkArgs(
  name: string,
  args: string[],
  spec: Spec,
): string | undefined {
  if (!GLOB_OK.has(name) && args.some((word) => HAS_GLOB.test(word)))
    return `${name}: a glob is not allowed (it can read what the text does not show)`;
  const operands: string[] = [];
  let optionsOver = false;
  const globOk = GLOB_OK.has(name);
  const globIn = (word: string): string | undefined =>
    HAS_GLOB.test(word)
      ? `${name}: a glob is only allowed as a place, not in ${JSON.stringify(unmark(word))}`
      : undefined;
  for (let i = 0; i < args.length; i++) {
    const word = args[i] as string;
    if (spec.anyWords) continue;
    if (optionsOver || !word.startsWith("-") || word === "-") {
      operands.push(word);
      continue;
    }
    const inOption = globIn(word);
    if (inOption) return inOption;
    if (word === "--") {
      optionsOver = true;
      continue;
    }
    if (word.startsWith("--")) {
      const eq = word.indexOf("=");
      const longName = eq === -1 ? word.slice(2) : word.slice(2, eq);
      const kind = own(spec.long, longName);
      if (!kind) return `${name}: the option ${word} is not on the list`;
      if (kind === "none" && eq !== -1)
        return `${name}: the option ${word} takes no value`;
      if (kind === "req" && eq === -1) {
        i += 1;
        if (i >= args.length)
          return `${name}: the option ${word} lacks its value`;
        const inValue = globIn(args[i] as string);
        if (inValue) return inValue;
      }
      continue;
    }
    if (spec.numeric && /^-\d+$/.test(word)) continue;
    for (let at = 1; at < word.length; at++) {
      const letter = word.charAt(at);
      if (spec.short?.includes(letter)) continue;
      const kind = own(spec.shortArg, letter);
      if (!kind) return `${name}: the option -${letter} is not on the list`;
      const rest = word.slice(at + 1);
      let value = rest;
      if (rest === "") {
        i += 1;
        if (i >= args.length)
          return `${name}: the option -${letter} lacks its value`;
        value = args[i] as string;
      }
      const inShort = globIn(value);
      if (inShort) return inShort;
      if (kind === "path" && !pathOk(value))
        return `${name}: ${JSON.stringify(value)} is not a place in the workspace`;
      break;
    }
  }
  if (spec.paths)
    for (const operand of operands) {
      if (HAS_GLOB.test(operand) && !globOk)
        return `${name}: a glob is not allowed (it can read what the text does not show)`;
      if (!placeOk(operand))
        return `${name}: ${JSON.stringify(unmark(operand))} is not a place in the workspace`;
    }
  if (spec.maxOperands !== undefined && operands.length > spec.maxOperands)
    return `${name}: more than ${spec.maxOperands} operand`;
  if (spec.minOperands !== undefined && operands.length < spec.minOperands)
    return `${name}: fewer than ${spec.minOperands} operand`;
  return undefined;
}

/** `find`: start places, then an expression made only of predicates that read. */
const FIND_FLAGS = new Set([
  "-print",
  "-print0",
  "-prune",
  "-a",
  "-and",
  "-o",
  "-or",
  "-not",
  "!",
  "(",
  ")",
  "-true",
  "-false",
  "-mount",
  "-xdev",
  "-depth",
  "-empty",
  "-readable",
  "-writable",
  "-executable",
  "-nouser",
  "-nogroup",
]);
/** Predicates that take one operand which is data, not a place. */
const FIND_DATA = new Set([
  "-name",
  "-iname",
  "-path",
  "-ipath",
  "-wholename",
  "-iwholename",
  "-regex",
  "-iregex",
  "-type",
  "-xtype",
  "-size",
  "-mtime",
  "-atime",
  "-ctime",
  "-mmin",
  "-amin",
  "-cmin",
  "-maxdepth",
  "-mindepth",
  "-perm",
  "-user",
  "-group",
  "-uid",
  "-gid",
  "-links",
  "-inum",
  "-lname",
  "-ilname",
  "-printf",
]);
/** Predicates that take one operand which names a place (read for its time or identity). */
const FIND_PATH = new Set(["-newer", "-anewer", "-cnewer", "-samefile"]);

/** The predicates whose value may hold a glob (find reads it itself; it matches names, not contents). */
const FIND_GLOB = new Set(["-name", "-iname", "-path"]);

function checkFind(args: string[]): string | undefined {
  let i = 0;
  if (args[0] === "-P") i = 1;
  // Start places: everything up to the first word that begins an expression.
  while (i < args.length) {
    const word = args[i] as string;
    if (word.startsWith("-") || word === "!" || word === "(" || word === ")")
      break;
    if (!placeOk(word))
      return `find: ${JSON.stringify(unmark(word))} is not a place in the workspace`;
    i += 1;
  }
  while (i < args.length) {
    const word = args[i] as string;
    if (FIND_FLAGS.has(word)) {
      i += 1;
      continue;
    }
    if (FIND_DATA.has(word) || FIND_PATH.has(word)) {
      if (i + 1 >= args.length) return `find: ${word} lacks its operand`;
      const operand = args[i + 1] as string;
      if (HAS_GLOB.test(operand)) {
        if (!FIND_GLOB.has(word))
          return `find: a glob is not allowed after ${word}`;
        if (!placeOk(operand))
          return `find: ${JSON.stringify(unmark(operand))} is not a name inside the workspace`;
      } else if (FIND_PATH.has(word) && !pathOk(operand))
        return `find: ${JSON.stringify(operand)} is not a place in the workspace`;
      i += 2;
      continue;
    }
    return `find: ${JSON.stringify(unmark(word))} is not on the list`;
  }
  return undefined;
}

const DATE_FLAGS = new Set([
  "-u",
  "--utc",
  "--universal",
  "-R",
  "--rfc-email",
  "-I",
]);

function checkSimple(name: string, args: string[]): string | undefined {
  if (name !== "find" && args.some((word) => HAS_GLOB.test(word)))
    return `${name}: a glob is not allowed`;
  if (name === "pwd") {
    return args.every((word) => word === "-L" || word === "-P")
      ? undefined
      : "pwd: only -L and -P";
  }
  if (name === "cd") {
    const operand = args[0];
    if (args.length !== 1 || operand === undefined)
      return "cd: exactly one place";
    if (operand === "-" || operand.startsWith("-") || !pathOk(operand))
      return `cd: ${JSON.stringify(operand)} is not a place in the workspace`;
    return undefined;
  }
  if (name === "true" || name === "echo") return undefined;
  if (name === "printf") {
    if (args.length === 0) return "printf: no format";
    if (args.some((word) => PRINTF_N.test(word))) return "printf: a %n";
    if ((args[0] as string).startsWith("-")) return "printf: an option";
    return undefined;
  }
  if (name === "date") {
    for (const word of args)
      if (!(word.startsWith("+") || DATE_FLAGS.has(word)))
        return `date: ${JSON.stringify(word)} is not on the list`;
    return undefined;
  }
  if (name === "find") return checkFind(args);
  return `${name}: not on the list`;
}

/**
 * Whether this command text is made only of read-only commands, joined by `&&`, `||`, `;` and `|`, and
 * names nothing but places inside the workspace. Pure: reads nothing, runs nothing.
 */
export function readOnlyCommandVerdict(command: unknown): ReadOnlyVerdict {
  if (typeof command !== "string") return no("the command is not text");
  const text = command.trim();
  if (text === "") return no("the command is empty");
  if (text.length > MAX_COMMAND_LENGTH) return no("the command is too long");
  const segments = tokenise(text);
  if (typeof segments === "string") return no(segments);
  for (const words of segments) {
    const name = words[0] as string;
    const args = words.slice(1);
    const spec = own(SPECS, name);
    const problem = spec
      ? checkArgs(name, args, spec)
      : OTHER.has(name)
        ? checkSimple(name, args)
        : `${name}: not on the list`;
    if (problem) return no(problem);
  }
  return YES;
}

/** The reason the audit row carries for a command that ran on this list. */
export const READ_ONLY_COMMAND_REASON = "read-only command";

/**
 * Whether the gate may let this action run without a card: a command of the member's own computer, in
 * its workspace scope, whose arguments are only the command text (and a timeout), and which the parser
 * above proves read-only. Anything else is false and goes the ordinary way.
 */
export function isReadOnlyWorkspaceCommand(candidate: {
  toolRef: string;
  scope: string;
  args: unknown;
}): boolean {
  if (candidate.toolRef !== "computer_run_command") return false;
  if (candidate.scope !== "workspace") return false;
  const args = candidate.args;
  if (typeof args !== "object" || args === null || Array.isArray(args))
    return false;
  const record = args as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined) continue;
    if (key !== "command" && key !== "timeoutMs") return false;
  }
  return readOnlyCommandVerdict(record.command).ok;
}
