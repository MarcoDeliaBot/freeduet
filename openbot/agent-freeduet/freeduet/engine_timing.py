"""D366. One line per Claude Code attempt saying when each thing happened, so a silent engine can be explained later.

The line holds ids, whole numbers, seconds and fixed labels (stream_json.StreamParser.timing; D375: also `limit_fields`, the NAMES of the fields the plan report carried, no value): never a message, a tool's input or
output, thinking, an error's words, an address, a subject or a path of the person's. It goes to the normal log and to
`engine-timing.log` in the data directory (the folder of the engine state file, on the `freeduet-data` volume), because the
container's own log is lost at every update. The record never fails a turn: whatever goes wrong here is one warning, once.
"""

import json
import logging
from datetime import UTC, datetime
from logging.handlers import RotatingFileHandler
from pathlib import Path

from .engine_state import state_file

FILE_NAME = "engine-timing.log"
MAX_BYTES = 1024 * 1024
BACKUPS = 2

log = logging.getLogger("freeduet.engine_timing")  # warnings
# The per-attempt lines go to loggers outside the `freeduet` tree: the golden log tests (tests/golden_support.py) tap that tree and pin
# what a plain turn logs, and a record of every turn is not a change in what a turn logs.
_line_log = logging.getLogger("engine_timing")
_file_log = logging.getLogger("engine_timing.file")
_file_log.propagate = False  # the line reaches the normal log once, from `record`
_file_log.setLevel(logging.INFO)
_warned = False
_handler: "_Handler | None" = None


def _warn_once(why: str) -> None:
    global _warned
    if not _warned:
        _warned = True
        log.warning("the engine timing record could not be written (%s); turns go on without it", why)


class _Handler(RotatingFileHandler):
    def handleError(self, record) -> None:  # noqa: N802 (the logging module's name)
        _warn_once("write failed")


def _file_handler() -> "_Handler | None":
    global _handler
    path = state_file().parent / FILE_NAME
    if _handler is not None and Path(_handler.baseFilename) == path.absolute():
        return _handler
    drop()
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        handler = _Handler(path, maxBytes=MAX_BYTES, backupCount=BACKUPS, encoding="utf-8", delay=True)
    except Exception as error:  # noqa: BLE001
        _warn_once(type(error).__name__)
        return None
    handler.setFormatter(logging.Formatter("%(message)s"))
    _file_log.addHandler(handler)
    _handler = handler
    return handler


def drop() -> None:
    """Close the file handler (a changed state-file setting is followed on the next line; a test uses a folder of its own)."""
    global _handler
    if _handler is None:
        return
    old, _handler = _handler, None
    _file_log.removeHandler(old)
    try:
        old.close()
    except Exception:  # noqa: BLE001
        pass


def reset_warning() -> None:
    global _warned
    _warned = False


def attempt_line(
    *, engine: str, member: str | None, thread: str, run: str, outcome: str, seconds: dict, prompt_chars: int, system_chars: int,
    stderr_bytes: int,
) -> dict:
    """The record of one attempt. `seconds` is StreamParser.timing plus `started` and `end` (seconds from the start of the attempt)."""
    return {
        "at": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"), "engine": engine, "member": member, "thread": thread, "run": run,
        "outcome": outcome, "seconds": seconds, "prompt_chars": prompt_chars, "system_chars": system_chars,
        "stderr_bytes": stderr_bytes,
    }


def record(entry: dict) -> None:
    """Log the line and append it to the file. Never raises."""
    try:
        line = json.dumps(entry, separators=(",", ":"), ensure_ascii=True)
        _line_log.info("engine timing %s", line)
        if _file_handler() is not None:
            _file_log.info(line)
    except Exception as error:  # noqa: BLE001
        _warn_once(type(error).__name__)


def warn_silent(*, engine: str, member: str | None, thread: str, run: str, waited: float, summary: dict | None) -> None:
    """The router stopped waiting for a first output: say so, with what the attempt had shown by then. Never raises."""
    try:
        log.warning(
            "engine %s gave no first output (member %s, thread %s, run %s): waited %.0f s, then moved on; timing %s",
            engine, member, thread, run, waited, json.dumps(summary, separators=(",", ":")) if summary else "not available",
        )
    except Exception:  # noqa: BLE001
        return
