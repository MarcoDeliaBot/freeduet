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
- It sends `Host: <target>` on every request, in place of the client's Host (D390): a loopback Ollama answers 403 to a Host that is
  not a loopback or local name. A request with two Host headers is refused.
- It never parses or logs a request body or an answer; it parses request heads only, to check them and set Host. It prints a few fixed
  lines when it starts, and nothing per connection.
- It never serves a member's computer. A peer is accepted only from the subnet of a Docker user-defined bridge (`br-*`, where
  compose puts agent-freeduet), never from `docker0`'s own subnet (where a member's computer runs when COMPUTER_NETWORK is
  empty) and never from the local network. The check is made when each connection arrives, before any connection to Ollama.
  When COMPUTER_NETWORK names the compose network, or the computers are the shared `agent-computer` service of the compose
  network (OPENBOT_ONE_COMPUTER_EACH is not "true"), they could not be told from agent-freeduet, so the bridge stays idle.
- It never lets a request through that FreeDuet does not make. Ollama has no login, so each request head is read and only the
  routes in ALLOWED_ROUTES pass; anything else (delete, pull, create, copy, push, blobs...) gets a 403 and the connection ends.

WHEN THERE IS NOTHING TO DO. No `docker0` with an IPv4 address (a machine where `host.docker.internal` already reaches the host),
or the port already taken (a relay the person made by hand): it prints one line and stays idle (it does not exit, so the
container never restarts in a loop).

Settings (environment): FREEDUET_OLLAMA_BRIDGE_PORT (11435), FREEDUET_OLLAMA_TARGET (127.0.0.1:11434),
FREEDUET_OLLAMA_ALLOWED_PEERS (comma-separated networks that may connect, narrowing the br-* subnets further), FREEDUET_OLLAMA_COMPUTER_NETWORK (the value of COMPUTER_NETWORK), FREEDUET_OLLAMA_ONE_COMPUTER_EACH (the value of
OPENBOT_ONE_COMPUTER_EACH: anything but exactly "true" keeps the bridge idle).
"""

from __future__ import annotations

import asyncio
import errno
import ipaddress
import os
import re
import signal
import socket
import struct
import sys
import time
from collections.abc import Awaitable, Callable, Mapping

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
MAX_HEAD = 64 * 1024
#: The routes FreeDuet itself uses on Ollama: the probe (`GET /api/version`), the model list (`GET /v1/models`, `GET /api/tags`), the
#: context size (`POST /api/show`), the card's test (`POST /v1/chat/completions`), the members' and helpers' Anthropic-format calls
#: (`POST /v1/messages`), and Ollama's own chat and generate routes.
ALLOWED_ROUTES = frozenset(
    {
        ("GET", "/api/version"),
        ("GET", "/api/tags"),
        ("POST", "/api/show"),
        ("POST", "/api/chat"),
        ("POST", "/api/generate"),
        ("GET", "/v1/models"),
        ("POST", "/v1/messages"),
        ("POST", "/v1/chat/completions"),
        ("POST", "/v1/completions"),
    }
)
_BODY_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})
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


def user_bridges() -> list[ipaddress.IPv4Network]:
    """The IPv4 subnets of the local Docker user-defined bridges (interfaces named `br-*`). Read at each call: compose creates
    its network after this process starts."""
    try:
        names = [name for _index, name in socket.if_nameindex() if name.startswith("br-")]
    except OSError:
        return []
    found = []
    for name in names:
        info = docker_bridge(name)
        if info is not None:
            found.append(info[1])
    return found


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
    """Who may connect: a peer inside the subnet of a Docker user-defined bridge (`bridges()`, read at each connection), never one
    inside `blocked` (docker0's own subnet, where a member's computer runs), never loopback, never the local network. `allowed`,
    when given, narrows that further."""

    def __init__(
        self,
        allowed: list[ipaddress.IPv4Network] | None,
        blocked: list[ipaddress.IPv4Network],
        bridges: Callable[[], list[ipaddress.IPv4Network]] = user_bridges,
    ):
        self.allowed = allowed
        self.blocked = blocked
        self.bridges = bridges

    @classmethod
    def from_environment(
        cls,
        environ: Mapping[str, str],
        blocked: list[ipaddress.IPv4Network],
        bridges: Callable[[], list[ipaddress.IPv4Network]] = user_bridges,
    ) -> PeerPolicy:
        text = (environ.get("FREEDUET_OLLAMA_ALLOWED_PEERS") or "").strip()
        allowed = [ipaddress.IPv4Network(part.strip(), strict=False) for part in text.split(",") if part.strip()] if text else None
        return cls(allowed, blocked, bridges)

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
        if self.allowed is not None and not any(address in net for net in self.allowed):
            return False
        return any(address in net for net in self.bridges())


class Refusal(Exception):
    def __init__(self, reason: str, status: int = 403):
        super().__init__(reason)
        self.reason = reason
        self.status = status


def check_head(head: bytes) -> tuple[int, str]:
    """Judge one request head (the bytes up to and with the blank line). Returns (body length, method) or raises Refusal. Only the
    method and the path without its query are looked at; nothing is kept."""
    body = head[:-4]
    # A bare LF or CR is a line end for some servers (Go's net/http takes a bare LF), so a header the relay does not see could be
    # one Ollama sees (request smuggling): refuse them, and every other control byte except a tab inside a header value.
    if re.search(rb"(?<!\r)\n|\r(?!\n)", body) or re.search(rb"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", body):
        raise Refusal("bad_request")
    lines = body.split(b"\r\n")
    if b"\t" in lines[0]:
        raise Refusal("bad_request")
    parts = lines[0].split(b" ")
    if len(parts) != 3 or not parts[2].startswith(b"HTTP/1."):
        raise Refusal("bad_request")
    try:
        method, target = parts[0].decode("ascii"), parts[1].decode("ascii")
    except UnicodeDecodeError as error:
        raise Refusal("bad_request") from error
    headers: dict[str, str] = {}
    for line in lines[1:]:
        name, sep, value = line.partition(b":")
        if not sep or not name or name != name.strip() or line[:1] in (b" ", b"\t"):
            raise Refusal("bad_request")
        key = name.decode("latin-1").lower()
        if key in headers and key in ("content-length", "transfer-encoding", "host"):
            raise Refusal("bad_request")
        text = value.decode("latin-1").strip()
        if "transfer-encoding" in text.lower() or "content-length" in text.lower():
            raise Refusal("bad_request")
        headers[key] = text
    if "transfer-encoding" in headers:
        raise Refusal("transfer_encoding")
    if "upgrade" in headers:
        raise Refusal("upgrade")
    if not target.startswith("/"):
        raise Refusal("bad_request")
    if (method, target.split("?", 1)[0]) not in ALLOWED_ROUTES:
        raise Refusal("route")
    length = headers.get("content-length")
    if length is None:
        if method in _BODY_METHODS:
            raise Refusal("content_length", 411)
        return 0, method
    if not length.isascii() or not length.isdigit() or len(length) > 12:
        raise Refusal("content_length", 411)
    return int(length), method


def with_target_host(head: bytes, target: tuple[str, int]) -> bytes:
    """D390. The head with its Host header replaced by the loopback target the bridge connects to. Ollama on a loopback address
    answers 403 to a Host that is not a loopback or local name (its allowed-hosts check against DNS rebinding), and the client's
    Host is the Docker bridge address. `check_head` has already passed this head: one Host header at most, no bare CR or LF."""
    host, port = target
    shown = f"[{host}]" if ":" in host else host
    lines = head[:-4].split(b"\r\n")
    kept = [line for line in lines[1:] if line.partition(b":")[0].lower() != b"host"]
    return b"\r\n".join([lines[0], f"Host: {shown}:{port}".encode("ascii"), *kept]) + b"\r\n\r\n"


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
        self.refusals: dict[str, int] = {}  # by reason; never a path

    async def handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        peer = writer.get_extra_info("peername")
        upstream: asyncio.StreamWriter | None = None
        counted = False
        tasks: list[asyncio.Future] = []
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
            req = asyncio.ensure_future(self._requests(reader, upstream, last))
            resp = asyncio.ensure_future(self._pump(up_reader, writer, last))
            tasks = [req, resp]
            await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            if req.done() and not resp.done():
                failure = req.exception()
                if failure is None:
                    await asyncio.wait([resp])  # the client is done sending: let the answer finish
                else:
                    resp.cancel()
                    if isinstance(failure, Refusal):
                        self.refusals[failure.reason] = self.refusals.get(failure.reason, 0) + 1
                        words = {403: "Forbidden", 411: "Length Required"}[failure.status]
                        writer.write(f"HTTP/1.1 {failure.status} {words}\r\ncontent-length: 0\r\nconnection: close\r\n\r\n".encode())
                        await writer.drain()
            else:
                req.cancel()
        except Exception:  # noqa: BLE001 - one connection never takes the bridge down, and nothing is logged
            pass
        finally:
            for task in tasks:
                task.cancel()
            if tasks:
                await asyncio.gather(*tasks, return_exceptions=True)
            if counted:
                self.active -= 1
            for stream in (writer, upstream):
                if stream is not None:
                    try:
                        stream.close()
                    except Exception:  # noqa: BLE001
                        pass

    async def _idle_read(self, call: Callable[[], Awaitable[bytes]], last: list[float]) -> bytes:
        while True:
            try:
                return await asyncio.wait_for(call(), timeout=self.idle_timeout)
            except asyncio.TimeoutError:
                if time.monotonic() - last[0] < self.idle_timeout:
                    continue  # the other direction moved: the connection is not idle
                raise

    async def _requests(self, source: asyncio.StreamReader, sink: asyncio.StreamWriter, last: list[float]) -> None:
        """Client to Ollama, one request at a time: the head is judged, then forwarded with its body (by Content-Length); then the
        next head is read, so a keep-alive connection is checked on every request."""
        while True:
            try:
                head = await self._idle_read(lambda: source.readuntil(b"\r\n\r\n"), last)
            except asyncio.LimitOverrunError as error:
                raise Refusal("head_too_large") from error
            except asyncio.IncompleteReadError as error:
                if error.partial:
                    raise Refusal("bad_request") from error
                if sink.can_write_eof():
                    sink.write_eof()
                return
            if len(head) > MAX_HEAD:
                raise Refusal("head_too_large")
            length, _method = check_head(head)
            last[0] = time.monotonic()
            sink.write(with_target_host(head, self.target))
            while length > 0:
                data = await self._idle_read(lambda: source.read(min(length, CHUNK)), last)
                if not data:
                    return
                length -= len(data)
                last[0] = time.monotonic()
                sink.write(data)
                await sink.drain()
            await sink.drain()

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
    return await asyncio.start_server(relay.handle, host=bind, port=port, limit=MAX_HEAD)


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
    if (environ.get("FREEDUET_OLLAMA_ONE_COMPUTER_EACH") or "") != "true":
        return await idle("the members' computers are the shared agent-computer service, which could not be told from agent-freeduet")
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
