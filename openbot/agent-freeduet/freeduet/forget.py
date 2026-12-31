"""D479: remove what this service keeps by thread, when the person deletes a conversation for good.

The server calls ``POST /conversations/forget`` with the thread ids after it removed them from its database
(``openbot/server/src/channels/delete-forever.ts``). Under ``<FREEDUET_DATA_DIR>``:

- ``handoff/<member>/<thread>/`` (work checkpoints): removed.
- ``team-log.jsonl`` and ``team-log.1.jsonl``, ``eval-local-calls.jsonl`` and ``eval-local-calls.1.jsonl``: the
  lines of these threads are removed.
- ``mistakes/<member>.json``: the notes taken in these threads are removed.
- ``lessons/<member>.json``: a lesson proposed in one of these threads and not in effect is removed, and the
  removed notes leave the evidence of the others that are not in effect. A lesson in effect stays as the person
  approved it (or as it was applied alone), evidence included.

Doing it twice is the same as doing it once, so the server asks again until the answer is ``removed: true``.
Nothing is logged but counts and the kind of an error: never a line's text.
"""

from __future__ import annotations

import json
import logging
import os
import shutil
import stat
from pathlib import Path

from . import checkpoints, eval_trace, lessons, mistakes, team_log
from .locking import locked

log = logging.getLogger("freeduet.forget")


def _read_only_too(function, path, error) -> None:
    """``rmtree``'s error handler. A checkpoint's history file is read-only (``publish_once``), and Windows removes
    no read-only file: make that one file writable and try again. Every other failure, and a second one, is raised."""
    if not (isinstance(error, PermissionError) and function is os.unlink and stat.S_ISREG(os.lstat(path).st_mode)):
        raise error
    os.chmod(path, stat.S_IREAD | stat.S_IWRITE)
    function(path)


def _checkpoints(base: Path, threads: set[str]) -> None:
    folder = base / "handoff"
    if not folder.is_dir():
        return
    for member in folder.iterdir():
        if not member.is_dir() or member.is_symlink():
            continue
        for thread in threads:
            if not checkpoints.IDENTIFIER.fullmatch(thread):
                continue
            target = checkpoints.confined(base, "handoff", member.name, thread)
            if target.exists():
                shutil.rmtree(target, onexc=_read_only_too)


def _lines(base: Path, names: tuple[str, ...], lock_name: str, threads: set[str]) -> None:
    if not any((base / name).exists() for name in names):
        return
    with locked(base / lock_name):
        for name in names:
            path = base / name
            try:
                text = path.read_bytes().decode("utf-8", errors="surrogateescape")
            except FileNotFoundError:
                continue
            kept = []
            for line in text.splitlines(keepends=True):
                try:
                    entry = json.loads(line)
                    gone = isinstance(entry, dict) and entry.get("thread") in threads
                except ValueError:
                    gone = any(thread in line for thread in threads)  # a torn line that names one
                if not gone:
                    kept.append(line)
            checkpoints.atomic_write(path, "".join(kept).encode("utf-8", errors="replace").decode("utf-8"))


def _mistakes(base: Path, threads: set[str]) -> set[str]:
    folder = base / "mistakes"
    removed: set[str] = set()
    if not folder.is_dir():
        return removed
    with locked(folder / mistakes.LOCK_NAME):
        for member in mistakes._members(folder):
            path = mistakes._file(folder, member)
            rows = mistakes._load(path)
            kept = [row for row in rows if row.get("thread") not in threads]
            if len(kept) != len(rows):
                removed.update(str(row.get("id")) for row in rows if row.get("thread") in threads)
                mistakes._save(path, member, kept)
    return removed


def _lessons(base: Path, threads: set[str], notes: set[str]) -> None:
    folder = base / "lessons"
    if not folder.is_dir():
        return
    with locked(folder / lessons.LOCK_NAME):
        for member in lessons._members(folder):
            path = lessons._file(folder, member)
            rows = lessons._load(path)
            kept, changed = [], False
            for row in rows:
                if row.get("status") != "active":
                    if (row.get("proposed_in") or {}).get("thread") in threads:
                        changed = True
                        continue
                    evidence = row.get("evidence_notes")
                    if isinstance(evidence, list):
                        left = [note for note in evidence if not (isinstance(note, dict) and note.get("id") in notes)]
                        if len(left) != len(evidence):
                            row["evidence_notes"], changed = left, True
                kept.append(row)
            if changed:
                lessons._save(path, member, kept)


def forget(threads: list[str], root: Path | None = None) -> bool:
    """Remove these threads' records. True only when every store was cleared."""
    wanted = {thread for thread in threads if isinstance(thread, str) and thread}
    if not wanted:
        return True
    try:
        base = checkpoints._data_root(root if root is not None else checkpoints.default_root())
    except ValueError:
        log.warning("forget: the data directory is not available")
        return False
    done = True
    notes: set[str] = set()

    def step(name: str, work) -> None:
        nonlocal done
        try:
            work()
        except (OSError, ValueError) as error:  # LessonError and MistakeError are ValueError
            done = False
            log.warning("forget: %s not cleared (%s)", name, type(error).__name__)

    step("checkpoints", lambda: _checkpoints(base, wanted))
    step("team log", lambda: _lines(base, (team_log.LOG_NAME, team_log.ROTATED_NAME), team_log.LOCK_NAME, wanted))
    step("eval trace", lambda: _lines(base, (eval_trace.FILE_NAME, eval_trace.ROTATED_NAME), eval_trace.LOCK_NAME, wanted))
    step("mistake notes", lambda: notes.update(_mistakes(base, wanted)))
    step("lessons", lambda: _lessons(base, wanted, notes))
    return done
