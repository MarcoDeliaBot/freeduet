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
import shutil
import tempfile
import threading
from pathlib import Path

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
        shutil.rmtree(self._folder, ignore_errors=True)
        self.path = self._folder / "work"  # the cwd the CLI names
        self.path.mkdir(parents=True)

    @property
    def directory(self) -> Path:
        """The segment's private folder: the CLI's homes, the bridge config and the long system text go here, and `path` inside it."""
        return self._folder

    def __enter__(self) -> "Claim":
        return self

    def __exit__(self, *_exc) -> None:
        self.release()

    def release(self) -> None:
        shutil.rmtree(self._folder, ignore_errors=True)
        with _lock:
            _in_use.discard(self._name)
