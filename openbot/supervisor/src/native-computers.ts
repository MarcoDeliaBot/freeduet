import { join } from "node:path";
import { computerTokenFor } from "./computer-token";
import { namesFor } from "./names";
import type { JobFactory, TreeJob } from "./native-job";

/**
 * The members' browser-only computers on a PC with no Docker (D310, docs/design/windows-native.md, section 17).
 *
 * The same four verbs as the container supervisor (ensure, stop, reset, list) and the one read (a member's
 * token), so the server needs no new code to use it. Each computer is the existing `agent-computer` process
 * run on the host with `COMPUTER_BROWSER_BACKEND=local-chrome`: browser and file tools, no shell
 * (`allowExec: false`), the browser behind the policy filter proxy, a profile folder and a workspace folder of
 * the member's own, a loopback port of its own and the token of its own (computer-token.ts).
 *
 * Started on demand: nothing runs until a governed action asks (`ensure`), and a computer that was not asked for
 * during `idleMs` is stopped. Every computer is put in a job object, so the computer, the browser and everything
 * below them end together.
 *
 * WHAT THIS DOES NOT STOP. The browser runs as the person: it can read what the person can read (their
 * documents, the settings file), so there is no file isolation from the person. A page's own connections are
 * judged by the filter; a process that ignores the proxy is not stopped by anything here, and there is no
 * firewall rule (that needs an administrator step, which this tier does not have).
 */

/** How long a computer may sit unasked-for before it is stopped. 15 minutes: a turn that goes quiet that long has ended. */
export const COMPUTER_IDLE_STOP_MS = 15 * 60_000;
/** How often the idle check runs. */
export const IDLE_SWEEP_MS = 30_000;
/** How long a new computer has to answer `/health`. */
export const COMPUTER_READY_TIMEOUT_MS = 45_000;

/** The names a computer may inherit from the supervisor: where Windows keeps itself and the person's profile, and the search path. */
export const COMPUTER_BASE_ENV_NAMES = [
  "PATH",
  "PATHEXT",
  "SystemRoot",
  "windir",
  "SystemDrive",
  "COMSPEC",
  "OS",
  "USERNAME",
  "USERDOMAIN",
  "COMPUTERNAME",
  "USERPROFILE",
  "HOMEDRIVE",
  "HOMEPATH",
  "APPDATA",
  "LOCALAPPDATA",
  "ProgramData",
  "ProgramFiles",
  "ProgramFiles(x86)",
  "ProgramW6432",
  "CommonProgramFiles",
  "CommonProgramFiles(x86)",
  "CommonProgramW6432",
  "ALLUSERSPROFILE",
  "PROCESSOR_ARCHITECTURE",
  "NUMBER_OF_PROCESSORS",
  "TEMP",
  "TMP",
] as const;

export type SpawnedProcess = {
  pid: number;
  /** Resolves with the exit code when the process ends. */
  exited: Promise<number>;
  kill(): void;
};

export type Spawner = (
  command: string[],
  options: { cwd: string; env: Record<string, string>; logFile: string },
) => SpawnedProcess;

export type NativeComputerOptions = {
  /** `SUPERVISOR_TOKEN`: every computer's token is made from it. */
  secret: string;
  namespace: string;
  /** The folder that holds the profiles, the workspaces and the logs of every member's computer. */
  rootDir: string;
  /** The `agent-computer` folder. */
  computerDir: string;
  /** The bun program that runs the computer. */
  bun: string;
  /** The supervisor's own environment, of which only COMPUTER_BASE_ENV_NAMES and EGRESS_PROXY* pass. */
  env: Record<string, string | undefined>;
  spawn: Spawner;
  makeJob: JobFactory;
  /** A free loopback port. */
  freePort: () => Promise<number>;
  fetchImpl?: typeof fetch;
  now?: () => number;
  idleMs?: number;
  readyTimeoutMs?: number;
  /** Removes a member's profile and workspace folders (reset). */
  removeFolder?: (path: string) => Promise<void>;
  /** Makes a member's workspace folder before the computer starts. */
  makeFolder?: (path: string) => Promise<void>;
  pause?: (ms: number) => Promise<void>;
};

export type EnsuredNativeComputer = {
  botId: string;
  container: string;
  status: "running";
  port: number;
  url: string;
  startedAt: string;
  token: string;
};

type Running = {
  child: SpawnedProcess;
  job: TreeJob;
  port: number;
  startedAt: string;
  usedAt: number;
};

export class NativeComputerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NativeComputerError";
  }
}

/** The environment of one computer: an allowlist, never the supervisor's own (which holds the secret its token is made from). */
export function computerEnvironment(
  options: Pick<
    NativeComputerOptions,
    "env" | "rootDir" | "secret" | "namespace"
  >,
  botId: string,
  port: number,
): Record<string, string> {
  const result: Record<string, string> = {};
  const wanted = new Set(
    COMPUTER_BASE_ENV_NAMES.map((name) => name.toUpperCase()),
  );
  for (const [name, value] of Object.entries(options.env)) {
    if (value === undefined) continue;
    if (
      wanted.has(name.toUpperCase()) ||
      name.startsWith("EGRESS_PROXY") ||
      // Which browser the launcher found (chrome or msedge, D314); the computer refuses any other value.
      name === "COMPUTER_LOCAL_BROWSER"
    ) {
      result[name] = value;
    }
  }
  return {
    ...result,
    COMPUTER_BOT_ID: botId,
    COMPUTER_TOKEN: computerTokenFor(options.secret, options.namespace, botId),
    PORT: String(port),
    COMPUTER_BROWSER_BACKEND: "local-chrome",
    COMPUTER_BROWSER_MODE: "headless",
    COMPUTER_SANDBOX: "on",
    PROFILES_DIR: join(options.rootDir, "profiles"),
    // One folder per member: the computer's file tools are rooted here and have no folder of their own per Bot.
    WORKSPACE_DIR: join(options.rootDir, "workspace", botId),
  };
}

export function createNativeComputers(options: NativeComputerOptions) {
  const doFetch = options.fetchImpl ?? fetch;
  const now = options.now ?? Date.now;
  const idleMs = options.idleMs ?? COMPUTER_IDLE_STOP_MS;
  const readyTimeoutMs = options.readyTimeoutMs ?? COMPUTER_READY_TIMEOUT_MS;
  const pause =
    options.pause ??
    ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const running = new Map<string, Running>();
  const starting = new Map<string, Promise<Running>>();

  function nameOf(botId: string): string {
    const parsed = namesFor(botId);
    if (!parsed.ok) throw new NativeComputerError(parsed.reason);
    return `${options.namespace}-computer-${parsed.names.botId}`;
  }

  async function answers(port: number): Promise<boolean> {
    try {
      const response = await doFetch(`http://127.0.0.1:${port}/health`, {
        signal: AbortSignal.timeout(2_000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async function launch(botId: string): Promise<Running> {
    const port = await options.freePort();
    let job: TreeJob;
    try {
      job = options.makeJob();
    } catch (error) {
      throw new NativeComputerError(
        `The computer was not started, because Windows would not make its job object (${error instanceof Error ? error.message : String(error)}).`,
      );
    }
    let child: SpawnedProcess;
    try {
      await options.makeFolder?.(join(options.rootDir, "workspace", botId));
      child = options.spawn([options.bun, "--no-env-file", "src/index.ts"], {
        cwd: options.computerDir,
        env: computerEnvironment(options, botId, port),
        logFile: join(options.rootDir, "logs", `computer-${botId}.log`),
      });
    } catch (error) {
      job.close();
      throw new NativeComputerError(
        `The computer could not be started (${error instanceof Error ? error.message : String(error)}).`,
      );
    }
    // Put in the job before anything else runs: the browser does not exist until the first page is asked for.
    if (!job.assign(child.pid)) {
      child.kill();
      job.close();
      throw new NativeComputerError(
        "The computer was not started, because Windows would not put it in its job object (so it could not be ended together with the browser).",
      );
    }
    let exited = false;
    void child.exited.then(() => {
      exited = true;
      // Only what is still this computer: a replacement may have been started under the same name.
      if (running.get(botId)?.child === child) running.delete(botId);
    });
    const deadline = now() + readyTimeoutMs;
    for (;;) {
      if (exited) {
        job.terminate();
        job.close();
        throw new NativeComputerError(
          "The computer ended while it was starting. Its log is in the computers' log folder; the usual cause is Google Chrome or the computer's packages (bun install in agent-computer) missing.",
        );
      }
      if (await answers(port)) break;
      if (now() > deadline) {
        job.terminate();
        job.close();
        throw new NativeComputerError(
          "The computer did not answer in time, so it was ended. Ask again.",
        );
      }
      await pause(250);
    }
    const entry: Running = {
      child,
      job,
      port,
      startedAt: new Date(now()).toISOString(),
      usedAt: now(),
    };
    running.set(botId, entry);
    return entry;
  }

  function endEntry(entry: Running) {
    entry.job.terminate();
    entry.job.close();
    try {
      entry.child.kill();
    } catch {
      // Already gone with the job.
    }
  }

  return {
    /** The computer for this member, started if it is not running. Every call counts as use. */
    async ensure(botId: string): Promise<EnsuredNativeComputer> {
      const container = nameOf(botId);
      let entry = running.get(botId);
      if (!entry) {
        let pending = starting.get(botId);
        if (!pending) {
          pending = launch(botId).finally(() => starting.delete(botId));
          starting.set(botId, pending);
        }
        entry = await pending;
      }
      entry.usedAt = now();
      return {
        botId,
        container,
        status: "running",
        port: entry.port,
        url: `http://127.0.0.1:${entry.port}`,
        startedAt: entry.startedAt,
        token: computerTokenFor(options.secret, options.namespace, botId),
      };
    },

    /** The token of a running computer, and null for one that is not: the idle stop must not be undone by a read. */
    token(botId: string): string | null {
      nameOf(botId);
      return running.has(botId)
        ? computerTokenFor(options.secret, options.namespace, botId)
        : null;
    },

    async stop(botId: string): Promise<boolean> {
      nameOf(botId);
      await starting.get(botId)?.catch(() => undefined);
      const entry = running.get(botId);
      if (!entry) return false;
      running.delete(botId);
      endEntry(entry);
      return true;
    },

    /** Stops the computer and removes the member's profile and workspace folders. */
    async reset(botId: string): Promise<boolean> {
      const wasThere = await this.stop(botId);
      if (options.removeFolder) {
        await options.removeFolder(join(options.rootDir, "profiles", botId));
        await options.removeFolder(join(options.rootDir, "workspace", botId));
      }
      return wasThere;
    },

    list() {
      return [...running.entries()].map(([botId, entry]) => ({
        botId,
        container: `${options.namespace}-computer-${botId}`,
        status: "running",
        port: entry.port,
        url: `http://127.0.0.1:${entry.port}`,
        startedAt: entry.startedAt,
      }));
    },

    /** Stops every computer that was not asked for during the idle time. Returns the ids it stopped. */
    async sweepIdle(): Promise<string[]> {
      const stopped: string[] = [];
      for (const [botId, entry] of [...running.entries()]) {
        if (now() - entry.usedAt >= idleMs) {
          running.delete(botId);
          endEntry(entry);
          stopped.push(botId);
        }
      }
      return stopped;
    },

    async stopAll(): Promise<void> {
      for (const [botId, entry] of [...running.entries()]) {
        running.delete(botId);
        endEntry(entry);
      }
    },
  };
}

export type NativeComputers = ReturnType<typeof createNativeComputers>;
