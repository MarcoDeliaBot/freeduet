# On the maintainer's computer

Moved out of `CLAUDE.md`. Read it before updating or restarting the stack on the maintainer's computer.

- The stack runs in WSL Ubuntu, with Docker inside WSL. A script started through `wsl.exe` that leaves
  processes running must end with `exec sleep infinity`, or WSL stops the distro when the last session
  ends and the stack dies.
- Start such scripts hidden from PowerShell with `Start-Process -WindowStyle Hidden wsl ...`.
- Write multi-line logic into a `.sh` file and run it. Inline regex through PowerShell breaks.
- Right after a file is rewritten on the Windows side, WSL's `/mnt/c` may still serve the old copy. Give each new version of a script you send a new file name (4 December 2026).
- A script piped into bash (`tr -d '\r' < file | bash`) is read from stdin, so a child that reads stdin eats the rest of the script. Copy it to a file first: `tr -d '\r' < file > /tmp/x.sh; bash /tmp/x.sh` (4 December 2026).
- Through Windows PowerShell 5.1, double quotes inside a native command's arguments are dropped: `tr -d "\r"` becomes `tr -d r`, which deletes every letter r. Use single quotes inside a double-quoted PowerShell string (4 December 2026).
- From PowerShell, never give `bash -lc` a command line. On 1 January 2027 a read-only check written that way held a double-quoted pattern with `|` in it: the quotes were dropped (the lesson above), the shell split the pattern at each `|` and ran the pieces as commands, one of them a package install, in the directory PowerShell had started in and not in the repository. Run only a script file, written byte for byte and checked by its SHA-256 before it runs, with `bash -l <file>`, and read its log from PowerShell itself (`Get-Content` on the distro's `\\wsl.localhost\...` path), not through `bash`.
- Two sessions can update this computer in the same hour: on 1 January 2027 one updated it a quarter of an hour before another. Right before an update, read the checkout's commit again and check that no backup or build is running. The update script stops by itself when `origin/main` is not the commit it was written for, or when the tree is not clean.
- A Windows watchdog restarts the stack whenever port 3010 stops answering. Before an update, expect it: stopping the
  stack by hand makes it run its own `start.sh` within a minute, and two starts collide once (container name conflict)
  before one wins. Back up the database first (`pg_dump -Fc` from the postgres container), then update.
- Since 15 December 2026 the Windows logon task ("FreeDuet avvio", `start-main.sh` in the maintainer's setup folder) runs `start.sh` only
  when `freeduet.service` is not enabled; when it is, the task only waits for port 3010 and holds the distro open. Before, both started the
  stack at boot and collided (container name conflict, the service shown as failed). The old script is kept beside it with a dated name.
- The stack runs as a systemd service inside WSL (`freeduet.service`, a `oneshot` unit with `RemainAfterExit`).
  To update, back up the database, pull, run `systemctl restart --no-block freeduet.service` as root, then poll
  port 3010 until it answers. A holder process must still keep the distro alive. The Windows watchdog now checks
  every minute and starts its fallback with a hidden window, because a visible console took the keyboard focus.
  `/tmp` inside WSL is emptied when the distro restarts, so a script that must survive lives in a persistent
  folder. Inline SQL with `||` through PowerShell breaks: write it in a `.sh` file.
- Seen on one installation on 16 November 2026: the shared documents folder, mounted at `/workspace/documenti`, is a read-only 9p mount of a Windows drive, so a member never writes there.
  It writes in its own `/workspace` volume (`openbot/supervisor/src/docker.ts:462`) and hands a file to the person with `offer_file`, so `user.*` extended attributes matter only inside that volume.
- Before an update, check the person's engines file against the incoming code first: `git archive origin/main openbot/agent-freeduet/freeduet`
  and `load_engines` in the agent image. Stop when it is refused (30 November 2026: a stricter engine check took the stack down for 8
  minutes; since D278 the free-model guards lock an entry instead of refusing the file, but every other problem still does).
- WSL is limited to 48 GB of memory since 18 December 2026 (`memory=48GB` under `[wsl2]` in the maintainer's `.wslconfig`, the old file kept
  beside it with a dated name). The night before, Windows ran out of memory while WSL held about 53 GB and other local AI work on the same PC
  held about 43 GB: Windows restarted WSL at 03:55, the stack came back by itself, and the nightly eval stopped at case 151 of 199. WSL keeps its
  page cache, and `autoMemoryReclaim` (on by default) acts only when WSL is idle, which it never is while the stack runs. A change to
  `.wslconfig` needs `wsl --shutdown`: the stack is down about two minutes and the watchdog starts it again. If the limit is not enough, the next
  step is to move the nightly eval later in the night.
- A process started with `nohup` inside a `wsl.exe` command dies when that command ends (the Android emulator, 18 December 2026). Start a
  long-running process with `systemd-run`, as the nightly eval is started, or end the script with `exec sleep infinity`.
- Two listeners can take `198.19.255.1:11435` at WSL boot: the eval stack's `ollama-bridge` (host network, restarted by Docker) and the
  maintainer's own relay service. Whichever starts first holds the port; the other stays idle or retries. Both send Ollama its own Host
  (D390), so either serves members and the eval grader. Check which one answers with `ss -ltnp | grep 11435`.
- Before restarting after a pull, run `bun install --frozen-lockfile` in `openbot/`: the server and the worker run outside Docker, so a
  new package is not installed by rebuilding the images (30 December 2026: the server did not start, two packages were missing).
