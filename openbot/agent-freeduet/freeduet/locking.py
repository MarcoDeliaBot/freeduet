"""One writer at a time on a data file, across threads and processes.

`flock` on a lock file beside the data: separate opens of the same file conflict even inside one
process, so segments running side by side (threads, or several uvicorn workers) wait for each other.
A platform without `fcntl` falls back to a lock per path inside this process, and on Windows (D293) the file
lock is `msvcrt.locking` on the first byte of the lock file, taken without blocking and retried every 10 ms,
because `LK_LOCK` itself gives up after ten seconds. Closing the descriptor releases it, as with `flock`.
"""

from __future__ import annotations

import os
import threading
import time
from contextlib import contextmanager
from pathlib import Path

try:
    import fcntl
except ImportError:  # pragma: no cover - not on Linux
    fcntl = None

try:
    import msvcrt
except ImportError:  # not on Windows
    msvcrt = None

LOCK_RETRY_SECONDS = 0.01

_local: dict[str, threading.Lock] = {}
_guard = threading.Lock()


def _lock_windows(fd: int) -> None:
    """Wait for the exclusive byte lock on the lock file. Blocks until it is taken, like `flock`."""
    while True:
        try:
            msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            return
        except OSError:
            time.sleep(LOCK_RETRY_SECONDS)


@contextmanager
def locked(lock_file: Path):
    """Hold an exclusive lock on `lock_file` (created 0600 if missing) for the block."""
    with _guard:
        local = _local.setdefault(str(lock_file), threading.Lock())
    with local:
        fd = os.open(lock_file, os.O_RDWR | os.O_CREAT, 0o600)
        try:
            if fcntl is not None:
                fcntl.flock(fd, fcntl.LOCK_EX)
            elif msvcrt is not None:
                _lock_windows(fd)
            yield
        finally:
            os.close(fd)  # also releases the flock
