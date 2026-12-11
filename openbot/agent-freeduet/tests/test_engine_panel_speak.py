"""D327: the read-aloud voice through Gemini text-to-speech. No network: a mock transport; every key is invented."""

from __future__ import annotations

import asyncio
import base64
import json

import httpx
import pytest
from fastapi.testclient import TestClient

from freeduet import engine_panel as panel
from freeduet.app import app
from helpers import MANAGED_TOKEN

FREE_KEY = "".join(["AIza", "FREE", "CANARY0123456789abcdef"])  # built at run time, never a key-shaped literal
PAID_KEY = "".join(["AIza", "PAID", "CANARY0123456789abcdef"])
AUTH = {"x-openbot-agent-token": MANAGED_TOKEN}
PCM = b"\x01\x00\x02\x00" * 100


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("MANAGED_AGENT_TOKEN", MANAGED_TOKEN)
    return tmp_path


def reply(pcm: bytes = PCM) -> dict:
    return {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "audio/L16;rate=24000", "data": base64.b64encode(pcm).decode()}}]}}]}


def transport(status=200, body=None, seen=None):
    def handler(request: httpx.Request) -> httpx.Response:
        if seen is not None:
            seen.append(request)
        return httpx.Response(status, json=body if body is not None else reply())

    return httpx.MockTransport(handler)


def speak(text="Ciao", voice="Kore", tr=None):
    return asyncio.run(panel.speak_google(text, voice, transport=tr))


def test_it_sends_only_text_and_voice_with_the_free_key_and_returns_wav(data):
    panel.save_key("google", FREE_KEY)
    seen: list[httpx.Request] = []
    wav = speak(tr=transport(seen=seen))
    assert wav[:4] == b"RIFF" and wav[8:12] == b"WAVE" and wav.endswith(PCM)
    assert int.from_bytes(wav[24:28], "little") == 24000 and int.from_bytes(wav[22:24], "little") == 1
    assert int.from_bytes(wav[34:36], "little") == 16
    (request,) = seen
    assert request.url.host == "generativelanguage.googleapis.com"
    assert request.headers["x-goog-api-key"] == FREE_KEY
    body = json.loads(request.content)
    assert body["contents"] == [{"role": "user", "parts": [{"text": "Ciao"}]}]
    assert body["generationConfig"]["speechConfig"]["voiceConfig"] == {"voice": "Kore"}
    assert body["generationConfig"]["responseModalities"] == ["AUDIO"]
    assert set(body) == {"contents", "generationConfig"}
    assert request.url.path == "/v1beta/models/gemini-3.8-flash-tts:generateContent"
    assert FREE_KEY not in str(request.url)


def test_a_wav_answer_goes_on_as_it_is_and_is_not_wrapped_twice(data):
    """D329: Google's TTS guide says a unary answer is a WAV file already."""
    panel.save_key("google", FREE_KEY)
    inner = panel.wav_wrap(PCM, 24000, 1, 2)
    wav = speak(tr=transport(200, reply(inner)))
    assert wav == inner and wav.count(b"RIFF") == 1


def test_a_gemini_2_model_set_by_hand_keeps_the_older_voice_form(data, monkeypatch):
    panel.save_key("google", FREE_KEY)
    monkeypatch.setenv("FREEDUET_VOICE_GEMINI_MODEL", "gemini-2.5-pro-preview-tts")
    seen: list[httpx.Request] = []
    speak(tr=transport(seen=seen))
    body = json.loads(seen[0].content)
    assert body["generationConfig"]["speechConfig"]["voiceConfig"] == {"prebuiltVoiceConfig": {"voiceName": "Kore"}}


def test_the_paid_key_is_never_read_even_when_it_is_the_only_google_key(data):
    panel.save_key("google-paid", PAID_KEY)
    seen: list[httpx.Request] = []
    with pytest.raises(panel.PanelRefused) as caught:
        speak(tr=transport(seen=seen))
    assert caught.value.code == "key_first" and seen == []


def test_the_paid_key_is_not_used_when_both_are_saved(data):
    panel.save_key("google", FREE_KEY)
    panel.save_key("google-paid", PAID_KEY)
    seen: list[httpx.Request] = []
    speak(tr=transport(seen=seen))
    assert PAID_KEY not in json.dumps(dict(seen[0].headers)) and seen[0].headers["x-goog-api-key"] == FREE_KEY


@pytest.mark.parametrize("status", [400, 403, 429, 500])
def test_an_upstream_failure_is_one_word(data, status):
    panel.save_key("google", FREE_KEY)
    with pytest.raises(panel.PanelRefused) as caught:
        speak(tr=transport(status, {"error": {"message": f"secret {FREE_KEY} body"}}))
    assert caught.value.code == "unreachable" and FREE_KEY not in str(caught.value)


def test_a_timeout_and_a_bad_shape_are_one_word(data):
    panel.save_key("google", FREE_KEY)

    def slow(request):
        raise httpx.ReadTimeout("took too long", request=request)

    for tr in (httpx.MockTransport(slow), transport(200, {"candidates": []}), transport(200, reply(b""))):
        with pytest.raises(panel.PanelRefused) as caught:
            speak(tr=tr)
        assert caught.value.code == "unreachable"


def test_audio_over_the_cap_is_refused(data):
    panel.save_key("google", FREE_KEY)
    with pytest.raises(panel.PanelRefused) as caught:
        speak(tr=transport(200, reply(b"\0" * (panel.SPEAK_MAX_AUDIO_BYTES + 4))))
    assert caught.value.code == "too_big"


def test_bad_input_is_refused_before_anything_is_read(data):
    for text, voice in (("", "Kore"), ("x" * 601, "Kore"), ("hi", "../x"), (5, "Kore"), ("hi", None)):
        with pytest.raises(panel.PanelRefused) as caught:
            speak(text, voice)
        assert caught.value.code == "bad_request"


def test_model_path_and_format_are_settings(data, monkeypatch):
    panel.save_key("google", FREE_KEY)
    monkeypatch.setenv("FREEDUET_VOICE_GEMINI_MODEL", "other-tts")
    monkeypatch.setenv("FREEDUET_VOICE_GEMINI_RATE", "16000")
    seen: list[httpx.Request] = []
    wav = speak(tr=transport(seen=seen))
    assert seen[0].url.path == "/v1beta/models/other-tts:generateContent"
    assert int.from_bytes(wav[24:28], "little") == 16000
    for bad in ("bad model?x=1", ".", "..", "a..b"):
        monkeypatch.setenv("FREEDUET_VOICE_GEMINI_MODEL", bad)
        sent: list[httpx.Request] = []
        with pytest.raises(panel.PanelRefused) as caught:
            speak(tr=transport(seen=sent))
        assert caught.value.code == "bad_request" and sent == []


def test_the_route_needs_the_token_and_returns_audio_or_one_word(data, monkeypatch):
    panel.save_key("google", FREE_KEY)
    client = TestClient(app)
    assert client.post("/engines/panel/google/speak", json={"text": "Ciao", "voice": "Kore"}).status_code in (401, 403)
    monkeypatch.setattr(panel, "SPEAK_HOST", "http://127.0.0.1:9")  # nothing listens there: no real network is reached
    none = client.post("/engines/panel/google/speak", json={"text": "Ciao", "voice": "Kore"}, headers=AUTH)
    assert none.status_code == 502 and none.json() == {"error": "unreachable"}
    assert FREE_KEY not in none.text and FREE_KEY not in json.dumps(dict(none.headers))
    bad = client.post("/engines/panel/google/speak", json={"text": "", "voice": "Kore"}, headers=AUTH)
    assert bad.status_code == 400 and bad.json() == {"error": "bad_request"}
