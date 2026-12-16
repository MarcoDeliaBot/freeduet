"""D382: the encrypted store for a plan sign-in, and its two routes (docs/design/connect-your-ai.md, section 13.6).

Every key and token here is made at run time, never written as one literal (the secret scan).
"""

import logging
import os
import re
import stat
import sys
import threading
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from freeduet import claude_cli, connection_store
from freeduet.app import app
from helpers import MANAGED_TOKEN

PROVIDER = "claude"
HEADERS = {"x-openbot-agent-token": MANAGED_TOKEN}
POSIX = sys.platform != "win32"
PACKAGE = Path(connection_store.__file__).parent


def _canary() -> str:
    return "tok-" + uuid.uuid4().hex + uuid.uuid4().hex


def _key() -> str:
    return uuid.uuid4().hex + uuid.uuid4().hex


@pytest.fixture
def env(tmp_path, monkeypatch):
    data = tmp_path / "data"
    data.mkdir()
    key = _key()
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(data))
    monkeypatch.setenv("FREEDUET_CONNECTIONS_KEY", key)
    monkeypatch.setenv("MANAGED_AGENT_TOKEN", MANAGED_TOKEN)
    return {"data": data, "key": key, "file": data / "connections" / "claude.json"}


@pytest.fixture
def client(env):
    return TestClient(app)


# ── the store ────────────────────────────────────────────────────────────────────────────────────
def test_the_bytes_on_disk_do_not_contain_the_token(env):
    token = _canary()
    connection_store.write("claude", token, 1_900_000_000_000)
    raw = env["file"].read_bytes()
    assert token.encode() not in raw
    assert b"token" not in raw and b"expiresAt" not in raw
    assert raw.startswith(connection_store.MAGIC)
    assert connection_store._open("claude")["token"] == token


def test_a_fresh_iv_for_each_write(env):
    token = _canary()
    connection_store.write("claude", token)
    first = env["file"].read_bytes()
    connection_store.write("claude", token)
    assert env["file"].read_bytes() != first


@pytest.mark.skipif(not POSIX, reason="POSIX modes")
def test_folder_700_and_file_600(env):
    connection_store.write("claude", _canary())
    assert stat.S_IMODE(os.stat(env["file"].parent).st_mode) == 0o700
    assert stat.S_IMODE(os.stat(env["file"]).st_mode) == 0o600


@pytest.mark.skipif(not POSIX, reason="symlinks")
def test_a_link_in_the_files_place_is_refused(env, tmp_path):
    connection_store.write("claude", _canary())
    real = tmp_path / "elsewhere"
    real.write_bytes(env["file"].read_bytes())
    env["file"].unlink()
    env["file"].symlink_to(real)
    assert connection_store.status("claude")["connected"] is False
    with pytest.raises(connection_store.ConnectionRefused) as read:
        connection_store._open("claude")
    assert read.value.code == "unreadable"
    with pytest.raises(connection_store.ConnectionRefused) as wrote:
        connection_store.write("claude", _canary())
    assert wrote.value.code == "unsafe_path"
    assert real.read_bytes()  # the link's target is not overwritten


def test_a_wrong_key_fails_to_read(env, monkeypatch):
    connection_store.write("claude", _canary())
    monkeypatch.setenv("FREEDUET_CONNECTIONS_KEY", _key())
    with pytest.raises(connection_store.ConnectionRefused) as read:
        connection_store._open("claude")
    assert read.value.code == "unreadable"
    assert connection_store.status("claude")["connected"] is False


@pytest.mark.parametrize("where", ["iv", "body", "tag"])
def test_one_edited_byte_fails_the_check(env, where):
    connection_store.write("claude", _canary())
    raw = bytearray(env["file"].read_bytes())
    index = {"iv": len(connection_store.MAGIC) + 1, "body": len(connection_store.MAGIC) + connection_store.IV_BYTES + 2, "tag": len(raw) - 1}[where]
    raw[index] ^= 0x01
    env["file"].write_bytes(bytes(raw))
    with pytest.raises(connection_store.ConnectionRefused):
        connection_store._open("claude")
    assert connection_store.status("claude")["connected"] is False


def test_the_provider_is_associated_data(env, monkeypatch):
    # A file moved to another provider's name must fail. The list is closed, so open it for this one test.
    monkeypatch.setitem(connection_store._FILE_NAMES, "other", "other.json")
    monkeypatch.setitem(connection_store._LOCK_NAMES, "other", "other.lock")
    connection_store.write("claude", _canary())
    moved = env["file"].parent / "other.json"
    moved.write_bytes(env["file"].read_bytes())
    with pytest.raises(connection_store.ConnectionRefused):
        connection_store._open("other")


def test_two_writers_take_turns(env, monkeypatch):
    # The lock is exclusive: a second writer waits until the first lets go.
    order = []
    started = threading.Event()
    release = threading.Event()

    def first():
        with connection_store._locked("claude", None):
            order.append("first in")
            started.set()
            release.wait(5)
            order.append("first out")

    def second():
        started.wait(5)
        with connection_store._locked("claude", None):
            order.append("second in")

    threads = [threading.Thread(target=first), threading.Thread(target=second)]
    for t in threads:
        t.start()
    started.wait(5)
    release.wait(0.3)  # the second has had time to try
    assert order == ["first in"]
    release.set()
    for t in threads:
        t.join(5)
    assert order == ["first in", "first out", "second in"]


@pytest.mark.skipif(not POSIX, reason="flock")
def test_another_process_holding_the_lock_makes_a_writer_wait(env):
    import fcntl

    folder = env["file"].parent
    folder.mkdir(parents=True)
    held = os.open(folder / f"{PROVIDER}.lock", os.O_RDWR | os.O_CREAT, 0o600)
    fcntl.flock(held, fcntl.LOCK_EX)
    done = threading.Event()

    def writer():
        connection_store.write("claude", _canary())
        done.set()

    thread = threading.Thread(target=writer)
    thread.start()
    assert not done.wait(0.4), "the writer must wait for the lock file"
    fcntl.flock(held, fcntl.LOCK_UN)
    os.close(held)
    assert done.wait(5)
    thread.join(5)


def test_many_writers_leave_one_whole_file(env):
    tokens = [_canary() for _ in range(12)]
    threads = [threading.Thread(target=connection_store.write, args=("claude", t)) for t in tokens]
    for t in threads:
        t.start()
    for t in threads:
        t.join(10)
    assert connection_store._open("claude")["token"] in tokens
    assert [p.name for p in env["file"].parent.iterdir() if p.name.startswith(".connection-")] == []


def test_over_64_kib_is_refused(env):
    with pytest.raises(connection_store.ConnectionRefused) as refused:
        connection_store.write("claude", "x" * (64 * 1024))
    assert refused.value.code == "too_large"
    assert not env["file"].exists()
    # A file that grew past the cap on disk reads as not connected.
    connection_store.write("claude", _canary())
    env["file"].write_bytes(env["file"].read_bytes() + b"0" * (64 * 1024))
    assert connection_store.status("claude")["connected"] is False


def test_an_unknown_provider_is_refused(env):
    for call in (connection_store.status, connection_store.remove, lambda p: connection_store.write(p, _canary())):
        for name in ("codex", "../claude", "", "CLAUDE", None):
            with pytest.raises(connection_store.ConnectionRefused) as refused:
                call(name)
            assert refused.value.code == "unknown_provider"
    assert not (env["data"] / "connections").exists()


@pytest.mark.parametrize("bad", ["", "short", "é" * 40, "x" * 600, "a" * 32, "A" * 64, "a" * 63, "a" * 65, "g" * 64])
def test_a_missing_or_bad_key_never_falls_back_to_a_plain_file(env, monkeypatch, bad):
    monkeypatch.setenv("FREEDUET_CONNECTIONS_KEY", bad)
    with pytest.raises(connection_store.ConnectionRefused) as refused:
        connection_store.write("claude", _canary())
    assert refused.value.code == "not_set_up"
    with pytest.raises(connection_store.ConnectionRefused):
        connection_store.status("claude")
    assert not env["file"].exists()


def test_a_missing_key_does_not_stop_remove(env, monkeypatch):
    connection_store.write("claude", _canary())
    monkeypatch.delenv("FREEDUET_CONNECTIONS_KEY")
    assert connection_store.remove("claude") is True
    assert not env["file"].exists()


def test_status_has_the_four_keys_and_remove_is_harmless_twice(env):
    assert connection_store.status("claude") == {"connected": False, "provider": "claude", "expiresAt": None, "lastCheckedAt": None}
    connection_store.write("claude", _canary(), 1_900_000_000_000)
    answer = connection_store.status("claude")
    assert answer == {"connected": True, "provider": "claude", "expiresAt": 1_900_000_000_000, "lastCheckedAt": None}
    assert connection_store.remove("claude") is True
    assert connection_store.status("claude")["connected"] is False
    assert connection_store.remove("claude") is False


def test_a_garbage_file_reads_as_not_connected_and_quotes_nothing(env):
    env["file"].parent.mkdir(parents=True)
    env["file"].write_bytes(b"secret-looking text " * 4)
    assert connection_store.status("claude")["connected"] is False


# ── the routes ───────────────────────────────────────────────────────────────────────────────────
def test_the_routes_need_the_deployment_token(client, env):
    connection_store.write("claude", _canary())
    for method in (client.get, client.delete):
        assert method("/connections/claude").status_code == 401
        assert method("/connections/claude", headers={"x-openbot-agent-token": "wrong"}).status_code == 401
    assert env["file"].exists()


def test_an_unknown_provider_is_404_on_both_routes(client):
    assert client.get("/connections/codex", headers=HEADERS).status_code == 404
    assert client.delete("/connections/codex", headers=HEADERS).status_code == 404


def test_a_missing_key_says_not_set_up_and_does_not_crash(client, monkeypatch):
    monkeypatch.delenv("FREEDUET_CONNECTIONS_KEY")
    answer = client.get("/connections/claude", headers=HEADERS)
    assert answer.status_code == 503 and answer.json() == {"error": "not_set_up"}


def test_status_and_remove_through_the_app(client, env):
    answer = client.get("/connections/claude", headers=HEADERS)
    assert answer.json() == {"connected": False, "provider": "claude", "expiresAt": None, "lastCheckedAt": None}
    assert answer.headers["cache-control"] == "no-store"
    connection_store.write("claude", _canary(), 1_900_000_000_000)
    answer = client.get("/connections/claude", headers=HEADERS)
    assert set(answer.json()) == {"connected", "provider", "expiresAt", "lastCheckedAt"}
    assert answer.json()["connected"] is True
    removed = client.delete("/connections/claude", headers=HEADERS)
    assert removed.json() == {"removed": True} and not env["file"].exists()
    assert client.get("/connections/claude", headers=HEADERS).json()["connected"] is False
    assert client.delete("/connections/claude", headers=HEADERS).json() == {"removed": False}


def test_the_only_route_that_writes_a_sign_in_is_the_put():
    paths = {(m, r.path) for r in app.routes if "/connections" in getattr(r, "path", "") for m in getattr(r, "methods", ())}
    # D383 (phase 3a) adds the one PUT, on purpose; its own tests are in test_connection_write.py.
    assert paths == {("GET", "/connections/{provider}"), ("DELETE", "/connections/{provider}"), ("PUT", "/connections/{provider}")}
    assert (PACKAGE / "app.py").read_text(encoding="utf-8").count("connection_store.write(") == 1


# ── the leak ─────────────────────────────────────────────────────────────────────────────────────
def test_the_token_and_the_key_are_in_no_answer_log_or_error(client, env, caplog, capfd):
    token = _canary()
    caplog.set_level(logging.DEBUG)
    connection_store.write("claude", token, 1_900_000_000_000)
    seen = []
    for response in (
        client.get("/connections/claude", headers=HEADERS),
        client.get("/connections/codex", headers=HEADERS),
        client.get("/connections/claude"),
        client.delete("/connections/claude", headers=HEADERS),
    ):
        seen.append(response.text + repr(dict(response.headers)))
    # a refusal's text, and a damaged file's
    connection_store.write("claude", token)
    env["file"].write_bytes(env["file"].read_bytes()[:-1])
    seen.append(client.get("/connections/claude", headers=HEADERS).text)
    for code in connection_store.REFUSALS:
        seen.append(str(connection_store.ConnectionRefused(code)))
    out, err = capfd.readouterr()
    everything = "\n".join(seen) + caplog.text + out + err
    assert token not in everything and env["key"] not in everything
    assert str(env["data"]) not in "\n".join(seen)


def test_the_key_is_in_no_environment_the_cli_gets(env, monkeypatch, tmp_path):
    source = dict(os.environ)
    assert "FREEDUET_CONNECTIONS_KEY" in source
    assert "FREEDUET_CONNECTIONS_KEY" not in claude_cli.child_env(source)
    assert env["key"] not in " ".join(claude_cli.child_env(source).values())
    config = claude_cli.write_mcp_config(tmp_path, 4321, "run-secret").read_text(encoding="utf-8")
    assert env["key"] not in config and "FREEDUET_CONNECTIONS_KEY" not in config


def test_phase_2_changes_no_environment_passed_to_the_cli():
    assert "FREEDUET_CONNECTIONS_KEY" not in claude_cli.PASSED_ENV
    assert "FREEDUET_CONNECTIONS_KEY" not in claude_cli.FIXED_ENV
    assert claude_cli.child_env({"CLAUDE_CODE_OAUTH_TOKEN": "x", "ANTHROPIC_API_KEY": "y"}).keys().isdisjoint({"CLAUDE_CODE_OAUTH_TOKEN", "ANTHROPIC_API_KEY"})


# ── the crawl ────────────────────────────────────────────────────────────────────────────────────
def test_the_key_is_named_by_one_agent_file_and_the_install_secret_by_none():
    named = sorted(p.name for p in PACKAGE.rglob("*.py") if "FREEDUET_CONNECTIONS_KEY" in p.read_text(encoding="utf-8"))
    assert named == ["connection_store.py"]
    assert [p.name for p in PACKAGE.rglob("*.py") if "FREEDUET_INSTALL_SECRET" in p.read_text(encoding="utf-8")] == []
    assert re.search(r"connection_store", (PACKAGE / "app.py").read_text(encoding="utf-8"))


@pytest.mark.skipif(not POSIX, reason="symlinks")
def test_a_linked_connections_folder_is_not_read_or_emptied(env, tmp_path):
    connection_store.write("claude", _canary())
    real = tmp_path / "real-folder"
    env["file"].parent.rename(real)
    env["file"].parent.symlink_to(real, target_is_directory=True)
    assert connection_store.status("claude")["connected"] is False
    with pytest.raises(connection_store.ConnectionRefused) as read:
        connection_store._open("claude")
    assert read.value.code == "unreadable"
    with pytest.raises(connection_store.ConnectionRefused) as gone:
        connection_store.remove("claude")
    assert gone.value.code == "unsafe_path"
    assert (real / "claude.json").exists()


def test_no_request_value_is_joined_into_a_path():
    text = (PACKAGE / "connection_store.py").read_text(encoding="utf-8")
    assert 'f"{_provider(provider)}.json"' not in text and 'f".{provider}.lock"' not in text
    returned = connection_store._provider("claude")
    assert returned == "claude" and any(returned is k for k in connection_store._FILE_NAMES)
