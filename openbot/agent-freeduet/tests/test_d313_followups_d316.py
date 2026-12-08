"""D316: four follow-ups to D313 (the segment folder's failures, fenced code in the report localizer, the billing line on a local Anthropic hop)."""

from __future__ import annotations

import asyncio
import json
import logging
import shutil
from pathlib import Path

import httpx
import pytest

from freeduet import compatible_engine as ce, report, segment_folder
from freeduet.system_role_proxy import SystemRoleProxy
from gateway_support import rig
from test_compatible_engine_local import KEY_FREE, play
from test_system_role_proxy import Upstream, reply_with


@pytest.fixture(autouse=True)
def _no_pause(monkeypatch):
    monkeypatch.setattr(segment_folder, "RETRY_PAUSE_SECONDS", 0.0, raising=False)


def _extras(root: Path) -> list[str]:
    return sorted(p.name for p in root.iterdir() if p.name.startswith("x-"))


# -- 1. a failed claim frees what it took --------------------------------------------------------------------

def test_a_claim_that_fails_while_making_the_folder_frees_its_name_and_leaves_no_folder(monkeypatch):
    first = segment_folder.Claim("w", "t-fail")
    try:
        before = set(segment_folder._in_use)
        real = Path.mkdir

        def broken(self, *a, **k):
            if self.name == "work":
                raise OSError("disk full")
            return real(self, *a, **k)

        monkeypatch.setattr(Path, "mkdir", broken)
        with pytest.raises(OSError):
            segment_folder.Claim("w", "t-fail")  # the same thread at once: a fallback x-* folder is made first
        monkeypatch.undo()
        assert segment_folder._in_use == before
        assert _extras(segment_folder.root()) == []
    finally:
        first.release()
    with pytest.raises(OSError):
        monkeypatch.setattr(Path, "mkdir", broken)
        segment_folder.Claim("w", "t-fail2")
    monkeypatch.undo()
    assert segment_folder._name("w", "t-fail2") not in segment_folder._in_use


# -- 2. a delete that fails is not hidden ---------------------------------------------------------------------

def _locking(monkeypatch, locked: Path, fail_times: int | None):
    """rmtree as Windows does with a file held open: `locked` cannot be deleted (fail_times times, or always when None);
    with ignore_errors the failure is swallowed, as the real one would."""
    real = shutil.rmtree
    state = {"left": fail_times}

    def fake(path, ignore_errors=False, *a, **k):
        if Path(path) == locked and (state["left"] is None or state["left"] > 0):
            if state["left"] is not None:
                state["left"] -= 1
            if ignore_errors:
                return
            raise PermissionError("in use")
        return real(path, ignore_errors, *a, **k)

    monkeypatch.setattr(segment_folder.shutil, "rmtree", fake)


def test_a_folder_that_cannot_be_emptied_is_not_reused_and_a_warning_is_logged(monkeypatch, caplog):
    one = segment_folder.Claim("w", "t-lock")
    (one.path / "secret.txt").write_text("from turn one")
    folder = one.directory
    _locking(monkeypatch, folder, None)
    one.release()  # cannot delete: leaves it, warns
    assert (folder / "work" / "secret.txt").exists()
    with caplog.at_level(logging.WARNING, logger=segment_folder.log.name):
        two = segment_folder.Claim("w", "t-lock")
    try:
        assert two.directory != folder and two.path.is_dir() and list(two.path.iterdir()) == []
        assert two.directory.name.startswith("x-")
        warnings = [r.getMessage() for r in caplog.records if r.levelno == logging.WARNING]
        assert warnings and all("from turn one" not in w and "secret.txt" not in w for w in warnings)
    finally:
        two.release()
        monkeypatch.undo()
        shutil.rmtree(folder, ignore_errors=True)


def test_a_delete_that_works_on_the_second_try_reuses_the_same_folder(monkeypatch):
    one = segment_folder.Claim("w", "t-retry")
    (one.path / "a.txt").write_text("1")
    folder = one.directory
    _locking(monkeypatch, folder, 1)  # fails once
    one.release()
    assert not folder.exists()  # the retry removed it


# -- 3. fenced code is never relabelled -----------------------------------------------------------------------

ITALIAN = "Ecco l'articolo che hai chiesto, con un tono semplice e per tutti.\n\nIl caffè è una bevanda che nasce in Etiopia e che è arrivata in Italia con i mercanti.\n\n"
FENCED = ITALIAN + "```text\nDone: a sample line\nOutcome: done\nEvidence: none\n```\n\n~~~\nDone: another\n~~~\n"
REPORT = "- Outcome: done\n- Done: an article\n- Evidence: 250 words\n- Not done and why: nothing\n- Already: nothing\n- Next step: none"


def _streamed(text: str, size: int) -> str:
    live = report.LiveLocalizer()
    return "".join(live.feed(text[i : i + size]) for i in range(0, len(text), size)) + live.flush()


@pytest.mark.parametrize("size", [1, 2, 3, 5, 7, 1000])
def test_a_line_inside_a_code_block_is_shown_exactly_as_it_came(size):
    assert _streamed(FENCED, size) == FENCED
    assert report.localize(FENCED) == FENCED


@pytest.mark.parametrize("size", [1, 4, 1000])
def test_the_report_after_a_code_block_is_still_localised(size):
    shown = _streamed(FENCED + "\n" + REPORT, size)
    assert shown.startswith(FENCED)
    assert "Esito: fatto" in shown and "Prossimo passo: niente" in shown


def test_a_longer_fence_is_not_closed_by_a_shorter_one():
    text = ITALIAN + "````\n```\nDone: still inside\n````\n"
    assert report.localize(text) == text


# -- 4. the billing line is not sent to a local Anthropic-format server ----------------------------------------

def _request(fingerprint: str, prompt: str) -> dict:
    return {
        "model": "m",
        "system": [
            {"type": "text", "text": f"x-anthropic-billing-header: cc_version=2.1.339.{fingerprint}; cc_entrypoint=cli;"},
            {"type": "text", "text": "You are Claude Code."},
        ],
        "messages": [{"role": "user", "content": prompt}],
    }


def _through(**proxy):
    async def go():
        async with Upstream(reply_with("200 OK", b"{}")) as up:
            async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                for request in (_request("e4c", "one"), _request("4f5", "two")):
                    async with SystemRoleProxy(up.url, **proxy) as hop:
                        await client.post(f"{hop.url}/v1/messages", json=request)
        return [json.loads(raw)["system"] for _, _, raw in up.requests]

    return asyncio.run(go())


def test_two_requests_of_one_thread_reach_a_local_upstream_with_the_same_start():
    one, two = _through(drop_billing_header=True)
    assert one == two == [{"type": "text", "text": "You are Claude Code."}]


def test_without_the_switch_the_block_goes_through_unchanged():
    one, two = _through()
    assert one[0]["text"].endswith("e4c; cc_entrypoint=cli;") and two[0]["text"].endswith("4f5; cc_entrypoint=cli;")


def _asked(tmp_path, monkeypatch, entry):
    seen: list[dict] = []

    class Spy(SystemRoleProxy):
        def __init__(self, upstream, **kwargs):
            seen.append(kwargs)
            super().__init__(upstream, **kwargs)

    monkeypatch.setattr(ce, "SystemRoleProxy", Spy)
    gw = rig(tmp_path, monkeypatch, entry, **({"key": None} if entry.get("no_key") else {}))
    gw.plan([{"text": "Done."}])
    play(gw.engine)
    return seen[0]


def test_the_engine_drops_it_for_a_local_server_only(fake_cli, tmp_path, monkeypatch):
    local = _asked(tmp_path, monkeypatch, {**KEY_FREE, "base_url": "http://127.0.0.1:11434", "credential_secret_ref": None})
    assert local["drop_billing_header"] is True


def test_the_engine_keeps_it_for_a_hosted_provider(fake_cli, tmp_path, monkeypatch):
    hosted = _asked(tmp_path, monkeypatch, {"base_url": "https://example.invalid/anthropic"})
    assert hosted["drop_billing_header"] is False


# -- review points ----------------------------------------------------------------------------------------------

def test_a_fallback_whose_mkdtemp_raises_holds_the_old_name_until_the_end_and_frees_only_its_own(monkeypatch):
    one = segment_folder.Claim("w", "t-gap")
    folder = one.directory
    _locking(monkeypatch, folder, None)  # a leftover that cannot be deleted: the next claim of the name falls back
    one.release()
    name = segment_folder._name("w", "t-gap")
    held_during: list[bool] = []

    def failing(*a, **k):
        held_during.append(name in segment_folder._in_use)  # the gap: before, the name was already free here for another claim
        raise OSError("disk full")

    monkeypatch.setattr(segment_folder.tempfile, "mkdtemp", failing)
    with pytest.raises(OSError):
        segment_folder.Claim("w", "t-gap")
    monkeypatch.undo()
    assert held_during == [True]
    assert name not in segment_folder._in_use  # released at the end, by the claim that held it
    shutil.rmtree(folder, ignore_errors=True)


def test_the_old_name_stays_held_while_the_fallback_is_being_made(monkeypatch):
    one = segment_folder.Claim("w", "t-held")
    folder = one.directory
    _locking(monkeypatch, folder, None)
    one.release()
    name = segment_folder._name("w", "t-held")
    held_during: list[bool] = []
    real = segment_folder.tempfile.mkdtemp

    def spying(*a, **k):
        held_during.append(name in segment_folder._in_use)
        return real(*a, **k)

    monkeypatch.setattr(segment_folder.tempfile, "mkdtemp", spying)
    two = segment_folder.Claim("w", "t-held")
    try:
        assert held_during == [True]
        assert name not in segment_folder._in_use and two.directory.name.startswith("x-")
    finally:
        two.release()
        monkeypatch.undo()
        shutil.rmtree(folder, ignore_errors=True)


def test_a_fence_indented_four_spaces_or_a_tab_is_not_a_fence():
    live = report.LiveLocalizer()
    live.feed("    ```\n")
    assert live._fence is None
    live.feed("\t~~~\n")
    assert live._fence is None
    live.feed("   ```\n")
    assert live._fence == "```"
