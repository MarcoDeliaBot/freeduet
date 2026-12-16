#!/usr/bin/env python3
"""A bridge from the Docker host's bridge address to an Ollama that listens on this computer's loopback only (D377).

THE PROBLEM. Ollama's default is to listen on 127.0.0.1:11434. A container's `host.docker.internal` (compose: `host-gateway`)
is the address of the Docker bridge (`docker0`), where nothing listens, so agent-freeduet cannot reach an Ollama that the person
installed and left on its defaults. Telling the person to set `OLLAMA_HOST=0.0.0.0` would put Ollama on the whole local network.

WHAT THIS DOES. It listens on the IPv4 address of `docker0` only, on port 11435, and copies bytes both ways to 127.0.0.1:11434.
It runs in the compose service `ollama-bridge` (network_mode: host, read-only, no capabilities). Python standard library only.

WHAT IT NEVER DOES
- It never listens on 0.0.0.0, on loopback, or on any address that is not the address of `docker0`. It reads that address from
  the interface; nothing in its settings can name another one.
- It never relays to anything but a loopback address, and never to a port of FreeDuet's own services.
- It never reads, parses or logs what it copies. It prints a few fixed lines when it starts, and nothing per connection.
- It never serves a member's computer. The browser and the shell of a member's computer run in containers on the default
  bridge (the subnet of `docker0` itself) when COMPUTER_NETWORK is empty: a peer in that subnet is closed at once, before any
  connection to Ollama is made. When COMPUTER_NETWORK names the compose network, the computers would share a subnet with
  agent-freeduet and could not be told apart, so the bridge stays idle instead.

WHEN THERE IS NOTHING TO DO. No `docker0` with an IPv4 address (a machine where `host.docker.internal` already reaches the host),
or the port already taken (a relay the person made by hand): it prints one line and stays idle (it does not exit, so the
container never restarts in a loop).

Settings (environment): FREEDUET_OLLAMA_BRIDGE_PORT (11435), FREEDUET_OLLAMA_TARGET (127.0.0.1:11434),
FREEDUET_OLLAMA_ALLOWED_PEERS (comma-separated networks that may connect; default: any private address outside docker0's own
subnet), FREEDUET_OLLAMA_COMPUTER_NETWORK (the value of COMPUTER_NETWORK).
"""

from __future__ import annotations

import asyncio
import errno
import ipaddress
import os
import signal
import socket
import struct
import sys
import time
from collections.abc import Callable, Mapping

try:  # Linux only; elsewhere there is no `docker0` to find
    import fcntl
except ImportError:  # pragma: no cover
    fcntl = None  # type: ignore[assignment]

DEFAULT_PORT = 11435
DEFAULT_TARGET = "127.0.0.1:11434"
#: FreeDuet's own ports: the same set as `_REFUSED_LOCAL_PORTS` in agent-freeduet/freeduet/engine_panel.py (a test keeps them equal).
REFUSED_TARGET_PORTS = frozenset({2375, 2376, 3001, 3010, 3101, 3110, 4230, 4231, 4300, 4500, 5432})
MAX_CONNECTIONS = 32
IDLE_TIMEOUT_S = 900.0  # no byte in either direction: a model may think a long while before it answers
CONNECT_TIMEOUT_S = 5.0
CHUNK = 65536
INTERFACE = "docker0"
_SIOCGIFADDR = 0x8915
_SIOCGIFNETMASK = 0x891B


def parse_target(text: str) -> tuple[str, int]:
    """`host:port` where host is a loopback address literal and port is not one of FreeDuet's own. ValueError otherwise."""
    host, sep, port_text = text.strip().rpartition(":")
    host = host.strip("[]")
    if not sep or not port_text.isdigit() or not 0 < int(port_text) < 65536:
        raise ValueError("the target must be host:port")
    try:
        address = ipaddress.ip_address(host)
    except ValueError as error:
        raise ValueError("the target must be a loopback address") from error
    if not address.is_loopback:
        raise ValueError("the target must be a loopback address")
    port = int(port_text)
    if port in REFUSED_TARGET_PORTS:
        raise ValueError("the target port is one of FreeDuet's own")
    return str(address), port


def parse_port(text: str) -> int:
    if not text.strip().isdigit() or not 1024 <= int(text) < 65536:
        raise ValueError("the bridge port must be a number from 1024 to 65535")
    return int(text)


def docker_bridge(interface: str = INTERFACE) -> tuple[ipaddress.IPv4Address, ipaddress.IPv4Network] | None:
    """The IPv4 address and subnet of the Docker bridge, or None when there is none."""
    if fcntl is None:
        return None
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            request = struct.pack("256s", interface.encode()[:15])
            address = socket.inet_ntoa(fcntl.ioctl(probe.fileno(), _SIOCGIFADDR, request)[20:24])
            mask = socket.inet_ntoa(fcntl.ioctl(probe.fileno(), _SIOCGIFNETMASK, request)[20:24])
        found = ipaddress.IPv4Address(address)
        return found, ipaddress.IPv4Network(f"{address}/{mask}", strict=False)
    except (OSError, ValueError):
        return None


def check_bind(address: ipaddress.IPv4Address) -> None:
    """The bridge listens only on a private, non-loopback address. ValueError otherwise (never 0.0.0.0, never loopback)."""
    if address.is_unspecified or address.is_loopback or address.is_link_local or address.is_multicast or not address.is_private:
        raise ValueError("the bridge address is not a Docker bridge address")


class PeerPolicy:
    """Who may connect. With `allowed`, only those networks. Without, any private address that is not loopback and not inside
    `blocked` (docker0's own subnet, where a member's computer runs when it is not on the compose network)."""

    def __init__(self, allowed: list[ipaddress.IPv4Network] | None, blocked: list[ipaddress.IPv4Network]):
        self.allowed = allowed
        self.blocked = blocked

    @classmethod
    def from_environment(cls, environ: Mapping[str, str], blocked: list[ipaddress.IPv4Network]) -> PeerPolicy:
        text = (environ.get("FREEDUET_OLLAMA_ALLOWED_PEERS") or "").strip()
        allowed = [ipaddress.IPv4Network(part.strip(), strict=False) for part in text.split(",") if part.strip()] if text else None
        return cls(allowed, blocked)

    def permits(self, peer: str | None) -> bool:
        try:
            address = ipaddress.ip_address(peer or "")
        except ValueError:
            return False
        if isinstance(address, ipaddress.IPv6Address):
            address = address.ipv4_mapped  # type: ignore[assignment]
        if not isinstance(address, ipaddress.IPv4Address) or address.is_loopback or address.is_unspecified:
            return False
        if any(address in net for net in self.blocked):
            return False
        if self.allowed is not None:
            return any(address in net for net in self.allowed)
        return address.is_private


class Relay:
    def __init__(
        self,
        target: tuple[str, int],
        policy: PeerPolicy,
        max_connections: int = MAX_CONNECTIONS,
        idle_timeout: float = IDLE_TIMEOUT_S,
        connect_timeout: float = CONNECT_TIMEOUT_S,
    ):
        self.target = target
        self.policy = policy
        self.max_connections = max_connections
        self.idle_timeout = idle_timeout
        self.connect_timeout = connect_timeout
        self.active = 0

    async def handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        peer = writer.get_extra_info("peername")
        upstream: asyncio.StreamWriter | None = None
        counted = False
        try:
            # Judged before anything else, and before a connection to Ollama exists.
            if not peer or not self.policy.permits(peer[0]) or self.active >= self.max_connections:
                return
            self.active += 1
            counted = True
            try:
                up_reader, upstream = await asyncio.wait_for(
                    asyncio.open_connection(*self.target), timeout=self.connect_timeout
                )
            except (OSError, asyncio.TimeoutError):
                return
            last = [time.monotonic()]
            await asyncio.gather(
                self._pump(reader, upstream, last), self._pump(up_reader, writer, last), return_exceptions=True
            )
        except Exception:  # noqa: BLE001 - one connection never takes the bridge down, and nothing is logged
            pass
        finally:
            if counted:
                self.active -= 1
            for stream in (writer, upstream):
                if stream is not None:
                    try:
                        stream.close()
                    except Exception:  # noqa: BLE001
                        pass

    async def _pump(self, source: asyncio.StreamReader, sink: asyncio.StreamWriter, last: list[float]) -> None:
        while True:
            try:
                data = await asyncio.wait_for(source.read(CHUNK), timeout=self.idle_timeout)
            except asyncio.TimeoutError:
                if time.monotonic() - last[0] < self.idle_timeout:
                    continue  # the other direction moved: the connection is not idle
                raise
            if not data:
                if sink.can_write_eof():
                    sink.write_eof()
                return
            last[0] = time.monotonic()
            sink.write(data)
            await sink.drain()


async def serve(bind: str, port: int, relay: Relay) -> asyncio.AbstractServer:
    """Start listening. The caller has already judged `bind` (`check_bind`)."""
    return await asyncio.start_server(relay.handle, host=bind, port=port)


async def run(
    environ: Mapping[str, str],
    stop: asyncio.Event,
    say: Callable[[str], None] = print,
    discover: Callable[[], tuple[ipaddress.IPv4Address, ipaddress.IPv4Network] | None] = docker_bridge,
) -> str:
    """Returns how it ended: 'refused' (bad settings, idle until `stop`), 'idle' (nothing to do, until `stop`) or 'served' (until `stop`)."""

    async def idle(reason: str) -> str:
        say(f"ollama-bridge: idle, {reason}")
        await stop.wait()
        return "idle"

    async def refuse(error: ValueError) -> str:
        # Idle rather than exit: a container that exits on a wrong setting would restart in a loop.
        say(f"ollama-bridge: refused to start, {error}")
        await stop.wait()
        return "refused"

    try:
        port = parse_port(environ.get("FREEDUET_OLLAMA_BRIDGE_PORT") or str(DEFAULT_PORT))
        target = parse_target(environ.get("FREEDUET_OLLAMA_TARGET") or DEFAULT_TARGET)
    except ValueError as error:
        return await refuse(error)
    if (environ.get("FREEDUET_OLLAMA_COMPUTER_NETWORK") or "").strip():
        return await idle("the members' computers share the compose network, so they could not be told from agent-freeduet")
    found = discover()
    if found is None:
        return await idle(f"no IPv4 address on {INTERFACE} (host.docker.internal already reaches this computer)")
    address, subnet = found
    try:
        check_bind(address)
        policy = PeerPolicy.from_environment(environ, [subnet])
    except ValueError as error:
        return await refuse(error)
    try:
        server = await serve(str(address), port, Relay(target, policy))
    except OSError as error:
        reason = "the port is already taken" if error.errno == errno.EADDRINUSE else "the address cannot be listened on"
        return await idle(f"{reason} ({address}:{port})")
    say(f"ollama-bridge: {address}:{port} -> {target[0]}:{target[1]}")
    async with server:
        await stop.wait()
    return "served"


def main() -> int:
    async def go() -> str:
        stop = asyncio.Event()
        loop = asyncio.get_running_loop()
        for name in (signal.SIGTERM, signal.SIGINT):  # as PID 1 of a container, the default would ignore SIGTERM
            loop.add_signal_handler(name, stop.set)
        return await run(os.environ, stop)

    asyncio.run(go())
    return 0


if __name__ == "__main__":
    sys.exit(main())
