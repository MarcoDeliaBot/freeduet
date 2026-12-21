"""The OmniVoice engine (docs/M1_PLAN.md D410). Imported only when the model is loaded, so the rest of the
service, and its tests, need neither torch nor the model.

Calls, as tried on 21 December 2026 with omnivoice 0.2.1 on the CPU:
  OmniVoice.from_pretrained(dir, device_map="cpu", dtype=torch.float32)
  model.create_voice_clone_prompt(ref_audio=<wav path>, ref_text=<its words>)
  model.generate(text=..., language="it", num_step=32, speed=0.95, voice_clone_prompt=prompt)  -> [ndarray] at 24000 Hz
  model.generate(text=..., language=..., instruct="female, middle-aged, moderate pitch", ...)  (voice design)
Never run in the project's CI: that would download 3.3 GB.
"""
from __future__ import annotations

import io
import wave
from pathlib import Path

SAMPLE_RATE = 24000


def wav_bytes(samples, rate: int = SAMPLE_RATE) -> bytes:
    """16-bit mono WAV from float samples in -1..1 (a numpy array or a list)."""
    import numpy as np

    data = np.clip(np.asarray(samples, dtype="float32").reshape(-1), -1.0, 1.0)
    pcm = (data * 32767.0).astype("<i2").tobytes()
    out = io.BytesIO()
    with wave.open(out, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(rate)
        handle.writeframes(pcm)
    return out.getvalue()


class OmniVoiceEngine:
    def __init__(self) -> None:
        self._model = None
        self._torch = None
        self._prompts: dict[str, object] = {}

    def load(self, model_dir: Path) -> None:
        import torch
        from omnivoice import OmniVoice

        self._torch = torch
        # CPU only, on purpose: the service has no GPU and the image has no CUDA.
        self._model = OmniVoice.from_pretrained(str(model_dir), device_map="cpu", dtype=torch.float32)

    def design(self, text: str, language: str, instruct: str, seed: int, steps: int, speed: float) -> bytes:
        self._torch.manual_seed(seed)
        audio = self._model.generate(text=text, language=language, instruct=instruct, num_step=steps, speed=speed)
        return wav_bytes(audio[0])

    def prepare(self, name: str, wav_path: Path, reference_text: str) -> None:
        self._prompts[name] = self._model.create_voice_clone_prompt(ref_audio=str(wav_path), ref_text=reference_text)

    def speak(self, name: str, text: str, language: str, seed: int, steps: int, speed: float) -> bytes:
        self._torch.manual_seed(seed)
        audio = self._model.generate(
            text=text, language=language, num_step=steps, speed=speed, voice_clone_prompt=self._prompts[name]
        )
        return wav_bytes(audio[0])
