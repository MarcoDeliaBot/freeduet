# Voice plan: read aloud and a call

Plan, with slice S1 built (section 8) and slice S5 built for Sofia with OmniVoice (section 12). Written 2026-11-14 for the roadmap row "Voice" ([ROADMAP.md](../ROADMAP.md), Later). Read on origin/main at commit 452e060.

Tags: **[code: path:line]** read in this repository on origin/main. **[doc: URL]** stated by a public page, read 2026-11-14. **[assumed]** my inference, or not checked. Nothing tagged [assumed] may be built on as fact.

## 1. What the person gets

- Members read their answers aloud on the person's own computer, at no cost. No audio leaves the machine unless the person turns on a cloud voice with their own key.
- The person talks to a member in a call: first push-to-talk, later a live conversation.
- Nothing is recorded or kept unless the person asks. Today's live call keeps its transcript, so this plan changes that (decision D1).

## 2. What exists today

### 2.1 Dictation (speech to text): optional, off by default

| Step | Where | What it does |
|---|---|---|
| Switch | [code: openbot/.env.example:261-297] (all commented); [code: openbot/scripts/start.sh:265-269] | Off unless `FREEDUET_DICTATION=local`. Then `start.sh` starts the `whisper` service. |
| Record | [code: openbot/app/src/components/channels/composer/dictation-controls.tsx:32]; [code: openbot/app/src/lib/dictation/recording.ts:44-49] | "Dictate a message" button, shown only when transcription is on ([code: openbot/app/src/components/channels/composer/use-dictation.ts:38]). `MediaRecorder` in WebM/Opus, MP4 or WAV. |
| Limits | [code: openbot/app/src/lib/dictation/session.ts:82]; [code: openbot/shared/dictation.ts:1-3] | Stops at 120 s. 10 MiB at most. 60 s timeout. |
| Upload | [code: openbot/app/src/lib/dictation/recording.ts:141-150] | One file, sent after Stop. No streaming. The browser's language code is sent as a hint. |
| Server | [code: openbot/server/src/app.ts:692-696]; [code: openbot/server/src/dictation/routes.ts:35, 44-46, 59-60, 70, 94] | Route `/api/audio/transcriptions`. Header check, one request per person and 8 per process, size limit, 60 s timeout. No disk write in this path (grep found none). |
| Adapter | [code: openbot/server/src/dictation/provider.ts:30-46, 72-74] | Multipart POST to `${TRANSCRIPTION_BASE_URL}/audio/transcriptions`. |
| Local service | [code: openbot/docker-compose.yml:466-500]; [code: openbot/whisper/entrypoint.sh:50-62] | whisper.cpp v1.9.5 at a pinned commit ([code: openbot/whisper/Dockerfile:21-30]). CPU only. Port 4240 on 127.0.0.1 only ([code: openbot/docker-compose.yml:477]). Read-only root, `cap_drop: ALL`, 128 MB `/tmp`. Converted audio is written to `/tmp` ([code: openbot/whisper/entrypoint.sh:59]). Whether it is deleted afterwards: [assumed], not checked. |
| Models | [code: openbot/shared/whisper-models.ts:40-65, 85-92]; [code: openbot/whisper/fetch-model.ts:14-15, 81-87, 103-105, 123-126] | Closed list, SHA-256 pinned. A file that does not match is deleted. Default `large-v3-turbo-q5_0`. |

What it costs, as far as the code and docs say:

- **Disk.** Model files: 574,041,195 bytes (default), 1,624,555,275 (`large-v3-turbo`), 487,601,967 (`small`), 147,951,465 (`base`). VAD model: 885,098 bytes ([code: openbot/shared/whisper-models.ts:44, 50, 56, 62, 89]). Image size: not measured [assumed unknown].
- **Memory.** The maintainer measured 783 MB (default) and 1.75 GB (`large-v3-turbo`) ([code: docs/M1_PLAN.md:185]). The doc does not name the metric; read as memory in use [assumed]. whisper.cpp's own table lists about 852 MB for `small` and about 3.9 GB for `large` ([doc: https://github.com/ggml-org/whisper.cpp], "Memory usage", with no note on what the figure measures).
- **Speed and accuracy.** On 100 Italian FLEURS read clips with 16 threads, the maintainer measured: default WER 2.8%, median 9.78 s per request, p95 17.42 s; `small` WER 7.9%, 1.83 s ([code: docs/M1_PLAN.md:185]). Clip lengths are not in the doc. The eval records them ([code: evals/dictation/wer.ts:143-147]), so the real-time factor is unknown here. Sending the language roughly halved the time at 4 threads ([code: docs/M1_PLAN.md:185]).
- **Limits.** The test set is read speech, not a phone call ([code: docs/M1_PLAN.md:170]). An empty transcript shows "No speech was detected" ([code: openbot/server/src/dictation/routes.ts:103-105]). "Transcribe and send" submits the text with no review step ([code: openbot/app/src/components/channels/composer/dictation-controls.tsx:208-209]).

### 2.2 Live voice call: already in the code, cloud only, off by default

- **Switch.** Off unless `VOICE_PROVIDER`, `VOICE_MODEL` and `VOICE_API_KEY` are set ([code: openbot/server/src/voice/config.ts:16-22]). The widget needs the `voice` capability ([code: openbot/server/src/app.ts:536]; [code: openbot/app/src/lib/voice/use-voice-call.ts:54]).
- **Two cloud engines.** OpenAI realtime over WebRTC: the server exchanges the SDP offer with `api.openai.com/v1/realtime/calls` ([code: openbot/server/src/voice/provider.ts:199-273, 249]). xAI realtime over WebSocket with PCM at 24 kHz ([code: openbot/server/src/voice/provider.ts:120-197]; [code: openbot/app/src/lib/voice/websocket.ts:96]). The browser takes the microphone ([code: openbot/app/src/lib/voice/webrtc.ts:44-48, 113]) and streams to the provider directly, as the guide says ([code: openbot/docs/configuration.md:486]).
- **What leaves the machine in a call.** Microphone audio, to the provider. The call context as text, up to 12,000 characters: recent thread messages and earlier voice chats ([code: openbot/app/src/lib/voice/session.ts:154-164]; [code: openbot/app/src/components/channels/channel-chat.tsx:1413-1416]). Each agent answer, returned as text so the voice model can read it aloud ([code: openbot/app/src/lib/voice/session.ts:316-334]; [code: openbot/server/src/voice/provider.ts:84-87]).
- **Tools and turns.** One tool, `ask_agent` ([code: openbot/server/src/voice/provider.ts:94-95]). A request is refused while a turn runs ([code: openbot/app/src/components/channels/channel-chat.tsx:1421-1428]). Barge-in: on the OpenAI path, server voice detection with `interrupt_response: true` ([code: openbot/server/src/voice/provider.ts:235-239]); on the xAI path the browser cuts playback ([code: openbot/app/src/lib/voice/websocket.ts:198-218]).
- **Transcripts are kept.** Ending a call saves it ([code: openbot/app/src/lib/voice/use-voice-call.ts:30]) into table `voice_sessions` ([code: openbot/server/src/voice/sessions.ts:198-209]). The browser also keeps unsaved transcripts in local storage ([code: openbot/app/src/lib/voice/outbox.ts:21]). The session routes are only GET and POST ([code: openbot/server/src/voice/session-routes.ts:29, 47]). No route or job deletes a session; rows go only with their channel or user ([code: openbot/server/src/db/schema/voice.ts:21, 24]).
- **Limits.** 15 minutes per call ([code: openbot/app/src/lib/voice/session.ts:176]). Five connection attempts per person per minute ([code: openbot/server/src/voice/routes.ts:19-20]).
- **Approvals.** No approval code in `server/src/voice` or `app/src/lib/voice` (grep). No code connects a spoken answer to an approval card.
- **Roadmap conflict.** The roadmap says the voice engine "is not chosen yet" ([code: docs/ROADMAP.md:59]). The code already has two cloud engines.

### 2.3 Read aloud (text to speech): not in the code

No speech synthesis call, read-aloud control or TTS service in `openbot/app/src` or `openbot/server/src` (grep: none). TTS appears only in skill text in `openbot/examples/freeduet/skills.yaml`, as a service a skill may name ([code: openbot/examples/freeduet/skills.yaml:1604, 1612]).

### 2.4 Plan row

F17 "Voice in", milestone M5, plans dictation for Iris and Wren ([code: docs/PROJECT.md:198]).

## 3. The design

### 3.1 Smallest version worth shipping (V1)

Two parts, no new server code.

1. **Read aloud in the browser.** A "Read aloud" control under each member reply, and a switch in settings. Both off by default. It uses the Web Speech API's speech synthesis and only voices whose `localService` is true. MDN defines that as a voice "supplied by a local speech synthesizer service" ([doc: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService]). If no local Italian voice exists, the switch says so and stays off. Text is cleaned first: no code blocks, no table cells read one by one. The switch is kept in the browser, as the voice outbox already does ([code: openbot/app/src/lib/voice/outbox.ts:21]).
2. **Push-to-talk turn.** Hold the microphone. Dictation (section 2.1) fills the draft, and the text is sent as a normal chat message. The member's reply is read aloud. States: idle, listening, transcribing, waiting, speaking. A press during speech stops it and starts listening. No barge-in in V1. An approval card stays on screen. The call says "please check the card in the chat" and does not read a spoken yes or no as an answer.

Why this one: it needs nothing new on the server, costs nothing by default, writes no audio file and keeps nothing new. Its speed is the speed of local dictation: with the default model, a median of 9.78 s per request on the maintainer's computer (decision D4).

Browser facts behind V1:

- Speech synthesis is "Baseline widely available" since September 2018 ([doc: https://developer.mozilla.org/docs/Web/API/SpeechSynthesis]).
- Speech recognition is "limited availability": Chrome and Edge 139 and later, Firefox 160 listed, Safari not supported ([doc: https://web-platform-dx.github.io/web-features-explorer/features/speech-recognition]). V1 does not use it.
- Firefox includes no voices of its own, and on desktop Chrome the preloaded voices all need online access and have no lower-quality offline variant ([doc: https://readium.org/speech/docs/WebSpeech.html]). So V1 skips network voices. [assumed] A network voice sends the text to a remote service.
- For recognition, MDN says the platform's service is the default, and local processing is something the page can ask for ([doc: https://developer.mozilla.org/docs/Web/API/Web_Speech_API]). Chrome's proposal page does not say where the default runs ([doc: https://groups.google.com/a/chromium.org/g/blink-dev/c/P8P-x7AnC6I]).

### 3.2 What comes after

- **V2: local neural voice on the server (CPU).** Built for Sofia only, with OmniVoice (section 12, D410). Opt-in like dictation (`FREEDUET_TTS=local`). A closed voice list pinned by SHA-256, as in `whisper-models.ts`. Audio returned to the browser and kept in memory only. Runtime candidate: sherpa-onnx, Apache-2.0 per an aggregator page ([doc: https://awesome.ecosyste.ms/projects/github.com%2Fk2-fsa%2Fsherpa-onnx]); the repository itself was not opened. Needs D2, D5 and a benchmark on the maintainer's computer. Size L.
- **V3: cloud voice with the person's own key.** Off by default. The `VOICE_*` path stays as it is. Needs D1 and D6. Size M.
- **V4: real-time duplex on this computer.** Not recommended now. Speech-to-text is batch (one file after Stop). Voice detection runs inside the whisper server ([code: openbot/whisper/entrypoint.sh:54]), not on a live stream. The default model needs about 10 s per request. The cloud call already has barge-in.

### 3.3 Local text-to-speech engines

Read from public pages on 2026-11-14. Nothing was installed or measured here.

| Engine | Italian | Code licence | Voice licence | Size | Speed claim | Usable in an MIT product? |
|---|---|---|---|---|---|---|
| Piper | Yes, `it_IT` ([doc: https://github.com/rhasspy/piper/blob/6c5e283439f8400aa7a2652aafbedfb77ca3fc22/README.md?plain=1]) | MIT per an aggregator page ([doc: https://awesome.ecosyste.ms/projects/github.com%2Frhasspy%2Fpiper]); the README names no code licence. Repo archived read-only on 6 Oct 2025; the README names no successor. A GPLv3 line exists as piper1-gpl, which moved to the OHF-Voice organisation ([doc: https://github.com/OHF-Voice/piper1-gpl/releases]). Link between the two: [assumed]. | The voices repository card says `license: mit` ([doc: https://huggingface.co/rhasspy/piper-voices/blob/main/README.md?code=true]); no per-voice licence on it. Italian `riccardo` x_low folder: 28.2 MB ([doc: https://huggingface.co/rhasspy/piper-voices/tree/a5400b9af996fd43eab8da0801c320629828f62a/it/it_IT/riccardo]). Its licence and dataset: not read [assumed open]. | Voice folder 28.2 MB | "fast, local neural text to speech", "optimized for the Raspberry Pi 4"; no figures (README) | Archived MIT line: candidate, after the voice check. GPLv3 line: no. |
| Kokoro-82M | Yes: `if_sara`, `im_nicola`; Target Quality B and Overall Grade C, which the page calls estimates, with no letter scale explained ([doc: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md]) | Apache-2.0 ([doc: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/README.md]) | Training: permissive or non-copyrighted audio; CC BY 3.0 and CC BY 4.0 sources named. The Italian table has no licence column; the CC BY column appears only in the Japanese and French tables ([doc: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md]). | 82 million parameters. File size not read [assumed about 0.3 GB at 32-bit]. | Raspberry Pi 4 real-time factor 3.19 at 4 threads; the page does not define the factor ([doc: https://k2-fsa.github.io/sherpa/onnx/tts/pretrained_models/kokoro.html]) | Model: candidate. The card's example installs espeak-ng (GPL-3.0-or-later, [doc: https://github.com/espeak-ng/espeak-ng/]) and does not say why: decision D5. |
| XTTS-v2 | Yes ([doc: https://huggingface.co/coqui/XTTS-v2/blob/v2.0.1/README.md]) | Model under Coqui Public Model License: "only non-commercial use" ([doc: https://huggingface.co/coqui/XTTS-v1/raw/main/LICENSE]). Code licence not checked [assumed]. | Same licence | Not stated | "< 200ms" streaming latency; hardware not named ([doc: https://coqui-tts.readthedocs.io/en/latest/models/xtts.html]) | No. Non-commercial, and it clones voices from a short clip, which is out of scope. |
| MeloTTS | No: English, Spanish, French, Chinese, Japanese, Korean ([doc: https://github.com/myshell-ai/MeloTTS]) | MIT ([doc: https://github.com/myshell-ai/MeloTTS]) | Not stated | Not read | "Fast enough for CPU real-time inference"; no figures (same README) | Licence fits, but no Italian. Not a candidate. |

### 3.4 Call options compared

| Option | Built? | Latency | Barge-in | What leaves the machine | Verdict |
|---|---|---|---|---|---|
| Push-to-talk, local (V1) | No | Recording, upload and transcription (9.78 s median with the default model; 1.83 s with `small`), then the member's turn | Stop button only | Nothing, with local voices and local whisper | Smallest first version |
| Live cloud call (exists) | Yes, opt-in | Provider's realtime latency, not measured here | Yes (server detection on the OpenAI path) | Microphone audio, call context, agent answers; transcripts kept in the database | Keep as opt-in; fix transcripts (D1) |
| Local duplex | No | Needs streaming speech-to-text and speech | Needs detection on a live stream | Nothing | Later (V4) |

### 3.5 Interruptions

- V1: a press stops speech. The chat's stop button stops the member's turn ([code: openbot/docs/configuration.md:494]; the busy message names it: [code: openbot/app/src/lib/voice/session.ts:331-334]).
- Cloud call: barge-in is on (section 2.2).
- Hanging up does not undo work already started ([code: openbot/docs/configuration.md:494]). The plan keeps that rule.

### 3.6 Approval cards by voice

- Rule: a spoken "yes" never approves a send, a payment or any account action ([code: CLAUDE.md, "Rules that never bend"]).
- Today: no code connects a spoken answer to an approval card (section 2.2).
- V1: the call reads a short line about the card and handles no spoken yes or no.
- Decided 14 November 2026: D3, a spoken yes never approves.

### 3.7 Voice cloning: out

A real person's voice needs that person's consent. XTTS-v2 clones from a short clip ([doc: https://huggingface.co/coqui/XTTS-v2/blob/v2.0.1/README.md]). No version of this plan clones a voice.

## 4. Slices (one PR each)

| # | Builds | Tests that prove it | Needs first | Size |
|---|---|---|---|---|
| S1 | Read-aloud control, settings switch, text cleaning, local-voice filter. New `openbot/app/src/lib/voice/speech.ts`; touches `chat-transcript.tsx` | Unit: voice filter (`localService` only, Italian match), text cleaning, off by default. Component: stubbed `speechSynthesis`; nothing spoken without the switch | D2 | S |
| S2 | Push-to-talk turn: a state machine over the existing dictation hook; no server change | Unit: each state, and stop. Extend `evals/dictation/freeduet-dictation-e2e.ts` to one full turn with a fake reply. Latency from proof 7a on the maintainer's computer | S1; D4; `FREEDUET_DICTATION=local` on the test stack | M |
| S3 | Call transcripts opt-in: off by default, no save without the setting, delete of a person's own sessions | Server: delete touches only own rows; `LOOPBACK_PEER` where a person is needed. App: no save with the setting off | D1 | M |
| S4 | Docs match the code: the roadmap row names the two cloud engines and local dictation | Docs review; no code | D6 | S |
| S5 | V2 local voice: `FREEDUET_TTS=local`, closed voice list with pinned SHA-256, service behind a profile, audio in memory only | Registry test (sizes and hashes equal the pinned values); fetch test like `fetch-model.test.ts`; route tests (size limit, `no-store`, 503 when off); CPU benchmark on the maintainer's computer. A new Dockerfile is added to `openbot/.github/published-images.json` | D2, D5 | L |
| S6 | V3 cloud voice with the person's own key | Route tests; no call without the key; privacy text checked | D1, S3 | M |

## 5. Rules that must hold

- **Logins first.** A metered voice is never first and never on by default. A cloud voice uses the person's own key and stays off ([code: CLAUDE.md, "Rules that never bend"]).
- **No subscription credential** is read, copied or forwarded. `VOICE_API_KEY` is an API key set by the operator, never a login.
- **No secrets and no personal data** in the repository. Tests use the FLEURS clips already in the eval cache.
- **Account actions keep the person's approval.** A voice never gives it (section 3.6).
- **No audio leaves the machine** unless the person turns on a cloud voice with their own key. Audio stays in memory.
- **Nothing recorded or kept** unless the person asks. The live call breaks this today (D1).
- **Change only what a slice asks.** Upstream files get a row in `docs/UPSTREAM_TOUCHES.md`. `chat-transcript.tsx` already has one ([code: docs/UPSTREAM_TOUCHES.md:133]).
- **Licences.** Third-party code and voices go in `NOTICE.md`. The CC BY sources named on the Kokoro card carry their own terms: read them before use [assumed].
- **Public wording.** The repository names no private project and no source of ideas ([code: CLAUDE.md, "Public wording"]).

## 6. Open decisions for the maintainer

| # | Decision | Options | Recommendation | Reason |
|---|---|---|---|---|
| D1 | Keep call transcripts? Today they are saved at call end and kept in the browser until saved | (a) keep as is; (b) opt-in, off by default; (c) delete after N days | (b) | Nothing is kept unless the person asks (section 5) |
| D2 | Engine for the first read-aloud | (a) browser voices, local only; (b) local neural voice on the server (Piper or Kokoro); (c) cloud voice with own key | (a) now; (b) after a benchmark and the licence check | (a) costs nothing, needs no install, writes no file **Decided 21 December 2026, 18:26 (D410): (b) for Sofia only, with OmniVoice and a fixed voice model (section 12).** |
| D3 | Can a spoken answer ever approve an action? | (a) never by voice; (b) spoken yes for low-risk items; (c) spoken phrase bound to the card on screen | (a) for every version in this plan. Decided 14 November 2026: (a). An approval is always a press on the card; voice can read the card out, never approve it. | A spoken yes is not the person's written approval; (c) can be designed later |
| D4 | Which local speech-to-text model for calls | (a) default `large-v3-turbo-q5_0`: WER 2.8%, median 9.78 s; (b) `small`: WER 7.9%, 1.83 s; (c) measure both on call-like clips first | (c), then choose | 9.78 s per request is slow for a conversation; `small` makes more errors. The figures come from read speech |
| D5 | Licences of voices and tools | (a) only MIT or Apache-2.0 code and voices with clear licences; (b) a GPL component as a separate program the person installs; (c) CC BY voices with attribution | (a) and (c); no GPL component in the image | A copyleft component in an MIT product needs a licence review [assumed] **Changed by the maintainer's decision of 21 December 2026 (D410): OmniVoice's code is Apache-2.0, but its weights are CC-BY-NC (non-commercial) and its `audio_tokenizer/` folder is a copy of `bosonai/higgs-audio-v2-tokenizer` under the Boson Higgs Audio 2 Community License Agreement (its own terms; its LICENSE file was not summarised here). They are allowed only as an opt-in download that FreeDuet never ships, shown in a notice that names both licences, with the person's confirmation before any file is fetched. Both are in `NOTICE.md`.** |
| D6 | Status of the existing cloud call in the roadmap and docs | (a) describe the two cloud engines, off by default; (b) hide until the design is chosen; (c) remove one engine | (a) | The code works behind `VOICE_*`; the roadmap says "not chosen yet" |

## 7. What was not verified

- Piper's Italian voice licence and dataset: the model card of `it_IT-riccardo-x_low` was not reached.
- Kokoro's per-voice data licence, and whether sherpa-onnx's Kokoro path needs espeak-ng data (the sherpa page does not say).
- File sizes of Kokoro, XTTS-v2 and MeloTTS, and speed on any CPU of this project. Nothing was installed or run.
- Whether whisper deletes converted audio in `/tmp`, and the whisper image size.
- Where Chrome's default recognition runs, and what text the Google voices send. The Readium page says the Chrome Desktop voices need online access ([doc: https://readium.org/speech/docs/WebSpeech.html]); no source here says where recognition runs.
- `localService` in a real browser. MDN and the Readium page describe it differently; this plan uses MDN.
- Whether a pending approval counts as a running turn in the busy check ([code: openbot/app/src/components/channels/channel-chat.tsx:1421-1428]).
- Local full-duplex speech models: not surveyed.
- Firefox 160 recognition support: taken from the feature page, not tested.
- Three licence statements come from secondary pages, not the project's own licence file: Piper's MIT code licence and sherpa-onnx's Apache-2.0 (both from an aggregator page), and XTTS-v2's Coqui Public Model License (read from the XTTS-v1 repository). Read each project's licence file before use.

## 8. Built so far

Slice S1 (section 4) is built and merged in PR #197. Slices S2 to S6 are not built.

What S1 does:

- A "Read aloud" control under each member reply in chat (`ReadAloudControl`, `openbot/app/src/components/channels/chat-transcript.tsx`). It is drawn only when the switch is on and the browser has speech synthesis. It reads the reply with the first local Italian voice, and a second press stops it.
- A "Read replies aloud" switch under a "Voice" section in settings (`openbot/app/src/components/settings/read-aloud-setting.tsx`). It is off by default. Turning it on with no local Italian voice keeps it off and says so.
- The switch is kept in this browser's local storage, under `freeduet.read-aloud` with the value `on`. A browser that refuses storage keeps it off.
- Only voices with `localService` true and a language that starts with `it` are used (`italianLocalVoice`). A network voice is never used, so this path does not send the reply to a remote voice service.
- Text is cleaned before it is read (`speechText`): code blocks and table rows are skipped, a link reads as its text, bare web addresses and images are dropped, and headings, quotes, list markers and rules are removed.

Files:

- New: `openbot/app/src/lib/voice/speech.ts`, `openbot/app/src/components/settings/read-aloud-setting.tsx`, `openbot/app/tests/voice-speech.test.ts`, `openbot/app/tests/read-aloud-components.test.tsx`, `openbot/server/tests/voice-approval-guard.integration.test.ts`.
- Changed, additions only, upstream files: `openbot/app/src/components/channels/chat-transcript.tsx` (+44) and `openbot/app/src/routes/_authed/settings/index.tsx` (+4). Both have rows in `docs/UPSTREAM_TOUCHES.md`.
- No file under `openbot/server/src` changed. The cloud voice route (`openbot/server/src/voice`) and its default are unchanged: off unless `VOICE_PROVIDER`, `VOICE_MODEL` and `VOICE_API_KEY` are set.

Tests (sandbox, Postgres on a local test cluster):

- `voice-speech.test.ts`: 13 pass. Voice filter (`it`, `it_IT` and `it-IT` accepted, a network voice refused), text cleaning, and a null plan when the switch is off, no voice is installed, or the reply is empty.
- `read-aloud-components.test.tsx`: 5 pass, with `speechSynthesis` stubbed. Nothing is spoken with the switch off.
- `voice-approval-guard.integration.test.ts`: 6 pass, against real Postgres and the real approval service. It is a guard of unchanged behaviour, so it passes on main's server code too. It shows that about 50 yes forms sent to the decision route are refused and the card stays pending; that a yes answering an open question answers only the question; that a yes sent as paired-chat text decides nothing; and that a press on the card approves the action once, the next identical action is held again, and a chat resume carrying the interrupt id also approves.
- Fail before: the two app test files import `lib/voice/speech` and the settings component, which do not exist on `origin/main` (checked with `git cat-file`), so they cannot load there.

Not verified:

- Not run in a real browser or with a real voice. Voices are read when the person presses the control or turns the switch on, not on the `voiceschanged` event, so a browser that lists its voices late may show no voice until the person tries again. The control is drawn whenever the switch is on and speech synthesis exists, even with no local Italian voice; pressing it then does nothing and says nothing (`chat-transcript.tsx:245`, `:256-261`). Nothing is spoken in either case without the switch.
- Text cleaning is a pattern pass, not a Markdown parser. It removes every asterisk (so `2*3` reads as `23`) and leaves underscores and HTML as they are.
- The guard covers the decision route, questions and paired-chat text. It does not run the voice model or any provider; no provider was called.
- Dictated and voice requests were not told apart from typed text when S1 shipped. That is decided and built in section 10 (D7 and D8).

## 9. Decisions on the gate (D7, D8) and what is left

D7 and D8 were decided on 14 November 2026 and are built (section 10); the table keeps the evidence they were decided on, as it stood on main before the change. What is left is in section 11. D2 is followed in S1 (browser voices, local only, recommendation (a)). D3 is decided (section 3.6). S1 does not touch D1, D4, D5 or D6.

| # | Decision | Options | Recommendation | Reason |
|---|---|---|---|---|
| D7 | DECIDED 14 November 2026: (b), built, section 10. Does a dictated address count as typed for D27, so that a new email goes out with no card? Today it does. The transcript becomes an ordinary user message (`composer.tsx:388-389`, `1289-1290`; `channel-chat.tsx:1115-1119`). "Transcribe and send" submits it with no review (`dictation-controls.tsx:214`). The gate reads only that message (`typed-recipients.ts:107-112`) | (a) keep as it is; (b) the app marks a message sent without review with an id prefix that D27 refuses, as `handoff-` is refused (`typed-recipients.ts:108`); (c) dictation never sends a message that holds an address before the person has read it | (b): one card press for a dictated address, and the dictation flow stays. (c) if the maintainer wants no extra press | A speech engine can mishear an address, and an address sent unread goes to whoever it names. D27 says every doubt resolves to no (`typed-recipients.ts:9-10`). Cost of (b), not built: about 25 production lines in four app files and the server (an estimate; the queued-send path was not read in full) |
| D8 | DECIDED 14 November 2026: (b), built, section 10. Does a voice request count as typed for D27? This is the wider gap, and it is on main, not caused by S1. The voice model writes the request (`openbot/server/src/voice/provider.ts:94-95`). `askAgent` sends it through `say` (`channel-chat.tsx:1421-1429`) as an ordinary user message (`channel-chat.tsx:1115-1119`). The model also reads recent thread messages, and assistant replies may quote mail (`channel-chat.tsx:1415-1416`; `openbot/app/src/lib/voice/agent-bridge.ts:21-28`). So an address the model writes, in a short request, counts as typed. It applies only where a cloud voice is set up (`openbot/server/src/voice/config.ts:16-22`) | (a) keep; (b) mark voice requests as in D7(b), so D27 refuses them; (c) a voice request may not lead to a send to a new recipient | (b). Until it is decided, keep the cloud voice off for anyone who sends email through FreeDuet | The request is the model's words, not the person's, so an address in it is not the person's written approval. Full access is judged the same way on the person's own live turn (CLAUDE.md, "Full access"), so under Full access a model-written payment request would also pass without a card. The gate cannot tell the difference, so only a change to the rule closes it |

Not decided here and not changed: the cloud voice route and its default, the call transcripts (D1 in section 6), and the speech-to-text model (D4).

## 10. Built so far: D7 and D8, option (b)

The rule. A message that came from the microphone never earns the two shortcuts that stand in for an approval card because the person's own written words ask for the action: D27/D27a (a new email goes out with no card when every recipient is typed in the person's latest message) and Full access (D29, a member acts with no card in the person's own live turn). Such a turn asks with the card, as a hand-off's does. Two things are "from the microphone": dictation sent with the one press "Transcribe and send" (also the spoken-message sheet's "Send"), and any request the voice call's model writes (`ask_agent`). Text placed in the box, with "Stop and transcribe" or the sheet's "Type instead", and sent with the Send button counts as typed: it was on screen and editable. This split was checked against the code (`composer.tsx` `sendDictatedDraft`, the sheet's `finish("send")` and `finish("draft")`, `ChannelChat.askAgent`) and is pinned by tests.

The mark. The id of the person's message starts with `voice-`, as a hand-off's envelope starts with `handoff-`. Carried in the id, not in a new field, because the D27 check and the Full access check already read the latest user message and its id, the id is stored with the message (a continuation after an approval, a reloaded conversation and a hop's record all see it), and it needs no schema change. Shared definition: `openbot/shared/voice-message.ts`.

Where it is set. The app sets it, and only on those two paths: the composer marks the draft (`voice: true`), the draft keeps the mark through the queue (parked, joined, restored), and the id of the message made from it is `voice-<id>`. That covers a channel, a task's reply (the id sent to the task; the server keeps the mark when it derives a retry id, `taskExecutionId`), a first message of a new channel (the stash carries the mark, so the channel that opens sends it marked), and a group message (the id; the server keeps the mark in the id of each Bot's turn, `keepVoiceMark`).

What the server can and cannot know. It sees only the run the browser sent. It never receives the audio of a call or the voice model's tool call, and the dictation route returns text and sees nothing after. So it cannot tell by itself that a message came from the microphone: an absent mark means only "the app did not say so". It can promise the other direction: nothing a Bot, a tool, a page or a mail contains can set the mark (only the person's own `user` messages are read for it, and their ids are the app's), and a marked message never earns either shortcut, on every path that reads the person's message: D27 direct, D27a (`handedRequestOf` writes no record for a marked message, so the hop gets neither D27a nor Full access), and Full access in both settings, for the person's own turn. A client that leaves the mark off is the person's own browser. That is inside D27's trust boundary today: whoever can send the person's messages can type the address too. The rule closes the honest mistake (a misheard address sent unread, a model-written request), not a hostile browser.

Behaviour, by case:

| Case | Before | Now |
|---|---|---|
| Typed, Send button, address typed | no card (D27) | no card, unchanged |
| Dictated into the box, then Send | no card | no card, unchanged |
| One-press dictation, address in it | no card | card |
| Voice-call model's request, address in it | no card | card |
| Marked message, member in Full access or Full access without payments | no card | card (both settings) |
| Voice-model request that is a payment | no card under Full access | card |
| Next typed message after a marked one | | typed rule again (the latest message decides) |

Every line touched outside new code (all additions unless said):

- Server, FreeDuet's own files: `plugins/typed-recipients.ts` (import, doc bullet, one `if` after the `handoff-` check); `agents/handoff-request.ts` (import, doc bullet, one `if` in `handedRequestOf`); `freeduet/full-access.ts` (import, header paragraph, one `if` in `effective()`).
- Server, upstream files: `proactive/engine.ts` (`taskExecutionId`: the last return now goes through `keepVoiceMark`, same results for unmarked ids; +8 -3); `channels/group.ts` (import, and the id of the run's user message goes through `keepVoiceMark`; +6 -1).
- App, upstream files: `composer/draft.ts` (`voice?: true`), `composer/queue.ts` (the mark through submit, join, restore), `composer/composer.tsx` (the send body takes `voice`; the dictation effect passes `true`; Enter and the button pass `false`), `channel-chat.tsx` (`deliver`/`say` take `voice`; `askAgent` passes it; the task reply id; the seed is sent with the mark it was stashed with), `transcript-messages.ts` (the stash holds the mark; `takeFirstMessage` is unchanged), `lib/channels/start.ts` (`start`, `startChosen`, `startGroup` take a required `voice`: a caller that forgot it would send dictation as typed, so the compiler asks), `routes/_authed/_app/start.tsx`, `routes/_authed/_app/channel/new.tsx`, `components/shell/chat-screen.tsx` (one line each, `draft.voice === true`), `components/channels/group-chat.tsx` (the id).
- `approvals/policy.ts` is not touched. The Composer in `routes/_authed/onboarding.tsx` is a picture and sends nothing.

Tests (real Postgres 16 on a private cluster; `bun test`). New and all passing; on main's source the number that fails is shown:

| File | Tests | Fail on main |
|---|---|---|
| `server/tests/voice-message-gate.integration.test.ts` (real plugin store, approval service, Full access, hand-off desk; D27, D27a, both Full access settings, a payment, a table of other actions) | 33 | 18 |
| `server/tests/voice-message-id.test.ts` (pure rules, `handedRequestOf`, `taskExecutionId`) | 17 | 7 |
| `server/tests/voice-message-group.integration.test.ts` (group turns and Full access) | 8 | 4 |
| `app/tests/voice-queue-mark.test.ts` | 7 | 4 |
| `app/tests/composer-voice-mark.test.tsx` (inline controls, compact and default, and the spoken-message sheet) | 14 | 9 |
| `app/tests/channel-voice-mark.test.tsx` (real channel: wire ids, `ask_agent`, a task reply, a stashed first message) | 8 | 4 |
| `app/tests/first-message-voice-mark.test.tsx` (stash, home screen, group chat) | 6 | 4 |
| `app/tests/chat-screen-voice-mark.test.tsx` (first-day screen) | 2 | 1 |
| `shared/voice-message.test.ts` | 9 | not run on main (the file does not exist there) |

The cases that pass on main are named guards (typed paths that must not change). `tsc --noEmit` is clean for shared, server and app; Biome format and lint are clean; `assertion-shape.test.ts` passes. The related existing suites pass: 431 server tests in 15 files and 852 app and shared tests in 79 files.

Not verified: no real microphone, no real voice call, no real browser, no provider called. The voice model's tool call and the spoken sheet are driven through the app's own seams (the recorder, the transcriber and the voice connection are stubs). `/channel/new` is wired like the home and first-day screens but has no rendering test of its own.

## 11. Decisions left to the maintainer

| # | Decision | Options | Recommendation | Reason |
|---|---|---|---|---|
| D9 | Auto-review (`requestOf`, `pre_approved` in `approvals/policy.ts`) still reads the person's message as the person's request, voice or not. Should a marked message stop counting there too? | (a) leave it; (b) a marked message is not a request for auto-review | (b), as its own small change | It decides a different thing (what the reviewer may pre-approve), the brief kept `policy.ts` out, and nothing here weakens it. Not changed |
| D10 | A message that mixes typed and dictated words and is sent with one press is marked whole. Keep that? | (a) whole message marked; (b) track which words were dictated | (a) | The person did not read the dictated part when sending, and a split would let typed words vouch for dictated ones. Cost: one card more |
| D11 | Should the server also refuse a marked id outside a window in which a call or dictation could have happened? | (a) no; (b) server-side window | (a) | A client that lies is the person's own browser; a window adds state and catches nothing new |
| D12 | A tap on a button or a suggestion chip inside a card sends a message (`askFromComponent`) unmarked. Fine? | (a) yes, it is a tap on text the person saw; (b) mark it | (a) | The person sees the text before tapping |
| D13 | The old advice "keep the cloud voice off for anyone who sends email" can go. | (a) drop it; (b) keep | (a) | The hole it covered is closed. Not tested with a real call |

Not decided here and not changed: the cloud voice route and its default, the call transcripts (D1 in section 6), and the speech-to-text model (D4).

## 12. Built so far: S5 for Sofia, with OmniVoice (D410)

Decided by the maintainer on 21 December 2026, 18:26 ("Sì, Sofia con il modello fisso"). Section 3.2 V2, with OmniVoice as the engine instead of sherpa-onnx, and one voice: `sofia-it`.

What it does:

- `openbot/voice/` is a service behind the compose profile `voice`, off unless `FREEDUET_TTS=local` (`start.sh` names it then, `stop.sh` stops it). CPU only. Port 4250 on 127.0.0.1 only, read-only root, `cap_drop: ALL`, `/data` volume.
- It starts with nothing downloaded. Its status is `licence` until the person has read the notice in Settings (English or Italian, both licences named, links, the size, 3.3 GB) and confirmed. Then it fetches nine files from `k2-fsa/OmniVoice` at a pinned revision, checks every size and SHA-256 against `openbot/voice/models.json` (a closed list; a wrong or placeholder value refuses), loads the model and makes the fixed voice model.
- The fixed model: `/data/voices/sofia-it.wav` and `.txt`, made once from "female, middle-aged, moderate pitch", seed 1234, 32 steps, speed 0.95, saying "Ciao! Oggi impariamo insieme i verbi al passato prossimo.". From then on every text is read with that sample as the voice-clone prompt. A real person's voice is never used or accepted (section 3.7): the reference is only ever this generated sample.
- The API server's route `/api/freeduet/local-tts` (session required): status, the licence confirmation, and `POST /speak` with `{member, text}`. Only `teacher` has a voice. 600 characters at most, 503 when off or not ready, audio in memory, `Cache-Control: private, no-store`.
- The app: Sofia's replies use the server voice when the server says it is ready, split into sentences (the first one is made first, the next while it plays); otherwise the browser voice of S1. Other members keep the browser voice. Nothing is spoken with the read-aloud switch off.

Rules of section 5 that hold: no audio leaves the machine (the service is on loopback, the model is local); audio stays in memory (the only files are the checked model and the fixed voice model); nothing is recorded; a voice never approves anything; the weights are not in the repository or the image; `NOTICE.md` names the code and both licences of the download.

Files: new `openbot/voice/` (Dockerfile, `models.json`, `registry.py`, `fetch.py`, `licence.py`, `engine.py`, `service.py`, `server.py`, `tests/`), `server/src/freeduet/tts.ts`, `tts-routes.ts`, `app/src/freeduet/voice-out/local-tts.ts`; changed: see `docs/UPSTREAM_TOUCHES.md`.

Tests: see `docs/M1_PLAN.md` section 345. Checked on the maintainer's computer after the merge (21 December 2026): the image builds once its user is `freeduet-voice` (Debian already has a group called `voice`, which stopped the first build), and in a container locked down as the service is, the engine loads the pinned files offline in 4.5 s and reads a short sentence with about 5 to 6.5 seconds of work per second of speech at 32 steps (about 3 on a two-minute text); a local Whisper transcribed the outputs word for word. Not verified yet: the download, the service in the stack with the licence confirmed in the app, and the sound in a browser. The D321 "Listen" control and auto-read keep their own voice; they and this control never play at the same time (each stops the other before it starts). The download follows https redirects only (Hugging Face serves large files from its own download hosts) and trusts what arrives only through the pinned sizes and SHA-256. `POST /speak` needs the header `x-freeduet-tts: 1`.

