import hashlib
import io
import json
import threading
import urllib.request
from pathlib import Path

import pytest

from fetch import LicenceNotConfirmed, ModelDownloadError, ensure_model
from licence import LicenceStore
from registry import PinnedFile, Registry, RegistryError, Voice, load_registry
from server import make_handler
from service import BadRequest, Busy, NotReady, VoiceService

MODELS = Path(__file__).resolve().parent.parent / "models.json"


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def tiny_registry(files: dict[str, bytes], **over) -> Registry:
    voice = Voice("sofia-it", "it", "female", "Ciao.", 1234, 32, 0.95)
    return Registry(
        repository="x/y",
        revision="a" * 40,
        base_url="https://example.invalid/",
        licence_version=over.get("licence_version", "v1"),
        size_label="1 B",
        files=tuple(PinnedFile(p, len(b), over.get("hash", sha)(b)) for p, b in files.items()),
        voices={"sofia-it": voice},
        licence={"en": "notice", "it": "avviso", "links": []},
    )


class FakeResponse(io.BytesIO):
    status = 200

    def __init__(self, data: bytes, url: str):
        super().__init__(data)
        self._url = url

    def geturl(self):
        return self._url


class Net:
    def __init__(self, files: dict[str, bytes], tamper: bool = False):
        self.files, self.tamper, self.requested = files, tamper, []

    def __call__(self, url: str):
        self.requested.append(url)
        path = url.split("/" + "a" * 40 + "/")[1]
        data = self.files[path]
        if self.tamper:
            data = data[:-1] + b"X"
        return FakeResponse(data, url)


class FakeEngine:
    def __init__(self):
        self.calls = []

    def load(self, model_dir):
        self.calls.append(("load", str(model_dir)))

    def design(self, text, language, instruct, seed, steps, speed):
        self.calls.append(("design", text, instruct, seed, steps, speed))
        return b"RIFFsample"

    def prepare(self, name, wav_path, reference_text):
        self.calls.append(("prepare", name, wav_path.read_bytes(), reference_text))

    def speak(self, name, text, language, seed, steps, speed):
        self.calls.append(("speak", name, text, seed, steps, speed))
        return b"RIFFspeech:" + text.encode()


# ---- the registry ---------------------------------------------------------------------------------------
def test_shipped_list_is_pinned_and_closed():
    registry = load_registry(MODELS)
    registry.require_pinned()
    assert len(registry.revision) == 40
    assert registry.base_url == "https://huggingface.co/k2-fsa/OmniVoice/resolve/"
    paths = [f.path for f in registry.files]
    assert "model.safetensors" in paths and "audio_tokenizer/LICENSE" in paths
    assert all(len(f.sha256) == 64 and f.bytes > 0 for f in registry.files)
    assert [f.bytes for f in registry.files if f.path == "model.safetensors"] == [2450344112]
    assert list(registry.voices) == ["sofia-it"]
    voice = registry.voices["sofia-it"]
    assert (voice.seed, voice.steps, voice.speed, voice.language) == (1234, 32, 0.95, "it")
    assert registry.total_bytes() == 3267452573


def test_licence_notice_names_both_licences_in_both_languages():
    licence = load_registry(MODELS).licence
    for language in ("en", "it"):
        text = licence[language]
        assert "CC-BY-NC" in text and "Boson Higgs Audio 2 Community License" in text
    assert licence["links"] == [
        "https://huggingface.co/k2-fsa/OmniVoice",
        "https://huggingface.co/bosonai/higgs-audio-v2-tokenizer",
    ]


@pytest.mark.parametrize("bad", ["", "PENDING", "A" * 64, "a" * 63])
def test_a_placeholder_or_wrong_hash_is_not_pinned(bad):
    registry = tiny_registry({"a.bin": b"abc"}, hash=lambda b: bad)
    with pytest.raises(RegistryError):
        registry.require_pinned()


def test_an_unpinned_revision_refuses():
    registry = tiny_registry({"a.bin": b"abc"})
    from dataclasses import replace

    with pytest.raises(RegistryError):
        replace(registry, revision="main").require_pinned()


def test_a_path_outside_the_folder_is_refused(tmp_path):
    for path in ("../x", "/etc/x", "a/../b", "a\\b"):
        data = json.loads(MODELS.read_text())
        data["files"][0]["path"] = path
        target = tmp_path / "m.json"
        target.write_text(json.dumps(data))
        with pytest.raises(RegistryError):
            load_registry(target)


# ---- the fetch ------------------------------------------------------------------------------------------
FILES = {"config.json": b"{}", "audio_tokenizer/model.bin": b"x" * 5000}


def test_fetch_refuses_without_the_licence_and_opens_nothing(tmp_path):
    net = Net(FILES)
    with pytest.raises(LicenceNotConfirmed):
        ensure_model(tiny_registry(FILES), tmp_path, confirmed=False, opener=net)
    assert net.requested == []
    assert list(tmp_path.iterdir()) == []


def test_fetch_downloads_checks_and_reuses(tmp_path):
    net = Net(FILES)
    ensure_model(tiny_registry(FILES), tmp_path, confirmed=True, opener=net)
    assert (tmp_path / "audio_tokenizer/model.bin").read_bytes() == FILES["audio_tokenizer/model.bin"]
    assert len(net.requested) == 2
    assert net.requested[0] == "https://example.invalid/" + "a" * 40 + "/config.json"
    ensure_model(tiny_registry(FILES), tmp_path, confirmed=True, opener=net)
    assert len(net.requested) == 2  # already here, checksum checked again, not downloaded again


def test_a_wrong_hash_is_deleted_and_refused(tmp_path):
    with pytest.raises(ModelDownloadError):
        ensure_model(tiny_registry(FILES), tmp_path, confirmed=True, opener=Net(FILES, tamper=True))
    assert [p for p in tmp_path.rglob("*") if p.is_file()] == []


def test_a_file_on_disk_that_was_edited_is_replaced(tmp_path):
    (tmp_path / "config.json").write_bytes(b"{!")
    net = Net(FILES)
    ensure_model(tiny_registry(FILES), tmp_path, confirmed=True, opener=net)
    assert (tmp_path / "config.json").read_bytes() == b"{}"


def test_a_placeholder_hash_never_reaches_the_network(tmp_path):
    net = Net(FILES)
    with pytest.raises(RegistryError):
        ensure_model(tiny_registry(FILES, hash=lambda b: "PENDING"), tmp_path, confirmed=True, opener=net)
    assert net.requested == []


def test_a_redirect_to_http_is_refused(tmp_path):
    def opener(url):
        return FakeResponse(b"{}", "http://evil.invalid/x")

    with pytest.raises(ModelDownloadError):
        ensure_model(tiny_registry({"config.json": b"{}"}), tmp_path, confirmed=True, opener=opener)


def test_the_default_opener_refuses_a_redirect_to_http_before_following_it():
    import urllib.error
    from email.message import Message

    from fetch import _HttpsOnlyRedirect

    handler = _HttpsOnlyRedirect()
    request = urllib.request.Request("https://huggingface.co/k2-fsa/OmniVoice/resolve/x/config.json")
    with pytest.raises(urllib.error.HTTPError):
        handler.redirect_request(request, io.BytesIO(b""), 302, "Found", Message(), "http://evil.invalid/x")
    followed = handler.redirect_request(request, io.BytesIO(b""), 302, "Found", Message(), "https://cdn-lfs.hf.co/x")
    assert followed is not None and followed.full_url == "https://cdn-lfs.hf.co/x"


# ---- the service ----------------------------------------------------------------------------------------
def make_service(tmp_path, engine=None, files=FILES):
    engine = engine or FakeEngine()
    net = Net(files)
    service = VoiceService(tiny_registry(files), tmp_path, engine, opener=net, background=False)
    return service, engine, net


def test_nothing_happens_before_the_licence(tmp_path):
    service, engine, net = make_service(tmp_path)
    service.start()
    status = service.status()
    assert status["state"] == "licence" and status["licence"]["en"] == "notice"
    assert net.requested == [] and engine.calls == []
    with pytest.raises(NotReady):
        service.speak("sofia-it", "Ciao")


def test_a_wrong_licence_version_does_not_confirm(tmp_path):
    service, _, net = make_service(tmp_path)
    with pytest.raises(BadRequest):
        service.confirm("old")
    assert net.requested == [] and not LicenceStore(tmp_path).confirmed("v1")


def test_confirm_downloads_loads_makes_the_reference_once_and_reuses_it(tmp_path):
    service, engine, _ = make_service(tmp_path)
    service.confirm("v1")
    assert service.status()["state"] == "ready"
    assert [c[0] for c in engine.calls] == ["load", "design", "prepare"]
    assert engine.calls[1][1:] == ("Ciao.", "female", 1234, 32, 0.95)
    assert (tmp_path / "voices/sofia-it.wav").read_bytes() == b"RIFFsample"
    assert (tmp_path / "voices/sofia-it.txt").read_text() == "Ciao."
    # A restart: the person's confirmation and the stored sample are found, the sample is not made again.
    again = FakeEngine()
    second = VoiceService(tiny_registry(FILES), tmp_path, again, opener=Net(FILES), background=False)
    second.start()
    assert second.status()["state"] == "ready"
    assert [c[0] for c in again.calls] == ["load", "prepare"]
    assert again.calls[1][2] == b"RIFFsample"


def test_speak_uses_the_fixed_model_seed_and_steps(tmp_path):
    service, engine, _ = make_service(tmp_path)
    service.confirm("v1")
    assert service.speak("sofia-it", " Oggi studiamo. ") == b"RIFFspeech:Oggi studiamo."
    assert engine.calls[-1] == ("speak", "sofia-it", "Oggi studiamo.", 1234, 32, 0.95)
    quick = VoiceService(tiny_registry(FILES), tmp_path, engine, opener=Net(FILES), steps=16, background=False)
    quick.start()
    quick.speak("sofia-it", "Ciao")
    assert engine.calls[-1][4] == 16


def test_speak_rejects_an_unknown_voice_and_bad_text(tmp_path):
    service, _, _ = make_service(tmp_path)
    service.confirm("v1")
    for voice, text in (("someone-else", "x"), ("sofia-it", ""), ("sofia-it", "  "), ("sofia-it", 5), (None, "x"), ("sofia-it", "a" * 801)):
        with pytest.raises(BadRequest):
            service.speak(voice, text)


def test_a_second_request_while_one_runs_is_busy(tmp_path):
    inside, release = threading.Event(), threading.Event()

    class Slow(FakeEngine):
        def speak(self, *args):
            inside.set()
            release.wait(5)
            return b"x"

    service, _, _ = make_service(tmp_path, Slow())
    service.confirm("v1")
    worker = threading.Thread(target=lambda: service.speak("sofia-it", "uno"))
    worker.start()
    assert inside.wait(5)
    with pytest.raises(Busy):
        service.speak("sofia-it", "due")
    release.set()
    worker.join()


def test_a_failed_download_is_an_error_state_in_plain_words(tmp_path):
    engine = FakeEngine()
    service = VoiceService(tiny_registry(FILES), tmp_path, engine, opener=Net(FILES, tamper=True), background=False)
    service.confirm("v1")
    status = service.status()
    assert status["state"] == "error" and "checksum" in status["error"]
    assert engine.calls == []


# ---- the HTTP face --------------------------------------------------------------------------------------
@pytest.fixture
def http(tmp_path):
    from http.server import ThreadingHTTPServer

    service, _, net = make_service(tmp_path)
    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(service))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    yield base, service, net
    server.shutdown()


def call(base, path, body=None):
    request = urllib.request.Request(base + path, data=None if body is None else json.dumps(body).encode(), method="GET" if body is None else "POST")
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return response.status, response.headers, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers, error.read()


def test_http_flow(http):
    base, _, net = http
    assert call(base, "/health")[0] == 200
    assert json.loads(call(base, "/status")[2])["state"] == "licence"
    status, _, body = call(base, "/speak", {"voice": "sofia-it", "text": "Ciao"})
    assert status == 503 and json.loads(body)["state"] == "licence"
    assert net.requested == []
    assert call(base, "/licence", {"version": "nope"})[0] == 400
    assert call(base, "/licence", {"version": "v1"})[0] == 200
    status, headers, body = call(base, "/speak", {"voice": "sofia-it", "text": "Ciao"})
    assert status == 200 and headers["Cache-Control"] == "no-store" and headers["Content-Type"] == "audio/wav"
    assert body == b"RIFFspeech:Ciao"
    assert call(base, "/speak", {"voice": "x", "text": "Ciao"})[0] == 400
    assert call(base, "/nothing")[0] == 404
