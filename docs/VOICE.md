# A local voice for read aloud (D321)

A member's reply can be read aloud with a voice that runs on your own machine. Off by default. FreeDuet ships no speech code: it talks to any speech server in the OpenAI format (`POST <base>/v1/audio/speech`, JSON `{model, input, voice, response_format: "mp3"}`, answer `audio/mpeg`).

## Start the reference server

Kokoro-FastAPI with the Kokoro-82M model (both Apache-2.0, see `NOTICE.md`), on the CPU, bound to this machine only:

```
docker run -d --name freeduet-voice -p 127.0.0.1:8880:8880 ghcr.io/remsky/kokoro-fastapi-cpu:v0.10.0
```

## Point FreeDuet at it

In the server's `.env`, then restart the server. The server normally runs on this machine, not in a container (it reaches the local Whisper the same way, at `127.0.0.1:4240`), so:

```
FREEDUET_VOICE_URL=http://127.0.0.1:8880
# optional: language -> voice. Built in: en af_heart, it if_sara, es ef_dora, fr ff_siwis, pt pf_dora
FREEDUET_VOICE_VOICES={"it":"im_nicola"}
```

Only if the server itself runs inside a container: use `http://host.docker.internal:8880`. With Docker Desktop that reaches a speech server bound to `127.0.0.1`. With a plain Linux Docker engine it does not: the server's service needs `extra_hosts: host.docker.internal:host-gateway`, and the speech server must listen on the bridge address, not on `127.0.0.1` (keep that port closed to the network with a firewall).

Kokoro voice names start with the language: `a` American English, `b` British English, `e` Spanish, `f` French, `i` Italian, `p` Brazilian Portuguese, `h` Hindi, `j` Japanese, `z` Chinese. The address must have no query (`?`) and no fragment (`#`).

## What it will and will not do

- The address must be this machine (`localhost`, `127.0.0.1`, `host.docker.internal`) or the home network (`*.local`, 10.0.0.0/8, 192.168.0.0/16). A `*.local` name is trusted by its name: it goes wherever the home network's name service says. Anything else, including a cloud voice, is refused when the server starts: the log says why and the voice stays off. A cloud voice is the one exception, and only when you switch it on (see below).
- Only a signed-in person can use it. `GET /api/freeduet/voice` says on or off and the languages, never the address. `POST /api/freeduet/voice/speak` takes `text` (at most 600 characters) and `lang` and nothing else; the server builds the request itself. Limits: 20 seconds, 5 MB, no redirect followed, 60 requests a minute per person. The text is never logged.
- From the phone outside home (a signed-in remote session, not paired with the computer, D326) the Listen button works too, with the same two routes and the same limits; the audio is made on your computer and sent to the phone over the connection that session already has. The voice chats, the microphone and the call stay refused there. Not run live.
- In the chat a "Listen" button appears under a member's finished reply when the voice is on. After a message you dictated, the reply is read on its own; it stops when you open the microphone or press the button again.
- A short wait before each sentence: it is not real-time streaming. The language of each sentence is guessed from common words (Italian, English, Spanish, French, Portuguese).

## Italian through Google's Gemini voice, optional (D327)

Off by default. In the server's `.env`:

```
FREEDUET_VOICE_CLOUD=gemini
FREEDUET_VOICE_CLOUD_LANGS=it        # optional; default it
FREEDUET_VOICE_GEMINI_VOICE=Kore     # optional; a Gemini voice name
```

It needs the free Google card on the Engines page with a saved key (the "Google AI Studio" card). The key of the paid Google card is never used. With no free key the Gemini voice is simply unavailable and the local voice reads. Google bills by the project a key belongs to, not by which card holds it: keep the free card's key in a Google project with no billing turned on, so the free tier's limit stops it instead of a charge.

A wrong value in one of these lines turns only the Gemini voice off: the local voice stays on, and the server log says which line is wrong.

- **What leaves the computer.** The text to read (at most 600 characters) and the voice name, to Google. Nothing else: no name, no member, no conversation. Google processes the text. The audio comes back and is sent to the app. This holds for the phone outside home too (D326): a Listen there sends the text to Google in the same way.
- **Where the key stays.** Agent-freeduet makes the call; the server never sees the key, and it is never in an answer, a log or an error.
- **Fallback.** On any failure (no key, a refusal, the free tier's limit, a timeout after 12 seconds, an answer that is not audio or is over 5 MB) the same text goes to the local voice for that language, if you set one. If not, the app gets the usual "could not speak" error. Other languages always use the local voice.
- **Limits.** The same as the local voice: 600 characters, 60 requests a minute per person, 5 MB. The free tier has its own daily limits at Google; when it refuses, the local voice reads.
- **The model and the request (D329).** They follow Google's text-to-speech guide for the Gemini API, read on 11 December 2026: the model `gemini-3.8-flash-tts` (`FREEDUET_VOICE_GEMINI_MODEL`; the guide also lists `gemini-3.8-flash-lite-tts`), the path `/v1beta/models/{model}:generateContent` (`FREEDUET_VOICE_GEMINI_PATH`), the voice in `speechConfig.voiceConfig.voice`, and an answer that is already a WAV file (24 kHz, mono, 16-bit), passed on as it is. If Google ever sends raw PCM instead, it is wrapped with `FREEDUET_VOICE_GEMINI_RATE` (24000), `_CHANNELS` (1) and `_WIDTH` (2 bytes). Set them in the same `.env`; docker-compose passes them to agent-freeduet. The guide does not say whether the free tier covers the TTS models: if every Italian Listen falls back to the local voice, check the free tier's limits in Google AI Studio.
- Not run live.
