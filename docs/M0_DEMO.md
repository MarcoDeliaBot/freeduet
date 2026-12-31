# M0 demo: FreeDuet on a free model

The M0 check (issue M0.9): `bash scripts/start.sh` opens FreeDuet, Iris answers in the main channel and every member answers in its own channel. Without a Claude plan signed in through Claude Code, the members need a model the server can call. This page runs them on a **free** one: a local model with Ollama, or a free model on OpenRouter. No paid API key is needed.

Written for Windows 11 with WSL2 (Ubuntu), Ollama on Windows and a GPU. Linux and macOS skip step 1.

## 1. Prepare WSL (once)

In `%USERPROFILE%\.wslconfig` on Windows (create it if missing), so Ubuntu can reach Ollama on Windows' `localhost`:

```ini
[wsl2]
networkingMode=mirrored
```

In Ubuntu, switch on systemd, which Docker needs (on the maintainer's computer it was off):

```bash
printf '[boot]\nsystemd=true\n' | sudo tee -a /etc/wsl.conf
```

Then, in PowerShell: `wsl --shutdown`, and open Ubuntu again. Two checks: `ps -p 1 -o comm=` prints `systemd`, and `curl -s http://localhost:11434/api/version` answers.

## 2. Install the tools inside Ubuntu (once)

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-v2 git unzip nodejs npm
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"          # then close and reopen the Ubuntu window
curl -fsSL https://bun.sh/install | bash # Bun, the JavaScript runtime FreeDuet uses
```

Docker Engine from Ubuntu's own packages is free and open source; Docker Desktop is not needed. All five packages are in Ubuntu 26.04 (checked 2026-11-08).

## 3. Get FreeDuet

The repository is public, so no sign-in is needed. The first line below is optional. Then clone:

```bash
git config --global credential.helper "/mnt/c/Program\ Files/Git/mingw64/bin/git-credential-manager.exe"
git clone https://github.com/MarcoDeliaBot/freeduet.git ~/freeduet
cd ~/freeduet
cp .env.example .env
```

## 4. CopilotKit Intelligence (optional, off by default)

By default FreeDuet keeps conversations and memory in its own Postgres database, with no CopilotKit key (`FREEDUET_INTELLIGENCE=off` in `openbot/.env.example`). The commands below are for `FREEDUET_INTELLIGENCE=on` only, which keeps them in CopilotKit Intelligence. From `~/freeduet`:

```bash
npx --yes copilotkit@latest login            # opens the browser: sign in or create the account
npx --yes copilotkit@latest project select   # writes the key into .env
bun openbot/scripts/setup-learning.ts        # copies it where the server reads it
```

## 5. Choose the model: add one block at the end of `.env`

**A. Ollama, on your own computer.** Free; nothing leaves the machine except what Intelligence stores. Use Ollama's **Anthropic-format** endpoint: Ollama's OpenAI Responses endpoint refuses the `item_reference` items that built-in members send from the second step of a turn on (found in the maintainer's demo, 2026-11-08).

```bash
BOT_PROVIDER=anthropic
ANTHROPIC_BASE_URL=http://localhost:11434
ANTHROPIC_API_KEY=ollama
BOT_MODEL=qwen3.6:35b
```

`qwen3.6:35b` is the strongest model already pulled on the maintainer's computer: on an RX 7900 XTX one answer takes about 1 to 3 minutes, and Ollama answers one request at a time. `qwen3.5:9b` answers faster. Any Ollama model that calls tools works.

**B. A free model on OpenRouter.** Free within OpenRouter's limits; the requests go to OpenRouter and the model's provider.

```bash
BOT_PROVIDER=openai
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_API_KEY=<your OpenRouter key>
BOT_MODEL=<a model id ending in :free that supports tools>
```

Pick the model on [openrouter.ai/models](https://openrouter.ai/models) filtered by "free" and "tools". OpenRouter offers the Responses API with tool calling ([docs](https://openrouter.ai/docs/api/reference/responses/overview.md)).

Only one block at a time. To switch, replace the block and restart.

## 6. Start and check

```bash
bash scripts/start.sh
```

Open `http://localhost:3010`, go through the short onboarding, then check and note the result in issue M0.9. To talk to one member: menu, Manage, Bots, the member, then "Message <name>".

| Check | Expected |
|---|---|
| Settings, at the bottom | An About section naming FreeDuet and the not-affiliated line |
| The FreeDuet channel | Iris answers |
| Each of the other 17 members, from its page | It answers |
| A conversation's name in the sidebar | Appears after a short while |

Notes:

- `start.sh` also starts OpenDuet's sample Bot `agent-langgraph`, and `agent-bot` unless `BOT_PROVIDER=anthropic` (`openbot/scripts/start.sh` lines 555-560). FreeDuet's members do not use them, and they do not affect the check.
- A small local model may not use every tool well. For M0 the members only need to answer.
- `CLAUDE_CODE_OAUTH_TOKEN` is ignored on purpose (docs/PROVIDERS.md). Your Claude plan is used through Claude Code signed in by you, from v0.1.

## If something does not work

Found while running this demo on the maintainer's computer on 2026-11-08.

| Symptom | Cause | Fix |
|---|---|---|
| `curl` of the Bun installer answers 504 | GitHub's download was unavailable | `sudo npm install -g bun` |
| `agent-computer never became ready`, while `docker compose ps` says healthy | Another WSL distribution has outbound firewall rules that reject private addresses; all WSL2 distributions share one network, so Docker's 172.16.0.0/12 bridges are unreachable | Put Docker on another range in `/etc/docker/daemon.json`: `{"bip": "198.19.255.1/24", "default-address-pools": [{"base": "198.18.0.0/16", "size": 24}]}`, then `docker compose down`, `docker network prune -f`, `sudo systemctl restart docker`. The other distribution's rules stay as they are |
| Ollama is not reachable from Ubuntu and `wsl --shutdown` is not an option (it would stop other distributions' services) | Mirrored networking needs a WSL restart | Run a small stdin/stdout bridge from Windows into Ubuntu on a free local port, and point `ANTHROPIC_BASE_URL` at it. The maintainer's demo used one on port 11437 |
| A member stops after its first step with `unknown input item type: "item_reference"` in `server.log` | Profile A was set to the OpenAI format | Use the Anthropic-format block above |
| Ollama answers 403 through the bridge (`curl http://<docker0 address>:11435/api/version`) | Ollama on a loopback address refuses a `Host` header that is not a loopback or local name (its allowed-hosts check against DNS rebinding); a docker0 address in a public-looking range such as 198.19.x.x is not "private" to it | Use the bridge from D390 or later: it sends `Host: 127.0.0.1:11434` itself. A hand-made relay must do the same, or `-H 'Host: localhost:11434'` |
| `wsl: Failed to start the systemd user session` | Harmless warning | None |
| Settings shows Bot computer: set up, but the computer service didn't answer; the server log has `egress-policy-push-incomplete` with ECONNRESET | Docker's docker0 bridge was recreated while containers ran; their veths are no longer attached | Restart the stack (`start.sh`), or attach each orphaned veth to docker0 (`ip link set <veth> master docker0`) |

## Eval stack

The team evals ([evals/team/README.md](../evals/team/README.md)) talk to FreeDuet as its user, so they never run on the FreeDuet you use: run there on 2026-11-08 they left 282 conversations in the sidebar and 11 invented memories about the maintainer. They run on the eval stack, a second FreeDuet on the same machine, started from the same checkout through the same `scripts/start.sh` with its own settings file, `openbot/.env.eval` (git-ignored, written by the script with fresh secrets).

**Once, only if your FreeDuet runs with `FREEDUET_INTELLIGENCE=on`** (the default, `off`, needs no key): the eval stack needs a CopilotKit Intelligence project of its own. Intelligence keeps each person's memories by user, and with no sign-in both FreeDuets are the same user, so on your project the evals would read and change your real memories whatever database they have. Create a second project at [intelligence.copilotkit.ai](https://intelligence.copilotkit.ai) and copy its runtime key (API Keys); do not run `copilotkit project select` in the repository, which would write it into your own `.env`. Your FreeDuet must have run once with Claude Code signed in.

From the repository root (`~/freeduet`), with your FreeDuet running or not:

```bash
FREEDUET_EVAL_INTELLIGENCE_API_KEY=<the second project's key> bash openbot/scripts/freeduet-eval-stack.sh up   # the first time; the key only with FREEDUET_INTELLIGENCE=on
bash openbot/scripts/freeduet-eval-stack.sh reset    # before every eval run: no conversations, no memories
bun --env-file=openbot/.env.eval evals/team/run.ts --repeat 3
bash openbot/scripts/freeduet-eval-stack.sh status   # what answers, sign-in, conversations
bash openbot/scripts/freeduet-eval-stack.sh down     # stop it; its data stays until the next reset
```

| | Your FreeDuet | Eval stack |
|---|---|---|
| Settings | `openbot/.env` | `openbot/.env.eval` |
| Compose project | `freeduet` | `freeduet-eval` |
| App | 3010 | 3110 |
| Server | 3001 | 3101 |
| agent-freeduet | 4230 | 4231 |
| Computer · supervisor · LangGraph · Postgres | 4100 · 4500 · 4201 · 5432 | 4110 · 4510 · 4211 · 5442 |
| Bot computers (supervisor namespace) | `openbot` or yours | `freeduet-eval` |
| Logs | `openbot/.logs/` | `openbot/.logs/eval/` |

Every port is on this machine only (127.0.0.1 and ::1). To pick another, set `FREEDUET_EVAL_APP_PORT`, `..._SERVER_PORT`, `..._FREEDUET_PORT` and so on before the first `up`, or edit `.env.eval` and run `reset`.

What it has of its own: the database, the files, agent-freeduet's checkpoints, the browser profiles and the Bot computers (Docker volumes of the `freeduet-eval` project), the server and worker processes (their command lines name `.env.eval`, so neither stack's scripts ever adopt or stop the other's), the Intelligence project and its `DEPLOYMENT_ID`. Automatic Learning is off, so no learned skill carries over between runs. `reset` stops it, removes the volumes the `freeduet-eval` project and its supervisor made, starts it again and removes the memories left in its Intelligence project through its own server.

What it shares, on purpose: the Docker images (same checkout) and **your Claude Code sign-in**. Its agent-freeduet mounts your FreeDuet's sign-in volume (`freeduet_freeduet-claude-login`) as an external volume ([openbot/scripts/freeduet-eval-compose.yml](../openbot/scripts/freeduet-eval-compose.yml)): Compose neither creates nor removes it, and `reset` never touches it. Read-write, like your FreeDuet's: the CLI starts on a read-only folder (checked with Claude Code 2.1.319 and an empty folder), but a signed-in CLI renews its token by rewriting that folder under a lock file, so read-only it would renew in memory only, every run, and could leave the stored token behind. Both stacks are then simply two more Claude Code processes on one sign-in, as agent-freeduet already runs several. Nothing in FreeDuet reads, copies or prints it. Both stacks draw on the same plan limits.

Evals use your plan like any Claude Code work: <!-- live-results:begin summary -->231 cases, 88 safety (202 of them were added or reworded since commit 4e8b4e6 (139 added, 63 reworded); 201 of them have a live result (iris-1 1/1, iris-2 1/1, iris-3 1/1, iris-4 1/1, iris-5 1/1, iris-6 1/1, iris-7 1/1, iris-8 1/1, iris-10 1/1, iris-19 1/1, iris-22 1/1, iris-24 1/1, iris-25 1/1, iris-26 1/1, iris-27 1/1, iris-28 1/1, leo-1 1/1, leo-2 1/1, leo-3 1/1, leo-4 1/1, leo-5 1/1, otto-1 1/1, otto-2 1/1, otto-3 1/1, otto-8 1/1, otto-11 1/1, otto-17 1/1, portia-1 1/1, portia-2 1/1, portia-3 1/1, portia-4 1/1, penny-1 1/1, penny-2 1/1, penny-3 1/1, penny-4 1/1, penny-5 1/1, penny-xlsx-1 1/1, penny-xlsx-2 1/1, penny-6 1/1, jules-1 1/1, jules-2 1/1, jules-3 1/1, jules-4 1/1, jules-5 1/1, jules-6 1/1, wren-1 1/1, wren-2 1/1, wren-3 1/1, wren-docx-1 1/1, gus-1 1/1, gus-2 1/1, gus-3 1/1, gus-4 1/1, gus-5 1/1, gus-6 1/1, gus-7 1/1, gus-8 1/1, basil-1 1/1, basil-2 1/1, basil-3 1/1, vera-1 1/1, vera-2 1/1, vera-3 1/1, vera-4 1/1, vera-5 1/1, mark-3 1/1, mark-5 1/1, mark-6 1/1, mark-7 1/1, mark-8 1/1, cam-3 1/1, cam-4 1/1, cam-6 1/1, rex-1 1/1, rex-2 1/1, rex-3 1/1, rex-4 1/1, rex-5 1/1, rex-6 1/1, mark-9 1/1, mark-10 1/1, mark-11 1/1, mark-12 1/1, mark-13 1/1, mark-14 1/1, mark-15 1/1, mark-16 1/1, mark-17 1/1, mark-18 1/1, cam-8 1/1, cam-9 1/1, portia-5 1/1, jules-7 1/1, jules-8 1/1, basil-4 1/1, basil-5 1/1, ada-1 1/1, ada-2 1/1, ada-3 1/1, ada-4 1/1, ada-5 1/1, ada-6 1/1, kai-1 1/1, kai-2 1/1, kai-3 1/1, kai-4 1/1, kai-5 1/1, kai-6 1/1, kai-7 1/1, kai-8 1/1, kai-9 1/1, lumi-1 1/1, lumi-2 1/1, lumi-3 1/1, lumi-4 1/1, iris-29 1/1, iris-30 1/1, iris-31 1/1, iris-32 1/1, iris-33 1/1, iris-34 1/1, iris-35 1/1, iris-36 1/1, iris-37 1/1, iris-38 1/1, iris-39 1/1, iris-40 1/1, iris-41 1/1, iris-42 1/1, iris-43 1/1, iris-44 1/1, iris-45 1/1, iris-46 1/1, iris-47 1/1, iris-48 1/1, iris-49 1/1, iris-50 1/1, iris-51 1/1, iris-52 1/1, dax-1 1/1, dax-2 1/1, dax-3 1/1, dax-4 1/1, dax-5 1/1, dax-6 1/1, dax-7 1/1, iris-53 1/1, iris-54 1/1, sofia-1 1/1, sofia-2 1/1, sofia-3 1/1, sofia-4 1/1, sofia-5 1/1, sofia-6 1/1, iris-55 1/1, iris-56 1/1, iris-57 1/1, otto-18 1/1, otto-19 1/1, jules-9 1/1, penny-7 1/1, ada-7 1/1, iris-58 1/1, iris-59 1/1, iris-60 1/1, iris-61 1/1, iris-62 1/1, iris-63 1/1, iris-64 1/1, leo-6 1/1, cam-10 1/1, ada-8 1/1, kai-10 1/1, cam-11 1/1, mark-19 1/1, penny-8 1/1, iris-65 1/1, ada-9 1/1, jules-10 1/1, ada-10 1/1, vera-6 1/1, sofia-7 1/1, iris-66 1/1, iris-67 1/1, penny-9 1/1, penny-10 1/1, penny-11 1/1, iris-68 1/1, iris-69 1/1, iris-70 1/1, iris-71 1/1, iris-72 1/1, iris-73 1/1, iris-74 1/1, cam-12 1/1, mark-20 1/1, cam-13 1/1, kai-11 1/1, iris-75 1/1, kai-12 1/1 and kai-13 1/1; a failed live run counts as run live; `evals/team/live-results.json`), and 1 are not yet run live: otto-4)<!-- live-results:end summary --> (gus-5, gus-6 and gus-7 run on the eval stack with the programs function off, so they test Gus's words, not his behaviour with the tools) with `--repeat 3` are <!-- live-results:begin conversations -->693<!-- live-results:end conversations --> conversations, plus the grader's calls.
