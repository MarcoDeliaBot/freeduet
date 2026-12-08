# FreeDuet running natively on Windows, without Docker (D290, phase 1)

Written 3 December 2026. Status: a study and a spike. Nothing here is built, and nothing in it has run on a Windows machine yet.

The maintainer ordered the work on 3 December 2026 at 07:04 ("lavora alla versione Windows ora"), as an explicit exception to the two weeks of live runs (D282). This pull request is phase 1 of the plan in section 7: this document, and one CI workflow (`.github/workflows/windows-native-spike.yml`) that asks the first real question on a hosted Windows runner. The decision is in `docs/M1_PLAN.md`, section 229, and the roadmap row is 236.

## How to read this document

Each claim carries one of three marks.

- **[code]** I read it in this repository, at the file or the name given. It is checked.
- **[Microsoft, from memory]** A fact about Windows or a Microsoft product that I wrote from general knowledge. The Microsoft pages (Windows Sandbox, AppContainer isolation, Claude Code's setup page) could not be fetched by the executor that wrote the first version: the fetch tool asked for a permission that nobody answered. The coordinator then checked two of them with a web search on 3 December 2026 and those facts now carry **[Microsoft Learn]** (Windows Sandbox overview) or **[Claude Code setup page]**. **Everything still marked "from memory" (AppContainer details, restricted tokens, job objects, Python on Windows, and the rest) is unchecked. Phase 2 starts by checking each one, and a recommendation that rests on one says so.**
- **[estimate]** A number or a duration that I worked out from other numbers. It is a plan, not a measurement.

The numbers of the maintainer's own PC (memory and image sizes, section 1) are his measurement of 2 December 2026, given in the brief; I did not re-measure them.

## 1. The goal and the numbers

Today FreeDuet on Windows runs in WSL 2 and Ubuntu, with Docker installed and hidden there by the D288 and D289 installer. Measured on the maintainer's PC on the night of 2 December 2026:

| What | Measured |
|---|---|
| Containers' memory, total | about 2.2 GB: postgres 264 MB, whisper 615 MB, agent-freeduet 88 MB, agent-computer 67 MB, langgraph 34 MB, supervisor 34 MB, and 15 member computers (`openbot-computer-<member>`) of about 70 MB each |
| Images | server 2.19 GB, agent-computer 4.51 GB, whisper 0.99 GB, agent-freeduet 0.87 GB, supervisor 0.43 GB, langgraph 0.30 GB, agent-bot 0.20 GB |
| Install | 10 to 12 clicks, a restart, an Ubuntu user, a long download |

Two things the 2.2 GB hides. First, the server, the worker and the app are not containers: `scripts/start.sh` starts them as processes of the host (`bun ... src/production-entry.ts`, `worker/src/index.ts`, and the app through Vite) [code: `start.sh`, "2/4 Server" and the worker block; the same in `desktop/src-tauri/src/stack.rs`]. Inside WSL they run in the WSL virtual machine, so they are not in the container figure, and the virtual machine itself has a cost of its own. Second, the 15 member computers sit idle at about 70 MB each (1.05 GB together) until a member opens a browser, and then a browser is "a few hundred MB" [code: the `COMPUTER_MAX_BROWSERS` comment in `docker-compose.yml`].

The goal: an app that installs in about 4 clicks, with no WSL, no Ubuntu and no Docker, and runs in about 1 to 1.5 GB. Section 6 shows why that is plausible [estimate] and what it depends on: members' computers and dictation started on demand, not kept running.

## 2. Inventory of the stack

Everything `scripts/start.sh` starts, from `openbot/docker-compose.yml`, the Dockerfiles and `start.sh`. "Where" says whether it is a container or a process of the host today.

| Service | Where | Language and runtime | Port (loopback) | What it needs from Linux | Who talks to it |
|---|---|---|---|---|---|
| postgres | container, `pgvector/pgvector:pg17` | Postgres 17 with the pgvector extension | 5432 | The image. A data volume. `pg_isready`. `start.sh` also sets the password through `psql` over the container's socket [code: `set_database_password`] | server, worker, the `migrate` job; the server's backup runs `pg_dump` from the machine, else through `docker compose exec` [code: `server/src/freeduet/adopt/backup.ts`] |
| migrate | one-shot container, the server image | Bun, `server/scripts/migrate.ts` | none | Nothing: `postgres.js` and drizzle's migrator. Needs the `vector` extension to exist (section 4.2) | postgres |
| server | process of the host | Bun and TypeScript (Hono, drizzle, better-auth, CopilotKit runtime) | 3001 | See section 3: `SIGTERM`, `git`, a few paths | the app (browser), agent-freeduet (tool calls), worker, supervisor, agent-computer |
| worker | process of the host | Bun, `worker/src/index.ts` | none | Nothing found | postgres, server (`/internal/routines/run`) |
| app | process of the host (Vite dev server on 3010); in the server image a built `app/dist` that the server can serve (`APP_DIST_DIR`) | TypeScript, Vite, React | 3010 | Nothing | the person's browser |
| agent-freeduet | container | Python 3.12 with fastapi, uvicorn, httpx, PyYAML, websockets (all pure Python or with Windows wheels) [code: `agent-freeduet/requirements.txt`]; Node 24 and the `claude` CLI 2.1.311 (npm) inside the image | 4230 | `start_new_session` and `os.killpg` [code: `claude_cli.py`]; `fcntl` (falls back) [code: `locking.py`]; `os.chmod` modes; `loop.connect_read_pipe(sys.stdin)` in the bridge [code: `bridge/mcp_server.py`]; an allowlisted environment with no Windows names [code: `PASSED_ENV` in `claude_cli.py`] | server (AG-UI calls), the `claude` child, the bridge |
| `claude -p` (child of agent-freeduet) | inside the agent-freeduet container | Node program, run with a fixed lock-down (section 4.4) | none | `CLAUDE_CONFIG_DIR` on a volume | agent-freeduet, the bridge (it launches it) |
| MCP bridge (`python -m freeduet.bridge`) | child of `claude -p`, same container | Python, stdio JSON-RPC, then one JSON line over loopback TCP with a secret to the parent [code: `bridge/ipc.py`] | an ephemeral port of the parent | stdin as an asyncio pipe | `claude -p`, agent-freeduet |
| agent-langgraph | container | Bun (not Python), `agent-langgraph/src` | 4201 | Nothing | server |
| agent-bot | container | Bun, `agent-bot/src`, an OpenAI-only sample | 4200 | Nothing; `start.sh` skips it for Anthropic | server |
| whisper | container, profile `whisper`, only when dictation is local | `whisper.cpp` v1.9.5 `whisper-server` (C++), model `large-v3-turbo-q5_0` (574 MB), `ffmpeg`, a Bun script that downloads the model; an `sh` entrypoint [code: `whisper/Dockerfile`, `entrypoint.sh`] | 4240 | `sh`, `nproc`, `/models`, `/tmp` | server (`/v1/audio/transcriptions`) |
| supervisor | container | Bun and `dockerode` | 4500 to 4300 | The Docker socket (root-equivalent), SPIRE socket, `docker.ts` creates one container per member with `CapDrop ALL`, `no-new-privileges`, `PidsLimit 512`, a memory limit, volumes for workspace and profiles [code: `supervisor/src/docker.ts`] | server (four verbs, token) |
| agent-computer, one shared, and `openbot-computer-<member>`, one per member | container, image `openbot-agent-computer` (4.51 GB) | Bun with Playwright and a Chromium, Firefox and WebKit; Xvfb; `/bin/bash`; LibreOffice, Inkscape, `rsvg-convert`, `ffmpeg`, git, Python venv with the office libraries | 4100 (and a port per computer) | Everything in section 5 | server, supervisor |
| spire-server, spire-agent, spire-init | containers, optional | Go (upstream images) | none | Docker socket, `pid: host`, Unix sockets | supervisor, computers |
| agent-harness | container, profile `harness`, off | upstream sample | 4202 | n/a | off |

Differences from the brief's premise, so nobody builds on a wrong picture:

- **langgraph and the supervisor are Bun and TypeScript, not Python.** Only agent-freeduet is Python [code: their Dockerfiles].
- **Whisper is `whisper.cpp`, not faster-whisper** [code: `whisper/Dockerfile`]. There is no reason to change engine: `whisper.cpp` is C++ with no Python, and its server already speaks the route the server uses.
- **The server, the worker and the app already run on the host.** Only the containers have to be replaced; the part that is Bun and TypeScript is closest to done.

## 3. What in the code is Linux only

A read of the paths that start processes or touch the operating system. Searched in `server/src`, `worker/src`, `toolkit/src`, `shared`, `supervisor/src`, `agent-computer/src`, `agent-freeduet/freeduet` and `scripts`.

**Server, worker, toolkit, shared (TypeScript).** Few calls, and some are already Windows aware.

| Call | Where | What happens on Windows |
|---|---|---|
| `SIGINT` and `SIGTERM` handlers | `server/src/index.ts`, the shutdown block | `SIGINT` works; `SIGTERM` is not delivered by Windows [Microsoft, from memory], so a stop must come through a route, an exit code or `taskkill`. The launcher has to stop the server by a shutdown request, not a signal. |
| `Bun.spawnSync(["git", ...])` | `server/src/freeduet/build-info.ts` | Needs `git` only for the build stamp; a missing `git` must give "unknown", to be checked. |
| `pg_dump`, else `docker compose exec` | `server/src/freeduet/adopt/backup.ts` | Natively there is no compose: ship `pg_dump.exe` with the Postgres binaries. The `PG_DUMP` setting already names a program. |
| `powershell.exe` for a credential lock | `server/src/provider-oauth-lock.ts` | Already written for Windows (it checks `process.platform`). |
| The `docker` call of the learning container | `server/src/learning/ensure-container.ts` | Only with Intelligence on; the installer writes `FREEDUET_INTELLIGENCE=off` [code: CLAUDE.md, D20]. |
| The Kubernetes service account path | `server/src/computer/sandbox.ts` | Only for a Kubernetes deployment. |
| `OPENBOT_TOOL_URL` default `http://host.docker.internal:3001/...` | `docker-compose.yml` | Native, the services are on the same host: `http://127.0.0.1:3001/...`. |
| `localhost` resolving to `::1` first | the compose comment on the Postgres port | Bun fails the connection instead of falling back. Use `127.0.0.1` everywhere. |

I found no Unix socket, no `fork` and no `/proc` read in these trees. CI already runs one Bun test on `windows-latest` (the job `startup (windows-latest)` runs `bun test app/tests/build-cache.test.ts` [code: `ci.yml`]), and the desktop app and the programs helper already build and run there, so Bun itself is known to run on that runner. What nobody has run is the server against a database.

**The scripts are all Bash.** `start.sh` (952 lines), `stop.sh`, `update.sh`, `processes.sh`, `secrets.sh`, `install.sh` use `bash`, `curl`, `openssl rand`, `seq`, `mktemp`, `ps` and `docker compose`. A native stack has no bash. The replacement is a launcher written once, in Rust, inside the desktop app: `desktop/src-tauri/src/stack.rs` and `supervise.rs` already raise "the Compose services, then the three processes that are not containers" and keep the three host processes alive with a restart limit and backoff [code: the module comments of both files]. Native, `stack.rs` starts processes instead of compose services. That is the largest single reuse in this plan.

**agent-freeduet (Python).**

| Call | Where | Windows |
|---|---|---|
| `start_new_session=True` and `os.killpg(pid, SIGKILL)` | `claude_cli.py`, `start`/`stop` | Do not exist. A Job object with "kill on close" (or `taskkill /T /F`) stops the CLI and the bridge it launched. This is the one place that must change in the lock-down's own code. |
| `PASSED_ENV` is `PATH, HOME, USER, LOGNAME, LANG, ..., TMPDIR, CLAUDE_CONFIG_DIR` | `claude_cli.py` | A Windows program needs `SystemRoot`, `USERPROFILE`, `APPDATA`, `LOCALAPPDATA`, `TEMP`, `TMP`, `PATHEXT`, `COMSPEC`, `HOMEDRIVE`, `HOMEPATH` [Microsoft, from memory]. Without `SystemRoot` a Node program usually fails to start its network stack. The allowlist gets Windows names; the rule that no `ANTHROPIC_*` name or token passes stays. |
| `loop.connect_read_pipe(..., sys.stdin)` | `bridge/mcp_server.py` | On Windows the default asyncio loop (Proactor) does not read an ordinary stdin pipe this way [Microsoft, from memory; known Python behaviour]. Read stdin in a thread. Output already uses `sys.stdout.buffer`, so no `\r\n` conversion. |
| `fcntl.flock` | `locking.py` | Already falls back to a lock per path inside the process (single uvicorn process). Adequate if there is one process; `msvcrt.locking` if not. |
| `os.chmod(..., 0o600)`, `0o700`, `0o400` and `os.open(..., 0o600)` | `claude_cli.py` (`mcp.json` holds the loopback secret), `engine_panel.py`, `checkpoints.py` | On Windows these modes do not set an access list. The private temp folder of the user keeps the file away from other users, but this has to be checked, not assumed. |
| `claude_bin()` is `claude`, started with `create_subprocess_exec` | `claude_cli.py` | Finds `claude.exe`; does not run a `claude.cmd` (what `npm -g` leaves). Use the native installer's `.exe` (section 4.4). |
| `python -m freeduet.bridge` with `PYTHONPATH` in the MCP config | `write_mcp_config` | The embeddable Python ignores `PYTHONPATH` when its `._pth` file is present [Microsoft/Python, from memory]; the package root goes into the `._pth`. |

**agent-computer.** `/bin/bash -c` with `detached: true` and `process.kill(-pid, "SIGKILL")` (`shell.ts`); `Xvfb` with a file descriptor 3 for the display number (`virtual-display.ts`); Chromium with `--no-sandbox` unless `SANDBOX_ENABLED` (`profiles.ts`); workspace at `/workspace`, profiles at `/profiles`. See section 5.

**whisper.** `sh`, `nproc` (`entrypoint.sh`, `threads.sh`): a Bun launcher replaces them (`os.availableParallelism()`). The model downloader is already a Bun script.

## 4. What replaces each part

### 4.1 Bun, the server and the app

Recommendation: **run them as they are, from source, as the desktop app's supervisor starts them today**, with Bun for Windows bundled in the app. Bun supports Windows, and the pinned 1.4.3 already installs and runs in CI on a Windows runner [code: `ci.yml`, `startup`, `desktop-windows-bundle.yml`]. The app is served as a build (`app/dist`, through `APP_DIST_DIR`) instead of Vite's dev server: that removes a process and about 150 to 300 MB [estimate] of dev tooling from a person's PC. Open choice for phase 2: ship the TypeScript as source plus a production `node_modules`, or as Bun single-file executables (`bun build --compile`). `docs/design/installer.md` already lists the executable as an assumption. I recommend source plus a production `node_modules` first (easy to update, easy to debug) and an executable later only if the size matters.

What phase 2 has to prove: the migrations, the server's boot and its test suite on Windows (path separators and line endings in tests are the likely failures).

### 4.2 Postgres

This is the one part where the code has a hard requirement. Facts from the code:

- `server/drizzle/0000_schema.sql` runs `CREATE EXTENSION IF NOT EXISTS vector` and creates a column `embedding vector(1536)`; migration `0010_drop_the_document_index.sql` drops both again (`DROP EXTENSION IF EXISTS "vector"`). So a database made from nothing needs pgvector to exist at migration 0000, and does not need it afterwards. There are 84 migration files.
- The SQL uses `gen_random_uuid()`, `pg_advisory_xact_lock(hashtextextended(...))` (19 places, one `pg_advisory_unlock`), `FOR UPDATE SKIP LOCKED` (once), and three PL/pgSQL functions (the append-only audit trigger and others) [code: `drizzle/*.sql`, `src/db/apply-migrations.ts`]. The server code uses `LISTEN` or `NOTIFY` in no file I found.
- `postgres.js` connects over TCP. CI's server suite needs `max_connections=200` [code: `docs/dev/ci.md`], a real server, not a single-connection engine.

| Option | What it is | For | Against |
|---|---|---|---|
| **A. Portable Postgres 17 binaries for Windows, shipped in the app** | A zip of the server binaries (no installer), with `pgvector` built for it, started by the launcher as a user process with its own data folder, loopback only | Same engine as Docker, so the SQL, the advisory locks, the trigger and the 84 migrations behave exactly as in production and in CI; `pg_dump` comes with it (the backup path already uses it); about 100 to 250 MB of memory with a small `shared_buffers` [estimate] | We carry a Postgres: updates, security fixes, a major-version upgrade path (dump and restore). pgvector for Windows has to be built or taken from a source we trust, and its licence and checksum recorded in `NOTICE.md`. About 250 to 300 MB on disk [estimate] |
| B. PGlite (Postgres compiled to WASM, in the Bun process) | An in-process Postgres | No second process, small, no binaries; has a `vector` extension | Single connection (CI and the server use a pool; the suite peaks near 90 connections), slower, a WASM memory ceiling, an unusual `pg_dump` story, and the server would need a driver change in `server/src/db`, which is the most sensitive code in the repository (stored data). A rewrite for a saving of 100 MB. |
| C. SQLite | A different database | Smallest | Not Postgres: advisory locks, `SKIP LOCKED`, PL/pgSQL, `uuid`, drizzle's Postgres schema. A port of the whole data layer. Rejected. |
| D. The runner's or the person's own Postgres | Ask for an installed one | Nothing to ship | The person must install and configure it; not "4 clicks". Rejected for the default. |

**Recommendation: A**, with pgvector, and as a decision for the maintainer: whether to keep pgvector at all. The only use of the extension is a column dropped by migration 0010. A new native install could start from a migration file in which migration 0000 no longer asks for the extension. That would change a migration that every existing database has already run, and the migrator stamps migrations, so it is a data-and-migrations decision for a review, not something this pull request does. The spike measures the effect: it runs the shipped migrations first (expected to fail where pgvector is missing) and then a copy without the extension line, to see whether anything else is wrong. Decision 2 in section 10.

Security: Postgres on Windows refuses to run with administrator rights. `pg_ctl` drops to a restricted token when started by an administrator, and `postgres.exe` started directly is refused (measured in phase 2, section 12); a standard user needs nothing [Microsoft/Postgres, from memory].

### 4.3 The Python service

agent-freeduet is 50 modules of Python with five dependencies, all of which have Windows wheels [code: `requirements.txt`; wheels: from memory, `pip download --platform win_amd64` is the check in phase 3].

| Option | For | Against |
|---|---|---|
| **A. Embeddable Python 3.12 plus a `site-packages` folder built in CI, hashed, shipped in the app** | No install, no admin, no network at first run, per-user, about 40 to 60 MB [estimate]; the same pinned versions as the image; updates replace a folder | No `pip` or `venv` at run time (not needed); the `._pth` file ignores `PYTHONPATH` (section 3, one line to fix); we own the Python security updates |
| B. `uv` fetches Python at first run | Small to ship | Needs the network at first start and a download we do not control; a first-run failure mode |
| C. A frozen executable (PyInstaller or similar) | One file | Antivirus false positives are common, slower start, harder to debug, no gain over A |
| D. Rewrite in TypeScript | One runtime | 50 modules and the tests: a different project |

**Recommendation: A.** The member computers' own Python (the office libraries, `python3 -m venv /workspace/...` in several members' prompts) is a different question and belongs to section 5.

### 4.4 `claude -p` on Windows

How agent-freeduet locks the CLI [code: `claude_cli.py`, `LOCKDOWN_ARGS`, `TEXT_ARGS`, `PASSED_ENV`]: the prompt goes in on stdin, never on the command line; `--tools ""` disables every built-in tool; `--strict-mcp-config` with one `--mcp-config` naming only the freeduet bridge; `--disable-slash-commands`; `--allowedTools mcp__freeduet`; `--permission-mode dontAsk`; `--no-session-persistence`; an environment allowlist that strips every `ANTHROPIC_*` name and the plan token so the CLI runs on the person's own login and never on a key; `DISABLE_AUTOUPDATER=1`; a fresh empty working folder under the temp folder per run (`docs/design/member-cli-isolation.md`).

What is Linux only in that lock-down: only the process-group stop and the environment allowlist's names (section 3). **The flags are platform independent**: they are the CLI's own behaviour, so they hold on Windows if the CLI honours them there, which phase 3 tests with the same fake-CLI golden tests that run in CI.

**What the setup page says about native Windows [Claude Code setup page, read by the coordinator on 3 December 2026]:** Claude Code is supported on Windows 10 1809 and later and Windows Server 2019 and later, with 4 GB of RAM or more, x64 or ARM64. It installs from PowerShell or CMD and does not need to run as Administrator. Git for Windows is optional: with it, Claude Code uses Git Bash for its Bash tool (`CLAUDE_CODE_GIT_BASH_PATH` sets the path if it cannot find it); without it, it uses the PowerShell tool for shell commands. **Claude Code's own sandboxing is "not supported" on native Windows** and exists only under WSL 2.

What this means for the lock-down of `claude -p`:

- **Tools FreeDuet disables.** `--tools ""` disables every built-in tool, so neither the Bash tool nor the PowerShell tool is offered to a member, on any platform. The only tools a member holds are those of the freeduet bridge (`--allowedTools mcp__freeduet`, `--strict-mcp-config`, `--permission-mode dontAsk`). Whether Git for Windows is present therefore changes which shell tool Claude Code would use, not whether a member has one: none. This rests on the flag behaving on Windows as on Linux, which phase 3 tests (the page does not say it, and the golden tests use a fake CLI).
- **A shell tool appearing on Windows.** A PowerShell tool exists on Windows where Git Bash does not. A new built-in tool is only a risk if `--tools ""` does not cover it. Phase 3 adds a test against the real CLI on a Windows runner that lists the tools of a run and fails if any built-in tool is offered. Until that has run, this is not proven.
- **The CLI's sandbox is not a layer we can count on.** On Linux the member's `claude -p` runs inside the agent-freeduet container, so the container is the boundary. On native Windows Claude Code's own sandbox is unavailable, so nothing under the CLI isolates the `claude` process itself. The lock-down flags, the environment allowlist and the empty working folder (`docs/design/member-cli-isolation.md`) are then the whole defence of that process; the bridge's loopback secret and the server's approval gate are unchanged. This is one more reason to run the `claude` process under a job object and, in phase 4, to consider running it as an account of its own.

Open questions, still **[from memory, to be checked]** unless the line says otherwise, and the first things phase 3 settles:

1. Whether the CLI starts on native Windows with no Git for Windows, with `--tools ""`. The page says Git for Windows is optional, so MinGit is not needed for the CLI **[Claude Code setup page]**; the start-up with these exact flags is still to be run.
2. The CLI's native Windows installer and its location (per user), and `DISABLE_AUTOUPDATER` with a pinned version: the image pins `claude-code` 2.1.311 and a native install must pin too, so a CLI release cannot change a lock-down flag under us.
3. **Where the login lives.** In Docker the CLI's config is a volume of its own (`freeduet-claude-login`). Natively the default is the person's profile folder, which holds their own Claude Code settings, memory files (`CLAUDE.md`), agents and skills. The lock-down turns off MCP servers and slash commands but not a user-level `CLAUDE.md` or settings, so a member could read the person's own instructions, and FreeDuet would be near the person's login folder, which `CLAUDE.md` of this repository forbids it to read. **Recommendation: a `CLAUDE_CONFIG_DIR` of FreeDuet's own** (`%LOCALAPPDATA%\FreeDuet\claude`), as in Docker. The cost is one sign-in inside FreeDuet ("Connect your AI", `docs/design/connect-your-ai.md`), which is a screen that already exists. FreeDuet still never opens that folder.

### 4.5 The MCP bridge

It is a Python stdio JSON-RPC server that the CLI launches, and it reaches the parent over `127.0.0.1` with a per-run secret and `hmac.compare_digest` [code: `bridge/ipc.py`, `mcp_server.py`]. Loopback TCP works the same on Windows. Two changes: read stdin in a thread (section 3), and set `PYTHONUTF8=1` so Python's pipes use UTF-8 and not the console code page. Neither changes the protocol.

### 4.6 Whisper

`whisper.cpp` has Windows builds [Microsoft/GitHub, from memory: the project publishes Windows binaries in its releases; otherwise CI builds it with CMake and MSVC on `windows-latest`, as the Dockerfile builds it on Linux from a pinned tag and commit]. The server speaks to it over HTTP on 4240, so only the launcher changes. `ffmpeg` is needed (`--convert`): a static `ffmpeg.exe` is 80 to 100 MB in the common builds [estimate], and a trimmed one with only the audio decoders is much smaller. Memory: 615 MB measured, the largest single process. **Recommendation: start it when the person first dictates and stop it after a few idle minutes** (the same culling idea as the idle computers). The model (574 MB) stays a download on first use, as today (`shared/whisper-models.ts`, pinned by SHA-256 and size). CPU only, as today.

### 4.7 langgraph and agent-bot

Both are Bun programs with no Linux need: they can run as processes of the host, or be dropped. `start.sh` always starts and waits for langgraph (`agent-langgraph`); `agent-bot` is skipped for Anthropic. With `FREEDUET_ROUTER=on`, `MANAGED_AGENT_AG_UI_URL` points at agent-freeduet (4230). Whether FreeDuet needs langgraph at all with the router on is **not checked**; if not, dropping it saves its 34 MB and 0.3 GB of image. Phase 2 answers it with a test that boots the server without it.

### 4.8 The supervisor and SPIRE

The supervisor exists to hold the Docker socket and expose four member-level verbs (create, start, stop, remove a computer) [code: `supervisor/src/docker.ts`]. Natively there is no Docker socket, so the supervisor becomes a part of the launcher (Rust) or a small Bun process that asks the computer host of section 5 for the same four verbs. The token between the server and the supervisor (`SUPERVISOR_TOKEN`, the per-member computer token) stays: it is a protocol, not a Linux feature. SPIRE attests containers by their Docker labels, so it does not carry over: the product already runs "without workload identity and reports that state explicitly" [code: the compose comment on SPIRE], and that stays so. A replacement (the computer host signing a per-member identity) is a later question and a security decision.

## 5. The members' closed computers

This is the hard part, because the isolation is a safety feature and Windows has no container that a normal user can start without WSL or Hyper-V.

### 5.1 What isolation the computers give today

From `docker-compose.yml`, `supervisor/src/docker.ts`, `agent-computer/src` [code]:

| Dimension | Today |
|---|---|
| **Filesystem** | Each member has a container with its own `/workspace` and `/profiles` volumes. The member's shell and browser see nothing of the host: not the person's documents, not the `.env` file with the secrets, not the other members' workspaces or browser logins, not the Claude login volume. The one exception is a documents folder that the person names, mounted read-only into the computers of the members they name (`FREEDUET_COMPUTER_DOCUMENTS`). `agent-computer/src/shell.ts` says the isolation "is the container's job". |
| **Processes** | A member's shell cannot see or signal any other process of the host or of another member (separate PID namespace); `PidsLimit 512`, `CapDrop ALL`, `no-new-privileges`, a memory limit, optional gVisor (`COMPUTER_RUNTIME=runsc`). The shell's environment is an allowlist, so `env` does not print the deployment's secrets (`shell.ts`). |
| **Network egress** | A filter proxy inside the computer judges each connection by the member's policy (`egress.ts`): modes allow-all, defaults plus allowlist, allowlist only, deny-all; under allow-all the private and special ranges of `private-network.ts` are refused unless the person switched on "Home and office network access" (D36); link-local and metadata addresses are refused in every mode. The browser is pointed at the proxy, and shell commands through `HTTP_PROXY`. `egress.ts` says what this cannot stop: "a process that ignores proxy variables and opens a raw socket". Nothing in the compose file stops a raw socket to the home network. The server imports the same rule engine to refuse a navigation before it reaches the computer (`computer/policy-network.ts`). |
| **Database and host ports** | Postgres is on a separate Compose network from the computers and published on loopback only. The compose comments record that, published on every interface, it was reachable from a computer at the container's gateway (the host); the loopback publishing is the answer to that. |
| **The browser** | Full Chromium, headed on an in-container Xvfb (to pass bot checks), a profile on the member's own volume so logins survive restarts, started with `--no-sandbox` because the container is the boundary (`profiles.ts`). The page is streamed to the app by screencast. |
| **Identity** | A computer token per member derived from `SUPERVISOR_TOKEN` and the member's id (`computer-token.ts`), so no member's computer opens another's. |
| **The toolbox** | `bash`, `apt`, Python venv, node, `ffmpeg`, LibreOffice (headless), Inkscape, `rsvg-convert`, office libraries. Several members' prompts name these tools (`rsvg-convert`, `/opt/office/bin/python`, `python3 -m venv /workspace/<name>`, `ffmpeg`): moving off the image changes what the prompts say. |

Two things follow. The strong part today is **file and process isolation between a member's shell and everything else**, including the person's secrets and the other members. The weaker part is the **network**, which is a proxy. A Windows design has to keep the first, and may improve on the second.

There is also a native path that already exists in the code: `COMPUTER_BROWSER_BACKEND=local-chrome` (`agent-computer/src/browser-runtime.ts`, `scripts/start-local-chrome-computer.ts`, `docs/configuration.md`) runs the computer process on the host with the person's installed Chrome, dedicated profile folders, a loopback API, `COMPUTER_BROWSER_MODE=headed`, and **`allowExec: false`: no shell**. It has Windows path handling already. It is not isolation, it is what a computer with no shell looks like.

### 5.2 The Windows options

The description of Windows Sandbox below is checked against its Microsoft Learn overview where marked **[Microsoft Learn]**; every other description of a Windows feature is **[Microsoft, from memory, not checked against the Microsoft pages]**. Section 10 lists them as things to verify first.

| Option | What it gives | What it gives up | Admin needed? | Windows editions |
|---|---|---|---|---|
| **1. A separate local Windows account per member** | Real file isolation: NTFS access lists keep a member's processes out of the person's profile, the `.env`, the Claude login and other members' folders; a member cannot open another account's processes; ordinary tools (Python, Node, Chrome, LibreOffice, ffmpeg) just work, because it is a normal user. A firewall rule for that account's SID could also block the private ranges for raw sockets, which Docker does not do. | Creating accounts needs administrator rights, once (all fifteen at install, again for each member added later); accounts hide from the sign-in screen only through a machine setting; the launcher holds each account's password (a random one, stored under the person's own DPAPI protection); network control is per account but needs the firewall rules (admin); each account has a profile of its own on disk; a member's process can still reach the person's loopback services and files that the person made readable to everyone | Once, to create | All |
| **2. AppContainer** | A per-package identity that can touch nothing the package was not given: files, registry, objects; no network unless the capability is named; Chrome's own renderers run in one. An internet capability without the private-network capability would map to the "Home and office network" switch. Needs no administrator rights to launch | A shell and the toolbox run badly in it (many programs expect to write in places an AppContainer cannot); loopback between AppContainers is blocked unless exempted, which needs administrator rights, and the filter proxy is on loopback; launching needs a native helper (`CreateProcess` with security attributes; Bun cannot) and an access list on every folder it should use; real compatibility with LibreOffice, Inkscape and `pip` is not known | No, if loopback is not needed | All |
| **3. A restricted token with a restricting SID** | Removes privileges and adds a second access check; works without administrator rights; Chrome and Postgres use the idea | Needs the same access lists as AppContainer to be useful; no network control; a token that blocks too much stops ordinary tools | No | All |
| **4. Low integrity level** | Blocks writes to anything of normal integrity (the person's files, registry) | **Does not block reads**: a Low process can read the person's documents, `.env` and, in the default location, the CLI login. Not an isolation of what matters here | No | All |
| **5. Job objects** | Limits the memory, the CPU and the number of processes; kills the whole tree when the job closes (the replacement for `killpg`); can forbid reading the clipboard or switching desktops | Nothing about files or the network. A resource and cleanup tool, not a boundary | No | All |
| **6. Windows Sandbox** | A throw-away virtual machine with its own Windows: complete file and process isolation; settings can turn the network off and map a folder read-only | Only on Windows Pro, Enterprise, Pro Education/SE and Education, not Home, which many consumer PCs are **[Microsoft Learn]**; no multiple instances at the same time **[Microsoft Learn]**; needs virtualisation enabled, at least 4 GB of RAM (8 GB recommended), 1 GB of free disk and 2 CPU cores **[Microsoft Learn]**; needs the optional feature and a restart, so administrator rights [from memory]; a heavy start (seconds to tens of seconds) [from memory]; everything is lost on close unless a folder is mapped, so a browser profile must live in a mapped folder, which is shared with the host; a second Windows, with none of the Linux toolbox | Once | Not Home |
| **7. One small VM only for the computers** | The strongest isolation and the one already proven in this repository: the same Linux toolbox, so member prompts and evals do not change; one VM instead of 15 containers (each member is a Unix account or a `bubblewrap` jail inside it) | It is the WSL the whole plan wants to remove: an administrator step and a restart on first use, the virtual machine's own memory, and a Linux image to ship (smaller than 4.5 GB if trimmed). Does not need Docker, which is half of today's cost | Once | WSL 2: all editions; Hyper-V manager: Pro and up |
| **8. On demand only** | Not isolation: a resource policy. A member's computer exists only while a turn uses it and for a few idle minutes after. 15 idle computers (about 1 GB) become one or two running | Cold start on the first use (a browser launch costs seconds); a browser's in-page state is lost unless the profile folder persists, which it does today too | No | All |

### 5.3 Recommendation

**One recommendation: option 1, a separate local Windows account per member, with option 5 (a job object each) and option 8 (on demand) added, because only it gives the file isolation that matters, on every edition, with the ordinary tools.** The reasons, against the others:

- Options 4 and 5 are not boundaries. Option 3 is only half of one.
- Option 2 is the best boundary on paper and the worst fit for the toolbox. It stays the right tool for the browser alone (Chrome already uses it), and phase 4 starts with a short spike that tests it, because the Windows firewall can then enforce the "home and office network" switch as a capability, which is better than the proxy. If the spike works, it replaces option 1 for the browser-only computers.
- Option 6 is closed to Home editions and needs a restart. Option 7 brings back the WSL that the maintainer wants gone; it is the fallback, and it stays the safe choice (section 8).

Within that recommendation, two tiers, decided by what the member needs:

| Tier | What it is | Isolation | Administrator step |
|---|---|---|---|
| **Browser-only computer (the default)** | The existing `local-chrome` shape with `allowExec: false`: the member has browser and file tools, and no shell. The browser runs in a job object, in a profile folder per member, behind the filter proxy | The tool surface is the boundary, as it is for every call that goes through an approval gate. No file isolation from the person: the browser runs as the person | none, so the install stays per-user |
| **Computer with a shell and the toolbox (opt-in "Turn on members' computers")** | A process tree started as the member's own account, in a job object, in its own folder | File and process isolation as in option 1 | one, to create the accounts (and the firewall rule for the private ranges, which improves on Docker) |

The members whose prompts need the toolbox (writer, bookkeeper, video, trainer, webdev and the game and design members: Word, Excel, ffmpeg, Python, Inkscape) are the ones that need the second tier. It follows that the first release without the administrator step cannot make a Word file in the computer. Whether that is acceptable, or whether those files get a server-side tool instead, is decision 3 in section 10.

**What this gives up, said plainly.** Against Docker: no network namespace (a raw socket from a member's shell is stopped only by the firewall rule, which needs the administrator step); no separate PID namespace beyond what accounts give; the browser tier has no file isolation; SPIRE identity is gone; the toolbox is not the same (Windows builds of the same tools, a Bash that has to be bundled, LibreOffice and Inkscape as portable installs, some in the order of hundreds of megabytes each [estimate], installed on first use, not at install). **This is security work: Sonnet, an independent review of the exact head sha, and a live attack run (a member's shell tries to read the person's folder, the `.env`, another member's folder and a private address) before it is called safe.** Until then the Docker path is the one called safe.

### 5.4 The browser itself

Headed Chromium on Xvfb is Linux. On Windows a headed browser opens a window on the person's desktop. Options: the new headless mode of Chromium (`COMPUTER_BROWSER_MODE=headless` is "full Chromium's new headless mode" per `docs/configuration.md`, and is the default for a computer run directly on Windows), which is detected by some bot checks more than a headed one; or a hidden Windows desktop (a second desktop object that holds the windows out of the person's view) [Microsoft, from memory], which keeps a headed browser and the screencast; it is not tried and needs a spike. Recommendation: headless first, the hidden desktop as a phase 4 experiment, and the member evals that touch sites with bot checks run live afterwards.

## 6. The installer, updates and size

**Per-user, no administrator rights.** The D288 installer is already a Tauri NSIS installer with `installMode: currentUser` [code: `desktop/src-tauri/tauri.freeduet.conf.json`, `desktop-windows-bundle.yml`], and the desktop app has the process supervisor. So the install is: the NSIS file (about 4 clicks: open, "Windows protected your PC" until it is signed, install, finish), the app unpacks to `%LOCALAPPDATA%\FreeDuet`, and the first run is the "Connect your AI" screen. No WSL, no Ubuntu, no restart. Signing the file is a separate step and needs the maintainer's certificate (D288).

**What is in it** [estimate until phase 5 measures it]:

| Part | Size on disk |
|---|---|
| Desktop app and launcher | 15 to 30 MB |
| Bun | about 100 MB |
| Server, worker, app build and production `node_modules` | 300 to 600 MB (`node_modules` of the whole workspace measured 1458 MiB with dev tools, `docs/design/installer.md`; production only is smaller) |
| Postgres with pgvector | 250 to 300 MB |
| Embedded Python and agent-freeduet's packages | 40 to 60 MB |
| The `claude` CLI | to be measured |
| Chromium for the computers (Playwright's, one browser, not three) | 200 to 400 MB |
| Whisper binary and ffmpeg | 100 to 200 MB (the model, 574 MB, downloaded on first dictation) |
| The computer toolbox (Bash, ffmpeg, Python for the office libraries, LibreOffice, Inkscape) | not in the first install; downloaded on first use, 0.5 to 1.5 GB |

About 1.1 to 1.9 GB for the first install, against about 9.5 GB of images, the WSL image and Docker's data today [estimate; the images are the maintainer's measurement]. Disk is not the goal; memory and clicks are.

**Updates.** Two kinds, never mixed. The application files (server, app, Python packages, binaries) update by replacing a versioned folder (`%LOCALAPPDATA%\FreeDuet\versions\<n>`) and switching a pointer, so an update that fails to start can go back; that is the shape `docs/design/update-and-go-back.md` already describes for the Docker path. Before it, the launcher takes a database backup with `pg_dump` (the existing backup code), as the current update does. Postgres's own major version never changes inside an update: a major upgrade is a dump and restore step with its own approval. Pinned versions, checksums and no code from a third-party gateway (`docs/ENGINES_PLAN.md`) hold as today.

**Memory, a budget** [estimate, to be measured on a real PC in phase 2 and 3]:

| Process | Memory |
|---|---|
| Postgres (small shared buffers) | 100 to 250 MB |
| Server and worker (Bun) | 300 to 500 MB (not measured in the containers' figure, so unknown) |
| agent-freeduet (Python) | about 90 MB |
| One browser computer at a time, while in use | 300 to 500 MB |
| Launcher and desktop shell | 50 to 100 MB |
| Idle: no whisper, no computers | about 0.6 to 0.9 GB |
| Active: one browser and dictation | about 1.4 to 2 GB |

So "about 1 to 1.5 GB" holds at rest and in ordinary use; it does not hold with whisper and a browser running together. The measure that matters is the server's own memory, which nobody has taken yet.

## 7. Phased plan

Estimates are in elapsed weeks for one executor working part time with reviews, [estimate]. They are the plan's weakest numbers.

| Phase | What | Testable at the end | Weeks |
|---|---|---|---|
| **1 (this pull request)** | This document and the spike workflow | The workflow's first run on `windows-latest` and its report. A red run is expected and is information | done in this PR |
| **2. Server, app and Postgres, native** | The launcher (Rust, in the desktop app) starts portable Postgres with pgvector, runs the migrations, starts the server and the worker, serves the built app; Bun bundled; `PG_DUMP` set; the decision on pgvector; the server's test suite on a Windows runner; the first measurement of memory | On a clean Windows runner and on the maintainer's PC: the app opens, a person signs in or runs with no sign-in, a conversation with a fake engine works, the backup and restore work | 3 to 4 |
| **3. agent-freeduet and `claude -p`, native** | Embedded Python and packages; the Windows changes of section 3 (process stop, environment names, stdin thread, `PYTHONUTF8`, `._pth`); the CLI's own `CLAUDE_CONFIG_DIR`; the pinned CLI | The agent-freeduet test suite green on Windows; one member answers on the person's own login with the lock-down flags; the live eval cases for one member | 3 to 4 |
| **4. The closed computers** | A first spike of AppContainer and of the per-member account (two weeks); the browser-only tier; the job object; on demand start and idle stop; then the account tier with the firewall rule; the computer host replacing the supervisor | The browser tier: a member browses with the filter proxy and an egress policy. The account tier: an attack run shows a member's shell cannot read the person's folder, the `.env`, another member's folder or a private address; the independent review of the head sha | 6 to 8 |
| **5. The installer** | The NSIS file carries everything, per-user, versioned folders, update and go-back, whisper and the toolbox on demand, signing when the certificate is there | A clean Windows 11 machine and a clean Windows 10 machine: about 4 clicks, the app answers, an update and a go-back work. The D288 live checklists | 3 to 4 |
| Later: macOS | The same launcher with Mac binaries; the computers on a separate user or the VM option; the notarisation | A real Mac, which nobody has today | not estimated |

Total for phases 2 to 5: about 15 to 20 weeks [estimate], with phase 4 the least certain. Phases 2 and 3 can run at the same time with separate files.

## 8. What stays the same

- **The Docker path stays supported**, for Linux and as the safe option on Windows for the computers (option 7 and today's installer). Nothing here removes `docker-compose.yml`, `start.sh`, `install.sh` or the D288 and D289 installer.
- The rules that never bend hold natively: logins first, no secret or personal data in the repository, approvals never weaker, the person's own `claude` login never read or copied by FreeDuet, `FREEDUET_INTELLIGENCE=off` in what the installer writes.
- A platform is called supported only after a test run on it (`docs/ROADMAP.md`, row 1): a native Windows version is "not supported" until phases 2 to 5 have run on a real PC.
- Prompts and tool texts that change because the computer's toolbox changes are "not yet run live" until the team evals run (`evals/team/README.md`); the cases to run first are those of the members who make files (writer, bookkeeper, video, webdev) and the browsing members (concierge, marketer).

## 9. The spike (`.github/workflows/windows-native-spike.yml`)

The first real question: does the TypeScript server and app install, build and start on Windows against a Postgres that is not in a container?

It runs on `workflow_dispatch` and on a pull request that changes the workflow or this document, on `windows-latest`, with `permissions: contents: read`, `persist-credentials: false`, no secret, actions pinned by sha (the same pins as `ci.yml`). Steps, each of which keeps going after a failure so the report shows everything:

1. The runner: Windows version, user, whether elevated, memory, and the Postgres variables the image sets.
2. Bun 1.4.3, the version pinned in `openbot/package.json` and every job of `ci.yml` (`oven-sh/setup-bun`).
3. `bun install --frozen-lockfile`.
4. The app build, as `server/Dockerfile` builds it: the branded config from the FreeDuet tenant package, then `bun run --cwd app build`. (`start.sh` builds no TypeScript: the server runs from source and the app through Vite; the build is what the server image makes and what the native app would serve.)
5. A Postgres: the runner image ships PostgreSQL binaries with the service off. The workflow makes its own cluster from them (own folder, `127.0.0.1`, port 54329, a password made for the run, masked), so nothing depends on how the image configured the service. **Not verified:** the image's PostgreSQL version, whether `PGBIN` is set, and whether it has pgvector (it almost certainly has not). The step searches `PGBIN` and `C:\Program Files\PostgreSQL\*\bin` and fails with a clear line if it finds nothing.
6. The migrations as shipped. **Expected to fail** without pgvector, on `CREATE EXTENSION vector` of migration 0000. That is a finding (section 4.2).
7. Only if step 6 failed: the same migrations from a copy of the folder in which the extension line is removed and `vector(1536)` is `text`. It is not a fix and does not ship; it lets the spike ask the next question.
8. The server, started as `start.sh` starts it (`bun src/production-entry.ts` from `server/`, settings in the environment: a key made for the run, single-user, `FREEDUET_INTELLIGENCE=off`), serving the built app. It waits up to 90 s for `/health`, and on failure prints the tail of both logs.
9. `GET /health`, `/api/capabilities` and `/` on the server, printed.
10. A report in the job summary (a table of the steps with their result and, for each failure, the last lines of its log), the logs as an artifact, and a last step that **fails the job honestly** when something the question needs failed. The shipped-migration step does not fail the job by itself if the spike-only copy let the rest run, and the report says so.

**A red spike is expected at first.** The most likely findings: pgvector missing (certain unless the runner has it); the `bun --env-file` or path handling in a script; the server's start-up needing a variable the workflow does not set; Windows path or line-ending assumptions. Each is information for phase 2, not a failure of the study.

**What the spike does not check:** a person's PC (a runner is Windows Server, not Windows 11, and runs as an administrator, which a person usually does not); the Python service, `claude -p`, whisper, the computers; a Windows Home edition; memory in real use; a standard user without administrator rights.

## 10. What is not verified, and what the maintainer decides

**Not verified in this pull request**

- (Phase 1 text.) Nothing had run on Windows when this was written; section 12 has the phase 2 runs.
- Every Windows, Microsoft and Python-on-Windows statement still marked [Microsoft, from memory] (sections 3 to 6) is unchecked. Only the Windows Sandbox facts and the Claude Code native Windows facts were checked, by the coordinator's web search. The first task of phase 2 is to read the other pages and correct this document. That `--tools ""` offers no tool on native Windows was run in phase 3 (section 14.2).
- The memory and size budgets are estimates; the server's memory has never been measured.
- Whether the server needs langgraph with the router on (4.7).
- Whether `whisper.cpp` publishes Windows binaries at the pinned tag, or CI has to build it.
- No `actionlint` is installed in this environment, so the workflow was checked with `zizmor --offline` and a YAML parse only (zizmor's online audits need the GitHub API, which is not reachable here).

**Decisions for the maintainer**

| # | Decision | Options | Recommendation | Why |
|---|---|---|---|---|
| 1 | Is the Windows native version the next big work after the installer, now that the freeze (D282) has an exception for it? | a) yes, phases 2 to 5 in order; b) phase 2 only, then look; c) stop after the study | b), then decide | Phase 2 gives the first real memory and clicks numbers at the lowest cost, and the riskiest part (phase 4) is the last. Costs only developer time |
| 2 | pgvector in a native install | a) ship pgvector with Postgres; b) a native install starts from migrations without the extension (a change to migration 0000 that existing databases have already run); c) PGlite | a) first, b) later through a reviewed migration | b) touches stored data and migrations, so it needs a review. a) keeps every database equal |
| 3 | Members who need a shell, in a release with no administrator step | a) no shell until the person turns on "members' computers"; b) the administrator step at install; c) server-side tools for Word and Excel files | a) | The install stays at about 4 clicks and the safe thing is the default. Members who make files say so in plain words until it is on |
| 4 | Network control for computers | a) the proxy only, as today; b) plus a per-account firewall rule (administrator step); c) AppContainer capabilities if the spike works | b), c) if it works | It improves on Docker, and needs the administrator step that tier 2 already has |
| 5 | Where the login lives | a) FreeDuet's own `CLAUDE_CONFIG_DIR`, one sign-in; b) the person's own login folder | a) | The lock-down does not stop a user-level `CLAUDE.md`, and FreeDuet must not open the person's login folder |
| 6 | Which Windows editions are "supported" | a) Windows 10 22H2 and 11, all editions, for the browser tier; account tier on all too | a) | Option 1 works on Home. Windows Sandbox and Hyper-V would have excluded Home |

## 11. Built so far

This pull request builds the spike workflow and this document, and nothing else. No code of the product changed, so no row in `docs/UPSTREAM_TOUCHES.md` is added. Verified: the workflow parses as YAML and passes `zizmor --offline`; the format and lint checks and the text-safety check ran on the repository. Not verified: the workflow on a real runner (its first run is the test); every claim marked [Microsoft, from memory]; every number marked [estimate].

## 12. Phase 2 results (D291, 3 December 2026)

Run on `windows-latest` (Windows Server, the runner's administrator, PowerShell 7, Bun 1.4.3, the image's PostgreSQL 17.12), by the spike workflow of this pull request, which now does more than section 9 says. Each line below was read from a job log of that run, not guessed. A hosted runner is not a person's PC (section 9, "What the spike does not check").

**What runs natively now, with no WSL, no Ubuntu and no Docker**

| Step | Result |
|---|---|
| `bun install --frozen-lockfile` | works (Bun 1.4.3) |
| The app build (branded config, then Vite) | works, 36 s |
| Postgres 17.12 from the runner image: `initdb`, `pg_ctl start`, `pg_isready`, `createdb` | works, ready in 1 s |
| Migrations as shipped | **fail** at migration 0000: `extension "vector" is not available` (`vector.control` not in the image's `share/extension`) |
| Migrations, spike-only copy without the vector line and with `vector(1536)` as `text` | work, all of them |
| The server, `bun src/production-entry.ts` from `server/`, settings in the environment | starts, `/health` answers 200 `{"status":"ok"}` after 2 s |
| The worker, `bun worker/src/index.ts` | starts, runs its routine sweep against the server (`routine-sweep`, `routine-sweep-purge` in its log) |
| `GET /api/capabilities` | 200, the single-user capabilities JSON |
| `GET /` | 200, the built app's `index.html` (title "FreeDuet"), served by the server from `APP_DIST_DIR` |
| A sample of 14 server test files (including 4 that use the database) | 12 files pass in full (config, listen host, paths, team files, intelligence config and others; 361 tests); 2 files have a failure of the kind in item 4 (1 test of 16 and a file that stops before its first test) |

**Server code changed: none.** The server's start path needed no change on Windows. I looked for the calls the brief names (signals, `sh -c`, fork, Unix sockets, chmod, `/tmp`) in `server/src/index.ts` and `server/src/config.ts`: the only signal use is `process.on("SIGINT"/"SIGTERM")`, which Bun on Windows accepts, and the server ran and answered. Where the code does Linux-only things (`chmod` in `start.sh`, `/proc`, `sh -c` in the computers and the learning container), it is outside the start path and belongs to phases 3 and 4. So there is no path helper to test on Linux in this pull request.

**What the runs showed, and what it means**

1. **A command that leaves a background process is never piped.** The first spike run piped `pg_ctl start` through `Tee-Object`: the `postgres.exe` it left behind inherited the pipe, PowerShell waited for it, and the step hung 36 minutes. Fixed by starting `pg_ctl` with `Start-Process` and its output in files, and asking readiness with `pg_isready`. Every step now has its own `timeout-minutes`.
2. **`postgres.exe` refuses to start under an administrator** ("Execution of PostgreSQL by a user with administrative permissions is not permitted"). `pg_ctl` is what drops the rights (a restricted token), so the launcher starts Postgres through `pg_ctl`, never `postgres.exe` itself. This corrects section 4.2, which said only that `pg_ctl` drops rights: the direct start is refused. A person's standard account needs no drop.
3. **The runner ends a step's own child processes when the step ends.** The server and the worker were gone in the next step (the `Is the server still there` step); the Postgres that `pg_ctl` started stayed. So on a runner everything that needs the server runs in one step. For the app it means the supervisor (the desktop app's process) must own the lifetime of the server, the worker and Postgres: they are not detached daemons.
4. **Test files that fail on Windows are about the files, not the server.** `member-files.integration.test.ts` creates a file whose name holds a `"` and a line break, which Windows forbids (`ENOENT ... evil"`). `handoff-files.integration.test.ts` has one test that checks `file.startsWith("in/<member>/")` against paths the walk returns with `\`. Both are test fixtures and expectations written for Linux. Nothing was changed: the whole server suite on Windows is a later piece of phase 2 and has to decide, file by file, whether the test or the code is made portable.
5. `bun --env-file`, line endings and path separators did not stop anything in the start path.

**Memory, measured** (one run, idle server after three requests, Windows counters; `Get-Process`)

| Process | Working set | Private bytes |
|---|---|---|
| Server (Bun) | 239 to 242 MB | 459 to 479 MB |
| Worker (Bun) | 55 to 56 MB | 135 MB |
| Postgres (30 `postgres.exe`, default settings, `shared_buffers` 128 MB) | 511 to 512 MB, which counts the shared memory once per process | 137 to 138 MB |

The whole machine's memory in use rose by about 330 to 380 MB when the server and the worker started (Postgres already running), which is the number that does not count the shared memory more than once. So server, worker and Postgres together are on the order of **0.4 to 0.7 GB** on a runner with an empty database, which is inside the 1 to 1.5 GB budget of section 1 for the TypeScript half and Postgres; the Python service, the model engine and a closed computer are not in this number. Two things move it: Postgres with the default 100 connections started 30 processes (a pool setting and `shared_buffers` can lower it), and the server's private bytes are about twice its working set, so a PC under memory pressure will page some of it. One run on a runner is not a measurement of real use.

**pgvector for Windows (the migration question)**

- The runner's PostgreSQL has **no pgvector**: `pg_available_extensions` has no `vector` row, and migration 0000 stops on the missing `vector.control`. Measured.
- Is there an official Windows build? A web search of 3 December 2026 found, for Windows, only the pgvector project's own instructions (build from source with Visual Studio's C++ tools and `nmake`, against an installed PostgreSQL) and unofficial prebuilt copies kept by third parties on GitHub and in blog posts. I found no prebuilt Windows download from the pgvector project itself. The project's own README page could not be fetched (the fetch tool asked for a permission that nobody answered), so the build steps are [from memory] and the absence of an official binary is "found no", not "confirmed". The Windows installers page of postgresql.org came up in the search but was not read, so whether any installer carries pgvector is not known.
- Consequence for the native bundle: we would **build pgvector ourselves in CI** (a Windows job with the C++ build tools, against the exact PostgreSQL version we ship, the extension's licence being permissive and listed in `NOTICE.md` when it ships) and put its `vector.dll`, `vector.control` and the SQL file in the Postgres zip. That is a build step to own for each Postgres update. A third party's binary is not an option: it would be code we ship without building it.
- The alternative stays the one in 4.2: a reviewed change so that migration 0000 no longer asks for an extension that 0010 drops. It touches a migration every existing database has run, so it is a data-and-migrations review and **not done here**.

**Not done in this phase, and why:** the Python service, `claude -p`, `whisper.cpp` and the computers (phases 3 and 4); the whole server suite on Windows; a standard user's account (the runner is an administrator); a person's PC; the Microsoft statements still marked "from memory" in sections 3 to 6 (this phase did not read those pages: the fetch tool needs a permission that nobody answered, and a search returns titles only).

### Built so far in phase 2

The spike workflow now starts Postgres without the pipe, has a timeout on every step, runs the shipped migrations and the spike-only copy, starts the server and the worker, asks `/health`, `/api/capabilities` and `/`, measures memory, and runs a sample of server tests, all printed in the job summary. No product code changed, so there is no row in `docs/UPSTREAM_TOUCHES.md`. Verified: the runs of pull request 788 on `windows-latest` (section 12). **Not verified:** a person's PC; a standard user; the whole server suite on Windows; the sections marked "from memory". The migration is unchanged.

## 13. Phase 2b results (D292, 3 December 2026)

Run on `windows-latest` (the image's Visual Studio 2026 Enterprise, PostgreSQL 17.12, Bun 1.4.3), by `.github/workflows/windows-native-suite.yml` of pull request 790. Every figure below was read from a job log. A hosted runner is not a person's PC.

### 13.1 pgvector built for Windows from source: it works

- **Source and pin.** pgvector `v0.8.6`, fetched with `git fetch --depth 1` of the tag and checked against the commit `8ee86c96f0fd72390f890aa8a336fda6d3ab4c6c` (both read from the project's repository on 3 December 2026; the tag is a lightweight tag, so the commit is the pin, and the job fails if the tag moves). The project's README (read through a web fetch) gives the Windows steps as: `set "PGROOT=<Postgres folder>"`, `git clone --branch <tag>`, `nmake /F Makefile.win`, `nmake /F Makefile.win install`, from a Visual Studio C++ command prompt.
- **Build.** The job finds Visual Studio with `vswhere`, calls `vcvars64.bat`, sets `PGROOT` to `C:\Program Files\PostgreSQL\17` (the runner's install has the headers and `postgres.lib`) and runs `nmake /F Makefile.win`. It compiled 19 C files with `cl /O2` and linked `vector.dll` (282,112 bytes) with no change to the source. It takes about 20 seconds.
- **Artifact.** `pgvector-windows-pg17` (about 166 KB): `lib\vector.dll`, `share\extension\vector.control`, the SQL files `vector--*.sql` (the upgrade scripts and `vector--0.8.6.sql`), `LICENSE-pgvector`, `BUILD.txt` (tag, commit, Postgres version) and `SHA256SUMS.txt`. The build is **not reproducible byte for byte**: two runs gave different `vector.dll` hashes (the linker writes a timestamp). Pinning the source pins what is built, not the bytes; a release would record the hash of the one build it ships.
- **Installed, and the shipped migrations ran.** The staged files were copied into the runner's Postgres (`lib` and `share\extension`, what `nmake install` does). `server/scripts/migrate.ts` then ran the **shipped** migrations, including 0000 `CREATE EXTENSION vector` and the `vector(1536)` column, and applied all 83 (`drizzle.__drizzle_migrations` has 83 rows; migration 0010 drops the extension again). A scratch database then ran `CREATE EXTENSION vector` (version 0.8.6), a distance query, a table with a `vector(3)` column and an HNSW index, and an ordered nearest-neighbour query, all without error.
- **What this means for the bundle.** The native bundle can ship pgvector from our own build, for the exact Postgres major version it ships (17). It is a build to repeat at each Postgres or pgvector update, and the licence (PostgreSQL licence) has to be listed in `NOTICE.md` when it ships.
- **Not verified:** the build against a Postgres that is not the runner's (the bundle's own Postgres zip and its headers); Postgres 18; a build on a person's PC (not needed: it is built in CI); the artifact's use on Windows 10 or on an ARM PC.

### 13.2 The whole server suite on Windows

**How it ran, and why not as the Linux job.** The Linux job runs `bun run test:server:sharded` (shards of 55 files). The first Windows run of that command ran shards 1 to 7 in 3 minutes (those 7 shards ran 7,209 tests) and then **hung in shard 8 for 67 minutes with no output**, until the step's limit. The script keeps a shard's output until the shard ends, so it could not say which file hung. File 426 of the sorted list, `openduet-task-threads.integration.test.ts`, is in shard 8, and it is the one file that times out when run alone (below). So the job now runs `bun test <file>` once per file, each with a 180-second limit, stopping a hung file by its process id (`.github/windows/run-suite-per-file.ps1`). That is a different harness from the Linux one: each file has its own process and its own connections, so the "too many clients" ceiling of the sharded script does not apply. Postgres had `max_connections` 200, as the Linux job.

**First full run (a migrated test database from the spike-only copy without pgvector): 642 test files, 16 minutes.** 613 files pass; 28 fail; 1 times out. Tests: 10,697 pass, 137 fail (the numbers of the files that ran to the end).

Ten of those 29 files failed only because that run's database had no pgvector (`Failed query: -- The whole schema, in one migration`, from `extension "vector" is not available`): they run the shipped migrations themselves. With the pgvector built by the same workflow and the shipped migrations, they pass. They are **not** Windows differences. The suite job now builds and installs pgvector before migrating.

**After the portability fixes below, the 29 files were run again in focused runs** (the same per-file harness, same Postgres), in several steps, not in one full run, because the CI time budget of this phase was used: 21 of the 29 now pass and **8 files do not**. No single run of all 642 files after the fixes exists; the full-suite total after the fixes is therefore "613 passed in the full run, plus 21 of the 29 that did not, checked in focused runs", not a measured total. A later full run is the first thing to do (the workflow's `SUITE_ONLY` variable is empty, so a run is a full run).

**Group A. Windows-unportable tests (the test, not the server).** Fixed here, each by a change that keeps the Linux assertion identical (checked on Linux: the files pass as before):

| Files | Cause | Fix |
|---|---|---|
| `assertion-shape`, `broker-stub-ratchet`, `fixture-identity-distinct`, `pending-authorization-audit-ledger`, `sole-definition`, `broker-authorization-pairing` | The scan helper `support/source-scan.ts` returned paths joined with `\`, and the tests cut the repository folder off the front and compare with `a/b.ts` | On Windows only, `sourceFiles` writes `/` (the length of the folder part is kept); `assertion-shape`, `broker-stub-ratchet` (its own path), `sole-definition` (a single file) and `broker-authorization-pairing` (its own walk) normalise the one place each that bypassed the helper |
| `freeduet-full-access.integration`, `migration-reach`, `programs-pairing`, `tenant-package` | `new URL("../x", import.meta.url).pathname` is `/D:/a/...` on Windows | `fileURLToPath(new URL(...))` |
| `install-secret` | `Bun.Glob` names came back with `\` | `.replaceAll("\\", "/")` before the comparison |
| `handoff-files.integration` | the walk of a workspace returns `\` | the one `startsWith("in/<member>/")` check normalises first |

**Group B. Left alone: Windows-unportable tests that need a decision, and real differences for phase 3.** No server code was changed.

| File | First error | Reading |
|---|---|---|
| `member-files.integration` | `ENOENT ... evil"\r\nX-Injected: yes.txt` | Test fixture: a file name with a quote and a line break, which Windows forbids. Needs a Windows-safe variant of the hostile name, or to skip that name on Windows |
| `single-user-adoption-backup` | `Refusal: The folder ... is on a file system that does not keep file permissions` | **Real server behaviour:** the backup code asks for mode `0o077` to be clear and refuses on NTFS, where `statSync().mode` does not carry the Unix bits. The refusal is by design for a file system that cannot protect the file, so a native Windows install needs a Windows way (an ACL for the owner alone) before it can take a backup. Phase 3 |
| `vault-rekey-command.integration` | `Expected: 0, Received: 1` (the `--apply` command exits 1) | Real or portability, not read to the end: the command runs `pg_dump` and shell steps. To read in phase 3 |
| `vault-rekey-settings` | value `"abc\n"` where `"abc"` is expected | The test runs `start.sh`'s functions under a shell; Git's `sh` on the runner prints a different line end. Test-with-shell portability; to decide whether the Windows launcher reuses `start.sh` at all |
| `freeduet-notebook`, `freeduet-whiteboard-prune` | note or board not found (`Expected length 1, Received 0`; `deleted 0, kept 0`) | **Probably real:** both go through the computer's workspace (`createWorkspace`) over a temporary folder; the lookups find nothing on Windows. Path handling in `agent-computer`'s workspace to read in phase 3 (phase 4 for the computers) |
| `freeduet-build-info` | version `"unknown"` | The build info finds no tag and no version in this checkout (the runner's checkout has no tags). Needs a look at whether the package-version fallback reads the file on Windows |
| `openduet-task-threads.integration` | times out at 180 s; four tests wait their full 5 to 10 s | A timing test about expired and released task replies; hangs on Windows. The cause is not known. It is the file that hung shard 8 of the sharded script |

**What the suite says about the server.** Of 642 files, 613 passed at once on Windows against a native Postgres, which includes the ones that use the database, the routes, the approvals, the broker, the mail and the store. The real differences found are all at the file system and the shell: permissions (backup), the computer's workspace paths, shell line ends, and one timing test.

**Not verified:** a full run after the fixes (see above); the `test:server:sharded` command on Windows with the hanging file excluded; the other suites (`app/`, `agent-computer/`, `agent-freeduet`); a standard user's account.

### Built so far in phase 2b

The workflow `.github/workflows/windows-native-suite.yml` (two jobs, `suite` and `pgvector`) and its scripts in `.github/windows/`; small changes to ten test files and one test helper (Group A); the sections of this document, `docs/M1_PLAN.md` and `docs/ROADMAP.md`. No server code and no migration changed, so no row in `docs/UPSTREAM_TOUCHES.md`.

## 14. Phase 3 results (D293, 3 December 2026)

Run on `windows-latest` by `.github/workflows/windows-native-suite.yml` of pull request 791, Python 3.12.10 (the `actions/setup-python` build, pinned by commit), Claude Code 2.1.311. A hosted runner is not a person's PC. Figures were read from job logs; the run ids are given so they can be checked.

### 14.1 The Python service (`agent-freeduet`) on Windows

**How it runs.** A job installs a hashed lock (`openbot/agent-freeduet/requirements-windows.txt`, made with `uv pip compile --python-platform windows --python-version 3.12 --generate-hashes`; `pip install --require-hashes --no-deps --only-binary :all:`) and runs the whole `pytest` suite with `PYTHONUTF8=1`.

**Numbers.** First run: 3,321 tests, 659 failed. Second: 155 failed of 3,327. Third: 101 failed of 3,314 (3,213 passed, 13 skipped). The run before the last fixes (run 47113965733): 3,329 tests, 3,224 passed, 15 skipped, 90 failed, and all 90 were the same two files of recorded goldens (49 in `test_engine_goldens`, 41 in `test_engine_state_neutral`), failing in the test code that compares the Linux record (a test-only portability error in the comparison, fixed afterwards; see group 2). On Linux the whole suite passes (3,322 passed, 7 skipped) after every change.

**Group 1, real behaviour that was wrong on Windows (fixed, each behind a platform check, Linux unchanged):**

| Finding | What it did on Windows | Fix |
|---|---|---|
| `os.killpg` and `start_new_session` | Neither exists: a member's `claude -p` and its helpers would not be stopped as a tree | New `freeduet/proc_tree.py`: `CREATE_NEW_PROCESS_GROUP \| CREATE_NO_WINDOW`, the child put in a Job Object with `KILL_ON_JOB_CLOSE` (through `ctypes`), and `TerminateJobObject` to stop; `taskkill /T /F` if the job cannot be made. Linux keeps `start_new_session=True` and `os.killpg(SIGKILL)` |
| `PASSED_ENV` | The `claude` process got no `SystemRoot`, no profile, no temp folder | `_WINDOWS_ENV` added on win32 only (SystemRoot, windir, SystemDrive, USERPROFILE, HOMEDRIVE, HOMEPATH, USERNAME, APPDATA, LOCALAPPDATA, ProgramData, TEMP, TMP, PATHEXT, COMSPEC, ProgramFiles and its two variants). `ANTHROPIC_*` and the plan token are still stripped. Names are matched without regard to case there (one value per name) |
| `connect_read_pipe(sys.stdin)` in the bridge | Raises on a Windows pipe | A daemon thread reads `stdin` and feeds the same `StreamReader` (`feed_from_thread`); other platforms keep `connect_read_pipe`. The real CLI started it and listed it as `connected` |
| The bridge's text encoding | Windows defaults to a code page | `PYTHONUTF8=1` in the bridge's `mcp.json` env, on Windows only |
| File locking across processes | `fcntl` does not exist | `msvcrt.locking` on one byte, retried every 10 ms |
| Checkpoints | A hard link shares the read-only attribute, so the published file could not be removed | No `chmod` of the temp before `os.link` on Windows; `0o400` on the published path after the temp is unlinked |
| A key-file path in a hidden login folder (`in_hidden_folder`) | A security guard: it split on `/` only, so a key file under a hidden folder written with `\` would have passed | It splits on `[\\/]` on Windows; a drive-letter path is a valid absolute path there and a `//` network path is refused (`_absolute_secret_path`) |
| A path "inside" a folder (`compatible_engine._inside`) | Case and separators | `normcase` and backslashes on win32 |
| `zoneinfo` | No time zone database on Windows | `tzdata==2026.6; sys_platform == "win32"` in `requirements.txt` (a new dependency, on Windows only) |
| The member text on the command line | `CreateProcess` allows 32,767 characters in all, and a quote or backslash costs two | `MAX_INLINE_SYSTEM_BYTES` is 12,000 on win32 (100,000 elsewhere): a longer text goes through `--append-system-prompt-file` |
| That file's line ends | `write_text` made every `\n` a `\r\n`, so the member's text was changed | `newline=""` (the same bytes as before on Linux) |
| A gateway engine's child (review fix) | `_private_homes` replaced only `HOME` and `CLAUDE_CONFIG_DIR`, but on Windows the child also got `USERPROFILE`, `APPDATA`, `LOCALAPPDATA`, `HOMEDRIVE` and `HOMEPATH`, i.e. the person's real profile and so a place for their sign-in | On Windows the first three point at empty owner-only folders inside the segment's private folder and the last two are dropped (`_with_private_homes`); the Claude engine, which runs on the person's own login, keeps the real profile. Linux: the same environment as before (tested) |
| `NO_PROXY` and `no_proxy` for a gateway on this machine | Two spellings of one variable on Windows, so which one wins is undefined | On Windows the allowlisted environment is first reduced to one spelling per name (`_passed_env`: a case-blind `os.environ` answers both `NO_PROXY` and `no_proxy`), then one spelling is written: the one already there, else `NO_PROXY` |
| A key file written `file:/\server\share\k` | `/\` is a network-path prefix on Windows and passed the `//` test | On Windows any reference that starts with two separators of either kind is refused |
| Stripping the API-key names (`_key_or_token`) | Case-sensitive, but Windows names are not | On Windows compared on `name.upper()`; Linux unchanged |

**Two limits of `proc_tree.py`, accepted for now.** (1) The child is created first and put in the Job Object afterwards, because asyncio offers no `CREATE_SUSPENDED` start (it would need `ctypes` and a `CreateProcess` of our own, replacing asyncio's transport); a grandchild made in that short window would be outside the job. The window is short but was not measured. (2) The `taskkill /T` fallback walks the tree by parent id, so it cannot reach a bridge whose CLI has already exited; it runs only when the job could not be made, and that did not happen in any CI run of this phase. Both are acceptable until a real PC shows otherwise: the first because the CLI starts its helpers after it has begun reading its arguments, the second because it is the fallback of a path that worked.

**Python 3.12 or newer is required on Windows**, and the bundle must not ship an older one: the segment folder comes from `mkdtemp`, and from Python 3.12 on Windows `mkdtemp` makes a folder only its creator can use. The files the service writes in it (key files, `mcp.json`) keep the folder's access list, which is why they are not given a list of their own for now (decision 10).

**Group 2, tests that cannot apply or must be written the Windows way (test-only, no product change):** stand-in CLIs and gateways were `#!/bin/sh` scripts, so on Windows each is a registered placeholder that an autouse shim starts as `python fake_claude.py` (`tests/wrapper_support.py`); `os.kill(pid, 0)` is `alive()` (it raises `WinError 87` there); `select` on a pipe became a thread; file-mode assertions are `assert WINDOWS or (...)`; `read_text` calls name UTF-8; a few tests are skipped on Windows for a stated reason (a lowercase `no_proxy`, `os.waitid`, `expanduser`, a `/bin/sh` stand-in, the ledger's path-under-a-file error, which Windows reports at the first write). The two stand-ins that ended with `os.execv` (it returns at once on Windows and splits the arguments) run the program as a child instead. The goldens are the Linux record and are compared after reading separators, environment names and file modes the Windows way.

**Every runtime change, in one list.** `proc_tree.py` (new), `claude_cli.py` (`PASSED_ENV`, `_WINDOWS_ENV`, `child_env`, `_BRIDGE_EXTRA_ENV`, process start and stop, `MAX_INLINE_SYSTEM_BYTES`, `newline=""`), `bridge/mcp_server.py` (`feed_from_thread`), `locking.py`, `checkpoints.py`, `engines.py` (`in_hidden_folder`, `_absolute_secret_path`, `parse_secret_ref`), `compatible_engine.py` (`_inside`), `requirements.txt` (`tzdata`). Each branch is on `sys.platform` (or the helper's own `windows` argument), and `tests/test_windows_native.py` tests every helper on Linux, including a Linux simulation of the Windows branch and two real process-tree stops.

### 14.2 `claude -p` on Windows, without a login

A job installs Claude Code **2.1.311** (`win32-x64`). After the review the script fails closed: it checks the manifest's GPG signature against the published fingerprint `31DDDE24DDFAB679F42D7BD2BAA929FF1A7ECACE` (a missing `gpg`, a wrong fingerprint, a bad signature or no `win32-x64` checksum stops the job), downloads the program from the release folder and compares its SHA-256 with the manifest's before anything runs, and does not run the vendor's install script. (The runs of 14.2's results below were made by the first version of the script, which ran the installer and checked afterwards: checksum `966f4b2c...` matched and the signature was valid.) It signs in nowhere. All five checks of `tests/test_real_cli_native.py` passed:

1. `claude --version` runs, and `auth status` says it is not signed in.
2. With **FreeDuet's exact lock-down flags** (the same argv the service builds) it **exits 1 with a clean refusal**: the init event has `apiKeySource: none`, then one assistant message "Not logged in" with `error: authentication_failed`, which FreeDuet reads as AUTH_REQUIRED and answers with the sign-in message.
3. **No built-in tool is offered with `--tools ""`**: the init event lists `"tools":[]`. It does list built-in agents (`claude`, `Explore`, ...) and `powershell_path`, but no tool.
4. The `freeduet` MCP server **connected** through the Windows bridge (the thread-fed `stdin`), so the bridge starts under the real CLI.
5. It also works with Git removed from `PATH` (an approximation of a PC without Git) and with a long member text through `--append-system-prompt-file`.

### 14.3 Server findings (real differences) and fixes

| Where | Finding | Fix |
|---|---|---|
| `single-user-adoption-backup` | NTFS has no Unix mode bits, so "readable by you alone" was never true or false there | `freeduet/adopt/backup.ts`: on Windows the file's access list is restricted with `icacls /inheritance:r /grant:r *<SID>:(F)` right after the file is created and before the dump writes a byte, and read back (PowerShell 5.1 through .NET `GetAccessControl`, output as SID lines, not SDDL, whose aliases such as `LA` are not SIDs). It is owner-only when the list is protected, every entry is an own allow entry, the person is in it, and the only others are the system (`S-1-5-18`) and the Administrators group (`S-1-5-32-544`): what root is on Linux, where mode 0600 does not keep root out either. A real run showed that `icacls` on a hosted runner leaves exactly those two besides the user. Otherwise the backup is removed and refused ("not readable by you alone"). Linux is unchanged (mode bits) |
| `freeduet-notebook`, `freeduet-whiteboard-prune` ("not found") | `realpath` on Windows returns `\` paths while the walks joined and compared with `/` | `agent-computer/src/workspace.ts`: exported `underRoot(root, full, separator)` turns separators into `/` only when the separator is not `/` (a row in `docs/UPSTREAM_TOUCHES.md`). Both files pass |
| Build info | `new URL(import.meta.url).pathname` is `/D:/...` | `fileURLToPath` (two places) |
| `support/source-scan` and `ts-expect-error-coverage` | The scan helper's names used `\` | Test-side: the expected names are `/`-joined literals; `isCovered` normalises `\` |
| `member-files.integration` | A file name Windows forbids | Not created there, the two dependent tests skipped there |

### 14.4 The server suite on Windows after the fixes

Run 47113965733 (the last full run before the final fixes): **642 files, 638 pass, 3 fail, 1 times out; tests: 10,969 pass, 58 fail; 17.7 minutes**. The 3 failures: `single-user-adoption-backup` (2 tests, the real `icacls` check, see 14.3: it was the rule that did not yet admit the system and Administrators, fixed afterwards and then 24 pass of 24 on Windows in run 47119780270), and the **vault re-key** pair, `vault-rekey-command.integration` and `vault-rekey-settings`: their stand-ins are `/bin/sh` shell scripts and `start.sh` functions (the settings test asserts a trailing newline and a mode of 0600). They are test portability, left alone, and a real finding for phase 4: **the Windows launcher cannot reuse `start.sh`**. The one timeout is `openduet-task-threads.integration` (a 180-second limit; it passed in other runs: a flake on Windows, not understood). The final head's full run is in the pull request's checks.

### 14.5 What is not verified

No real PC, no standard (non-administrator) user, no Windows 10 and no ARM. Python was the installer build, not the embeddable build with its `._pth` file (the bundle would use that). No login: the answers of a signed-in `claude -p` on Windows were not seen, only its refusal. Git-less is approximated by removing Git from `PATH` on a runner that has it. The access lists of the key files and of `mcp.json` (written by the service) are the folder's inherited ones, not made owner-only as the backup's is (a decision below). The vault re-key tests. The goldens are the Linux record, so their Windows comparison is a reading, not a record made on Windows. The Windows CI minutes used by this phase went past the budget of 150 (a hosted runner spends minutes at the Windows rate); the cause was the number of focused runs needed to find the access-list and golden problems one at a time.

### 14.6 Decisions for the maintainer

| # | Decision | Options | Recommendation | Why |
|---|---|---|---|---|
| 7 | The member text inline limit on Windows | a) 12,000 bytes, longer goes by file (built); b) always by file | a) | The 32,767-character `CreateProcess` limit; one flag exists for it already. Changes nothing visible |
| 8 | `tzdata` as a dependency on Windows | a) a pinned wheel (built); b) none | a) | `zoneinfo` fails without it |
| 9 | `PYTHONUTF8=1` in the launcher and the bridge | a) yes (built for the bridge; the launcher is phase 4) | a) | Windows' code page changes the text |
| 10 | Access lists for key files and `mcp.json` | a) inherited from the person's folder (now); b) owner-only with the same `icacls` rule as the backup | b) before it ships | These hold secrets; it changes stored data permissions, so it needs a review |
| 11 | The backup's "private" on Windows | a) the person plus the system and Administrators (built, as root on Linux); b) the person alone, removing the other two | a) | b) can lock the system's own tools out and is stricter than Linux |
| 12 | The Windows launcher | a) its own script; b) reuse `start.sh` through a shell | a) | The re-key tests show the shell's differences |

### 14.7 Built so far in phase 3

Built: `proc_tree.py` and the runtime changes of 14.1, the Windows lock and hashed lock of the Python service, the backup's access-list rule, the workspace listing fix, the build-info fix, the test fixes, the Windows CI jobs for `agent-freeduet` and `claude -p`, and this section. Verified: the runs named above, and on Linux the whole `agent-freeduet` suite (3,322 passed, 7 skipped), the backup test file, the agent-computer workspace tests, `typecheck:tests`, biome and the text-safety check. `bun run test:server:sharded` was **not** run: no file, table or route was added under `openbot/server/src`. Not verified: 14.5. The runtime and backup changes need an independent review before they are merged.

## 15. Phase 4a: the launcher (D294, 3 December 2026)

Decision 12 of section 14.6 is taken as recommended (a): a launcher of its own, not `start.sh` through a shell. It is `openbot/scripts/windows/freeduet.ps1` with `FreeDuet.Lib.ps1` (its functions), `acl-check.ts`, `prepare-python.ps1` and `FreeDuet.Tests.ps1`, and a job "launcher end to end" in `.github/workflows/windows-native-suite.yml` with `.github/windows/launcher-e2e.ps1` and `fake-claude.ps1`. Run on `windows-latest` (the runner's administrator account, Windows PowerShell 5.1 for the launcher, Pester 5.9, Bun 1.4.3, PostgreSQL 17.12, Python 3.12.10). Every figure below was read from a job log. A hosted runner is not a person's PC.

### 15.1 What it does

`freeduet.ps1 <command> [-Config tools.json] [parameters]`. The tools are parameters or one JSON file (`dataDir`, `postgresBin`, `pgvectorDir`, `bun`, `python`, `claude`, `appDist`, `serverPort`, `postgresPort`, `agentPort`); a parameter wins over the file, and a port that an earlier `setup` stored wins over the default.

| Command | What it does |
|---|---|
| `setup` | Checks the tools, the sources and Python (3.12 or newer, and the packages `agent-freeduet` imports); makes the data folder (`%LOCALAPPDATA%\FreeDuet` by default) and checks it is the person's alone; makes the secrets and writes `freeduet.env`; copies pgvector into the Postgres install if it is not there; makes the Postgres cluster (`initdb`, scram-sha-256, loopback), starts it, creates the database, runs the migrations as shipped, stops it again. Running it twice changes no secret. |
| `start` | Refuses a data folder or a settings file that others can read, and a busy port. Starts Postgres through `pg_ctl`, runs the migrations (as `start.sh` does at every start), then the server (`bun src/production-entry.ts`, which serves the built app), the worker and `agent-freeduet` (`python -m uvicorn`), each with its own environment, and waits for `/health`. If anything fails it ends what it started and says so. |
| `stop` | Reads what `start` recorded, ends the server, the worker and `agent-freeduet` and everything below each of them, then `pg_ctl stop -m fast`. Needs no parameters. |
| `status` | One line for each part (running or DOWN, process id, memory, port, `/health`), and a line saying there is no computer. Exit 0 when all run, 1 when not. |
| `open` | Not asked for, but the app cannot be used without it: it asks the server for the pairing link (D28, as `scripts/open.sh` does) and opens the browser; `-NoBrowser` prints the link. |

`-BuildApp` builds the app once (the branded config, then Vite) when `app\dist` is missing. The app is served by the server on its own port, 3001, as in the server image: there is no Vite process and no port 3010.

**Ports** are the Linux stack's defaults: server 3001, Postgres 5432, `agent-freeduet` 4230. A busy port is refused with a sentence that names the port, what it is for, who holds it when that can be read, the likely cause (another FreeDuet, for example the Docker version) and the parameter to use instead; nothing is ever stopped to free it. Tried on the runner (a listener on a free port: setup refused with that sentence and made no folder).

### 15.2 Scope decisions

1. **No computers in this phase: kept.** The launcher starts no computer host and no supervisor. Read in the code: `computerConfig` in `server/src/config.ts` returns nothing unless `AGENT_COMPUTER_URL`, `COMPUTER_SUPERVISOR_URL` or a sandbox namespace is set, and then `server/src/index.ts` builds no gateway, mounts no `/api/computers` routes, offers no computer tools and adds no computer guidance to the prompts. So nothing can pretend to browse. Two small server changes, both configuration-only and with no platform check: `/api/capabilities` now carries `computers` (true only when a computer is configured), and the setup checklist's computer row says "This version of FreeDuet has no computer for the team yet, so members can't browse the web or work with files." when `FREEDUET_COMPUTERS=none` (the launcher writes it) instead of naming variables to set. No banner was added to the app, because a change to the look of the app is shown to the maintainer first. Run on the runner: `/api/capabilities` says `"computers":false`, and the setup route answers with that sentence.
2. **Decision 10, access lists: went with the check, and a read-back, with no `icacls` for the folder.** Measured on the runner, the default `%LOCALAPPDATA%` holds only the user, SYSTEM and Administrators (`(OI)(CI)(F)` each), and a folder made under it holds exactly those three as inherited entries, as does a file made inside it (`postgres\data\PG_VERSION`, a log): the rule held with no change. So `setup` and every `start` judge the data folder with `isOwnerOnlyAcl` of `server/src/freeduet/adopt/backup.ts`, the rule the backup uses, with a new option `allowInherited` for a folder under the person's own profile; the launcher calls it through `acl-check.ts`, so there is one implementation and none in PowerShell. `readAcl` reads a folder as well as a file now. Anything else (another account, Users, Everyone, a deny entry) refuses to start with a sentence. The launcher has an `icacls /inheritance:r` fallback with the backup's grant, used only at `setup` for a folder that `setup` itself just made, and read back; it did not run on the runner because it was not needed. **The settings file is stricter** than the folder: it is made empty, restricted with the backup's own `restrictToOwner` (protected, three own entries, no inherited one), and only then written, and `start` judges it by the strict rule; on the runner it read `protected true`, entries of the user, SYSTEM and Administrators. Everything the service writes (key files, `mcp.json`, the segment folders) is under the data folder: the launcher sets `TEMP` and `TMP` of each child to `<data>\tmp`, so the "person's own %TEMP%" of the brief is a folder inside the checked one. Tried: a grant to `Users` on the data folder makes `start` refuse with a sentence and start nothing. Not tried: a standard (non-administrator) account, whose SID differs but whose rule is the same.
3. **Secrets: kept.** What `start.sh` and `install.sh` generate, and what the native stack uses: the database password (`POSTGRES_PASSWORD`, which makes `DATABASE_URL`), `KEY_ENCRYPTION_KEY` (32 bytes, base64, never replaced once made), `WORKER_SHARED_SECRET`, `MANAGED_AGENT_TOKEN`, `AGENT_TOOL_TOKEN`, `FREEDUET_LOCAL_KEY` (also the server's `ANTHROPIC_API_KEY`, as `start.sh` writes it) and `FREEDUET_INSTALL_SECRET`. Not made, because nothing here uses them: `SUPERVISOR_TOKEN` and `COMPUTER_TOKEN` (phase 4b makes them). `FREEDUET_INTELLIGENCE=off` is always written when the line is missing (D20, D65), and a value the person set is kept. They come from the operating system's random generator, go into `freeduet.env`, and are never printed: the job checks that no secret is in the output of `setup`, of `start`, or in any log. Each child gets an allowlisted environment (the Windows base names, then its own list): the worker has three settings, `agent-freeduet` has what the compose file gives it and no database address, no vault key and no `ANTHROPIC_*` name (tried by Pester, and the stand-in CLI's recorded environment names confirm it). The launcher never opens the Claude CLI's folders: `CLAUDE_CONFIG_DIR` is `<data>\claude`, FreeDuet's own (decision 5).
4. **Python: the embeddable build, done.** `prepare-python.ps1` downloads the python.org embeddable zip of 3.12.10, refuses it unless its SHA-256 equals the one it is given, installs the hashed lock into its `Lib\site-packages` with `pip --require-hashes --no-deps --only-binary :all: --target`, and writes the `._pth` (the zip, `.`, the site-packages folder, the folder of `agent-freeduet`, `import site`): the embeddable Python ignores `PYTHONPATH`, so the `._pth` is what lets `python -m freeduet.bridge` find the package. The job runs the end-to-end test on that Python. **The pinned hash (`4ACBED6D...25A3C3`) was recorded from the first download in CI, not compared with the checksum python.org publishes, which this session could not reach.** `PYTHONUTF8=1` is set for the service (decision 9).
5. **Stop: a Job Object could not be used, and the process tree is walked instead.** The first plan was a named job. A run showed `OpenJobObject` failing after the launcher had exited: a job object has a name only while a handle to it is open, and nothing holds one once `start` returns. A holder process would have been a resident PowerShell for no gain, because `agent-freeduet` already puts each `claude` run in a job of its own with kill-on-close (`proc_tree.py`, section 14.1), so killing it ends those. So `start` records each child's process id and start time, and `stop` ends a process only when both match (a reused id is not ours). Everything below it is found by parent links (a child counts only if it started after its parent), its own start time is noted when it is found, and it is checked again right before each `Stop-Process`, so a process that ended and whose id was reused is skipped (an earlier wording said "id AND start time" for the whole tree, which was only true of the root). `taskkill` is no longer used. The cost: the end is abrupt, not graceful (the database is transactional, and a Windows process gets no `SIGTERM`), and a grandchild whose parent had already exited would not be found; nothing like that appeared in any run. Postgres stops with `pg_ctl stop -m fast`.
6. **The vault re-key: not in the launcher, listed as the next step.** `rekey-vault.ts` is a script that reads and writes the `.env` of the repository root and prints steps that name `start.sh` and `stop.sh`; a native `rekey` needs the same script to take the settings file of the data folder and Windows wording for the steps, which is not small. The two test files (`vault-rekey-command.integration` and `vault-rekey-settings`) now skip on Windows, with the reason and this follow-up written at the top of each; Linux runs them as before.
7. **CI: done.** The job runs on `workflow_dispatch` (with an input `only` to run one job) and on a pull request that changes `openbot/agent-freeduet/**`, `openbot/scripts/windows/**`, `openbot/scripts/install.ps1`, the design document or the workflow.

### 15.2a Review fixes (3 December 2026)

- **Decided by the maintainer on 3 December 2026: the first native version ships without the members' computers** (phase 4b, the computers, is next; roadmap row 241). The README says so in public and says that the version with every computer is being worked on.
- **Decision 10's premise was too narrow.** A real PC's `%LOCALAPPDATA%` held two extra inherited entries (a local group made by another program's sandbox, and an AppContainer capability SID), so a default folder there does not pass as inherited; the runner's three entries are not the rule. Other software adds entries on real PCs, so the access-list fallback (protect the folder, keep the user, SYSTEM and Administrators) is the normal path on many of them. It worked on that PC. The end-to-end job now grants a group on `%LOCALAPPDATA%` first, so it takes the fallback on purpose, and checks that the data folder ends with no inherited entry.
- **The server's router base.** `model-base.ts` builds `http://localhost:<FREEDUET_PORT>/v1`, default 4230. The launcher did not pass `FREEDUET_PORT` to the server, so with the agent on 4330 the server's own model calls went to 4230, which on a PC with the Docker version is the other installation. The launcher now passes `FREEDUET_PORT`; no product code changed, and the end-to-end job checks that the pinned base names the configured port. No other default port of agent-freeduet was found in the server or the worker (`grep` for 4230 and 3001 in their sources: only that one default, and comments).
- **No byte order mark.** Everything the launcher writes (settings file, state file, password file, logs) is written with `UTF8Encoding($false)`. Windows PowerShell 5.1's `-Encoding utf8` adds a BOM, which broke the harness's fake `claude.exe` configuration on a real PC (the JSON of its config and plans); the harness now writes without one, and the CI job builds the fake under `powershell.exe` 5.1.
- **"No identity provider is configured, so every request is treated as the dev user"** is the single-user mode (`OPENBOT_SINGLE_USER=true`) as on Linux: the install-secret cookie (and the paired browser) gates the app, which `open` sets up.

- **A Postgres on the port is ours only when the data folder's `postmaster.pid` names this data folder and this port and a `postgres` process with that id runs** (`Test-PostgresOurs`). One that only answers (the Docker version's, someone else's) is refused with the port message, in `setup`, `start` and the readiness check; a Pester test covers the file reading and the comparison.
- **Secrets and tools.** A secret is never printed and never on a command line. Each tool the launcher runs (`Invoke-Tool`) now gets the same allowlisted environment as a service (base names plus what that tool needs; no tool needed more than `DATABASE_URL`, `PGPASSWORD` or `TENANT_PACKAGE_DIR`, which its caller gives). The launcher's own variables are not copied. A database address in a tool's output, a migration error or a log tail is shown with `***` in place of the password.
- **`stop`, `status`, `open` and `login` judge the data folder first** (the access-list rule, no fix mode) and refuse if it fails, because they trust `state.json` (which names the Postgres programs to run) and the settings file. They need bun for that check.
- **`Write-SecretFile`** removes its `.new` file if the write fails.
- **`login`**: runs the configured `claude.exe` in the person's console with `CLAUDE_CONFIG_DIR=<data>\claude` and the launcher's base environment. The launcher never reads, copies or prints anything in that folder and never opens `%USERPROFILE%\.claude`. `status` asks the CLI itself (`claude auth status --json`, as `claude_status.py` does) and prints yes, no or unknown.
- **Windows PowerShell 5.1 drops a double quote inside an argument to a native program** (found on a real PC that has 5.1 only). `prepare-python.ps1` now uses quote-free Python; a Pester test fails if a `-c '...'` argument in the launcher's scripts holds one; and the CI job that makes the embeddable Python runs under `powershell.exe` 5.1.
- **`SYSTEMROOT` in the CLI's recorded environment.** The launcher's base environment gives the agent `SystemRoot`; `claude_cli.PASSED_ENV` takes the Windows names on win32 (`_WINDOWS_ENV`, PR 791); Windows upper-cases the name in the child's environment, so the record shows `SYSTEMROOT`. It is the same variable, not a second source.

**Delta review of the same day.** The `status` line asked the CLI with a call that never started (a backtick before a backslash instead of a line continuation, so it always said unknown): fixed with splatting, the call is `claude auth status` as `claude_status.py` makes it, and the end-to-end script now checks both answers (signed in, and NOT signed in when the stand-in says `loggedIn: false`); a Pester test parses every script and fails on a backtick outside a string that is not a line continuation. The wait loop after `pg_ctl start` uses the "ours" check, and "ours" also requires that the process in `postmaster.pid` is the one that holds the port (Postgres writes its folder with forward slashes on Windows, so both spellings are compared). The access-list fallback now grants first and cuts inheritance second, checks each exit code, gives the person and the system access back if the second step fails, and treats a folder that holds no settings file and no database as fixable on a rerun. The proxy and certificate names (`HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY`, `NODE_EXTRA_CA_CERTS`, `SSL_CERT_FILE`, `SSL_CERT_DIR`) reach login, `status`, the server, the worker and `agent-freeduet`, one spelling each, never an `ANTHROPIC_` name. `status`, `open` and `login` before any setup say it is not set up, and say so when bun is missing. The start time of each descendant comes from the process table read that found it (compared to a millisecond). `Invoke-Tool` enters the environment inside its `try`. The guard against double quotes in native arguments reads the syntax tree and covers calls made with `&` and a list of known programs only. The fake `claude.exe`'s writes to `GITHUB_ENV` are ASCII.

### 15.3 What ran end to end on the runner

Job "launcher end to end", last run (see the pull request for its id): 40 Pester tests pass in Windows PowerShell 5.1, and the end-to-end script has 46 checks, none failing (the last run, 47177950882, used the embeddable Python; it took the access-list fallback on purpose, ran the fake `claude.exe` built under Windows PowerShell 5.1, and checked the server's router base against a non-default agent port). **On the maintainer's Windows 11 PC (a standard user, Windows PowerShell 5.1 only, 3 December 2026)** the first run of the script at d9ae2279 had 3 failed checks and found four problems: the access-list premise (15.2a), the router base port, a byte order mark in the harness's files, and double quotes that 5.1 drops. After the fixes the script ran again on that PC at e01a1e04 (3 December 2026, a standard user, Windows PowerShell 5.1) and passed with the stand-in engine: 45 checks, none failing, `status` says `claude signed in`, 36 processes before stop and none after (so the start times from the process table work there), setup 17.9 s, first start 12.0 s, second start 12.7 s, stop 6.6 s. It has not run with a real Claude login. Beyond the items above:

- **Setup** took 15 to 21 s (cluster, pgvector copy, 83 migrations). **Start** took 8.6 to 12.3 s inside the launcher on a second or third start, and 22.2 s on the first start of the last run (26.2 s as a whole command, PowerShell's own start included; the first start of every run is slower, probably cold files). **Stop** took 1.9 to 4.5 s. `/health` answered 2 to 6 s after the server started, the agent's 1 to 2 s.
- **The app** is served at `/` (the built `index.html`, title "FreeDuet"). The server reaches `agent-freeduet` with its token (the Engines route answers 200 and lists Claude Code as ready).
- **One member turn** through `agent-freeduet` with a stand-in `claude.exe` (a Bun-compiled program that runs the fake CLI the service's own tests use; no login exists in CI): Iris answered "Hello from the fake engine." and the run finished. The stand-in recorded how it was started: `--tools ""`, `--strict-mcp-config`, `--no-session-persistence`, `--disable-slash-commands`, `--permission-mode dontAsk`, and an environment of the Windows base names, `CLAUDE_CONFIG_DIR`, `PYTHONUTF8` and nothing else of ours.
- **Memory at idle** (working set / private bytes; one run): server 2 processes 256 MB / 497 MB; worker 2 processes 66 MB / 138 MB; `agent-freeduet` 2 processes 71 MB / 50 MB; Postgres 30 processes 519 MB (the shared memory counted once per process) / 138 MB. The whole machine used 131 to 443 MB more with everything running than before `start` (three runs; that counter is noisy, and the figure of the first two runs is the one that counts the page cache of the first start). That is the number to compare with the 1 to 1.5 GB budget of section 1: the TypeScript half, Postgres and the Python service fit in about 0.45 GB on an empty database; whisper, a model engine and the computers are not in it.
- **After stop: 36 processes of ours before (the three parts, what they started, 30 Postgres processes), 0 after;** `pg_isready` fails, `postmaster.pid` is gone, the three ports are free, `status` exits 1, the state file is gone. A second start and stop worked from that state.

### 15.4 What the server and `agent-freeduet` changes are

No `agent-freeduet` file changed. In the server: `app.ts` (`computers` in `/api/capabilities`), `index.ts` and `openduet/setup.ts` (the setup row for `FREEDUET_COMPUTERS=none`), `freeduet/adopt/backup.ts` (`isOwnerOnlyAcl` and `isOwnerOnly` take `{ allowInherited }`, `readAcl` reads a folder), five test files (the capability key lists in `health` and `freeduet-person-language-capabilities`, a new `freeduet-computers-capability`, `openduet-setup`, `single-user-adoption-backup`) and the two vault re-key files (skip on Windows). `bun run test:server:sharded` ran on Linux (result in the pull request). Rows are in `docs/UPSTREAM_TOUCHES.md`.

### 15.5 What is not verified

A PC other than the maintainer's (his ran the script twice, see 15.3); a standard (non-administrator) account, which the runner's administrator is not; Windows 10, ARM, a Home edition; a **real** `claude.exe` signed in on Windows (only the stand-in ran here, and section 14.2's no-login run); the member turn through the **server** (the app's chat) rather than straight to `agent-freeduet`; a browser opening the app (`open` was run with `-NoBrowser`); behind a real proxy (the proxy and certificate names are passed on, and our own parts are kept off the proxy with `NO_PROXY`, but this was only tried in Pester); the python.org hash against python.org's own page; a long run (days) or a restart of the PC; the Docker FreeDuet running at the same time (the port refusal was tried with a plain listener, not Docker). The app says there are no computers only on the setup page's row; there is no other notice. Prompts and tool texts are unchanged, so no eval is made stale; the first live run with a real login should run the team evals of the members who do not need a computer (Iris, the mail, calendar and writing members).

### 15.6 Decisions for the maintainer

| # | Decision | Options | Recommendation | Why |
|---|---|---|---|---|
| 13 | Where the pinned Python hash comes from | a) the one recorded from CI (done); b) compare it with python.org's checksum before a release | b) before the installer | It is a supply-chain pin. Nothing else is trusted on first use |
| 14 | A notice in the app that members have no computer in this version | a) the setup page's row only (built); b) a banner on the team screen, with a preview first | b) before anyone but the maintainer uses it | The app's look is the maintainer's to approve, so none was added |
| 15 | The vault re-key on Windows | a) a `rekey` command in the launcher (next step); b) leave it to the Docker version | a) | `rekey-vault.ts` needs the settings file as a parameter and Windows wording for its steps |
| 16 | Graceful stop of the server and worker | a) abrupt end (built); b) a shutdown route the launcher calls first | b) later | Nothing was lost in any run; a route is server code and needs its own review |
| 17 | Postgres tuning | a) the defaults (built: 30 processes at idle, `max_connections` 100); b) fewer connections and a smaller `shared_buffers` | b) after a measurement on a real PC | Only a runner was measured |

### 15.7 Built so far in phase 4a

The launcher and its Pester tests, `acl-check.ts`, `prepare-python.ps1`, the end-to-end job and its two scripts, the server changes of 15.4, this section, `docs/M1_PLAN.md` section 233 and `docs/ROADMAP.md` row 240. Verified: the runs above; on Linux the changed server test files, `typecheck:tests`, biome and the text-safety check. **Not verified:** 15.5. The backup rule's option and the launcher's handling of secrets and of the access lists are security code and need an independent review before they are merged.

## 16. Phase 5a: the local brain (D298, 3 and 4 December 2026)

### 16.1 The decision

The maintainer, 3 December 2026, 23:32 (translated from his Italian): "Local brain: I accept: one installer that offers it at first start only to PCs with at least 16 GB of RAM: one file to maintain, and whoever does not want it does not download 7 GB. START NOW." This pull request is **5a**: make the brain run natively on Windows, measured, and startable by the launcher. The installer's first-start offer (the screen) is phase 5 and is **not built**.

What the brain is. openset-llm (`github.com/opensetlabs/openset-llm`, MIT) is a patch set and an install script for a pinned fork of llama.cpp by PrismML that serves Bonsai-2-27B, a ternary build of a Qwen 27B model (a 5.95 GB file). openset itself supports Linux (and Windows only through WSL). Its `install.sh` pins the fork at commit `e3de715222b2667c54a267441159a5729f11155e` (read from the file; the commit exists in the fork and is the one built here) and downloads the model from Hugging Face by the file name on `main`, with no hash. It adds an optional multi-token-prediction head, grafted locally with a Python script that needs numpy. **This brief's premise was narrower than the repository:** openset is not "a fork with a model": it is the fork plus ten patches and nine kernel files (hand-written AVX-512 and AVX2 kernels for the ternary type), and the 7.8 tokens a second the maintainer measured under WSL come from those. See 16.3.

### 16.2 What was built and measured on a hosted runner

Everything below ran on `windows-latest` (the job `brain-build` of `.github/windows/` and `.github/workflows/windows-native-suite.yml`, run by hand with `only=brain`). A runner has 4 vCPU (2 physical cores) and 16 GB: its numbers are a floor, not a PC.

**Build: it works, in two shapes that both run.** PrismML's fork at `e3de715222b2667c54a267441159a5729f11155e` (the job fetches that exact commit and fails if anything else comes back) builds on `windows-latest` with **MSVC `cl` 19 (Visual Studio 2026), CMake and Ninja, Release, CPU backend only**, with no change to the source and no patch file. Common flags: `GGML_NATIVE=OFF`, `GGML_OPENMP=OFF`, `LLAMA_BUILD_UI=OFF` and `LLAMA_USE_PREBUILT_UI=OFF` (the first attempt failed because the build tried to download a web page), `LLAMA_OPENSSL=OFF`. The first builds used a static C runtime in every DLL (`/MT`) with the kernel levels as DLLs (`GGML_CPU_ALL_VARIANTS`, `GGML_BACKEND_DL`); that program stopped at the model load (below). The diagnostic run of 4 December 2026 (run 47239192885) built two other shapes, and **both start and answer**:

| Variant | Flags that differ | Files | Build | Zip |
|---|---|---|---|---|
| `static` | `BUILD_SHARED_LIBS=OFF`, `/MT`, `GGML_BACKEND_DL=OFF`, one CPU backend with AVX2, FMA, F16C, BMI2 and no AVX-512 | `llama-server.exe` alone (plus licences, `BUILD.txt`, `SHA256SUMS.txt`) | about 5 min | 4,054,871 bytes (artifact) |
| `md` | `BUILD_SHARED_LIBS=ON`, `/MD` (the shared C runtime), the kernel levels as DLLs | the exe and about 17 DLLs; needs the Visual C++ redistributable at run time | about 9 min | 8,574,484 bytes (artifact) |

**The one to keep is `static`:** one file to pin and check, no redistributable, no DLL that Windows could load from a folder. Its limit is that it needs a CPU with AVX2(most PCs of the last ten years; `brain install` runs the load test of 16.5 first, so a PC without AVX2 is told before the download, not after). It has no AVX-512 kernels: whether they would be worth having was **not measured**. The cause of the earlier stop is **not proven**: the only difference that mattered is that `md` shares one C runtime among the DLLs and `static` has no DLLs, so the likely cause is memory freed across DLLs with separate runtimes, but I did not run a test that shows it. Hashes are per build (the build is not byte-for-byte reproducible): each run writes its own in `SHA256SUMS.txt` and its summary.

**The model: the pin is right.** Source and pin: Hugging Face `prism-ml/Ternary-Bonsai-2-27B-gguf`, file `Ternary-Bonsai-2-27B-PTQ1_0.gguf` (5,946,648,928 bytes), at revision `b072e1d3b35a0a630cece372c2127528e0994386` (the URL names the revision, so `main` moving changes nothing), SHA-256 `53107f530aa52eb00912263ab1ee29bd199261c87cd7b4ad4ca1318c1fe33ee3`. I could not reach Hugging Face from the sandbox; the size, the revision and the hash came from the repository's API page through a web fetch (a summary), and the CI download then **matched the hash exactly** (three runs), which is the check. openset's own script pins nothing: it downloads `resolve/main/...`, so this pin is ours. The download is cached by that hash (`actions/cache`) and fails closed. It took 20 s on one run, 25 minutes on another and timed out at 40 minutes on a third (the same file); the job now gives up a slow connection after 15 s under 8 MB/s and resumes.

**Measurement on the runner (two runs, 47239192885 and 47248253447, 4 December 2026; 2 physical cores, 4 logical, 16 GB; a 2-core CI runner, a floor, not a PC).** Both variants start with the real 5.9 GB model ("start attempt 'as is': ok") and generate. 18 prompt tokens, a few tokens generated:

| Run, variant, CPU | Threads | First token | Generation | Working set | Private memory |
|---|---|---|---|---|---|
| 1, `static`, AMD EPYC 9V74 | 1 | 55.7 s | 0.31 tok/s | 6094 MB | 1306 MB |
| 1, `static`, AMD EPYC 9V74 | 2 | 29.5 s | 0.6 tok/s | | |
| 2, `static`, AMD EPYC 9V74 | 2 | 31.4 s | 0.58 tok/s | 6094 MB | 1305 MB |
| 2, `static`, AMD EPYC 9V74 | 4 | 25.1 s | 0.65 tok/s | 6094 MB | 1307 MB |
| 1, `md`, AMD EPYC 7763 | 1 | 65.2 s | 0.27 tok/s | 6095 MB | 1305 MB |
| 1, `md`, AMD EPYC 7763 | 2 | 34.9 s | 0.5 tok/s | | |

Also in run 2 (`static`, 2 threads, through the OpenAI-compatible `/v1/chat/completions`): **a plain chat completion works** (asked for "pong", replied `pong`) and **a tool call works** (one function `get_weather` with a `city` parameter: it called `get_weather` with `{"city":"Rome"}`). **The prompt of about 3,000 tokens did not finish: no answer within 15 minutes at 2 threads, and none within 15 minutes at 4.** The server reads the short prompt at about 0.6 tokens a second, the same rate as it generates, so 3,000 tokens would take over an hour on this runner (an extrapolation, not a measurement). Going from 2 to 4 threads (the 4 are hyper-threads of 2 cores) bought 25.1 s instead of 31.4 s. Memory: 6.1 GB working set, 1.3 GB private, which is the model mapped into memory. For scale only (another build, another CPU, so **not a comparison**): the maintainer's WSL measurement was 7.8 tok/s at 16 threads, 0.49 tok/s per thread, against about 0.3 per thread here.

**The load probe, with the real program and the real 1.2 MB test model (run 2, Windows PowerShell 5.1):** `Test-BrainBinary` passed with the pin ("every file matches the pinned SHA256SUMS.txt"), then `Invoke-BrainProbe` downloaded the test model from its pinned revision, loaded it and got `/health` 200 in 2 s. So the probe is proven once with the real program. The measure step of run 2 ended with exit code 1 after the last line it printed, with no error message of its own and with all the numbers above already printed; I did not find why (the script's own failure messages did not print) and did not run again.

**Not obtained.** The 3k-prompt first token (it did not finish), the AVX2-versus-AVX-512 comparison (the `static` build has no AVX-512 kernels), a PC that is not a 2-core runner. The first shape built (a static C runtime in each DLL, the earlier runs) stopped with `0xC0000409` 0.07 s after "loading model", also with `--no-mmap` and with AVX2 kernel files only; it is kept in the script as variant `fork` and is not in the matrix.

**Consequence.** The plain fork serves the real model on Windows, with chat and tool calls, but on a 2-core runner a short prompt takes about 30 s for its first token and a 3,000-token prompt does not finish in 15 minutes. **On this evidence the brain cannot serve the light assistants' longer jobs (the morning brief, summaries of long threads) on a small PC, and a short title would take half a minute.** A PC with 8 or 16 cores would be faster, by an amount that was not measured. Whether the openset kernels (not ported) change this by an order of magnitude is the open question of decision 18; the maintainer's WSL figure suggests they might, but it was measured on a different CPU.

### 16.3 What was not done, and why

- **The openset kernels and patches were not built on Windows.** They include `pthread.h`, `sys/mman.h`, `unistd.h`, `madvise`, `posix_fadvise`, `fdatasync`, `/proc/self/maps` and `/proc/self/exe`, GCC attributes and `#pragma GCC unroll`, `aligned_alloc` (which MSVC lacks), and `__atomic_store_n`; most of it is guarded by `#if defined(__linux__)` or by an AVX-512 test, but the `pthread` and `mman` includes and the resume code are not. A port needs a Windows shim patch (an SRWLOCK in place of `pthread_mutex_t`, stubs for the memory-advice calls, `_aligned_malloc`) and clang-cl, not `cl`. The variant `openset` of `brain-build.ps1` is written for that (it fetches openset-llm at the pinned commit, runs its own `patches/apply.sh`, applies `.github/windows/brain-windows-shim.patch` and builds with clang-cl), but the shim patch **does not exist**: I could not compile anything for Windows locally (the sandbox refused installing a cross compiler, and I did not retry it another way), the Windows CI budget of this pull request was used by the plain build and its measurements, and a blind patch would have been a guess. The matrix runs `fork` only.
- **The multi-token-prediction head is not used.** `openset`'s own `serve` switches speculation off on a CPU without AVX-512 VNNI, because on that kind of CPU it speeds up code and JSON and slows down prose; grafting needs Python with numpy and the fork's `gguf-py`, which the embeddable Python of the bundle does not carry. The launcher runs the base file only. If it is wanted later: an AVX-512 PC only, a pinned graft step, and the download grows by 1.4 GB.
- **The installer's offer at first start** (the screen) is phase 5.
- **Fetching `llama-server.exe` from a release.** The launcher points at a `llama-server.exe` given in the config (`llamaServer`) and checks it against a pinned `SHA256SUMS.txt` (`llamaServerSha256`); there is no public release to fetch from yet. The CI artifact is a zip with its own SHA-256.

### 16.4 Licences

Read on 3 December 2026 (the repository files by `git clone` and `curl` of the raw files; the Hugging Face pages through a web fetch, so their text reached me summarised, not byte for byte). The entries are in `NOTICE.md`.

| What | Licence | Shipped by us? |
|---|---|---|
| openset-llm (`LICENSE`, `NOTICE`) | MIT, Copyright (c) 2026 Open Set Labs and the ggml authors | Not in this build (only the unbuilt `openset` variant would use it, and it fetches it in CI) |
| PrismML llama.cpp fork (commit `e3de715`) and ggml / llama.cpp | MIT, Copyright (c) 2023-2026 The ggml authors | Yes: the binary built from it, with `LICENSE-llama.cpp-fork` beside it |
| Ternary-Bonsai-2-27B GGUF weights (PrismML) | Apache-2.0, Copyright 2026-present Prism ML, Inc.; its notice asks for attribution when publicly deployed or redistributed ("Created using Bonsai by Prism ML."); no other restriction was found | **No.** The launcher downloads them from Hugging Face on the person's own command. The licence would allow redistribution with its text and notices, but we do not rehost 6 GB; the pin is a Hugging Face revision and a SHA-256 |
| Qwen3.8-27B (Alibaba Cloud), the base model | Apache-2.0, Copyright 2026 Alibaba Cloud (stated in Bonsai's NOTICE) | No |
| unsloth MTP sidecar (not used here) | Apache-2.0 | No |
| stories260K (a 1.2 MB test model the load probe downloads; Karpathy's tinyllamas, GGUF copy in `ggml-org/models`) | MIT, declared by the model page `huggingface.co/karpathy/tinyllamas` (its licence field, read on 4 December 2026). The copy we fetch is in `huggingface.co/ggml-org/models`, whose README says "Various models to be used in llama.cpp CI workflow. Do not use it in production." and states no licence of its own (read on 4 December 2026). The licence of that copy is therefore **not verified**; it is only loaded to see that the program starts, never used to answer | No. Downloaded on the person's command (`brain probe`, `brain install`) |

If the app one day shows where its answers come from, the Bonsai attribution belongs there.

### 16.5 What the launcher does now

`freeduet.ps1 brain <status | install | verify | probe | on | off>` (no action is `status`).

- **The RAM rule.** The brain is offered only when `Win32_ComputerSystem.TotalPhysicalMemory` (CIM) is at least 16,000,000,000 bytes (decimal: a "16 GB" PC reports 16.5 to 18 billion, a 12 GB one 12.x). Below that `brain install` refuses with one sentence naming the memory it found; `-Force` is the person's own choice and is never implied.
- **`install`** checks the RAM, that `llama-server.exe` is given and (if pinned) matches, that it runs (`--version`, input closed, a time limit), the port, the free disk, and **that it can load a model**: it downloads a 1.2 MB test model (`brain-probe.json`, `stories260K.gguf` from `ggml-org/models`, the URL names the revision `96f460f9c1e2ca43d0adc1c682b832525a2c0ea3`, the last commit that changed the file, read on 4 December 2026 from the folder page; SHA-256 and size are checked like the big one), starts the program on a free loopback port with it, waits for `/health` and ends only that process. A program that dies at model load is found here and **nothing is downloaded** (`brain probe` runs the same test alone; `brainProbeCatalog` in the config replaces the catalogue). Then it downloads the pinned model to `<data>\brain\` with resume (a Range request on a `.part` file) and checks its **size and SHA-256 before it is moved into place**. The download is hardened: every redirect is followed by hand and must be https (plain http only from a loopback test catalogue to the same loopback), at most 5; a 206 must start at the byte asked for and name the pinned total, otherwise the partial file is removed; a 200 whose length is not the pinned size is refused before anything is written; nothing past the pinned size is ever written; a 416 starts again from zero. A file that does not match is **removed** and refused (Pester and the end-to-end run test it). The pin is `openbot/scripts/windows/brain-model.json`: the Hugging Face repository at a fixed revision, the SHA-256 and the size.
- **`on` / `off`** set a flag in `<data>\brain\brain.json`. `start` runs the brain as one more recorded child (id and start time, `stop` ends it like the others), on `127.0.0.1` only (the address is not a parameter), **threads equal to the physical cores** (CIM; the measured case on a 16-core CPU: 16 beat 32), one stream, context 4096, no web page, no secret in its environment, and does not wait for the model to load (about 20 to 60 s; `status` says "loading" and then "answering"). A brain that cannot start never stops FreeDuet: it says why and goes on. Turned on or off while FreeDuet runs, it starts or stops at once.
- **The brain's port** is **8190** by default (`-BrainPort`, `brainPort` in the config, remembered). It is none of 3001, 3010, 3101, 3110, 4230, 4231, 4300, 4500, 5432, 2375, 2376 (the list agent-freeduet refuses for a local card; a Pester test compares the two lists), and not 8080, where openset in WSL may be forwarded on a PC that has the Docker version.
- **Connecting the card.** After the agent answers, the launcher calls the agent's own route that the app's page uses, `PUT /engines/panel/llamacpp` with `{enabled: true, baseUrl: "http://127.0.0.1:<port>/v1", model: "<alias>"}`, with the agent token from `freeduet.env` in the `x-openbot-agent-token` header, never printed. **It asks first (`GET /engines/panel`) and writes only when the card is off:** a PUT with `enabled: true` moves the card to the end of the chain, which would undo a place the person gave it (D115), so a card that is already on is never written again (on and pointing at our address: connected, nothing written; on and pointing elsewhere: left alone and said). The launcher touches the light assistants' chain through that one PUT only; the members' chains and the order route are never touched. The card is connected unless ANOTHER program holds the port (`Test-BrainListener` says `other`): when nobody is listening yet (the model is still loading) or our process holds it, the card is connected; when another program holds it, our process is ended and the card is left alone. A port already held before `start` is refused before the program is started at all. At `stop` and `brain off` the card is switched off whether or not the brain process is still alive. No product code changed and there is no platform check. When the brain is switched off the launcher switches the card off **only if it still points at our address**; a card the person set elsewhere is left alone, and so is a refusal (`file_is_yours`) which is reported, not forced.
- **Where it sits in the chain: last, and that stays.** `engine_panel._set_chains` appends a local engine to the light assistants' chain (it has no member entry, so members never run on it). On a PC with no other local engine the chain is the subscription login and then the brain: the brain is the fallback when the login is down or at its limit, which is what "logins first, then free engines" says, and it costs nothing and sends nothing out. First place would make every light assistant wait for its first token (about 30 s for a 3k prompt on the maintainer's PC) while a working login answers in seconds. The person's own order (D115) is never touched: the launcher never writes an order. If the person wants it first, the order screen is where they decide.
- **`status`** adds one line: `brain off` (with "available for this PC" or "installed"), or `running on, port, model alias and the first 12 characters of its SHA-256, pid, working set and private memory, /health (loading or answering)`. It counts as down only when it is turned on and not running.
- **`setup`** prints one line when the PC qualifies, no brain is installed **and there is a `llama-server.exe` that is the pinned build (or the person's own, unpinned) and that starts**, so the offer never sends the person to a command that stops at its first step: "A local brain is available for this PC: freeduet.ps1 brain install, about 6 GB." (The file is 5.9 GB; the maintainer's words said 7, which is openset's figure with the extra head.) Nothing is downloaded without the person's command.
- **Checks at every start.** The model must still be the file that was checked (same size, same write time, the pinned hash on record; `brain verify` hashes it again); the program must match its pinned `SHA256SUMS.txt` when a pin is configured, **and the folder must hold no `.dll`, `.exe`, `.com`, `.sys` or `.pyd` that the sums file does not list** (Windows loads a DLL from the program's own folder); otherwise `status` says "not pinned"; a model from the person's own catalogue (`-BrainCatalog`) is said in yellow in `status`, `install` and at every start; the port must be free and allowed. Any failure skips the brain with a sentence.

Also in this pull request, found on the maintainer's PC on 3 December 2026:

- **`login` and the status probe started `claude.exe` with the data folder as its working directory**, which holds `freeduet.env`; the CLI then asked whether to trust that folder. They now run in an empty folder, `<data>\claude-login` (`Get-ClaudeWorkDir`, which empties it every time, a Pester test puts a file in it and checks it is gone); a Pester test checks it is not the data folder and that both functions use it. The members' own runs were already separate: `segment.py` and the probes in `claude_cli.py` use `tempfile.TemporaryDirectory`, and the launcher gives every child a `TEMP` of `<data>\tmp`.
- **The person's language.** `setup` writes `FREEDUET_PERSON_LANGUAGE` into `freeduet.env` from the Windows display language (two letters; `nb` becomes `no`) only when the server accepts it (the list is `DICTATION_LANGUAGES`; a Pester test compares the launcher's copy with `languages.ts`); otherwise the line is left out. `setup -Language xx` overrides it and is checked the same way. A second `setup` keeps an existing value unless `-Language` is given. It is passed to the server only, as on Linux (the agent gets the language with each run); a value the server would refuse is not passed. The end-to-end run checks that `/api/capabilities` returns `personLanguage`.

### 16.6 What is verified

Pester 5 in Windows PowerShell 5.1 (job `launcher end to end`): 77 tests, 77 passed, none failed (run 47243044720 of 4 December 2026 on head `2bca8a20`, with the review fixes: 67 before them; it includes the brain tests, the language tests and the login folder test, and the Pester test that compares the brain's refused ports with `engine_panel.py` and the languages with `languages.ts`). The end-to-end script runs the whole launcher once with the brain off (unchanged) and once with it on, with a stand-in `llama-server.exe` (a Bun program that answers `/health` and `/v1/models`) and a stand-in model of 3 MB served over loopback with Range support: a wrong SHA-256 refused and removed, a partial file resumed with `Range: bytes=1048576-`, the program started on `127.0.0.1` with the core count as threads and no web page and no secret, listening on loopback only, the `llamacpp` card on and pointing at it through the agent's route, `status` with port, hash and memory, `brain off` live stopping it and switching the card off, `stop` ending it, and a start with the brain off running nothing on its port. Since the review of 4 December 2026 it also checks, with a stand-in that dies at load and a file server that misbehaves: no offer without a program; the load test stops the install before the download; a redirect to plain http, a 206 at the wrong byte and an oversize file are refused and leave nothing. 70 checks passed, none failed in that run (65 before the review fixes), none failed in that run (the same run: setup 10.2 s, first start 9.8 s). The launcher with the **real** llama-server.exe and the **real** model was not run: see 16.2.

### 16.7 What is not verified, and the limits

- **The launcher's brain has only run against the stand-in.** The `static` program runs the real model on the runner (16.2), but the launcher has not started it, so `brain install`, `on` and the card connection are not run with the real one, but the load test has run once with the real program and the real 1.2 MB model (16.2). Speed on a PC that is not a 2-core runner is unmeasured, and a 3,000-token prompt did not finish in 15 minutes there. A PC without AVX2 (the `static` program) is caught only by the load test, which is unrun there.
- No speed, memory, first-token, chat or tool-call number on Windows; no run on a person's PC; the AVX-512 gain is unmeasured; a PC with an AMD or Intel CPU of another kind, Windows 10, ARM.
- The launcher's start check compares the model file's size and write time with what was recorded at install, not its hash (the hash is checked at install and by `brain verify`): someone who can write in the person's private data folder could swap the file and set its time. The data folder is checked to be the person's alone at every start, so this needs the person's own rights.
- Any program on the same PC can call the brain (no key): it holds none of our data. The CORS warning of the server ("allow all origins") applies to loopback pages in a browser.
- `llama-server.exe` is pinned by `SHA256SUMS.txt` only when the person configures `llamaServerSha256`; without it `status` says "not pinned".
- The brain's `PUT` of the card uses the agent route and its current checks (`checked_address`: loopback, a port not on its refused list): if those change, the launcher's port list (and its Pester comparison) must follow.
- The light assistants running on a 27B local model, with 6 GB of memory taken, a first token of tens of seconds and no GPU, is a product question that is not tested live.
- Never/always sentences checked: "the model listens on 127.0.0.1 only" is by `Get-BrainArgs` (no parameter for the address; Pester and the end-to-end run check the argument and the listening address of the stand-in); "nothing is downloaded without the person's command" is by `Invoke-BrainDownload` having two callers, both started by the person: `brain install` (the 6 GB model) and `Invoke-BrainProbe` (the 1.2 MB test model, run by `brain probe` and by `brain install` before its download); "a file that does not match is removed" is by `Assert-BrainFile` (tested). "The person's order is never touched": the launcher calls only `PUT /engines/panel/llamacpp`, never the order route.

### 16.8 Decisions for the maintainer

| # | Decision | Options | Recommendation | Why |
|---|---|---|---|---|
| 18 | Port the openset kernels to Windows | a) not now, ship the plain fork build; b) a Windows shim patch and clang-cl (a few days; a speed gain that is not measured on Windows yet) | a) first, b) if the plain build's speed is not enough | Decide with the measured numbers of 16.2 |
| 19 | Multi-token-prediction head | a) off (built); b) a pinned graft step, AVX-512 PCs only | a) | openset itself turns it off on CPUs without AVX-512 VNNI |
| 20 | Host the model ourselves | a) no, download from its own source, pinned by revision and SHA-256 (built); b) a release asset | a) | The licence allows b), but it is 6 GB to host and keep, and the source is stable and pinned |
| 21 | An API key on the brain's port | a) none (built: loopback only, like a local Ollama); b) the launcher makes a key and the card carries it | a) for now | Any program of the same PC can call the brain; it holds no data of ours and the card has no key field today |
| 22 | The attribution the Bonsai notice asks for | a) in the app's about text when the brain is on; b) nowhere | a) in phase 5 | The notice asks for it on public deployment or redistribution; this pull request ships no weights |

### 16.9 Built so far in phase 5a

`openbot/scripts/windows/freeduet.ps1`, `FreeDuet.Lib.ps1`, `FreeDuet.Tests.ps1`, `brain-model.json` (the model's pin), `.github/windows/brain-build.ps1`, `brain-measure.ps1`, `fake-llama.ps1`, `launcher-e2e.ps1`, the jobs in `.github/workflows/windows-native-suite.yml`, `NOTICE.md`, this section, `docs/M1_PLAN.md` section 235 and `docs/ROADMAP.md` row 243. No product code (server, agent, app) changed, so no row in `docs/UPSTREAM_TOUCHES.md`. Prompts and tool texts are unchanged, so no eval is made stale; a local model answering the light assistants is **not yet run live**: the cases to run on a PC with the brain on are the light-assistant ones (titles, summaries and the morning brief) and a check that the chain falls back to it when the login is down.


### 16.10 LFM2.5 as the first brain on PCs with 32 GB (D312)

**Decision.** The maintainer, 8 December 2026, 15:15, after the measurement in `docs/ROADMAP.md` row 243: "per me va bene LFM". Narrowed by the coordinator: the file is 14.5 GB, so it does not fit the 16 GB PCs of D298. The RAM split is in the launcher (`Resolve-BrainModel`): 32,000,000,000 bytes or more offers LFM2.5-24B-A2B; 16,000,000,000 to 31,999,999,999 offers Bonsai-2-27B as before; less offers none. The decimal limits follow 16.5 (a "32 GB" PC reports about 33.5 to 34.4 billion bytes). `-BrainModel lfm|bonsai` (or `brainModel` in the config) overrides the choice; `auto` is the default. `install` still refuses a PC with less RAM than the chosen model asks for unless the person gives `-Force`.

**The pin.** Hugging Face `LiquidAI/LFM2.5-24B-A2B-GGUF` at revision `f97fc8a443da86c71818adf91baecde5b7ef4c50`; file `LFM2.5-24B-A2B-Q4_K_M.gguf`, 14,526,258,464 bytes, `lfs.sha256` `d3334405b96228eb9908cdebb5c6194908f2da64282bda852afc3a3910c64e7d`. **Where it was read:** by the coordinator on 8 December 2026 through a web fetch of the Hugging Face API; the fetch tool served stored copies (the model page dated 13 October 2026, the file tree 21 October 2026; the model's `lastModified` is 2026-10-13T06:11:44Z, so both copies are later than its last change). This session could not reach the API itself (the proxy refused the host), so it did not read the values. The card data says `license: other`, `license_name: lfm1.0`. The URL names the revision, not `main`. **Checked:** the file on the maintainer's PC has exactly 14,526,258,464 bytes. **Not verified:** that file's SHA-256 was not computed; the launcher checks size and SHA-256 before the file is moved into place on every download, so a wrong pin fails closed (the file is removed and refused).

**The program.** LFM2.5 needs mainline llama.cpp, not the fork of Bonsai. The workflow's `brain-build` has a variant `mainline`: llama.cpp (`github.com/ggml-org/llama.cpp`) at commit `de96f03cdc2114d6f00a2eae251e8ec800957907` (8 December 2026, "rpc : forget cached graph uids on the client when a buffer is freed (#34054)"), the commit built and measured on the maintainer's PC (Linux, WSL2) that day; the same MSVC flags as `static` (one exe, no DLLs, AVX2, no AVX-512). It is built only by a manual run with `only=brain-build` (the measuring steps run the Bonsai model, which a mainline build does not serve). The launcher takes it as `-LlamaServerMainline` / `llamaServerMainline`, pinned by `llamaServerMainlineSha256` (the SHA-256 of its `SHA256SUMS.txt`), and checks it like the first one, including the folder with no unlisted program or DLL. Flags: `-m`, `-t` physical cores, `-c 32768`, `-np 1`, `--jinja`, `--reasoning-budget 0`, `--host 127.0.0.1`, `--port`, `--no-webui`, `--alias`. The fork's flags are unchanged.

**The words.** The offer is `A local brain is available for this PC: freeduet.ps1 brain install, about 14.5 GB (LFM2.5-24B-A2B (Q4_K_M)).` and, for LFM2.5 only, one more sentence: its licence (LFM Open License v1.0) does not allow commercial use by a company with annual revenue of 10 million US dollars or more, and `brain install -BrainModel bonsai` installs Bonsai-2-27B instead. `install` prints the same sentence before it downloads. The size and name come from the catalogue entry (before, "about 6 GB" was fixed text). NOTICE.md has the entry and the link to the licence. The licence terms here are as the brief states them (Section 5, "Threshold"); this session did not read the licence text.

**Measured on one PC (the maintainer's, 8 December 2026; not a general result).** Ryzen 9 9950X3D, 16 threads, CPU only, Linux under WSL2, mainline llama.cpp `de96f03`, FreeDuet running alongside.

| Test | LFM2.5-24B-A2B Q4_K_M | Bonsai-2-27B (openset-llm) |
|---|---|---|
| Writing speed (synthetic) | 27.1 tokens/s | 10.1 tokens/s |
| First step of 13,000 to 14,000 tokens | 268 tokens/s | 101 tokens/s |
| Next step | 4.5 s | 9.6 s |
| A tool call | correct | correct |

A real member turn (Wren, the writer, through the `llamacpp-member` route of D308; `llama-server -t 16 -c 32768 --jinja --reasoning-budget 0`): the first turn read 7,357 tokens in 27.9 s and answered with a question in 33 s in all; the second turn re-read 7,678 tokens in 28.6 s (the prompt cache did not carry over between turns) and wrote a 250-word Italian article, 494 tokens at 18.4 tokens/s, in about 55 s.

**Finding to study (not in this pull request).** The 28 s re-read at every turn: the cache of the prompt does not carry over between turns on this route. Whether it is the member route's prompt (a changing prefix), the server's flags or the cache setting was not examined.

**Not verified.** Nothing of this section ran on Windows: the `mainline` build variant has not run on a hosted runner (mainline's CMake options may differ from the fork's: the job will say); the launcher with the real file and the real program was not run; the Pester tests of this section were written in a sandbox with no PowerShell and have not run (they run in the `launcher` job); the file's SHA-256 on a PC; the speed on a PC with another CPU, on Windows, or with less than 16 physical cores; the quality of LFM2.5 beyond the two tasks and the one member turn; the licence text. The 32,768-token context needs more memory than Bonsai's 4,096; the memory use of the running program was not measured. Prompts and tool texts are unchanged, so no eval is made stale; the light-assistant and member cases should be run on a PC with this brain on.

**Decisions left to the maintainer.**

| Decision | Options | Recommendation | Why |
|---|---|---|---|
| The licence sentence in the offer | a) as built, in the offer and at `install`; b) also in the app's about text | a) now, b) with the installer's offer screen | It is public wording and binds each person who uses the model through FreeDuet |
| The bigger context for Bonsai | a) leave 4096; b) 32768 as for LFM2.5 | a) | Not asked; not measured |


## 17. Phase 4b, first slice: the browser-only computer (D310)

Decided by the maintainer on 8 December 2026 (an explicit exception to D282): work on the members' computers on Windows now. This slice is the **browser-only tier** that section 5.3 recommends as the default, and nothing else: no account tier, no shell, no firewall rule, no AppContainer spike, no hidden desktop, no toolbox, no installer screen.

### 17.1 What it is

The existing `local-chrome` shape of `agent-computer` (section 5.1) with `allowExec: false`, started on demand by a small **supervisor** that the launcher runs as one more recorded part. The server needs no new route: it already speaks to a supervisor (`COMPUTER_SUPERVISOR_URL`, `SUPERVISOR_TOKEN`), so the launcher points it at this one, as it points a Docker install at the container supervisor.

| Piece | What it does |
|---|---|
| `openbot/supervisor/src/native.ts` | The supervisor for a PC with no Docker. Loopback only, port 4300 (`computersPort`), the same four verbs and the token read as the container supervisor (`/computers/:id/ensure`, `stop`, `reset`, `token`, and `GET /computers`), the same secret, the same host guard (D40). Windows only (`FREEDUET_NATIVE_ANY_OS=1` allows another system for tests). |
| `openbot/supervisor/src/native-computers.ts` | The logic, with stand-ins for the process, the job and the clock in the tests. `ensure` starts `bun src/index.ts` of `agent-computer` for that member: `COMPUTER_BROWSER_BACKEND=local-chrome`, `COMPUTER_BROWSER_MODE=headless` (section 5.4, headless first), the member's own token (`computerTokenFor`, the same derivation as in Docker, made from `SUPERVISOR_TOKEN`), a free loopback port of its own, `PROFILES_DIR` and `WORKSPACE_DIR` under `<data>\computers` (a profile folder and a workspace folder per member, inside the folder that the launcher checks is the person's alone). Every call to `ensure` counts as use; `sweepIdle` stops a computer not asked for during `COMPUTER_IDLE_STOP_MS` (15 minutes, a named constant; the supervisor's setting `COMPUTER_IDLE_STOP_MINUTES` overrides it). The computer's environment is an allowlist (the Windows base names, `EGRESS_PROXY*`, and what is above): never `SUPERVISOR_TOKEN`, the vault key, the database address or a model key. |
| `openbot/supervisor/src/native-job.ts` | One **job object** per computer, made with kill-on-close, through `kernel32` by Bun's FFI (no native helper is shipped), and the computer is put in it right after it starts, before any browser exists. `terminate` (idle stop, stop, reset) ends the computer, its Chrome and every process below them at once; and because the supervisor holds the only handle, the whole tree also ends if the supervisor itself is killed. A computer that Windows will not put in a job is not left running: it is ended and the call fails. |
| Launcher | `computers` (`auto` or `off`; `-Computers`) and `computersPort` in the config. `auto` turns the computers on when Google Chrome is in one of its standard folders (the folders the computer itself looks in) and the packages of `agent-computer` are installed (`bun install` in its folder, which the launcher does not do for the person); otherwise it says why in one line and members have no computer, as in section 15. `setup` makes `SUPERVISOR_TOKEN` (64 hex characters; the supervisor refuses a shorter one) and stores `COMPUTERS_PORT`. `start` starts the supervisor after `agent-freeduet`, waits for its `/health`, and records it; `stop` ends it first, with the tree below it; `status` has a line for it (running or DOWN, port, how many members' computers run now, "no shell") and asks the supervisor with its own secret. |
| Server | `FREEDUET_COMPUTERS=browser-only` (written by the launcher when the computers are on): `/api/capabilities` carries `computerKind: "browser-only"` next to `computers: true` (absent otherwise), and the setup page's computer row says "Members have browser-only computers: they can browse the web and work with files, with no shell on this PC." instead of "no computer". |
| `agent-computer` | A `local-chrome` computer may now be asked for headless (it was refused; the default is still headed, so nothing that ran before changes). A local Chrome's profile also gets the WebRTC preference that keeps UDP inside the proxy (the Docker profile had it; the local one did not, so a page's WebRTC could go around the filter). The refusal of `/exec` says there is no shell and not to try another command (below). |

### 17.2 The filter proxy and what it judges

The computer starts the same filter as in Docker (`startEgressFilter`) before any browser exists, and `egressFor` points the browser at it with the member's name in the proxy credentials, so the member's policy decides every connection of that browser: the allow-all, allowlist and deny modes; link-local and metadata addresses (169.254.0.0/16, 100.100.100.200, fe80::/10, the two IPv6 metadata addresses, in every spelling) refused in every mode and with the home-network switch on; the private ranges refused under allow-all unless "Home and office network access" is on (D36). A computer that has not yet been given a policy refuses everything (the server pushes it before use, as in Docker). The same file `egress.ts` and `private-network.ts` is used, **unchanged**, so the server's own decision is unchanged.

### 17.3 What the browser-only tier cannot stop, said plainly

- **A workspace folder and a profile folder of each member's own** (`<data>\computers\workspace\<member>` and `...\profiles\<member>`), so one member's file tools do not reach another's, and a computer answers only to a request that names its own member (a header naming another member is refused with 400, in a local Chrome that was told its member). The browser's own loopback is the person's PC: Chrome is told `<-loopback>`, so the filter judges (and refuses) the FreeDuet server, a local model and anything else the person runs on it.
- **No file isolation from the person.** The member's Chrome runs as the person. A page cannot read the person's files, but a Chrome bug, a malicious extension the person added to that profile or a process the person started can; and the profile folder, the workspace and the settings file are the person's own files with the person's own permissions. The data folder is checked to be the person's alone (section 15.2, decision 2); that protects it from other accounts, not from the person's own programs.
- **No network boundary below the proxy.** A process that ignores the proxy and opens a raw socket is stopped by nothing here. Chrome itself is pointed at the proxy and WebRTC is kept inside it; a browser flaw that sends traffic elsewhere is not covered. The Windows firewall rule that would cover it needs an administrator step, which this tier does not have (section 5.3, second tier).
- **No limit on memory or processes.** The job object ends the tree and holds nothing else back (no memory, CPU or process limit is set; a later change can).
- **Chrome or Edge must be installed** (Edge is used when Chrome is missing, D314), in a standard folder, and the person's own Chrome is not touched: the computer uses a profile folder of its own, never the person's profile (`start-local-chrome-computer.ts` already refuses an inherited folder; the supervisor builds the path itself).
- **Headless Chrome is the browser that bot checks spot best** (section 5.4): sites with bot checks may challenge a member. The hidden desktop remains the phase-4 experiment.
- **No shell, and no toolbox.** Members whose prompts need Word, Excel, ffmpeg, Python or Inkscape in the computer cannot do that part here (decision 3 of section 10 is still open): the computer's `/exec` answers "this is a browser-only computer, with browser and file tools and no shell. Do not try another command. If host-access tools are offered to you, they are the only way to run a command here; if not, say that this step needs a computer with a shell." The shell tool is still offered to a member (the server's offer is not changed), and the answer is what it says.
- **An upstream proxy for the person's network** (a company proxy) is not passed to the computers; only `EGRESS_PROXY*` settings are, and the launcher sets none. A PC that can reach the internet only through a proxy needs that as a next step.

### 17.4 Job object: what is true

A job cannot be named and held after the launcher exits (section 15.2, decision 5), which is why the launcher alone could not hold one. Here the **supervisor is the resident process** that holds each job's handle, so kill-on-close works (a computer and its Chrome end when the supervisor ends, whatever the cause). It is made with the `kernel32` functions through Bun's FFI, **not run by the maintainer or by this session: Linux cannot run it.** It runs for the first time in the job "launcher end to end", which kills the supervisor with `Stop-Process -Force` while a member is browsing and counts the processes of the tree that are left 5 seconds later. The launcher's `stop` still walks and ends the tree by process id and start time (section 15.2), so a failure of the job would not leave a computer behind after `stop`; it would only leave one if the supervisor died by itself. Nested jobs need Windows 8 or newer (Chrome makes jobs of its own for its helpers).

### 17.5 Decisions

| # | Decision | Options | Recommendation | Reason |
|---|---|---|---|---|
| 1 | Idle time before a computer stops | 5, 15 or 30 minutes | 15 (built, a named constant) | A turn that is quiet for 15 minutes has ended; a cold start costs seconds; 15 computers idle cost about 1 GB (section 5.2, option 8) |
| 2 | The computers turn on by themselves when Chrome and the packages are there | `auto` (built), or only on the person's word | `auto`, `-Computers off` to refuse | The tier has no administrator step; the person's word is "off". If the maintainer wants a first-run question, that is the installer screen (not in this slice) |
| 3 | The shell tool is still offered to members on this path | hide it (a server change in the offer), or keep it and answer clearly (built) | keep, for now | A change to the offer touches an upstream file and the evals of every member that names it; the answer now says what to do |
| 4 | Edge as a fallback when Chrome is missing | none or `msedge` (built, D314) | `msedge`, now | Decided by the maintainer on 8 December 2026: Edge is on every Windows 10/11. Chrome stays first whenever it is installed; see 17.7 |

### 17.6 Built so far (D310)

Built: the supervisor (`native.ts`, `native-computers.ts`, `native-job.ts`), the launcher's `computers` and `computersPort` settings, `SUPERVISOR_TOKEN`, start, stop and status; `local-chrome` headless; the WebRTC preference for a local Chrome; the refusal text of `/exec`; `computerKind` in `/api/capabilities` and the setup row; the end-to-end phase; this section; `docs/M1_PLAN.md` section 247. Rows are in `docs/UPSTREAM_TOUCHES.md`.

**Verified (Linux, this session):** `supervisor/tests/native-computers.test.ts` (10: nothing runs until asked; one computer for concurrent asks; its own port and token; idle stop with a stand-in clock and its job ended; stop and stop-all end every job; a computer Windows will not job is not left running; a computer that never answers is ended; the environment is `local-chrome`, headless, `allowExec: false` by `browserRuntimeFromEnv`; an allowlisted environment without `SUPERVISOR_TOKEN`; a bad id is refused), `supervisor/tests/native-http.test.ts` (3: the real `native.ts` as a process with a stand-in computer: 401 without the secret, `ensure` starts it, its environment holds its own token and not the secret, `stop` ends the process), `agent-computer/tests/browser-only-computer-egress.test.ts` (5, through real sockets: the browser's proxy is the filter, no policy refuses everything, metadata refused with the switch off and on, private ranges refused with the switch off, naming the setting), `agent-computer/tests/browser-only-computer-http.test.ts` (3, the real computer process: headless local Chrome, `/exec` 403 with the sentence and nothing run, 401 without a token), the changed `browser-runtime`, `local-chrome-startup` tests, and the server tests for `computerKind` and the setup row. Pester tests (the plan, Chrome candidates, the environments, the port, the parts the launcher starts and the stop order) were written on Linux, where no PowerShell runs.

**Not verified:** anything on Windows: the Pester tests, the job object through FFI, the launcher's start, stop and status with a computer, and the end-to-end phase (browse `https://example.com/` through the proxy on the hosted runner, a metadata and a private address refused, the supervisor killed and the tree gone, a normal stop). The pull request says what the job did when it ran. Nothing was tried on a real PC. Not tried at all: a real member turn that uses a browser tool on Windows; a Chrome that is not in a standard folder; a PC with a company proxy; Chrome's own sandbox on a locked-down PC.

**Not yet run live (prompts and tool texts):** the `/exec` refusal is a text a model reads. The cases to run are the team evals that name `computer_run_command` (`evals/team/computer.ts`, `evals/team/live-tools.test.ts`) against a computer with no shell, and one turn of a member who is asked to make a file with a command.

### 17.7 Edge when Chrome is missing (D314)

Built on 8 December 2026. Order: Google Chrome in a standard folder; else Microsoft Edge in a standard folder; else no computer, with a sentence that names both. The launcher's `status` and `start` lines name the browser. The same isolation as Chrome: the only difference is Playwright's channel (`msedge`), set by `COMPUTER_LOCAL_BROWSER=msedge`.

| Flag or setting | Why |
|---|---|
| `--headless` (Playwright, from `COMPUTER_BROWSER_MODE=headless`) | no window on a PC with no desktop for the member |
| `--proxy-server` to the filter, `--proxy-bypass-list=<-loopback>` | every connection, the person's own loopback too, is judged by the filter |
| `--no-first-run`, `--no-default-browser-check`, `--disable-sync`, `--disable-extensions` | no first-run or default-browser question, no sync and so no sign-in, no extensions (Playwright passes them too; pinned for a local browser) |
| profile folder of the member's own, WebRTC preference | as for Chrome |
| Playwright's own list, unchanged | background networking, component updates and the Edge updater off; the `msForceBrowserSignIn` feature disabled |

**Cannot be turned off from the command line (not verified, not invented).** Edge's shopping, collections, rewards, SmartScreen-style lookups, startup boost and background mode are controlled by Windows policies, not by a switch this work could confirm. They are not proven off. What is true: the profile is a fresh folder with no account, and every connection the browser makes goes through the filter proxy, which refuses metadata, private and loopback addresses. A policy needs an administrator step, which this tier does not have (section 5.3).

**Not tried:** a real Windows PC; Edge started by the computer; an Edge that is in a non-standard folder or known only to the registry (not found on purpose).
