"""D313. The working folder of a segment, the same for every turn of one member in one thread.

Why. The CLI writes its working folder into the system prompt ("Primary working directory: ..."), near the front of every request. A random
folder per segment (the old tempfile.TemporaryDirectory) made the front of the prompt different each turn, so a local server read the whole
prompt again. The folder is therefore a real one whose name depends only on the member and the thread: ``<root>/<hash>/work`` (the folder above ``work`` is the segment's private folder, as the temporary one was). The model is told
the real path, so a file it writes there lands where the turn's tools look.

``root`` is made once per process with ``tempfile.mkdtemp`` (random name, mode 0700 where the system has modes) and removed when the process
ends; the hash is of the member id and the thread id, so a name does not tell anything outside the process. Two segments of the same member and
thread at once (a hand-off back, a retry) never share a folder: the second gets a fresh random one. A folder is emptied when it is claimed and
removed when it is released, exactly as the temporary folder was.
"""

from __future__ import annotations

import atexit
import hashlib
import logging
import shutil
import tempfile
import threading
import time
from pathlib import Path

log = logging.getLogger(__name__)
#: D316. The pause before the one retry of a delete that failed (on Windows a file the CLI still holds open goes free a moment later).
RETRY_PAUSE_SECONDS = 0.2

_lock = threading.Lock()
_root: Path | None = None
_in_use: set[str] = set()


def root() -> Path:
    """The private root of this process, made on first use."""
    global _root
    with _lock:
        if _root is None or not _root.is_dir() or _root.parent != Path(tempfile.gettempdir()):  # the temp folder moved (a test does this)
            _root = Path(tempfile.mkdtemp(prefix="freeduet-work-"))
            atexit.register(shutil.rmtree, str(_root), True)
        return _root


def _clear(folder: Path) -> bool:
    """D316. Remove ``folder`` and all it holds; one retry after a short pause. True only when it is gone. A failure is logged as one line
    with the kind of error and the folder's own (hashed) name, never a file's name or content."""
    for attempt in (1, 2):
        if not folder.exists():
            return True
        try:
            shutil.rmtree(folder)
        except OSError as error:
            if attempt == 1:
                time.sleep(RETRY_PAUSE_SECONDS)
                continue
            log.warning("segment folder %s could not be fully removed (%s)", folder.name, type(error).__name__)
    return not folder.exists()


def _name(member_id: str, thread_id: str) -> str:
    return hashlib.sha256(f"{member_id}\0{thread_id}".encode()).hexdigest()[:16]


class Claim:
    """One segment's working folder: ``path`` exists and is empty until ``release``."""

    def __init__(self, member_id: str, thread_id: str):
        base = root()
        name = _name(member_id, thread_id)
        with _lock:
            if name in _in_use:  # the same member and thread are running: a folder of its own, so nothing is shared or deleted under it
                name = Path(tempfile.mkdtemp(prefix="x-", dir=base)).name
            self._name = name
            _in_use.add(name)
        self._folder = base / name
        try:
            if not _clear(self._folder):
                # D316: something of an earlier turn cannot be deleted: this folder is not reused, so none of it is ever visible to this turn.
                fallback = Path(tempfile.mkdtemp(prefix="x-", dir=base)).name  # first: if it raises, the old name is still held by this claim
                with _lock:
                    _in_use.add(fallback)
                    _in_use.discard(self._name)
                    self._name = fallback
                self._folder = base / self._name
                if not _clear(self._folder):
                    raise OSError("a fresh segment folder could not be emptied")
            self.path = self._folder / "work"  # the cwd the CLI names
            self.path.mkdir(parents=True)
        except BaseException:
            # D316: a failed claim never reaches `__exit__`: the name is freed and what was made is removed before the error goes on.
            _clear(self._folder)
            with _lock:
                _in_use.discard(self._name)
            raise

    @property
    def directory(self) -> Path:
        """The segment's private folder: the CLI's homes, the bridge config and the long system text go here, and `path` inside it."""
        return self._folder

    def __enter__(self) -> "Claim":
        return self

    def __exit__(self, *_exc) -> None:
        self.release()

    def release(self) -> None:
        if not _clear(self._folder):
            log.warning("segment folder %s was left; the next claim of it checks it again", self._folder.name)  # D316
        with _lock:
            _in_use.discard(self._name)
