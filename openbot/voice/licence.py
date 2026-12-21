"""The person's confirmation of the licence, kept in the data volume (docs/M1_PLAN.md D410).

A version string: when the notice changes (a new version in models.json) the old confirmation no longer
counts and the person is asked again.
"""
from __future__ import annotations

import json
import os
from pathlib import Path


class LicenceStore:
    def __init__(self, directory: str | Path):
        self._path = Path(directory) / "licence.json"

    def confirmed(self, version: str) -> bool:
        try:
            return json.loads(self._path.read_text(encoding="utf-8")).get("version") == version
        except (OSError, ValueError, AttributeError):
            return False

    def confirm(self, version: str) -> None:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        temporary = self._path.with_name("licence.json.tmp")
        temporary.write_text(json.dumps({"version": version}), encoding="utf-8")
        os.replace(temporary, self._path)
