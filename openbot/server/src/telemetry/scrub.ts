/**
 * Take the secrets out of a shell command before it is kept or exported.
 *
 * The approach is the one secret scanners use (gitleaks, detect-secrets, GitHub secret scanning):
 * known token shapes by prefix, then credentials by the name they are passed under, then anything in
 * a URL's userinfo. Each match is replaced with `[REDACTED]` in place, so the command stays readable
 * ("curl -H 'Authorization: Bearer [REDACTED]' https://api.example.com") and an investigator can see
 * what was run without the record becoming a credential store.
 *
 * Deliberately over-eager. A redacted word that was not a secret costs a reader a guess; a secret
 * that survived costs a rotation.
 */

const REDACTED = "[REDACTED]";

/** Token shapes with a vendor prefix or a fixed form. */
const TOKEN_SHAPES: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]{0,16384}?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g, // AWS access key id
  /\bgh[pousr]_[A-Za-z0-9]{36,255}\b/g, // GitHub
  /\bgithub_pat_[A-Za-z0-9_]{22,255}\b/g,
  /\bglpat-[A-Za-z0-9_-]{20,}\b/g, // GitLab
  /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/g, // Slack
  /\bsk-(proj-|ant-)?[A-Za-z0-9_-]{20,}\b/g, // OpenAI, Anthropic
  /\bAIza[0-9A-Za-z_-]{35}\b/g, // Google API key
  /\b(sk|rk)_(live|test)_[0-9a-zA-Z]{16,}\b/g, // Stripe
  /\bnpm_[A-Za-z0-9]{36}\b/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, // JWT
];

/** Names a credential is usually passed under, as an assignment, a flag or a header. */
const SECRET_NAME =
  "(?:[A-Za-z0-9_]{0,64}(?:PASSWORD|PASSWD|PWD|PASS[_-]?PHRASE|SECRET|TOKEN|API[_-]?KEY|APIKEY|ACCESS[_-]?KEY|PRIVATE[_-]?KEY|CREDENTIALS?|AUTH)[A-Za-z0-9_]{0,64})";

const RULES: [RegExp, (match: string, ...groups: string[]) => string][] = [
  // Authorization headers: `Authorization: Bearer x`, `-H "Authorization: Basic x"`.
  [
    /(authorization\s*[:=]\s*(?:bearer|basic|token|digest)?\s*)("[^"]*"|'[^']*'|[^\s'"]+)/gi,
    (_match, lead) => `${lead}${REDACTED}`,
  ],
  [
    /(x-api-key\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s'"]+)/gi,
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  /*
   * Credentials passed positionally: the value is the word after the flag, so nothing in the command
   * names it and the rules below cannot see it. Tool-anchored, and checked before them because a
   * generic rule can mistake an attached short-form password for a flag name — `redis-cli -asecret`
   * reads as a flag called `-asecret`, and the rule for a flag named after a secret then redacts the
   * word after it instead of the password.
   *
   * Each of these refuses a value that begins with `-`, so a flag left bare, which asks for the
   * password interactively, does not swallow the flag that follows it. And each ends where its
   * command does: at a line break, which starts another command whose `-p` is a port again, though
   * not at a line continued with a backslash, which is the same command.
   */
  // `-psecret` for mysql and friends. Nothing separates them: a space means the password is asked for
  // at the prompt and the word after `-p` is the database, so only the attached form is redacted.
  // Case-sensitive on the flag (upstream #819, D302): `-P3306` is mysql's port, and under the `i` flag
  // it matched as `-p`, so the port was redacted and a real `-phunter2` later in the same command
  // stayed in the clear. The command's name stays case-insensitive, as it was, spelled out in classes.
  // With no `i` flag a command with no `-p` no longer ends the scan at the first `mysql`, so the run
  // between the name and the flag is bounded (2,048 characters; D301's rule: stay linear).
  [
    /(\b[Mm][Yy][Ss][Qq][Ll](?:[Dd][Uu][Mm][Pp])?\b(?:[^|;&\\\r\n]|\\[\s\S]){0,2048}?(?:[ \t]|\\\r?\n)-p)("[^"]*"|'[^']*'|[^\s'"-]\S*)/g,
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  // `docker login -p secret`, where `-p` is the password rather than a port.
  [
    /(\bdocker(?:[ \t]|\\\r?\n)+login\b(?:[^|;&\\\r\n]|\\[\s\S])*?(?:[ \t]|\\\r?\n)-p[ \t]*)("[^"]*"|'[^']*'|[^\s'"-]\S*)/gi,
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  // `sshpass -p secret ssh user@host`, where `-p` is the password handed to ssh. Only sshpass's own
  // options are read, `-f file`, `-d fd` and `-P prompt` with the word after them, so the command it
  // wraps keeps its `-p` and `-P`, which are ports. Case matters here: `-P` is sshpass's prompt.
  // The two kinds of option are disjoint (a `-f` that takes a word is only the first kind), so a long
  // run of options cannot be split in two ways: that doubled the work for each option (CodeQL #91).
  [
    /(\bsshpass(?:(?:[ \t]|\\\r?\n)+(?:-[fdP][ \t]*(?:"[^"]*"|'[^']*'|[^\s'"-]\S*)|-(?:[^\sfdPp]|[fdP](?![ \t]*(?:"[^"]*"|'[^']*'|[^\s'"-])))\S*))*?(?:[ \t]|\\\r?\n)+-p[ \t]*)("[^"]*"|'[^']*'|[^\s'"-]\S*)/g,
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  // `redis-cli -a secret`, `-asecret` and `--pass secret`, the same shape under redis-cli's names.
  [
    /(\bredis-cli\b(?:[^|;&\\\r\n]|\\[\s\S])*?(?:[ \t]|\\\r?\n)(?:-a[ \t]*|--pass(?:=|[ \t]+)))("[^"]*"|'[^']*'|[^\s'"-]\S*)/gi,
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  /*
   * Passphrases handed to a tool by position or inside the tool's own word (D301, upstream 1.2.3):
   * `openssl ... -passin pass:X` (also `-passout`, `-pass`), `ssh-keygen -N X` and `-P X` (the new
   * and the old passphrase), and `gpg --passphrase X`, which the named rules below also catch once
   * PASSPHRASE is a secret name. `env:` and `file:` forms name where the secret is, not the secret,
   * so they stay. A value that begins with `-` is the next flag, left alone.
   */
  [
    /(\s-pass(?:in|out)?(?:=|[ \t]+)(?:"|')?pass:)("[^"]*"|'[^']*'|[^\s'"]+)/g,
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  [
    /\bssh-keygen\b(?:[^|;&\\\r\n]|\\[\s\S])*/g,
    (segment) =>
      segment.replace(
        /((?:[ \t]|\\\r?\n)-[NP][ \t]*)("[^"]*"|'[^']*'|[^\s'"-]\S*)/g,
        (_m, lead) => `${lead}${REDACTED}`,
      ),
  ],
  // A quoted key in a JSON body: `-d '{"password":"x"}'`, or `-d "{\\"password\\":\\"x\\"}"` once the
  // shell quoting around it has escaped the inner quotes. The rule below stops at the closing quote
  // of the key, so it never saw these.
  [
    new RegExp(
      `(\\\\?["']${SECRET_NAME}\\\\?["']\\s*:\\s*)(\\\\"[^"\\\\]*\\\\"|"[^"]*"|'[^']*'|[^\\s,}'"\\\\]+)`,
      "gi",
    ),
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  // `NAME=value`, `export NAME=value`, `--name=value`, `NAME: value`.
  [
    new RegExp(
      `((?:--?)?${SECRET_NAME}\\s*[=:]\\s*)(?!\\[REDACTED\\]|(?:bearer|basic|token|digest)\\s)("[^"]*"|'[^']*'|[^\\s'"]+)`,
      "gi",
    ),
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  // `--password value`, `--token value`.
  [
    new RegExp(
      `(--?${SECRET_NAME}\\s+)("[^"]*"|'[^']*'|[^\\s'"-][^\\s'"]*)`,
      "gi",
    ),
    (_m, lead) => `${lead}${REDACTED}`,
  ],
  // `curl -u user:password`, and the other ways curl takes it: `-uuser:password`,
  // `--user=user:password`, `--proxy-user user:password`, and any of them with the pair in quotes.
  // curl's short form for the proxy is `-U`, which is deliberately not here: `-U` is a user agent to
  // wget and an unrelated flag to ssh, and a pair like `wget -U Mozilla:5` is not a credential.
  [
    /(\s(?:-u\s*|--user(?:=|\s+)|--proxy-user(?:=|\s+)))(?:"([^":]*):[^"]*"|'([^':]*):[^']*'|([^\s:"']+):\S+)/g,
    (_m, lead, doubleQuoted, singleQuoted, bare) => {
      const user = doubleQuoted ?? singleQuoted ?? bare;
      return `${lead}${user}:${REDACTED}`;
    },
  ],
  // Userinfo in any URL: `https://user:pass@host`. The user is optional, because
  // `redis://:pass@host` is how a password-only scheme is written.
  [
    /([a-z][a-z0-9+.-]{0,31}:\/\/)([^\s/@:]*):([^\s/@]+)@/gi,
    (_m, scheme, user) => `${scheme}${user}:${REDACTED}@`,
  ],
];

export function scrubCommand(command: string): string {
  let scrubbed = command;
  for (const shape of TOKEN_SHAPES)
    scrubbed = scrubbed.replace(shape, REDACTED);
  for (const [pattern, replace] of RULES) {
    scrubbed = scrubbed.replace(
      pattern,
      replace as (substring: string, ...args: string[]) => string,
    );
  }
  return scrubbed;
}

/**
 * The secret-shaped values in any text, for the audit trail (D301, upstream 1.2.4).
 *
 * Narrower than `scrubCommand`, on purpose. A command is read by a person who wants to see what ran,
 * so `scrubCommand` is over-eager; a sentence, a title or a reason in an audit payload is also read
 * by the person an approval card was shown to, so only what is certainly secret goes: vendor key
 * shapes, a long Bearer value, the password in an address, a private key block, a JWT. Each match is
 * replaced in place by `[REDACTED]`, so the rest of the text and the payload's shape are kept.
 * Every pattern is linear on its input (no nested repeat; the private key block is bounded).
 */
export function scrubSecretShapes(text: string): string {
  if (text.length < 8) return text;
  let scrubbed = text;
  for (const shape of TOKEN_SHAPES)
    scrubbed = scrubbed.replace(shape, REDACTED);
  scrubbed = scrubbed.replace(
    /\b(Bearer[ \t]+)[A-Za-z0-9._~+/=-]{20,}/g,
    (_m, lead) => `${lead}${REDACTED}`,
  );
  scrubbed = scrubbed.replace(
    /([a-z][a-z0-9+.-]{0,31}:\/\/)([^\s/@:]*):([^\s/@]+)@/gi,
    (_m, scheme, user) => `${scheme}${user}:${REDACTED}@`,
  );
  return scrubbed;
}

/**
 * The longest command handed to the scrubber (D301). A command is recorded whole, so the scrubber must
 * not take time that grows with a stranger's input: a longer one is cut here, with a marker, before
 * scrubbing. What is cut is not kept, so no secret in it survives either.
 */
export const MAX_SCRUBBED_COMMAND = 16384;

export function scrubCommandCapped(command: string): string {
  if (command.length <= MAX_SCRUBBED_COMMAND) return scrubCommand(command);
  return `${scrubCommand(command.slice(0, MAX_SCRUBBED_COMMAND))} [... ${command.length - MAX_SCRUBBED_COMMAND} more characters not kept]`;
}
