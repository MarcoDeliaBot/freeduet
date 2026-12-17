"""D377. The bridge from the Docker host's bridge address to a loopback-only Ollama (openbot/scripts/ollama-bridge.py).

Nothing here reaches a real network: the fake Ollama and the bridge listen on 127.0.0.x of this machine, on ports the system picks.
The real bridge refuses a loopback listening address and a loopback peer, so a test that needs a relay to work builds one with a
policy that permits every peer, and the refusals are tested on the real policy.
"""

from __future__ import annotations

import asyncio
import importlib.util
import ipaddress
import os
import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "ollama-bridge.py"
spec = importlib.util.spec_from_file_location("ollama_bridge", SCRIPT)
bridge = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(bridge)


class AnyPeer(bridge.PeerPolicy):
    def __init__(self):
        super().__init__(None, [])

    def permits(self, peer):  # noqa: ANN001
        return True


async def fake_ollama(seen: list[bytes], hold: asyncio.Event | None = None):
    async def handle(reader, writer):
        seen.append(b"connect")
        if hold is not None:
            await hold.wait()
        data = await reader.read(1024)
        writer.write(b"HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\nok" if data.startswith(b"GET /api/version") else b"?")
        await writer.drain()
        writer.close()

    server = await asyncio.start_server(handle, "127.0.0.1", 0)
    return server, server.sockets[0].getsockname()[1]


async def exchange(host: str, port: int, payload: bytes = b"GET /api/version HTTP/1.1\r\n\r\n") -> bytes:
    reader, writer = await asyncio.open_connection(host, port)
    try:
        writer.write(payload)
        await writer.drain()
        return await asyncio.wait_for(reader.read(1024), timeout=3)
    finally:
        writer.close()


def test_a_request_reaches_a_loopback_ollama_through_another_address():
    async def go():
        seen: list[bytes] = []
        ollama, ollama_port = await fake_ollama(seen)
        relay = bridge.Relay(("127.0.0.1", ollama_port), AnyPeer())
        server = await bridge.serve("127.0.0.2", 0, relay)  # an address that is not the one Ollama listens on
        port = server.sockets[0].getsockname()[1]
        answer = await exchange("127.0.0.2", port)
        server.close()
        ollama.close()
        return answer, seen

    answer, seen = asyncio.run(go())
    assert answer.endswith(b"ok") and seen == [b"connect"]


def test_the_real_policy_closes_a_peer_at_once_and_never_reaches_ollama():
    async def go():
        seen: list[bytes] = []
        ollama, ollama_port = await fake_ollama(seen)
        policy = bridge.PeerPolicy(None, [], lambda: BRIDGES)  # the real rules: a loopback peer is not a container of a br-* network
        server = await bridge.serve("127.0.0.2", 0, bridge.Relay(("127.0.0.1", ollama_port), policy))
        port = server.sockets[0].getsockname()[1]
        reader, writer = await asyncio.open_connection("127.0.0.2", port)
        writer.write(b"GET /api/version HTTP/1.1\r\n\r\n")
        try:
            got = await asyncio.wait_for(reader.read(1024), timeout=3)
        except ConnectionResetError:  # closed with our request unread: the same "closed at once"
            got = b""
        writer.close()
        server.close()
        ollama.close()
        return got, seen

    got, seen = asyncio.run(go())
    assert got == b"" and seen == []


BRIDGES = [ipaddress.IPv4Network("172.18.0.0/16")]
DOCKER0 = [ipaddress.IPv4Network("172.17.0.0/16")]


@pytest.mark.parametrize(
    ("peer", "expected"),
    [
        ("172.18.0.5", True),  # a container of a user-defined (br-*) network: where agent-freeduet lives
        ("172.17.0.9", False),  # inside docker0's own subnet: where a member's computer runs
        ("192.168.1.50", False),  # the local network
        ("10.0.0.7", False),
        ("127.0.0.1", False),  # loopback is this computer, not a container
        ("8.8.8.8", False),
        ("::1", False),
        ("not an address", False),
        (None, False),
    ],
)
def test_who_may_connect_by_default(peer, expected):
    policy = bridge.PeerPolicy(None, DOCKER0, lambda: BRIDGES)
    assert policy.permits(peer) is expected


def test_a_bridge_made_after_the_start_is_seen_when_its_peer_arrives():
    found: list[ipaddress.IPv4Network] = []
    policy = bridge.PeerPolicy(None, DOCKER0, lambda: found)
    assert not policy.permits("172.20.0.3")
    found.append(ipaddress.IPv4Network("172.20.0.0/16"))  # compose creates its network after the bridge started
    assert policy.permits("172.20.0.3")


def test_a_bridge_subnet_inside_docker0s_is_still_refused():
    policy = bridge.PeerPolicy(None, DOCKER0, lambda: [ipaddress.IPv4Network("172.17.0.0/16")])
    assert not policy.permits("172.17.0.9")


def test_an_allowed_list_in_the_settings_narrows_it_further_and_never_widens_it():
    policy = bridge.PeerPolicy.from_environment(
        {"FREEDUET_OLLAMA_ALLOWED_PEERS": "172.18.1.0/24,192.168.1.0/24"}, DOCKER0, lambda: BRIDGES
    )
    assert policy.permits("172.18.1.2") and not policy.permits("172.18.2.2") and not policy.permits("192.168.1.50")


def test_the_real_interface_reader_does_not_fail_here():
    assert isinstance(bridge.user_bridges(), list)


def test_it_never_listens_on_all_interfaces_loopback_or_a_public_address():
    for text in ("0.0.0.0", "127.0.0.1", "8.8.8.8", "169.254.1.1", "224.0.0.1"):
        with pytest.raises(ValueError):
            bridge.check_bind(ipaddress.IPv4Address(text))
    bridge.check_bind(ipaddress.IPv4Address("172.17.0.1"))
    bridge.check_bind(ipaddress.IPv4Address("198.19.255.1"))


def test_the_target_is_loopback_and_not_one_of_freeduets_own_ports():
    assert bridge.parse_target("127.0.0.1:11434") == ("127.0.0.1", 11434)
    for bad in ("192.168.1.5:11434", "10.0.0.1:11434", "0.0.0.0:11434", "ollama:11434", "127.0.0.1", "127.0.0.1:0", "127.0.0.1:4230", "127.0.0.1:5432"):
        with pytest.raises(ValueError):
            bridge.parse_target(bad)


def test_the_refused_ports_are_the_ones_the_card_refuses():
    from freeduet import engine_panel

    assert bridge.REFUSED_TARGET_PORTS == engine_panel._REFUSED_LOCAL_PORTS


async def started(environ, discover):
    """Run the bridge for a moment; return (lines, task, stop)."""
    lines: list[str] = []
    stop = asyncio.Event()
    environ = {"FREEDUET_OLLAMA_ONE_COMPUTER_EACH": "true", **environ}
    task = asyncio.ensure_future(bridge.run(environ, stop, lines.append, discover))
    await asyncio.sleep(0.2)
    return lines, task, stop


@pytest.mark.parametrize(
    "environ",
    [{"FREEDUET_OLLAMA_TARGET": "192.168.1.5:11434"}, {"FREEDUET_OLLAMA_TARGET": "127.0.0.1:4230"}, {"FREEDUET_OLLAMA_BRIDGE_PORT": "80"}],
)
def test_a_wrong_setting_is_refused_with_one_line_and_the_process_stays_up(environ):
    async def go():
        lines, task, stop = await started(environ, lambda: (ipaddress.IPv4Address("172.17.0.1"), ipaddress.IPv4Network("172.17.0.0/16")))
        alive = not task.done()
        stop.set()
        return lines, alive, await task

    lines, alive, result = asyncio.run(go())
    assert len(lines) == 1 and "refused" in lines[0] and alive and result == "refused"


def test_with_the_shared_computer_service_it_idles_unless_the_switch_is_exactly_true():
    async def go(value):
        environ = {"FREEDUET_OLLAMA_ONE_COMPUTER_EACH": value} if value is not None else {}
        lines: list[str] = []
        stop = asyncio.Event()
        task = asyncio.ensure_future(
            bridge.run(environ, stop, lines.append, lambda: (ipaddress.IPv4Address("172.17.0.1"), ipaddress.IPv4Network("172.17.0.0/16")))
        )
        await asyncio.sleep(0.2)
        alive = not task.done()
        stop.set()
        return lines, alive, await task

    for value in ("false", "", "TRUE", None):
        lines, alive, result = asyncio.run(go(value))
        assert len(lines) == 1 and "agent-computer" in lines[0] and alive and result == "idle"


def test_with_no_docker_bridge_it_prints_one_line_and_idles():
    async def go():
        lines, task, stop = await started({}, lambda: None)
        alive = not task.done()
        stop.set()
        return lines, alive, await task

    lines, alive, result = asyncio.run(go())
    assert len(lines) == 1 and "idle" in lines[0] and alive and result == "idle"


def test_with_the_computers_on_the_compose_network_it_idles_and_serves_nobody():
    async def go():
        lines, task, stop = await started(
            {"FREEDUET_OLLAMA_COMPUTER_NETWORK": "openbot_default"},
            lambda: (ipaddress.IPv4Address("172.17.0.1"), ipaddress.IPv4Network("172.17.0.0/16")),
        )
        alive = not task.done()
        stop.set()
        return lines, alive, await task

    lines, alive, result = asyncio.run(go())
    assert len(lines) == 1 and "idle" in lines[0] and alive and result == "idle"


def test_a_port_already_taken_is_one_line_and_idle_not_an_exit(monkeypatch):
    monkeypatch.setattr(bridge, "check_bind", lambda address: None)  # the test listens on loopback; the real check is tested above

    async def go():
        taken = await asyncio.start_server(lambda r, w: None, "127.0.0.2", 0)
        port = taken.sockets[0].getsockname()[1]
        lines, task, stop = await started(
            {"FREEDUET_OLLAMA_BRIDGE_PORT": str(port)} if port >= 1024 else {},
            lambda: (ipaddress.IPv4Address("127.0.0.2"), ipaddress.IPv4Network("127.0.0.0/8")),
        )
        alive = not task.done()
        stop.set()
        result = await task
        taken.close()
        return lines, alive, result

    lines, alive, result = asyncio.run(go())
    assert len(lines) == 1 and "already taken" in lines[0] and alive and result == "idle"


def test_connections_are_capped_and_the_next_one_is_closed():
    async def go():
        seen: list[bytes] = []
        hold = asyncio.Event()
        ollama, ollama_port = await fake_ollama(seen, hold)
        relay = bridge.Relay(("127.0.0.1", ollama_port), AnyPeer(), max_connections=1)
        server = await bridge.serve("127.0.0.2", 0, relay)
        port = server.sockets[0].getsockname()[1]
        first_reader, first_writer = await asyncio.open_connection("127.0.0.2", port)
        await asyncio.sleep(0.2)
        second_reader, second_writer = await asyncio.open_connection("127.0.0.2", port)
        second = await asyncio.wait_for(second_reader.read(10), timeout=3)
        hold.set()
        for writer in (first_writer, second_writer):
            writer.close()
        server.close()
        ollama.close()
        return second, seen

    second, seen = asyncio.run(go())
    assert second == b"" and seen == [b"connect"]


def test_a_silent_connection_is_closed_after_the_idle_timeout():
    async def go():
        seen: list[bytes] = []
        hold = asyncio.Event()
        ollama, ollama_port = await fake_ollama(seen, hold)
        relay = bridge.Relay(("127.0.0.1", ollama_port), AnyPeer(), idle_timeout=0.2)
        server = await bridge.serve("127.0.0.2", 0, relay)
        port = server.sockets[0].getsockname()[1]
        reader, writer = await asyncio.open_connection("127.0.0.2", port)
        got = await asyncio.wait_for(reader.read(10), timeout=3)
        hold.set()
        writer.close()
        server.close()
        ollama.close()
        return got, relay.active

    got, active = asyncio.run(go())
    assert got == b"" and active == 0


def test_a_missing_interface_is_no_bridge():
    assert bridge.docker_bridge("no-such-if0") is None


# ── The routes: Ollama has no login, so only what FreeDuet calls gets through ─────────────────────────


async def through_bridge(requests: list[bytes], max_head=None):
    """Send raw requests on one connection through a bridge to a fake Ollama that records each request line. Returns (answers
    read, request lines the fake saw, refusals)."""
    seen: list[bytes] = []

    async def handle(reader, writer):
        try:
            while True:
                head = await reader.readuntil(b"\r\n\r\n")
                seen.append(head.split(b"\r\n")[0])
                length = 0
                for line in head.split(b"\r\n"):
                    if line.lower().startswith(b"content-length:"):
                        length = int(line.split(b":")[1])
                if length:
                    await reader.readexactly(length)
                writer.write(b"HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\nok")
                await writer.drain()
        except (asyncio.IncompleteReadError, ConnectionError):
            pass
        finally:
            writer.close()

    ollama = await asyncio.start_server(handle, "127.0.0.1", 0)
    relay = bridge.Relay(("127.0.0.1", ollama.sockets[0].getsockname()[1]), AnyPeer())
    server = await bridge.serve("127.0.0.2", 0, relay)
    reader, writer = await asyncio.open_connection("127.0.0.2", server.sockets[0].getsockname()[1])
    answers = b""
    for raw in requests:
        writer.write(raw)
        await writer.drain()
        await asyncio.sleep(0.15)
    try:
        answers = await asyncio.wait_for(reader.read(65536), timeout=1)
    except (asyncio.TimeoutError, ConnectionResetError):
        pass
    writer.close()
    server.close()
    ollama.close()
    return answers, seen, relay.refusals


def post(path: str, body: bytes = b"{}") -> bytes:
    return f"POST {path} HTTP/1.1\r\nHost: x\r\nContent-Length: {len(body)}\r\n\r\n".encode() + body


def test_every_route_freeduet_uses_is_relayed_with_its_body_and_query():
    requests = [
        b"GET /api/version HTTP/1.1\r\nHost: x\r\n\r\n",
        b"GET /v1/models?x=1 HTTP/1.1\r\nHost: x\r\n\r\n",
        post("/api/show", b'{"model":"m"}'),
        post("/v1/messages"),
        post("/v1/chat/completions"),
    ]
    answers, seen, refusals = asyncio.run(through_bridge(requests))
    assert answers.count(b"200 OK") == 5 and len(seen) == 5 and refusals == {}


@pytest.mark.parametrize("path", ["/api/delete", "/api/pull", "/api/create", "/api/copy", "/api/push", "/api/blobs/sha256:ab", "/api/tags/", "//api/delete", "/api/%64elete"])
def test_a_route_freeduet_does_not_use_gets_403_and_ollama_sees_nothing(path):
    answers, seen, refusals = asyncio.run(through_bridge([post(path)]))
    assert answers.startswith(b"HTTP/1.1 403") and seen == [] and refusals == {"route": 1}


def test_a_method_that_does_not_match_its_route_is_refused():
    answers, seen, _ = asyncio.run(through_bridge([b"DELETE /api/chat HTTP/1.1\r\nHost: x\r\nContent-Length: 0\r\n\r\n"]))
    assert answers.startswith(b"HTTP/1.1 403") and seen == []


def test_a_chunked_request_is_refused():
    raw = b"POST /api/chat HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n2\r\n{}\r\n0\r\n\r\n"
    answers, seen, refusals = asyncio.run(through_bridge([raw]))
    assert answers.startswith(b"HTTP/1.1 403") and seen == [] and refusals == {"transfer_encoding": 1}


def test_a_body_with_no_valid_length_is_refused_with_411():
    for raw in (b"POST /api/chat HTTP/1.1\r\nHost: x\r\n\r\n", b"POST /api/chat HTTP/1.1\r\nContent-Length: -1\r\n\r\n", b"POST /api/chat HTTP/1.1\r\nContent-Length: 1x\r\n\r\n"):
        answers, seen, _ = asyncio.run(through_bridge([raw]))
        assert answers.startswith(b"HTTP/1.1 411") and seen == []


def test_the_second_request_on_a_keep_alive_connection_is_checked_too():
    answers, seen, refusals = asyncio.run(through_bridge([post("/api/chat"), post("/api/delete")]))
    assert b"200 OK" in answers and b"403" in answers and seen == [b"POST /api/chat HTTP/1.1"] and refusals == {"route": 1}


def test_an_oversized_head_is_refused():
    raw = b"GET /api/version HTTP/1.1\r\nX-Fill: " + b"a" * (70 * 1024) + b"\r\n\r\n"
    answers, seen, refusals = asyncio.run(through_bridge([raw]))
    assert answers.startswith(b"HTTP/1.1 403") and seen == [] and refusals == {"head_too_large": 1}


# ── Request smuggling through a bare line feed ────────────────────────────────────────────────────────

SMUGGLE = b"POST /api/chat HTTP/1.1\r\nHost: a\r\nX: a\nTransfer-Encoding: chunked\r\nContent-Length: 60\r\n\r\n"


def test_a_bare_lf_that_hides_a_transfer_encoding_is_refused_and_ollama_gets_no_byte():
    answers, seen, refusals = asyncio.run(through_bridge([SMUGGLE + b"0\r\n\r\nPOST /api/delete HTTP/1.1\r\n\r\n"]))
    assert answers.startswith(b"HTTP/1.1 403") and seen == [] and refusals == {"bad_request": 1}


@pytest.mark.parametrize(
    "raw",
    [
        b"POST /api/chat\nX HTTP/1.1\r\nContent-Length: 0\r\n\r\n",  # a bare LF in the request line
        b"POST /api/chat HTTP/1.1\r\nHost: a\rX: b\r\nContent-Length: 0\r\n\r\n",  # a bare CR
        b"POST /api/chat HTTP/1.1\r\nHost: a\x00b\r\nContent-Length: 0\r\n\r\n",  # a NUL byte
        b"POST /api/chat HTTP/1.1\r\nX: a\x0bb\r\nContent-Length: 0\r\n\r\n",  # another control byte
        b"POST /api/chat HTTP/1.1\r\nX: Transfer-Encoding: chunked\r\nContent-Length: 0\r\n\r\n",  # the second line of defence
        b"POST /api/chat HTTP/1.1\r\nX: content-length: 5\r\nContent-Length: 0\r\n\r\n",
    ],
)
def test_a_head_with_a_bare_line_end_or_control_byte_is_refused(raw):
    answers, seen, _ = asyncio.run(through_bridge([raw]))
    assert answers.startswith(b"HTTP/1.1 403") and seen == []


def test_a_normal_head_with_a_tab_inside_a_header_value_still_passes():
    raw = b"POST /api/chat HTTP/1.1\r\nHost: a\r\nX-Note: one\ttwo\r\nContent-Length: 2\r\n\r\n{}"
    answers, seen, refusals = asyncio.run(through_bridge([raw]))
    assert b"200 OK" in answers and seen == [b"POST /api/chat HTTP/1.1"] and refusals == {}


GO_READER = """package main

import (
\t"bufio"
\t"fmt"
\t"io"
\t"net/http"
\t"os"
)

func main() {
\traw, _ := io.ReadAll(os.Stdin)
\treq, err := http.ReadRequest(bufio.NewReader(bytes_reader(raw)))
\tif err != nil {
\t\tfmt.Println("error")
\t\treturn
\t}
\tfmt.Println(len(req.TransferEncoding), req.ContentLength)
}
"""


@pytest.mark.skipif(shutil.which("go") is None, reason="Go is not installed")
def test_go_reads_the_hostile_head_as_a_chunked_request_which_is_why_it_is_refused(tmp_path):
    """Shows the reason for the refusal: Go's http.ReadRequest (what Ollama uses) takes the bare LF as a line end, so it sees
    Transfer-Encoding: chunked where the relay saw one header line and a Content-Length of 60."""
    source = GO_READER.replace("bytes_reader(raw)", "bytes.NewReader(raw)").replace('"bufio"', '"bufio"\n\t"bytes"')
    (tmp_path / "main.go").write_text(source)
    (tmp_path / "go.mod").write_text("module probe\n\ngo 1.21\n")
    run = subprocess.run(
        ["go", "run", "."], cwd=tmp_path, input=SMUGGLE, capture_output=True, timeout=120,
        env={**os.environ, "GOFLAGS": "-mod=mod", "GOPROXY": "off", "GOCACHE": str(tmp_path / "cache")},
    )
    assert run.returncode == 0, run.stderr
    assert run.stdout.split() == [b"1", b"-1"]  # one Transfer-Encoding, no Content-Length: a chunked body follows
    with pytest.raises(bridge.Refusal):
        bridge.check_head(SMUGGLE)


# ── D390: a loopback Ollama answers 403 to a Host that is not a loopback name ─────────────────────


async def host_checking_ollama(seen_hosts: list[str]):
    """Like Ollama's allowed-hosts check: 403 unless Host is a loopback name or address."""

    async def handle(reader, writer):
        try:
            while True:
                head = await reader.readuntil(b"\r\n\r\n")
                hosts = [l.split(b":", 1)[1].strip().decode() for l in head.split(b"\r\n") if l.lower().startswith(b"host:")]
                seen_hosts.append(",".join(hosts))
                name = hosts[0].rsplit(":", 1)[0] if hosts else ""
                ok = name in ("localhost", "127.0.0.1", "[::1]", "")
                writer.write(b"HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\nok" if ok else b"HTTP/1.1 403 Forbidden\r\ncontent-length: 0\r\n\r\n")
                await writer.drain()
        except (asyncio.IncompleteReadError, ConnectionError):
            pass
        finally:
            writer.close()

    return await asyncio.start_server(handle, "127.0.0.1", 0)


def test_the_client_host_is_replaced_by_the_loopback_target_so_a_host_checking_ollama_answers_200():
    async def go():
        hosts: list[str] = []
        ollama = await host_checking_ollama(hosts)
        port = ollama.sockets[0].getsockname()[1]
        server = await bridge.serve("127.0.0.2", 0, bridge.Relay(("127.0.0.1", port), AnyPeer()))
        raw = b"GET /api/version HTTP/1.1\r\nHost: 198.19.255.1:11435\r\nAccept: */*\r\n\r\n"
        answer = await exchange("127.0.0.2", server.sockets[0].getsockname()[1], raw)
        server.close()
        ollama.close()
        return answer, hosts

    answer, hosts = asyncio.run(go())
    assert answer.startswith(b"HTTP/1.1 200") and hosts[0].startswith("127.0.0.1:")


def test_a_request_without_a_host_gets_the_target_host_and_other_headers_stay():
    head = b"POST /api/chat HTTP/1.1\r\nContent-Length: 2\r\nX-A: b\r\n\r\n"
    out = bridge.with_target_host(head, ("127.0.0.1", 11434))
    assert out == b"POST /api/chat HTTP/1.1\r\nHost: 127.0.0.1:11434\r\nContent-Length: 2\r\nX-A: b\r\n\r\n"
    assert bridge.with_target_host(b"GET /api/tags HTTP/1.1\r\nhost: x\r\n\r\n", ("::1", 11434)).count(b"ost:") == 1


def test_two_host_headers_are_refused_and_ollama_sees_nothing():
    raw = b"GET /api/version HTTP/1.1\r\nHost: a\r\nHost: localhost\r\n\r\n"
    answers, seen, refusals = asyncio.run(through_bridge([raw]))
    assert answers.startswith(b"HTTP/1.1 403") and seen == [] and refusals == {"bad_request": 1}
