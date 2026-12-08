import { mkdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { authorised } from "./authorisation";
import { MIN_DERIVATION_KEY_LENGTH } from "./computer-token";
import { allowedHostsFrom, createHostGuard } from "./host-guard";
import { listenPort } from "./listen-port";
import { NAMESPACE } from "./names";
import {
  COMPUTER_IDLE_STOP_MS,
  createNativeComputers,
  IDLE_SWEEP_MS,
  NativeComputerError,
  type Spawner,
} from "./native-computers";
import { createWindowsJob, type TreeJob } from "./native-job";

/**
 * The supervisor for a PC with no Docker (D310): the members' browser-only computers, started on demand by
 * the Windows launcher as one more recorded process.
 *
 * It answers on loopback only, with the same verbs and the same secret (`SUPERVISOR_TOKEN`) as the container
 * supervisor, so the server's `COMPUTER_SUPERVISOR_URL` points at it with no other change. It holds no Docker
 * socket and no credential beyond the secret every computer's token is made from, which goes into no computer
 * (native-computers.ts builds each computer's environment from an allowlist).
 *
 * It starts only on Windows, where it can put each computer in a job object. `FREEDUET_NATIVE_ANY_OS=1`
 * allows another system for the tests and for development, with no job object (a stand-in that ends the
 * process by its id).
 */

const onWindows = process.platform === "win32";
if (!onWindows && process.env.FREEDUET_NATIVE_ANY_OS !== "1") {
  console.error(
    "The native computer supervisor runs on Windows only (it needs job objects). Use the Docker supervisor elsewhere.",
  );
  process.exit(1);
}
const resolvedPort = listenPort(process.env.PORT, 4300);
if (!resolvedPort.ok) {
  console.error(resolvedPort.reason);
  process.exit(1);
}
const secret = process.env.SUPERVISOR_TOKEN?.trim();
if (!secret || secret.length < MIN_DERIVATION_KEY_LENGTH) {
  console.error(
    `SUPERVISOR_TOKEN must be set, with ${MIN_DERIVATION_KEY_LENGTH} or more random characters: every computer's own token is made from it.`,
  );
  process.exit(1);
}
const supervisorSecret: string = secret;
const rootDir = process.env.FREEDUET_COMPUTERS_DIR?.trim();
const computerDir = process.env.AGENT_COMPUTER_DIR?.trim();
if (!rootDir || !computerDir) {
  console.error(
    "FREEDUET_COMPUTERS_DIR (the folder of the members' profiles) and AGENT_COMPUTER_DIR (the agent-computer folder) are required.",
  );
  process.exit(1);
}
const hosts = allowedHostsFrom(process.env.SUPERVISOR_ALLOWED_HOSTS);
if (!hosts.ok) {
  console.error(hosts.reason);
  process.exit(1);
}
const hostGuard = createHostGuard(hosts.hosts);
const idleMinutes = Number(process.env.COMPUTER_IDLE_STOP_MINUTES ?? "");
const idleMs =
  Number.isFinite(idleMinutes) && idleMinutes > 0
    ? idleMinutes * 60_000
    : COMPUTER_IDLE_STOP_MS;

for (const folder of ["profiles", "workspace", "logs"]) {
  await mkdir(join(rootDir, folder), { recursive: true });
}

const spawn: Spawner = (command, { cwd, env, logFile }) => {
  const child = Bun.spawn(command, {
    cwd,
    env,
    stdin: "ignore",
    stdout: Bun.file(logFile),
    stderr: Bun.file(logFile),
  });
  return { pid: child.pid, exited: child.exited, kill: () => child.kill() };
};

/** Where there are no job objects (tests, development): ends the computer by its id, which leaves its browser to it. */
function plainJob(): TreeJob {
  let pid: number | undefined;
  return {
    assign(value) {
      pid = value;
      return true;
    },
    terminate() {
      if (pid !== undefined) {
        try {
          process.kill(pid);
        } catch {
          // Gone already.
        }
      }
    },
    close() {},
  };
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address ? address.port : 0;
      probe.close(() =>
        port ? resolve(port) : reject(new Error("No free port.")),
      );
    });
  });
}

const computers = createNativeComputers({
  secret: supervisorSecret,
  namespace: NAMESPACE,
  rootDir,
  computerDir,
  bun: process.execPath,
  env: process.env,
  spawn,
  makeJob: onWindows ? createWindowsJob : plainJob,
  freePort,
  idleMs,
  makeFolder: (path) => mkdir(path, { recursive: true }).then(() => undefined),
  removeFolder: (path) => rm(path, { recursive: true, force: true }),
});

setInterval(() => {
  void computers.sweepIdle().then((ids) => {
    for (const id of ids)
      console.info(
        JSON.stringify({ type: "computer-idle-stopped", botId: id }),
      );
  });
}, IDLE_SWEEP_MS).unref?.();

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/health") {
    return Response.json({ status: "ok", native: true });
  }
  if (
    !authorised(
      request.headers.get("authorization") ?? undefined,
      supervisorSecret,
    )
  ) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (url.pathname === "/computers" && request.method === "GET") {
    return Response.json({ computers: computers.list() });
  }
  const match = /^\/computers\/([^/]+)\/(ensure|stop|reset|token)$/.exec(
    url.pathname,
  );
  if (!match) return Response.json({ error: "Not found." }, { status: 404 });
  const [, botId, verb] = match as unknown as [string, string, string];
  try {
    if (verb === "token" && request.method === "GET") {
      const held = computers.token(botId);
      return held === null
        ? Response.json({ error: "This Bot has no computer." }, { status: 404 })
        : Response.json({ botId, token: held });
    }
    if (request.method !== "POST") {
      return Response.json({ error: "Not found." }, { status: 404 });
    }
    if (verb === "ensure") return Response.json(await computers.ensure(botId));
    if (verb === "stop")
      return Response.json({ stopped: await computers.stop(botId) });
    if (verb === "reset")
      return Response.json({ reset: await computers.reset(botId) });
  } catch (error) {
    if (error instanceof NativeComputerError) {
      // 400 for a name that is not an id, 503 for a computer that would not start: ask again.
      const status = /bot id/i.test(error.message) ? 400 : 503;
      return Response.json({ error: error.message }, { status });
    }
    throw error;
  }
  return Response.json({ error: "Not found." }, { status: 404 });
}

Bun.serve({
  port: resolvedPort.port,
  hostname: "127.0.0.1",
  fetch: (request, server) => hostGuard(request, server) ?? handle(request),
  idleTimeout: 120,
});

console.info(
  `Native computer supervisor on http://127.0.0.1:${resolvedPort.port} (browser-only computers, idle stop ${idleMs / 60_000} min).`,
);
