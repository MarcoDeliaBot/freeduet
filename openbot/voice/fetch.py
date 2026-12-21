"""Get the voice model, and trust nothing that was not checked (docs/M1_PLAN.md D410).

Same rules as openbot/whisper/fetch-model.ts: over https from the one repository the list names, at the
pinned revision; each file's size and SHA-256 must be the pinned ones; a file that does not match is
deleted, never loaded; a file already on disk is hashed again on every start.

It never starts before the person has confirmed the licence: `ensure_model` takes `confirmed` and raises
`LicenceNotConfirmed` before it opens any connection.

Redirects: Hugging Face answers a file request with a redirect, and the large files come from its own
download hosts, so a redirect to another host is followed. Every hop must be https (a redirect to plain
http is refused before it is followed, `_HttpsOnlyRedirect`), and what arrives is trusted only through
the pinned size and SHA-256.
"""
from __future__ import annotations

import hashlib
import os
import urllib.error
import urllib.request
from pathlib import Path
from typing import Callable, Protocol

from registry import PinnedFile, Registry


class ModelDownloadError(Exception):
    """A failure with a sentence a person can act on."""


class LicenceNotConfirmed(ModelDownloadError):
    pass


class _Response(Protocol):
    status: int

    def read(self, size: int = -1) -> bytes: ...
    def geturl(self) -> str: ...


Opener = Callable[[str], _Response]


def _sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        while chunk := handle.read(1 << 20):
            digest.update(chunk)
    return digest.hexdigest()


def _intact(path: Path, entry: PinnedFile) -> bool:
    return path.is_file() and path.stat().st_size == entry.bytes and _sha256_of(path) == entry.sha256


class _HttpsOnlyRedirect(urllib.request.HTTPRedirectHandler):
    """Follows a redirect only to an https address; any other hop is refused before it is requested."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not str(newurl).lower().startswith("https://"):
            raise urllib.error.HTTPError(newurl, code, "redirect to an address that is not https refused", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def default_opener(url: str) -> _Response:
    opener = urllib.request.build_opener(_HttpsOnlyRedirect)
    return opener.open(url, timeout=60)  # noqa: S310 - https only: checked by the caller and on every redirect


def ensure_model(
    registry: Registry,
    directory: str | Path,
    *,
    confirmed: bool,
    opener: Opener = default_opener,
    log: Callable[[str], None] = lambda line: None,
    progress: Callable[[int], None] = lambda received: None,
) -> Path:
    """Make `directory` hold every pinned file, checked. Returns the directory."""
    if not confirmed:
        raise LicenceNotConfirmed("The licence has not been confirmed, so nothing is downloaded.")
    registry.require_pinned()
    root = Path(directory)
    done = 0
    for entry in registry.files:
        target = root / entry.path
        partial = target.with_name(target.name + ".partial")
        target.parent.mkdir(parents=True, exist_ok=True)
        # What a stopped download left behind was never checked, so it is never resumed.
        partial.unlink(missing_ok=True)
        if target.exists():
            if _intact(target, entry):
                log(f"{entry.path} is already here, and its checksum was checked.")
                done += entry.bytes
                progress(done)
                continue
            log(f"{entry.path} on disk does not match its checksum. Deleting it.")
            target.unlink()
        _download(registry, entry, target, partial, opener, log, lambda n: progress(done + n))
        done += entry.bytes
        progress(done)
    return root


def _download(registry, entry, target, partial, opener, log, progress) -> None:
    url = registry.url_for(entry)
    if not url.startswith("https://"):
        raise ModelDownloadError("The voice model is only downloaded over https.")
    mismatch = ModelDownloadError(
        f"{entry.path} did not download correctly: its checksum is not the pinned one. The file was deleted. Start again to retry, and tell the maintainer if it keeps happening."
    )
    log(f"Downloading {entry.path} from {url}")
    try:
        try:
            response = opener(url)
        except OSError as error:
            raise ModelDownloadError(f"{entry.path} could not be downloaded ({error}). Start again to retry.") from error
        final = response.geturl() if hasattr(response, "geturl") else url
        if final and not final.startswith("https://"):
            raise ModelDownloadError(f"{entry.path} was not downloaded: the repository sent it to an address that is not over https.")
        digest = hashlib.sha256()
        received = 0
        with partial.open("wb") as out:
            while chunk := response.read(1 << 20):
                received += len(chunk)
                if received > entry.bytes:
                    raise mismatch  # longer than the pinned size cannot be the pinned file
                digest.update(chunk)
                out.write(chunk)
                progress(received)
        if received != entry.bytes or digest.hexdigest() != entry.sha256:
            raise mismatch
        os.replace(partial, target)
    except BaseException:
        partial.unlink(missing_ok=True)
        target.unlink(missing_ok=True)
        raise
    log(f"{entry.path} downloaded and its checksum was checked.")
