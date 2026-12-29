/**
 * A port for a server that a test starts a moment later (D466).
 *
 * Asking the kernel for port 0, closing it and then listening on the number leaves a gap, and the number comes from the range the
 * kernel also hands to every other `listen(0)` and outgoing connection, so another process can take it in between (`EADDRINUSE`,
 * seen in CI). The computer reads its port from `PORT` when it loads, and an import that failed cannot be retried, so the port is
 * chosen outside that range instead: the kernel never gives such a port to anybody who did not ask for that number.
 */
import { readFileSync } from "node:fs";

/** The lowest number chosen: above the ports this repository's services use. */
const LOWEST = 20_000;
const handedOut = new Set<number>();

/** The range the kernel picks from. Where it cannot be read (not Linux) Linux's default is assumed, which also covers 49152 up. */
export function ephemeralRange(): [number, number] {
  try {
    const [first, last] = readFileSync(
      "/proc/sys/net/ipv4/ip_local_port_range",
      "utf8",
    )
      .trim()
      .split(/\s+/)
      .map(Number);
    if (first && last) return [first, last];
  } catch {}
  return [32_768, 65_535];
}

function randomPort(): number {
  const [first, last] = ephemeralRange();
  // Below the range, or above it on a machine whose range starts too low to leave room.
  const [from, to] =
    first - LOWEST >= 1000 ? [LOWEST, first - 1] : [last + 1, 65_535];
  if (to < from)
    throw new Error(`No port outside the range ${first}-${last} for a test.`);
  return from + Math.floor(Math.random() * (to - from + 1));
}

/** Whether nothing listens there: on every interface, as the computer listens in a test, and on loopback alone. */
function isFree(port: number): boolean {
  for (const hostname of [undefined, "127.0.0.1"]) {
    try {
      Bun.serve({ port, hostname, fetch: () => new Response() }).stop(true);
    } catch {
      return false;
    }
  }
  return true;
}

export async function freePort(
  excluded: ReadonlySet<number> = new Set(),
  candidate: () => number = randomPort,
): Promise<number> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const port = candidate();
    if (excluded.has(port) || handedOut.has(port) || !isFree(port)) continue;
    handedOut.add(port);
    return port;
  }
  throw new Error("No free port for a test after 100 tries.");
}
