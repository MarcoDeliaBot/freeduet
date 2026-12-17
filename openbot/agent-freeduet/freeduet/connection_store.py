"""The encrypted store for a plan sign-in (D382, docs/design/connect-your-ai.md, sections 5 and 13).

One file per provider: ``<FREEDUET_DATA_DIR>/connections/<provider>.json``, in a folder with mode 700, the file with mode 600,
replaced from a temporary file in one step, opened with ``O_NOFOLLOW`` (a link in its place is refused), no larger than 64 KiB,
written and removed under a lock. The file holds AES-256-GCM sealed bytes: a fresh 12-byte IV for each write, the provider id as
associated data (so a file moved to another provider's name fails), under a key made by HKDF from ``FREEDUET_CONNECTIONS_KEY``
with the provider id as context. That key is in this service's environment only (start.sh, compose, ``Get-AgentEnv``): the
install secret is never here.

``status`` says whether a sign-in is there, which provider, when it expires and when it was last checked (``None``, nothing checks
yet), and ``remove`` deletes it. No route returns the token. The ONE function that returns it is ``token_for_run`` (D386, phase 3b):
for the adapter that starts the member's ``claude -p``, in memory, for one run. A sign-in that has expired, or that the CLI refused
(``mark_needs_sign_in``), is not handed out and reads as "not connected" in ``status`` (the file stays; a new ``write`` clears the
mark). The token is in no message, no log line and no exception text.

WHAT THIS DOES NOT DEFEND AGAINST. A computer that holds both the data folder and ``FREEDUET_CONNECTIONS_KEY`` can read the
token: no scheme on a computer that must decrypt the token to use it can do otherwise. A copy of the data folder alone, or of the
settings file alone, is not enough.
"""

from __future__ import annotations

import contextlib
import json
import os
import re
import stat
import tempfile
import threading
import time
from collections.abc import Iterator, Mapping
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

try:  # POSIX
    import fcntl
except ImportError:  # Windows
    fcntl = None  # type: ignore[assignment]
    import msvcrt

KEY_ENV = "FREEDUET_CONNECTIONS_KEY"
DATA_ENV = "FREEDUET_DATA_DIR"
DEFAULT_DATA_DIR = "/data"
DIR_NAME = "connections"
#: The closed list of providers. Phase 2 has one.
_FILE_NAMES = {"claude": "claude.json"}
_LOCK_NAMES = {"claude": "claude.lock"}
#: D386. An empty marker beside the sign-in: the CLI refused it, or it had expired. No content, so nothing to leak.
_STALE_NAMES = {"claude": "claude.stale"}
PROVIDERS = tuple(_FILE_NAMES)
MAX_BYTES = 64 * 1024
#: The key is written by start.sh (`openssl rand -hex 32`) and by `New-Secret` as 64 lower-case hex characters; nothing else is a key.
KEY_SHAPE = re.compile(r"[0-9a-f]{64}")
IV_BYTES = 12
MAGIC = b"FDC1"
_CONTEXT = b"freeduet-connection:"

#: The words a refusal may be, a closed list; none quotes a path or a content.
REFUSALS = ("unknown_provider", "not_set_up", "too_large", "unsafe_path", "unreadable", "not_written")

_process_lock = threading.Lock()


class ConnectionRefused(Exception):
    """A refusal in one word of ``REFUSALS``. The message is that word and nothing else."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def _env(environ: Mapping[str, str] | None) -> Mapping[str, str]:
    return os.environ if environ is None else environ


def _provider(provider: Any) -> str:
    """The matching literal of the closed list, never the caller's own string: no request value is joined into a path."""
    if isinstance(provider, str):
        for known in _FILE_NAMES:
            if provider == known:
                return known
    raise ConnectionRefused("unknown_provider")


def data_dir(environ: Mapping[str, str] | None = None) -> Path:
    return Path((_env(environ).get(DATA_ENV) or "").strip() or DEFAULT_DATA_DIR)


def connections_dir(environ: Mapping[str, str] | None = None) -> Path:
    return data_dir(environ) / DIR_NAME


def connection_file(provider: str, environ: Mapping[str, str] | None = None) -> Path:
    return connections_dir(environ) / _FILE_NAMES[_provider(provider)]


def key_is_set(environ: Mapping[str, str] | None = None) -> bool:
    try:
        _master(environ)
    except ConnectionRefused:
        return False
    return True


def _master(environ: Mapping[str, str] | None) -> bytes:
    """The connections key as bytes, or a refusal: a missing or short key never falls back to a plain file."""
    raw = (_env(environ).get(KEY_ENV) or "").strip()
    if not KEY_SHAPE.fullmatch(raw):
        raise ConnectionRefused("not_set_up")
    return raw.encode("ascii")


def _provider_key(provider: str, environ: Mapping[str, str] | None) -> bytes:
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=_CONTEXT + provider.encode("ascii")).derive(
        _master(environ)
    )


def _folder_is_plain(folder: Path) -> bool:
    """A missing folder is fine (nothing there); a link, or anything but a folder, is not."""
    try:
        info = os.lstat(folder)
    except FileNotFoundError:
        return True
    except OSError:
        return False
    return stat.S_ISDIR(info.st_mode) and not stat.S_ISLNK(info.st_mode)


def _ensure_dir(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    info = os.lstat(folder)
    if stat.S_ISLNK(info.st_mode) or not stat.S_ISDIR(info.st_mode):
        raise ConnectionRefused("unsafe_path")
    os.chmod(folder, 0o700)


@contextlib.contextmanager
def _locked(provider: str, environ: Mapping[str, str] | None) -> Iterator[None]:
    """One writer at a time, in this process (a thread lock) and across processes (a lock file beside the sign-in)."""
    with _process_lock:
        try:
            folder = connections_dir(environ)
            _ensure_dir(folder)
            lock_path = folder / _LOCK_NAMES[_provider(provider)]
            descriptor = os.open(lock_path, os.O_RDWR | os.O_CREAT | getattr(os, "O_NOFOLLOW", 0), 0o600)
        except OSError as error:
            raise ConnectionRefused("not_written") from error
        try:
            if fcntl is not None:
                fcntl.flock(descriptor, fcntl.LOCK_EX)
            else:  # pragma: no cover - Windows
                msvcrt.locking(descriptor, msvcrt.LK_LOCK, 1)
            yield
        finally:
            try:
                if fcntl is not None:
                    fcntl.flock(descriptor, fcntl.LOCK_UN)
                else:  # pragma: no cover - Windows
                    msvcrt.locking(descriptor, msvcrt.LK_UNLCK, 1)
            finally:
                os.close(descriptor)


def _seal(provider: str, payload: dict[str, Any], environ: Mapping[str, str] | None) -> bytes:
    plain = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    iv = os.urandom(IV_BYTES)
    sealed = AESGCM(_provider_key(provider, environ)).encrypt(iv, plain, provider.encode("ascii"))
    return MAGIC + iv + sealed


def _open(provider: str, environ: Mapping[str, str] | None = None) -> dict[str, Any]:
    """Read and decrypt in memory. Internal: nothing outside this module and the tests calls it. Raises ``unreadable`` for
    a missing, linked, oversized, edited or wrongly keyed file, and says nothing about its content."""
    provider = _provider(provider)
    key = _provider_key(provider, environ)
    path = connection_file(provider, environ)
    if not _folder_is_plain(path.parent):
        raise ConnectionRefused("unreadable")
    try:
        descriptor = os.open(path, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0))
    except OSError as error:
        raise ConnectionRefused("unreadable") from error
    try:
        info = os.fstat(descriptor)
        if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_BYTES:
            raise ConnectionRefused("unreadable")
        with os.fdopen(descriptor, "rb", closefd=False) as handle:
            data = handle.read(MAX_BYTES + 1)
    except OSError as error:
        raise ConnectionRefused("unreadable") from error
    finally:
        os.close(descriptor)
    if len(data) > MAX_BYTES or len(data) < len(MAGIC) + IV_BYTES + 16 or not data.startswith(MAGIC):
        raise ConnectionRefused("unreadable")
    iv = data[len(MAGIC) : len(MAGIC) + IV_BYTES]
    try:
        plain = AESGCM(key).decrypt(iv, data[len(MAGIC) + IV_BYTES :], provider.encode("ascii"))
        payload = json.loads(plain.decode("utf-8"))
    except (InvalidTag, ValueError):
        raise ConnectionRefused("unreadable") from None
    if not isinstance(payload, dict) or not isinstance(payload.get("token"), str) or not payload["token"]:
        raise ConnectionRefused("unreadable")
    return payload


def write(provider: str, token: str, expires_at: int | None = None, environ: Mapping[str, str] | None = None) -> None:
    """Seal and store a sign-in. FOR THE TESTS AND PHASE 3: no route calls it in phase 2. ``expires_at`` is milliseconds since
    the epoch, or None."""
    provider = _provider(provider)
    if not isinstance(token, str) or not token:
        raise ConnectionRefused("unreadable")
    if expires_at is not None and (isinstance(expires_at, bool) or not isinstance(expires_at, int) or expires_at < 0):
        raise ConnectionRefused("unreadable")
    blob = _seal(provider, {"token": token, "expiresAt": expires_at}, environ)
    if len(blob) > MAX_BYTES:
        raise ConnectionRefused("too_large")
    path = connection_file(provider, environ)
    with _locked(provider, environ):
        try:
            with contextlib.suppress(OSError):
                os.unlink(_stale_path(provider, environ))  # a new sign-in clears the mark
            if os.path.lexists(path) and stat.S_ISLNK(os.lstat(path).st_mode):
                raise ConnectionRefused("unsafe_path")
            handle, temporary = tempfile.mkstemp(dir=path.parent, prefix=".connection-")
            try:
                with os.fdopen(handle, "wb") as out:
                    out.write(blob)
                os.chmod(temporary, 0o600)
                os.replace(temporary, path)
            except OSError:
                with contextlib.suppress(OSError):
                    os.unlink(temporary)
                raise
        except OSError as error:
            raise ConnectionRefused("not_written") from error


def status(provider: str, environ: Mapping[str, str] | None = None) -> dict[str, Any]:
    """``{connected, provider, expiresAt, lastCheckedAt}`` and nothing else. A missing, broken or wrongly keyed file reads as
    "not connected", never as an error that quotes content. A missing key raises ``not_set_up``; an unknown provider,
    ``unknown_provider``. ``lastCheckedAt`` is None: nothing checks a sign-in in phase 2."""
    provider = _provider(provider)
    _master(environ)
    try:
        payload = _open(provider, environ)
    except ConnectionRefused:
        return {"connected": False, "provider": provider, "expiresAt": None, "lastCheckedAt": None}
    expires = payload.get("expiresAt")
    if isinstance(expires, bool) or not isinstance(expires, int):
        expires = None
    if _is_stale(provider, environ) or (expires is not None and expires <= _now_ms()):
        return {"connected": False, "provider": provider, "expiresAt": expires, "lastCheckedAt": None}
    return {"connected": True, "provider": provider, "expiresAt": expires, "lastCheckedAt": None}


def remove(provider: str, environ: Mapping[str, str] | None = None) -> bool:
    """Delete the sign-in's file. Needs no key. Missing is fine; returns whether a file was there."""
    provider = _provider(provider)
    path = connection_file(provider, environ)
    if not os.path.lexists(connections_dir(environ)):
        return False
    if not _folder_is_plain(connections_dir(environ)):
        raise ConnectionRefused("unsafe_path")
    with _locked(provider, environ):
        try:
            existed = os.path.lexists(path)
            if existed:
                os.unlink(path)
            with contextlib.suppress(OSError):
                os.unlink(_stale_path(provider, environ))
        except OSError as error:
            raise ConnectionRefused("not_written") from error
    return existed



def _now_ms() -> int:
    return int(time.time() * 1000)


def _stale_path(provider: str, environ: Mapping[str, str] | None) -> Path:
    return connections_dir(environ) / _STALE_NAMES[_provider(provider)]


def _is_stale(provider: str, environ: Mapping[str, str] | None) -> bool:
    return os.path.lexists(_stale_path(provider, environ))


def mark_needs_sign_in(provider: str, environ: Mapping[str, str] | None = None) -> None:
    """D386. The CLI refused the stored sign-in: leave a mark, so ``status`` says "not connected" and ``token_for_run`` hands out
    nothing until a new ``write``. A status and nothing else; the file and the token are not touched. Never raises."""
    try:
        provider = _provider(provider)
        if not os.path.lexists(connection_file(provider, environ)):
            return
        with _locked(provider, environ):
            descriptor = os.open(_stale_path(provider, environ), os.O_WRONLY | os.O_CREAT | getattr(os, "O_NOFOLLOW", 0), 0o600)
            os.close(descriptor)
    except (OSError, ConnectionRefused):
        return


def token_for_run(provider: str = "claude", environ: Mapping[str, str] | None = None, now_ms: int | None = None) -> str | None:
    """D386 (phase 3b). The stored token, decrypted in memory, for the adapter that starts ONE run of the CLI; or None when there
    is none, the key is missing, the file is unreadable, the sign-in was marked as refused, or it has expired (an expired one is
    marked, so nothing asks again). Never raises and never says why: the caller then runs on the CLI's own login, as before.
    ``environ`` is the service's own environment (the connections key and data folder); the token is never read from it."""
    try:
        provider = _provider(provider)
        if _is_stale(provider, environ):
            return None
        payload = _open(provider, environ)
    except ConnectionRefused:
        return None
    expires = payload.get("expiresAt")
    if isinstance(expires, int) and not isinstance(expires, bool) and expires <= (_now_ms() if now_ms is None else now_ms):
        mark_needs_sign_in(provider, environ)
        return None
    return payload["token"]
