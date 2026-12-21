"""The closed list of files and voices the service may use (docs/M1_PLAN.md D410).

Read from models.json. A file entry whose SHA-256 is not 64 lower-case hex digits, or whose size is not a
positive whole number, is "not pinned": loading the list still works (so the service can say why), but
`Registry.require_pinned()` raises and the fetch never starts. Nothing is ever downloaded that this list
does not name.
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path

_HEX64 = re.compile(r"^[0-9a-f]{64}$")
_REVISION = re.compile(r"^[0-9a-f]{40}$")


class RegistryError(Exception):
    """The list is wrong or not pinned. The message is a sentence a person can act on."""


@dataclass(frozen=True)
class PinnedFile:
    path: str
    bytes: int
    sha256: str


@dataclass(frozen=True)
class Voice:
    name: str
    language: str
    instruct: str
    reference_text: str
    seed: int
    steps: int
    speed: float


@dataclass(frozen=True)
class Registry:
    repository: str
    revision: str
    base_url: str
    licence_version: str
    size_label: str
    files: tuple[PinnedFile, ...]
    voices: dict[str, Voice]
    licence: dict

    def total_bytes(self) -> int:
        return sum(entry.bytes for entry in self.files)

    def url_for(self, entry: PinnedFile) -> str:
        return f"{self.base_url}{self.revision}/{entry.path}"

    def require_pinned(self) -> None:
        if not _REVISION.match(self.revision):
            raise RegistryError("The voice model's revision is not pinned to a full commit, so nothing is downloaded.")
        if not self.files:
            raise RegistryError("The voice model has no files in its list, so nothing is downloaded.")
        for entry in self.files:
            if not _HEX64.match(entry.sha256):
                raise RegistryError(
                    f"The checksum of {entry.path} is not pinned yet, so nothing is downloaded. Tell the maintainer."
                )
            if entry.bytes <= 0:
                raise RegistryError(f"The size of {entry.path} is not pinned yet, so nothing is downloaded.")


def _safe_path(path: object) -> str:
    if not isinstance(path, str) or not path or path.startswith("/") or "\\" in path:
        raise RegistryError("A file in the voice list has a path that is not allowed.")
    if any(part in ("", ".", "..") for part in path.split("/")):
        raise RegistryError("A file in the voice list has a path that is not allowed.")
    return path


def load_registry(path: str | Path) -> Registry:
    try:
        raw = json.loads(Path(path).read_text(encoding="utf-8"))
        base_url = raw["baseUrl"]
        if not isinstance(base_url, str) or not base_url.startswith("https://") or not base_url.endswith("/"):
            raise RegistryError("The voice list's address must be https and end with a slash.")
        files = tuple(
            PinnedFile(_safe_path(f["path"]), int(f["bytes"]), str(f["sha256"]))
            for f in raw["files"]
        )
        voices = {
            name: Voice(
                name=name,
                language=v["language"],
                instruct=v["instruct"],
                reference_text=v["referenceText"],
                seed=int(v["seed"]),
                steps=int(v["steps"]),
                speed=float(v["speed"]),
            )
            for name, v in raw["voices"].items()
        }
        return Registry(
            repository=raw["repository"],
            revision=raw["revision"],
            base_url=base_url,
            licence_version=raw["licenceVersion"],
            size_label=raw["sizeLabel"],
            files=files,
            voices=voices,
            licence=raw["licence"],
        )
    except RegistryError:
        raise
    except (OSError, KeyError, ValueError, TypeError) as error:
        raise RegistryError(f"The voice list could not be read: {error}") from error
