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
| `env.copy` | `openbot/.env`, byte for byte. One exception: a line that holds a Claude plan token is left out. |
| `role-password.sql` | The database user's password as its stored hash, as the update keeps it. |
| `engines/engines.yaml` | The engine order and choices written by the Engines page. |
| `engines/engine-ledger.json` | What paid engines have cost, which the spending limits are counted from. |
| `engines/keys/<provider>` | The API keys typed on the Engines page, one file per provider: `ollama`, `llamacpp`, `lmstudio`, `freellmapi`, `groq`, `cerebras`, `google`, `kilo`, `anonrouter`, `zai`, `mistral`, `openrouter`, `cloudflare`, `anthropic-api`, `kimi-api`, `mistral-api`, `xai`, `openai-api`, `zai-paid`, `google-paid`. |
| `record.txt` | Time, version and commit, the size and sha256 of each file above that is there. |

The engine files are read from `/data` in the `agent-freeduet` service, by name. A link in the place of one of them is not followed, and a key file that holds a Claude plan token is not copied.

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

`~/.freeduet/backups/backup-<UTC time>/`, outside the checkout. Folders are mode 700, files 600. **A backup holds your secrets** (`.env`, the engine keys, the database) and is not encrypted. A folder on a disk that does not keep file permissions is refused. On WSL 2 a Windows drive (`/mnt/d`) keeps them only when it is mounted with the `metadata` option.

## When a backup counts

It is written into a hidden folder first. Its sha256 sums are checked and `pg_restore --list` must read the dump; then the folder gets its name. Older backups are deleted after that. A run that fails deletes no older backup and exits 1.

A backup does not run while an update or a restore holds the update lock, or when the postgres container Compose finds belongs to another checkout, or when the disk has too little room.

## The keep rule

The newest 7 (`--keep <n>`). Only folders named `backup-<time>` that carry the script's marker file for this checkout, settings file and computer are deleted; a link is left alone. When the newer backups have no engine settings because they could not be read, the newest one that has them is kept too. The `before-restore-<time>` folders that a restore makes are not deleted by this rule: delete them yourself.

## The daily run

`bash openbot/scripts/install-backup.sh` writes `freeduet-backup.service` and `freeduet-backup.timer` in `/etc/systemd/system` (the scope `install-service.sh` uses), shows the `sudo` commands and asks. The job runs as you, once a day, with a random delay of up to an hour. `Persistent=true`: a computer that was off makes it up at the next start, and the run waits up to 15 minutes for the database. `systemctl list-timers freeduet-backup.timer` shows the next run; `journalctl -u freeduet-backup` shows what a run said. `--remove` turns it off and leaves the backups.

The installers, `start.sh` and `update.sh` do not turn it on.

## A second disk

`--also <folder>` (with `backup.sh`, or with `install-backup.sh` for the daily run) copies each checked backup into `FreeDuet backups` inside that folder, with the same permissions and keep rule. The folder you name must exist. When it is missing, full or cannot keep permissions, the first backup still counts, the run says so and exits 4.

## Restore on an empty machine

You need git, Docker with Compose, curl and bun, and your backup folder.

1. `git clone https://github.com/MarcoDeliaBot/freeduet.git ~/freeduet`
2. `cd ~/freeduet`
3. `git checkout <commit>`, with the `commit=` line of the backup's `record.txt`, or stay on a newer version. An older version than the backup's is not supported.
4. `(cd openbot && bun install --frozen-lockfile)`
5. `bash openbot/scripts/restore.sh /path/to/backup-<time>`
6. `bash scripts/start.sh`
7. Sign in again to your subscription accounts, on the Connect page or with `cd openbot && docker compose exec -it agent-freeduet claude`.
8. `bash openbot/scripts/install-backup.sh`, to have daily backups again.

The restore checks the backup first: the sha256 of each file, and `pg_restore --list` in a throwaway container. When that fails, the database and the settings are not touched. It then starts postgres alone, restores the database, the database user's password, `.env`, and the engine settings. Putting the engine settings back builds the `agent-freeduet` image, which needs the network. When the service is not running, the settings are written, or saved before a replace, through a container of that service: it has the service's volumes mounted, the sign-in volume among them, and only the named files are read or written.

## Restore over data

Stop FreeDuet first (`bash scripts/stop.sh`); the restore refuses while the app or the API answers. Over a database that holds any table it refuses unless you pass `--replace` and type `replace`. It then saves what is there as `before-restore-<time>`, and replaces nothing if that fails. The spend record that is there is left as it is.

Read before you replace: the database goes back whole. Permissions and settings you changed since the backup are as they were then, including ones you have since turned off. Routines and queued work are as they were then, so something already done since may run again. Look at them after the first start.

If the database is so damaged that it cannot be saved, remove its volume alone (`docker volume rm <project>_postgres-data`, with FreeDuet stopped; the project name is in `record.txt`) and restore into the empty one. Do not use `docker compose down -v`: it removes the other volumes too, sign-ins and members' files among them.

Exit codes of `restore.sh`: 0 restored; 1 refused, database and settings unchanged; 20 stopped part of the way.

## Limits

- The checksums show that a file was damaged or changed by accident. They do not show who wrote a backup: restore only one you made and kept.
- A backup is a moment: what happens after it is lost in a restore. The engine files are read just after the database, not in the same instant.
- A second disk that is not mounted, but whose empty mount folder exists, looks like the disk. Check `--also` with `ls` once.
- The lock is per checkout. A start of FreeDuet by a service or a watchdog in the middle of a restore is not held back: pause it.
- The daily run is for `.env`, needs systemd, and on WSL 2 runs while Ubuntu runs.
- Windows native and macOS are not covered.

## What comes next

- The installers offer the daily backup at install.
- The app shows the last backup and its age.
- The members' files.
- Windows native and macOS.

## Built so far

`openbot/scripts/backup.sh`, `restore.sh`, `install-backup.sh`; tests in `openbot/scripts/backup.test.ts`; the CI job `backup and restore trial`. Not run on a real installation, not on a second disk, and the timer not on a real systemd.
