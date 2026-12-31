import { afterEach, test as bunTest, describe, expect } from "bun:test";
import { createHash } from "node:crypto";
import {
  chmod,
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  readlink,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { hostname, tmpdir } from "node:os";
import { dirname, join } from "node:path";

/**
 * `scripts/backup.sh`, `restore.sh` and `install-backup.sh` (D490) on a machine that is not there.
 *
 * WHAT THIS PROVES: what the scripts decide and in which order. `docker`, `curl`, `sleep`, `df`, `sudo`
 * and `systemctl` are fakes on a PATH that otherwise holds real coreutils. The fake `docker` keeps the
 * database as a few lines of text, and the agent's two volumes as real folders: `/data` and the CLI's
 * login folder. The shell snippets the scripts send into the agent's container run for real against
 * those folders. WHAT IT CANNOT PROVE: that a real Docker and a real PostgreSQL behave as the fakes
 * do. The CI job `backup and restore trial` runs the two scripts against real ones.
 */

const scriptsDirectory = import.meta.dir;
const bash = Bun.which("bash") as string;
const slow = 60_000;
const test = (name: string, run: () => Promise<void>) =>
  bunTest(name, run, slow);

const TOOLS = [
  "awk",
  "bash",
  "cat",
  "chmod",
  "cmp",
  "cp",
  "cut",
  "date",
  "dirname",
  "env",
  "grep",
  "head",
  "install",
  "mkdir",
  "mktemp",
  "mv",
  "rmdir",
  "sed",
  "seq",
  "sh",
  "sha256sum",
  "stat",
  "tail",
  "touch",
  "tr",
  "uname",
  "wc",
];

const SECRETS = {
  postgres: "canary-pg-password-7f3a9c",
  encryption: "canary-key-encryption-key-91bc3d",
  engineKey: "canary-engine-key-44ab10",
  login: "canary-claude-login-9912ef",
  connection: "canary-connection-store-3c55aa",
};
// Built at run time, so that no key-shaped literal is in the repository.
const PLAN_TOKEN = ["sk", "ant", "oat01", "a".repeat(32)].join("-");
const VERIFIER =
  "SCRAM-SHA-256$4096:b2xkc2FsdG9sZHNhbHQ=$b2xkc3RvcmVka2V5:b2xkc2VydmVya2V5";

const ENV_FILE = [
  `POSTGRES_PASSWORD=${SECRETS.postgres}`,
  `KEY_ENCRYPTION_KEY=${SECRETS.encryption}`,
  "SERVER_PORT=3001",
  "APP_PORT=3010",
  "",
].join("\n");
const DB = "tables=3\njournal=7\nrows=42\n";

const FAKES: Record<string, string> = {
  curl: `#!/bin/sh
for a in "$@"; do url="$a"; done
if [ -f "$STATE/app-up" ]; then
  case "$url" in
    */api/capabilities) echo '{"durableHistory":true}'; exit 0 ;;
    *) echo '<meta name="openbot" content="app">'; exit 0 ;;
  esac
fi
exit 7
`,
  // Counts the waits, and can start the agent's service after some of them.
  sleep: `#!/bin/sh
echo "$1" >> "$STATE/sleep.log"
if [ -f "$STATE/agent-after" ] && [ "$(grep -c . "$STATE/sleep.log")" -ge "$(cat "$STATE/agent-after")" ]; then
  : > "$STATE/agent-up"
fi
exit 0
`,
  // The checkout's history: a commit is contained in it unless the state says otherwise.
  git: `#!/bin/sh
shift 2
case "$1" in
  rev-parse) echo 1111111111111111111111111111111111111111 ;;
  describe) echo v9.9 ;;
  merge-base) [ ! -f "$STATE/commit-unknown" ] ;;
  *) exit 1 ;;
esac
`,
  // The computer's own rm, with the computer's PATH: where `rm` is a wrapper, it needs it to find the real one.
  rm: `#!/bin/sh
PATH="$HOST_PATH" exec "$HOST_RM" "$@"
`,
  df: `#!/bin/sh
echo "Filesystem 1024-blocks Used Available Capacity Mounted on"
echo "fake 100000000 1000 $(cat "$STATE/df-available") 1% /"
`,
  docker: `#!/bin/sh
printf 'docker %s\\n' "$*" >> "$STATE/calls.log"
if [ "$1" = inspect ]; then
  case "$3" in
    *working_dir*) cat "$STATE/label-working-dir" 2>/dev/null || echo "$FAKE_REPO/openbot" ;;
    *config_files*) echo "" ;;
    *) echo openbot ;;
  esac
  exit 0
fi
if [ "$1" = run ]; then
  if [ -f "$STATE/list-fails" ]; then cat >/dev/null; exit 1; fi
  [ "$(head -c 5)" = PGDMP ]; status=$?; cat >/dev/null; exit $status
fi
[ "$1" = compose ] || exit 1
shift
if [ "$1" = --env-file ]; then shift 2; fi
vol="$STATE/vol/data"
# A script of the agent's container, run for real, with /data being a folder here.
agent() {
  script="$1"; shift 2
  n=$#
  while [ "$n" -gt 0 ]; do
    a="$1"; shift
    case "$a" in /data/*) a="$vol\${a#/data}" ;; esac
    set -- "$@" "$a"
    n=$((n - 1))
  done
  case "$script" in
    *'echo end'*) sh -c "$script" sh "$@" | sed "s|$vol|/data|g" ;;
    *) exec sh -c "$script" sh "$@" ;;
  esac
}
case "$1" in
  ps)
    case " $* " in
      *" postgres "*) [ -f "$STATE/postgres-up" ] && echo fakepg ;;
      *" agent-freeduet "*) [ -f "$STATE/agent-up" ] && echo fakeagent ;;
    esac
    exit 0 ;;
  up) touch "$STATE/postgres-up"; exit 0 ;;
  stop) rm -f "$STATE/postgres-up"; exit 0 ;;
  run)
    if [ -f "$STATE/run-fails" ]; then echo "build failed" >&2; exit 1; fi
    # A real compose run can print the image build on standard output before the container says anything.
    echo '#1 [internal] load build definition'
    while [ "$1" != -c ]; do shift; done
    shift
    agent "$@"
    exit $? ;;
  exec) ;;
  *) exit 1 ;;
esac
shift
[ "$1" = -T ] && shift
service="$1"; shift
if [ "$service" = agent-freeduet ]; then
  [ -f "$STATE/agent-up" ] || exit 1
  shift 2
  agent "$@"
  exit $?
fi
[ -f "$STATE/postgres-up" ] || { echo 'service "postgres" is not running' >&2; exit 1; }
prog="$1"; shift
case "$prog" in
  pg_isready) exit 0 ;;
  psql)
    sql=""
    while [ $# -gt 0 ]; do
      case "$1" in -c) sql="$2"; shift 2 ;; *) shift ;; esac
    done
    case "$sql" in
      "") cat > "$STATE/role-sql" ;;
      "select 1") echo 1 ;;
      *pg_stat_activity*) cat "$STATE/connections" ;;
      *pg_database_size*) echo 20000000 ;;
      *"from pg_database"*) echo 1 ;;
      *information_schema.tables*) grep '^tables=' "$STATE/db" | cut -d= -f2 ;;
      *__drizzle_migrations*) grep '^journal=' "$STATE/db" | cut -d= -f2 ;;
      *rolpassword*) cat "$STATE/verifier" ;;
      *) exit 1 ;;
    esac
    exit 0 ;;
  pg_dump)
    if [ -f "$STATE/pg_dump-fails" ]; then exit 1; fi
    echo PGDMP; cat "$STATE/db"; echo '--pad--'; head -c 600 /dev/zero | tr '\\000' '.'; echo
    exit 0 ;;
  pg_restore)
    case " $* " in
      *" --list "*) cat >/dev/null; [ ! -f "$STATE/list-fails" ]; exit $? ;;
    esac
    if [ -f "$STATE/restore-fails" ]; then cat >/dev/null; exit 1; fi
    awk 'NR == 1 { next } /^--pad--$/ { exit } { print }' > "$STATE/db"
    exit 0 ;;
  *) exit 1 ;;
esac
`,
  // Only for install-backup.sh.
  id: `#!/bin/sh
case "$1" in -un) echo tester ;; -u) echo 1000 ;; esac
`,
  sudo: `#!/bin/sh
printf '%s\\n' "$*" >> "$STATE/sudo.log"
case "$1" in install|systemctl|rm) exec "$@" ;; esac
exit 99
`,
  systemctl: `#!/bin/sh
printf '%s\\n' "$*" >> "$STATE/systemctl.log"
case "$1" in
  enable) touch "$STATE/enabled" ;;
  restart) touch "$STATE/active" ;;
  disable) rm -f "$STATE/enabled" "$STATE/active" ;;
  is-enabled) [ -f "$STATE/enabled" ] || exit 1 ;;
  is-active) [ -f "$STATE/active" ] || exit 1 ;;
esac
exit 0
`,
};

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0)) {
    await rm(directory, { recursive: true, force: true });
  }
});

const plain = (text: string) =>
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the colours the scripts print
  text.replace(/\x1b\[[0-9;]*m/g, "");

const exists = async (path: string) =>
  lstat(path).then(
    () => true,
    () => false,
  );

async function put(path: string, contents: string, mode?: number) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
  if (mode !== undefined) await chmod(path, mode);
}

async function tree(root: string): Promise<string[]> {
  const lines: string[] = [];
  for (const entry of (await readdir(root, { recursive: true })).sort()) {
    const path = join(root, entry);
    const info = await lstat(path);
    if (info.isSymbolicLink())
      lines.push(`${entry} -> ${await readlink(path)}`);
    else if (info.isDirectory()) lines.push(`${entry}/`);
    else
      lines.push(
        `${entry} ${createHash("sha256")
          .update(await readFile(path))
          .digest("hex")}`,
      );
  }
  return lines;
}

async function build() {
  const dir = await realpath(await mkdtemp(join(tmpdir(), "freeduet-backup-")));
  directories.push(dir);
  const bin = join(dir, "bin");
  const state = join(dir, "state");
  const home = join(dir, "home");
  const repo = join(dir, "work");
  const root = join(repo, "openbot");
  const rootfs = join(dir, "rootfs");
  const data = join(state, "vol/data");
  const login = join(state, "vol/login/.claude");
  for (const directory of [bin, state, home, data, login]) {
    await mkdir(directory, { recursive: true });
  }
  await mkdir(join(rootfs, "etc/systemd/system"), { recursive: true });
  await mkdir(join(rootfs, "run/systemd/system"), { recursive: true });
  for (const tool of TOOLS) {
    const path = Bun.which(tool);
    if (path) await symlink(path, join(bin, tool));
  }
  for (const [name, body] of Object.entries(FAKES)) {
    await put(join(bin, name), body, 0o755);
  }
  await mkdir(join(root, "scripts"), { recursive: true });
  for (const name of [
    "backup.sh",
    "restore.sh",
    "install-backup.sh",
    "require-bash.sh",
  ]) {
    await cp(join(scriptsDirectory, name), join(root, "scripts", name));
  }
  await put(join(root, ".env"), ENV_FILE, 0o600);

  const set = (name: string, value = "1") =>
    put(join(state, name), `${value}\n`);
  await set("postgres-up");
  await set("agent-up");
  await set("connections", "0");
  await set("df-available", "90000000");
  await set("verifier", VERIFIER);
  await put(join(state, "db"), DB);

  // The agent's data volume, with the things a backup must never hold beside the things it does.
  await put(join(data, "engines.yaml"), "engines: {}\n# the person's order\n");
  await put(join(data, "engine-ledger.json"), '{"month":3.5}\n');
  await put(join(data, "keys/groq"), `${SECRETS.engineKey}\n`);
  await put(join(data, "connections/claude.json"), SECRETS.connection);
  await put(join(login, ".credentials.json"), SECRETS.login);

  const environment: Record<string, string> = {
    PATH: bin,
    STATE: state,
    FAKE_REPO: repo,
    HOME: home,
    FREEDUET_INSTALL_ROOT: rootfs,
    HOST_PATH: process.env.PATH ?? "/usr/bin:/bin",
    HOST_RM: Bun.which("rm") as string,
    TERM: "dumb",
  };
  async function run(
    script: string,
    args: string[] = [],
    input?: string,
    extra: Record<string, string> = {},
  ) {
    const child = Bun.spawn({
      cmd: [bash, join(root, "scripts", script), ...args],
      cwd: home,
      env: { ...environment, ...extra },
      stdin: input === undefined ? null : new Blob([input]),
      stdout: "pipe",
      stderr: "pipe",
      timeout: 60_000,
    });
    const [exitCode, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    return { exitCode, output: plain(`${stdout}${stderr}`) };
  }
  const backups = join(home, ".freeduet/backups");
  const list = async (folder = backups) =>
    (await readdir(folder).catch(() => [] as string[])).sort();
  const lines = async (name: string) =>
    (await readFile(join(state, name), "utf8").catch(() => ""))
      .split("\n")
      .filter(Boolean);
  /** A backup made at another time, as this installation's script would have left it. */
  async function older(
    stamp: string,
    { folder = backups, repository = repo, engines = "copied" } = {},
  ) {
    const path = join(folder, `backup-${stamp}Z`);
    await put(
      join(path, ".freeduet-backup"),
      `repository=${repository}\nenv_file=.env\ncomputer=${hostname()}\n`,
    );
    await put(join(path, "record.txt"), `engines=${engines}\n`);
    return path;
  }
  return {
    dir,
    repo,
    root,
    home,
    state,
    data,
    login,
    bin,
    rootfs,
    backups,
    run,
    set,
    unset: (name: string) => rm(join(state, name), { force: true }),
    list,
    older,
    calls: () => lines("calls.log"),
    sudo: () => lines("sudo.log"),
    systemctl: () => lines("systemctl.log"),
    db: () => readFile(join(state, "db"), "utf8"),
    env: () => readFile(join(root, ".env"), "utf8"),
  };
}

type Machine = Awaited<ReturnType<typeof build>>;

/** A good backup of the machine as it is, and where it is. */
async function backedUp(machine: Machine) {
  const result = await machine.run("backup.sh");
  expect(result).toMatchObject({ exitCode: 0 });
  const [name] = (await machine.list()).filter((n) => n.startsWith("backup-"));
  return join(machine.backups, name as string);
}

/** The machine as a fresh checkout on an empty computer. */
async function empty(machine: Machine) {
  await rm(join(machine.root, ".env"));
  await rm(machine.data, { recursive: true, force: true });
  await mkdir(machine.data, { recursive: true });
  await put(join(machine.state, "db"), "tables=0\njournal=none\n");
  await machine.unset("postgres-up");
  await machine.unset("agent-up");
  await rm(join(machine.state, "calls.log"), { force: true });
}

function expectNoSecret(text: string) {
  expect(
    [...Object.values(SECRETS), PLAN_TOKEN, VERIFIER].filter((secret) =>
      text.includes(secret),
    ),
  ).toEqual([]);
}

async function allText(folder: string) {
  let text = "";
  for (const entry of await readdir(folder, { recursive: true })) {
    const path = join(folder, entry);
    if ((await lstat(path)).isFile()) text += await readFile(path, "utf8");
  }
  return text;
}

describe("backup.sh", () => {
  test("a good backup has the files, the record and private permissions, and prints no secret", async () => {
    const machine = await build();
    const result = await machine.run("backup.sh");
    expect(result).toMatchObject({ exitCode: 0 });
    expect(result.output).toContain("Backup made and checked");
    const names = await machine.list();
    expect(names).toHaveLength(1);
    expect(names[0]).toMatch(/^backup-\d{8}-\d{6}Z$/);
    const folder = join(machine.backups, names[0] as string);
    const record = await readFile(join(folder, "record.txt"), "utf8");
    for (const file of [
      "database.dump",
      "env.copy",
      "role-password.sql",
      "engines/engines.yaml",
      "engines/engine-ledger.json",
      "engines/keys/groq",
    ]) {
      const bytes = await readFile(join(folder, file));
      const sha = createHash("sha256").update(bytes).digest("hex");
      expect(record).toContain(`file=${file} ${bytes.length} ${sha}\n`);
      expect((await stat(join(folder, file))).mode & 0o777).toBe(0o600);
    }
    for (const directory of [
      machine.backups,
      folder,
      join(folder, "engines"),
      join(folder, "engines/keys"),
    ]) {
      expect((await stat(directory)).mode & 0o777).toBe(0o700);
    }
    expect((await stat(join(folder, "record.txt"))).mode & 0o777).toBe(0o600);
    expect(await readFile(join(folder, "env.copy"), "utf8")).toBe(ENV_FILE);
    expect(record).toContain("fingerprint=tables=3 journal=7\n");
    expect(record).toContain("engines=copied\n");
    expectNoSecret(result.output);
    expectNoSecret((await machine.calls()).join("\n"));
    expectNoSecret(record);
  });

  test("never reads a CLI's login folder or the connection store: nothing names them and nothing comes from them", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    const text = await allText(folder);
    expect(text).toContain(SECRETS.engineKey);
    expect(text).not.toContain(SECRETS.login);
    expect(text).not.toContain(SECRETS.connection);
    const calls = (await machine.calls()).join("\n");
    expect(calls).not.toContain(".claude");
    expect(calls).not.toContain("connections/");
    // Every path asked of the agent is one of the named engine files.
    const asked = calls.match(/(?<=\s)\/(data|home)\/\S+/g) ?? [];
    expect(asked.length).toBeGreaterThan(0);
    for (const path of asked) {
      expect(path).toMatch(
        /^\/data\/(engines\.yaml|engine-ledger\.json|keys\/[a-z-]+)$/,
      );
    }
  });

  test("does not follow a link in the place of a key, or copy a Claude plan token", async () => {
    const machine = await build();
    await symlink(
      join(machine.login, ".credentials.json"),
      join(machine.data, "keys/google"),
    );
    await put(join(machine.data, "keys/mistral"), `${PLAN_TOKEN}\n`);
    await put(
      join(machine.root, ".env"),
      `${ENV_FILE}CLAUDE_CODE_OAUTH_TOKEN=${PLAN_TOKEN}\n`,
    );
    const result = await machine.run("backup.sh");
    expect(result.exitCode).toBe(3);
    expect(result.output).toContain("keys/google is not a plain file");
    expect(result.output).toContain("it was left out of the copy");
    const [name] = await machine.list();
    const folder = join(machine.backups, name as string);
    const text = await allText(folder);
    expect(text).not.toContain(SECRETS.login);
    expect(text).not.toContain(PLAN_TOKEN);
    expect(await readFile(join(folder, "env.copy"), "utf8")).toBe(ENV_FILE);
    expectNoSecret(result.output);
    // The key file with a plan token is told apart inside the container: no read of it was asked for.
    const reads = (await machine.calls()).filter((call) =>
      call.includes("--freeduet-backup-reads-from-here-- /data/"),
    );
    expect(reads.some((call) => call.endsWith("/data/keys/groq"))).toBe(true);
    expect(reads.filter((call) => call.endsWith("/data/keys/mistral"))).toEqual(
      [],
    );
  });

  test("a line of .env with a byte that is not UTF-8 is not dropped when another line is left out", async () => {
    const machine = await build();
    const odd = Buffer.from([0x4e, 0x41, 0x4d, 0x45, 0x3d, 0xff, 0xfe, 0x0a]);
    await writeFile(
      join(machine.root, ".env"),
      Buffer.concat([
        Buffer.from(ENV_FILE),
        odd,
        Buffer.from(`CLAUDE_CODE_OAUTH_TOKEN=${PLAN_TOKEN}\n`),
      ]),
    );
    const result = await machine.run("backup.sh", [], undefined, {
      LANG: "C.UTF-8",
    });
    expect(result.exitCode).toBe(0);
    const [name] = await machine.list();
    expect(
      await readFile(join(machine.backups, name as string, "env.copy")),
    ).toEqual(Buffer.concat([Buffer.from(ENV_FILE), odd]));
  });

  test("a filter of .env that fails makes no backup", async () => {
    const machine = await build();
    await put(
      join(machine.root, ".env"),
      `${ENV_FILE}CLAUDE_CODE_OAUTH_TOKEN=${PLAN_TOKEN}\n`,
    );
    const realGrep = Bun.which("grep") as string;
    await rm(join(machine.bin, "grep"));
    await put(
      join(machine.bin, "grep"),
      `#!/bin/sh\nif [ "$1 $2 $3" = "-a -v -E" ]; then echo cut; exit 2; fi\nexec ${realGrep} "$@"\n`,
      0o755,
    );
    const result = await machine.run("backup.sh");
    expect(result.exitCode).toBe(1);
    expect(await machine.list()).toEqual([]);
  });

  test("a backup folder that is a link is refused, and what it points at keeps its mode", async () => {
    const machine = await build();
    const elsewhere = join(machine.dir, "elsewhere");
    await mkdir(elsewhere);
    await chmod(elsewhere, 0o755);
    await mkdir(join(machine.home, ".freeduet"));
    await symlink(elsewhere, machine.backups);
    const result = await machine.run("backup.sh");
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("is a link");
    expect((await stat(elsewhere)).mode & 0o777).toBe(0o755);
    expect(await readdir(elsewhere)).toEqual([]);
  });

  test("--wait waits for the engine service too, so the run after a start has the engine settings", async () => {
    const machine = await build();
    await machine.unset("agent-up");
    await machine.set("agent-after", "3");
    const result = await machine.run("backup.sh", ["--wait", "60"]);
    expect(result).toMatchObject({ exitCode: 0 });
  });

  test("--also to a disk that keeps no file permissions is refused, with nothing left there", async () => {
    const machine = await build();
    const disk = join(machine.dir, "disk");
    await mkdir(disk);
    const realStat = Bun.which("stat") as string;
    await rm(join(machine.bin, "stat"));
    await put(
      join(machine.bin, "stat"),
      `#!/bin/sh\ncase "$3" in "${disk}"/*) echo 777; exit 0 ;; esac\nexec ${realStat} "$@"\n`,
      0o755,
    );
    const result = await machine.run("backup.sh", ["--also", disk]);
    expect(result.exitCode).toBe(4);
    expect(result.output).toContain("keeps no file permissions");
    expect(await readdir(disk)).toEqual([]);
    expect(await machine.list()).toHaveLength(1);
  });

  test("--also whose folder is a link writes nothing through it", async () => {
    const machine = await build();
    const disk = join(machine.dir, "disk");
    const elsewhere = join(machine.dir, "elsewhere");
    await mkdir(disk);
    await mkdir(elsewhere);
    await chmod(elsewhere, 0o755);
    await symlink(elsewhere, join(disk, "FreeDuet backups"));
    const result = await machine.run("backup.sh", ["--also", disk]);
    expect(result.exitCode).toBe(4);
    expect(result.output).toContain("is a link");
    expect(await readdir(elsewhere)).toEqual([]);
    expect((await stat(elsewhere)).mode & 0o777).toBe(0o755);
  });

  for (const [name, flag] of [
    ["cannot be read back", "list-fails"],
    ["was not made", "pg_dump-fails"],
  ] as const) {
    test(`a dump that ${name} deletes no older backup, leaves nothing and exits 1`, async () => {
      const machine = await build();
      await machine.older("20200101-000000");
      await machine.older("20200102-000000");
      await machine.set(flag);
      const result = await machine.run("backup.sh", ["--keep", "1"]);
      expect(result.exitCode).toBe(1);
      expect(result.output).toContain(
        "No backup was made, and no older backup was deleted.",
      );
      expect(await machine.list()).toEqual([
        "backup-20200101-000000Z",
        "backup-20200102-000000Z",
      ]);
    });
  }

  test("keeps the newest n, and deletes no folder without its marker, of another installation, or behind a link", async () => {
    const machine = await build();
    await machine.older("20200101-000000");
    await machine.older("20200102-000000");
    await machine.older("20200103-000000");
    await put(join(machine.backups, "backup-20190101-000000Z/mine"), "x");
    await machine.older("20190102-000000", { repository: "/somewhere/else" });
    const outside = await machine.older("20190103-000000", {
      folder: join(machine.dir, "outside"),
    });
    await symlink(outside, join(machine.backups, "backup-20190103-000000Z"));
    const result = await machine.run("backup.sh", ["--keep", "2"]);
    expect(result.exitCode).toBe(0);
    const names = await machine.list();
    expect(names.slice(0, 4)).toEqual([
      "backup-20190101-000000Z",
      "backup-20190102-000000Z",
      "backup-20190103-000000Z",
      "backup-20200103-000000Z",
    ]);
    expect(names).toHaveLength(5);
    expect(await exists(join(outside, "record.txt"))).toBe(true);
  });

  test("keeps 7 unless told otherwise", async () => {
    const machine = await build();
    for (let day = 1; day <= 9; day++)
      await machine.older(`2020010${day}-000000`);
    expect((await machine.run("backup.sh")).exitCode).toBe(0);
    expect(await machine.list()).toHaveLength(7);
  });

  test("refuses while an update holds its lock, and leaves the lock", async () => {
    const machine = await build();
    const lock = join(machine.root, ".logs/update.lock");
    await put(join(lock, "pid"), `${process.pid}\n`);
    const result = await machine.run("backup.sh");
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("is running");
    expect(await exists(join(lock, "pid"))).toBe(true);
    expect(await machine.calls()).toEqual([]);
    expect(await machine.list()).toEqual([]);
  });

  test("refuses a database container of another checkout", async () => {
    const machine = await build();
    await machine.set("label-working-dir", "/another/checkout/openbot");
    const result = await machine.run("backup.sh");
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("belongs to another folder");
    expect((await machine.calls()).join("\n")).not.toContain("pg_dump");
    expect(await machine.list()).toEqual([]);
  });

  test("refuses when the disk has too little room", async () => {
    const machine = await build();
    await machine.set("df-available", "100");
    const result = await machine.run("backup.sh");
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("Not enough room");
    expect(await machine.list()).toEqual([]);
  });

  test("with the engine service down it says so, exits 3 and keeps the newest backup that has the settings", async () => {
    const machine = await build();
    await machine.older("20200101-000000");
    await machine.older("20200102-000000", { engines: "not-read" });
    await machine.unset("agent-up");
    const result = await machine.run("backup.sh", ["--keep", "1"]);
    expect(result.exitCode).toBe(3);
    expect(result.output).toContain("could not all be read");
    const names = await machine.list();
    expect(names).toContain("backup-20200101-000000Z");
    expect(names).not.toContain("backup-20200102-000000Z");
    expect(names).toHaveLength(2);
  });

  test("with the router off there are no engine settings to read", async () => {
    const machine = await build();
    await put(join(machine.root, ".env"), `${ENV_FILE}FREEDUET_ROUTER=off\n`);
    await machine.unset("agent-up");
    expect((await machine.run("backup.sh")).exitCode).toBe(0);
  });

  test("--status says when, how big, how many and where, and changes nothing", async () => {
    const machine = await build();
    const none = await machine.run("backup.sh", ["--status"]);
    expect(none.exitCode).toBe(5);
    await backedUp(machine);
    await rm(join(machine.state, "calls.log"));
    const before = [await tree(machine.home), await tree(machine.repo)];
    const result = await machine.run("backup.sh", ["--status"]);
    expect(result.exitCode).toBe(0);
    expect(result.output).toMatch(/Last good backup: \d{4}-\d\d-\d\dT/);
    expect(result.output).toContain("Size:");
    expect(result.output).toContain("Backups kept:     1");
    expect(result.output).toContain(machine.backups);
    expect(await machine.calls()).toEqual([]);
    expect([await tree(machine.home), await tree(machine.repo)]).toEqual(
      before,
    );
  });

  test("--also copies the checked backup to a second place with the same permissions and keep rule", async () => {
    const machine = await build();
    const disk = join(machine.dir, "disk");
    const there = join(disk, "FreeDuet backups");
    await mkdir(disk);
    await machine.older("20200101-000000", { folder: there });
    await machine.older("20200102-000000", { folder: there });
    const result = await machine.run("backup.sh", [
      "--keep",
      "2",
      "--also",
      disk,
    ]);
    expect(result.exitCode).toBe(0);
    const names = await machine.list(there);
    expect(names).toHaveLength(2);
    expect(names).not.toContain("backup-20200101-000000Z");
    const copy = join(there, names[1] as string);
    expect(await tree(copy)).toEqual(
      await tree(join(machine.backups, names[1] as string)),
    );
    for (const path of [there, copy]) {
      expect((await stat(path)).mode & 0o777).toBe(0o700);
    }
    expect((await stat(join(copy, "env.copy"))).mode & 0o777).toBe(0o600);
  });

  for (const [name, place] of [
    ["is not there", (m: Machine) => join(m.dir, "no-such-disk")],
    ["is inside the repository", (m: Machine) => m.root],
  ] as const) {
    test(`--also to a place that ${name} keeps the first backup and exits 4`, async () => {
      const machine = await build();
      const where = place(machine);
      const result = await machine.run("backup.sh", ["--also", where]);
      expect(result.exitCode).toBe(4);
      expect(result.output).toContain("The second copy was not made.");
      expect(await machine.list()).toHaveLength(1);
      expect(await exists(join(where, "FreeDuet backups"))).toBe(false);
    });
  }

  test("--also to a full disk keeps the first backup, leaves nothing there and exits 4", async () => {
    const machine = await build();
    const disk = join(machine.dir, "disk");
    await mkdir(disk);
    const realCp = Bun.which("cp") as string;
    await rm(join(machine.bin, "cp"));
    await put(
      join(machine.bin, "cp"),
      `#!/bin/sh\ncase "$2" in *"FreeDuet backups"*) exit 1 ;; esac\nexec ${realCp} "$@"\n`,
      0o755,
    );
    const result = await machine.run("backup.sh", ["--also", disk]);
    expect(result.exitCode).toBe(4);
    expect(await machine.list()).toHaveLength(1);
    expect(await machine.list(join(disk, "FreeDuet backups"))).toEqual([]);
  });
});

describe("restore.sh", () => {
  test("into an empty installation brings back the database, .env byte for byte and the engine settings", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await empty(machine);
    const result = await machine.run("restore.sh", [folder]);
    expect(result).toMatchObject({ exitCode: 0 });
    expect(await machine.db()).toBe(DB);
    expect(await machine.env()).toBe(ENV_FILE);
    expect((await stat(join(machine.root, ".env"))).mode & 0o777).toBe(0o600);
    for (const file of ["engines.yaml", "engine-ledger.json", "keys/groq"]) {
      expect(await readFile(join(machine.data, file), "utf8")).toBe(
        await readFile(join(folder, "engines", file), "utf8"),
      );
    }
    expect((await stat(join(machine.data, "keys/groq"))).mode & 0o777).toBe(
      0o600,
    );
    expect(result.output).toContain("NOT brought back");
    expect(result.output).toContain("sign in again");
    expectNoSecret(result.output);
    expectNoSecret((await machine.calls()).join("\n"));
  });

  for (const [name, damage] of [
    [
      "a file whose sha256 changed",
      async (folder: string) =>
        writeFile(join(folder, "database.dump"), "PGDMP\nchanged\n"),
    ],
    [
      "a file the record does not list",
      async (folder: string) =>
        put(join(folder, "engines/keys/openrouter"), "added"),
    ],
  ] as const) {
    test(`refuses a backup with ${name} and touches nothing`, async () => {
      const machine = await build();
      const folder = await backedUp(machine);
      await empty(machine);
      await damage(folder);
      const result = await machine.run("restore.sh", [folder]);
      expect(result.exitCode).toBe(1);
      expect(result.output).toContain("did not pass its check");
      expect(await machine.calls()).toEqual([]);
      expect(await exists(join(machine.root, ".env"))).toBe(false);
    });
  }

  test("refuses a dump that pg_restore cannot list, before it starts anything", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await empty(machine);
    await machine.set("list-fails");
    const result = await machine.run("restore.sh", [folder]);
    expect(result.exitCode).toBe(1);
    expect((await machine.calls()).join("\n")).not.toContain("compose");
  });

  test("refuses while FreeDuet answers", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await machine.set("app-up");
    await put(join(machine.state, "db"), "tables=9\njournal=9\n");
    const result = await machine.run(
      "restore.sh",
      ["--replace", folder],
      "replace\n",
    );
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("FreeDuet is running");
    expect(await machine.db()).toBe("tables=9\njournal=9\n");
  });

  for (const [name, args, input] of [
    ["without --replace", [], "replace\n"],
    ["with --replace and no typed word", ["--replace"], "yes\n"],
  ] as const) {
    test(`refuses a database with data ${name}`, async () => {
      const machine = await build();
      const folder = await backedUp(machine);
      await put(join(machine.state, "db"), "tables=9\njournal=9\n");
      const result = await machine.run("restore.sh", [...args, folder], input);
      expect(result.exitCode).toBe(1);
      expect(await machine.db()).toBe("tables=9\njournal=9\n");
      expect((await machine.list()).length).toBe(1);
      expect((await machine.calls()).join("\n")).not.toContain(
        "--exit-on-error",
      );
    });
  }

  test("replaces only after backing up what is there, never puts an older spend record back, and pruning keeps that backup", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await put(join(machine.state, "db"), "tables=9\njournal=9\n");
    await put(join(machine.data, "engine-ledger.json"), '{"month":9}\n');
    await put(join(machine.data, "engines.yaml"), "engines: {later: 1}\n");
    await machine.unset("agent-up");
    const result = await machine.run(
      "restore.sh",
      ["--replace", folder],
      "replace\n",
    );
    expect(result).toMatchObject({ exitCode: 0 });
    expect(await machine.db()).toBe(DB);
    expect(
      await readFile(join(machine.data, "engine-ledger.json"), "utf8"),
    ).toBe('{"month":9}\n');
    expect(
      await readFile(join(machine.data, "engines.yaml"), "utf8"),
    ).toContain("the person's order");
    const saved = (await machine.list()).find((n) =>
      n.startsWith("before-restore-"),
    ) as string;
    expect(
      await readFile(join(machine.backups, saved, "database.dump"), "utf8"),
    ).toContain("tables=9");
    // Read through `compose run`: nothing the build printed is in the saved files.
    for (const [file, contents] of [
      ["engines.yaml", "engines: {later: 1}\n"],
      ["engine-ledger.json", '{"month":9}\n'],
      ["keys/groq", `${SECRETS.engineKey}\n`],
    ] as const) {
      expect(
        await readFile(join(machine.backups, saved, "engines", file), "utf8"),
      ).toBe(contents);
    }
    const calls = (await machine.calls()).join("\n");
    expect(calls.lastIndexOf("pg_dump")).toBeLessThan(
      calls.indexOf("--exit-on-error"),
    );
    await machine.set("agent-up");
    await machine.run("backup.sh", ["--keep", "1"]);
    expect(await machine.list()).toContain(saved);
  });

  test("replaces nothing when what is there cannot be backed up", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await put(join(machine.state, "db"), "tables=9\njournal=9\n");
    await machine.set("pg_dump-fails");
    const result = await machine.run(
      "restore.sh",
      ["--replace", folder],
      "replace\n",
    );
    expect(result.exitCode).toBe(1);
    expect(await machine.db()).toBe("tables=9\njournal=9\n");
  });

  test("a restore that stops part of the way exits 20 and says so", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await empty(machine);
    await machine.set("restore-fails");
    const result = await machine.run("restore.sh", [folder]);
    expect(result.exitCode).toBe(20);
    expect(result.output).toContain("may be only part restored");
  });

  test("says which engine settings it could not put back, and exits 20", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await empty(machine);
    await machine.set("run-fails");
    const result = await machine.run("restore.sh", [folder]);
    expect(result.exitCode).toBe(20);
    expect(result.output).toContain("could not be put back");
    expect(await machine.db()).toBe(DB);
  });

  test("refuses while an update holds its lock, before it asks Docker anything", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await empty(machine);
    await put(join(machine.root, ".logs/update.lock/pid"), `${process.pid}\n`);
    const result = await machine.run("restore.sh", [folder]);
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("is running");
    expect(await machine.calls()).toEqual([]);
  });

  for (const [name, arrange] of [
    [
      "a commit this folder does not contain",
      async (machine: Machine, _folder: string) =>
        machine.set("commit-unknown"),
    ],
    [
      "more database migrations than this folder has",
      async (machine: Machine, _folder: string) =>
        put(
          join(machine.root, "server/drizzle/meta/_journal.json"),
          '{"entries":[{"tag":"0000_a"}]}\n',
        ),
    ],
  ] as const) {
    test(`refuses a backup with ${name}, and goes on with a warning under --from-newer-version`, async () => {
      const machine = await build();
      const folder = await backedUp(machine);
      await put(join(machine.state, "db"), "tables=9\njournal=9\n");
      await rm(join(machine.state, "calls.log"));
      await arrange(machine, folder);
      const refused = await machine.run(
        "restore.sh",
        ["--replace", folder],
        "replace\n",
      );
      expect(refused.exitCode).toBe(1);
      expect(refused.output).toContain("made by a newer version");
      expect(refused.output).not.toContain("Type replace");
      expect((await machine.calls()).join("\n")).not.toContain("compose");
      expect(await machine.db()).toBe("tables=9\njournal=9\n");
      expect(await machine.env()).toBe(ENV_FILE);

      const forced = await machine.run(
        "restore.sh",
        ["--replace", "--from-newer-version", folder],
        "replace\n",
      );
      expect(forced).toMatchObject({ exitCode: 0 });
      expect(forced.output).toContain(
        "Warning: this backup was made by a newer",
      );
      expect(forced.output.indexOf("Warning:")).toBeLessThan(
        forced.output.indexOf("Type replace"),
      );
      expect(await machine.db()).toBe(DB);
    });
  }

  test("the .env it keeps aside holds no Claude plan token, and it says so", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await put(
      join(machine.root, ".env"),
      `${ENV_FILE}NEW=1\nCLAUDE_CODE_OAUTH_TOKEN=${PLAN_TOKEN}\n`,
    );
    await put(join(machine.state, "db"), "tables=0\njournal=none\n");
    const result = await machine.run("restore.sh", [folder]);
    expect(result).toMatchObject({ exitCode: 0 });
    const aside = (await readdir(machine.root)).find((n) =>
      n.startsWith(".env.before-restore-"),
    ) as string;
    expect(await readFile(join(machine.root, aside), "utf8")).toBe(
      `${ENV_FILE}NEW=1\n`,
    );
    expect((await stat(join(machine.root, aside))).mode & 0o777).toBe(0o600);
    expect(result.output).toContain("is not kept in that saved copy");
    expectNoSecret(result.output);
  });

  for (const [name, state, args] of [
    ["before the typed word", "tables=9\njournal=9\n", ["--replace"]],
    ["before an empty restore", "tables=0\njournal=none\n", []],
  ] as const) {
    test(`says what comes back ${name}, and the document says the same`, async () => {
      const machine = await build();
      const folder = await backedUp(machine);
      await put(join(machine.state, "db"), state);
      const result = await machine.run("restore.sh", [...args, folder], "no\n");
      const start = result.output.search(
        /This replaces, with|The database here is empty/,
      );
      const end = result.output.search(/Type replace to go on|Restoring\n/);
      expect(start).toBeGreaterThan(-1);
      const said = result.output
        .slice(start, end)
        .trim()
        .replace(/made \S+ \(UTC\)/, "made <time> (UTC)")
        .replace("project openbot", "project <project>");
      for (const words of [
        "a paid engine",
        "Full access",
        "may send again",
        "paid engines cost",
      ]) {
        expect(said).toContain(words);
      }
      const document = await readFile(
        join(scriptsDirectory, "../../docs/design/backups.md"),
        "utf8",
      );
      expect(document).toContain(said);
    });
  }

  test("a password file that is not the one line backup.sh writes is never run", async () => {
    const machine = await build();
    const folder = await backedUp(machine);
    await empty(machine);
    const sql = "DROP DATABASE openbot;\n";
    await writeFile(join(folder, "role-password.sql"), sql);
    const record = await readFile(join(folder, "record.txt"), "utf8");
    await writeFile(
      join(folder, "record.txt"),
      record.replace(
        /^file=role-password\.sql .*$/m,
        `file=role-password.sql ${sql.length} ${createHash("sha256").update(sql).digest("hex")}`,
      ),
    );
    const result = await machine.run("restore.sh", [folder]);
    expect(result.exitCode).toBe(20);
    expect(result.output).toContain("is not what backup.sh writes");
    expect(await exists(join(machine.state, "role-sql"))).toBe(false);
  });

  test("no script of FreeDuet runs it, or turns the daily backup on", async () => {
    const own = ["backup.sh", "restore.sh", "install-backup.sh"];
    for (const folder of [
      scriptsDirectory,
      join(scriptsDirectory, "../../scripts"),
    ]) {
      for (const name of await readdir(folder)) {
        if (!/\.(sh|ps1)$/.test(name) || own.includes(name)) continue;
        const source = await readFile(join(folder, name), "utf8");
        expect({
          name,
          runs: /(?<![-\w])(restore|install-backup|backup)\.sh/.test(source),
        }).toEqual({ name, runs: false });
      }
    }
  });
});

describe("install-backup.sh", () => {
  const units = (machine: Machine) =>
    join(machine.rootfs, "etc/systemd/system");

  test("--print changes nothing and needs no sudo", async () => {
    const machine = await build();
    const result = await machine.run("install-backup.sh", ["--print"]);
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain("Persistent=true");
    expect(result.output).toContain("RandomizedDelaySec=");
    expect(result.output).toContain("User=tester");
    expect(await machine.sudo()).toEqual([]);
    expect(await readdir(units(machine))).toEqual([]);
  });

  test("asks first, and with no answer changes nothing", async () => {
    const machine = await build();
    const result = await machine.run("install-backup.sh", [], "\n");
    expect(result.exitCode).toBe(1);
    expect(await machine.sudo()).toEqual([]);
  });

  for (const [name, folder] of [
    ["a space", "a disk"],
    ["a quote", 'a"disk'],
    ["a percent sign", "a%disk"],
    ["a newline", "a\ndisk"],
  ] as const) {
    test(`refuses a path with ${name} in a unit file`, async () => {
      const machine = await build();
      const disk = join(machine.dir, folder);
      await mkdir(disk);
      const result = await machine.run("install-backup.sh", [
        "--yes",
        "--also",
        disk,
      ]);
      expect(result.exitCode).toBe(1);
      expect(result.output).toContain("cannot carry safely");
      expect(await machine.sudo()).toEqual([]);
      expect(await readdir(units(machine))).toEqual([]);
    });
  }

  for (const [name, place] of [
    ["is inside the repository", async (m: Machine) => m.root],
    [
      "has a link for its folder",
      async (m: Machine) => {
        const disk = join(m.dir, "disk");
        await mkdir(disk);
        await symlink(m.home, join(disk, "FreeDuet backups"));
        return disk;
      },
    ],
    [
      "keeps no file permissions",
      async (m: Machine) => {
        const disk = join(m.dir, "disk");
        await mkdir(disk);
        const realStat = Bun.which("stat") as string;
        await rm(join(m.bin, "stat"));
        await put(
          join(m.bin, "stat"),
          `#!/bin/sh\ncase "$3" in "${disk}"/*) echo 777; exit 0 ;; esac\nexec ${realStat} "$@"\n`,
          0o755,
        );
        return disk;
      },
    ],
  ] as const) {
    test(`refuses at install a second place that ${name}`, async () => {
      const machine = await build();
      const where = await place(machine);
      const result = await machine.run("install-backup.sh", [
        "--yes",
        "--also",
        where,
      ]);
      expect(result.exitCode).toBe(1);
      expect(result.output).toContain("Nothing was changed.");
      expect(await machine.sudo()).toEqual([]);
      expect(await readdir(units(machine))).toEqual([]);
    });
  }

  test("writes a timer and a service that systemd accepts, keeps --also, and --remove leaves the backups", async () => {
    const machine = await build();
    const disk = join(machine.dir, "disk");
    await mkdir(disk);
    const result = await machine.run("install-backup.sh", [
      "--yes",
      "--also",
      disk,
    ]);
    expect(result).toMatchObject({ exitCode: 0 });
    const service = join(units(machine), "freeduet-backup.service");
    const timer = join(units(machine), "freeduet-backup.timer");
    expect(await readFile(service, "utf8")).toContain(
      `ExecStart=/bin/bash ${machine.root}/scripts/backup.sh --wait 900 --also ${disk}\n`,
    );
    expect(await machine.systemctl()).toContain("enable freeduet-backup.timer");
    const analyze = Bun.which("systemd-analyze");
    if (analyze) {
      const child = Bun.spawn({
        cmd: [analyze, "verify", service, timer],
        stdout: "pipe",
        stderr: "pipe",
      });
      const [status, errors] = await Promise.all([
        child.exited,
        new Response(child.stderr).text(),
      ]);
      expect({ status, errors: errors.includes("freeduet-backup") }).toEqual({
        status: 0,
        errors: false,
      });
    }
    const again = await machine.run("install-backup.sh", [
      "--yes",
      "--also",
      disk,
    ]);
    expect(again.output).toContain("already on");

    await backedUp(machine);
    const removed = await machine.run("install-backup.sh", [
      "--remove",
      "--yes",
    ]);
    expect(removed.exitCode).toBe(0);
    expect(await readdir(units(machine))).toEqual([]);
    expect(await machine.list()).toHaveLength(1);
  });
});

describe("what the scripts hold", () => {
  const source = (name: string) =>
    readFile(join(scriptsDirectory, name), "utf8");

  test("the key files named are the providers of the Engines page", async () => {
    const panel = await source("../agent-freeduet/freeduet/engine_panel.py");
    const providers = new Set(
      [...panel.matchAll(/Provider\(\s*"([a-z0-9-]+)"/g)].map((m) => m[1]),
    );
    const listed = (await source("backup.sh")).match(/^PROVIDER_IDS="(.*)"$/m);
    expect(new Set(listed?.[1]?.split(" "))).toEqual(providers as Set<string>);
  });

  test("the image that checks a dump is the one the database runs on", async () => {
    const image = (await source("backup.sh")).match(/^PG_IMAGE="(.*)"$/m)?.[1];
    expect(await source("../docker-compose.yml")).toContain(
      `image: ${image}\n`,
    );
  });

  test("no login or config location of any CLI is named", async () => {
    for (const name of ["backup.sh", "restore.sh", "install-backup.sh"]) {
      const text = await source(name);
      for (const forbidden of [
        /\.claude/,
        /claude\.json/,
        /\.credentials/,
        /CLAUDE_CONFIG_DIR/,
        /connections\//,
        /\bpkill\b/,
        /\bset\s+-[a-z]*x/,
      ]) {
        expect(text).not.toMatch(forbidden);
      }
    }
  });
});
