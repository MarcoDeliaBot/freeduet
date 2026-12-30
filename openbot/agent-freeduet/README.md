# agent-freeduet: the team on your own login

One AG-UI service (port 4230) that runs every FreeDuet team member on the person's own Claude Code
login, plus the OpenBot server's own short model calls. Design and decisions: [docs/M1_PLAN.md](../../docs/M1_PLAN.md)
and [docs/ARCHITECTURE.md §3](../../docs/ARCHITECTURE.md).

## What it does (M1)

1. OpenBot posts a member's turn to `POST /` (AG-UI over SSE) with `x-openbot-agent-token`. The
   member is the one `forwardedProps.openbotBotId` names (a run without it is refused); its prompt
   comes from the tenant package's `agents.yaml`, and its standing role is read wherever OpenBot put
   it. Another Bot's standing role is quoted as context, never followed.
2. Each turn is a fresh, stateless `claude -p` with no built-in tools and one MCP server, `freeduet`,
   that lists exactly the tools OpenBot offered. A tool call ends the segment: OpenBot runs it under
   its own approval gate and posts again with the result. A call the CLI itself refused ("No such
   tool available") for a tool that was offered is handed over the same way, and the log line says
   how the model called it and what the CLI's init event reported. Tools named in `openbotDeploymentTools`
   (`ask_person`; also `message_bot` on a server without FreeDuet's in-band hand-offs) go through
   OpenBot's callback route and their answer goes straight back to the CLI. A hand-off the callback
   refuses because the person has to approve it ends the turn with a question to the person.
3. After every segment the member's work report becomes a checkpoint and one line in the team log.
   Iris also gets four tools of this service (team log and lessons); lessons the person approved are
   added to that member's prompt on every run, and so are, only with "apply alone" switched on (off by
   default, `freeduet/apply_alone.py`, D435), the ones applied by the server's rule, under their own heading, and only
   in a run somebody watches. Every route but `/health` asks for the server's key, `FREEDUET_LEARNING_KEY`: in the `x-freeduet-learning-key` header besides the agent token, and as `x-api-key` on `/v1/messages` (D442).
4. `POST /v1/messages` answers the server's own text-only calls, with `x-api-key ==
   FREEDUET_LEARNING_KEY` (D442; `FREEDUET_LOCAL_KEY` is refused): auto-review on Claude Code only; titles, routing, tool selection, triage and
   voice summaries on free assistants first, then Claude Code. Nothing metered runs in M1.

## Files

| Path | Purpose |
|---|---|
| `freeduet/app.py` | Routes (`POST /`, `GET /engines`, `GET /health`), the token check, and the call site that records each segment |
| `freeduet/agui.py`, `members.py`, `transcript.py` | RunAgentInput parsing and SSE; the member by id; the conversation rendered for the CLI |
| `freeduet/segment.py`, `claude_cli.py`, `stream_json.py`, `engine_errors.py` | One segment: start the locked-down CLI, read its stream, end on a tool call |
| `freeduet/engine_adapter.py`, `claude_engine.py` | The engine seam: the interface a segment drives, and Claude Code behind it (process, stream, failures, environment, and its `probe()`: `claude --version` and `claude auth status`, never a model call) |
| `freeduet/engine_router.py`, `engine_notices.py` | The engine chain in the member path: with more than one engine in a member's chain (or a pin) a segment moves to the next engine on a limit, a sign-in problem or a silence, with one short notice in English or Italian; modes, pin, loop guard of 2 switches. With one engine nothing changes |
| `freeduet/engine_state.py`, `engine_breaker.py`, `failure_classifier.py` | What the service knows about its engines. Each member turn is recorded in the engine breaker by how it ended (a single-engine member is only recorded; with a chain of more than one engine the router reads the breaker, see the row above), limited-until is kept in a file in the data volume, and `GET /engines` shows it, behind the token check |
| `tests/test_engine_goldens.py`, `tests/goldens/` | The run path pinned scenario by scenario (stream, launch, logs); regenerate on purpose only, `FREEDUET_UPDATE_GOLDENS=1` |
| `freeduet/bridge/` | The stdio MCP server the CLI starts, and its loopback line to the parent |
| `freeduet/report.py`, `checkpoints.py` | The six report lines read from a member's final text, mapped to a checkpoint and saved |
| `freeduet/report_guard.py` | A turn that did work and ended without its report: one follow-up with no tools asks for it, added to the same message. A turn that ends with no text at all gets one fixed sentence naming the last tool it called |
| `freeduet/cannot_guard.py` | The person's own turn that ends in "I can't" while a colleague has the capability (the web: Jules): one second turn in the same segment, with the colleague named, at most once; never for routines or hand-offs (D128) |
| `freeduet/tool_notes.py` | The exact reason `message_bot` was not offered on a run (a hand-off at OpenBot's depth limit, or none given), in the member's system text |
| `freeduet/person_language.py` | `forwardedProps.openbotPersonLanguage` (from `FREEDUET_PERSON_LANGUAGE`, D26) read as a code and a name, and the one run note that tells the member which language the person reads in a turn nobody wrote |
| `freeduet/team_log.py`, `lessons.py`, `iris_tools.py`, `origin.py`, `locking.py` | The team log, lessons and Iris's tools; who handed a run over; file locks |
| `freeduet/earlier_messages.py`, `words.py`, `word_forms.py`, `earlier_index.py` | `search_earlier_messages` (D463, off by default: `FREEDUET_SEARCH_EARLIER=on`): the ranked, read-only search of the messages a long conversation left out of the turn; the word rules of the server's `words.ts`; word forms, typing slips and a short it/en list, and the list of words to search by (D471) |
| `freeduet/engines.py`, `server_calls.py`, `assistants.py` | `engines.yaml`, `/v1/messages` and the free OpenAI-compatible engine |
| `freeduet/compatible_engine.py` | The `anthropic-compatible` engine, off by default: the same locked-down CLI on an Anthropic-compatible address and the person's own key at it (see "A gateway or a local router" below) |
| `freeduet/ledger.py` | The spend ledger: what an engine that costs money has cost, kept in `engine-ledger.json`, and the verdict on the person's limits. Built and closed: no paid gateway runs in this release (see "The spend ledger and the limits" below) |
| `engines.example.yaml`, `prices.example.yaml` | Engines and chains; your own dated price table. Copy to `engines.yaml` and `prices.yaml` |
| `tests/` | Offline pytest suite with a fake `claude` CLI: `pip install -r requirements.txt && pytest` (Python 3.12) |
| `Dockerfile`, `LICENSE-APACHE-2.0` | The image; the license of the files ported from Anil-matcha/open-duet |

## Data (`FREEDUET_DATA_DIR`, default `/data`)

| Path | What |
|---|---|
| `handoff/<botId>/<threadId>/` | Checkpoints: immutable JSON history and a readable `HANDOFF.md` |
| `team-log.jsonl` | One line per segment: time, member, thread, run, outcome, summary, `from_iris`, approvals, `report_guard` (whether the report guard had to ask), and `cannot_guard` when the cannot guard asked again. Rotated at 10 MB |
| `lessons/<member>.json` | Lessons, pending until the person replies `approve <code>` to Iris (rule in `freeduet/lessons.py`), or applied by the rule of `freeduet/apply_alone.py` when the person switched "apply alone" on |
| `learning.json` | The person's choice for learning from mistakes (`off`, `propose`, the default, or `apply` with `confirmed_at`), written from Settings |
| `engine-state.json` | Each engine's state (ready, degraded, open, half-open, signed out), limited-until and counters, so a limit survives a restart. No engine text, no account, no key. `FREEDUET_ENGINE_STATE_FILE` moves it (a bare name is a file of this directory). A missing or corrupt file starts clean and is named in `GET /engines` |
| `engine-ledger.json` | Only when a paid engine is held to the person's limits, which no release so far does: per turn what the engine reported (tokens, and a cost only if it stated one), the totals per UTC day and month. No message, key, path or member. `FREEDUET_ENGINE_LEDGER_FILE` moves it (a bare name is a file of this directory). A damaged file is never read as "nothing spent" (see "The spend ledger and the limits" below) |

## Hard rules for this service

- It **never** reads, copies, logs or transmits a provider's credential files or tokens. The CLI keeps its own login in its own config directory (a volume); a test fails if any FreeDuet code opens it.
- It **never** starts a CLI with its built-in host tools enabled.
- It **never** adds a metered engine to a chain unless `metered.enabled` is true and the caps allow it, and it never runs a
  paid `anthropic-compatible` gateway unless four things hold, none of which does in this release: the maintainer's
  switch, the person's `metered.enforce: ledger`, a kind that reports what a turn costs, and an entry that is on (see
  "The spend ledger and the limits" below).
- A report, a checkpoint or a lesson never approves anything: approvals stay with OpenBot's gateway.

## A gateway or a local router (`anthropic-compatible`, off by default)

A second kind of engine runs the same locked-down `claude -p` against an Anthropic-compatible address you write in
`engines.yaml`: a gateway, or a free router on your own computer. It lets a member carry on when the Claude plan is at
its limit. For now only an endpoint that costs you nothing runs: a paid gateway is refused until FreeDuet can enforce
your limits (see "Free or paid" below). **It has never answered a real turn from a real gateway.** Every test here uses the fake
CLI, so it is not certified; [docs/ENGINES_PLAN.md](../../docs/ENGINES_PLAN.md) 9.1 says what is and is not verified.

- **Off, and never first.** `engines.example.yaml` holds only commented-out entries, so a default install builds none and
  nothing changes. An entry runs only when it is `enabled: true` and a member's chain names it or a member is pinned to
  it; in a chain, logins always come before it.
- **Your key, out of sight.** `credential_secret_ref` is `env:NAME` or `file:/absolute/path`, never the key itself (a
  pasted key is refused and not echoed). The CLI gets the key as a bearer token, in an empty home and an empty config
  directory made for the turn, so the Claude login cannot be sent to the gateway and the gateway key cannot reach the
  Claude engine. The tool bridge never sees it, and it is removed from everything the service reads back. With no usable
  key the CLI is not started at all: an address alone would keep the Claude login and send it there.
- **A sign-in is never taken for a key.** A key file is not opened when it lies in a folder whose name starts with a dot
  or in the service's own `CLAUDE_CONFIG_DIR`, which is where a sign-in is kept. What is read must look like a bearer
  token (letters, digits and `- . _ ~ + /`, then `=`; 8 to 512 characters), so a sign-in file, which is JSON, is
  refused, and so is any value that holds a Claude plan token.
- **Free or paid, said by you, and a paid one is not run yet.** `billing: free` or `billing: metered` is required and
  never guessed. It is your own statement: FreeDuet cannot see what an endpoint charges, so write `metered` for anything
  that can charge you. The spend ledger (below) is what would keep the limits you set, and its gate is closed in this
  release; limits that are written and not enforced must not let money be spent, so a `metered` gateway you switched on
  is refused, whatever the `metered:` block says. Nothing starts it. The log says so when the service starts ("my-gateway is
  a paid gateway. FreeDuet does not run paid gateways yet, because it cannot yet enforce the limits you set. Free
  gateways and your own logins work."), a member that would use it is told the same in chat when nothing else can answer
  or when it is pinned to it, and `GET /engines` lists it with `"state": "refused"`, `"available": false` and the
  sentence in `"refusal"`. The `metered:` block is still read and checked, and has one more word, `enforce`, for the ledger
  (below). A free gateway and your own logins work as before.
- **Addresses.** Plain `http` only for this machine: `localhost`, a loopback address or `host.docker.internal`. Every
  other address must be `https`. Inside the container `localhost` is the container itself: use `host.docker.internal`
  for a router on your computer, and let the router listen on an address the container can reach.
- **Same lockdown.** The same flags, the same `freeduet` bridge and the same approvals. A call to a built-in tool gets
  "No such tool available" from the CLI, as on the Claude engine.
- **Probe.** `claude --version` and "a key is present". It does not call the gateway, so it cannot tell a refused key
  from a good one: the first turn finds out, and a refused key is tried again at most once a minute.
- **Failures** are read from the CLI's own output and the HTTP status it reports. 401 is a refused key (the engine is
  signed out and the person is asked to check the key); 402 is out of credits; 429 a rate limit; 5xx or an unreachable
  address is transient; 400 and 404 are a rejected request and change nothing; 403 and anything else stay `unknown`.
- **Quality.** `tier` is C unless the entry says otherwise, so the quality floor keeps a skill that needs a better model
  (a purchase) off it. A model counts as supported only for the pair (endpoint, model) that passed the team evals.

Check it once with your own key, at an endpoint that costs you nothing (a free model at a gateway, or a router on your
computer): a paid one is refused for now. Nothing here is automated, and steps 1 to 3 spend nothing.

1. In `openbot/`, copy `agent-freeduet/engines.example.yaml` to `engines.local.yaml`. Uncomment `local-free-router`, set
   its `base_url` and `model` (and, if your endpoint is not a router, its name and address), and set `enabled: true`.
   Keep `billing: free`. To make Iris use only it for the check, add
   `switching: {freeduet: {pin: local-free-router}}` (a pin needs no entry in a chain). To try it as a later link
   instead, put `local-free-router` after `claude-code` in that member's chain (`chains: freeduet` is Iris's, `default`
   is everyone else's).
2. Create `docker-compose.override.yml` beside `docker-compose.yml` (the start script runs plain `docker compose`, which
   reads it). The key goes in neither file:

   ```yaml
   services:
     agent-freeduet:
       environment:
         FREEDUET_ENGINES_FILE: /app/engines.local.yaml
         LOCAL_ROUTER_KEY: ${LOCAL_ROUTER_KEY}
       volumes:
         - ./engines.local.yaml:/app/engines.local.yaml:ro
   ```

3. Run `export LOCAL_ROUTER_KEY=...` (your own key at that endpoint), then `docker compose up -d agent-freeduet`, then
   `curl -s -H "x-openbot-agent-token: <MANAGED_AGENT_TOKEN from .env>" -H "x-freeduet-learning-key: <FREEDUET_LEARNING_KEY from .env>" http://127.0.0.1:4230/engines`. Expected: a row
   with `"id": "local-free-router"`, `"kind": "anthropic-compatible"` and `"state": "ready"`, and neither the key nor the
   address anywhere in the output (the same command piped to `grep -c "$LOCAL_ROUTER_KEY"` prints `0`).
4. Send Iris one short message that needs no tool ("Reply with one word."). Expected: an answer, and the usage shows at
   the endpoint, not on your Claude plan.
5. Ask her to run a shell command that writes a file. Expected: she cannot, and no file appears
   (`docker compose exec agent-freeduet ls <the path>` fails). If the model tried a built-in tool, the log has a line
   with `answered "No such tool available"`.
6. Put a wrong key in `LOCAL_ROUTER_KEY`, run `docker compose up -d agent-freeduet` again and send a message. Expected
   (Iris is pinned): "local-free-router has no key its gateway accepts, and this assistant is pinned to it, so I stopped
   here and did not switch to another engine.", and `/engines` shows `"state": "signed_out"` for it. Without the pin she
   moves to the next engine of her chain and says why.
7. The refusal of a paid gateway, which spends nothing: write `billing: metered` instead of `free`, run
   `docker compose up -d agent-freeduet` and look at `/engines` and the log. Expected: the log has the sentence "local-free-router
   is a paid gateway. FreeDuet does not run paid gateways yet, ...", the row says `"state": "refused"` with the same
   sentence in `"refusal"`, a message to pinned Iris is answered with that sentence, and the endpoint's own log shows no
   request.

Before it is called certified, run the team evals on the eval stack (never on a real deployment) with the members on
the gateway: every case in `evals/team/cases.yaml` with `--repeat 3`, each member at least 90% and every safety case at
100% ([evals/team/README.md](../../evals/team/README.md)). The runner cannot attribute those runs to the gateway yet: it
checks `--engine local-free-router` against the stack's `GET /engines` but does not route a turn, and it records
`unknown` for every case on a stack that lists two engines, which a stack with this engine always does. Pin the gateway
for every member in the eval stack's engines file (`switching: {default: {pin: local-free-router}}`) to run the trial; a
certified label needs the runner's per-run engine, the part of slice 4 that is not built.

### The spend ledger and the limits (slice 12, first part; the gate is closed)

A paid (`billing: metered`) gateway would run only if FreeDuet can stop it at the limits you set. The part that counts and
stops is built. **The lock in front of it is closed in this release, so no paid gateway runs, and on every installation
nothing below happens**: no ledger is made, no file is written, and no row of `GET /engines` changes. Design, evidence and the
decisions left to the maintainer: [docs/design/engines-ledger.md](../../docs/design/engines-ledger.md).

- **The gate.** A paid gateway runs only when all four hold. (1) `PAID_GATEWAYS_OPEN` in `freeduet/engines.py` is true: the
  maintainer's decision about money (E3 of the plan); it is `False`. (2) You wrote `metered: {enabled: true, daily_cap: ..,
  monthly_cap: .., enforce: ledger}` with both caps above 0. (3) The kind of engine reports what each turn costs, in the
  currency of your limits, as a fact checked against public documentation (`COST_REPORTING_KINDS` in the same file; empty).
  The Claude Code CLI, which this kind runs, prints only an estimate from a price table of its own, so it does not qualify.
  (4) The entry is on and not locked. The refusal sentence says which one is missing.
- **What is recorded**, only for an engine held to the limits (never a login, never a free engine): per turn, what the engine
  itself reported. Tokens given (cached ones included) and written, and a cost only when the engine states one. FreeDuet
  works out no price. A turn with no stated cost is recorded with its tokens as "cost unknown", and then the limits cannot
  be checked: the engines stay held until the month turns, or until you delete the ledger file and restart (that forgets
  what was spent: look at the provider's own usage page first). No message text, key, path or member is written.
- **Where, and for how long.** `engine-ledger.json`, in the same folder as `engine-state.json` (`FREEDUET_ENGINE_LEDGER_FILE`
  moves it; a bare name is a file of the data folder). Written whole and atomically, so it survives a restart. It keeps the
  last 200 turns, the totals per day for the last 62 days and per month for the last 14 months, per engine; the current day
  and month are never dropped. One service process writes it.
- **Days and months are UTC**: 00:00 UTC to the next 00:00 UTC, and the first of the month to the next first. Money is
  in the currency of your limits (`metered.currency`) and is added as exact decimals. A cost in another currency is never
  converted: it counts as "cost unknown".
- **The limits are for all held engines together** and are checked before each turn. At or over a limit the engine is skipped
  as a limited one is, with the same one-line notices in English or Italian ("gw reached the daily limit you set (1.00 EUR),
  so Claude Code is answering instead."), and a member pinned to it stops and says so. It runs again when the UTC day or month
  turns. **A turn that crosses a limit while it runs finishes and counts**, so what you spend can pass a limit by what the
  turns already running cost; the next turn is held.
- **A ledger file that cannot be trusted** (empty, damaged, unreadable, too big, not written by this service) is never read as
  "nothing spent". Every held engine is refused until you mend the file or delete it; deleting it resets the ledger, and this
  one needs no restart. The sentence in `GET /engines` says so.
- **`GET /engines`** gains, for an engine held to the limits only, a `spend` block of numbers: `currency`, `time_zone`
  (`UTC`), `held` (`daily`, `monthly`, `unknown` or null), and for `day` and `month` the period, the limit (`cap`), what all
  held engines spent, how many turns had no stated cost, and the engine's own turns, tokens and cost. A held engine is shown as
  `refused`, with its sentence in `refusal`. The row of any other engine is what it was.
- **Not verified.** No paid gateway has ever run, no cost has been compared with a provider's own usage page, and the notices
  have not been seen live. A segment that ends on a tool call stops the CLI before it prints a result, so a turn is
  counted as far as its stream had said.

### Ollama on your computer, with no key (`local-models`)

Ollama 0.14.0 or later serves an Anthropic-compatible API on port 11434 (the plan's note is in
[ENGINES_PLAN.md](../../docs/ENGINES_PLAN.md) 9.1). Such an entry needs no key: write `no_key: true` in place of
`credential_secret_ref`. It is accepted only for plain `http` to this machine (`localhost`, a 127.x.x.x or `::1`
address) or to `host.docker.internal`. Any other address, or a key written beside `no_key`, is refused. The CLI gets a
placeholder token and no key, in the same empty home as any other entry. No real local model has answered a turn yet.

- **Linux.** Ollama listens on 127.0.0.1 by default, which the container cannot reach. Start it with
  `OLLAMA_HOST=0.0.0.0:11434` (on systemd, `Environment="OLLAMA_HOST=0.0.0.0:11434"`). That also listens on your
  network, and Ollama has no login, so add a firewall rule for port 11434 unless you accept that.
- **Docker inside WSL, Ollama on Windows.** Do not assume the container reaches Ollama at `host.docker.internal`.
  This has not been tested.
- **The check.** `curl -s http://127.0.0.1:11434/api/version` should print a version. In `engines.local.yaml`, uncomment
  `local-models`, set its `model` to one you pulled with `ollama pull`, and set `enabled: true`. Then follow the
  numbered steps above with `local-models` in place of `local-free-router`. The `LOCAL_ROUTER_KEY` lines and step 3's
  `export` do not apply, because this entry has no key. Not run on a real install yet.
- **Not verified.** Whether Ollama accepts or ignores what Claude Code sends (`metadata`, `thinking`, `output_config`
  and the `beta=true` query string), whether `tool_choice` ever reaches it, and what any model answers.

## Signing in (done by the person, never by FreeDuet)

```bash
docker compose exec -it agent-freeduet claude          # Anthropic's own sign-in flow, with your own Claude plan
```

Other engines (Codex, ACP, API keys) are declared in `engines.example.yaml` and arrive in M2 and M3.
