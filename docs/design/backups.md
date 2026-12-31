# Backups, and a restore (D490)

Version 1: Linux and WSL 2. Built and tested with fakes; a restore trial against a real PostgreSQL runs in CI (job `backup and restore trial`). Not run on a real installation.

It builds D92 (automatic backups on a visible schedule, kept on the person's computer, and a restore written and tried from an empty machine) and the base of D199 (a copy also on a second disk).

## The commands

| Command | What it does |
|---|---|
| `bash openbot/scripts/backup.sh` | One backup now, while FreeDuet runs. |
| `bash openbot/scripts/backup.sh --status` | When the last good backup was made, its size, how many are kept and where. Changes nothing. |
| `bash openbot/scripts/install-backup.sh` | Turns the daily backup on. |
| `bash openbot/scripts/restore.sh <folder>` | Brings a backup back. The person's own command. |

## What is copied

| File in the backup | What it is |
|---|---|
| `database.dump` | The whole database, `pg_dump -Fc -C`, taken online inside the postgres container. It holds the conversations and memory kept on this computer (`FREEDUET_INTELLIGENCE=off`), routines, approvals, pages, attachments, saved logins and connected apps (sealed with the key in `.env`), and the activity log. |
| `env.copy` | `openbot/.env`, byte for byte, except the lines described under this table. |
| `role-password.sql` | The database user's password as its stored hash, as the update keeps it. |
| `engines/engines.yaml` | The engine order and choices written by the Engines page. |
| `engines/engine-ledger.json` | What paid engines have cost, which the spending limits are counted from. |
| `engines/keys/<provider>` | The API keys typed on the Engines page, one file per provider: `ollama`, `llamacpp`, `lmstudio`, `freellmapi`, `groq`, `cerebras`, `google`, `kilo`, `anonrouter`, `zai`, `mistral`, `openrouter`, `cloudflare`, `anthropic-api`, `kimi-api`, `mistral-api`, `xai`, `openai-api`, `zai-paid`, `google-paid`. |
| `record.txt` | Time, version and commit, the size and sha256 of each file above that is there. |

**What is left out of `.env`.** Two things are recognised: a line that sets `CLAUDE_CODE_OAUTH_TOKEN` to a value (with or without `export`), and a line that contains `sk-ant-oat` or `sk-ant-ort`. A plan token kept under another name and in another shape would be copied with the rest of `.env`.

The engine files are read from `/data` in the `agent-freeduet` service, by name. A link in the place of one of them is not followed. A file that contains `sk-ant-oat` or `sk-ant-ort` is told apart inside the container and is not read out.

If the router is on and the service does not answer, or a file cannot be read, the backup is still made. The run says so and exits 3.

## What is not copied

- The Claude CLI's login and config folder, and the sign-in of any other subscription. The store of connected plan sign-ins (`connections/`). These are not opened or listed.
- The members' workspaces (the files they made, their notebooks) and browser profiles.
- The rest of agent-freeduet's data: lessons, mistake notes, work checkpoints, the team log, the engines' state, and the masking, weekly plan cap and learning switches. After a restore into an empty installation these are at their defaults.
- Voice and dictation models.
- An engines file you wrote yourself (`FREEDUET_ENGINES_FILE`), a ledger moved with `FREEDUET_ENGINE_LEDGER_FILE`, and a key kept anywhere but `keys/`.
- `openbot/egress.env`, your documents folder, and changes of your own to files of the checkout.
- With `FREEDUET_INTELLIGENCE=on`, conversations and memory are held by CopilotKit Intelligence, not by the database, so they are not in the backup.

## Where, and who can read it

`~/.freeduet/backups/backup-<UTC time>/`, outside the checkout. Folders are mode 700, files 600. **A backup holds your secrets** (`.env`, the engine keys, the database) and is not encrypted. A folder on a disk that does not keep file permissions is refused, and so is a backup folder that is a link. On WSL 2 a Windows drive (`/mnt/d`) keeps Linux permissions only when it is mounted with the `metadata` option. Modes 700 and 600 bind Linux only: on such a drive, Windows accounts still read the files by the drive's own permissions.

## When a backup counts

It is written into a hidden folder first. Its sha256 sums are checked and `pg_restore --list` must read the dump; then the folder gets its name. Older backups are deleted after that. A run that fails deletes no older backup and exits 1.

A backup does not run while an update or a restore holds the update lock, or when the postgres container Compose finds belongs to another checkout, or when the disk has too little room.

## The keep rule

The newest 7 (`--keep <n>`). Only folders named `backup-<time>` that carry the script's marker file for this checkout, settings file and computer are deleted; a link is left alone. When the newer backups have no engine settings because they could not be read, the newest one that has them is kept too. The `before-restore-<time>` folders that a restore makes are not deleted by this rule: delete them yourself.

## The daily run

`bash openbot/scripts/install-backup.sh` writes `freeduet-backup.service` and `freeduet-backup.timer` in `/etc/systemd/system` (the scope `install-service.sh` uses), shows the `sudo` commands and asks. The job runs as you, once a day, with a random delay of up to an hour. `Persistent=true`: a computer that was off makes it up at the next start, and the run waits up to 15 minutes for the database and for `agent-freeduet`. `systemctl list-timers freeduet-backup.timer` shows the next run; `journalctl -u freeduet-backup` shows what a run said. `--remove` turns it off and leaves the backups.

The installers, `start.sh` and `update.sh` do not turn it on.

## A second disk

`--also <folder>` (with `backup.sh`, or with `install-backup.sh` for the daily run) copies each checked backup into `FreeDuet backups` inside that folder, with the same permissions and keep rule. The folder you name must exist. When it is missing, full or cannot keep permissions, the first backup still counts, the run says so and exits 4. `install-backup.sh --also` makes the same checks (all but the room) before it installs. The disk-room check before a backup covers the first place only.

## Restore on an empty machine

You need git, Docker with Compose, curl and bun, and your backup folder.

1. `git clone https://github.com/MarcoDeliaBot/freeduet.git ~/freeduet`
2. `cd ~/freeduet`
3. `git checkout <commit>`, with the `commit=` line of the backup's `record.txt`, or stay on a newer version. `restore.sh` refuses a backup whose commit this folder does not contain, or that had more database migrations than this folder has, before it touches anything. `--from-newer-version` restores it anyway, after a warning; FreeDuet may then not start, or work wrongly, until you update. A folder that is not a full git clone (a downloaded ZIP, or a shallow clone) cannot confirm the commit, so there a backup is refused as possibly newer even when it is older, and `git checkout` cannot be used: compare the versions yourself (the `version=` and `commit=` lines of `record.txt`), then add `--from-newer-version`.
4. `(cd openbot && bun install --frozen-lockfile)`
5. `bash openbot/scripts/restore.sh /path/to/backup-<time>`
6. `bash scripts/start.sh`
7. Sign in again to your subscription accounts, on the Connect page or with `cd openbot && docker compose exec -it agent-freeduet claude`.
8. `bash openbot/scripts/install-backup.sh`, to have daily backups again.

The restore checks the backup first: the sha256 of each file, and `pg_restore --list` in a throwaway container. When that fails, the database and the settings are not touched. It then starts postgres alone, restores the database, the database user's password, `.env`, and the engine settings. Putting the engine settings back builds the `agent-freeduet` image, which needs the network. When the service is not running, the settings are written, or saved before a replace, through a container of that service: it has the service's volumes mounted, the sign-in volume among them, and only the named files are read or written.

## Restore over data

Stop FreeDuet first (`bash scripts/stop.sh`); the restore refuses while the app or the API answers. Over a database that holds any table it refuses unless you pass `--replace` and type `replace`. It then saves what is there as `before-restore-<time>`, and replaces nothing if that fails.

Before you type the word it says this:

```
This replaces, with the backup made <time> (UTC):
  - the database of the Docker project <project>
  - openbot/.env
  - your engine settings and keys: a paid engine you switched off since then, or a key you removed since, comes back
With the database, as it was then:
  - permissions: Full access for a member, a routine or trigger allowed to act with no card, a hand-off permission removed since
  - routines and queued or approved work, which can run again: a routine may send again what it already sent
The record of what paid engines cost is left as it is now; where there is none, the backup's older one is put back.
What is there now is backed up first.
```

Into an empty database it asks for no word, and says this before it writes:

```
The database here is empty. The backup made <time> (UTC) brings back, as they were then:
  - the database and openbot/.env
  - engine settings and keys, where there are none now: a paid engine switched off since, or a key removed since, comes back
With the database, as it was then:
  - permissions: Full access for a member, a routine or trigger allowed to act with no card, a hand-off permission removed since
  - routines and queued or approved work, which can run again: a routine may send again what it already sent
Where there is no record of what paid engines cost, the backup's older one is put back, so the spending limits
count less than was spent.
```

A key you added since the backup, under a provider the backup has no key for, stays.

**The `.env` that was there.** The saved copy of it (in `before-restore-<time>`, or `.env.before-restore-<time>` when the database was empty) does not keep a line with a Claude plan token, so after a restore you may have to sign in again.

If the database is so damaged that it cannot be saved, remove its volume alone (`docker volume rm <project>_postgres-data`, with FreeDuet stopped; the project name is in `record.txt`) and restore into the empty one. Do not use `docker compose down -v`: it removes the other volumes too, sign-ins and members' files among them.

Exit codes of `restore.sh`: 0 restored; 1 refused, database and settings unchanged; 20 stopped part of the way.

## Limits

- The checksums show that a file was damaged or changed by accident. They do not show who wrote a backup: restore only one you made and kept.
- A backup is a moment: what happens after it is lost in a restore. The engine files are read just after the database, not in the same instant.
- A second disk that is not mounted, but whose empty mount folder exists, looks like the disk. Check `--also` with `ls` once.
- The disk-room check covers the first place only; a full second place ends with exit 4.
- A lock left by a run that was killed is cleared when its process number is no longer in use. If another process has that number by then, every run refuses until the folder `openbot/.logs/update.lock` is deleted, and for the daily run only the journal shows it.
- The lock is per checkout. A start of FreeDuet by a service or a watchdog in the middle of a restore is not held back: pause it.
- The daily run is for `.env`, needs systemd, and on WSL 2 runs while Ubuntu runs.
- Windows native and macOS are not covered.

## What comes next

- After a restore, FreeDuet itself pauses routines and switches Full access off until the person turns them on again. Decided by the maintainer on 31 December 2026 (D494, [M1 plan, section 424](../M1_PLAN.md)); it is server work and is not built yet.
- The installers offer the daily backup at install.
- The app shows the last backup and its age.
- The members' files.
- Windows native and macOS.

## Built so far

`openbot/scripts/backup.sh`, `restore.sh`, `install-backup.sh`; tests in `openbot/scripts/backup.test.ts`; the CI job `backup and restore trial`. Not run on a real installation, not on a second disk, and the timer not on a real systemd.
