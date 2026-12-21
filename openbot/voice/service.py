"""The voice service's logic, with no HTTP and no model in it (docs/M1_PLAN.md D410).

States: licence (waiting for the person), downloading, loading, preparing (the fixed model of a voice is
made once), ready, error. Nothing is fetched before the person has confirmed the licence. Audio is made in
memory and returned; nothing the person typed is written to disk. The only files written are the checked
model and the fixed model of each voice (voices/<name>.wav and voices/<name>.txt).
"""
from __future__ import annotations

import os
import threading
from pathlib import Path
from typing import Callable, Protocol

from fetch import ModelDownloadError, default_opener, ensure_model
from licence import LicenceStore
from registry import Registry, RegistryError

MAX_TEXT_CHARS = 800


class Busy(Exception):
    pass


class NotReady(Exception):
    def __init__(self, state: str):
        super().__init__(state)
        self.state = state


class BadRequest(Exception):
    pass


class Engine(Protocol):
    def load(self, model_dir: Path) -> None: ...
    def design(self, text: str, language: str, instruct: str, seed: int, steps: int, speed: float) -> bytes: ...
    def prepare(self, name: str, wav_path: Path, reference_text: str) -> None: ...
    def speak(self, name: str, text: str, language: str, seed: int, steps: int, speed: float) -> bytes: ...


class VoiceService:
    def __init__(
        self,
        registry: Registry,
        data_dir: str | Path,
        engine: Engine,
        *,
        steps: int | None = None,
        opener: Callable | None = None,
        background: bool = True,
    ):
        self.registry = registry
        self.data = Path(data_dir)
        self.engine = engine
        self.steps = steps
        self._opener = opener
        self._background = background
        self._licence = LicenceStore(self.data)
        self._lock = threading.Lock()  # guards state
        self._speaking = threading.Lock()  # one generation at a time
        self._state = "licence"
        self._error = ""
        self._received = 0
        self._started = False

    # -- state ------------------------------------------------------------------------------------------
    def _set(self, state: str, error: str = "") -> None:
        with self._lock:
            self._state = state
            self._error = error

    def start(self) -> None:
        """At process start: go on at once only if the person already confirmed this licence version."""
        if self._licence.confirmed(self.registry.licence_version):
            self._begin()

    def confirm(self, version: object) -> None:
        if version != self.registry.licence_version:
            raise BadRequest("licence_version")
        self._licence.confirm(self.registry.licence_version)
        self._begin()

    def _begin(self) -> None:
        with self._lock:
            if self._started and self._state != "error":
                return
            self._started = True
            self._state = "downloading"
            self._error = ""
        if self._background:
            threading.Thread(target=self._prepare_all, daemon=True).start()
        else:
            self._prepare_all()

    def status(self) -> dict:
        with self._lock:
            state, error, received = self._state, self._error, self._received
        body: dict = {
            "state": state,
            "voices": sorted(self.registry.voices),
            "sizeLabel": self.registry.size_label,
            "totalBytes": self.registry.total_bytes(),
            "licenceVersion": self.registry.licence_version,
        }
        if state == "licence":
            body["licence"] = {**self.registry.licence}
        if state == "downloading":
            body["receivedBytes"] = received
        if state == "error":
            body["error"] = error
        return body

    # -- preparing --------------------------------------------------------------------------------------
    def _prepare_all(self) -> None:
        try:
            model_dir = self.data / "model" / self.registry.revision

            def progress(received: int) -> None:
                self._received = received

            ensure_model(
                self.registry,
                model_dir,
                confirmed=self._licence.confirmed(self.registry.licence_version),
                opener=self._opener or default_opener,
                log=lambda line: print(f"voice: {line}", flush=True),
                progress=progress,
            )
            self._set("loading")
            self.engine.load(model_dir)
            self._set("preparing")
            for voice in self.registry.voices.values():
                self.reference(voice.name)
            self._set("ready")
        except (ModelDownloadError, RegistryError) as error:
            self._set("error", str(error))
        except Exception as error:  # noqa: BLE001 - the state says so, the person is told in plain words
            print(f"voice: failed: {type(error).__name__}", flush=True)
            self._set("error", "The voice could not start. Check the service's log.")

    def reference(self, name: str) -> Path:
        """The fixed model of a voice: made ONCE, stored, then always used. Never a real person's voice."""
        voice = self.registry.voices[name]
        folder = self.data / "voices"
        wav, words = folder / f"{name}.wav", folder / f"{name}.txt"
        if not (wav.is_file() and words.is_file()):
            folder.mkdir(parents=True, exist_ok=True)
            sample = self.engine.design(voice.reference_text, voice.language, voice.instruct, voice.seed, 32, voice.speed)
            temporary = wav.with_name(wav.name + ".tmp")
            temporary.write_bytes(sample)
            os.replace(temporary, wav)
            words.write_text(voice.reference_text, encoding="utf-8")
        self.engine.prepare(name, wav, words.read_text(encoding="utf-8"))
        return wav

    # -- speaking ---------------------------------------------------------------------------------------
    def speak(self, voice_name: object, text: object) -> bytes:
        if not isinstance(voice_name, str) or voice_name not in self.registry.voices:
            raise BadRequest("voice")
        if not isinstance(text, str) or not text.strip():
            raise BadRequest("text")
        if len(text) > MAX_TEXT_CHARS:
            raise BadRequest("too_long")
        with self._lock:
            state = self._state
        if state != "ready":
            raise NotReady(state)
        if not self._speaking.acquire(blocking=False):
            raise Busy()
        try:
            voice = self.registry.voices[voice_name]
            return self.engine.speak(
                voice.name, text.strip(), voice.language, voice.seed, self.steps or voice.steps, voice.speed
            )
        finally:
            self._speaking.release()
