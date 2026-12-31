# Engines: one team, many models

_Status of release v0.2.4, 7 December 2026. Everything marked **new in v0.2.4** came after v0.2.3 (26 November 2026). **Seen live** means run on the maintainer's own installation and written down in [M1_PLAN.md](M1_PLAN.md) or here, with the date; everything else is built and tested in CI only._

This page is for anyone who wants to understand, use or extend how FreeDuet picks the model that answers. The rules about which routes a provider's terms allow are in [PROVIDERS.md](PROVIDERS.md); the original plan is in [ENGINES_PLAN.md](ENGINES_PLAN.md); this page is the map of what exists.

## The idea in one paragraph

Every member runs the same harness: the official Claude Code command-line tool, locked down (no built-in tools, one MCP bridge to FreeDuet's own tools, every approval held by FreeDuet's server). From one engine to the next, only three things change: **where** the harness sends its requests, **which key** it sends and **which model** it names. So a new provider is a new address, not a new agent: the members, their prompts, their skills, their computers and the approval cards stay exactly the same whatever model answers. That is what lets FreeDuet add a provider in days and lets a person switch engines without reinstalling anything.

## How a request reaches a model

```
 Member's turn (Iris, Mark, Ada, ...)
        │  the same locked-down Claude Code CLI, the same tools and approvals
        ▼
 agent-freeduet (Python, port 4230): picks the engine from the member's chain
        │
        ├── 1. Login ──────────────► Claude Code with the person's own plan (sign-in by the person)
        │
        └── 2. Loopback hop (system_role_proxy.py, on 127.0.0.1)
               ├── Anthropic format ──► OpenRouter (Anthropic address), Ollama, FreeLLMAPI
               │                        the hop only moves system messages where the endpoint expects them (D105)
               ├── OpenAI format ─────► Google AI Studio, Kilo Gateway, Z.ai, and the paid cards
               │                        the hop translates Messages ⇄ Chat Completions, streaming, tool calls, pictures (D273, D281)
               └── Gemini Live ───────► Google's Live API; the hop keeps the written transcript of the spoken answer (D277)
```

The hop also counts what each request used, from what the provider itself reports, and stops a paid turn that would cross the person's limit (see "Money" below).

**Masking keys and personal data (D400).** On the loopback hop, before a request goes to an engine that is not on this computer, API keys and tokens (known prefixes, Bearer tokens, JWTs), passwords written as `password: x`, email addresses and card numbers that pass the Luhn check are replaced with placeholders such as `[[FD_EMAIL_1_a7f3c2d1]]` (a tag only this turn knows, so a placeholder written in the input or guessed by a model is never restored); the same value keeps the same placeholder for the turn. The placeholders in the engine's reply, tool-call arguments included, are put back before the Claude Code CLI sees them, so a tool call to a masked address still reaches the real address and the approval card shows the real one. The map is in memory for the turn and is dropped with the hop: it is not written to a file, a log, the ledger or the database. A request that cannot be masked is not sent (the turn ends with one sentence). It covers the three hop paths above (Anthropic format, OpenAI format, Gemini Live) and the server's small calls to an `openai-compatible` entry (`assistants.py`). The login path (1), Claude Code with the person's own plan, has no hop of FreeDuet's (the CLI talks to Anthropic directly), so D402 masks on FreeDuet's side of the CLI instead: the system text, the prompt and every result the MCP bridge returns are masked before the CLI reads them, and the placeholders in what the CLI sends out (its text and the arguments of its tool calls) are put back before the server, the approval check or the card sees them. The CLI's credentials are not read or forwarded, and no hop is built for it. The server's small calls through the CLI (`claude_cli.run_text`) are masked the same way. Not covered on that path: pictures, the tool list the bridge offers, the CLI's thinking, and anything the CLI could read outside the MCP bridge (the command allows no built-in tool); see `docs/M1_PLAN.md` D402. Not masked: a `billing: free` entry that takes no key (whatever its host), and a `billing: free` entry on this computer or the home network (a loopback or private address). A paid entry, a router entry (FreeLLMAPI, even on this computer: it forwards to a provider) and a keyed entry on a public address are masked. The server's small calls (the reviewer model, triage, titles) go through `assistants.py` and decide on masked input when they run on such a cloud engine. A Settings switch turns it off for the installation (on by default). It is pattern based: a secret in a form the patterns do not know is not caught. Built, not run live. Tool definitions and thinking blocks are not masked; the read-aloud voice (D327) and the Engines page's key test send their own text and are not covered.

**A cap on the plan's weekly use (D403).** Claude Code reports, on each turn, how much of the plan's week is used and when the week ends (D375). The person can set a cap in Settings (off by default): when the plan's weekly use reaches it, FreeDuet stops using the login until the week ends and members move to the next engine of their chain, as with a limit the person set. The figure is the plan's, for the whole login, the person's own work included; FreeDuet cannot see or split it. The cap covers members' turns through the router; small helper calls that start the CLI directly (light assistants, the server's calls, the report guard) are not covered, and if the router cannot be built Settings says the cap is not in force. The last weekly reading (the share and the week's end, nothing else) is kept in a small file so the cap holds after a restart; a week's end more than eight days ahead is not believed, so a damaged file never holds the login for longer than a week. The hold adds no engine: paid engines stay under their own rules. Not run live.

**What a turn re-reads (D121, D325).** A member's turn is stateless, so the whole conversation is written into the prompt every time. The transcript is cut to fit the engine's context when that is known (`context_tokens`, D121; a local model is taken to have 32,768). Since D325 every engine, logins and cloud engines with no stated limit included, also carries at most 50,000 tokens of conversation (estimated at 3 characters a token): the oldest messages go first, a tool call is never parted from its result, the person's latest message and what follows are never dropped, and one note says that earlier messages were left out. The smaller of the two limits wins. The system text and the person's memory are not counted and are never cut. An engine's entry in the engines file may set `history_tokens` (4,000 to 1,000,000). There is no summary of the dropped part yet; that is a later step. With `FREEDUET_SEARCH_EARLIER=on` (off by default) the member can search the dropped messages with `search_earlier_messages` (D463). `history_tokens` is read for a member whose turn goes through the router (more than one engine, or a pin), not for a member with one engine. Not run live.

## What a person does

1. Opens **Settings → Engines** (`/admin/engines`). Each provider is one card.
2. Switches the card on, pastes a key and presses **Save**, picks a model (**Load list** reads the provider's own list) and, under **Use for**, ticks the members who may use it. A cloud card is used by nobody until the person ticks a member; a local card joins every chain.
3. Presses **Test** (on a paid card, **Save and test**). The card says whether the provider answered: "Saved. It applies from the next message." Nothing restarts.

On a fresh installation, the first-start page **Connect your AI** offers every choice in one place (D285, new in v0.2.4, not run live). The page writes `engines.yaml` in FreeDuet's data folder (`FREEDUET_DATA_DIR`, `/data` by default) and keeps its last five copies; keys are kept in that folder's `keys/` directory. Neither file is part of the repository. A hand-written setup starts from [engines.example.yaml](../openbot/agent-freeduet/engines.example.yaml).

## Chains: who answers when

- **Each member has a chain**, an ordered list of engines. The default order is **logins first, then free engines, then paid engines** (`ordered_chain` in `engines.py`).
- **The person may choose another order** for one member, by dragging the engines in one row; the page asks once for a confirmation, and FreeDuet never decides it (D115, D275). That order applies to that member alone and switches nothing on.
- **Moving to the next engine** happens only when the current one refused the turn before it started work: a limit, an outage, a missing key. A turn that already used tools is never moved. The conversation says which engine answered instead and why. Seen live on 7 December 2026, about 23:30 Berlin time: for one of Mark's turns OpenRouter did not answer, Claude Code was not signed in, and the turn went on with a local model, with a notice at each step. The move at a subscription limit (D238) has not been seen live yet.
- **A model's choice is not the engine's health (D116, D331).** An engine that writes its tool calls as text, or whose reply is its own planning about tools and instructions (`plan_leak.py`), fails that turn for that reason only; the text is never shown and the next allowed engine answers. In the person's live turn, with `ask-first` on, the question stays. In a run with no person in it (a routine, a check-in, a responsibility, a colleague's report; read from the run statement's initiator claims, which the server mints and the agent does not verify, never from message text or ids) the turn passes to the next engine of the chain with no question, through the same checks as any switch: the member's own order, logins first, a paid engine only under the person's own `metered:` words and caps. If no allowed engine is left, the run ends with one line in the person's language, not a question.
- **A turn with the member's own tools does not fall back to an engine that has none (D338).** A light engine (D108, a local model) offers only the four tools of a plain conversation (`transcript.LIGHT_TOOLS`). When a turn offers any other tool, the walk leaves that engine out only as a fallback, that is when it would be reached after a full engine was tried and did not answer; a light engine that is first in the person's own order answers as before: it is skipped, never moved in the order, never switched on, and not named in the switch line. If nothing else is left, the turn ends with one plain line in the person's language (nothing was done, nothing was made up, send it again shortly). A pin, an engine the person names when asked, and a turn that offers only the plain tools are as before. Runs with no person in them (D331) follow the same rule. Not run live.
- **A limited engine is skipped** until its reset time, or for a minute when it named none (`engine_router.py`, `engine_breaker.py`). An engine whose settings changed starts clean (D280).
- **Light helpers.** Free and local cards also serve FreeDuet's own short calls (titles, routing, summaries) through the assistants' chain, with no tools and no powers; those calls try the free engines first and then the person's logins (`assistants.py`, `server_calls.py`).
- **A helper that does not answer is skipped for a while (D372).** A free or local helper that times out, refuses the connection or answers with no text is skipped by those short calls for 5 minutes (2 minutes for an empty answer), in memory only; if nothing else answers, the held helpers are still tried once. The person's login and paid engines are never held this way.
- **A token counter** shows, per member and per engine, the tokens of each day as the engine reported them (D102, `usage_counter.py`).

## Money: paid engines, with a limit that really stops

Paid cards (new in v0.2.4, D287) use the person's own API credits. They are off by default and never first unless the person confirmed that order for a member.

- A paid card needs three things: a key, a **monthly limit in USD** and a model. The daily limit is a tenth of the monthly one. One limit covers all the paid cards together.
- The cost of a turn is **the tokens the provider returned times the price of that exact model**, never an estimate (`engine_prices.py`). Prices live in [`paid_prices.json`](../openbot/agent-freeduet/freeduet/paid_prices.json): 36 rows for seven providers today, each with the page it was copied from and the day it was read. **A model with no price row is never run.**
- The limit holds during a turn as well as before it: the hop asks before each upstream request whether the running cost still fits (`spend_guard.py`), and the ledger keeps what was spent (`ledger.py`).
- A provider's own prepaid credit, with automatic top-up off, is a second brake outside FreeDuet.

Ollama on this computer (D377): Ollama's default is to listen on 127.0.0.1 only, which a container cannot reach. The compose service
`ollama-bridge` listens on the Docker bridge's address (port 11435) and relays to Ollama's loopback, for the containers of the
compose network and never for a member's computer. The card's models look tries `http://host.docker.internal:11435/v1` once when the
stock address cannot be connected to, and the page saves the address that answered. Nothing is set on Ollama itself. Ollama has no login, so the bridge lets only FreeDuet's agent in (a peer on a user-defined Docker network, never `docker0`'s subnet, never the local network) and only the routes FreeDuet uses.

## The cards today

| Card | Kind | Members use it through | For members | Status |
|---|---|---|---|---|
| Claude Code | Login (the person's own plan) | the CLI itself | yes | Seen live: every team eval and daily use |
| Ollama | Local | Anthropic format (hop, D105) | yes, every chain | Built (v0.2.3). First real member turn on 7 December 2026, reached by Mark's chain when the engines before it failed: the model made a page, but with only a one-line outline of each of the five drafts asked. The planned run with local models (D202) is still to do |
| llama.cpp server, LM Studio, openset-llm | Local | — | helpers, and members in the OpenAI format (D308), keyless | Built (v0.2.3); member route built (D308): two turns of the writer ran on a llama.cpp server on 8 December 2026, and nothing more was run live. A `llama-server` started by hand: `-np 1` (one slot, so the next turn finds the last prompt in the same slot and the whole context is that slot's) and `--cache-reuse 256`; the launcher already passes `-np 1` (D313) |
| FreeLLMAPI | Router on the person's computer | Anthropic format | yes, members ticked | Built (v0.2.3), advanced, off by default (D113) |
| OpenRouter, free models | Free cloud | Anthropic format | yes, members ticked | Seen live from 21 November 2026; only free models (D107) |
| Google AI Studio | Free cloud | OpenAI format (translation) | yes, members ticked | New in v0.2.4. Live smoke test on 29 November 2026, a tool call and its result in one turn (D276); a member ran on it on 1 December 2026 (D281) |
| Gemini Live (on the Google card) | Free cloud | Live API, written transcript | yes, members ticked | Measured live 29 and 30 November 2026 (D277, D280); new in v0.2.4 |
| Kilo Gateway, Z.ai (free models) | Free cloud | OpenAI format (translation) | yes, members ticked | Built, new in v0.2.4 |
| Groq, Mistral, Cloudflare Workers AI | Free cloud | — | helpers only | Built (v0.2.3) |
| Cerebras | Trial | — | — | Shown and blocked: the trial asks for a card |
| AnonRouter | Paid gateway | — | — | Shown and blocked ([ENGINES_PLAN.md](ENGINES_PLAN.md), E3) |
| Google AI (paid) | Your API credits | OpenAI format (translation) | yes, members ticked | New in v0.2.4 (D287); its Test answered on 6 December 2026 |
| Kimi (Moonshot) | Your API credits | OpenAI format (translation) | yes, members ticked | New in v0.2.4 (D299, D303, D304, D306); its Test answered on 6 December 2026 on the eval stack |
| Anthropic API | Your API credits | Anthropic's OpenAI-compatibility layer | yes, members ticked | New in v0.2.4 (D299) |
| Mistral (paid models) | Your API credits | OpenAI format (translation) | yes, members ticked | New in v0.2.5 (D398): Mistral 5 Nano and Mistral 5 Flash, public preview. Built and tested in CI only; not run live. The open weights carry a licence with a separate agreement above 1 billion dollars of revenue ([PROVIDERS.md](PROVIDERS.md)) |
| OpenAI API, xAI (Grok), Z.ai (paid models) | Your API credits | OpenAI format (translation) | yes, members ticked | New in v0.2.4 (D287, D303) |
| Codex (ChatGPT plans) | Login | — | — | Planned: after a hands-on check of its limits and the provider's terms |

"Helpers only" means the card serves FreeDuet's short calls but has no member entry yet. "Built" means tested in CI against fake providers; a smoke test against the real provider is in `openbot/agent-freeduet/scripts/smoke_openai_engine.py` (it prints statuses and timings, never the key).

## Progress so far

| When | What changed | Decisions |
|---|---|---|
| v0.1 to v0.2 (13–14 November 2026) | Members run on Claude Code with the person's own login; the engine seam and the chain router are built | D11, D12 |
| 20–21 November 2026 (v0.2.3) | The Engines page: a card per provider in three clicks, the token counter, OpenRouter's free models for members, local models through the hop, FreeLLMAPI, each member's order chosen by the person | D102, D105, D107, D109, D112, D113, D115 |
| 29 November 2026 | Members on OpenAI-format providers through FreeDuet's own translation; Google AI Studio first, then Kilo and Z.ai; Gemini Live | D273, D276, D277 |
| 1–2 December 2026 | Pictures reach every engine whose model sees them; Connect your AI; the Engines page in the approved light design | D281, D285, D286 |
| 2–6 December 2026 | Paid cards with a monthly limit that stops: Google, OpenAI, Z.ai, xAI, the Anthropic API and Kimi; prices re-read from the providers' own pages; cache writes counted | D287, D299, D303, D304, D306 |
| 7 December 2026 (v0.2.4) | Release v0.2.4. Seen live the same night: a chain moving on when its engines fail (OpenRouter not answering, Claude Code not signed in, then a local model) | — |
| 8 December 2026 | The `llamacpp` card is also a member route in the OpenAI format, keyless and local, at its own address (a model that answers with reasoning only needs its server started with reasoning off) | D308 |

## The timing record (D366)

Every Claude Code attempt writes one line of JSON when it ends, to the normal log (logger `freeduet.engine_timing`) and to `engine-timing.log` in the agent's data directory (the folder of the engine state file, `/data` on the `freeduet-data` volume, so it survives an update that recreates the container). The file holds at most 1 MiB, with 2 backups. A line has the engine label (for example "Claude Code"), the member (empty when the turn is not routed), the thread and run ids, the outcome (`answered`, `no_output`, `failed:<kind>`, `stopped` when the router cancelled it), the seconds from the start to the process start, the first output line, `init`, the first message start, the first thinking delta, the first output (text or a tool call), the last line and the end, the lengths of the prompt and the system text in characters, the count of lines by fixed label, the bytes on stderr (no exit code, so that nothing is read from the process). A retry notice of the CLI adds its attempt number and HTTP status. When the first-output timeout fires, the router logs one warning with the same summary. That timeout means the engine itself gave no line: while Claude Code keeps streaming (thinking included, even when the segment holds what it says), the router keeps waiting (D369). The record never holds a message, a tool's input or output, thinking, an error's words, an address, a subject or a path of the person's; a label that is not 1 to 40 lowercase letters or underscores is counted as `other`. If the file cannot be written, the turn goes on and one warning is logged. Not yet seen on the maintainer's installation.

## Adding a provider

Most providers speak the OpenAI format, so a new card is mostly data. The files a new card touches, using the Kimi card (D299) as the example:

1. **The card.** One `Provider(...)` in `PROVIDERS` in [`engine_panel.py`](../openbot/agent-freeduet/freeduet/engine_panel.py): an id, a kind (`local`, `router`, `free`, `trial` or `paid`), the address, whether it needs a key, and, for members, the member address with `member_format="openai"` when the provider speaks Chat Completions.
2. **The price, for a paid card.** One row per model in `paid_prices.json`: host, model, input, cached input, cache write and output in USD per million tokens, the source page and the day it was read. No row, no run.
3. **The provider's quirks, if any.** In `openai_bridge.py`, as for Anthropic's compatibility layer (`for_anthropic_layer`) or Google's thought signatures.
4. **The server and the app.** The id in the server's list in `openbot/server/src/freeduet/engines-routes.ts`; the card's name and blurb key in `openbot/app/src/freeduet/engines-providers-text.ts`, and the blurb in the twelve catalogues under `openbot/app/src/freeduet/i18n/catalogs/`.
5. **Tests.** A test of the card and its refusals beside `openbot/agent-freeduet/tests/test_paid_card_d299.py`, and the app's provider test, `openbot/app/tests/freeduet-engines-providers.test.tsx`. How to run them: [docs/dev/local-testing.md](dev/local-testing.md).
6. **The sources.** A row in [PROVIDERS.md](PROVIDERS.md) with the provider's own words on its terms and prices, a link and the day it was read (the [contributing](../CONTRIBUTING.md) rule "Provider routes need sources").

A route that would use a person's subscription login through a third-party tool is a different matter: it ships off until the provider's terms allow it ([PROVIDERS.md](PROVIDERS.md), "The five rules FreeDuet never breaks").

## Where the code is

| Part | File |
|---|---|
| Cards, keys, limits, the Test button | `openbot/agent-freeduet/freeduet/engine_panel.py` |
| The keys' readers: the card's Test, the router, and (D327) the read-aloud voice's `speak_google`, which reads the free `google` key only and never `google-paid` | `engine_panel.py` (`speak_google`), `compatible_engine.py` (`read_key`) |
| Reading `engines.yaml`, the order of a chain | `openbot/agent-freeduet/freeduet/engines.py` |
| Choosing the engine of a turn, moving to the next | `openbot/agent-freeduet/freeduet/engine_router.py`, `engine_breaker.py` |
| The login engine and the endpoint engine | `claude_engine.py`, `compatible_engine.py` |
| The loopback hop and the translation | `system_role_proxy.py`, `openai_bridge.py`, `gemini_live.py` |
| Prices, spending, limits | `paid_prices.json`, `engine_prices.py`, `spend_guard.py`, `ledger.py` |
| Token counter | `usage_counter.py` |
| The page | `openbot/app/src/freeduet/` (Engines), `openbot/server/src/freeduet/engines-routes.ts` |
