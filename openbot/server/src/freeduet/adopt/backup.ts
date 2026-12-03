/**
 * The backup the move takes first, which is the only way back
 * (docs/design/single-user-to-sign-in.md, sections 6.3 and 6.6).
 *
 * A COPY OF EVERY SECRET. The dump holds the whole database: the saved logins (sealed with a key that
 * is in the settings file, so whoever has both has them), the sessions, the approval rules, every
 * conversation. So the file is made with `O_EXCL` and mode 0600 BEFORE a byte is written to it, in a
 * folder git ignores, and it is not trusted afterwards without looking: a file system that cannot
 * keep permissions (a Windows drive mounted into WSL) is refused, and so is a dump that does not
 * start like one. The tool stops when it cannot make a backup. There is no way to skip it.
 *
 * WHICH `pg_dump`. The one on the computer, when it is at least as new as the server (an older one
 * refuses to dump a newer server, and a dump that fails halfway is worse than none). Otherwise the one
 * inside the stack's own postgres container, which is the server's own version by construction, and
 * only after proving that container IS the server `DATABASE_URL` points at, by the time that server
 * started: two stacks on one computer, each with an `openbot` database, are how a backup of the wrong
 * database would be made and believed.
 *
 * THE PASSWORD NEVER GOES ON A COMMAND LINE, where every program the same user runs can read it. It
 * goes to `pg_dump` in the environment, as libpq expects.
 */
import {
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readSync,
  statSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";
import { Refusal } from "./preconditions";

export type Spawned = { code: number; stdout: string; stderr: string };

/** Runs a program. Replaced in tests, so the choice between the ways of dumping can be tried. */
export type Spawner = (
  command: string[],
  options?: {
    env?: Record<string, string>;
    cwd?: string;
    /** A file descriptor to write the program's output to. Without it the output is returned. */
    stdoutFd?: number;
  },
) => Promise<Spawned>;

export const spawner: Spawner = async (command, options = {}) => {
  try {
    const child = Bun.spawn(command, {
      env: options.env,
      cwd: options.cwd,
      stdin: "ignore",
      stdout: options.stdoutFd ?? "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, code] = await Promise.all([
      options.stdoutFd === undefined
        ? new Response(child.stdout as ReadableStream).text()
        : Promise.resolve(""),
      new Response(child.stderr as ReadableStream).text(),
      child.exited,
    ]);
    return { code, stdout, stderr };
  } catch (error) {
    // The program is not there, or could not be started.
    return {
      code: 127,
      stdout: "",
      stderr: error instanceof Error ? error.message : String(error),
    };
  }
};

export type BackupRequest = {
  databaseUrl: string;
  /** The server's major version, from the database itself. */
  serverMajor: number;
  /** When the server started, in whole seconds since 1970, from the database itself. */
  serverStartedAt: string;
  /** The folder the file goes in. Made, private to the user, when it is not there. */
  directory: string;
  /** Where the stack's docker-compose.yml is, for the way through its postgres container. */
  composeDirectory: string;
  /** A `pg_dump` to try first (the PG_DUMP setting). */
  pgDump?: string;
  now?: Date;
  spawn?: Spawner;
  /** Tests only: the platform the owner-only rule is judged for. Default `process.platform`. */
  platform?: NodeJS.Platform;
};

export type BackupResult = {
  path: string;
  /** The file's name alone, which is all the audit trail is given. */
  name: string;
  bytes: number;
  via: "pg_dump" | "docker";
};

type Connection = {
  user: string;
  database: string;
  /** What libpq reads, so that nothing secret is on a command line. */
  env: Record<string, string>;
};

/** The parts of the database address that `pg_dump` needs, as libpq's own environment. */
export function connectionOf(databaseUrl: string): Connection {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Refusal(
      "DATABASE_URL is not an address this tool can read, so it cannot make a backup.",
    );
  }
  const decode = (value: string) => {
    try {
      return decodeURIComponent(value);
    } catch {
      throw new Refusal(
        'DATABASE_URL has a part that is not percent-encoded, so it cannot make a backup. A literal "%" must be written "%25".',
      );
    }
  };
  const user = decode(url.username);
  const database = decode(url.pathname.replace(/^\//, ""));
  const env: Record<string, string> = {
    PGHOST:
      url.searchParams.get("host") ?? url.hostname.replace(/^\[|\]$/g, ""),
    PGUSER: user,
    PGDATABASE: database,
    PGCONNECT_TIMEOUT: "10",
  };
  if (url.port) env.PGPORT = url.port;
  if (url.password) env.PGPASSWORD = decode(url.password);
  const sslmode = url.searchParams.get("sslmode");
  if (sslmode) env.PGSSLMODE = sslmode;
  return { user, database, env };
}

/** The program's environment, with only what it needs from this one. */
function childEnvironment(
  extra: Record<string, string>,
): Record<string, string> {
  return {
    PATH: process.env.PATH ?? "",
    HOME: process.env.HOME ?? "",
    LC_ALL: "C",
    ...extra,
  };
}

const majorOf = (versionLine: string): number | undefined => {
  const found = /\(PostgreSQL\)\s+(\d+)/.exec(versionLine);
  return found ? Number(found[1]) : undefined;
};

type Route =
  | { via: "pg_dump"; command: string[]; env: Record<string, string> }
  | {
      via: "docker";
      command: string[];
      env: Record<string, string>;
      cwd: string;
    };

async function chooseRoute(request: BackupRequest): Promise<Route> {
  const run = request.spawn ?? spawner;
  const connection = connectionOf(request.databaseUrl);
  const why: string[] = [];

  const program = request.pgDump ?? "pg_dump";
  const version = await run([program, "--version"], {
    env: childEnvironment({}),
  });
  if (version.code === 0) {
    const major = majorOf(version.stdout);
    if (major !== undefined && major >= request.serverMajor) {
      return {
        via: "pg_dump",
        command: [program, "--format=custom", "--no-password"],
        env: childEnvironment(connection.env),
      };
    }
    why.push(
      `the pg_dump on this computer is version ${major ?? "unknown"}, and the database is version ${request.serverMajor}, which an older pg_dump will not dump`,
    );
  } else {
    why.push(`there is no pg_dump on this computer (looked for ${program})`);
  }

  const composeFile = join(request.composeDirectory, "docker-compose.yml");
  if (!existsSync(composeFile)) {
    why.push(
      "there is no docker-compose.yml here to dump from the stack's postgres container",
    );
  } else {
    const inContainer = (rest: string[]) => [
      "docker",
      "compose",
      "exec",
      "-T",
      "postgres",
      ...rest,
    ];
    const started = await run(
      inContainer([
        "psql",
        "-U",
        connection.user,
        "-d",
        connection.database,
        "-Atc",
        "select extract(epoch from pg_postmaster_start_time())::bigint::text",
      ]),
      { env: childEnvironment({}), cwd: request.composeDirectory },
    );
    if (started.code !== 0) {
      why.push(
        "the stack's postgres container could not be asked (is it running, from this folder?)",
      );
    } else if (started.stdout.trim() !== request.serverStartedAt) {
      why.push(
        "the postgres container in this folder is not the server DATABASE_URL points at, so a dump from it would be a backup of another database",
      );
    } else {
      return {
        via: "docker",
        command: inContainer([
          "pg_dump",
          "-U",
          connection.user,
          "--format=custom",
          connection.database,
        ]),
        env: childEnvironment({}),
        cwd: request.composeDirectory,
      };
    }
  }

  throw new Refusal(
    `A backup cannot be made, so nothing was changed: ${why.join("; and ")}. Install the PostgreSQL client tools (version ${request.serverMajor} or newer) so that pg_dump is on the PATH, or set PG_DUMP to its full path, or start the stack's postgres container from the openbot folder.`,
  );
}

/** What a failed program said, short and on one line. */
const said = (text: string) => text.trim().replace(/\s+/g, " ").slice(0, 400);

function removeQuietly(path: string) {
  try {
    unlinkSync(path);
  } catch {
    // Nothing to remove.
  }
}

/**
 * D293, native Windows. Unix mode bits mean nothing on NTFS (`statSync().mode` never says "private"), so
 * there "private to the person" is an access list: allow entries of its own for the user who runs the server
 * and, as root is on Linux, for the system (S-1-5-18) and the local Administrators group (S-1-5-32-544), whom
 * no list keeps out; and no inherited entries (the folder's own list, which may name other users, does not
 * apply). It is set with `icacls /inheritance:r /grant:r` and then READ BACK through .NET, as plain lines
 * with the trustees as SIDs (not icacls' own text, which is in the system's language, and not SDDL, which
 * writes some SIDs as two-letter aliases) and judged: the list must be protected (no inheritance), hold an
 * allow entry for the user's SID, and hold no other entry than allow entries, none inherited, of those
 * three SIDs. Anything else, or a failure of either program, is a refusal like the file system that cannot
 * keep modes: the file is removed and nothing was changed.
 */
const SID = /^S-1-\d+(?:-\d+)+$/;

const windowsProgram = (relative: string, fallback: string): string => {
  const root = process.env.SystemRoot ?? process.env.SYSTEMROOT;
  return root ? join(root, "System32", relative) : fallback;
};

/** What PowerShell says of a file's access list. */
export type AclRead = {
  /** The SID of the user who runs the server. */
  user: string;
  /** Inheritance from the folder is switched off. */
  protectedList: boolean;
  /** Every access entry the file has, inherited or not. */
  rules: { type: string; sid: string; inherited: boolean }[];
};

/**
 * The user's SID and the file's access list, from one PowerShell call. It reads the list through .NET
 * (`FileInfo.GetAccessControl`), not `Get-Acl`: from a process that PowerShell 7 started, the 5.1 that this
 * runs could not load the module `Get-Acl` lives in (seen on a hosted runner, 3 December 2026).
 */
export async function readAcl(path: string, run: Spawner): Promise<AclRead> {
  const script =
    "$ErrorActionPreference='Stop';" +
    "if(Test-Path -LiteralPath $env:FREEDUET_ACL_PATH -PathType Container){$acl=(New-Object System.IO.DirectoryInfo($env:FREEDUET_ACL_PATH)).GetAccessControl()}else{$acl=(New-Object System.IO.FileInfo($env:FREEDUET_ACL_PATH)).GetAccessControl()};" +
    "'user '+[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value;" +
    "'protected '+$acl.AreAccessRulesProtected;" +
    "foreach($r in $acl.GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier])){'rule '+$r.AccessControlType+' '+$r.IdentityReference.Value+' '+$r.IsInherited}";
  const answer = await run(
    [
      windowsProgram(
        join("WindowsPowerShell", "v1.0", "powershell.exe"),
        "powershell.exe",
      ),
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      script,
    ],
    {
      env: {
        ...(process.env as Record<string, string>),
        FREEDUET_ACL_PATH: path,
      },
    },
  );
  const read = parseAclLines(answer.stdout);
  if (answer.code !== 0 || !read) {
    throw new Error(
      `the access list could not be read (${said(answer.stderr) || `code ${answer.code}`})`,
    );
  }
  return read;
}

/** The lines `readAcl` asks PowerShell for, or null when they are not that. Pure. */
export function parseAclLines(stdout: string): AclRead | null {
  let user: string | undefined;
  let protectedList: boolean | undefined;
  const rules: AclRead["rules"] = [];
  for (const raw of stdout.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "") continue;
    const [word, ...rest] = line.split(" ");
    if (word === "user" && rest.length === 1 && SID.test(rest[0])) {
      user = rest[0];
    } else if (word === "protected" && rest.length === 1) {
      if (rest[0] !== "True" && rest[0] !== "False") return null;
      protectedList = rest[0] === "True";
    } else if (word === "rule" && rest.length === 3 && SID.test(rest[1])) {
      if (rest[2] !== "True" && rest[2] !== "False") return null;
      rules.push({
        type: rest[0],
        sid: rest[1],
        inherited: rest[2] === "True",
      });
    } else {
      return null;
    }
  }
  if (user === undefined || protectedList === undefined) return null;
  return { user, protectedList, rules };
}

/**
 * The two principals of Windows that can always read a file of the person's: the system itself and the local
 * Administrators group (its members can take ownership of any file). They are what root is on Linux, where a
 * mode of 0600 does not keep root out either, so a list that holds them besides the person is still "private".
 */
const ALWAYS_ABLE = ["S-1-5-18", "S-1-5-32-544"];

/**
 * Whether an access list is the owner-only one: protected (nothing inherited from the folder), every entry an allow
 * entry of its own, the user among them, and nobody else but the system and the Administrators group. Pure, so the
 * rule can be tried with any list on any system.
 *
 * D294 (the native Windows launcher): `allowInherited` is for a FOLDER that the person's own profile holds, such as
 * the launcher's data folder under `%LOCALAPPDATA%`. Such a folder takes its list from its parent, so it is not
 * protected and its entries are inherited. It is still owner-only when every entry is an allow entry of the same three
 * SIDs and nobody else is named. The default stays as it was: a backup file is judged with no inheritance at all.
 */
export function isOwnerOnlyAcl(
  read: AclRead,
  options: { allowInherited?: boolean } = {},
): boolean {
  const allowInherited = options.allowInherited === true;
  if (!allowInherited && !read.protectedList) return false;
  if (!read.rules.some((rule) => rule.sid === read.user)) return false;
  return read.rules.every(
    (rule) =>
      rule.type === "Allow" &&
      (allowInherited || !rule.inherited) &&
      (rule.sid === read.user || ALWAYS_ABLE.includes(rule.sid)),
  );
}

/** Gives the file to the running user alone. Throws with the reason when it cannot. */
export async function restrictToOwner(
  path: string,
  run: Spawner,
): Promise<void> {
  const { user: sid } = await readAcl(path, run);
  const granted = await run([
    windowsProgram("icacls.exe", "icacls.exe"),
    path,
    "/inheritance:r",
    "/grant:r",
    `*${sid}:(F)`,
  ]);
  if (granted.code !== 0) {
    throw new Error(
      `icacls said: ${said(granted.stderr || granted.stdout) || `it stopped with code ${granted.code}`}`,
    );
  }
}

/** Whether the file's access list is the owner-only one. Throws when it cannot be read. */
export async function isOwnerOnly(
  path: string,
  run: Spawner,
  options: { allowInherited?: boolean } = {},
): Promise<boolean> {
  return isOwnerOnlyAcl(await readAcl(path, run), options);
}

const stamp = (when: Date) =>
  when
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.(\d{3})Z$/, "$1Z");

/**
 * Takes the backup, or refuses. Returns where the file is.
 *
 * Whatever happens, no half-made file is left behind: a file that is not a whole dump is removed,
 * because it is a copy of the secrets that is good for nothing.
 */
export async function takeBackup(
  request: BackupRequest,
): Promise<BackupResult> {
  const run = request.spawn ?? spawner;
  const route = await chooseRoute(request);

  try {
    mkdirSync(request.directory, { recursive: true, mode: 0o700 });
  } catch (error) {
    throw new Refusal(
      `The backup folder ${request.directory} cannot be made: ${error instanceof Error ? error.message : String(error)}. Nothing was changed.`,
    );
  }
  const name = `single-user-backup-${stamp(request.now ?? new Date())}.dump`;
  const path = join(request.directory, name);

  let fd: number;
  try {
    // Exclusive, and private from the first moment it exists.
    fd = openSync(path, "wx", 0o600);
  } catch (error) {
    throw new Refusal(
      `The backup file ${path} cannot be created: ${error instanceof Error ? error.message : String(error)}. Nothing was changed.`,
    );
  }

  const windows = (request.platform ?? process.platform) === "win32";
  if (windows) {
    // Private from the first moment on NTFS too: before the dump writes its first byte.
    try {
      await restrictToOwner(path, run);
    } catch (error) {
      closeSync(fd);
      removeQuietly(path);
      throw new Refusal(
        `The backup file ${path} could not be made private to you (${error instanceof Error ? error.message : String(error)}), and the backup holds every secret in the database, so it was removed and nothing was changed.`,
      );
    }
  }

  let finished: Spawned;
  try {
    finished = await run(route.command, {
      env: route.env,
      cwd: route.via === "docker" ? route.cwd : undefined,
      stdoutFd: fd,
    });
  } finally {
    closeSync(fd);
  }
  if (finished.code !== 0) {
    removeQuietly(path);
    throw new Refusal(
      `The backup failed, so nothing was changed. ${route.command[0]} said: ${said(finished.stderr) || `it stopped with code ${finished.code}`}`,
    );
  }

  // Look at what was made before trusting it as the way back.
  const bytes = statSync(path).size;
  const header = Buffer.alloc(5);
  const reader = openSync(path, "r");
  try {
    readSync(reader, header, 0, 5, 0);
  } finally {
    closeSync(reader);
  }
  if (header.toString("latin1") !== "PGDMP" || bytes < 512) {
    removeQuietly(path);
    throw new Refusal(
      "The file the backup made is not a PostgreSQL dump, so it was removed and nothing was changed.",
    );
  }
  if (windows) {
    let isPrivate: boolean;
    try {
      isPrivate = await isOwnerOnly(path, run);
    } catch {
      isPrivate = false;
    }
    if (!isPrivate) {
      removeQuietly(path);
      throw new Refusal(
        `The backup file ${path} is not readable by you alone (its access list could not be set or read back), and the backup holds every secret in the database, so it was removed and nothing was changed. Give --backup-dir a folder on a drive that keeps file permissions (NTFS).`,
      );
    }
    return { path, name, bytes, via: route.via };
  }
  const mode = statSync(path).mode & 0o777;
  if ((mode & 0o077) !== 0) {
    // Try once to make it private; a file system that cannot keep modes will say so here.
    try {
      chmodSync(path, 0o600);
    } catch {
      // Judged below.
    }
    if ((statSync(path).mode & 0o077) !== 0) {
      removeQuietly(path);
      throw new Refusal(
        `The folder ${request.directory} is on a file system that does not keep file permissions, and the backup holds every secret in the database, so it was removed and nothing was changed. Give --backup-dir a folder on a Linux file system.`,
      );
    }
  }
  return { path, name, bytes, via: route.via };
}
