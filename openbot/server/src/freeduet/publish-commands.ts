/**
 * FreeDuet, D412 (docs/M1_PLAN.md section 347): does this command publish a site or app, or change DNS?
 *
 * A command of a member's own computer is not read by the words floor (`NOT_ACCOUNT_ACTIONS`), so this is
 * the fixed rule that holds the known publishing and DNS commands to a card. `approvals/policy.ts` uses it.
 *
 * It reads the command text as shell words (quotes, joins, substitutions, `sh -c`, `npx` and the like) and
 * matches a closed list of programs and subcommands. It never evaluates anything.
 *
 * IT IS A FLOOR AND NEVER A PROMISE. A package script whose name holds neither "deploy" nor "publish", an
 * alias, a script file, a shell variable as the program name, obfuscated text, `ssh`, `docker run`, a program
 * of another language, or a raw HTTP request to a host not listed here gets past it. A command too long or
 * too deeply nested to read is held. A false "yes" costs the person one click, and Full access lifts it.
 */

import { approvalText } from "@openbot/shared/approval-text";

/** What the person reads on the card. The card shows the command below it. */
export const PUBLISH_COMMAND_REASON = approvalText(
  "reason.publishCommand",
  "en",
);

/** `sh -c` inside `sh -c` and so on: how deep the text is followed. Deeper than this is held. */
const MAX_DEPTH = 6;
/** A longer command is held without being read: the gate runs this before it answers. */
const MAX_LENGTH = 20_000;
/** The most text read for one command, counting what is read again inside it. Past it, held. */
const MAX_WORK = 200_000;
/** What is left of {@link MAX_WORK}. The reading is synchronous, so one count serves. */
let workLeft = 0;

type Segment = {
  words: string[];
  /** Text given on standard input (a heredoc or `<<<`): a script when the program is a shell. */
  input: string[];
  /** Standard input is the output of the command before (`|`). */
  piped: boolean;
};

/** Splits a command into simple commands. Substitutions are returned as commands of their own. */
function segmentsOf(text: string): { segments: Segment[]; inner: string[] } {
  const segments: Segment[] = [];
  const inner: string[] = [];
  let words: string[] = [];
  let input: string[] = [];
  let word = "";
  let started = false;
  /** What the next word is: an ordinary word, a redirect target, a here-string or a heredoc's end mark. */
  let next: "word" | "target" | "herestring" | "heredoc" = "word";
  let heredocs: { end: string; into: string[] }[] = [];
  let piped = false;
  /** Each try reads ahead to the closing bracket, so there are only so many. */
  let arithmeticTries = 20;

  const endWord = () => {
    if (!started) return;
    if (next === "herestring") input.push(word);
    else if (next === "heredoc") heredocs.push({ end: word, into: input });
    else if (next === "word") words.push(word);
    next = "word";
    word = "";
    started = false;
  };
  const endSegment = () => {
    endWord();
    next = "word";
    // The arrays are kept by reference: a heredoc's body arrives after its command has ended.
    if (words.length || input.length) {
      segments.push({ words, input, piped });
      // Kept across an empty command: `|` may end its line.
      piped = false;
    }
    words = [];
    input = [];
  };
  const add = (value: string) => {
    word += value;
    started = true;
  };
  /** The text of a `$(...)` starting at the `(`, and where it ends. */
  const substitution = (open: number): { body: string; end: number } => {
    let depth = 0;
    let quote = "";
    for (let at = open; at < text.length; at++) {
      const c = text.charAt(at);
      if (quote) {
        if (c === quote) quote = "";
      } else if (c === "'" || c === '"') quote = c;
      else if (c === "(") depth++;
      else if (c === ")" && --depth === 0)
        return { body: text.slice(open + 1, at), end: at };
    }
    return { body: text.slice(open + 1), end: text.length };
  };
  const backticks = (open: number): number => {
    const end = text.indexOf("`", open + 1);
    const stop = end === -1 ? text.length : end;
    inner.push(text.slice(open + 1, stop));
    return stop;
  };

  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (c === " " || c === "\t" || c === "\r") {
      endWord();
    } else if (c === "\n") {
      endSegment();
      // The bodies of the heredocs named on the line that just ended.
      for (const { end, into } of heredocs) {
        const body: string[] = [];
        let found = false;
        while (i + 1 < text.length) {
          const stop = text.indexOf("\n", i + 1);
          const line = text.slice(i + 1, stop === -1 ? text.length : stop);
          i = stop === -1 ? text.length : stop;
          if (line.trim() === end) {
            found = true;
            break;
          }
          body.push(line);
        }
        const lines = body.join("\n");
        into.push(lines);
        // No end mark: perhaps it was no heredoc at all, so the lines are read as commands too.
        if (!found && lines) inner.push(lines);
      }
      heredocs = [];
    } else if (c === "\\") {
      const after = text.charAt(i + 1);
      if (after === "\n") {
        i++;
      } else if (/[A-Za-z0-9._]/.test(after)) {
        // Kept: a Windows path (`node_modules\.bin\wrangler.cmd`). `programName` reads both.
        add(c);
      } else {
        add(after);
        i++;
      }
    } else if (c === "'") {
      const end = text.indexOf("'", i + 1);
      const stop = end === -1 ? text.length : end;
      add(text.slice(i + 1, stop));
      i = stop;
    } else if (c === '"') {
      started = true;
      for (i++; i < text.length && text.charAt(i) !== '"'; i++) {
        const q = text.charAt(i);
        if (q === "\\" && /["\\$`]/.test(text.charAt(i + 1))) {
          add(text.charAt(++i));
        } else if (q === "$" && text.charAt(i + 1) === "(") {
          const found = substitution(i + 1);
          inner.push(found.body);
          i = found.end;
        } else if (q === "`") {
          i = backticks(i);
        } else add(q);
      }
    } else if (c === "$" && text.charAt(i + 1) === "(") {
      const found = substitution(i + 1);
      inner.push(found.body);
      add("$()");
      i = found.end;
    } else if (c === "`") {
      i = backticks(i);
      add("$()");
    } else if (c === "#" && !started) {
      const stop = text.indexOf("\n", i);
      i = stop === -1 ? text.length : stop - 1;
    } else if (c === ">" || c === "<") {
      // `2>` names a file descriptor, not a word.
      if (/^\d+$/.test(word)) {
        word = "";
        started = false;
      }
      endWord();
      let operator = c;
      while (/[<>&|-]/.test(text.charAt(i + 1))) {
        const more = text.charAt(i + 1);
        if (more === "-" && operator !== "<<") break;
        operator += more;
        i++;
      }
      next = operator.startsWith("<<<")
        ? "herestring"
        : operator.startsWith("<<")
          ? "heredoc"
          : "target";
    } else if (c === "&" && text.charAt(i + 1) === ">") {
      endWord();
    } else if (c === "(" && text.charAt(i + 1) === "(" && arithmeticTries > 0) {
      // `(( x = 1<<3 ))` is arithmetic: its `<<` is no heredoc. What it holds is still read, on its own.
      arithmeticTries--;
      endSegment();
      const found = substitution(i);
      if (found.body.startsWith("(") && found.body.endsWith(")")) {
        inner.push(found.body.slice(1, -1));
        i = found.end;
      }
    } else if (c === "|" && text.charAt(i + 1) !== "|") {
      endSegment();
      piped = true;
      if (text.charAt(i + 1) === "&") i++;
    } else if (c === "|") {
      endSegment();
      i++;
    } else if ("&;()".includes(c)) {
      endSegment();
    } else add(c);
  }
  endSegment();
  return { segments, inner };
}

/** The program a word names: no folder, no Windows extension, no `@version`, one name per tool. */
const ALIASES: Record<string, string> = {
  "@cloudflare/wrangler": "wrangler",
  "@railway/cli": "railway",
  "netlify-cli": "netlify",
  "firebase-tools": "firebase",
  flyctl: "fly",
  vc: "vercel",
  ntl: "netlify",
};

function withoutVersion(word: string): string {
  const folder = Math.max(word.lastIndexOf("/"), word.lastIndexOf("\\"));
  const at = word.indexOf("@", Math.max(folder + 1, 1));
  return at === -1 ? word : word.slice(0, at);
}

/** A backslash before an ordinary character, which the shell drops (`v\ercel`). */
const unescaped = (word: string): string =>
  word.replace(/\\(?=[A-Za-z0-9._])/g, "");

function programName(word: string): string {
  const lower = withoutVersion(word.toLowerCase());
  if (Object.hasOwn(ALIASES, lower)) return ALIASES[lower] as string;
  const named = (path: string, folders: RegExp): string => {
    const base = (path.split(folders).pop() ?? path).replace(
      /\.(cmd|exe|ps1|bat)$/,
      "",
    );
    return Object.hasOwn(ALIASES, base) ? (ALIASES[base] as string) : base;
  };
  // A backslash is a folder of a Windows path or a shell escape: the reading that names a program wins.
  const windows = named(lower, /[\\/]/);
  return isKnown(windows) ? windows : named(unescaped(lower), /\//);
}

/** Whether this option's value is the next word: itself, or the last letter of a bundle (`-Eu name`). */
function takesNext(word: string, valued: readonly string[]): boolean {
  if (valued.includes(word)) return true;
  if (word.startsWith("--")) return false;
  for (let i = 1; i < word.length; i++)
    if (valued.includes(`-${word.charAt(i)}`)) return i === word.length - 1;
  return false;
}

/** Drops the leading options of a wrapper; those in `valued` take the next word too. */
function afterOptions(words: string[], valued: readonly string[]): string[] {
  let at = 0;
  while (at < words.length) {
    const word = words[at] as string;
    if (word === "--") return words.slice(at + 1);
    if (!word.startsWith("-") || word === "-") break;
    at += takesNext(word, valued) ? 2 : 1;
  }
  return words.slice(at);
}

/**
 * Whether `path` is the subcommand of these arguments. A word straight after an option may be the
 * option's value (`--env prod deploy`), so it may be skipped; any other word that is not the next part of
 * the path ends the search. Each part of the path is a list of the words accepted there.
 */
function has(args: string[], ...path: (string | readonly string[])[]): boolean {
  let part = 0;
  let afterOption = false;
  for (const raw of args) {
    const word = raw.toLowerCase();
    if (word.startsWith("-") && word.length > 1) {
      afterOption = !word.includes("=");
      continue;
    }
    const wanted = path[part] as string | readonly string[];
    if (typeof wanted === "string" ? word === wanted : wanted.includes(word)) {
      part++;
      if (part === path.length) return true;
    } else if (!afterOption) return false;
    afterOption = false;
  }
  return false;
}

/** The subcommand of a program that does something with none: the first word that is surely one. */
function subcommand(
  args: string[],
  known: ReadonlySet<string>,
): { name: string; rest: string[] } | undefined {
  let afterOption = false;
  for (let at = 0; at < args.length; at++) {
    const word = (args[at] as string).toLowerCase();
    if (word.startsWith("-") && word.length > 1) {
      afterOption = !word.includes("=");
      continue;
    }
    if (known.has(word) || !afterOption)
      return { name: word, rest: args.slice(at + 1) };
    afterOption = false;
  }
  return undefined;
}

const DNS_CHANGE = [
  "add",
  "rm",
  "remove",
  "import",
  "buy",
  "move",
  "transfer-in",
];

/** Vercel subcommands that neither publish nor change DNS. Anything else, a folder included, deploys. */
const VERCEL_QUIET = new Set([
  "ls",
  "list",
  "inspect",
  "logs",
  "whoami",
  "login",
  "logout",
  "link",
  "pull",
  "build",
  "dev",
  "env",
  "project",
  "projects",
  "team",
  "teams",
  "switch",
  "help",
  "init",
  "certs",
  "secrets",
  "git",
  "telemetry",
  "open",
  "remove",
  "rm",
]);
const VERCEL_KNOWN = new Set([
  ...VERCEL_QUIET,
  "deploy",
  "promote",
  "rollback",
  "redeploy",
  "alias",
  "dns",
  "domains",
]);
const SURGE_QUIET = new Set([
  "list",
  "whoami",
  "login",
  "logout",
  "token",
  "teardown",
]);

/** Programs, and whether these arguments publish or change DNS. */
const TOOLS: Record<string, (args: string[]) => boolean> = {
  wrangler: (args) =>
    !args.includes("--dry-run") &&
    (has(args, ["deploy", "publish", "rollback"]) ||
      has(args, "pages", ["deploy", "publish"]) ||
      has(args, "pages", "deployment", "create") ||
      has(args, "versions", "upload") ||
      has(args, ["versions", "triggers"], "deploy")),
  vercel: (args) => {
    if (args.includes("--version") || args.includes("-v")) return false;
    const sub = subcommand(args, VERCEL_KNOWN);
    if (!sub) return true;
    if (sub.name === "dns" || sub.name === "domains")
      return has(sub.rest, DNS_CHANGE);
    if (sub.name === "alias") return !has(sub.rest, ["ls", "list"]);
    return !VERCEL_QUIET.has(sub.name);
  },
  netlify: (args) =>
    has(args, ["deploy", "rollback"]) ||
    has(args, "api", [
      "createsitedeploy",
      "creatednsrecord",
      "deletednsrecord",
    ]),
  firebase: (args) =>
    has(args, ["deploy", "hosting:channel:deploy", "hosting:clone"]),
  surge: (args) => {
    if (args.includes("--version") || args.includes("-V")) return false;
    const sub = subcommand(args, SURGE_QUIET);
    return !sub || !SURGE_QUIET.has(sub.name);
  },
  "gh-pages": (args) => !args.includes("--version"),
  fly: (args) => has(args, ["deploy", "launch"]),
  railway: (args) => has(args, ["up", "deploy", "redeploy"]),
  gcloud: (all) => {
    const args = all.filter((word) => word !== "beta" && word !== "alpha");
    const change = ["create", "update", "delete", "import"];
    return (
      uploadsToBucket(args, "storage", ["cp", "rsync", "mv"], GS) ||
      has(args, ["app", "run", "functions"], "deploy") ||
      has(args, "dns", ["record-sets", "managed-zones"], change) ||
      has(args, "dns", "record-sets", "transaction", [
        "start",
        "add",
        "remove",
        "execute",
      ])
    );
  },
  aws: (args) =>
    has(args, "route53", [
      "change-resource-record-sets",
      "create-hosted-zone",
      "delete-hosted-zone",
    ]) ||
    has(args, "route53domains", "update-domain-nameservers") ||
    has(args, "amplify", [
      "start-deployment",
      "create-deployment",
      "start-job",
    ]) ||
    has(args, "s3", "website") ||
    has(args, "s3api", ["put-bucket-website", "put-object"]) ||
    // A bucket can be a website, and the text does not say which one is: every upload asks.
    (!args.includes("--dryrun") &&
      uploadsToBucket(args, "s3", ["cp", "sync", "mv"], S3)),
  gsutil: (args) => uploadsToBucket(args, undefined, ["cp", "rsync", "mv"], GS),
  doctl: (args) =>
    has(args, "apps", ["create", "update", "create-deployment"]) ||
    has(args, "compute", "domain", ["create", "delete"]) ||
    has(args, "compute", "domain", "records", ["create", "update", "delete"]),
  az: (args) =>
    has(args, "storage", "blob", ["upload", "upload-batch"]) ||
    has(args, "webapp", ["deploy", "up"]) ||
    has(args, ["webapp", "functionapp"], "deployment", "source", [
      "config-zip",
    ]) ||
    (has(args, "network", "dns") &&
      args.some((word) =>
        /^(create|update|delete|import|add-record|remove-record|set-record)$/i.test(
          word,
        ),
      )),
  heroku: (args) =>
    args.some((word) =>
      /^(domains:(add|remove|clear|update)|container:release|releases:rollback|builds:create|deploy:\w+)$/i.test(
        word,
      ),
    ),
  git: (args) => {
    // `-C dir` and `-c name=value` come before `push`.
    const rest = afterOptions(args, ["-C", "-c", "--git-dir", "--work-tree"]);
    return (
      rest[0] === "push" &&
      rest
        .slice(1)
        .some((word) => word === "heroku" || /git\.heroku\.com/i.test(word))
    );
  },
  curl: (args) => writesToHost(args, curlWrites(args)),
  wget: (args) =>
    writesToHost(
      args,
      args.some((word) =>
        /^--(post-data|post-file|body-data|body-file)(=|$)|^--method=(post|put|patch|delete)$/i.test(
          word,
        ),
      ) || methodAfter(args, ["--method"]),
    ),
  http: httpie,
  https: httpie,
  xh: httpie,
  "invoke-restmethod": powershellRequest,
  "invoke-webrequest": powershellRequest,
  irm: powershellRequest,
  iwr: powershellRequest,
};

const S3 = /^s3:\/\//i;
const GS = /^gs:\/\//i;

/**
 * A copy INTO a bucket (`aws s3 cp|sync|mv`, `gsutil cp`, `gcloud storage rsync`). A download has the bucket
 * address as its source: nothing that is a place (standard input, `-`, included) stands before it, and no
 * second bucket address follows it.
 */
function uploadsToBucket(
  args: string[],
  group: string | undefined,
  verbs: readonly string[],
  address: RegExp,
): boolean {
  if (!(group ? has(args, group, verbs) : has(args, verbs))) return false;
  const from = group ? args.indexOf(group) : -1;
  const verb = args.findIndex((word, at) => at > from && verbs.includes(word));
  const rest = args.slice(verb + 1);
  const first = rest.findIndex((word) => address.test(word));
  if (first === -1) return false;
  return (
    rest
      .slice(0, first)
      .some((word) => word === "-" || !word.startsWith("-")) ||
    rest.slice(first + 1).some((word) => address.test(word))
  );
}

const WRITE_METHOD = /^(post|put|patch|delete)$/i;

function methodAfter(args: string[], flags: readonly string[]): boolean {
  return args.some(
    (word, at) =>
      flags.includes(word.toLowerCase()) &&
      WRITE_METHOD.test(args[at + 1] ?? ""),
  );
}

function curlWrites(args: string[]): boolean {
  let method: string | undefined;
  let body = false;
  let asGet = false;
  for (let at = 0; at < args.length; at++) {
    const word = args[at] as string;
    if (word === "--request") method = args[at + 1];
    else if (word.startsWith("--request=")) method = word.slice(10);
    else if (word === "--get") asGet = true;
    else if (
      /^--(data|data-\w+|form|form-string|upload-file|json)(=|$)/.test(word)
    )
      body = true;
    else if (/^-[A-Za-z]/.test(word)) {
      // A bundle of short options (`-sSX POST`, `-XDELETE`, `-d@file`).
      for (let i = 1; i < word.length; i++) {
        const flag = word.charAt(i);
        if (flag === "X") {
          method = word.slice(i + 1) || args[at + 1];
          break;
        }
        if (flag === "d" || flag === "F" || flag === "T") {
          body = true;
          break;
        }
        if (flag === "G") asGet = true;
        // These take a value: the rest of the word is that value, not more options.
        if ("HouAbcewmKx".includes(flag)) break;
      }
    }
  }
  if (method) return WRITE_METHOD.test(method);
  return body && !asGet;
}

function httpie(args: string[]): boolean {
  const plain = args.filter((word) => !word.startsWith("-"));
  const first = plain[0] ?? "";
  if (/^(get|head|options)$/i.test(first)) return false;
  // No method: a `name=value` or `name:=value` item after the address makes it a POST.
  return writesToHost(
    args,
    WRITE_METHOD.test(first) ||
      plain.slice(1).some((word) => /^[\w.[\]-]+:?=(?!=)/.test(word)),
  );
}

function powershellRequest(args: string[]): boolean {
  return writesToHost(
    args,
    methodAfter(args, ["-method"]) ||
      args.some((word) =>
        /^-(body|infile|form)$|^-method:(post|put|patch|delete)$/i.test(word),
      ),
  );
}

/** The DNS and hosting addresses a raw request may write to. */
const WRITE_ADDRESSES: readonly { host: string; path?: RegExp }[] = [
  {
    host: "api.cloudflare.com",
    // The last part is a zone itself: creating, changing and deleting it.
    path: /\/dns_records|\/pages\/projects|\/workers\/(scripts|routes|domains)|^\/client\/v4\/zones(\/[^/?]*)?\/?(\?|$)/i,
  },
  { host: "api.vercel.com" },
  { host: "api.netlify.com" },
  { host: "api.digitalocean.com", path: /^\/v2\/(domains|apps)/i },
  { host: "route53.amazonaws.com" },
];

function writesToHost(args: string[], writes: boolean): boolean {
  if (!writes) return false;
  return args.some((word) => {
    const found =
      /^(?:--?url[=:])?(?:https?:\/\/)?([a-z0-9.-]+)(?::\d+)?([/?][\s\S]*)?$/i.exec(
        word,
      );
    if (!found) return false;
    const host = (found[1] as string).toLowerCase().replace(/\.$/, "");
    const path = found[2] ?? "/";
    return WRITE_ADDRESSES.some(
      (entry) => entry.host === host && (!entry.path || entry.path.test(path)),
    );
  });
}

const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ash", "ksh"]);
/** Words that come before a command and change nothing about which program runs. */
const KEYWORDS = new Set([
  "then",
  "do",
  "else",
  "elif",
  "if",
  "while",
  "until",
  "!",
  "{",
  "}",
]);
/** Wrappers that run the rest of the line, with the options of theirs that take a value. */
const WRAPPERS: Record<string, readonly string[]> = {
  sudo: [
    "-u",
    "-g",
    "-h",
    "-p",
    "-C",
    "-D",
    "-r",
    "-t",
    "--user",
    "--group",
    "--host",
    "--prompt",
    "--close-from",
    "--chdir",
    "--role",
    "--type",
  ],
  busybox: [],
  doas: ["-u", "-C"],
  env: ["-u", "-C"],
  nohup: [],
  nice: ["-n"],
  ionice: ["-c", "-n"],
  time: ["-o", "-f"],
  command: [],
  exec: ["-a"],
  setsid: [],
  stdbuf: [],
  xargs: ["-I", "-n", "-P", "-L", "-d", "-E", "-s"],
  timeout: ["-s", "-k", "--signal", "--kill-after"],
};
const RUNNERS = new Set(["npx", "bunx", "pnpx"]);
const MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);

const POWERSHELLS = new Set(["powershell", "pwsh"]);

/** Whether a word is a program this file reads, after folders and extensions are dropped. */
function isKnown(name: string): boolean {
  return (
    Object.hasOwn(TOOLS, name) ||
    Object.hasOwn(WRAPPERS, name) ||
    SHELLS.has(name) ||
    POWERSHELLS.has(name) ||
    RUNNERS.has(name) ||
    MANAGERS.has(name) ||
    ["cmd", "eval", "su", "runuser", "find"].includes(name)
  );
}

/** A tool of the list named anywhere in a text that cannot be read as commands. */
const NAMES_A_TOOL = new RegExp(
  `(^|[^a-z0-9_-])(${Object.keys(TOOLS)
    .filter((name) => !["git", "curl", "wget", "http", "https"].includes(name))
    .join("|")})(?![a-z0-9_-])`,
  "i",
);

/**
 * A shell that reads its commands from a pipe. What `echo`, `printf` or a heredoc puts into it is read as
 * commands. When that text is not the whole story (a variable, a `printf` format, a filter in between), a
 * tool named in it is enough.
 */
function pipedPublishes(upstream: Segment[], depth: number): boolean {
  let filtered = false;
  for (let at = upstream.length - 1; at >= 0; at--) {
    const { words, input } = upstream[at] as Segment;
    const name = programName(words[0] ?? "");
    const printed =
      name === "echo" || name === "printf"
        ? [
            words
              .slice(1)
              .join(" ")
              .replace(/\\n/g, "\n")
              .replace(/^-[en]+ /, ""),
          ]
        : [];
    for (const text of [...printed, ...input]) {
      if (textPublishes(text, depth + 1)) return true;
      if ((filtered || /[$%]/.test(text)) && NAMES_A_TOOL.test(text))
        return true;
    }
    // `cat` of a heredoc passes its input on unchanged.
    if (!(name === "cat" && words.length === 1)) filtered = true;
    if (!(upstream[at] as Segment).piped) break;
  }
  return false;
}

/** `npm run deploy`: a script's name is all the text says about it. */
function deployScript(manager: string, words: string[]): boolean {
  const [first = "", ...others] = words;
  if (first === "run" || first === "run-script") {
    const script = afterOptions(others, MANAGER_VALUES)[0] ?? "";
    return /deploy|publish/i.test(script);
  }
  // `pnpm deploy` and `yarn deploy` run a script too. A bare `publish` is the package registry.
  return manager !== "npm" && /deploy/i.test(first);
}

const MANAGER_VALUES = [
  "-C",
  "--dir",
  "--cwd",
  "--prefix",
  "--filter",
  "-F",
  "-w",
  "--workspace",
];

/** The script of `-c` and its like (`sh -lc`, `su --command`), or undefined when there is none. */
function inlineScript(args: string[]): string | undefined {
  const flag = args.findIndex(
    (word) =>
      word === "--command" ||
      (/^-[a-z]+$/i.test(word) && word.toLowerCase().includes("c")),
  );
  if (flag === -1) return undefined;
  return args.slice(flag + 1).find((word) => !word.startsWith("-")) ?? "";
}

/** What `env -S` splits into a command, looking only at the options of `env` itself. */
function splitString(args: string[]): string | undefined {
  for (let at = 0; at < args.length; at++) {
    const word = args[at] as string;
    if (word === "--") return undefined;
    if (/^[A-Za-z_]\w*=/.test(word)) continue;
    if (!word.startsWith("-")) return undefined;
    const long = /^--split-string(=|$)/.test(word);
    const short = /^-[a-zA-Z]*S/.test(word);
    if (long || short) {
      const attached = long
        ? word.slice("--split-string=".length)
        : word.slice(word.indexOf("S") + 1);
      return [attached, ...args.slice(at + 1)].join(" ");
    }
    if (takesNext(word, WRAPPERS.env as readonly string[])) at++;
  }
  return undefined;
}

function commandPublishes(
  segment: Segment,
  depth: number,
  upstream: () => Segment[],
): boolean {
  let words = segment.words;
  let at = 0;
  for (;;) {
    const head = words[at];
    if (head === undefined) return false;
    if (KEYWORDS.has(head) || /^[A-Za-z_]\w*\+?=/.test(head)) {
      at++;
      continue;
    }
    const name = programName(head);
    const rest = words.slice(at + 1);
    at = 0;
    if (name === "env") {
      const split = splitString(rest);
      if (split !== undefined) return textPublishes(split, depth + 1);
    }
    if (Object.hasOwn(WRAPPERS, name)) {
      words = afterOptions(rest, WRAPPERS[name] as readonly string[]);
      // `timeout 60 cmd`: the first word left is the time.
      if (name === "timeout") words = words.slice(1);
      continue;
    }
    if (name === "su" || name === "runuser") {
      // After `--`, `runuser` takes a command of its own, whose `-c` is that command's.
      const end = name === "runuser" ? rest.indexOf("--") : -1;
      const script = inlineScript(end === -1 ? rest : rest.slice(0, end));
      if (script !== undefined) return textPublishes(script, depth + 1);
      if (name === "su") return false;
      words = afterOptions(rest, ["-u", "-g", "-G", "--user", "--group"]);
      continue;
    }
    if (name === "find") {
      for (let from = 0; from < rest.length; from++) {
        if (!/^-(exec|execdir|ok|okdir)$/.test(rest[from] as string)) continue;
        let to = from + 1;
        while (to < rest.length && rest[to] !== ";" && rest[to] !== "+") to++;
        const run = {
          words: rest.slice(from + 1, to),
          input: [],
          piped: false,
        };
        if (commandPublishes(run, depth, upstream)) return true;
        from = to;
      }
      return false;
    }
    if (RUNNERS.has(name)) {
      const call = rest.findIndex((word) => word === "-c" || word === "--call");
      if (call !== -1) return textPublishes(rest[call + 1] ?? "", depth + 1);
      words = afterOptions(rest, ["-p", "--package"]);
      continue;
    }
    if (MANAGERS.has(name)) {
      let after = afterOptions(rest, MANAGER_VALUES);
      // `yarn workspace web deploy`.
      if (after[0] === "workspace") after = after.slice(2);
      if (/^(dlx|exec|x)$/.test(after[0] ?? "")) {
        words = afterOptions(after.slice(1), ["-p", "--package"]);
        continue;
      }
      if (deployScript(name, after)) return true;
      // `pnpm wrangler deploy` and `yarn run vercel` run the project's own copy; bare `npm` has no such form.
      const script = after[0] === "run" || after[0] === "run-script";
      const own = script ? afterOptions(after.slice(1), MANAGER_VALUES) : after;
      if (
        (script || name !== "npm") &&
        Object.hasOwn(TOOLS, programName(own[0] ?? ""))
      ) {
        words = own;
        continue;
      }
      return false;
    }
    if (SHELLS.has(name)) {
      const script = inlineScript(rest);
      if (script !== undefined) return textPublishes(script, depth + 1);
      if (segment.input.some((text) => textPublishes(text, depth + 1)))
        return true;
      // With a script file named, the pipe is only that script's data.
      const readsPipe =
        rest.includes("-s") || rest.every((word) => word.startsWith("-"));
      return segment.piped && readsPipe && pipedPublishes(upstream(), depth);
    }
    if (name === "eval") return textPublishes(rest.join(" "), depth + 1);
    if (name === "cmd") {
      const flag = rest.findIndex((word) => /^\/\/?[ck]$/i.test(word));
      return (
        flag !== -1 && textPublishes(rest.slice(flag + 1).join(" "), depth + 1)
      );
    }
    if (POWERSHELLS.has(name)) {
      const flag = rest.findIndex((word) =>
        /^-c(o(m(m(a(nd?)?)?)?)?)?$/i.test(word),
      );
      const script =
        flag !== -1
          ? rest.slice(flag + 1)
          : afterOptions(rest, [
              "-ExecutionPolicy",
              "-ep",
              "-WorkingDirectory",
            ]);
      if (segment.piped && (script.length === 0 || script[0] === "-"))
        return pipedPublishes(upstream(), depth);
      return textPublishes(script.join(" "), depth + 1);
    }
    if (!Object.hasOwn(TOOLS, name)) return false;
    if (rest.includes("--help")) return false;
    return (TOOLS[name] as (args: string[]) => boolean)(rest.map(unescapedArg));
  }
}

/** A subcommand written with escapes (`de\ploy`). A Windows path keeps its backslashes. */
const unescapedArg = (word: string): string =>
  /^[A-Za-z][A-Za-z\\:-]*$/.test(word) ? unescaped(word) : word;

function textPublishes(text: string, depth: number): boolean {
  workLeft -= text.length + 1;
  if (depth > MAX_DEPTH || workLeft < 0) return true;
  const { segments, inner } = segmentsOf(text);
  return (
    segments.some((segment, at) =>
      commandPublishes(segment, depth, () =>
        // The commands of the same pipeline that come before this one.
        segments.slice(Math.max(0, at - 8), at),
      ),
    ) || inner.some((body) => textPublishes(body, depth + 1))
  );
}

/** Whether this command text holds a known publishing or DNS command, or is too long to tell. */
export function publishesOrChangesDns(command: unknown): boolean {
  if (typeof command !== "string") return false;
  if (command.length > MAX_LENGTH) return true;
  workLeft = MAX_WORK;
  return textPublishes(command, 0);
}

/** The rule as the gate asks it: a command of the member's own computer, and nothing else. */
export function publishCommandReason(candidate: {
  toolRef: string;
  args?: unknown;
}): string | undefined {
  if (candidate.toolRef !== "computer_run_command") return undefined;
  const args = candidate.args as { command?: unknown } | null | undefined;
  const command = args?.command;
  if (!publishesOrChangesDns(command)) return undefined;
  // Held without being read: the card must not say it publishes.
  return (command as string).length > MAX_LENGTH
    ? approvalText("reason.tooLongToReview", "en")
    : PUBLISH_COMMAND_REASON;
}
