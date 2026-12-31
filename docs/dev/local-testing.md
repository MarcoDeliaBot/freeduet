# Local testing

Moved out of `CLAUDE.md`. Read it before running tests in a worktree or a sandbox.

- Postgres 16 binaries are at `/usr/lib/postgresql/16/bin`. A sandbox running as root cannot `initdb`
  as root: reuse a running test cluster or start one as a non-root user. From a root sandbox,
  `runuser -u postgres -- /usr/lib/postgresql/16/bin/initdb -D <dir> --auth=trust` creates a throwaway
  cluster as the `postgres` user: pass each argument as its own word (one quoted string fails with
  "No such file or directory"), and `--auth=trust` asks for no password. Point tests at it with
  `TEST_DATABASE_URL`. A fresh test database needs `bun scripts/migrate.ts` first, and that script
  reads `DATABASE_URL`, not `TEST_DATABASE_URL`: set both to the same database.
- `migrate.ts` lives in `openbot/server/scripts`: run it from `openbot/server`, as `bun scripts/migrate.ts`.
- A fresh git worktree has no `node_modules`: run `bun install --frozen-lockfile` in `openbot/` before
  any test, or the preload fails with "Cannot find package".
- With drizzle on Bun's SQL driver a `jsonb` parameter is sent as a JSON string: raw SQL must use
  `${JSON.stringify(x)}::text::jsonb`.
- In single-user mode the implicit administrator is this machine's loopback only (`server/src/auth/peer.ts`).
  `app.request(...)` in a test has no TCP peer and is nobody, so a test that needs the person passes
  `LOOPBACK_PEER` from `server/tests/support/loopback-peer.ts` as the third argument.
- On Docker Desktop a container's call arrives as this machine's loopback, so single-user mode also asks for
  the installation secret (D28, `server/src/auth/install-secret.ts`): a loopback request without it is refused
  with 401 `pairing_required` on every person-only route. It is built and tested, but not yet run on Docker
  Desktop itself (`docs/ROADMAP.md`, the row on the per-installation secret).
- With `bun run generate:app-config` run first, `bun test app/` from `openbot/` passes in full on main: 3061 pass, 0 fail in 321 files (16 November 2026, PR #292).
- A fresh worktree also needs `bun run generate:app-config` from `openbot/` before the app tests,
  or the suite stops early with "Cannot find module '@/lib/generated/application-config'".
  Three Bot folders need their own install too: `bun install --frozen-lockfile` in `openbot/agent-bot`,
  `openbot/agent-langgraph` and `openbot/agent-mastra`. The `test` job of `.github/workflows/ci.yml` runs
  the same installs. The root install does not reach these folders, because they are not root workspaces.
  Without them, the three learning tests fail: two in `learning-langgraph.test.ts` and one in
  `learning-mastra.test.ts`. Their child processes cannot import `@ag-ui/encoder` or `@mastra/core/agent`.
  With them, the three pass (measured 29 November 2026).
- In this sandbox Playwright needs `PLAYWRIGHT_BROWSERS_PATH=/tmp/pn-pw-browsers`: `/opt/pw-browsers` holds Chromium 1243, and Playwright 1.62 asks for revision 1234, which only the shim maps.
- CI runs the `agent-freeduet` and `python harness regressions` jobs on Python 3.12; this sandbox's default `python3` is 3.13.
- `bun test <x>` filters by a substring of the file path, run from `openbot/`: `bun test freeduet-team-file` runs every test file whose path contains that text, the `-export` files included, so one name can run more than one file.
- `bun run typecheck:tests` covers `server/tests` only, and for all but a few named files it is the one check that sees a type error
  there: `bun test` erases types, and the server's `typecheck` covers `src`, `scripts` and those few test files. Run it from `openbot/` before a pull request that adds
  or changes a server test is opened. PR #1094 was red in CI for a typed object that a test built with only part of its fields
  (31 December 2026); the fix was the whole object, not a cast.
- Do not copy `.env.example` to `openbot/.env` in a worktree that runs the server tests: leave the file out, or leave it empty. Three tests
  start a child `bun` in `openbot/` with only a few settings (two in `single-user-adoption-plan.test.ts`, under "the script itself, run the
  way the person runs it", and one in `single-user-adoption-apply.test.ts`, under "a process killed in the middle of the move"). Bun loads
  `openbot/.env` in that child by itself, so the copy gives the child settings the tests leave out. Measured 31 December 2026 with
  `bun test single-user-adoption` (122 tests in 7 files): 116 pass and 3 fail with the copy; 119 pass and 0 fail with an empty file, and the
  same with no file.
- The Python harness (`openbot/agent-microsoft/requirements.txt`) is pinned since 2026-11-12: an
  unpinned upstream release turned `python harness regressions` red on every pull request. A red job
  in a service the diff does not touch may be dependency drift: compare the installed versions in
  the job log with the last green run.
- A session's server can restart and stop a background executor without a report. After a long
  silence, check `git status` in its worktree and resume it from its transcript.
- Gmail can be connected two ways. OAuth with the person's own Google Cloud project (`google-workspace`),
  or an app password plus an optional iCal secret link (`google-imap`, D24, the simple default for the
  public). An app password opens the whole mailbox, so the transport opens mailboxes read-only and
  replies only within existing threads.
- On this shared machine never use `pkill -f` with a pattern: stop only the PIDs you started, because
  other executors share the machine and the Postgres cluster.
- Under load, `production-loader-boundary`, `tool-selection-environment-restoration`, `assertion-shape` and the D25 case of `openbot/scripts/start-restart-guard.test.ts` can exceed bun's 5 s test limit; they fail the same way on main, so compare with main first.
- Under Bun, a fake upstream proxy in a test must be a raw `net` server: the socket that an `http` server's `connect` handler receives emits only `end`.
- `bun test tests/` matches every `tests/` folder below the directory bun runs in (`server/tests/` too), so name the file when you mean one file.
- `bun script.ts` loads the `.env` of the current folder into `process.env` even when nothing was exported; a script that must tell an exported value from one written in `.env` reads `/proc/self/environ`, or runs with `--no-env-file`.
- The agent-freeduet suite on Python 3.12 takes about 4 minutes, and the sharded server suite (`bun run test:server:sharded`) about 10.
- In a test, pass the coworker object to `createApp(...)` as `never`, as `server/tests/openduet-setup.test.ts` does: it is parameter 35, and every parameter from 4 on is optional, so a wrong count still type-checks.
- A test that mocks `dockerode` and imports `../src/docker` shares the module cache with the other files: import it with a unique query (`../src/docker?<name>`, as `supervisor/tests/computer-token-ensure.test.ts` does).
- In a worktree without its own `node_modules`, `bunx biome` downloads the latest Biome, which can disagree with the version the repository pins (`@biomejs/biome` 2.5.10 in `openbot/package.json`). Run the pinned one from the main checkout, `openbot/node_modules/.bin/biome`, or install the worktree's own `node_modules` first (see the bullet on a fresh git worktree above: `bun install --frozen-lockfile`).

## Text safety check

`openbot/scripts/check-text-safety.ts` (workflow `text-safety.yml`) scans every tracked text file for hidden or bidirectional Unicode characters and for absolute paths into a person's home folder. Run it from anywhere in the repository with `bun openbot/scripts/check-text-safety.ts`; it needs no install. A hit fails the check unless `ALLOWLIST` in the same file names that file, that hit and a reason. An allowlist entry that matches no hit, or has no reason, also fails it. A new hit is fixed in the text when it is an accident, and allowlisted with a reason when it is a test input, a generic example or a container service user. `bun test` in `openbot/` runs the check's own tests and a scan of the repository.

