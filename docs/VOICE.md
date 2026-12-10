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

- The address must be this machine (`localhost`, `127.0.0.1`, `host.docker.internal`) or the home network (`*.local`, 10.0.0.0/8, 192.168.0.0/16). A `*.local` name is trusted by its name: it goes wherever the home network's name service says. Anything else, including a cloud voice, is refused when the server starts: the log says why and the voice stays off. A cloud voice would be a paid engine under your caps, and is not part of this.
- Only a signed-in person can use it. `GET /api/freeduet/voice` says on or off and the languages, never the address. `POST /api/freeduet/voice/speak` takes `text` (at most 600 characters) and `lang` and nothing else; the server builds the request itself. Limits: 20 seconds, 5 MB, no redirect followed, 60 requests a minute per person. The text is never logged.
- From the phone outside home (a signed-in remote session, not paired with the computer, D326) the Listen button works too, with the same two routes and the same limits; the audio is made on your computer and sent to the phone over the connection that session already has. The voice chats, the microphone and the call stay refused there. Not run live.
- In the chat a "Listen" button appears under a member's finished reply when the voice is on. After a message you dictated, the reply is read on its own; it stops when you open the microphone or press the button again.
- A short wait before each sentence: it is not real-time streaming. The language of each sentence is guessed from common words (Italian, English, Spanish, French, Portuguese).
