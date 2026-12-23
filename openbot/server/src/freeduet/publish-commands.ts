/**
 * FreeDuet, D412 (docs/M1_PLAN.md section 347): does this command publish a site or app, or change DNS?
 *
 * A command of a member's own computer is not read by the words floor (`NOT_ACCOUNT_ACTIONS`), so this is
 * the fixed rule that holds the known publishing and DNS commands to a card. `approvals/policy.ts` uses it.
 *
 * It reads the command text as shell words (quotes, joins, substitutions, `sh -c`, `npx` and the like) and
 * matches a closed list of programs and subcommands. It never evaluates anything.
 *
 * IT IS A FLOOR AND NEVER A PROMISE. A package script (`npm run deploy`), an alias, a script file, a shell
 * variable as the program name, `ssh`, `docker run`, a program of another language, or a raw HTTP request
 * to a host not listed here all get past it. When in doubt it says yes: a false "yes" costs the person one
 * click, and Full access lifts it.
 */

import { approvalText } from "@openbot/shared/approval-text";

/** What the person reads on the card. The card shows the command below it. */
export const PUBLISH_COMMAND_REASON = approvalText(
  "reason.publishCommand",
  "en",
);

/** `sh -c` inside `sh -c` and so on: how deep the text is followed. */
const MAX_DEPTH = 6;

type Segment = {
  words: string[];
  /** Text given on standard input (a heredoc or `<<<`): a script when the program is a shell. */
  input: string[];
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
    if (words.length || input.length) segments.push({ words, input });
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
        while (i + 1 < text.length) {
          const stop = text.indexOf("\n", i + 1);
          const line = text.slice(i + 1, stop === -1 ? text.length : stop);
          i = stop === -1 ? text.length : stop;
          if (line.trim() === end) break;
          body.push(line);
        }
        into.push(body.join("\n"));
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
    } else if ("&|;()".includes(c)) {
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

function programName(word: string): string {
  const lower = word.toLowerCase().replace(/(?<=.)@[^/\\]*$/, "");
  if (Object.hasOwn(ALIASES, lower)) return ALIASES[lower] as string;
  const base = (lower.split(/[\\/]/).pop() ?? lower)
    .replace(/\\/g, "")
    .replace(/\.(cmd|exe|ps1|bat)$/, "");
  return Object.hasOwn(ALIASES, base) ? (ALIASES[base] as string) : base;
}

/** Drops the leading options of a wrapper; those in `valued` take the next word too. */
function afterOptions(words: string[], valued: readonly string[]): string[] {
  let at = 0;
  while (at < words.length) {
    const word = words[at] as string;
    if (word === "--") return words.slice(at + 1);
    if (!word.startsWith("-") || word === "-") break;
    at += valued.includes(word) ? 2 : 1;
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
  netlify: (args) => has(args, ["deploy", "rollback"]),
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
    (!args.includes("--dryrun") && uploadsToS3(args)),
  doctl: (args) =>
    has(args, "apps", ["create", "update", "create-deployment"]) ||
    has(args, "compute", "domain", ["create", "delete"]) ||
    has(args, "compute", "domain", "records", ["create", "update", "delete"]),
  az: (args) =>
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
      /^(domains:(add|remove|clear|update)|container:release|releases:rollback|deploy:\w+)$/i.test(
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

/**
 * `aws s3 cp|sync|mv` that writes to a bucket. A download has the s3 address as its source: nothing that is not
 * an option stands before it, and no second s3 address follows it.
 */
function uploadsToS3(args: string[]): boolean {
  if (!has(args, "s3", ["cp", "sync", "mv"])) return false;
  const verb = args.findIndex(
    (word, at) => at > args.indexOf("s3") && /^(cp|sync|mv)$/.test(word),
  );
  const rest = args.slice(verb + 1);
  const address = rest.findIndex((word) => /^s3:\/\//i.test(word));
  if (address === -1) return false;
  return (
    rest.slice(0, address).some((word) => !word.startsWith("-")) ||
    rest.slice(address + 1).some((word) => /^s3:\/\//i.test(word))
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
    path: /\/dns_records|\/pages\/projects|\/workers\/(scripts|routes|domains)/i,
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
      /^(?:--?url[=:])?(?:https?:\/\/)?([a-z0-9.-]+)(?::\d+)?(\/.*)?$/i.exec(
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
  sudo: ["-u", "-g", "-h", "-p", "-C", "-r", "-t"],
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

function commandPublishes(segment: Segment, depth: number): boolean {
  let words = segment.words;
  for (;;) {
    const head = words[0];
    if (head === undefined) return false;
    if (KEYWORDS.has(head) || /^[A-Za-z_]\w*\+?=/.test(head)) {
      words = words.slice(1);
      continue;
    }
    const name = programName(head);
    const rest = words.slice(1);
    if (Object.hasOwn(WRAPPERS, name)) {
      words = afterOptions(rest, WRAPPERS[name] as readonly string[]);
      // `timeout 60 cmd`: the first word left is the time.
      if (name === "timeout") words = words.slice(1);
      continue;
    }
    if (RUNNERS.has(name)) {
      const call = rest.findIndex((word) => word === "-c" || word === "--call");
      if (call !== -1) return textPublishes(rest[call + 1] ?? "", depth + 1);
      words = afterOptions(rest, ["-p", "--package"]);
      continue;
    }
    if (MANAGERS.has(name)) {
      const after = afterOptions(rest, [
        "-C",
        "--dir",
        "--cwd",
        "--prefix",
        "--filter",
        "-F",
        "-w",
        "--workspace",
      ]);
      if (/^(dlx|exec|x)$/.test(after[0] ?? "")) {
        words = afterOptions(after.slice(1), ["-p", "--package"]);
        continue;
      }
      // `pnpm wrangler deploy` runs the project's own copy; npm has no such form.
      if (name !== "npm" && Object.hasOwn(TOOLS, programName(after[0] ?? ""))) {
        words = after;
        continue;
      }
      return false;
    }
    if (SHELLS.has(name)) {
      const flag = rest.findIndex((word) => /^-[a-z]*c[a-z]*$/i.test(word));
      if (flag !== -1) {
        const script = rest.slice(flag + 1).find((w) => !w.startsWith("-"));
        return textPublishes(script ?? "", depth + 1);
      }
      return segment.input.some((text) => textPublishes(text, depth + 1));
    }
    if (name === "eval") return textPublishes(rest.join(" "), depth + 1);
    if (name === "cmd") {
      const flag = rest.findIndex((word) => /^\/\/?[ck]$/i.test(word));
      return (
        flag !== -1 && textPublishes(rest.slice(flag + 1).join(" "), depth + 1)
      );
    }
    if (name === "powershell" || name === "pwsh") {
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
      return textPublishes(script.join(" "), depth + 1);
    }
    if (!Object.hasOwn(TOOLS, name)) return false;
    if (rest.includes("--help")) return false;
    return (TOOLS[name] as (args: string[]) => boolean)(rest);
  }
}

function textPublishes(text: string, depth: number): boolean {
  if (depth > MAX_DEPTH) return false;
  const { segments, inner } = segmentsOf(text);
  return (
    segments.some((segment) => commandPublishes(segment, depth)) ||
    inner.some((body) => textPublishes(body, depth + 1))
  );
}

/** Whether this command text holds a known publishing or DNS command. */
export function publishesOrChangesDns(command: unknown): boolean {
  return typeof command === "string" && textPublishes(command, 0);
}

/** The rule as the gate asks it: a command of the member's own computer, and nothing else. */
export function publishCommandReason(candidate: {
  toolRef: string;
  args?: unknown;
}): string | undefined {
  if (candidate.toolRef !== "computer_run_command") return undefined;
  const args = candidate.args as { command?: unknown } | null | undefined;
  return publishesOrChangesDns(args?.command)
    ? PUBLISH_COMMAND_REASON
    : undefined;
}
