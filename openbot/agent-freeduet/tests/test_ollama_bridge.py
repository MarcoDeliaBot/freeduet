"""D377. The bridge from the Docker host's bridge address to a loopback-only Ollama (openbot/scripts/ollama-bridge.py).

Nothing here reaches a real network: the fake Ollama and the bridge listen on 127.0.0.x of this machine, on ports the system picks.
The real bridge refuses a loopback listening address and a loopback peer, so a test that needs a relay to work builds one with a
policy that permits every peer, and the refusals are tested on the real policy.
"""

from __future__ import annotations

import asyncio
import importlib.util
import ipaddress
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
        policy = bridge.PeerPolicy(None, [])  # the real rules: a loopback peer is not a container of the compose network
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


@pytest.mark.parametrize(
    ("peer", "expected"),
    [
        ("172.18.0.5", True),  # a container of the compose network
        ("198.19.0.4", True),
        ("127.0.0.1", False),  # loopback is this computer, not a container
        ("172.17.0.9", False),  # inside docker0's own subnet: where a member's computer runs
        ("8.8.8.8", False),
        ("::1", False),
        ("not an address", False),
        (None, False),
    ],
)
def test_who_may_connect_by_default(peer, expected):
    policy = bridge.PeerPolicy(None, [ipaddress.IPv4Network("172.17.0.0/16")])
    assert policy.permits(peer) is expected


def test_an_allowed_list_in_the_settings_narrows_it_to_those_networks():
    policy = bridge.PeerPolicy.from_environment(
        {"FREEDUET_OLLAMA_ALLOWED_PEERS": "172.20.0.0/16"}, [ipaddress.IPv4Network("172.17.0.0/16")]
    )
    assert policy.permits("172.20.1.2") and not policy.permits("172.18.0.5") and not policy.permits("172.17.0.2")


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
