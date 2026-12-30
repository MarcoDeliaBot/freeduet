# Configuration

OpenBot is configured with environment variables and a tenant package. The API server validates both at startup.

## Environment setup

```sh
cp .env.example .env
```

Fill the required values, then run:

```sh
bash scripts/start.sh
```

## Required API server variables

| Variable                      | Meaning                                                                                               |
| ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                | PostgreSQL connection string.                                                                         |
| `KEY_ENCRYPTION_KEY`          | Base64-encoded 32-byte key for encrypted stored credentials. Generate with `openssl rand -base64 32`. |
| `FREEDUET_INTELLIGENCE`       | `on` or `off`. No default: see below. |
| `INTELLIGENCE_API_URL`        | CopilotKit Intelligence API URL. Required with `FREEDUET_INTELLIGENCE=on`.                                                                      |
| `INTELLIGENCE_GATEWAY_WS_URL` | CopilotKit Intelligence realtime gateway URL. Required with `FREEDUET_INTELLIGENCE=on`.                                                         |
| `INTELLIGENCE_API_KEY`        | Runtime key for the Intelligence project. Required with `FREEDUET_INTELLIGENCE=on`.                                                             |

`DATABASE_URL` and `KEY_ENCRYPTION_KEY` stop server startup if missing. The three `INTELLIGENCE_`
values are required only with `FREEDUET_INTELLIGENCE=on`: the server stops at startup if any of them is
missing, and its message names the missing ones. With `FREEDUET_INTELLIGENCE=off` they are not read.

**`FREEDUET_INTELLIGENCE`** chooses where conversations and memory are kept. It has no default. Unset,
empty, or any value other than `on` or `off` stops the server at start, with a message that names the two
values (capitals and spaces around the value are ignored; D65).

- `off` keeps them in FreeDuet's own PostgreSQL database and runs without CopilotKit Intelligence. The
  Intelligence settings are then not checked, `INTELLIGENCE_SERVICE_TOKEN`, `INTELLIGENCE_PROJECT_ID` and
  `CPK_INTELLIGENCE_LEARNING_CONTAINER_ID` have no effect, and the boot log (`freeduet-intelligence-off`)
  lists each Intelligence credential that is set.
- `on` keeps them in CopilotKit Intelligence, and the server then needs the three `INTELLIGENCE_` values.

When the settings file has no line for it, `scripts/start.sh` writes `on` if `INTELLIGENCE_API_URL`,
`INTELLIGENCE_GATEWAY_WS_URL` and `INTELLIGENCE_API_KEY` are all set, which is an install from before this
switch whose conversations are in Intelligence. Otherwise it writes `off`. The desktop app writes
`off` when the file has no line for it, and never overwrites a value already there, `on` included.

With the one-command start you set neither `DATABASE_URL` nor `KEY_ENCRYPTION_KEY`:
`scripts/start.sh` makes a password for the database Compose starts and a key for the vault, once, the
first time it runs, and writes them to `.env` (see
[Secrets the one-command start makes](#secrets-the-one-command-start-makes)). A value you set is kept.

`COPILOTKIT_LICENSE_TOKEN` is optional: managed Intelligence issues no licence token, and a
self-hosted Intelligence that has one sets this and has it forwarded to the runtime. That
Intelligence needs the same licence on its own deployment as well, or it refuses memory and the
other licensed features while conversations carry on. OpenBot asks Intelligence once at boot and
logs `intelligence-entitlement-not-ready`, naming the fix, when the answer is not ready.

`MANAGED_AGENT_AG_UI_URL` names the Bot in the box: the default endpoint for coworkers created in
the product. It needs `MANAGED_AGENT_TOKEN` beside it, or the server refuses to start. Unset, the
server starts without a managed Bot, the shipped Risk Analyst coworker is omitted, and creating a
coworker without its own endpoint is refused. A leftover token with no URL is ignored. The
one-container image has no Bot process, so leave the URL unset there. With the router on, which is the
default (`FREEDUET_ROUTER`), `scripts/start.sh` points it at the agent-freeduet service on `FREEDUET_PORT`,
4230 by default, unless you set the URL yourself. Only with `FREEDUET_ROUTER=off` does it point at
`agent-langgraph` on `LANGGRAPH_PORT`.

## General variables

| Variable             | Default                            | Meaning                                                             |
| -------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| `PORT`               | `3001`                             | API server port. `SERVER_PORT` names the same port; set either, or both to the same value, or the server refuses to start. |
| `OPENBOT_HOST`       | this machine with no sign-in; every interface with sign-in | Where the API server and the app's dev, preview and installed servers listen. A comma-separated list of addresses; `0.0.0.0`, `::` or `*` is every interface. See [Where it listens](#where-it-listens). |
| `NODE_ENV`           | unset                              | `production` refuses the example `KEY_ENCRYPTION_KEY` and ignores `OPENDUET_FAKE_GOOGLE_URL`. It does not decide whether sign-in is required; see `OPENBOT_SINGLE_USER`. |
| `TENANT_PACKAGE_DIR` | `../examples/openduet`              | Tenant package directory, resolved from `server/`. For a FreeDuet install, `scripts/start.sh` uses `../examples/freeduet` when it is unset, and the agent-freeduet service reads its prompts from that directory by default.                  |
| `DEPLOYMENT_ID`      | the tenant package's id            | Names this deployment inside a shared Intelligence project, and prefixes the identity a Shared app's account is held under at the vendor. That identity is fixed when the app is made Shared, so changing this later does not move it. |
| `OPENAI_API_KEY`     | unset                              | Default model key for built-in agents and both shipped Bots.        |
| `OPENAI_BASE_URL`    | unset                              | OpenAI-compatible endpoint that key is spent against. See below.    |
| `BOT_PROVIDER`       | `openai`                           | Provider the framework Bot (`agent-langgraph`) and the picked harness run on: `openai`, `anthropic`, or `google`. The Python Bots read it too; `agent-bot` does not, it is OpenAI only. |
| `ANTHROPIC_API_KEY`  | unset                              | Anthropic key when `BOT_PROVIDER=anthropic`.                        |
| `ANTHROPIC_BASE_URL` | unset                              | Anthropic-compatible endpoint that key is spent against.            |
| `GOOGLE_API_KEY`     | unset                              | Google key when `BOT_PROVIDER=google`.                              |
| `GOOGLE_GENERATIVE_AI_BASE_URL` | unset                   | Google-compatible endpoint that key is spent against.               |
| `OPENDUET_FAKE_GOOGLE_URL` | unset                        | Development only. Points the Gmail and Google Calendar connector at `scripts/fake-google` instead of Google, for trying it without a Google account. Ignored, with a warning, when `NODE_ENV=production`; never affects Google Drive. See [Gmail and Google Calendar](plugins/google-workspace.md#trying-it-without-a-google-account). |
| `OPENDUET_DEV_FAIL_TASKS_WHILE` | unset | Development only. While the file it names exists, every task's turn fails partway through, the way a turn does when its model provider drops. Ignored, with a warning, when `NODE_ENV=production`. |
| `OPENDUET_TEST_FAIL_STARTED_TASK` | unset | Development only. The first try of each started task whose text contains this text fails, as a turn that ran out of time does. Ignored when `NODE_ENV=production`. |
| `BOT_MODEL`          | the Bot's row in the spec file   | Model for whichever Bot is starting. Unset, it comes from that Bot's row in [the provider spec file](#the-provider-spec-file); the provider fallbacks are `gpt-5.5`, `claude-sonnet-4-5`, and `gemini-2.5-flash`. |
| `AGENT_BOT_MODEL`    | `gpt-5.5`                          | Model for the proof-of-concept Bot (`agent-bot`), kept separate because it speaks `/v1/chat/completions` directly and refuses a model it cannot use. |
| `BOT_RESPONSES_API`  | `false`                            | Makes `agent-langgraph` use the OpenAI Responses API.               |
| `BOT_REASONING_EFFORT` | unset (provider default)         | OpenAI and the Responses API only: one of `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`. `agent-langgraph` refuses to start on any other value, on a non-`openai` provider, or without the Responses API. |
| `AGENT_STALL_TIMEOUT_MS` | unset (off)                    | How long a Bot's stream may produce nothing before the turn is ended for it. |
| `AGENT_TOOL_TOKEN`   | unset; `start.sh` generates one    | The secret a framework Bot presents when it calls a granted tool back through this server. |
| `APP_DIST_DIR`       | unset                              | Where the built app is, when this process serves it. Set inside the container image; unset in development, where Vite serves the app. |
| `AUDIT_RETENTION_DAYS` | unset                            | Whole number of days, at least 1, to keep audit rows; older ones are removed. `0` or less, or a value that is not a whole number, stops the server at start. Unset keeps the trail forever. |
| `WORKER_SHARED_SECRET` | unset; `start.sh` generates one | The secret the routines worker presents to fire a due routine. Without it the server refuses every handoff, whether or not a worker exists to send one. |
| `OPENBOT_GENERATIVE_UI` | unset (capability on)               | Set `false` or `0` to stop Bots from answering with generated interfaces. |
| `OPENBOT_SELF_HOST_BANNER` | unset (banner on)               | Set `false` or `0` to hide the bar offering help self-hosting OpenBot, for everybody. It never shows on a paid Intelligence plan, and each person can also close it for themselves. |
| `OPENBOT_ACCESSIBILITY_DISABLED` | unset | `true` or `1` stops naming OpenDuet on the analytics the runtime already sends. |
| `OPENBOT_DISTRIBUTION` | unset | Set to `desktop` by the desktop app. The app's closed metadata (platform, architecture, container engine, OpenBot and OS version) then joins the analytics events the runtime already sends. Any other value adds nothing. |
| `FREEDUET_PICTURES` | unset (on) | FreeDuet. A picture in a person's latest message goes to Claude Code as an image when it can be shown (D72). `off`, `0`, `false` or `no` sends none, and every turn is then as in D68. |
| `FREEDUET_SEARCH_EARLIER` | unset (off) | FreeDuet. `on`, `1`, `true` or `yes` gives a member the read-only tool `search_earlier_messages` when a long conversation did not fit its turn (D463). It searches the left-out messages of that conversation, returns at most 5 messages and 9,000 characters a call, puts a list of words to search by in the prompt (at most about 750 tokens, D471), 5 calls in one run of the engine (a resume after a card or another engine counts again; after 3 refusals a further call ends the turn), and is not offered on the light turn of a local model. Each search is one more request to the engine of the turn. Not run live. |
| `FREEDUET_IMAGE` | `freeduet-agent-freeduet:latest` | FreeDuet. The image the agent-freeduet service runs. Unset, Compose builds it from `agent-freeduet/Dockerfile`. Set it to a published reference, with `IMAGE_PULL_POLICY=missing`, and Compose pulls it instead, as in [Images](#images). |
| `COMPOSIO_API_KEY`   | unset                              | One key for the whole deployment, for the broker that holds people's accounts for a few hundred apps. Unset, there is nothing to connect, nothing to grant and no Composio tool for a Bot to call; what remains is one row that goes nowhere, under **More apps** on the admin Plugins page, naming this variable. See [Composio](plugins/composio.md). |

**`OPENBOT_GENERATIVE_UI`** enables generated interfaces by default: streamed HTML/CSS/JavaScript
in a sandboxed iframe, and A2UI interfaces built from the SDK's declarative components. A2UI buttons
send their named action and selected values back to the current conversation's Bot.
Set `OPENBOT_GENERATIVE_UI=false` or `0` to disable both. `true`, `1`, an empty value, or an unset
value leave the capability on. The server configures both runtime renderers and reports the same
setting through `/api/capabilities` to the browser.

**`OPENBOT_SELF_HOST_BANNER`** shows a slim bar at the top of the signed-in app offering
CopilotKit's help self-hosting OpenBot, linking to `https://copilotkit.ai/talk-to-an-engineer` with
`ref=openbot_app`. Closing it is saved to that person's preferences, so it stays closed on every
device they sign in from. Set `false` or `0` to hide it for everybody, which suits a fork running
OpenBot for its own organization. Any other value, or none, leaves it on.

Left on, it still never shows on a deployment that pays for Intelligence. The server reads the
deployment's Intelligence entitlement and hides the bar when it is active on a paid plan (`pro`,
`team`, `team_self_hosted` or `enterprise`) or comes from an AWS Marketplace licence. A free or
developer plan, an inactive entitlement, and one that cannot be read all show it. The answer is
kept for ten minutes, so a plan bought today hides the bar within ten minutes, and a page waits at
most a second for the first answer after the server starts. In Helm, set the variable through
`config.extraEnv`.

The component catalogue has separate per-Bot grants. Its sortable data table (`showTable`),
interactive form (`askForm`), and other compiled or playground-authored components remain governed
by those grants. In Admin → Playground, edit a draft and its sample arguments, preview it, then
publish it for Bots to use. Only published code renders in conversations and the administrator's
gallery; invalid JSON blocks saving and publishing.

Generated HTML runs without the app's session or same-origin access to its data. It can load
libraries from a CDN; deployments that prohibit that browser traffic can disable generated UI.

**`AGENT_STALL_TIMEOUT_MS`** watches for the failure a Bot has that nothing else in the trail can
show: a stream that stops producing anything. Every other audit row is something that happened, and
this one is the absence of anything happening, which leaves no trace of its own. Ending the turn
writes `agent.stream_stalled`. Unset or `0` switches it off and nothing is watched. `.env.example`
ships `60000`, so a new clone has it on and an upgraded deployment does not acquire it unasked.

**`AGENT_TOOL_TOKEN`** exists because a framework Bot runs its own loop in its own process and still
may not reach a vendor directly. It calls the deployment that granted the tool, which is where the
grant, the policy and the audit row live. Absent, no Bot may call tools back, and it is told so
rather than quietly allowed.

That default is right for a deployment and wrong for a laptop, where it meant every granted MCP tool
was refused before it reached the grant, the boundary or the trail — and a refusal at that point is
not visible in the transcript, so a Bot reported no results rather than an error. `scripts/start.sh`
therefore generates one and writes it to `.env`, as it already does for `MANAGED_AGENT_TOKEN`. A
value already set is kept.

It is one of a pair, and they are not interchangeable: `MANAGED_AGENT_TOKEN` is the server proving
itself to a Bot, this is a Bot proving itself to the server. Rotating either means the process
holding the old one refuses every call, which is why `start.sh` restarts the server and recreates the
Bot containers on a run that mints one.

**`WORKER_SHARED_SECRET`** is the same shape of secret for a different pair: it is what the routines
worker presents to `/internal/routines/run` to prove a routine's dispatch actually came from it. The
API server refuses a handoff without one configured, and the worker refuses to start without one at
all. See [routines.md](routines.md) for what a deployment with no worker at all looks like — the
Routines page says so when nothing has swept.

Like `AGENT_TOOL_TOKEN`, `start.sh` generates this one and writes it to `.env`, once. It used to
supply a fixed default, `openbot-dev-worker-secret`, the same value every clone of this repository got,
on the argument that the endpoint it guards accepts nothing but an unguessable `routine_run_<uuid>` id:
the server re-reads the routine, the owner and the channel from its own tables rather than trusting
anything else the caller says. That held, and it was still a credential published to everybody (the
server binds no hostname, so the port is reachable like any other), and a secret that is the same on
every installation is not a secret. A `.env` that still holds the old value gets a new one on its next
start, and the worker is restarted to read it, because it keeps the one it started with. Production
deployments must set a real `WORKER_SHARED_SECRET`.

**`SERVER_INTERNAL_URL`** is read by the worker, not by the API server, so it is not in the table
above: it says where the worker's own process can reach this deployment's API, which is a fact about
where the worker runs rather than a fact about the deployment `loadConfig` describes. `start.sh` points
it at the server's own port on a laptop; the Helm chart's routines CronJob points it at the server's
in-cluster Service address.

## The provider spec file

`shared/model-providers.json` is one file, and every language in the box reads it: the TypeScript
Bots through `shared/model-providers.ts`, the Python Bots through `shared/model_providers.py`, and
any other implementation straight as JSON. The one Bot that does not is `agent-claude-sdk`, which has
no `bots` row. It has two sections: the facts per provider, and the
provider and model each Bot runs:

```json
{
  "providers": {
    "openai": {
      "label": "OpenAI",
      "key_variable": "OPENAI_API_KEY",
      "base_url_variable": "OPENAI_BASE_URL",
      "default_model": "gpt-5.5"
    }
  },
  "bots": {
    "agent-langgraph": { "provider": "openai", "model": "gpt-5.5" },
    "agent-adk": { "provider": "openai", "model": "gpt-4o-mini" }
  }
}
```

The lookup order for `BOT_PROVIDER` and `BOT_MODEL` is unchanged, and the file sits in the middle
of it:

1. the environment — how a deployment overrides what the repository decided;
2. the Bot's row in this file — what the repository decided;
3. the provider's `default_model` — what is left when neither says.

Each Bot retains its existing default: for example, `agent-mastra` uses `gpt-4o-mini`, while
`agent-langgraph` uses `gpt-5.5`. Editing a Bot's row changes that Bot's default without changing
another Bot's choice. The Python LangGraph harness also accepts `BOT_PROVIDER=google_genai` as an
alias for the spec's `google` provider.

A blank value is read as unset, which is what a compose file passing `${BOT_MODEL:-}` hands a Bot
when nobody chose a model. API keys never appear in the file: they arrive in the environment
under the `key_variable` the provider row names.

Adding a Bot in any language is adding one `bots` entry — `"agent-java": { "provider":
"anthropic", "model": "claude-sonnet-4-5" }` — after which that Bot resolves its model the same
way everything else does. A row that names a provider no `providers` entry exists for, or leaves a
field empty, stops every Bot at startup with the path of the key that is wrong, rather than at the
first model call.

Adding a **provider** is three places rather than one: a row under `providers` here, one entry to
`PROVIDER_IDS` in `shared/model-providers.ts`, and one entry to `PROVIDER_IDS` in
`shared/model_providers.py`. Each loader checks this file against its own list in both
directions, so neither the Python Bots nor the TypeScript ones start against a provider row their
own loader has never heard of, nor against a provider their own loader names when the file has no
row for it. Either refusal names the key that is wrong, at startup rather than at the first model
call, in either language.

`agent-bot` is the one Bot that pins its provider: it speaks `/v1/chat/completions` directly and
has never read `BOT_PROVIDER`, and `bots.agent-bot` supplies only its model.

## OpenAI-compatible endpoints

`OPENAI_BASE_URL` decides where an OpenAI-shaped request is answered. Unset, that is OpenAI. Set, it is any endpoint speaking the same API: a gateway in front of several providers, a proxy, or a model on hardware you control.

It moves the whole deployment rather than one Bot. The API server reads it for package built-in agents, `agent-bot` reads it for the client it constructs, and `agent-langgraph` reads it for `BOT_PROVIDER=openai`.

`OPENAI_CONTAINER_BASE_URL` overrides that value inside the Bot containers only, for an endpoint the containers reach by a different route than the host does. Unset, the containers use `OPENAI_BASE_URL` like everything else.

The other two providers work the same way under their own names, because they are different APIs rather than different URLs for this one: `ANTHROPIC_BASE_URL` and `GOOGLE_GENERATIVE_AI_BASE_URL`. All three are the names the API server already reads, so one line moves the built-in agents and the Bots together and a deployment cannot end up with half of itself pointed somewhere else.

Model names travel verbatim, so use whatever the endpoint publishes. An endpoint that namespaces its catalogue wants both halves of the name, in `BOT_MODEL` and in the tenant package's `default_model` alike.

A gateway that fronts several providers behind one key is addressed the usual way:

```sh
OPENAI_BASE_URL=https://gateway.internal/v1
OPENAI_API_KEY=...
BOT_MODEL=openai/gpt-5.6-terra
```

and in the tenant package, where the name is namespaced the same way:

```yaml
model:
  provider: openai
  credential_secret_ref: openai-api-key
  default_model: openai/gpt-5.6-terra
```

Most gateways publish a model list, which is the way to check a name before configuring it.

Two things are worth knowing before pointing a deployment at any gateway. Not every catalogue entry accepts tools, and a Bot without tool calling cannot drive its computer; the model list says which do. And `BOT_RESPONSES_API=true` needs an endpoint that implements the Responses API, not only chat completions.

## Voice dictation

Dictation inserts recorded speech into the composer for review before sending. It works with any
agent because the agent receives an ordinary text message. Audio configuration is independent of
the chat model provider; neither `OPENAI_BASE_URL` nor `OPENAI_API_KEY` is inherited.

| Variable | Meaning |
| --- | --- |
| `TRANSCRIPTION_PROVIDER` | `openai-compatible`, the first transcription adapter. Unset with all other transcription variables unset disables dictation. |
| `TRANSCRIPTION_BASE_URL` | Explicit API base URL, including the version path if required. The adapter appends `/audio/transcriptions`. |
| `TRANSCRIPTION_MODEL` | Required model name, passed verbatim to the configured service. |
| `TRANSCRIPTION_API_KEY` | Dedicated server-side bearer credential. Optional for services that intentionally require no authentication. |
| `TRANSCRIPTION_LANGUAGE` | Optional. A two-letter language code Whisper supports (`it`, `en`, ...), sent as the request's `language` field. Unset, the request is the one it always was and the service decides. Anything else stops the server at start with a sentence saying so. |
| `TRANSCRIPTION_PROMPT` | Optional, at most 500 characters. Names and terms the speaker is likely to use, sent as the request's `prompt` field. Unset, nothing is sent. |

For OpenAI, set the base URL to `https://api.openai.com/v1` and select an available transcription
model such as `gpt-transcribe`. A compatible local endpoint can instead use
`http://127.0.0.1:8000/v1` and its own model name. Compatibility with chat completions alone does
not imply transcription support. See the [OpenAI transcription guide](https://developers.openai.com/api/docs/guides/speech-to-text).

The composer shows the microphone when the service is configured. Browser microphone access needs
HTTPS or localhost. While recording, a live waveform replaces the editor and normal controls.
Press **Stop** to transcribe into the draft, **Send** to transcribe and submit, or **Cancel** to
discard the recording. **Retry** retries a failed transcription with the same selected action.
Text is appended to the current draft, preserving edits, mentions, and files. A failed send restores
the combined draft through the normal message flow. The waveform shares the recorder's microphone
stream and does not use an ElevenLabs service or credential.

The browser stops recording at two minutes. Uploads are limited to 10 MiB, and provider requests
time out after 60 seconds. There is at most one active transcription per user and eight per server
process. These are concurrency limits, not a distributed usage quota; deployments requiring spend
quotas should also enforce them at their audio gateway. Provider failures never switch to another
service. OpenBot keeps audio in memory only, retaining a failed recording in the browser for retry
until cancellation or navigation. Your configured provider's retention policy still applies.

### Local Whisper

Dictation can run on a Whisper that lives beside the stack, so the recording never leaves the
computer and no key or cloud service is involved. It is off by default. To turn it on, add one
line to `.env` and start again:

```
FREEDUET_DICTATION=local
```

`scripts/start.sh` then starts a `whisper` service ([whisper.cpp](https://github.com/ggml-org/whisper.cpp)
`v1.9.5`, on the CPU) and, only when you have set none of `TRANSCRIPTION_PROVIDER`,
`TRANSCRIPTION_BASE_URL` and `TRANSCRIPTION_MODEL`, writes the three of them once, pointing at it
(`http://127.0.0.1:4240/v1`, model name `local-whisper`). If you set any of the three yourself, nothing
is written and yours stay. Without `FREEDUET_DICTATION` the stack is exactly what it was.

| Variable | Meaning |
| --- | --- |
| `FREEDUET_DICTATION` | `local` switches the local Whisper on. Unset, empty or `off` is today's behaviour. Anything else is refused. |
| `FREEDUET_WHISPER_MODEL` | One of the models below. Default `large-v3-turbo-q5_0`. A name that is not on the list is refused at start. |
| `WHISPER_PORT` | The port the service listens on, on `127.0.0.1` only. Default `4240`. |
| `WHISPER_THREADS` | Threads the service uses. Unset: half of the computer's hardware threads, at least 4 and at most 16 (whisper.cpp's own default is 4, however big the computer is). The service log says the number it took. |
| `WHISPER_BEAM_SIZE` | Unset: greedy decoding, whisper.cpp's own default. A number of 2 or more switches to beam search of that size: slower, sometimes a little more exact. Measure with the proofs below before keeping it. |
| `WHISPER_VAD` | `on` (the default) or `off`. Voice-activity detection: the service cuts the audio to the stretches that are speech before Whisper decodes anything, so silence and room noise are never turned into invented words. `off` is the way out if it ever cuts off speech for you. |

| Model | Download | Notes |
| --- | --- | --- |
| `large-v3-turbo-q5_0` (default) | 574 MB | OpenAI's `large-v3-turbo` (large-v3 with a shortened decoder), quantised to 5 bits: the smallest download of the large family. |
| `large-v3-turbo` | 1.6 GB | The same model unquantised (16 bits). |
| `small` | 488 MB | The `small` model. whisper.cpp lists about 850 MB of memory for it. |
| `base` | 148 MB | The `base` model, for a very small computer. whisper.cpp lists about 390 MB of memory for it. Fewer parameters: expect more mistakes. |

Memory and speed of the two large models are not stated here because they were not measured:
whisper.cpp's own table lists about 3.9 GB for the `large` family, and the run in the next section
reports the time per request on your computer.

The first start downloads the model once, into the Docker volume `whisper-models`, over https from
the model's own repository (`huggingface.co/ggerganov/whisper.cpp`). Every model is checked against
a SHA-256 written in the repository (`openbot/shared/whisper-models.ts`, with where each value was
read). A file that does not match is deleted and the service stops with one sentence; nothing
unchecked is ever loaded. Until the download has finished the microphone is there but answers that
it cannot reach the service; later starts reuse the file. The image is built on the computer that
runs it (`docker compose --profile whisper build whisper`), so it is not moved between an x86 and an
ARM machine.

What to know:

- The service listens on `127.0.0.1` and has no sign-in. Anything that runs on the same computer can
  send it audio, and can stop it (whisper.cpp's `/load` endpoint can be made to exit the server; run
  `start.sh` again to bring it back). It does not publish a port to the network, and it must not be
  put on one.
- The language is told to the service, because detecting it costs a second pass over the audio:
  measured at 4 threads, 17.26 s with detection against 8.64 s with `it`, the same 2.9% word error
  rate. The order is: `TRANSCRIPTION_LANGUAGE` if set; otherwise the browser's language (the app
  has no language setting of its own), sent with the recording as its two-letter primary subtag and
  checked on the server against Whisper's list (anything else is dropped); otherwise the service
  detects it. This applies to the local service only. A person whose browser is in English and who
  dictates Italian should set `TRANSCRIPTION_LANGUAGE=it`. `TRANSCRIPTION_PROMPT` helps with names.
- It runs with `--suppress-nst` (no `[music]` or `(applause)` markers in the text) and with
  voice-activity detection **on** (`WHISPER_VAD`, a small Silero model of 0.9 MB, downloaded and
  checked like the Whisper one). Without it, Whisper models invent a phrase on silence: measured here,
  "Thank you." and "Grazie a tutti." on digital silence and "." on room noise, and the service's own
  no-speech number was 0.000 on every segment, so nothing can be filtered on it. With it, every
  silent case came back empty and the speech was kept. A recording with no speech is the empty
  string, and the composer says "No speech was detected", the same for every service. The detector's
  own settings are left at whisper.cpp's defaults (threshold 0.5, minimum speech 250 ms, minimum
  silence 100 ms, speech padding 30 ms). One caution: detection together with a vocabulary prompt
  (`TRANSCRIPTION_PROMPT`) on dictation with long pauses is the combination to watch; the `--silence`
  proof has a pause case for it.
- A recording is at most two minutes, as everywhere, and the service runs on the CPU only.
- The microphone needs https or `localhost`. Opened from a phone at `http://<computer>:3010`, the
  browser does not offer a microphone at all, and the button says so when it is pressed. Two ways
  out: use the app on the computer itself, or put it behind https (a reverse proxy with a
  certificate, or a tunnel that gives an https address) and open that address on the phone.
- What is sent is the audio, the model name and the two optional fields above. The API server keeps
  the audio in memory for as long as a request takes. The service writes each recording to `/tmp` in
  its container, which is held in memory (`tmpfs`), while it converts it, and removes it right after.

#### What it measured

One computer (16 threads given to the service), 100 clips of the Italian FLEURS test split, language
detected by the service, through the product's own adapter. Time is per request; the length of the
clips was not recorded in these runs (`wer.ts` now prints their median next to the time).

| Model | Word error rate | Median time | 95th percentile | Memory |
| --- | --- | --- | --- | --- |
| `large-v3-turbo-q5_0` (default) | 2.8% | 9.78 s | 17.42 s | 783 MB |
| `large-v3-turbo` | 2.9% | 8.01 s | 8.79 s | 1.75 GB |
| `small` | 7.9% | 1.83 s | | |

The two large models are equally accurate on read Italian; the 16-bit one is a little faster and much
steadier (95th percentile) at twice the memory and three times the download. `small` is five times
faster and makes almost three times the mistakes. Threads on the default model (30 clips): 8 threads
14.14 s, 16 threads about 9.8 s, 32 threads 10.92 s, which is why the default stops at 16. With the
language told (`it`) the wait halves, see above. These are one computer's numbers: run the proofs on yours.

#### Proving it on your computer

Three checks, and one in the browser, run on the maintainer's computer and not in CI: they need the
real model and a public test set (the Italian test split of
[Google FLEURS](https://huggingface.co/datasets/google/fleurs), CC BY 4.0), which is downloaded on
first use into `evals/dictation/.cache/` (git ignores it, about 660 MB; `tar` must be installed).
Run them from the repository root with the service up. `bun --env-file=openbot/.env` gives them the same
`TRANSCRIPTION_*` settings the server has. Each prints a report and writes it to
`evals/dictation/reports/<date>-<label>.{json,md}`; the exit code is `0` only when every check
that ran passed.

```
# 7a. Word error rate on 100 clips, with the median and 95th percentile time per request, the median clip length and the ten worst lines.
# Add --language it to send the language, as the app does for an Italian browser
bun --env-file=openbot/.env evals/dictation/wer.ts --model-label large-v3-turbo-q5_0

# 7b. Five clips as WAV, as webm/opus and as mp4/aac, as the browsers send them (ffmpeg on the PATH, or else the one in the built whisper image through Docker)
bun --env-file=openbot/.env evals/dictation/wer.ts --formats --model-label large-v3-turbo-q5_0

# 7c. Silence and low room noise, 5 s and 30 s each: every transcript must be empty; speech must survive silence and pauses
bun --env-file=openbot/.env evals/dictation/wer.ts --silence --model-label large-v3-turbo-q5_0

# 7d. The whole path in Chrome: a fake microphone plays three clips, the text must reach the message box
bun --env-file=openbot/.env evals/dictation/freeduet-dictation-e2e.ts --app http://localhost:3010
```

7a reports a number and fails only with `--max-wer <percent>`, because what is good enough is for you
to decide once you have seen it. 7b fails when a compressed form is worse than the WAV by more than two
WER points. 7c fails on any text for silence or noise, and when speech does not survive: 2 s of a clip then 10 s of silence, one clip with a 3 s pause in its middle (no more than 2 points worse than the clip alone), and two clips with 5 s of silence between them (at least half of each sentence's words back). 7d fails above 25 percent over its clips (`--max-wer`), or when
the app shows an error. The word error rate counts words with the rules written at the top of
`evals/dictation/metrics.ts` (lower case, no punctuation, numbers not rewritten, so it is slightly
pessimistic). 7d starts a Chrome (`--chromium <path>` or `E2E_CHROMIUM` when it is not the installed
one) and needs no sign-in in the default single-user mode; when the app asks for one, put the `Cookie`
header of a signed-in browser in `E2E_COOKIE`. It is read from the environment, never printed and never
written anywhere.

Dictation is separate from live voice calls and does not enable them automatically.

## The person's language (FreeDuet)

| Variable                   | Meaning |
| -------------------------- | ------- |
| `FREEDUET_PERSON_LANGUAGE` | Optional. A two-letter language code, from the same list as `TRANSCRIPTION_LANGUAGE` (`it`, `en`, ...). Unset, nothing changes. Anything else stops the server at start with a sentence saying so. Restart the server after changing it. |

A member answers a message in the language it is written in. In a turn nobody wrote (a check-in, a
routine, the morning brief, the first day's opening request, a report coming back from a colleague) that rule
names no language, and the member wrote English to a person who reads Italian. With this set:

- every run sent to agent-freeduet carries the language, and the member is told in its runtime notes to
  write everything the person will read in it, cards and their titles included, and to answer in the
  person's own language when they write in another;
- the few fixed sentences the server itself writes in those turns come out in Italian when the
  setting is `it`: the reasons the morning brief gives for mail it sorted by rule, what it says it could
  not sort or did not read, and the "From ..." line under a suggestion in a push, a Slack line or a
  text. The model that sorts the rest of the brief's mail is told to write its reason in the language.
- the app draws these things in the language when it is `it` (English for any other code): the morning brief
  card, the suggestion card, the line above a check-in, the browser notification a check-in raises ("..., and 2
  more"), the running line of the morning brief and of a task offer ("Reading your mail and calendar", "Adding a
  task", and the pill under the header's orb, which says the same words), and the example brief of the
  onboarding demo. The server tells the app the code on `/api/capabilities`, so a restart of the server is all it
  takes; the rest of the interface stays English. The browser keeps the last code the server gave (two letters,
  nothing else) so that the first paint of a card is already in the language while the request is out; the
  server's answer always replaces it, and an unset setting removes it.

What it does not do:

- **One language for the whole deployment.** FreeDuet is self-hosted, usually for one person, and the app
  has no per-person language. A deployment shared by people who read different languages needs a
  per-person setting, which this is not.
- **Only members served by agent-freeduet are told.** With the router off (`FREEDUET_ROUTER=off`, built-in members) they have the prompt's fallback only: the language of the person's latest messages. The server's own sentences follow the setting in both modes.
- **Fixed sentences exist in English and Italian only.** Any other code still tells the member the
  language, and the member writes in it, but the server's own sentences stay English.
- **The rest of the app's interface stays English**: the menus, settings, sheets, every other tool line and
  every other phrase of the pill, and buttons such as "Message Iris". Translating the interface is a separate
  job (docs/M1_PLAN.md D26).

To see it on a running stack: set the line in `.env`, restart the server (`bash scripts/start.sh`), then
trigger a check-in or open the app on a new day for the morning brief.

## Live voice calls

The waveform button in an existing channel opens a floating call widget. The realtime voice model
handles conversation, advice, and brainstorming directly, using the selected agent's identity.
Requests needing tools, connected accounts, current facts, or specialist work are delegated to that
channel's existing agent. Delegated requests, agent replies, tools, and generated interfaces use the
normal AG-UI thread. The voice model speaks the returned result and continues the conversation.
Joining includes recent thread messages and previous voice chats, capped at 12,000 characters.

Ending a nonempty call saves its text transcript to the database and creates a compact, expandable
Voice chat card in the same channel. A separate summary request uses the deployment's default chat
model and its existing credential: OpenAI-compatible or Anthropic API keys, Claude or ChatGPT plan
sign-in, or the deployment's Google/xAI OAuth proxy. It does not need a separate OpenAI key when
another provider is selected. Plan summaries use an isolated conversation with no tools. A failed
summary leaves the saved transcript available with a retry button. A successful retry updates the
sidebar preview only while that call is still the latest activity. Interrupted answers are marked
as interrupted rather than treated as fully heard.
Later voice calls and typed agent requests receive the saved voice context. Voice cards are stored
separately from AG-UI messages; ordinary voice conversation does not trigger an agent run.

The browser temporarily keeps unconfirmed transcripts in a local outbox scoped to the signed-in
user, so a failed save or closing the tab can be recovered on returning to the channel. Confirmed
saves are removed from that outbox. No call audio is recorded by OpenBot.

| Variable | Meaning |
| --- | --- |
| `VOICE_PROVIDER` | `openai-realtime` or `xai-realtime`. All voice variables unset disables calls. |
| `VOICE_MODEL` | Required realtime voice model available to your provider account. |
| `VOICE_API_KEY` | Required server credential. Set explicitly; no chat or dictation credential is inherited. Bun `.env` files can explicitly reference `$OPENAI_API_KEY` or `$XAI_API_KEY`. |
| `VOICE_NAME` | Provider voice name; defaults to `marin` for OpenAI or `ara` for Grok. |

OpenAI uses WebRTC, with an authenticated OpenBot endpoint exchanging the browser's SDP offer
using server-owned session configuration. Grok uses WebSocket PCM audio at 24 kHz; OpenBot mints
a short-lived client credential and returns the configured session. Permanent keys stay on the
server. Microphone audio travels directly between the browser and the chosen voice provider.
These are separate transports behind one call interface; an OpenAI-compatible transcription API
does not imply realtime voice support.

Calls require HTTPS or localhost, microphone permission, and browser audio playback. You can mute,
minimize, or end the call. Joining is silent: the agent waits for you to speak. Mute affects only
your microphone; you can still hear the agent. The compact widget shows both participants, with
optional live captions in call settings. Speaking interrupts audio playback. Agent actions already started
continue until completion or the stop button in chat is pressed; hanging up does not undo work.
A second agent request while the thread is busy is refused with an explanation rather than run
concurrently. Existing typed-message queuing remains available. Switching channels or leaving the
page ends the call, and calls do not automatically reconnect or repeat actions. The browser ends
calls after fifteen minutes; this is a UX limit, not an enforceable provider spending quota.

Configuration enables the voice call button but does not prove provider/model availability. Connection
failures appear in the widget while text chat remains available. The call endpoint verifies channel
membership and limits connection attempts. OpenBot does not record call audio; provider retention
policies apply. See [OpenAI WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc) and
[Grok Voice](https://docs.x.ai/developers/model-capabilities/audio/speech-to-speech).

## Authentication

| Variable                     | Meaning                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `OPENBOT_SINGLE_USER`        | One fixed administrator and no sign-in. **Required** when no identity provider is configured, or the deployment refuses to start. Refused on a public address. Ignored when a provider is configured. |
| `GOOGLE_OAUTH_CLIENT_ID`     | Google OAuth client id.                                                                |
| `GOOGLE_OAUTH_CLIENT_SECRET` | Google OAuth client secret.                                                            |
| `MICROSOFT_OAUTH_CLIENT_ID`  | Microsoft Entra ID application id.                                                     |
| `MICROSOFT_OAUTH_CLIENT_SECRET` | Microsoft Entra ID client secret.                                                   |
| `MICROSOFT_OAUTH_TENANT_ID`  | Directory to admit. `common` by default, which admits personal accounts too; a GUID admits one directory. |
| `OKTA_OAUTH_CLIENT_ID`       | Okta client id.                                                                        |
| `OKTA_OAUTH_CLIENT_SECRET`   | Okta client secret.                                                                    |
| `OKTA_OAUTH_ISSUER`          | Which Okta, for example `https://example.okta.com/oauth2/default`.                     |
| `BETTER_AUTH_SECRET`         | At least 32 characters. Required with any provider.                                    |
| `BETTER_AUTH_URL`            | Public API server base URL, where OAuth callbacks return. Required with any provider.  |
| `TRUSTED_ORIGINS`            | Comma-separated app origins accepted by the API, plus every host in a registered OIDC provider's discovery document. |
| `INITIAL_ADMIN_EMAILS`       | Comma-separated administrators. **Required** with any provider.                        |
| `OPENBOT_PUBLIC_URL`         | Public address of this API. Defaults to `BETTER_AUTH_URL`.                              |
| `OPENBOT_APP_URL`            | Where the browser app is served. Defaults to the first `TRUSTED_ORIGINS` entry.          |
| `SIGNIN_ALLOWED_EMAIL_DOMAINS` | Comma-separated email domains admitted at sign-in. Empty means no opinion. Exact, no wildcards. |
| `SIGNIN_ALLOWED_EMAILS`      | Comma-separated exact email addresses admitted at sign-in. Empty means no opinion. An address must pass this list and the domain list. Every `INITIAL_ADMIN_EMAILS` address must be on it. |
| `OPENBOT_ORGANIZATION_AUTH_URL` | An OpenBot deployment that verifies employee identity and roles. Decides sign-in ahead of `OPENBOT_SINGLE_USER`. |

> **FreeDuet:** `CLAUDE_CODE_OAUTH_TOKEN` is not accepted. The server drops it at start-up, compose
> does not pass it on and the Claude Agent SDK harness refuses it, because storing a Claude plan token
> breaks Anthropic's terms. See `docs/PROVIDERS.md` at the repository root.

**Some variables belong to the desktop app, not to you.** A desktop installation writes these into
its own deployment's `.env` and owns their values: `OPENBOT_MODEL_OAUTH_FILE`, `CHATGPT_AUTH_FILE`,
`CLAUDE_CODE_OAUTH_TOKEN` (ignored by FreeDuet), and the `PICKED_HARNESS_*` names that describe the Bot picked during setup
(`PICKED_HARNESS_IMAGE`, `PICKED_HARNESS_URL`, `PICKED_HARNESS_PORT` and the rest). `PICKED_HARNESS_SOURCE` says which kind it is: `installed` for the published harness image the desktop installs, or `byo` for an AG-UI endpoint the person already runs. With a model plan chosen for built-in Bots, `byo` is refused, because the plan needs the installed harness. The server reads
`PICKED_HARNESS_IMAGE` and `PICKED_HARNESS_URL` to hand that Bot `MANAGED_AGENT_TOKEN`, and refuses to
start when they are set without it. When a model provider is connected by OAuth rather than by key, the
desktop also points `OPENAI_BASE_URL` at OpenBot's own loopback route and sets `OPENAI_API_KEY` to a
local proxy credential rather than a provider key, so those two do not mean what the table above says
in that mode. A server you configure yourself is unaffected by all of this.

**With no provider at all, `OPENBOT_SINGLE_USER=true` is required.** A deployment that configures
nothing to sign anybody in and does not say that was deliberate refuses to start, naming what to
configure, because a public URL where every visitor is an administrator fails silently. `NODE_ENV`
does not enter into it. `.env.example` ships the line switched on, so a clone runs with no
configuration at all. `OPENBOT_DEV_NO_AUTH=true`, the flag's former name, is still honoured.

**But not on a public address.** The flag says you meant an open deployment; it does not say who can
reach it. If `OPENBOT_PUBLIC_URL`, `OPENBOT_APP_URL` or any `TRUSTED_ORIGINS` entry is an address
the public internet routes to, the deployment refuses to start and names it. Loopback is silent. A
private address is allowed and warned about once at boot, because a home server, a Tailnet, a VPN
address and a `.local` name are what this flag is mostly used for, and anybody on that network is
the administrator. A value that cannot be parsed as a URL counts as public, because nobody checked
it.

**`SIGNIN_ALLOWED_EMAIL_DOMAINS` decides who may sign in**, as distinct from who is an
administrator once in. Matching is exact with no wildcards, so `example.com` admits neither
`sub.example.com` nor `evil-example.com`, and both sides go through the same IDNA normalisation, so
a rule may be written `@Example.COM.` or in punycode and still mean what it says. Two arrangements
are refused at start-up rather than documented and hoped for: a list that normalises to nothing,
which `@` and a stray `.` both produce, because it is a non-empty list no address can match; and a
list combined with a `MICROSOFT_OAUTH_TENANT_ID` that names no directory (`common`, `organizations`
or `consumers`), because there the address the list is checked against is one the signing-in tenant
writes for itself. A production deployment that names no domains and leaves the tenant multi-tenant
is warned rather than refused.

**`SIGNIN_ALLOWED_EMAILS` decides who may sign in, by name.** The domain list lets in a whole domain,
and at a public one such as `gmail.com` that is every account there; this list names the people, as
`alice@example.com,bob@example.com`. Unset or blank it does nothing and nobody is refused who was
admitted before. Set, an address has to pass it and the domain list (each list that exists), so it
can only narrow what the domain list admits. Both sides go through one normalisation (lower case,
IDNA domain, no trailing dot) and the local part is otherwise left alone, so `a.b@example.com`,
`ab@example.com` and `a+tag@example.com` are three different addresses, and a lookalike such as
`alice@example.com.attacker.test` is not `alice@example.com`. The list is checked when an account is
made and again when a session is made for an account that already exists, so an address taken off the
list gets no new sign-in, and an address that was never on it leaves no account behind. It does not
end a session that already exists (People, Remove access does that), and it is checked against the
address the provider returns, which OpenBot does not require to be a verified one. Start-up refuses
what cannot work: a set value that names no address (`,`), an entry that is not an address (a bare
domain, `Name <a@b.c>`, two addresses with no comma, a wildcard such as `*@example.com`), an
administrator in `INITIAL_ADMIN_EMAILS` who is not on the list and could never sign in, an address
at a domain `SIGNIN_ALLOWED_EMAIL_DOMAINS` does not admit, and a `MICROSOFT_OAUTH_TENANT_ID` that
names no directory, for the reason the domain list refuses it. With no provider configured nobody
signs in and the variable does nothing.

**`OPENBOT_ORGANIZATION_AUTH_URL` names an authority, not a provider.** It must be an HTTPS OpenBot
origin, or HTTP on loopback, and a bare origin: a username, password, query, fragment or any path
other than `/` is refused at start-up. Naming one settles sign-in by itself, ahead of
`OPENBOT_SINGLE_USER`.

**Any one provider turns sign-in on**, and several may be configured at once. Each provider's id and
secret must be set together, Okta additionally needs its issuer, and any of them requires
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `INITIAL_ADMIN_EMAILS`. Every incomplete combination is
refused at start-up rather than at somebody's first attempt to sign in.

`INITIAL_ADMIN_EMAILS` is required because nothing else grants the administrator role at first: an
address it names becomes an administrator at every sign-in and cannot be demoted from the People
screen, which is what guarantees a way back in. Everybody else's role is decided there instead.

SAML and OpenID Connect providers are not configured here. They are registered while the deployment
runs, under Admin → Identity providers, and routed by email domain.

**Registering an OpenID Connect provider needs its endpoints in `TRUSTED_ORIGINS`.** Better Auth
fetches the discovery document and refuses any endpoint inside it that is not a trusted origin, which
is what stops a registration pointing the deployment at an address of somebody else's choosing. It is
every host in the document and not only the issuer, so a Google issuer also needs
`oauth2.googleapis.com` and `openidconnect.googleapis.com`; a typical Okta tenant serves all of them
from one host and needs only that. A registration refused this way names the host it objected to.

What is registered belongs to the deployment rather than to whoever registered it. Every
administrator sees the same list and can remove any of it, and a provider outlives the person who
added it. The client secret and any SAML signing material are encrypted at rest with
`KEY_ENCRYPTION_KEY`.

The redirect URI to register with each provider is `<BETTER_AUTH_URL>/api/auth/callback/<provider>`,
where `<provider>` is `google`, `microsoft` or `okta`.

`OPENBOT_PUBLIC_URL` and `OPENBOT_APP_URL` matter only for a connector each person connects their own account to, such as Google Drive.

`OPENBOT_PUBLIC_URL` builds the redirect URI the vendor sends somebody back to after they consent, which has to match what an administrator registered with that vendor character for character — so it comes from configuration rather than from the incoming request. Most deployments never set it, because `BETTER_AUTH_URL` is already the same public address. With neither, the Plugins page says the deployment cannot complete a consent flow, and no account can be connected.

`OPENBOT_APP_URL` is where the callback sends the person afterwards. It is a separate setting because the app and the API are separate addresses: locally the app is Vite on `3010` and the API is `3001`, so a relative redirect would land on the API, which serves no pages. A deployment serving both from one origin can leave it unset.

A [Composio](plugins/composio.md) app needs `OPENBOT_APP_URL` and nothing else of the two: the consent lives at the broker, so no redirect URI of ours is registered anywhere, but the address Composio returns somebody to has to be absolute and this is where it comes from. Connecting a brokered account refuses where it resolves to nothing, rather than sending somebody to a consent screen with no way back.

### Where it listens

**With no sign-in, only this machine can reach it.** `OPENBOT_SINGLE_USER` makes whoever reaches
the port the administrator, so the API server listens on 127.0.0.1 and ::1, and the app's dev,
preview and installed servers, which pass `/api` on to it, do the same. On Linux the server also
listens on Docker's bridge address (`docker0`), which is where the Bots' containers reach this
machine at `host.docker.internal`; Docker Desktop carries that to loopback itself. With a sign-in
provider the server listens on every interface, as it always has, because every route asks who is
calling.

**With no sign-in and nothing opened beyond this machine, only loopback is the administrator.** A
request whose connection comes from 127.0.0.0/8 or ::1 is the person; one that arrives from any
other address, such as a container on the Docker bridge, is not, and a route that asks who is
calling answers 401. The address is the one the connection came from, and no header is read for
it. What a container may still do is what it can prove: a Bot's callback with its tool token, and
the worker with its secret. `OPENBOT_HOST` is the exception below. Docker Desktop delivers a
container's calls from loopback, so there the address alone is not enough, and the next paragraph
is what tells a container from you.

**On this machine's loopback, the administrator is also the one who holds this installation's
secret.** `scripts/start.sh` writes `FREEDUET_INSTALL_SECRET` to `.env` the first time it runs (an
install from before this gets one on its first start after the update, which restarts the server).
Your browser holds it as a cookie that only a one-time link sets: that first start opens the link by
itself, and `bash scripts/open.sh` opens one for another browser, or for this one after its cookies
were cleared. Nobody types or pastes anything. The secret is in no URL, no log, no container's
environment and no folder a Bot's computer can reach, and the calls that carry their own credentials
(the Bot's callback, the worker) are not asked for it. A request from loopback without it, such as
a container's on Docker Desktop, answers 401 `pairing_required`. The cookie is for `localhost`, so
`127.0.0.1` asks to be paired again. A server started by hand with no `FREEDUET_INSTALL_SECRET`
keeps the loopback rule alone and says so at boot; one opened with `OPENBOT_HOST` asks nothing new. A
deployment with sign-in uses the same secret for a different question, in the next paragraph. To make a new
secret, delete the line and run `scripts/start.sh`: every browser is paired again.

**With sign-in and an installation secret, a signed-in browser that is not paired with this computer is a
remote session, and it is limited.** Sign-in says who you are; the secret says where you are. A browser that
holds the cookie above was paired on the computer FreeDuet runs on, and a session in it is at the computer: it
can do everything it could before. A session in any other browser, such as a phone reaching the app through a
tunnel or a reverse proxy, is remote. A remote session can read your conversations, chat with the members, see
a whole approval request and allow it once or deny it. It cannot change Full access (either setting), approval
rules, settings or standing instructions, connected accounts and apps, sharing, secrets or saved sign-ins; it
cannot pair a browser, use the admin screens, drive a member's computer, set up routines or triggers, or reach
anything added to FreeDuet later until that is listed. Each refused call answers 403 with one sentence that says
to do it at the computer. Of the approval requests, a remote session answers only an ordinary one, with allow
once or deny: not allow always, not one that is yours to do (a password, a security setting, a payment), not a
routine, not Full access, not connecting an app. The refused request stays waiting at the computer. The list is
in `openbot/server/src/auth/remote-limits.ts` and its reasons are in `docs/design/phone-and-remote.md`, section 3.5.
Nothing in a header, the browser's name, the address it connects from or a tunnel in front of the server can
make a request paired; only the cookie can, and the cookie signs nobody in.

*To pair a browser with sign-in on*, sign in to FreeDuet in that browser as an administrator, then on the
computer FreeDuet runs on run `bash scripts/open.sh`. It asks the server for a link that is good once and for
two minutes and opens it at the app's own address (`OPENBOT_APP_URL`, else the first of `TRUSTED_ORIGINS`, else
`OPENBOT_PUBLIC_URL`, else `BETTER_AUTH_URL`), so the link is opened where the session is.
Open the app at that address and not at another name for this machine: the session and the cookie belong to one
host. The same command pairs another browser at the computer. A phone is not paired, by design. *An installation
that already had sign-in:* its secret was written by `scripts/start.sh` on the first start after D28, and no
browser holds the cookie, so after the update every browser, the administrator's at the computer included, is
remote. They see the app load, conversations and chat work and ordinary requests can be answered once; any
other screen answers with the sentence. Run `bash scripts/open.sh` once in the administrator's browser. *In a
deployment several people use,* every person is remote unless their browser is paired, and only an administrator
at this machine can pair one. A deployment with sign-in and **no** `FREEDUET_INSTALL_SECRET` is not limited at
all: nothing could tell one browser from another, and the boot log says so. *A chat a remote session starts*
never has Full access (either setting) or the typed-recipient shortcut, and none of your saved rules or the
reviewer's "proceed" lets a write through in it: every write the member makes there asks a card, with the reason
on it, and the card is answered by the rule above (allow once or deny; allow always is done at the computer). A
member's colleague asked from that chat is held to the same, and so are a member's own workspace and
commands: their card is answered at the computer, never from the phone. A member in that chat reads what it
remembers and changes none of it: it cannot add, edit or forget a memory. Posting to a group conversation is
refused from a remote session for now, because a group's message is queued and carries no mark of where it
came from.

**With no sign-in, a request from this machine is answered only under this machine's own names.**
A page on the internet can point its own name at 127.0.0.1, and the browser then sends the person's
reads to this server as if the page were theirs. So a request whose connection comes from loopback
must name `localhost`, an address of 127.0.0.0/8, `[::1]` or `host.docker.internal` in its `Host`
header (any port, any capitalisation, one trailing dot), or a host of `OPENBOT_PUBLIC_URL`,
`OPENBOT_APP_URL` or `TRUSTED_ORIGINS`; anything else, or no `Host`, gets 421 with a message that
names `TRUSTED_ORIGINS`. To open FreeDuet at another name on your own network, put that origin
there (for example `TRUSTED_ORIGINS=http://nas.local:3010`) and restart. A public name cannot be
set with no sign-in at all (the server refuses to start); reach it from afar with a sign-in
provider, where this rule does not apply. A deployment with sign-in, one opened with `OPENBOT_HOST`,
and a connection from the Docker bridge are not changed.

`OPENBOT_HOST` changes that for both. Set it to `0.0.0.0` to listen on every interface, or to a
comma-separated list of addresses. With no sign-in, everybody who can reach those addresses is the
administrator, and the server says so at every boot. The container image sets `0.0.0.0`, because a
container's loopback is its own and a published port reaches only what listens beyond it; who can
reach the container is then what `docker run -p` publishes it on. `scripts/start.sh` hands the
setting from `.env` to the app, which reads only its own environment.

**Only this deployment's own pages may change anything.** Every state-changing `/api` request and
every WebSocket must come from one of this deployment's origins (`OPENBOT_PUBLIC_URL` or
`BETTER_AUTH_URL`, `OPENBOT_APP_URL`, each `TRUSTED_ORIGINS` entry, the loopback addresses of
`APP_PORT` and the server's own port, or the IP address the request came to), or from something that
is not a browser page and so sends no `Origin`. A body must be JSON or an upload. A page opened at a
name none of those lists is refused with 403; add its origin to `TRUSTED_ORIGINS`.

### Secrets the one-command start makes

Until D39 `scripts/start.sh` started on values published in this repository: the same computer token,
supervisor token, worker secret, database password and vault key on every installation. It now makes its
own for each, once, the first time it runs, writes them to `.env` (readable by you alone) and prints none
of them. A later start finds them and does nothing.

| Setting | Made | For |
| --- | --- | --- |
| `SUPERVISOR_TOKEN` | 32 random bytes, hex | The server's calls to the supervisor, and the key each Bot's own computer token is made from ([Each Bot's computer has its own token](#each-bots-computer-has-its-own-token)) |
| `COMPUTER_TOKEN` | 32 random bytes, hex | The server's calls to the one shared computer, where there is no supervisor |
| `WORKER_SHARED_SECRET` | 32 random bytes, hex | The routines worker's call to `/internal/routines/run` |
| `POSTGRES_PASSWORD`, `DATABASE_URL` | 24 random bytes, hex | The database Compose starts, and the address that carries its password |
| `KEY_ENCRYPTION_KEY` | 32 random bytes, base64 | What stored credentials, saved logins and company sign-in secrets are sealed with |

A value you set is yours. In the environment it is used as it is and written nowhere. In `.env` it is
kept, unless it is exactly one of the values this repository used to publish (`openbot-dev-computer-token`,
`openbot-dev-supervisor-token`, `openbot-dev-worker-secret`, the all-zero key and
`postgres://openbot:openbot@localhost:5432/openbot`): an older start wrote those for you, and they are the
same on every installation. A `DATABASE_URL` that names another password, user, host or database is never
changed.

**An installation that already has the old values** gets new ones on its next start and keeps its data.
The three tokens are replaced, and the Docker services and Bots' computers that held them restart. The
database keeps its data and its volume: its password is changed on the running database first, and `.env`
says so only once that worked; if it cannot be changed, the run says so in red and goes on with the old one.
The vault key is replaced only when the database holds nothing sealed with it; otherwise it stays, and
`start.sh` says so on every start, because a new key would make every saved login and connection unreadable.
The server and the routines worker restart once. `docs/M1_PLAN.md` section 22 has the steps in order.

To make a new token, delete its line and run `scripts/start.sh`. Do not delete `KEY_ENCRYPTION_KEY` on an
installation with saved logins or connections: it makes a new key and leaves what was saved unreadable.

**An installation that holds saved logins or connections and still has the example key** is told so in red at
every start. `bun scripts/rekey-vault.ts`, typed in this folder with FreeDuet stopped, seals them again with a key
made for this installation. With `--yes` alone it only checks: it opens every saved secret with the current key and
reports counts. With `--apply --yes` it first saves a backup next to `.env` (it needs `pg_dump`, or the Compose
database running), then seals every saved login, connection and sign-in secret again in one step that is undone
completely if anything fails, checks that each opens with the new key, and only then writes the key into `.env`.
It refuses while FreeDuet's server answers or anything else is connected to the database, and it never prints a
secret. The steps, what it leaves behind and how to go back are in `docs/design/vault-rekey.md`.

### SCIM provisioning

A directory such as Okta or Entra ID can create, update and remove people through SCIM 2.0 at
`<BETTER_AUTH_URL>/api/auth/scim/v2`. It is off while `SCIM_BEARER_TOKEN` is unset.

| Variable                 | Meaning                                                                                                     |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `SCIM_BEARER_TOKEN`      | The token the directory sends as a bearer token. Setting it switches SCIM on.                              |
| `SCIM_BEARER_TOKEN_NEXT` | Optional second token accepted beside the first, so the directory can move to a new one before the old one is removed. |
| `SCIM_CONNECTION_ID`     | The name of the directory connection. Defaults to `directory`.                                             |

A person the directory creates gets the `user` role, or `admin` when their address is in
`INITIAL_ADMIN_EMAILS`, and still signs in through the company's identity provider: SCIM creates no
password. Their directory groups become their OpenBot groups, which per-group capability switches
and network policies read. Deactivating or deleting someone in the directory ends their sessions,
deny-lists the address, retires the connector credentials they granted and their linked accounts
(see Linked accounts), and stops their Bots' computers. Reactivating them lifts a deny-list entry
SCIM wrote, never one an administrator wrote.

## One Bot handing work to another

| Variable                   | Meaning                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `BOT_HANDOFF_MAX_DEPTH`    | How many Bots deep a chain may go. `0` switches the capability off entirely. Default `1`.    |
| `BOT_HANDOFF_MAX_PER_RUN`  | How many other Bots one run may address. Default `3`.                                        |

Both refuse rather than truncate, and both are refused at start-up if they are not whole numbers of
zero or more: a deployment that typed `two` and silently got the default would believe it had set a
cap.

Which Bots may address which is a grant, not a variable, and no Bot may address any other until one
is made. It is made on the Bot's own page: open it from **Bots**, choose **Skills and access**, and switch on each Bot under
**Bots it may ask**. The pair is directional: that list is who this Bot may ask, not who may ask it,
so letting them ask each other is two switches. Only an administrator may change it; anyone who can
see the Bot can read it.

With both caps above at zero the screen says the capability is switched off, because a grant made
then is a row nothing will read.

## Slack and Microsoft Teams (OpenTag pairing)

OpenBot reaches people in Slack and Teams through [OpenTag](https://github.com/CopilotKit/OpenTag),
the open-source Channels SDK front. OpenTag calls OpenBot as its AG-UI agent; OpenBot does not hold a
Slack app of its own.

| Variable                        | Meaning                                                                                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OPENTAG_SHARED_SECRET`         | Enables the pairing. At least 32 characters. OpenTag must send `Authorization: Bearer <secret>` (its `AGENT_AUTH_HEADER`), and OpenBot sends the same header on proactive posts. |
| `OPENTAG_URL`                   | OpenTag's base URL, for messages sent when no Slack turn is open (replies after an approval, responsibility progress, questions). Without it those sends fail visibly in the outbox, and Slack triggers are refused because channel membership cannot be checked. |
| `OPENTAG_BOT_ICON_URL_TEMPLATE` | Optional `https` PNG URL with `{seed}` (the Bot's avatar seed) or `{agentId}`, used as the Bot's Slack icon on proactive posts.                                                    |

Point OpenTag's `AGENT_URL` at `<public URL>/api/delivery/webhooks/opentag/agent`. A person links
their Slack or Teams identity from a Bot's page, under **Reaching you**: OpenBot shows a one-time `link <code>` message,
valid for ten minutes, which they send to the OpenTag app. After that, only that person's messages
reach their chosen Bot, in their own OpenBot conversation, with learning, governance, approvals and
audit on every turn. Anyone unlinked is told how to link and nothing runs. Approval requests appear
as OpenTag approval cards (allow once, always allow, cancel) and are decided through the approvals
service as the linked owner; a reply to a Bot's question answers that question.

The former direct Slack settings (`SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `SLACK_BOT_TOKEN`,
`SLACK_TEAM_ID`, `SLACK_SIGNING_SECRET`) are refused at start-up; unset them.

SMS through Twilio honours Advanced Opt-Out: `STOP` (and Twilio's other opt-out keywords) marks the
number opted out, later messages show `opted_out` in the delivery history instead of being sent, and
`START` resumes. Twilio sends the confirmation reply itself, so OpenBot does not.

## Linked accounts

OpenBot keeps a record of a person's accounts at outside providers, such as their GitHub account
or their Slack user. Each provider is a row on `/connections`, beside the apps, listed when the
person has linked it or this deployment can link it. The row opens the provider's own page
(`/connections/github`, `/connections/slack`), whose **Your account** section shows the link with a
**Disconnect** button, or **Connect** where it can be linked. GitHub's page also lists the
repositories whose events can start a responsibility, and links to a Composio GitHub app where one is
enabled, which is then left out of the list so GitHub appears once. Disconnecting removes the link and revokes
OpenBot's stored copy of any token kept with it, and is audited. For GitHub, the grant itself stays
at GitHub until the person revokes it under GitHub, Settings, Applications.

See "Linking Slack and GitHub accounts" below for setting up each provider. An integration proves an
account in one of two ways: by the provider's own sign-in, or by a one-time code that OpenBot issues
to the signed-in person and that they send from their chat account. Whoever sends the code gets that
chat account linked to the person it was issued to, so treat it like a password and do not share it.
It is valid for ten minutes and works once, and issuing a new code for the same provider invalidates
the earlier one. An outside account links to one OpenBot user at most. Linking a new account at a
provider and workspace replaces the person's earlier link there and revokes its token.

Removing a person, whether an administrator does it or a SCIM deactivation does, retires their
links. Their unused link codes are deleted, any token stored with a link is revoked, and each link is
marked as needing reconnection. The links are kept, not deleted, so the outside account still
resolves to the removed person and is refused rather than treated as an unlinked guest. Each retired
link is recorded in the audit trail.

### Linking Slack and GitHub accounts

Slack is offered only where the OpenTag Slack webhook is set up (the pairing above, so
`OPENTAG_SHARED_SECRET` must be set) and the server can redeem identity codes. The person clicks
**Connect** on Slack's page, which shows a message of the form `link <code>`, and sends it to the
OpenBot app in a direct message within ten minutes. A code sent in a channel is refused and stays
valid until it expires. Teams cannot be linked this way.

GitHub uses a GitHub App. Create one under GitHub Settings, Developer settings, GitHub Apps, and set:

- The callback URL to `<public URL>/api/identity/github/callback`, where the public URL is
  `OPENBOT_PUBLIC_URL` or, if that is unset, `BETTER_AUTH_URL`. With neither set, the server
  refuses to start when `GITHUB_APP_CLIENT_ID` is present.
- "Expire user authorization tokens" on. A webhook is not required for linking.
- A client secret, generated on the App's page.

Then set `GITHUB_APP_CLIENT_ID` and `GITHUB_APP_CLIENT_SECRET`; set both or neither. People
then use **Connect** on GitHub's page while signed in to OpenBot in the same browser. The GitHub
user token is stored encrypted with the link.

After GitHub, the browser is sent back to GitHub's page under Connections, at `OPENBOT_APP_URL`, else the first `TRUSTED_ORIGINS` entry,
else the public URL. Set `OPENBOT_APP_URL` when the app and the server are on different origins, as
in local development (app on `3010`, server on `3001`); one origin needs nothing.

Reachability codes and account-link codes look alike, and Reachability's are checked first. A
Reachability `link <code>` binds a conversation for delivery and is not recorded as a linked
account; a `link <code>` from Slack's page under Connections links the Slack user.

## Two ways to connect Gmail

Gmail and Google Calendar have two entries under Connections. A person uses whichever suits them, and
both can be connected at once: the morning brief and the setup checklist read mail and the calendar
through either, asking the OAuth connection first.

| | Gmail and Google Calendar | Gmail and Google Calendar (app password) |
| --- | --- | --- |
| Key | `google-workspace` | `google-imap` |
| An administrator | Registers a Google OAuth client and sets a public address | Turns the entry on at `/admin/plugins/google-imap`. Nothing else: no Google Cloud project, no client |
| Each person | Consents at Google | Pastes their Gmail address, an [app password](https://myaccount.google.com/apppasswords) and, optionally, the calendar's secret address in iCal format, at `/connections/google-imap` |
| Reaches Google over | The Gmail and Calendar REST APIs | IMAP and SMTP (`imap.gmail.com:993`, `smtp.gmail.com:465`, both TLS) and the iCal address |
| Limits | The Bots' tools, not the scopes: `gmail.modify` also covers reading and sending, and a client holding it could delete mail for good, which no tool does (the only removals are a move to the Bin and a move to Spam). A consent for sensitive scopes expires after seven days while the OAuth app is in testing | The Bots' tools. The app password itself reaches the whole mailbox |
| Needs | An OAuth client | 2-Step Verification on the person's Google account |

Both entries offer the same twelve tools with the same arguments and answers: `gmail_search_messages`,
`gmail_read_message`, `calendar_list_events` and `gmail_list_labels` (reads), and eight writes, so each
waits for the person's approval, apart from the cases below: `gmail_send_reply` and
`gmail_send_message` send mail, and `gmail_create_label`, `gmail_label_messages`,
`gmail_archive_messages`, `gmail_mark_messages`, `gmail_bin_messages` and `gmail_spam_messages` organise the mailbox (see below).
Nothing can delete for good, empty the Bin or Spam, block a sender, forward or move a message to another folder
(`gmail_bin_messages` moves it to the Bin, from which the person can restore it for about 30 days, and `gmail_spam_messages` moves it to Spam, which Gmail empties after about 30 days), and a
reply goes only to people already on the message it answers.

The five that organise a mailbox create a label, add or remove labels on messages named by id (at most
100 a call), take messages out of the Inbox (they stay in All Mail with their labels), mark them read
or unread and move them to the Bin (the strongest, with one stricter reviewer rule: the request itself must
say to delete, bin or trash and name which messages). Each is a write that sends nothing. When the person's own typed message of this live chat turn
asked for that change (directly with the member, or one hop through Iris), it runs with no card; the auto-review
model is always asked for these five, whatever the person's auto-review setting, and is shown only those typed
words, never an email, a tool's answer or the member's own text. In every other case it shows a card: the
request did not ask for it, the idea came from an email, a page or a tool, or the turn was spoken. The model can
be wrong in both directions, the changes are reversible in Gmail, and at most 100 messages go in a call. Where the
person pressed "Always allow" for that tool there is no card for it (Full access treats it as any other write
that is not a payment). The card says in
words what will happen and to how many messages, and lists who each is from and what it is about, read
from the mailbox by the server and not from anything the Bot said. A routine, a check-in, a remote session and a hand-off
that started in one always ask, and "Always allow" does not lift that; an approval in the inbox that names nothing never gives a Bot one of
them. With the OAuth entry they need the `gmail.modify` scope, so a person who connected before it was
added reconnects once; with the app password the mailbox is opened for writing only for the length of
one of these calls. The reasoning and the limits are in `docs/design/mail-organise.md`.

`gmail_send_message` writes a new email to one to five plain addresses, with a subject and a plain-text
body; it takes no Cc, Bcc, attachment or other field. It is asked about every time: the card shows
every recipient, the subject and the whole body, offers Allow once and Refuse, and "Always allow" is
neither offered nor honoured for it. The one exception is the person's own message: when the message
the person typed to start the turn, in their own chat, names every recipient, the email goes out
without a second card (docs/M1_PLAN.md, D27). A routine, a check-in, an address that came from a mail
or a page, and an address the member changed all still ask. So does a hand-off, unless the server
recorded that it was made in the person's own live chat turn and the person's message that started that
turn, read again from its conversation, names every recipient (D27a). The tool is granted to a
member by an administrator like any other; in the FreeDuet package only Otto has the skill that
carries it. It needs no new Google scope: `gmail.send` already allows it.

The app-password way is Gmail only. The hosts are fixed in the code, so a row edited to name another
server reaches nowhere else, and a calendar address is accepted only from
`https://calendar.google.com/calendar/ical/`. The address, the app password and the calendar address
are all kept encrypted, per person, and are never shown again: the page shows the address and whether
a calendar is attached. A password that Gmail does not accept is not saved. Disconnecting makes this
deployment forget it at once; the person deletes the app password at Google to end it there. Removing
the connector, or the person, revokes it too.

### Tools an update adds reach the member that holds the mailbox (FreeDuet)

A mailbox connected with the chat's Connect button gives the named member (Otto) the tools the catalogue
declares for the app, marked `granted_by = freeduet-automatic`. At every start, for FreeDuet's package
only, a package member whose EVERY grant on `google-imap` or `google-workspace` carries that mark is
given the declared tools it lacks: the reads and the organising writes, never a tool that sends. It
adds a tool once and writes an audit row for it. The grants for the tools that send, which Otto holds by hand, are not looked at by that rule and are never given, relabelled or changed. A non-send grant a person made by hand (one row is enough), a
tool they took away by hand, any other app, and any Bot that is not a member of FreeDuet's package are
never touched. Approving an access request in the inbox is unchanged: it gives reads only, and never
marks.

A grant gives a tool, not an approval: every write still meets the approval gate when it is used, and
a send is still turned on only in settings.

An installation from before the mark has rows without it, and nothing can know whether somebody trimmed
them, so nothing guesses. To opt a member in, run once, from the `openbot` folder, only when that
member's set on that app was never trimmed by hand (`DATABASE_URL` must be set, the same value the
server uses):

```
bun scripts/mark-automatic-grants.ts --bot inbox --server google-imap           # dry run, writes nothing
bun scripts/mark-automatic-grants.ts --bot inbox --server google-imap --apply   # marks them
```

The command refuses (exit 2, nothing changed) a Bot that does not exist or is not a member of FreeDuet's
team, and any app but `google-imap` and `google-workspace`. It marks that member's existing grants on the
app, except a row for a tool that sends, which it names and leaves exactly as it is. With `--apply` it then adds
the declared tools the member lacks, by the same rules as at start (sends play no part in them). It writes one
audit row per change, and says plainly when there was nothing to do. Design: `docs/design/connect-from-chat.md`.

## Text messages and push notifications

A provider is switched on by setting its variables and is off while none of them are set. Setting
some of a provider's variables and not all of them stops the server at start-up with
`Delivery configuration is incomplete:` and the names that are missing.

| Variable                    | Meaning                                                                                                                                                                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DELIVERY_PUBLIC_URL`       | The public origin providers call back on, such as a tunnel or an ingress. Twilio signs each request over the URL it was given, so this has to be the address Twilio was configured with. Unset, OpenBot uses `OPENBOT_PUBLIC_URL`, then `BETTER_AUTH_URL`. It must be an `http(s)` URL or the server does not start. |
| `TWILIO_ACCOUNT_SID`        | Twilio account SID. One of the four SMS settings, which are set together.                                                                                                                                                                          |
| `TWILIO_AUTH_TOKEN`         | Twilio auth token. Used to send and to check the signature on every request Twilio makes.                                                                                                                                                         |
| `TWILIO_VERIFY_SERVICE_SID` | The Twilio Verify service that texts the code a person enters under a Bot's **Reaching you** to confirm their number.                                                                                                                            |
| `TWILIO_FROM_NUMBER`        | The Twilio number OpenBot sends from.                                                                                                                                                                                                              |
| `EXPO_PROJECT_ID`           | The native app's EAS project id, a UUID. Switches on push notifications and sign-in from the native app (without it, the server does not trust the app's `openbotmobile://` sign-in redirect). A device registers only when the app reports this same project id; any other value is refused. A value that is not a UUID stops the server at start-up.                  |
| `EXPO_ACCESS_TOKEN`         | Optional. Sent as `Authorization: Bearer` on every request to Expo's push service; without it those requests carry no token.                                                                                                                       |

With SMS on, point the Twilio number's incoming-message webhook at
`<DELIVERY_PUBLIC_URL>/api/delivery/webhooks/sms`. OpenBot passes
`<DELIVERY_PUBLIC_URL>/api/delivery/webhooks/sms/status` to Twilio as the status callback on each
message it sends.

The native app in `mobile/` reads two variables of its own when it is built, from `mobile/.env`:
`EXPO_PUBLIC_SERVER_URL`, the deployment's public URL (required, `https` outside development, no
credentials or query string), and `EXPO_PUBLIC_EAS_PROJECT_ID`, the same project id as
`EXPO_PROJECT_ID` above.

## Inbound email triggers

An email trigger gets its own address, `trigger-<triggerId>@<OPENBOT_INBOUND_EMAIL_DOMAIN>`. Mail
reaches OpenBot through Amazon SES receiving: a receipt rule for the whole domain publishes to an
SNS topic, and that topic has an HTTPS subscription to `<public URL>/api/events/email/sns`. OpenBot
checks each SNS message's AWS signature and refuses any topic not listed, because a valid signature
proves AWS sent the message, not that the topic is yours. It confirms the subscription itself when
SNS asks.

| Variable                               | Meaning                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `OPENBOT_INBOUND_EMAIL_DOMAIN`         | The domain the receipt rule covers, such as `in.example.com`.                                 |
| `OPENBOT_INBOUND_EMAIL_SNS_TOPIC_ARNS` | Comma-separated ARNs of the SNS topics allowed to deliver mail.                               |

Both are needed. With either missing, the email route is not mounted, and an email trigger has no
address: its page and the Bot both say inbound email is not configured on this deployment.

A trigger that filters on `text` compares the text the mail shows. A mail too long or too involved to
be read to its end is always read in part, and never starts a trigger with such a filter; filter on the
subject or the sender for those. (FreeDuet, D465 and D468.)

## Automatic Learning

Learning is on by default; with no container assigned, nothing is collected or delivered and the
deployment still starts and chats. Until something is saved, the server assigns its Intelligence
project's `openbot` container as the default by itself once that container exists. The variables
below are optional; an administrator's saved settings under **Admin → Automatic Learning** override
them, including a saved off. See [automatic-learning.md](automatic-learning.md).

| Variable                                 | Meaning                                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| `CPK_INTELLIGENCE_LEARNING_CONTAINER_ID` | Default Learning container for this deployment's Bots. 1 to 64 lowercase letters, digits and single hyphens, or the server refuses to start. |
| `CPK_INTELLIGENCE_SKILLS_REVISION`       | An exact published skills revision to pin. Read only beside a container id. Unset follows the latest. |
| `OPENBOT_LEARNING_AUTO_ASSIGN`           | `false` or `0` stops the server assigning the project's `openbot` container automatically. On otherwise, and off whenever `CPK_INTELLIGENCE_LEARNING_CONTAINER_ID` is set. |
| `INTELLIGENCE_SERVICE_TOKEN`             | An Intelligence service token that creates the `openbot` Learning container (local evaluation installs only; see [Creating the container](automatic-learning.md#creating-the-container)). Requires `INTELLIGENCE_PROJECT_ID`. |
| `INTELLIGENCE_PROJECT_ID`                | The numeric ID of the runtime key's Intelligence project, where the service token creates the container. Set both or neither, or the server refuses to start. |
| `OPENBOT_MEMORY_SOURCE_DEFAULTS`         | On by default. Each app a person connected in their own account becomes a memory source for each Bot they talk to, if that Bot can read it. `false` or `0` stops OpenBot making them. Existing sources are left as they are. |
| `OPENBOT_PROACTIVE_DEFAULTS`             | Off by default (FreeDuet, D78). `true` or `1` makes OpenBot switch background research on by itself for a Bot a person talks to in a conversation with that Bot alone: a read-only run every 240 minutes to begin with, whose suggestions land in that conversation. Without it, research runs only for a person who switched it on for a Bot. Existing settings are not changed by this switch, and it never switches a setting back on that exists; the update that added the `enabled_by_person` column (FreeDuet, D80) switched every existing setting off once. |

## OpenTelemetry export

Every audit row is also sent as an OTLP log record over HTTP, so a SIEM or an OpenTelemetry
Collector receives the same events the **Audit** page shows, as they happen. Each record carries
`openbot.surface`: `bot`, `identity` or `control_plane`. Export never stops a request: when the
collector cannot be reached, records are dropped after the SDK's retries, and the row in PostgreSQL
is still the record.

| Variable                           | Meaning                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` | Where log records go, used exactly as written. Takes precedence over the next one.                    |
| `OTEL_EXPORTER_OTLP_ENDPOINT`      | Collector base URL; OpenBot appends `/v1/logs`. Setting either endpoint switches export on.           |
| `OTEL_EXPORTER_OTLP_LOGS_HEADERS`  | Headers for the logs endpoint, as `key=value` pairs separated by commas (for a collector's API key).  |
| `OTEL_EXPORTER_OTLP_HEADERS`       | The same, used when `OTEL_EXPORTER_OTLP_LOGS_HEADERS` is unset.                                        |
| `OTEL_SERVICE_NAME`                | The `service.name` on every record. Defaults to `openbot`.                                             |
| `OPENBOT_OTEL_EXPORT`              | `off` turns export off while an endpoint is still set.                                                 |

## Computer and supervisor

| Variable                             | Meaning                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------- |
| `AGENT_COMPUTER_URL`                 | Shared computer URL. If absent, computer routes are not mounted.                          |
| `COMPUTER_TOKEN`                     | Secret every request to the shared computer (`AGENT_COMPUTER_URL`), and to a Kubernetes Sandbox, must present. The computer refuses to start without it. A Docker computer made by the supervisor does not take this value: it has a token of its own ([Each Bot's computer has its own token](#each-bots-computer-has-its-own-token)). `scripts/start.sh` generates one for the installation. |
| `COMPUTER_ALLOWED_HOSTS`             | Names this machine's own loopback may reach the computer by, besides `localhost`, `127.0.0.1`, `[::1]` and `host.docker.internal`. Comma separated, each `host` or `host:port`, an IPv6 address in brackets. Unset: none. A value that is not such a list stops the computer at start. See [Computer and supervisor Host rule](#computer-and-supervisor-host-rule). |
| `COMPUTER_MAX_BROWSERS`              | How many Bots may hold a running browser at once. `8` by default; the least recently used is closed past it. |
| `COMPUTER_BROWSER_IDLE_MS`           | How long an untouched browser is kept. 30 minutes by default; `0` keeps them resident.    |
| `COMPUTER_BROWSER_BACKEND`           | `managed` by default (full bundled Chromium); `local-chrome` opts into installed Chrome with dedicated profiles and a loopback API. |
| `COMPUTER_BROWSER_MODE`              | Managed defaults to `headed` on Linux, which is every hosted computer (a container, a pod, the desktop app's engine): full Chromium on the computer's own Xvfb display. A computer run directly on macOS or Windows defaults to `headless`, where headed would open windows on the desktop. `headless` is full Chromium's new headless mode. Local Chrome requires `headed`. See [Getting past bot checks](#getting-past-bot-checks). |
| `WEB_BOT_AUTH`                       | `on` or `off`. Unset means off. `on` needs an https public URL. See [Web Bot Auth](#web-bot-auth). |
| `WEB_BOT_AUTH_KEY`                   | The Web Bot Auth signing key, an Ed25519 private JWK. Unset derives one from `KEY_ENCRYPTION_KEY`. Never logged. |
| `OPENBOT_LOCAL_COMPUTER_DIR`         | Local startup helper's absolute data root. Defaults to the platform's OpenBot user-data directory; contains `profiles/` and `workspace/`. |
| `COMPUTER_SUPERVISOR_URL`            | Supervisor URL for per-Bot computers. If absent, Bots share `AGENT_COMPUTER_URL`.         |
| `SUPERVISOR_TOKEN`                   | Bearer token required by the supervisor, and the key each Bot's computer token is made from, together with the Bot's id. Given to no computer. Use 32 random characters or more: a shorter one still works, with a warning at start. `scripts/start.sh` generates one for the installation. |
| `SUPERVISOR_ALLOWED_HOSTS`           | The same for the supervisor: names this machine's own loopback may reach it by, besides its own. Unset: none. |
| `AGENT_COMPUTER_ALLOW_PRIVATE_HOSTS` | Local-only private-host browsing when `true`. A deployment running with `NODE_ENV=production` refuses to start while it is set. Cloud metadata addresses are refused either way. |
| `AGENT_COMPUTER_ALLOW_PRIVATE_HOSTS` | Local-only private-host browsing when `true`. A deployment running with `NODE_ENV=production` refuses to start while it is set. Cloud metadata addresses are refused either way. It opens only the server's check of the first address a Bot types: the computer's own filter still refuses the home and office network until [Home and office network access](#per-bot-egress) is switched on. |
| `AGENT_ENDPOINT_ALLOWED_HOSTS`       | Private addresses an agent may be registered at, comma separated; unset (none) by default. Host, optionally with a port. Exact match; no wildcards. Never-allowed addresses cannot be named. |
| `AGENT_COMPUTER_POLICY`              | JSON action policy: `{"mode":"enforce","deny":[...],"allow":[...]}`.                      |
| `COMPUTER_RUNTIME`                   | Set to `runsc` to run supervised computers under gVisor.                                  |
| `FREEDUET_COMPUTER_DOCUMENTS`        | FreeDuet. Absolute host path of a folder of documents, mounted read-only at `/workspace/documenti` in the computers of the Bots named below. Unset or empty: off. See [Documents folder](#documents-folder-for-chosen-members). |
| `FREEDUET_COMPUTER_DOCUMENTS_BOTS`   | FreeDuet. Bot ids that get the folder, comma separated (Iris is `freeduet`). Unset or empty: nobody, even with the path set. |
| `COMPUTER_SANDBOX`                   | Set to `on` to enable Chromium's own sandbox where the host permits user namespaces. Which way it went is printed at start-up. |

`COMPUTER_SANDBOX` is not the cluster sandbox provider. A Kubernetes deployment can instead run each
computer as a sandboxed pod, selected by `COMPUTER_SANDBOX_NAMESPACE` with `COMPUTER_SANDBOX_IDLE_AFTER`
and `COMPUTER_SANDBOX_TEMPLATE_FILE` beside it; those are set by the Helm chart, not by Compose, and
are covered in [charts/openbot/README.md](../charts/openbot/README.md). The similarly named
`COMPUTER_SANDBOX` above only toggles Chromium's own process sandbox on a Docker computer.

### Computer and supervisor Host rule

A page on the internet can point its own name at 127.0.0.1, and the person's browser then sends it
same-origin requests to anything listening there, with any header, the token included. So a request
that reaches the computer or the supervisor **from this machine's own loopback** is answered only
when its `Host` header names `localhost`, an address of 127.0.0.0/8, `[::1]` or
`host.docker.internal` (any port, any capitalisation, one trailing dot), or a name in
`COMPUTER_ALLOWED_HOSTS` or `SUPERVISOR_ALLOWED_HOSTS`. Anything else, or no `Host`, gets 421 with a
message that names the setting. To reach one of them from this machine under another name (a
hosts-file alias, a LAN name pointed at this machine), list that name and restart it, for example
`COMPUTER_ALLOWED_HOSTS=computer.local`. The API server follows the same rule when there is no
sign-in ([Where it listens](#where-it-listens)).

A connection that does not come from loopback is not held to it: the server calling
`agent-computer:4100` or `supervisor:4300` by its service name, a Kubernetes probe, another
container. That includes, as far as is known, a connection this machine makes to a port that Docker
publishes, which the process inside sees as coming from the network's gateway. For those the token
is the gate. That is the computer's own token (the shared computer's `COMPUTER_TOKEN`, or the one the
supervisor made for a Bot's computer from `SUPERVISOR_TOKEN`) and the supervisor's `SUPERVISOR_TOKEN`, so
set both to long random values rather than leaving the development defaults.

Changing `COMPUTER_BROWSER_MODE` affects new supervised computers. A computer that already exists is
left running until its image changes or its container is recreated. To apply a mode-only change to
all computers while preserving their browser profiles and workspaces, apply the new supervisor
environment and remove only the owned containers (do not remove their volumes):

```sh
docker ps -aq --filter "label=openbot.namespace=openbot" | xargs -r docker rm -f
```

The supervisor recreates each computer with the same named volumes on its next request.

### Each Bot's computer has its own token

Where the container supervisor runs (`COMPUTER_SUPERVISOR_URL` is set, which `scripts/start.sh` does
unless `OPENBOT_ONE_COMPUTER_EACH=false`), every Bot's computer checks its callers against a token of
its own. Before, every computer took the deployment's one `COMPUTER_TOKEN`. A Bot's shell can read the
environment of the computer process it runs under, so a command run in one Bot's computer by a
prompt-injected page could read the secret that opened every other Bot's computer. Design and tests:
[docs/design/per-computer-token.md](../../docs/design/per-computer-token.md).

- **How it is made.** The supervisor derives it: an HMAC-SHA256 of the deployment's namespace and the
  Bot's id, keyed by `SUPERVISOR_TOKEN`. Nothing new is set and nothing new is stored, and a computer
  made again (an image upgrade, a reset) gets the same token. Neither `SUPERVISOR_TOKEN` nor
  `COMPUTER_TOKEN` is given to any computer.
- **How the server learns it.** From the supervisor, over the bearer it already uses: the answer to
  `ensure` carries it, and `GET /computers/<botId>/token` says what a computer holds. Never from a
  computer. The server never sends a Bot's computer the deployment's `COMPUTER_TOKEN`, even when the
  supervisor cannot answer. It remembers at most 1024 Bots' tokens, each for at most 60 seconds.
- **Keep `SUPERVISOR_TOKEN` long and random.** 32 characters or more; `scripts/start.sh` makes 64. A
  shorter one still works and the supervisor says so at start, because a computer holds a value (its
  own token) to test guesses at the secret against.
- **Update the server and the supervisor together.** A server that cannot get a token from its
  supervisor (one too old to have the route) refuses to call the computer, with a message that says to
  update the supervisor. It does not fall back to `COMPUTER_TOKEN`.
- **A deployment that already has computers.** A computer made before holds the old shared token. The
  supervisor replaces it the next time its Bot is used: the container is removed and made again with
  its own token, and its profile and workspace volumes are kept, so logins and files survive. Lost,
  once per Bot, are the open page and a pending request for a person to take over. Until a Bot is
  used, its old computer keeps working with the token it has. Changing `SUPERVISOR_TOKEN` does the same
  to every computer. To replace them all now, remove the owned containers with the command above
  (volumes stay).
- **Not covered.** The one shared computer (`AGENT_COMPUTER_URL`, no supervisor) and a Kubernetes
  Sandbox still take the deployment's one `COMPUTER_TOKEN`, so a shell in one of them can read the
  token that opens the others. The Helm chart gives every Sandbox pod the same Secret, and its
  `networkPolicy`, which limits what may reach a pod, is off by default.

### Documents folder for chosen members

FreeDuet can give chosen members read-only access to a folder of the person's documents. It appears
in their computer at `/workspace/documenti`, under the one directory their file tools reach, so
`computer_list_files`, `computer_read_file` and the download work on it as on any file of theirs.
A write there fails: the folder is mounted `:ro`, whatever the member tries.

```sh
FREEDUET_COMPUTER_DOCUMENTS=/mnt/documents
FREEDUET_COMPUTER_DOCUMENTS_BOTS=freeduet
```

- Off unless both are set and valid. A bad value (a relative path, a `:` or `,` in the path, a
  folder that is not there, an id that is not a Bot id) is one line in the supervisor's log and the
  feature stays off; the supervisor still starts.
- Only the listed Bots get it. Every other computer is created as before.
- Pick a folder that holds only documents: a member can read everything in it. What a member then
  does with them (sending, sharing, paying) still goes through the person's approval.
- The folder must exist on the host before the stack starts, and a network share must already be
  mounted there. Given a missing path the engine creates an empty folder, and the supervisor says so
  in its log when the folder it finds is empty. Compose also mounts the folder into the supervisor,
  read-only at the same path, so it can check the folder before using it.
- The supervisor reads the settings when it starts: after changing them run
  `docker compose up -d supervisor` (`scripts/start.sh` does it). A computer that already exists is
  replaced at its next request when its folder is not the one now wanted, whether the feature was
  turned on, off or pointed elsewhere. Its profile and workspace volumes are kept.
- A listing of the whole workspace includes the folder and stops at 500 entries; ask for
  `documenti/<folder>` to go deeper.

### Headed or headless managed Chromium in Docker or Helm

The managed backend uses Playwright's full `chromium` channel in either mode. The Docker image
already installs that browser and Xvfb; it does not require Google Chrome. Headed is the default in
Compose (`agent-computer` and the computers the supervisor creates) and in the Helm chart
(`computers.browserMode: headed`). The computer starts its own Xvfb, so nothing appears on any screen
and the live screen, take control and hand back work exactly as before. Headed costs a little more
memory and CPU than headless.

To run headless instead, set `COMPUTER_BROWSER_MODE=headless` for Compose and recreate the shared
computer or supervisor as applicable:

```sh
docker compose up -d --force-recreate agent-computer supervisor
```

Existing supervisor-created computers retain their mode until recreated as described above. The
same per-Bot profile volumes and streamed viewer continue to work. For Helm:

```yaml
computers:
  browserMode: headless
```

Apply the Helm upgrade. A newly created computer uses the new setting; recreate existing supervised
computers through your deployment's lifecycle controls while keeping their persistent volumes. A
headless computer no longer calls itself `HeadlessChrome`: its user agent and client hints report what
the same browser reports headed.

### Installed Chrome for a local API deployment

This source/deployment-checkout option launches a separate installed Google Chrome window for each
active Bot on macOS or Windows. The existing in-app viewer, browser tools, authentication, and Bot
access policy still apply. Linux uses a private Xvfb display and the viewer. This is not a packaged
desktop toggle or a bridge from a hosted API: the API must run on the same machine and reach the
helper through loopback.

Install [Bun](https://bun.com/docs/installation) and [Google Chrome](https://www.google.com/chrome/)
in its standard location, then install dependencies from the checkout root:

```sh
bun install --frozen-lockfile
bun install --cwd agent-computer --frozen-lockfile
```

Use the same existing `COMPUTER_TOKEN` for the API and helper. It can be set in the checkout's `.env`
(Bun loads it) or supplied securely in each process environment; the helper never prints it. Set the
following API configuration and clear both supervisor selectors, including any inherited process
environment values, because either selector takes precedence over the shared URL:

```dotenv
AGENT_COMPUTER_URL=http://127.0.0.1:4101
COMPUTER_SUPERVISOR_URL=
COMPUTER_SANDBOX_NAMESPACE=
```

In the helper's environment, leave `COMPUTER_BROWSER_BACKEND` and `COMPUTER_BROWSER_MODE` unset, or
set them to `local-chrome` and `headed`. An inherited `managed` or `headless` setting is an error.
Leave `PORT` unset for 4101, or explicitly choose another port and update the API URL to match. Start:

```sh
bun scripts/start-local-chrome-computer.ts
```

Restart the API with the configuration above. Open a Bot's computer and navigate to a website; its
dedicated Chrome window starts on first use. Use **Take control** in the app before interacting and
**Hand back** when finished. Closing a viewer does not close the Bot's browser or erase its logins.
The helper exits with an error for a missing token, missing Chrome, or occupied port instead of
silently selecting another browser or port. Ctrl-C shuts down its computer process and browsers.

The helper ignores inherited `PROFILES_DIR` and `WORKSPACE_DIR`. Its defaults are:

- macOS: `~/Library/Application Support/OpenBot/local-computer`
- Windows: `%LOCALAPPDATA%\OpenBot\local-computer`
- Linux: `${XDG_DATA_HOME:-~/.local/share}/openbot/local-computer`

Set `OPENBOT_LOCAL_COMPUTER_DIR` to an absolute, dedicated app-owned directory to change that root.
Do not point it at your personal Chrome data. Each Bot uses a separate persistent subdirectory under
`profiles/`; no existing Chrome session is attached, and no TCP debugging endpoint is exposed.
Native Chrome retains its process sandbox and OS credential store. File tools remain confined to
the helper's `workspace/`, and shell execution is refused: use OpenBot's separately approved host
access tools for host commands. Native Chrome runs with your OS account's network access; this mode
is not a container or an OS network sandbox. Keep the API's private-host browsing opt-in off unless
you intentionally need it for your local deployment.

To switch back, stop the helper, restore your prior `AGENT_COMPUTER_URL` and supervisor/sandbox
selectors, and restart the API. Unset `COMPUTER_BROWSER_BACKEND` (or set `managed`) on the managed
computer process; choose `headless` or `headed` as before. Local Chrome profiles remain in the local
data root, separate from managed computer volumes.

`agent-computer` also reads:

- `ACTION_TIMEOUT_MS`
- `NAVIGATION_TIMEOUT_MS`
- `COMPUTER_TURN_WAIT_MS`
- `WORKSPACE_DIR`
- `PROFILES_DIR`
- `COMPUTER_BOT_ID`
- `EGRESS_PROXY_DEFAULT` (in `egress.env`, see below)
- `EGRESS_PROXY_<BOT_ID>` (in `egress.env`, see below)
- `COMPUTER_SHELL_ENV`

A Bot's page serves one browser call at a time. A call that arrives while another of the same Bot's
is running (a navigate, a snapshot, a read, a click, a keypress, a scroll) waits for its turn, at most
`COMPUTER_TURN_WAIT_MS` (25 seconds by default), and then answers "This computer is still busy with
an earlier action" instead of running over it. A navigate or a read that meets a page redirecting,
reloading or rebuilding itself collects its text again, at most four times and within eight seconds,
and says in plain words that the page kept reloading if it never settled. Only the reading is
repeated: a click, a typed text or a keypress is never run twice. Each such call leaves one JSON
line, `computer-page-call`, with the route, the outcome and the numbers; the OpenBot server leaves
`computer-transport-failure` (why a call to the computer failed: `timeout`, `connection-refused`,
`connection-closed`) and `computer-route-call` (a browser call that failed on the server, ran past
20 seconds or lost its caller). None of them carries an address, a query string or page content.

The OpenBot server lets the nine browser routes of a Bot's computer (`status`, `screenshot`, `read`,
`navigate`, `snapshot`, `click`, `type`, `key`, `scroll`) wait on the computer for 60 seconds before
Bun's idle limit would close them, 15 seconds above the 45 seconds the server gives the computer.
Every other route keeps Bun's default of 10 seconds.

A command on the computer inherits PATH, locale and terminal names, and the proxy variables, not
the rest of the process environment. Userinfo is stripped from a proxy URL, so a password in
`HTTP_PROXY` is not in `env`. `COMPUTER_SHELL_ENV` is a comma-separated list of extra names to
pass. Naming a secret or a credentialed proxy there is an operator's decision; the default does not.

### Per-Bot egress

The two egress variables live in `egress.env` at the repository root, not in `.env`. `EGRESS_PROXY_<BOT_ID>`
is derived from a Bot's id, so there is no fixed set of names for Compose to list the way it lists
every other variable, and Compose passes a container only the names it is given. A file of its own
rather than `.env` because that one holds the deployment's secrets and neither the browser container
nor the supervisor is given those.

```sh
# egress.env
EGRESS_PROXY_DEFAULT=http://user:password@proxy.internal:8080
EGRESS_PROXY_SALES_BOT=http://sales.proxy.internal:8080
```

The file is optional and gitignored. Without it every Bot's browser goes out directly, which is the
default. Both the shared computer and the supervisor are given it: the computer resolves its own
proxy from these names, and the supervisor forwards them into each computer it creates.

Every computer runs its own filtering proxy on `127.0.0.1`, which applies the network policy an
administrator sets under **Admin > Enterprise controls**, and it sets `HTTP_PROXY`, `HTTPS_PROXY` and
`NO_PROXY` for itself and its shell to point at that filter. Do not set those three to reach an
upstream proxy; use `EGRESS_PROXY_<BOT_ID>` or `EGRESS_PROXY_DEFAULT`, which the filter chains to.

The server pushes each Bot's policy to its computer when the computer wakes and every 30 seconds
after. Until a policy has arrived, the filter refuses every connection. Metadata and link-local
addresses (`169.254.0.0/16`, `fe80::/10`, `fd00:ec2::254` and the like) are refused in every mode,
including `allow_all`. `EGRESS_POLICY_REQUIRED=0` (or `false`) lets the filter allow everything
(metadata excepted) until a policy arrives instead, and the first policy that arrives brings every
rule of it, the home and office network included (below). Only a computer run with no API server
should need it. It is read by the computer: in Compose put it in `egress.env`, which reaches the
shared computer, and on Kubernetes put it in `computers.extraEnv`. The supervisor forwards only the
`EGRESS_PROXY` names, so a computer it creates does not receive it.

**The home and office network.** Under `allow_all` the filter also refuses the addresses of the
network the computer sits in: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `100.64.0.0/10` (a
VPN or carrier-grade NAT), `127.0.0.0/8` (so a Bot's own `localhost` too), `0.0.0.0/8`, multicast and
reserved addresses, and the IPv6 equivalents (`::1`, `fc00::/7`, `fe80::/10`, `ff00::/8`), in every
way of writing an address (`2130706433`, `0x7f.1`, `::ffff:192.168.1.1`). It judges the address the
connection really goes to: the filter resolves a name itself and checks every address it gets, so a
name that points inside the network is refused, and so is a redirect to one. A refusal says what the
address is and which setting changes it.

This is on by default. The one setting that switches it off is the capability **Home and office
network access** (`cloudPrivateNetwork`) under **Admin > Enterprise controls > Capabilities**. It is
off unless somebody turns it on, for the organization, for a role or for a directory group (a group
can only widen), and it takes effect within seconds, on the next push. It changes nothing in the
other modes (an administrator's own range and domain rules decide there, as before), nothing while
**Cloud network access** is off (the Bot is `deny_all`), and it never lifts the metadata and
link-local addresses. `AGENT_COMPUTER_ALLOW_PRIVATE_HOSTS` does not lift it either: that variable
only governs the server's own check of the first address a Bot types.

**A stricter policy reaches what is already open.** A pushed policy applies to the connections the
filter is carrying as well as to the next one. When the switch goes off, when **Cloud network access**
goes off, or when a rule is taken away, the filter judges every open connection again, the way it
would judge a new one, and closes both ends of each one that would now be refused: an HTTPS
connection or a page's WebSocket to an address on the home network, a download that is still coming,
a command's connection. The page or command sees the connection drop, and its next attempt is refused
with the reason. A policy that becomes wider closes nothing. A connection from a browser or a shell
carries no Bot in its proxy credentials, so it is judged the way a new one of its kind is: by the only
policy on the computer, or by every policy at once with the strictest winning. On a computer that
serves several Bots that can close a connection a moment before its own Bot's policy alone would have
refused it, and never keeps one that a new connection would be refused. What was measured and what is
not verified are in `docs/design/home-network.md`.

What it does not cover: behind an upstream proxy (`EGRESS_PROXY_*`) the proxy resolves names, so the
filter can judge only an address written out and every redirect, and an open tunnel there is judged by
what it was asked for, because the filter cannot know where the proxy took it; a command that opens a
raw socket instead of using the proxy variables is not stopped by the filter at all, and Compose has
no network-level control for it (on Kubernetes, `networkPolicy.enabled` is that control); and a
command's own `localhost`, which is `NO_PROXY` so that a Bot can test a server it started, is not
judged. The reasoning and the callers it was checked against are in `docs/M1_PLAN.md`, D36.

The supervisor also reads:

- `COMPUTER_IMAGE`
- `COMPUTER_NAMESPACE`
- `COMPUTER_NETWORK`
- `COMPUTER_MEMORY_BYTES`
- `DOCKER_SOCKET`

`ENGINE_SOCKET` is separate from those, because it is read by Compose rather than by the supervisor:
it is the host path mounted into the supervisor as `/var/run/docker.sock`. Unset, it is
`/var/run/docker.sock`, which is right for Docker and for Podman on macOS, where `podman machine`
symlinks that path to the rootless socket. Rootless Podman on Linux needs
`ENGINE_SOCKET=$XDG_RUNTIME_DIR/podman/podman.sock`: there the default path is either missing or a
symlink to the rootful socket, which is not the one running, and the supervisor reports that it
cannot reach Docker.

`COMPUTER_NAMESPACE` defaults to `openbot` and names the deployment a computer belongs to. It is part
of every container and volume name the supervisor derives, and the supervisor acts only on computers
carrying it, so two deployments on one Docker host never adopt each other's.

Per-Bot computers belong to the supervisor rather than to Compose, so `docker compose down -v` does
not remove them: their containers keep running and their profile volumes, which hold whatever the
Bots are signed in to, survive. Remove them by the label the supervisor sets:

```sh
docker ps -aq --filter "label=openbot.namespace=openbot" | xargs -r docker rm -f
docker volume ls -q --filter "label=openbot.namespace=openbot" | xargs -r docker volume rm
```

Proxy credentials may appear in proxy URLs, but the computer strips them before reporting proxy status.

### Getting past bot checks

Sites behind Cloudflare and similar services (ChatGPT, Canva and many more) decide on every request
whether it comes from a person, a known good bot, or something to challenge. A Bot's browser gives
them three answers, in order of how much each one is in the operator's hands, and then a fallback
for when none of them is enough.

1. **A real browser.** Headed Chromium, the default for hosted computers (see above). Headless
   Chromium is what bot checks are best at spotting, and is challenged even from a residential
   address.
2. **Web Bot Auth, off unless you switch it on.** The browser signs every request as coming from
   this deployment, the way OpenAI's agent does. A site that allows signed agents lets it through.
   See below.
3. **Where the traffic leaves from.** A datacenter address is the other thing bot checks key on. A
   residential or ISP proxy changes it. See [Residential or ISP proxy](#residential-or-isp-proxy).
4. **The handoff, which is the designed fallback.** When a site still challenges (a "Verify you are
   human" check, a CAPTCHA, a sign-in), the Bot asks for help, the person takes control in the live
   screen, solves it, and hands back. OpenBot never solves a challenge on anyone's behalf. The page
   survives a computer restart: the handoff reopens it rather than showing a blank browser.

#### Web Bot Auth

[Web Bot Auth](https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/) is
Cloudflare's signed-agent scheme, built on HTTP Message Signatures (RFC 9421). With it on:

- The server holds one Ed25519 key and publishes its public half, signed, at
  `<public URL>/.well-known/http-message-signatures-directory` (content type
  `application/http-message-signatures-directory+json`).
- Every request a Bot's browser sends carries `Signature-Agent: "<public URL>"`, plus `Signature-Input`
  and `Signature` over `@authority` and `signature-agent`, with `created`, a 60 second `expires`, a
  nonce, `tag="web-bot-auth"` and the key's JWK thumbprint as `keyid`. The headers are added inside
  the browser as each request leaves it, so the egress filter still judges every connection, TLS is
  still Chromium's own, cookies are unchanged, and no CORS preflight is added.

**When it is on.** Only when `WEB_BOT_AUTH=on` (on Helm, `config.webBotAuth: "on"`). Unset or `off`
means off, whatever the address. An OpenBot deployment is private by design, and signing announces
it: every site a Bot visits sees the deployment's URL, and Cloudflare will only register a key
directory it can fetch from the internet. So it is a deliberate choice, made by an operator whose
public URL is reachable and who wants sites to know their Bots. `on` needs `OPENBOT_PUBLIC_URL` (or
`BETTER_AUTH_URL`) to be https and not this machine, and is refused at start-up otherwise. A private
https address (`10.x`, `192.168.x`, `*.internal`, a single-label name) is accepted, because only the
operator knows whether their verifier reaches it.

**The key.** Derived from `KEY_ENCRYPTION_KEY` (one way, with HKDF), so every replica and restart
signs with the same key and nothing new is needed to start. `WEB_BOT_AUTH_KEY` names one instead, an
Ed25519 private JWK (on Helm, `secrets.webBotAuthKey`). The server hands it to each computer with
the network policy it already pushes, because the browser is what signs: a Bot's computer can sign as
this deployment, which is what it is for, and nothing else the deployment holds can be recovered from
it. Rotate by setting a new `WEB_BOT_AUTH_KEY` and registering again.

**Registering with Cloudflare (manual, once).** Signing earns nothing until Cloudflare knows the key:

1. Check the directory answers from the internet:
   `curl -i https://openbot.example.com/.well-known/http-message-signatures-directory` shows `200`,
   the content type above, `Signature` and `Signature-Input` headers, and one key.
2. In the [Cloudflare dashboard](https://dash.cloudflare.com/), choose your account, then
   **Manage Account** > **Configurations** > **Bot Submission Form**.
3. For **Verification Method**, choose **Request Signature**. For **Validation Instructions**, give
   the key directory URL from step 1. Submit.
4. Follow the request under **BotBase** > **Submission history**.

Until it is approved, signed requests are treated like any others. Other services that verify Web
Bot Auth read the same directory.

**What it tells sites.** Every site a Bot visits, Cloudflare-fronted or not, sees this deployment's
public URL in `Signature-Agent`. That is the point (an honest agent says who it is), and it is why
it is off unless switched on.

**What is signed.** Every request the browser sends, whatever sent it: pages, redirects,
subresources, cross-site frames running in processes of their own, dedicated workers, and service
workers, including their script fetches. The signing happens in one browser-level DevTools session,
so no kind of target can be missed by not being attached. The identity is per deployment, not per
Bot. The local Chrome backend never signs: it is the person's own browser.

#### Residential or ISP proxy

`EGRESS_PROXY_DEFAULT` (and `EGRESS_PROXY_<BOT_ID>`, see [Per-Bot egress](#per-bot-egress)) takes a
residential or ISP proxy's gateway URL, credentials included:

```sh
# egress.env
EGRESS_PROXY_DEFAULT=http://customer-user:password@gateway.residential.example:8000
```

On Helm, put the URL in a Secret and turn it on:

```yaml
computers:
  egressProxy:
    enabled: true
    # existingSecret: my-proxy        # or let the chart hold it in secrets.egressProxyUrl
    # existingSecretKey: egress-proxy-url
networkPolicy:
  computerExtraEgress:                # needed when networkPolicy.enabled
    - to: [{ ipBlock: { cidr: 0.0.0.0/0 } }]
      ports: [{ port: 8000, protocol: TCP }]
```

It reaches the shared computer and every per-Bot computer as `EGRESS_PROXY_DEFAULT`. The egress
filter chains to it, so the network policy still decides what a Bot may reach, and the proxy's
credentials are split out before Chromium or any status report sees them.

**This is the operator's choice, and it is off by default.** Through a residential proxy, a Bot's
traffic leaves from an address a consumer ISP owns, so a site sees what looks like a person at home
rather than a datacenter. That is why it works, and it is a choice to make knowingly: it changes
what the Bot appears to be, where Web Bot Auth says what it is. They can be used together.

## Attested identity

When optional SPIRE services are used:

- the supervisor reads `SPIRE_SOCKET`, `SPIRE_AGENT_ID`, `SPIRE_TRUST_DOMAIN`, and `SPIRE_AGENT_SOCKET_VOLUME`;
- computers read `SPIFFE_ENDPOINT_SOCKET`;
- Compose also uses `SPIRE_JOIN_TOKEN` and `COMPOSE_PROJECT_NAME`.

## Images

Every service `docker-compose.yml` can build is published by a release, so a machine can run the
stack without a toolchain and without waiting for Chromium to build.

| Service           | Setting             | Published image                            |
| ----------------- | ------------------- | ------------------------------------------ |
| `agent-computer`  | `COMPUTER_IMAGE`    | `ghcr.io/copilotkit/openbot-agent-computer` |
| `supervisor`      | `SUPERVISOR_IMAGE`  | `ghcr.io/copilotkit/openbot-supervisor`     |
| `agent-bot`       | `BOT_IMAGE`         | `ghcr.io/copilotkit/openbot-agent-bot`      |
| `agent-langgraph` | `LANGGRAPH_IMAGE`   | `ghcr.io/copilotkit/openbot-agent-langgraph`|
| `migrate`         | `SERVER_IMAGE`      | `ghcr.io/copilotkit/openbot-server`         |

Unset, each names a local tag and Compose builds it, which is what a checkout of this repository
does. Set to a published reference, pinned by digest, together with `IMAGE_PULL_POLICY=missing`,
Compose pulls instead. Both architectures are in every image, so the same reference works on an
arm64 laptop and an amd64 server.

`IMAGE_PULL_POLICY` is needed because a service carrying a `build` section builds by default
however its image is named. It is also not a promise that nothing is built: a pull that fails falls
back to building, which suits a developer and does not suit a machine with no toolchain, where the
useful answer is that the image could not be fetched. Somewhere that must never build, override the
`build` sections away instead.

`docs/releasing.md` shows reading the digests straight out of a release's `container-images.json`.

## Ports

| Service           | Default port               | Setting           |
| ----------------- | -------------------------- | ----------------- |
| `app`             | 3010                       | `APP_PORT`        |
| `server`          | 3001                       | `SERVER_PORT`     |
| `agent-computer`  | 4100                       | `COMPUTER_PORT`   |
| `agent-bot`       | 4200                       | `BOT_PORT`        |
| `agent-langgraph` | 4201                       | `LANGGRAPH_PORT`  |
| `supervisor`      | 4500 host / 4300 container | `SUPERVISOR_PORT` |
| PostgreSQL        | 5432                       | `POSTGRES_PORT`   |

Set these in `.env` or in the environment. `docker-compose.yml` publishes on them and
`scripts/start.sh` reads the same names to decide where to look, so one setting moves a service and
everything that talks to it. The addresses built from them are separate settings, so a moved service
also needs its URL changed: `DATABASE_URL`, `AGENT_COMPUTER_URL` and `MANAGED_AGENT_AG_UI_URL`.

To run two deployments on one Docker host, give the second one its own `COMPOSE_PROJECT_NAME`,
`COMPUTER_NAMESPACE` and `COMPUTER_IMAGE`. Container and volume names are global to a host, and the
namespace is what keeps each deployment's per-Bot computers its own.

Give it its own `DEPLOYMENT_ID` as well when it shares an Intelligence project, which a copy made
from the same `.env` does. Threads are listed per Bot and carry nothing else that says where a
conversation came from, so the name goes into every thread id a deployment mints and is how its own
conversations stay tellable from the other's.

Set `OPENBOT_ONE_COMPUTER_EACH=false` when using `start.sh` to run all Bots against one shared computer.

## Updating

One command updates this installation to a newer version and can go back if the update does not work. Type it in the folder you cloned FreeDuet into, while FreeDuet is running:

```
bash openbot/scripts/update.sh --check
bash openbot/scripts/update.sh
```

`--check` only looks. It says which version you are on, which one it would go to, and the steps in order, and it changes nothing. Without it, the command does this, and says each step in plain words as it goes:

1. **Looks first.** It refuses, and changes nothing, when the folder has changes of your own that an update would not keep (put them away with `git stash`, or throw them away if they are not yours), when the database does not answer, when the database container Docker finds is not the one of this folder (see "Which database", below), when the new version cannot be reached by moving forward only, when there is no room for the copy, when the folder for the copies is inside the repository, or when another update is running. Then it shows the plan, with the Docker project it works on, and asks nothing.
2. **Stops FreeDuet** with `scripts/stop.sh`, and waits up to 75 seconds (`--watch`) to see that nothing starts it again.
3. **Copies your data**, with nothing else running so that nothing you did can be missing: the database, your settings file (`.env`) and the database user's password, into a private folder on this computer, `~/.freeduet/updates/update-<date and time>`. It reads the copy back and records its checksum (sha256) before it goes on, and checks both again right before it would ever restore from it.
4. **Moves the code forward** (fast-forward only) to the newest release, runs `bun install --frozen-lockfile`, and starts FreeDuet with `scripts/start.sh`, which brings the database up to date.
5. **Checks that the app and the API answer**, for about two minutes (`--wait`).

If anything goes wrong from the stop on, it goes back by itself: the code to the commit you were on, `.env` and the database from the copy, then it starts that version and checks that it answers. It says plainly that the update did not go through and where the copy is.

| Option | What it does |
| ------ | ------------ |
| `--check` | Shows what it would do and changes nothing. |
| `--to <ref>` | Updates to this tag, branch or commit instead of the newest release. It must be ahead of where you are: this command only moves forward. When a local branch and `origin/<ref>` both exist and the local one is behind, it takes `origin/<ref>`, and it says which one it took. |
| `--main` | Updates to `origin/main`, the development version, instead of the newest release. |
| `--keep <n>` | Keeps the newest `n` copies of this installation (default 5). The copy made in this run is never deleted, and neither is a copy of a run that did not finish. |
| `--watch <seconds>` | How long to wait after the stop to see whether something starts FreeDuet again (default 75). `0` does not wait. |
| `--wait <seconds>` | About how long to wait for the app and the API to answer at the end (default 120). |
| `--copies <folder>` | Where the copies go (default `~/.freeduet/updates`). The disk must keep file permissions, and the folder must be outside the repository: a copy holds every secret, and a git command run there could publish or delete it. |

What it ends with:

| Exit code | What it means | What you do |
| --------- | ------------- | ----------- |
| `0` | Updated, or there was nothing newer. Also when you press Ctrl-C after the update worked, while the older copies are being tidied: it says the update is done, and the result stays "updated". | Nothing. |
| `10` | The update did not go through, and you are back where you were: the code, the database and `.env` are as they were before, and that version is running again. The copy is kept. | Nothing urgent. Read what it said was wrong before you try again. Whatever you did in the new version before it went back is not in the database you are back to. |
| `20` | You have to finish by hand: going back did not work either, or something started FreeDuet again while the command was working, or you pressed Ctrl-C after FreeDuet was stopped. Your data is in the copy, which is never deleted. If it was stopped while the database was being put back, it says the database may be half restored. | Run the commands it printed, in the order it printed them (from the first one again, if it said the database may be half restored). They go back to the commit you were on, check the copy, put `.env` and the database back from the copy, and start FreeDuet. If the copy no longer matches the checksum it had when it was made, the command does not use it, leaves the database alone, and prints how to check the copy instead of a command that restores from it. |
| `1` | It refused to start and changed nothing. | Read the reason it gave, fix it and run it again. |

If something on the computer starts FreeDuet again when it stops (a watchdog, a scheduled task, a service), pause it before you run the command: the plan it shows says so, and so do the commands it prints, which stop and start FreeDuet by hand. The command looks for exactly that after the stop, and again before it touches the database; if FreeDuet comes back, it stops with code `20` and your database, your settings and your code are as they were.

Which database. Docker finds a stack by its project name (`COMPOSE_PROJECT_NAME`; with none, the name of the folder, so two folders both called `openbot` share their containers). Before it stops anything the command checks that the database container Docker finds is in this folder and in the project this settings file names. It prints that project in its plan and writes it in `record.txt`. It refuses, and changes nothing, when the container is another folder's (give each folder its own `COMPOSE_PROJECT_NAME`, as in "To run two deployments on one Docker host" above), when `COMPOSE_PROJECT_NAME` in the shell is different from the one in the settings file, or when Docker will not say. The second stack of a machine (`OPENBOT_ENV_FILE=.env.eval`, project `freeduet-eval`, from the same folder) is updated by running the command for it, and a run for one stack does not touch the other.

The copy holds every secret that `.env` and the database hold, so the folder is readable only by you (the folder `700`, each file `600`) and the command never prints one of those values. Delete a copy when you do not need it; the command deletes only older copies that it made itself for this installation, and only after an update that worked. A copy has the database (`database.dump`, which `pg_restore` reads), `env.copy`, `role-password.sql` (the stored form of the database user's password, so that going back leaves the user as it was) and `record.txt` (what you were on, where it went, how it ended; no secrets).

Limits. It updates a folder made with `git` (the installer makes one); an unpacked zip is refused. It copies the database that Docker starts here, and refuses one named in `DATABASE_URL` that is somewhere else. Each Bot's own computer keeps its files and logins in Docker volumes, which an update leaves alone and the copy does not include. `OPENBOT_ENV_FILE` is honoured, as in `start.sh` and `stop.sh`: the settings file it names is the one copied and put back. A checkout older than this command does not have it: move that one forward once by hand (`git pull --ff-only`, then `bash scripts/start.sh`), after a copy of the database of your own (`pg_dump -Fc` from the postgres container). The command is new: what it does, what it checks and what it has not been run on are in `docs/design/update-and-go-back.md`.

## Moving from no sign-in to sign-in

With no sign-in, everything you did belongs to one fixed person. When you turn a sign-in provider on, your first sign-in makes a new person, who owns nothing. This tool moves what the fixed person owns to the address you sign in with. You run it yourself, once, before your first sign-in. Nothing runs it for you.

1. Do not sign in yet. If you already did, but only signed in and never opened the app, it still works. If you opened the app, the dry run says so and stops.
2. Make a copy of the database yourself as well (`pg_dump -Fc` from the postgres container). The tool takes its own backup, but two are better than one.
3. If something restarts the stack when the server stops (a watchdog on the computer), pause it first. It would start the server in the middle of the move, and the tool stops if it sees that.
4. In `.env`, set the sign-in provider and your address in `INITIAL_ADMIN_EMAILS` (and in `SIGNIN_ALLOWED_EMAILS` if you use it). The address you give the tool must be one of these.
5. Stop the server and the worker. Leave postgres running.
6. From the `openbot` folder, look first. This writes nothing:
   `bun scripts/adopt-single-user-data.ts --to you@example.com`
   Read what moves, the standing permissions that become yours (Full access, always-allow rules), and the connected apps that may ask you to connect again.
7. Move it:
   `bun scripts/adopt-single-user-data.ts --to you@example.com --apply --yes`
   It first writes a backup of the whole database to `.logs/` (readable only by you, and it holds every secret: keep it private), then moves everything in one step or nothing. It prints the backup path and how to go back. Use `--backup-dir <folder>` for another folder, and `PG_DUMP=/path/to/pg_dump` if the `pg_dump` on the computer is older than the database.
8. Start the server and sign in with that address. You find everything as you left it.

The fixed person is left with nothing. The way back is the backup: stop the server and run the `pg_restore` line the tool printed. Running the tool again is safe: it finds nothing to move and says when it was moved. The tool refuses, and changes nothing, when the provider is not configured, the address is not an administrator address, the server or anything else is using the database, an approval request is still waiting (answer it first), or the address already owns data.

## Tenant package

The tenant package contains five required YAML files, and two optional:

```text
examples/fintech/
├── brand.yaml
├── agents.yaml
├── channels.yaml
├── model.yaml
├── knowledge.yaml
├── skills.yaml      (optional)
├── agents/          (optional, one coworker per file)
└── catalog/         (not loaded: coworkers to copy into agents/)
    └── expense-review.yaml
```

### `brand.yaml`

```yaml
tenant:
  id: openbot
  product_name: OpenBot
```

Optional theme:

```yaml
skin:
  stylesheet: theme.css
```

Theme CSS may define only `:root` and `.dark` blocks, approved theme variables, and no `@import` or `url()`.

### `agents.yaml`

```yaml
agents:
  - id: knowledge
    name: Knowledge
    title: Company Knowledge
    role_description: Answer company knowledge questions and cite sources.
    avatar_seed: knowledge
    type: built-in
    system_prompt: >-
      Answer from the sources you can reach with the tools you have been given, and cite what you
      used. If you have no tool for a source, or a tool tells you it is not connected or reports an
      error, say that plainly. Never answer from your own memory as though it came from a source, and
      never claim you lack access to something a tool has just returned.

  - id: risk-analyst
    name: Risk Analyst
    title: Risk & Compliance
    role_description: Investigate policies and controls.
    type: remote-ag-ui
    endpoint: ${MANAGED_AGENT_AG_UI_URL:-}
```

Each agent requires `id`, `name`, `title`, `role_description`, and `type`.

| Type            | Required field  |
| --------------- | --------------- |
| `built-in`      | `system_prompt` |
| `remote-ag-ui`  | `endpoint`      |
| `remote-mastra` | `endpoint`, and optionally `remote_agent_id` to pick one agent on that Mastra server |

A remote agent whose `endpoint` resolves to an empty string is left out rather than refused, and it
is dropped from every channel's `permitted_agents` too. That is how the example package carries a row
for a Bot that only exists once something is configured.

An agent may list `skills:`, slugs of skills this package ships in `skills.yaml`. A slug the package
does not ship, or the same slug twice, stops the server. Two agents with the same `id` in
`agents.yaml` stop it as well.

The two types are told different amounts, which is easy to miss. A `built-in` agent gets its
`system_prompt`; a `remote-ag-ui` agent has none, and its `role_description` is the only instruction
it ever receives from the package. Write that sentence as the whole brief for the Bot, not as a
label for a list.

Both kinds are also told, by the deployment rather than by the package, to say where an answer came
from: cite what a tool returned, and say plainly when the answer is from the model's own knowledge
rather than from anything it read. That rule is not written per agent, so it cannot be missing from
the next one somebody adds.

Any `${NAME}` in a package file is replaced with that environment variable, so one package works
against a local stack, a staging one and production. `${NAME:-fallback}` uses the fallback when the
name is unset or empty, which is how the example package points at the Bot in the box without
requiring any configuration. A name with neither a value nor a fallback stops the server with a
message saying which file wanted it, rather than leaving a Bot pointed at an address nobody meant.

### `agents/`

A coworker may also be one file of its own, in an `agents/` directory beside `agents.yaml`. Both are
read, and a package that keeps every coworker in `agents.yaml` is unchanged.

The shipped package starts with two coworkers, General Assistant and Knowledge, both in `agents.yaml`.
Its other two entries, Risk Analyst and the picked harness, register only when their endpoints are
configured. Ten more are in `catalog/`, which is not read. Copy one into `agents/` to add it:

```yaml
# examples/fintech/agents/expense-review.yaml, copied from catalog/
id: expense-review
name: Expense Review
title: Finance Operations
role_description: Check one expense claim at a time against the policy as it is written.
avatar_seed: expense-review
type: built-in
system_prompt: Quote the clause you relied on, and leave the decision to a person.
skills:
  - find-a-document
```

The file holds the coworker on its own, as above, or a list under `agents:` the way `agents.yaml`
does. Only `.yaml` and `.yml` are read, so a README beside them is left alone. Files are read in
filename order, and every check that applies to a row in `agents.yaml` applies here too: a refusal
names the file it came from.

Two files declaring the same `id`, or a file repeating an id `agents.yaml` already uses, stop the
server and both files are named. Nothing wins by being read later — which coworker a deployment runs
should not depend on what a directory listing happened to return.

The directory is in the package checksum, so adding, editing or deleting a coworker there is a
package change like any other and a running deployment notices it on the next boot.

**Deleting a file does not remove the Bot from a deployment that already registered it.** The next
boot stops declaring it, but its row stays, still owned by the package, so it is still listed and
still refused by delete as protected. Only a remote coworker whose `endpoint` is blank is retired
automatically. Retire one that is gone from the package by setting `deleted_at` on its
`agent_profiles` row, which is what delete does for a Bot somebody made.

### `channels.yaml`

```yaml
channels:
  - id: risk-and-compliance
    name: Risk & Compliance
    description: Investigate policies and controls.
    permitted_agents: [knowledge, risk-analyst]
    allowed_groups: [risk, compliance]
```

Each channel requires `id`, `name`, `description`, `permitted_agents`, and `allowed_groups`. Every `permitted_agents` entry must match an agent id. A channel `id` declared twice, or an agent listed twice in one channel, stops the server.

`allowed_groups` is validated and stored, and nothing reads it. It decides nothing today, and a
deployment that writes one must not treat it as an access control. Both halves of that control are
missing, not one: `users.groups` exists as a column and no sign-in path, claim mapping or admin
screen ever populates it, so there is nothing for a channel's list to be compared against. Channel
access is decided by membership alone — every channel route resolves the caller's row in
`channel_memberships` and refuses without it.

Package-declared channels get no membership rows from `synchronizeTenantPackage`, so today they
are unreachable rather than open. The field is kept because the enforcement it is named for needs
the declaration and needs group membership arriving from the identity provider, and neither this
column nor `users.groups` is the wrong shape for it.

### `model.yaml`

```yaml
model:
  provider: openai
  credential_secret_ref: openai-api-key
  default_model: gpt-5.6-terra
```

`provider` must be `openai` or `anthropic`. `credential_secret_ref` is a reference to a stored credential, not a credential value. `default_model` is passed through as written, so an OpenAI-compatible endpoint reached through `OPENAI_BASE_URL` takes the name that endpoint publishes.

At start-up the server asks OpenAI or Anthropic, once, whether the configured key can call `default_model`. A key that cannot (a project key whose model allowlist leaves it out, say) would otherwise fail at the first message; instead the log says `model-unavailable`, naming the model and the fix. A rejected key logs `model-credential-rejected`. Nothing is asked with no key configured yet, or of an endpoint set by `OPENAI_BASE_URL` or `ANTHROPIC_BASE_URL`, and start-up never waits for the answer.

### `knowledge.yaml`

```yaml
sources:
  - type: google-drive
    roots: [Policies, Compliance]
  - type: microsoft-onedrive
    roots: [Risk, Operations]
```

Supported source types are `google-drive` and `microsoft-onedrive`.

### `skills.yaml` (optional)

```yaml
skills:
  - slug: find-a-document
    title: Find a document
    summary: Search the connected document sources for a file and read what it says.
    instructions: >-
      Search first, then read the file you found rather than answering from its title.
    tools:
      - google-drive/search_files
      - google-drive/read_file_content
```

Each skill becomes a deployment skill on boot: everybody sees it in the `/` menu, and which Bots carry it is decided in Admin like any other.

`tools` is why this file matters beyond the instructions. A Bot holding more than twelve tools is offered, per run, only the tools of the skills that match the message, so the matching needs skills to match against. Shipping the declaration with the skill is what makes connecting a connector the only step; without it a deployment has no skills, nothing matches, and the narrowing never switches on.

Refs are `serverId/toolName`, the same form a grant is written in. A package may name tools for a connector nobody has added — the ref sits inert until that connector exists, because what a Bot is offered is always intersected with what it was granted. **Naming a tool here grants nothing.**

One slug is load-bearing. A Bot granted `skill-creator` is offered the four tools that let a conversation end in a saved skill, so a package shipping that skill should also grant it to a Bot in `agents.yaml` — shipping it and granting it to nobody boots a deployment where writing a skill in the composer quietly does nothing. It declares no `tools`, and should not: those four are the app's own rather than a connector's, so they are not `serverId/toolName` refs. See [architecture.md](architecture.md#writing-a-skill-in-a-conversation).

Slugs are 2 to 40 lowercase letters, digits and hyphens, starting and ending with a letter or digit, the same rule the skills API and the app's form apply. A slug declared twice in `skills.yaml` stops the server. If a package ships a slug somebody in the deployment already wrote a skill under, theirs keeps the name, the package loses that skill, and startup continues.

Omit the file entirely for a package with no skills.

## Change workflow

1. Edit the relevant `.env` value or tenant YAML file.
2. Check cross-file references, especially `channels[].permitted_agents`.
3. Keep credential values and service-account JSON out of YAML.
4. Restart the API server; invalid configuration stops startup.
5. Run:

   ```sh
   bun run format:check
   bun run lint
   bun run typecheck
   bun run test
   ```
