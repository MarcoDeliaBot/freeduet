"""Eval-only trace of Iris's local tool calls (D345).

`team_log`, `propose_lesson`, `list_lessons` and `remove_lesson` are answered inside this service and
never become AG-UI events (iris_tools.py), so the team evals' transcript never shows them. With
`FREEDUET_EVAL_TRACE_LOCAL_TOOLS=1` each such call appends one JSON line to
`<FREEDUET_DATA_DIR>/eval-local-calls.jsonl`: time, thread, run, tool, arguments, reply and whether it was
an error. The switch is set only by the eval stack's Compose file (scripts/freeduet-eval-compose.yml), never by
the install scripts or the person's `.env`; with it off (the default) nothing is read or written.
Past 2 MB the file moves to `eval-local-calls.1.jsonl` (replacing the one before). A failure to write is
logged and never reaches the turn.
"""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path

from . import checkpoints
from .locking import locked

SWITCH = "FREEDUET_EVAL_TRACE_LOCAL_TOOLS"
FILE_NAME = "eval-local-calls.jsonl"
ROTATED_NAME = "eval-local-calls.1.jsonl"
LOCK_NAME = ".eval-local-calls.lock"
MAX_BYTES = 2 * 1024 * 1024

log = logging.getLogger("freeduet.eval_trace")


def enabled() -> bool:
    return os.environ.get(SWITCH, "").strip() == "1"


def record(*, time: str, thread: str | None, run: str | None, tool: str, arguments, reply: str, is_error: bool) -> None:
    if not enabled():
        return
    try:
        root = checkpoints._data_root(checkpoints.default_root())
        line = json.dumps(
            {"time": time, "thread": thread, "run": run, "tool": tool, "arguments": arguments,
             "reply": reply, "is_error": bool(is_error)},
            ensure_ascii=False, default=str,
        ) + "\n"
        with locked(root / LOCK_NAME):
            path = root / FILE_NAME
            if path.exists() and path.stat().st_size > MAX_BYTES:
                os.replace(path, root / ROTATED_NAME)
            fd = os.open(path, os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o600)
            try:
                os.write(fd, line.encode("utf-8"))
            finally:
                os.close(fd)
    except Exception:  # noqa: BLE001 - a trace never changes a turn
        log.warning("eval trace not written", exc_info=True)
