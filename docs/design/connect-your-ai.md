# Connect your AI: OpenBot's sign-in, any provider or none

Design for decision D155 ([M1_PLAN.md](../M1_PLAN.md), section 109 ("Connect your AI: OpenBot's sign-in, any provider or none (D155)")). Written 2026-11-25. **Written as a design: no runtime code, nothing run. Phase 1 was built on 2 December 2026 (section 12).** It supersedes the 16 November 2026 decision (wait for Anthropic's written answer) in [ROADMAP.md](../ROADMAP.md) row 15 and D5 of [first-start.md](first-start.md).

Markers. **[up: ref]** read in the bare clone of upstream OpenBot (MIT), by commit and path. **[code: path]** read on `origin/main` at 9005392d. **[assumed]** my inference; nothing marked so may be built on as if true. **[not verified]** I could not check it.

## 0. The decision, in the maintainer's words

On 25 November 2026, after being told the account risk, the maintainer decided: adopt OpenBot's sign-in method for FreeDuet. The sign-in finishes with no paste, and FreeDuet's server keeps the resulting sign-in exactly as OpenBot keeps it. And: 99.9% of people have no Claude plan, so the first start offers Claude, ChatGPT, Gemini, Grok (xAI), GLM, or **nothing**; with nothing, FreeDuet starts on free engines (OpenRouter's free models, or Ollama on the person's computer) at no cost. FreeDuet is not a Claude add-on.

Two things this does not touch: the rule in `CLAUDE.md` about coding sessions (a session never opens the maintainer's own login directories) and every approval rule. A person's own sign-in is kept on that person's own server; it never reaches the repository, a log, a browser page or a member's prompt. A real account action still meets the approval gate exactly as before.

## 1. What upstream does (OpenBot, MIT)

**Licence.** OpenBot's `LICENSE` is MIT, "Copyright (c) 2026 CopilotKit" [up: LICENSE at HEAD]. MIT code may be ported, modified and shipped, if the copyright and permission notice travel with it: FreeDuet already carries third-party code in `NOTICE.md`, and each ported file gets a line there. Nothing here is AGPL. Two limits: (a) the *server half* of the plan sign-in is not in the clone (below), so there is nothing to port and it is written new; (b) the client ids the flows use (Claude Code's, Codex's, xAI's) are the providers' own public clients, not OpenBot's code, and MIT says nothing about the providers' terms (section 9).

**Commits read.** `b4632913` (#2039, "inside OpenBot Desktop, Claude and ChatGPT finish their sign-in with no paste"), `3fa4768f` (#2047, a Copy button beside the sign-in code), `44e7b3ab` (#2069, several AI connections, one per provider) and `0b7cf15f` (#2194, "Connect your AI connects several, each with a check"). The server source was removed in `f71b0f4b` (#1530); I read its last version with `git show f71b0f4b^:<path>`.

**The server half of the plan sign-in is not recoverable.** `server/src` at `f71b0f4b^` holds `provider-oauth.ts`, `provider-oauth-lock.ts`, `credentials.ts` and `google-oauth-transport.ts`, but no file for the Claude or ChatGPT plan sign-in. A comment in the desktop code names it as `sign-in-providers.ts` (`startClaude`, `exchangeClaude`) [up: desktop/src-tauri/src/claude_sign_in.rs], which is not in the tree at `f71b0f4b^` or in the later snapshot [not verified: whether it ever was in this repository]. What is known of it is its API, in `api/openapi/model-connections.yaml` at `0b7cf15f`, and the desktop code that mirrors it.

### Flows, provider by provider

| Provider | Flow upstream | Where the code is |
|---|---|---|
| **Claude plan** | OAuth with PKCE and a `state`, using Claude Code's own public client (`9d1c250a-...`). Consent at `claude.com/cai/oauth/authorize`; the code is exchanged at `platform.claude.com/v1/oauth/token` for a plan token (`sk-ant-oat01-...`) valid for a year; scope `user:inference`. The browser comes back to a listener on loopback, any port, path `/callback`. The manual way stays for an older page: the redirect is Claude's own code page, which shows `code#state` for the person to paste. A token that does not start with `sk-ant-oat01` is refused, so an API key is never written by this path. | [up: desktop/src-tauri/src/claude_sign_in.rs] |
| **ChatGPT plan** | Browser sign-in: the redirect is always `http://localhost:1455/auth/callback` (registered by OpenAI for its client); the address that arrives is handed on whole, as a person would paste it. Or a device code: the server asks for `device_auth_id`, `user_code`, `interval`; the person types the code on OpenAI's page; no `verification_uri_complete`, so the page cannot be opened with the code filled in (#2047). A plain browser (not the desktop app) starts with the code. Port 1455 is shared with the Codex CLI, which can ask for it back with `GET /cancel`. | [up: desktop/src-tauri/src/sign_in_redirect.rs], [up: app/src/lib/ai-connection/sign-in-redirect.ts] |
| **xAI (Grok)** | RFC 8628 device authorization at `auth.x.ai/oauth2/device/code`; refreshable credentials; the API is `https://api.x.ai/v1` (OpenAI format). The flow follows xAI's own public coding-tool integration. | [up: desktop/PROVIDER_OAUTH.md], [up: desktop/src-tauri/src/provider_oauth.rs] |
| **Google (Gemini)** | Desktop-app OAuth client registered by whoever builds the app; it gives the **Gemini Developer API** on a Google Cloud project's quota, *not* a Google AI Pro or Ultra subscription. Needs a registered client id and a quota project. | [up: desktop/PROVIDER_OAUTH.md] |
| **Unbiased AI** | Device authorization that mints an API key once. Not in FreeDuet's list. | [up: desktop/PROVIDER_OAUTH.md] |
| **API-key providers** | Google, xAI, Unbiased AI, TrustedRouter and "any OpenAI-compatible endpoint" each have a preset (address, model, key page); the person types only the key. | [up: app/src/lib/ai-connection/providers.ts] |
| **GLM, Ollama, OpenRouter** | Not in upstream's list except as "any OpenAI-compatible endpoint" (Ollama is named in its summary). | [up: same file] |

### App files and desktop commands

- `app/src/components/settings/ai-connection-chooser.tsx` (the chooser, a step per provider, the "several connections" list with a check each), `app/src/components/onboarding/ai-step.tsx` (the first-run step), `app/src/lib/ai-connection/{providers,mutations,queries,paths,describe,desktop}.ts`, `app/src/lib/ai-connection/sign-in-redirect.ts` (the rules for when the redirect is taken and every fallback), `app/src/components/copy-button.tsx`.
- Tauri commands, in `desktop/src-tauri/src/sign_in_redirect.rs`: `begin_sign_in_redirect(provider)` (binds a loopback listener: any port for Anthropic, 1455 for OpenAI; returns `attemptId` and `port`), `await_sign_in_redirect(attemptId, state)` (waits up to 15 minutes for the redirect that carries that `state`), `cancel_sign_in_redirect(attemptId)`. The code passes through once and is never logged, kept or shown.

### Server endpoints they call

All under `/api/v2/organizations/{organizationId}` [up: api/openapi/model-connections.yaml at 0b7cf15f]:

- `POST /people/{personId}/ai-connection/sign-ins` (`startPersonalAiSignIn`; body `provider`, optional `method` (`device` for ChatGPT) and `loopbackPort`, which tells the server where Claude's redirect goes), `GET .../sign-ins/{signInId}` (`getPersonalAiSignIn`, polled), `POST .../sign-ins/{signInId}/code` (`finishPersonalAiSignIn`, body `{code}`: Claude's `code#state` or ChatGPT's whole address). An older server refuses `loopbackPort` with 400 and the page retries without it. The answer says where the sign-in stands and never carries a key.
- `PUT/GET/DELETE .../ai-connection`, and since #2069 `GET/POST .../ai-connections`, `DELETE .../ai-connections/{id}`, `POST .../ai-connections/{id}/make-default`, plus the organization's twins under `.../ai-connection-sign-ins`.
- Provider sign-in data for Google and xAI is kept in "a private credential file" with mode checks, `O_NOFOLLOW`, a size cap and a cross-process lock [up: server/src/provider-oauth.ts, provider-oauth-lock.ts at f71b0f4b^]; the record holds `accessToken`, `refreshToken`, `expiresAt`, `scope`, `clientId` and a `proxyToken`. Other secrets go through AES-GCM with a 12-byte random IV under `KEY_ENCRYPTION_KEY` [up: server/src/credentials.ts, `encryptSecret`/`decryptSecret`]. How the server keeps a Claude or ChatGPT plan token is **not visible** in what I could read; the issue statement "keeps the sign-in exactly as OpenBot keeps it" is therefore taken as: server-side, never to the browser, in a private file or encrypted row, renewed by the server. Section 5 fixes what FreeDuet does.

### What may be ported

Allowed (MIT, with a `NOTICE.md` line per file): the desktop's PKCE and exchange logic (`claude_sign_in.rs`), the loopback listener rules (`sign_in_redirect.rs`, `loopback_redirect`), the provider list and presets (`providers.ts`), the fallback rules (`sign-in-redirect.ts`), the private-file reading code and the AES-GCM helper. It is Rust and TypeScript: FreeDuet's server half is TypeScript (`openbot/server`) and Python (`openbot/agent-freeduet`), so the Rust is **re-written in TypeScript from its description**, with the notice, and the TypeScript pieces are taken with the smallest change (upstream touches, D150).

## 2. How FreeDuet runs a member today

[code: openbot/agent-freeduet/freeduet/engines.py] The engine kinds are `cli`, `app-server`, `acp`, `anthropic-api`, `openai-compatible` and `anthropic-compatible`. A member runs on the Claude Code CLI (`claude -p`, locked down): the `claude-code` login engine, or an `anthropic-compatible` entry, which runs the same CLI against an Anthropic-format address (OpenRouter free, D107; a router the person runs, D113). The OpenAI format works only for the light assistants (D100). `codex` (`app-server`) and `gemini-cli` (`acp`) are declared in `engines.example.yaml` and refuse clearly. The Engines page (D109, D112, D115, `engine_panel.py`) has one card per provider, writes a key to `<FREEDUET_DATA_DIR>/keys/<provider>` (mode 600 in a folder with mode 700, never shown again), and keeps the order of each member's engines. The installation secret is `FREEDUET_INSTALL_SECRET` (D28, D39), made by `start.sh`.

### Which provider can run a member today, and what is new

| Choice | Member engine today | What is needed | Size |
|---|---|---|---|
| **Claude** | Yes: `claude-code`, signed in through Claude's own program (the card of first-start.md, S5). | New: the server sign-in (section 3), the stored plan token, and the run passing it to `claude -p` as `CLAUDE_CODE_OAUTH_TOKEN` in that one process's environment [assumed: how `claude -p` takes a plan token; this is the variable upstream's token was written as, and PROVIDERS.md names it]. The CLI's own login stays as the other way. | M |
| **ChatGPT** | No: `codex` is declared, and refuses. | New: the sign-in; a Codex engine that runs a member (app-server protocol, tool calls, lockdown: the hands-on check PROVIDERS.md asks for); the sign-in written as Codex's own private auth file in a private `CODEX_HOME` [assumed; not verified]. Until it runs members, the sign-in can serve the light assistants only through an OpenAI-format address, which a plan token does not give [not verified]. | L |
| **Gemini** | Light assistants: yes, with a Google AI Studio key (`google` card, free tier). Members: no, except through a router. | Cheapest honest path: a key card with the preset and a link to the key page (D109). OAuth gives Developer API access, not the person's Google AI plan, needs a registered client id and project, and Google's `gemini-cli` terms forbid driving its OAuth from third-party software (PROVIDERS.md). So: **key, not OAuth, first.** | S (key) |
| **Grok (xAI)** | Light assistants only, through `api.x.ai/v1` with a key. | The device flow is portable (S/M), but its token serves an OpenAI-format address: a member needs an Anthropic-format address [not verified whether xAI offers one]. | M |
| **GLM (Z.ai)** | Light assistants with a key through the OpenAI-compatible engine. | Z.ai documents an Anthropic-format address for Claude Code [assumed; not verified], which would make GLM an `anthropic-compatible` member engine with a key and no new kind. Z.ai's coding plan may be used only inside listed tools (PROVIDERS.md): a key on the metered API is the safe route; the plan is not offered. | S |
| **Nothing** | Yes: OpenRouter's free models as a member engine (D107, D116), off by default today; Ollama for light assistants (local), and for members through Ollama's Anthropic-format address (PROVIDERS.md, "Local models"). | New: the first-start screen turns the right card on and puts it in the chain, with D101's warning; "Try FreeDuet before you connect an engine" (sample mode, ROADMAP Later) as the zero-account first minute. OpenRouter needs a free key from the person's own free account. | M |

## 3. The first-start screen

One page, shown on the first start and from **Settings, Connect your AI** later. It replaces the Claude-only card of first-start.md section 5 (the card in the chat stays, as the place a missing engine is said).

```
Connect your AI
Pick what you already have. FreeDuet works with any of them, or with none.

  [ Claude ]  [ ChatGPT ]  [ Gemini ]  [ Grok ]  [ GLM ]
  [ I have none: use free models ]          [ Look around first ]
```

- Each of the five says in one line what is connected (a plan, or a key), the first line of the risk sentence of section 9 for plan sign-ins, and, for a key provider, where the key comes from.
- "I have none" is as large as the others and is not framed as second best. It finds Ollama on this computer (a request to the loopback address of the Engines card, no key) and, when it is there, turns it on (one click). When it is not, it offers **OpenRouter's free models** (a free account, one key) and the one-line way to install Ollama. Free cloud models carry D101's warning. Nothing costs money: no paid engine is switched on, ever, by this page.
- "Look around first" is the sample mode (ROADMAP, Later): prepared answers, labelled, nothing sent or changed.
- Several can be connected, each with a check, one default (as #2194); the order of a member's engines stays the Engines page's and D115's. Logins first still decides the default chain.
- The same engines appear on the Engines page (D109); this page writes through the same code, under D106's authority (the administrator at the computer or a live `computer` pairing). A phone or a remote session sees the status and cannot sign in.

## 4. Each flow, step by step, with clicks

Clicks are counted from the open FreeDuet page, as D125 and first-start.md section 0 count them; typing and pasting are not clicks. Target: three.

**Claude plan, same computer (no paste).** (1, 2) Click **Claude**, then **Sign in with my plan**. The server starts the sign-in with a loopback port and opens Claude's consent page in a new tab. (3) Click **Approve** on Claude's page. The browser returns to `127.0.0.1:<port>/callback`, which the FreeDuet server itself listens on; it checks `state`, exchanges the code, stores the token, and shows "Connected" in the first tab. **Total: 3 clicks, 0 paste.** Fallback: when the port cannot be reached (a remote server, a tunnel, a phone), the page shows the manual way: Claude's page shows `code#state`, the person pastes it into a box (one paste, 3 clicks plus one paste).

**ChatGPT plan, same computer (no paste).** (1) **ChatGPT**, (2) **Sign in with my plan**, (3) **Continue** on OpenAI's page. The redirect to `localhost:1455/auth/callback` is caught by the FreeDuet server (port 1455 published to the computer's loopback). **3 clicks.** Fallbacks: 1455 busy (the Codex program): the device code, shown with a Copy button, typed on OpenAI's page (4 clicks, one typed code).

**xAI (Grok).** Either the device flow (**Grok**, **Sign in**, approve and type the displayed code: 3 clicks, one typed code, shown with Copy) or a key (**Grok**, paste key, **Save**, **Test**: 3 clicks, one paste). First build: the key, with the sign-in as a later phase.

**Gemini.** **Gemini**, paste the AI Studio key (a link opens the key page), **Save** and **Test**: 3 clicks, one paste. Free tier exists; the data warning of D101 shows.

**GLM.** **GLM**, paste the key, **Save** (the page tests it as it saves): 2 clicks, one paste.

**Nothing.** Ollama found: **I have none**, **Use Ollama on this computer**: 2 clicks. Ollama not found: **I have none**, **Use OpenRouter's free models**, paste the key from the person's own free account, **Save**: 3 clicks, one paste, and a link that opens OpenRouter's key page. Zero-account: **Look around first**: 1 click.

What the page never does: type a password for the person, read the page the provider shows, send a message, or switch on a paid engine.

## 5. Where each sign-in is stored and how it is protected

**Decision proposed (inside D155).** The person's sign-in lives on the person's own server, in `<FREEDUET_DATA_DIR>/connections/<provider>.json`:

- one file per provider and per person, in a folder with mode 700 and a file with mode 600, written by a rename from a temporary file (as `engine_panel.py` writes keys); a link in its place is refused (`O_NOFOLLOW`, as upstream's record reader); a size cap of 64 KiB; a lock for the renewal, so two processes never renew one refresh token at once [up: server/src/provider-oauth-lock.ts];
- **encrypted at rest** with AES-256-GCM, a 12-byte random IV for each write, under a key derived (HKDF) from the connections key, `FREEDUET_CONNECTIONS_KEY` (D382, section 13), with the provider id as context. This is the same primitive as upstream's `encryptSecret` [up: server/src/credentials.ts] with FreeDuet's own secret, held by agent-freeduet only, in place of `KEY_ENCRYPTION_KEY`; the install secret is not used, because it is kept out of that container. A file copied away alone, an unencrypted backup of the data folder, or a screenshot of a folder is not enough to use the token. **It does not defend against someone who holds both the data folder and the connections key on the same computer**: no scheme on a computer that must decrypt the token to use it can. This is said on the page and in the docs, in those words;
- **never** returned by any route (a status says "connected", the provider, the expiry and the last check, nothing else), never in the browser's storage, never in a log, an audit row, an error text or the chat, and never in a member's prompt or a tool's output. The audit trail records "signed in", "renewed", "removed", with no token;
- the run reads it only to start one process: the engine adapter decrypts it in memory and places it in the environment of that one `claude -p` (or Codex) process, in an empty home; no member container, tool or MCP server sees it. The install-secret crawl and the redaction tests (D39) are extended to cover it;
- **Disconnect** deletes the file and, where the provider has a revoke address, asks it to revoke; the Engines page shows it as off at once;
- one person, one login (PROVIDERS.md rule 2): a sign-in belongs to the person who made it; a second person on a shared install signs in with their own, and a member run for person A never uses person B's.
- per-person file names follow D28 and D106: the signed-in administrator, or the live `computer` pairing, may start a sign-in; a non-administrator, a phone and a remote session cannot, and a hand-off (Iris to a member) can never start one.

## 6. Ported or new

| Piece | Source | Notes |
|---|---|---|
| PKCE, authorize URL, token exchange (Claude) | **Port, MIT**, from `claude_sign_in.rs`, re-written in TypeScript with a `NOTICE.md` line | The client id is Anthropic's public Claude Code client. |
| Loopback listener rules, `state` check, 15-minute wait, 1455 and cancel | **Port, MIT**, from `sign_in_redirect.rs` | In FreeDuet the *server* listens, not a desktop app. |
| ChatGPT redirect and device-code flow | **New**, from the behaviour described in the upstream commits and the public description of the Codex login | No server source exists to port. |
| xAI device flow | **Port, MIT**, from `provider_oauth.rs` | Phase 4. |
| Provider list, presets, copy button, fallback rules | **Port, MIT**, from `providers.ts`, `sign-in-redirect.ts`, `copy-button.tsx` | FreeDuet's list is different (section 3). |
| Server routes for start, status, finish, remove | **New**, in `openbot/server/src/freeduet/` | Upstream's are in a source not available; the shape follows the API file. |
| Encrypted store, the lock, `O_NOFOLLOW` read | **Port of the helper's design**, new code | Section 5. |
| Passing the token to `claude -p` or Codex | **New** | `engine_adapter.py`, `claude_engine.py`. |
| The screen, "Nothing", the sample mode | **New** | The upstream chooser is not copied: FreeDuet's has "Nothing". |
| Tauri commands | **Not used** | FreeDuet is a browser page and a server; the desktop app is only reused later (D5 of the installer). |

Upstream touches (D150): the smallest possible; the new server files are FreeDuet's own (`server/src/freeduet/`) and each upstream file changed gets a row in `UPSTREAM_TOUCHES.md`.

## 7. Test plan

Fail before, pass after, with a real gate (never only a helper).
- Store: a token is written encrypted (the bytes on disk do not contain it), mode 600/700, a link in its place is refused, a wrong secret fails to read, a file edited by one byte fails the GCM check, two writers take turns.
- Leak tests: the token, the code, the state and the verifier appear in no route answer, log line, audit row, error text, SSE event, member prompt or tool output; the install-secret crawl covers the new folder.
- Flow, against a stub provider on loopback (never a real address): PKCE and `state` are checked; a wrong `state` is refused; a code is exchanged once; a replayed redirect is refused; an `sk-ant-api` key is refused as a plan token; the listener stops on cancel, timeout and a second start; port 1455 busy falls back to the device code.
- Authority: a phone, a remote session, a non-administrator and a hand-off cannot start, finish or remove a sign-in; the hosted switch (D6) refuses plan sign-in.
- Approvals: a member run on a stored sign-in meets the gate exactly as one on the CLI's login; a test pins that no sign-in path lifts an approval or a Full access setting.
- Router: logins first and D115 unchanged; a stopped sign-in (expired, revoked) is a router reason, with the notice and the Engines page's "Sign in again".
- Screen: the six choices; "Nothing" with Ollama found, with it missing, and with sample mode; the click counts above are asserted in the browser test.
- Whole server suite (`bun run test:server:sharded`) before each phase's pull request; the agent suite for the adapter.
- Live (the maintainer's run, never CI): one real Claude sign-in, one real ChatGPT sign-in, one real Ollama start, one real OpenRouter free start. Until then each phase says "built, not run live".

## 8. Prompts and tool texts

None change in phases 1 to 4. The first-start card's words and the notices are person-facing texts, not model prompts. Eval cases to run when a member runs on a new engine: the team evals for Iris, Otto and Leo on that engine (docs/dev/evals.md), compared with their Claude baseline.

## 9. Risks

1. **Provider terms (said once, plainly).** Some providers' terms may forbid a third-party program from using a consumer plan: Anthropic's published rule is that developers may not offer Claude.ai login in their apps or route requests through plan credentials on users' behalf, and may not collect, store or intermediate plan credentials or session tokens (PROVIDERS.md). The maintainer decided on 25 November 2026, after being told, to go ahead. The consequence can be a limit, a refusal or a suspension of the person's own account, and it falls on the person, not on FreeDuet. So the screen says, before the first plan sign-in, in one plain sentence, that the provider's terms may not allow a plan to be used through another program and that an API key or a free model avoids it, with a link to PROVIDERS.md. The rest of this document does not repeat it.
2. **A leaked sign-in is a full plan.** Section 5's protection is real but local (a computer that holds both the folder and the connections key can read it). Disconnect and revoke are one click.
3. **Upstream is not the same product.** Its server half is missing, so the behaviour of a plan token's renewal, expiry and error codes is learned by running it. Claude's year-long token has no refresh; ChatGPT's does [assumed].
4. **Client ids belong to the providers' own tools.** A provider can change or block a client id at any time; the flows would then stop, and the screen falls back to the key path and says so.
5. **Port 1455 and loopback.** A server in a container needs the port published to the computer's loopback only (never to the network); a wrong mapping would expose the listener to the home network. The listener binds loopback, accepts one `state`, and stops after use.
6. **Hosted FreeDuet.** A hosted service holding many people's plans is the clearest "third party using a consumer plan"; D6's `FREEDUET_DEPLOYMENT=hosted` keeps refusing plan sign-in (decision below).
7. **Free engines are not private** (D101) and may stop (limits of OpenRouter's free tier are in PROVIDERS.md); the page says so and the router moves on.
8. **Cost.** A metered key still needs `metered:` on and caps above 0 (D98, PROVIDERS.md rule 4); the page switches nothing paid on.

## 10. Phased plan

| Phase | What | Effort | Executor | Needs |
|---|---|---|---|---|
| 0 | This design, the docs changes, D155 | S | Opus (this pull request) | The maintainer's read |
| 1 | The first-start screen with the six choices and "Nothing": Ollama detection, OpenRouter free card turned on and put in the chain, key cards for Gemini and GLM (presets), the click counts, the risk sentence; sample mode as a separate pull request | M | Haiku for the cards and texts, Sonnet for the chain writing; a review | Nothing from a provider; no sign-in code |
| 2 | The encrypted store, its routes and the leak tests; the install-secret crawl | M | **Sonnet + review** | Phase 1 not required; start in parallel |
| 3 | Claude plan sign-in: PKCE, loopback listener in the server, manual fallback, the token to `claude -p`, Disconnect; live run by the maintainer | L | **Sonnet + review** | Phase 2; the compose file publishes the callback port to loopback only |
| 4 | ChatGPT plan sign-in (redirect on 1455, device code) and a Codex engine that runs a member, after the hands-on check of tool calls and lockdown | L | **Sonnet + review** | Phases 2 and 3's listener; a decision on Codex |
| 5 | xAI device flow and, if an Anthropic-format address exists, a Grok member engine | M | **Sonnet + review** | Phase 2 |
| 6 | The Engines page shows each sign-in's state and "Sign in again"; docs and site wording | S | Haiku | Phases 3 to 5 |

Each pull request opens with "built, not run live" until the maintainer has run it.

## 11. Open decisions for the maintainer

| Decision | Options | Recommendation | Reason |
|---|---|---|---|
| Where the sign-in is kept | (a) encrypted file under the install secret; (b) the CLI's own login folder; (c) the database | (a) | One primitive, one place, a per-installation key (D28), and no contact with the CLI's own folders. |
| Hosted FreeDuet and plan sign-in | (a) keep refusing (D6); (b) allow | (a) | A hosted service keeping many people's plans is the largest terms risk; D6 is a cheap line. |
| Gemini: key or OAuth first | (a) key; (b) Google OAuth | (a) | OAuth gives the Developer API, not the person's plan, needs a registered client, and Google's terms for its CLI's OAuth are against it. |
| ChatGPT before a Codex member engine exists | (a) sign-in only when the engine can run a member; (b) sign in now, light assistants only | (a) | A sign-in that runs nothing is a disappointment and a stored credential for nothing. |
| GLM | (a) key only; (b) also the Coding Plan | (a) | Z.ai's plan may be used only inside listed tools. |
| Order of work | (a) phase 1 first, plan sign-ins after; (b) Claude sign-in first | (a) | Most people have no plan; phase 1 is the larger part of D155 and carries no credential. |

## 12. Built so far

**Phase 3b (17 December 2026, D386, `docs/M1_PLAN.md` section 321): built, not run live.** The stored sign-in is used by the member's `claude -p`. `connection_store.token_for_run` decrypts it in memory (nothing else returns the token); `claude_cli.with_plan_sign_in` adds it as `CLAUDE_CODE_OAUTH_TOKEN` to the child's environment for the `claude-code` adapter (`claude_engine.py`) and for the server's small calls (`claude_cli.run_text`), and only when that environment names no `ANTHROPIC_*` variable; compatible engines start their own environment and never call it. `child_env` is unchanged: this service's own variable stays stripped. The bridge is a child of the CLI, so it starts with the token in its initial environment: the `mcp.json` block blanks the name if the CLI merges it, the bridge's code never reads it and removes it at start, the start-up copy in /proc stays readable only by the same OS user, and the bridge runs no member code and starts nothing. The stderr and the failure texts are cleaned of anything shaped like a plan token. The probe says "signed in" when a usable sign-in is stored (it does not pass the token to `claude auth status`). An expired sign-in, or one the CLI refused, is marked (an empty file beside it): `status` then says "not connected", the next runs use the CLI's own login, and a new sign-in clears the mark. The server's listener now also binds `[::1]` on the same port when it is free there. Still to do in later phases: the page's button and Disconnect revoke, "last check", the port for a container install. Not verified: every flow against Claude itself, that `claude -p` accepts `CLAUDE_CODE_OAUTH_TOKEN` for a token from this flow, what `claude auth status` says with it, and a browser that tries `::1` first.

**Phase 3a (16 December 2026, D383, `docs/M1_PLAN.md` section 318): built, not run live.** The Claude plan sign-in flow, ending with the token in the phase 2 store. `server/src/freeduet/claude-sign-in.ts` (ported from upstream, MIT, see `NOTICE.md`) and `claude-sign-in-routes.ts`: `POST /api/freeduet/connections/claude/start` (PKCE S256, a `state`, a one-shot listener on 127.0.0.1 on a port the system picks, path `/callback`, an answer `{ authorizeUrl, manualUrl }`), `.../finish` (`{ pasted: "code#state" }`, the manual path) and `.../cancel`; agent-freeduet's `PUT /connections/{provider}` (deployment token, `sk-ant-oat01` only, 4096 at most, answers the four status keys). Same guards as phase 2 (hosted 404, `requireAdmin`, `mayChangeEngines`), one audit row for each step with no value of the flow. One sign-in at a time, 15 minutes, a replayed redirect refused. The tab is told "Connected. You can close this tab." or one fixed reason. Phase 3b adds: the token reaching `claude -p` (`engine_adapter.py`, `claude_engine.py`, `child_env`), the test that the bridge child does not inherit it, the compose comment and `PROVIDERS.md` wording, the revoke on Disconnect, "last check", the button on the page (so nobody sees "Connected" while the members still use the CLI's own login), and the port the person's browser must reach in a container install. Not verified: every flow against Claude itself, a browser's behaviour when `localhost` resolves to `::1` first (the listener is on IPv4 only, the redirect names `localhost` as registered), and the listener when the server runs in a container (the browser cannot reach it there, so the manual path is the way).

*Phase 2 design (D381, 16 December 2026): section 13 resolves where the sign-in file and its key live. Phase 2 is built below, not run live (D382).*

**Phase 2 (16 December 2026, D382, `docs/M1_PLAN.md` section 317): built, not run live.** The encrypted store (`agent-freeduet/freeduet/connection_store.py`), `GET` and `DELETE /connections/{provider}` on agent-freeduet, the server's `GET` and `DELETE /api/freeduet/connections/:provider` for the administrator at the computer, the key `FREEDUET_CONNECTIONS_KEY` made by `start.sh` and given to agent-freeduet only. No route stores a sign-in yet, and no token reaches `claude -p` (phase 3). Not verified: the image build with `cryptography`, the PowerShell tests, Windows file locking, and every flow live. Two facts differ from section 13: on a Linux or macOS install the server process reads the whole settings file, so its environment holds the key although no server code names it; and a hosted deployment answers 404 on both routes.

**Phase 1 (2 December 2026, D285, `docs/M1_PLAN.md` section 224): built, not run live.** The page at `/settings/connect` with the seven tiles of section 3, in the approved light design; it writes through the Engines page's own routes and adds no server or agent code. Claude leads to today's way (the Claude program's own sign-in in a terminal), counted honestly as four clicks and a terminal; ChatGPT and Grok say they are not available yet; Gemini and GLM write a key and switch the free card on; "I have none" finds Ollama or offers OpenRouter's free key; "Look around first" says it comes next. The six decisions of section 11 were taken as recommended.

Not built: phases 2 to 6 (the encrypted store, every plan sign-in, a Grok key card, the sample mode, the Engines page's "Sign in again"). Not verified: every flow above against the real providers (no run live), the three key-page addresses (written from memory), how a plan token is handed to `claude -p` and to Codex, whether xAI and Z.ai offer an Anthropic-format address, and the server half of upstream's plan sign-in (not in the clone).

**D286 (2 December 2026, `docs/M1_PLAN.md` section 225): built, not run live.** The chat's missing-engine card is provider-neutral: "Connect your AI" with the seven choices as links (`/settings/connect?tile=<id>`), and Claude's command and Check again under them. "Look around first" counts "Not available yet" (it was "1 click"). Grok: a paid card on the Engines page, shown and off (a paid engine cannot yet be held to a cap), so the Grok tile stays "Not available yet" and says where the card is.

## 13. Phase 2 as it will be built (D381)

*Design (D381, `docs/M1_PLAN.md` section 316); built as phase 2 by D382 (section 317), not run live. It resolves a gap in section 5 before phase 2 starts.*

### 13.1 The gap

Section 5 says the engine adapter decrypts the sign-in in memory under a key derived from `FREEDUET_INSTALL_SECRET`. But the install secret is, by the header of `auth/install-secret.ts`, "in no environment and no mount" that a member's container gets. Checked against the code:

- **Compose.** `docker-compose.yml` names the install secret in no service. The `agent-freeduet` service gets `MANAGED_AGENT_TOKEN`, `AGENT_TOOL_TOKEN`, `FREEDUET_LOCAL_KEY` and `FREEDUET_DATA_DIR=/data`, and the named volume `freeduet-data` is mounted there and in no other service.
- **Windows without Docker.** `Get-AgentEnv` in `scripts/windows/FreeDuet.Lib.ps1` builds the agent's environment without it ("what docker-compose.yml gives it, and nothing else"), and the PowerShell tests pin that it is absent. The agent's data folder is then a host folder (`agent-data`).
- **Supervisor.** `supervisor/tests/install-secret.test.ts` pins that the supervisor does not forward it to a member's computer.
- **The server** is a host process (`scripts/start.sh` starts it with `bun`), not a container. `FREEDUET_DATA_DIR` is named nowhere under `openbot/server/src`: the server has no data folder of its own today, only the database. The folder named in section 5 exists only inside agent-freeduet (`engine_panel.py`, `data_dir`).
- **The adapter** that starts `claude -p` (`claude_engine.py`, `claude_cli.child_env`) is in agent-freeduet.

So section 5 as written needs the secret, or a key derived from it, inside the container that the install-secret rule keeps it out of. The options below close that gap.

### 13.2 What exists today, and is it reusable

- **Server to agent.** The server calls agent-freeduet with the deployment token in the header `x-openbot-agent-token` (`AGENT_TOKEN_HEADER` in `server/src/freeduet/engines-routes.ts`; checked by `_token_ok` and `refuse_without_the_server_token` in `agent-freeduet/freeduet/app.py` against `MANAGED_AGENT_TOKEN`, with no token configured meaning nobody is let in). The server decides WHO may (D106); the agent never sees a person.
- **Provider keys of the Engines page.** `engine_panel.py` (`save_key`, `key_file`, `remove_key`, `key_saved`) writes `<FREEDUET_DATA_DIR>/keys/<provider>` in the agent's volume, mode 600 in a folder with mode 700, replaced from a temporary file. The key arrives once in `PUT /engines/panel/{provider}/key` (route `engines_panel_save_key`), is never returned (a card shows `keySaved` and nothing else), and is read by `compatible_engine.read_key`, which refuses a hidden folder, `CLAUDE_CONFIG_DIR`, a wrong shape and a Claude plan token (`SUBSCRIPTION_TOKEN_MARKERS`). **It is not encrypted.** It is a plain file protected by mode and by the volume. So the pattern to reuse is the route shape, the folder rules and the "who reads it" rule, not the encryption: encryption is new.
- **The server's own encrypted store.** `server/src/credentials.ts` (`encryptSecret`, `decryptSecret`, table `credentials`, keyed by `KEY_ENCRYPTION_KEY`, which `scripts/start.sh` generates and `config.ts` requires). `Get-AgentEnv` says the agent gets "no database address, no vault key", so the agent cannot read it.
- **What the child process sees.** `claude_cli.child_env` is an allowlist and then strips every `ANTHROPIC_*` name and `CLAUDE_CODE_OAUTH_TOKEN` (`_key_or_token`). The compose file's comment says that name is "never passed here, on purpose". Phase 3 must change that deliberately (a parameter for one run, not an allowlist entry), with `tests/test_credentials_untouched.py` and the compose comment updated. Phase 2 changes none of it.
- **A run's request body is not a safe carrier.** The run goes to `POST /` as an AG-UI request; other agents' tests pin that forwarded properties stay out of prompts (`agent-adk/tests/test_forwarded_props_stay_out.py`). A token that rides in every run request is a token one bug from a prompt, a transcript or a log.

### 13.3 The options

All options put the plaintext in the memory of agent-freeduet during a run, because the process that starts `claude -p` is there. That cannot be avoided, and it is not a new class of exposure: that container already holds the CLI's own login volume and the plain provider keys. What differs is what else a thief gets, and what is on the wire.

| | (a) Server keeps the file; plaintext sent per run | (b) Agent's volume keeps the file; server sends an HKDF key per run | (c) Agent's volume keeps the file under a key only the agent holds | (d) Server's database, `credentials` table, under `KEY_ENCRYPTION_KEY`; plaintext sent per run |
|---|---|---|---|---|
| Where the file is | A new data folder on the host, owned by the server (there is none today) | `<FREEDUET_DATA_DIR>/connections/` in `freeduet-data` | Same as (b) | A database row |
| Key | HKDF of `FREEDUET_INSTALL_SECRET`, server side | HKDF(install secret, provider id), derived in the server | A new secret, `FREEDUET_CONNECTIONS_KEY`, written by `scripts/start.sh` like the others, in the agent's environment only | `KEY_ENCRYPTION_KEY` |
| Compromised member computer | Nothing: it has neither the host folder, nor a secret, nor the agent token. It can reach the server as loopback on Docker Desktop, where the pairing cookie (D28) keeps it out of the routes | Same | Same | Same |
| Compromised agent-freeduet | Sees only a token a run sends while the process is up; cannot read the file, the secret or the database | Sees the file and the key of the Claude provider, so the token; cannot derive another provider's key or the secret (HKDF is one way) | Sees the file and the key, so the token. Not the install secret, not the database | Same as (a) |
| Copied backup of the agent's volume | Has no sign-in | Has the file but not the key (the key is made from the secret, which is not in the volume): unreadable | Has the file but not the key (the key is in `.env` and the container's environment, not in the volume): unreadable | Has no sign-in |
| Copied backup of the host (the repository folder with `.env`, and the data folder) | Has file and secret together if both are in the backup: readable. Said on the page, as section 5 says | Has the secret (`.env`) but not the file, unless the volume is copied too | Has the key (`.env`) but not the file, unless the volume is copied too | Database dump plus `.env`: readable together |
| Install-secret rule and crawl (`server/tests/install-secret.test.ts`) | Holds: the secret stays in the server. The list of files that name it grows by the store file | **Bends:** a key derived from the secret leaves the server in a request. The secret itself does not, but the rule's sentence ("in no environment and no mount that container gets") would have to be reworded | Holds unchanged: the secret never leaves; the list stays at twelve files | Holds: the secret is not used at all |
| How the token reaches the one `claude -p` | In the run request (a new field; the body risk above), held in memory for the run, then placed in that one child's environment | In the run request (the key), the agent reads the file and decrypts | The agent reads the file, decrypts in memory, places it in that one child's environment. Nothing on the wire per run | In the run request, as (a) |
| Per-run exposure on the wire | The token, on loopback, every run | A key, on loopback, every run | None per run. The token crosses once, when phase 3 stores it (like the key PUT of the Engines page) | The token, every run |
| New dependency | None in the agent. The server already has WebCrypto in Bun | Python AES-GCM needs a library (`cryptography`): `agent-freeduet/requirements.txt` has none | Same as (b) | None |
| Fits `engine_panel.py` pattern | No: the data folder, the route and the run request are all new | Partly (folder, route) | **Yes**: same volume, same folder rules, same server-to-agent PUT, same "never returned" rule; only the encryption is new | No |

Other options found and set aside: the CLI's own login folder (`CLAUDE_CONFIG_DIR`, the `freeduet-claude-login` volume): the rules in `docs/PROVIDERS.md` and test `test_credentials_untouched.py` keep FreeDuet code out of it, and section 11 already chose against it. A plain file with no encryption, as the Engines page's keys: weaker than section 5 promises, so not offered.

### 13.4 Recommendation

**(c).** The file lives in agent-freeduet's volume, encrypted with AES-256-GCM under `FREEDUET_CONNECTIONS_KEY`, a new secret that `scripts/start.sh` writes to `.env` once (like `FREEDUET_LOCAL_KEY`) and compose and `Get-AgentEnv` give to agent-freeduet only.

1. The install-secret rule and its crawl stay exactly as they are: nothing derived from the secret leaves the server (the crawl test and the secret stay at twelve files).
2. It reuses the pattern that already works for keys: the volume, the folder rules, the deployment token, the "arrives once, never returned" PUT.
3. The token crosses the wire once, when stored, and is never in a run request, so a run's body and transcript never carry it. A volume backup alone, or `.env` alone, is not enough.

The price, said in the page's words: a computer that holds both the volume and `.env` can read it. That is the same sentence as section 5, with "the install secret" replaced by "the connections key". The decision to change section 5's wording (the key is not derived from the install secret) is in 13.8.

**Files phase 2 touches under (c), and no others:**

| File | Change |
|---|---|
| `openbot/agent-freeduet/freeduet/connection_store.py` (new) | The store: path, folder 700, file 600, rename from a temporary file, `O_NOFOLLOW`, 64 KiB cap, a lock, AES-256-GCM with a fresh 12-byte IV, the provider id as associated data, HKDF for the per-provider key, `status()` and `remove()`. No function returns the token; phase 2 has no `write` that a route can call (a `write` exists only for tests and for phase 3) |
| `openbot/agent-freeduet/freeduet/app.py` | Two routes behind the existing token check: `GET /connections/{provider}` and `DELETE /connections/{provider}` |
| `openbot/agent-freeduet/requirements.txt`, `requirements-windows.txt`, `Dockerfile` if needed | `cryptography`, pinned (decision 13.8) |
| `openbot/server/src/freeduet/connections-routes.ts` (new) | The server's two routes, the guards, the audit row |
| `openbot/server/src/app.ts` | Mounts the routes (an existing upstream file: a row in `docs/UPSTREAM_TOUCHES.md` if it is one) |
| `openbot/server/src/auth/remote-limits.ts` | One `LEDGER` row refusing `ALL /api/freeduet/connections/*` for a remote session |
| `openbot/scripts/start.sh`, `openbot/docker-compose.yml`, `openbot/scripts/windows/FreeDuet.Lib.ps1` (and its tests) | Generate and pass `FREEDUET_CONNECTIONS_KEY` to the agent only |
| Tests, listed in 13.6 | New files only |
| `docs/design/connect-your-ai.md`, `docs/M1_PLAN.md`, `docs/UPSTREAM_TOUCHES.md` | Built so far, the section, any upstream row |

If the maintainer prefers (a) instead, the agent files drop out, and the server gets a data folder, a store and a run-request field; the crawl list grows by one file (13.6).

### 13.5 The phase 2 routes

Server side, in `server/src/freeduet/connections-routes.ts`, shaped like `engines-routes.ts`:

| Route | Answers | Who |
|---|---|---|
| `GET /api/freeduet/connections/:provider` | `{ connected, provider, expiresAt, lastCheckedAt }` and nothing else. Provider is a closed list (phase 2: `claude`) | Administrator at the computer |
| `DELETE /api/freeduet/connections/:provider` | `{ removed }`. Deletes the file; in phase 3 also asks the provider to revoke where it has an address | Administrator at the computer |

Guards, all reused, none new:
- `requireAdmin` (`auth/guards.ts`): a non-administrator gets 403.
- `mayChangeEngines` (`freeduet/at-the-computer.ts`, D106), through the same `mayChange` helper pattern as `engines-routes.ts`: the administrator at the computer, or signed in from a browser holding a live `computer` pairing of the same person. A remote session, a phone paired as a `device`, an unpaired browser and a tunnel in single-user mode are refused with the same two words (`NOT_AT_THE_COMPUTER`, `NOT_PAIRED_WITH_THE_COMPUTER`).
- The `LEDGER` row in `auth/remote-limits.ts` (the "engines" row's twin), so `tests/remote-limits-ledger.test.ts` (every registered route is decided) stays green.
- `isHosted` (`freeduet/deployment.ts`, D6): in a hosted deployment the routes answer as if there is no connection and the remove does nothing. Plan sign-in is refused there already.
- A hand-off: these routes take the person's session; a member reaches the server only through `/api/agent-tools/call` with `AGENT_TOOL_TOKEN`, on a fixed list of tools. A test pins that no tool reaches `/api/freeduet/connections` (that the list has none is checked in the test, not assumed here).
- The audit trail: one row for "removed" (who, when, provider; no token). The "signed in" and "renewed" rows are phase 3.

Agent side: `GET` and `DELETE /connections/{provider}`, behind `refuse_without_the_server_token`, `Cache-Control: no-store`, answers with the same four fields, and a refusal in one word of a closed list.

"Last check" has no source yet in phase 2 (nothing checks); it is `null` until phase 3 writes it.

### 13.6 Tests (as in section 7, adapted to (c))

Each must fail before and pass after; "the real gate" means the route behind its real guards, not only the store.

- **Store** (`agent-freeduet/tests/test_connection_store.py`): the bytes on disk do not contain the token; modes 600 and 700; a link in the file's place is refused; a file over 64 KiB is refused; a wrong key fails to read; a file edited by one byte fails the GCM check; a file moved to another provider's name fails (the provider is associated data); two writers take turns; the key's shape is checked (a missing or short key refuses to start the store, and says so, never falling back to a plain file).
- **Leak** (agent and server): a canary token, written through the test-only `write`, appears in no answer of the agent's routes, no server route answer, no log line (captured), no audit row, no error text, no SSE event of the stub run; and the connections key is in no environment that `claude_cli.child_env` returns and no `mcp.json`. The canary is built at run time, never written as one literal (secret scan).
- **Authority** (server, real app): a remote session, a phone `device` pairing, an unpaired browser, a non-administrator, a tunnel in single-user mode and a hosted deployment are refused on both routes and nothing is deleted; the agent refuses a missing or wrong deployment token; no agent tool reaches the routes.
- **Crawl** (`server/tests/install-secret.test.ts` and a new Python crawl): see 13.7.
- **Status**: connected, expiry and last check come back, and the answer's keys are exactly those four; a broken file reads as "not connected", never as an error that quotes content.
- **Remove**: the file is gone and the status says so at once; removing twice is harmless.
- **Unchanged behaviour**: `test_credentials_untouched.py` and the `child_env` tests stay green; a test pins that phase 2 changes no environment passed to `claude -p`.
- **Runs**: the agent suite, then `bun run test:server:sharded` before the pull request opens (it adds a file and a route under `openbot/server`), plus the PowerShell tests for `FreeDuet.Lib.ps1` if they run in CI.

### 13.7 How the crawl changes, and why that does not weaken D28

- **Under (c) the existing crawl test does not change.** `server/tests/install-secret.test.ts` still pins that exactly twelve server files name the install secret: no server file touches the new key, because the server never has it. The new routes must not appear in that list, and the test shows they do not.
- **A second crawl is added on the agent side** (Python): the connections key is named in a closed list of agent files (the store, `app.py` for the check that it is set, nothing else), the secret `FREEDUET_INSTALL_SECRET` is named in none, and no route of the real agent app returns either.
- **Under (a) instead,** the server list grows from twelve to thirteen (the store file) and the expected list in the test is edited on purpose; the test's own comment says a new file fails there "on purpose: look at what it returns".
- **Why D28 is not weakened.** D28's rule is that the install secret tells the person's browser from a member's computer. Under (c) the secret is used for exactly what it is used for today and nothing more, and the new key does not tell anyone from anyone: it protects a file at rest. A member's computer holds neither key. A weaker crawl is not an option: the list of files naming the install secret is not loosened, and a second list is added for the second secret.

### 13.8 What phase 2 does NOT do

- No sign-in flow: no PKCE, no `state`, no authorize link, no code exchange, no button (phase 3).
- No listener on any port, and no publishing of the callback port in compose (phase 3).
- No token in any `claude -p`: `child_env` still strips `CLAUDE_CODE_OAUTH_TOKEN` and every `ANTHROPIC_*` name, the compose comment is unchanged, and the router's behaviour is unchanged (phase 3).
- No `write` route and no `PUT`: nothing can store a sign-in through the app until phase 3. The store's `write` is reachable only from tests.
- No renewal, no revoke call, no "Sign in again" (phases 3 and 6).
- No change to the Engines page, to the first-start screen, to the keys of `engine_panel.py` (they stay plain files; encrypting them is a separate decision), or to any approval rule.
- Not verified at all: that the Claude CLI, when it starts the bridge as a stdio server (`claude_cli.py`, the `mcp.json` with its own `env`), does not also hand it the parent's `CLAUDE_CODE_OAUTH_TOKEN`. Phase 3 must test it before the token goes into a child's environment. Not run live.

### 13.9 Decisions left to the maintainer

| Decision | Options | Recommendation | Reason |
|---|---|---|---|
| Where the file and key live | (a) server host folder, per-run plaintext; (b) agent volume, HKDF key per run; (c) agent volume, own key; (d) database | (c) | Keeps the install-secret rule and its crawl unchanged, reuses the Engines page's key pattern, and puts no token or key in a run request. Costs one new secret and, under (c), a Python dependency |
| Reword section 5 ("derived from the install secret") | (a) keep the sentence and derive from it; (b) change it to "the connections key" | (b), if (c) is chosen | The sentence cannot be true in a container that must not hold the secret. It is a public wording and a security statement, so it is his |
| A Python AES-GCM dependency in agent-freeduet | (a) add `cryptography`, pinned; (b) do the encryption in the server and keep the agent free of crypto (option (a) above) | (a) | One well-known library, in both requirements files; it is the price of keeping the secret out of a run request. Changes the image and the Windows install |
| Where `FREEDUET_CONNECTIONS_KEY` comes from on existing installs | (a) `start.sh` generates it once at the next start; (b) generate it only when the first sign-in is stored | (a) | Same as the other secrets; an install with no sign-in has nothing to protect, but a key that already exists cannot be missing at phase 3 |
| Losing the key | (a) the person signs in again (the file is useless without it); (b) keep a recovery copy | (a) | A sign-in is not precious: signing in again is one flow. A recovery copy is another place to leak it |
| `last check` in the status | (a) `null` until phase 3; (b) the file's write time | (a) | Phase 2 checks nothing; a made-up time is a false statement |
| The status route's reach | (a) administrator at the computer only; (b) any signed-in administrator, remote too | (a) | Same as every Engines route; a remote session sees nothing about the credentials |
| Encrypting the Engines page's existing key files | (a) later, separate pull request; (b) now | (a) | Not asked, and a refactor nobody asked for is a regression risk. They are plain files today (`engine_panel.py`): that is a fact to state, not to fix here |
| Compose comment and `PROVIDERS.md` wording about a stored plan token | (a) update in phase 3 with the code; (b) now | (a) | They describe code that is true until phase 3 |

### 13.10 Claims in sections 5 and 9 that did not hold against the code

- Section 5: "under a key derived (HKDF) from `FREEDUET_INSTALL_SECRET`... the engine adapter decrypts it in memory": the adapter is in a container that the install secret is, by design, kept out of (13.1). The recommendation changes the key, not the secret's reach.
- Section 5: "written by a rename from a temporary file (as `engine_panel.py` writes keys)": true for the write (`save_key`), but those key files are not encrypted, so "the same pattern" covers the folder and file rules only (13.2).
- Section 5: "the run reads it only to start one process... no member container, tool or MCP server sees it": the container part holds (13.1), the MCP part is not verified (13.8).
- The existing `CLAUDE_CODE_OAUTH_TOKEN` rules in `claude_cli.py` and the compose file are written for the time before section 5; they are correct today and are phase 3's to change.
