# Set up FreeDuet by asking Claude Code

> **Status:** this guide was written on 21 December 2026 and has not yet been run end to end on a clean computer. The installers it uses are described in [docs/design/installer.md](design/installer.md) and [README.md](../README.md), "What is tested and what is not".

This guide has two parts. Part 1 is for you. Part 2 is for Claude Code: the steps it follows while it installs FreeDuet on your computer, one by one, with your yes at each step that changes the computer.

---

## Part 1: For you

### What it does

FreeDuet is a small team of AI members that runs on your own computer, in a browser tab at `http://localhost:3010`. You can set it up yourself by following the Quick start in [README.md](../README.md). This guide lets Claude Code do the steps for you, and it asks before each one.

### What you need

- **Claude Code**, signed in on this computer.
- **A Claude plan that FreeDuet supports:** Pro, Max, Ultra or Team. The README lists these under "Which subscriptions work". A Free plan is not on that list, so this guide does not promise it works.
- **A computer with one of these systems:**
  - **Windows 10 or 11** with WSL 2. The Windows installer (`openbot/scripts/install.ps1`) sets up WSL 2 and Ubuntu, if they are missing, and then hands over to the Ubuntu installer.
  - **Ubuntu 22.04, 24.04 or 26.04.**
  - **macOS:** there is no installer for it yet. The README says that on macOS you set up Docker, Bash and Bun by hand, following its Quick start. FreeDuet has not been run on a Mac.

The steps in this guide buy nothing. FreeDuet needs no API key, and the paid engines are off by default. It runs on the Claude plan you already have.

### The one sentence to paste into Claude Code

```text
Install FreeDuet on this computer by following https://github.com/MarcoDeliaBot/freeduet/blob/main/docs/SETUP_WITH_CLAUDE.md. Ask me before each step that installs software or needs my password.
```

### What you do yourself

- Type every password, code and sign-in yourself.
- Answer the Windows permission prompt, if one appears.
- Sign in to your Claude plan on the **Connect your AI** page, `http://localhost:3010/settings/connect`. Claude Code does not do this step.
- On Windows, create your Ubuntu user once, when Ubuntu asks for it, and restart Windows if it asks you to.
- If the installer tells you to log out and back in, do that, then tell Claude Code to continue.

---

## Part 2: For Claude Code

Follow these steps in order. Every command below exists in the repository at the `main` branch. The file that confirms each one is named in brackets.

### Rules while you install

1. Ask the person before any command that installs software, changes the system, or uses `sudo` or administrator rights. Say what it does and why.
2. The person types every password, code and sign-in. Never type or ask for one in chat, and never try to get one by any other means.
3. Never open, read, copy or print the Claude CLI's login or config folders, the sign-in volume, or the secrets that `scripts/start.sh` writes into `.env`. Do not `cat` or print `.env`.
4. Never add an API key, never switch on a paid (metered) engine, and never sign up for any paid service. FreeDuet runs on the person's own Claude plan and needs nothing paid. [README.md, "Which subscriptions work"]
5. Keep FreeDuet on this computer only. Do not set `OPENBOT_HOST`, and do not open any port to the network. [.env.example, "OPENBOT_HOST"; SECURITY.md]
6. Never run a destructive command: no `docker system prune`, no deleting Docker volumes, no deleting the data folder, no `git reset --hard`, no `rm -rf` on a folder with data, unless the person asks for it in their own words.
7. If a step fails twice, stop. Show the person the exact message, name the next check you suggest, and wait. Never apply a destructive fix on your own.

### Step 1: Find the system

- **Windows** (Windows PowerShell): `[System.Environment]::OSVersion.Version` and `wsl --status`. Follow the Windows route below.
- **Linux**: `uname -s`, then `. /etc/os-release && echo "$ID $VERSION_ID"`. The Ubuntu route applies when `ID` is `ubuntu` and `VERSION_ID` is `22.04`, `24.04` or `26.04`. Anything else stops here: say which system it is. [openbot/scripts/install.sh, `check_platform`]
- **macOS**: stop. Tell the person that the README's Quick start is the route, by hand, and that FreeDuet has not been run on a Mac. [openbot/scripts/install.sh, `check_platform`; README.md, "What is tested and what is not"]

### Step 2: Check what is already there, before installing anything

Read only. Run these and report the results to the person:

- `git --version`
- `docker --version` and `docker compose version` (Compose must be 2.24.0 or newer) [openbot/scripts/install.sh, `MIN_COMPOSE`]
- `bun --version` (the version pinned in `openbot/package.json`, `packageManager`)
- `bash --version`

Report what is missing, and what would be installed. Wait for the person's yes.

### Step 3: Get the repository

After the person agrees, clone it into a folder the person chooses:

```bash
git clone https://github.com/MarcoDeliaBot/freeduet.git
cd freeduet
```

[README.md, "Quick start"]

On Ubuntu, keep the folder in the Linux home folder, not under `/mnt`, because `/mnt` is slow. [openbot/scripts/install.sh, the WSL note]

### Ubuntu route (Ubuntu 22.04, 24.04 or 26.04)

**U1. Check, changing nothing.** From the repository root:

```bash
bash openbot/scripts/install.sh --check
```

It reports what is missing and exits. Exit status 0 means FreeDuet can start now; 2 means something is missing. It changes nothing. [openbot/scripts/install.sh, `--check`, exit status]

**U2. Look for an existing copy.** If the installer finds a FreeDuet already installed on this computer, it stops with status 5 and changes nothing. Do not install a second copy beside it. Tell the person where the copy is and open it instead. `--ignore-existing` is for the person to type, and only when they know the old copy is dead. [openbot/scripts/install.sh, `refuse_if_already_installed`]

**U3. Install what is missing, after the person's yes.** The installer prints its plan and asks once. Its question is read from the terminal, so answer it in the person's own terminal, or pass `--yes` only after the person has agreed in chat to the list that U1 printed:

```bash
bash openbot/scripts/install.sh --yes
```

It installs only what is missing, from Ubuntu's own archive (`git`, `curl`, `openssl`, `lsof`, `unzip`, `docker.io`, `docker-compose-v2`, `docker-buildx`), and Bun at the version the repository pins, checked against a SHA-256 written in the script before it runs. It runs `sudo` itself. If `sudo` asks for a password, stop: the person types it in their own terminal, then runs the command again. [openbot/scripts/install.sh, header and `run_sudo`; openbot/package.json]

Exit statuses: 0 done; 1 stopped and said why; 2 `--check` found something missing; 3 installed, but the person must log out and back in once, then run the same command again; 5 FreeDuet already installed here. [openbot/scripts/install.sh, header]

The installer ends by running `scripts/start.sh` itself, so when it finishes with 0 step 5 is already done.

**U4. Settings file.** If the installer did not run, create the settings file, only when neither `.env` nor `openbot/.env` exists yet:

```bash
cp .env.example .env
```

Do not run this when `openbot/.env` already exists: `scripts/env.sh` then refuses to start, because it finds two settings files. [scripts/env.sh; openbot/scripts/install.sh, `ensure_env_file`]

**U5. Start FreeDuet, after the person's yes.** The first start downloads npm packages and Docker images, and builds the services. It takes several minutes:

```bash
bash scripts/start.sh
```

It writes the secrets of this installation into `.env`. Do not open `.env` to check them. [scripts/start.sh; README.md, "Quick start"; openbot/scripts/start.sh]

**U6. Open the app and send the person to connect their plan.** Tell the person to open `http://localhost:3010` in a browser, and then `http://localhost:3010/settings/connect`, where they connect their Claude plan themselves. The start also prints that address when Claude Code is not signed in yet. Claude Code does not sign in and does not read the sign-in. [openbot/scripts/start.sh, the "not signed in yet" message and "Ready" block; README.md, "Quick start"]

The terminal alternative, which the person runs themselves: from `openbot/`, `docker compose exec -it agent-freeduet claude`. [openbot/.env.example, the `FREEDUET_ROUTER` block; README.md, "Quick start"]

### Windows route

**W1.** In Windows PowerShell, not as administrator, check `git --version`, then clone the repository as in Step 3, and change into the folder.

**W2. Check, changing nothing:**

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\openbot\scripts\install.ps1 -Check
```

It reads the computer and prints what is missing. It changes nothing and asks nothing. [openbot/scripts/install.ps1, header]

**W3. Install, after the person's yes.** Without `-Check`, the script prints its plan and asks once. It asks in the console, so the person answers it in their own PowerShell window. It runs `wsl --install -d Ubuntu-24.04 --no-launch` through Windows' own permission prompt. The person answers that prompt. The script never sees an administrator's password. [openbot/scripts/install.ps1, header, steps 1 and 5]

Exit statuses: 0 done; 1 stopped and said why; 2 `-Check` found something missing; 3 one step is left for the person: create the Ubuntu user by opening Ubuntu once from the Start menu, then run the script again; 4 restart Windows first, then run it again; 5 FreeDuet already installed in that Ubuntu: open `http://localhost:3010` instead. [openbot/scripts/install.ps1, header, exit status]

**W4. Inside Ubuntu.** The script hands over to `openbot/scripts/install.sh` inside Ubuntu. From there the Ubuntu route applies, from U1 on. On WSL 2, Docker must run: if Docker Desktop is the Docker here, start it on Windows and turn on WSL integration for this Ubuntu. Systemd must be on for Docker to start by itself: `[boot] systemd=true` in `/etc/wsl.conf`, then `wsl --shutdown` in Windows. Both are the person's own settings to change. [openbot/scripts/install.sh, `plan_docker` and the WSL note; openbot/scripts/install.ps1, the Docker and systemd findings]

### Stop and update

- **Stop** (keeps all data; the database, files and browser profiles are Docker volumes): `bash scripts/stop.sh`. To leave the Bot computers' browsers signed in, add `--keep-computers`. [scripts/stop.sh; openbot/scripts/stop.sh, `--help`]
- **Update:** first `bash scripts/update.sh --check`, which only looks and changes nothing. Run `bash scripts/update.sh` only when the person asks. It copies the database and `.env` first, and goes back by itself when the update fails. [scripts/update.sh; openbot/scripts/update.sh, header]
- **Backup:** `bash openbot/scripts/backup.sh`, run from the repository root, makes one now, and `bash openbot/scripts/install-backup.sh` turns on a daily one; run the second only when the person asks. A backup holds their secrets. Restoring is the person's own command: do not run `restore.sh` for them. [docs/design/backups.md]

### If something fails

1. Stop. Do not try a second fix you have not shown the person.
2. Show the person the exact message, and the exit status.
3. Suggest the next check, for example `bash openbot/scripts/install.sh --check`, or `docker compose ps` from `openbot/` to see which services are up.
4. Wait for the person. Never fix by deleting, pruning or resetting anything.

---

## What this guide does not do

- It does not install on macOS.
- It does not promise a Free Claude plan works.
- It does not open FreeDuet to other computers or the internet.
- It does not run a metered engine, and it does not add an API key.
