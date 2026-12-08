import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { browserRuntimeFromEnv } from "../../agent-computer/src/browser-runtime";
import { computerTokenFor } from "../src/computer-token";
import {
  COMPUTER_IDLE_STOP_MS,
  computerEnvironment,
  createNativeComputers,
  NativeComputerError,
  type SpawnedProcess,
} from "../src/native-computers";
import type { TreeJob } from "../src/native-job";

const SECRET = "s".repeat(64);

/** Stand-ins: a clock, processes that "answer /health" at once, and jobs that record what happened to them. */
function rig(
  overrides: {
    answers?: () => boolean;
    assigns?: boolean;
    jobFails?: boolean;
  } = {},
) {
  const removed: string[] = [];
  const made: string[] = [];
  let clock = 1_000_000;
  const spawned: {
    command: string[];
    env: Record<string, string>;
    cwd: string;
    child: SpawnedProcess;
  }[] = [];
  const jobs: { assigned: number[]; terminated: number; closed: number }[] = [];
  const killed: number[] = [];
  let nextPid = 100;
  const computers = createNativeComputers({
    secret: SECRET,
    namespace: "freeduet",
    rootDir: "C:\\data\\computers",
    computerDir: "C:\\src\\agent-computer",
    bun: "C:\\bun.exe",
    env: {
      SystemRoot: "C:\\Windows",
      PATH: "C:\\bin",
      SUPERVISOR_TOKEN: SECRET,
      KEY_ENCRYPTION_KEY: "vault",
      ANTHROPIC_API_KEY: "sk-test",
      EGRESS_PROXY_DEFAULT: "http://upstream.test:3128",
    },
    spawn: (command, options) => {
      const pid = nextPid++;
      const child: SpawnedProcess = {
        pid,
        exited: new Promise<number>(() => undefined),
        kill: () => killed.push(pid),
      };
      spawned.push({ command, env: options.env, cwd: options.cwd, child });
      return child;
    },
    makeJob: (): TreeJob => {
      if (overrides.jobFails) throw new Error("CreateJobObject failed");
      const record = { assigned: [] as number[], terminated: 0, closed: 0 };
      jobs.push(record);
      return {
        assign: (pid) => {
          record.assigned.push(pid);
          return overrides.assigns ?? true;
        },
        terminate: () => void record.terminated++,
        close: () => void record.closed++,
      };
    },
    freePort: async () => 45_000 + spawned.length,
    fetchImpl: (async () =>
      new Response("{}", {
        status: (overrides.answers?.() ?? true) ? 200 : 503,
      })) as unknown as typeof fetch,
    now: () => clock,
    pause: async () => {
      clock += 250;
    },
    removeFolder: async (path) => {
      removed.push(path);
    },
    makeFolder: async (path) => {
      made.push(path);
    },
  });
  return {
    removed,
    made,
    computers,
    spawned,
    jobs,
    killed,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

describe("a member's computer starts on demand and stops when idle", () => {
  test("nothing runs until a governed action asks", async () => {
    const { computers, spawned, jobs } = rig();
    expect(spawned).toHaveLength(0);
    expect(jobs).toHaveLength(0);
    expect(computers.list()).toEqual([]);
    expect(computers.token("writer")).toBeNull();
    const ensured = await computers.ensure("writer");
    expect(spawned).toHaveLength(1);
    expect(ensured).toMatchObject({
      botId: "writer",
      status: "running",
      url: `http://127.0.0.1:${ensured.port}`,
    });
    expect(ensured.token).toBe(computerTokenFor(SECRET, "freeduet", "writer"));
  });

  test("asking again, even at once, starts one computer", async () => {
    const { computers, spawned } = rig();
    await Promise.all([computers.ensure("writer"), computers.ensure("writer")]);
    await computers.ensure("writer");
    expect(spawned).toHaveLength(1);
  });

  test("each member has a computer, a port and a token of their own", async () => {
    const { computers, spawned } = rig();
    const a = await computers.ensure("writer");
    const b = await computers.ensure("bookkeeper");
    expect(spawned).toHaveLength(2);
    expect(a.port).not.toBe(b.port);
    expect(a.token).not.toBe(b.token);
    expect(spawned[0]!.env.COMPUTER_BOT_ID).toBe("writer");
    expect(spawned[1]!.env.PROFILES_DIR).toBe(
      join("C:\\data\\computers", "profiles"),
    );
  });

  test("a computer asked for within the idle time stays; one that was not is stopped, and its tree with it", async () => {
    const { computers, jobs, killed, advance } = rig();
    await computers.ensure("writer");
    await computers.ensure("bookkeeper");
    advance(COMPUTER_IDLE_STOP_MS - 1_000);
    await computers.ensure("writer"); // the writer is asked for again; the bookkeeper is not
    advance(2_000);
    expect(await computers.sweepIdle()).toEqual(["bookkeeper"]);
    expect(computers.list().map((entry) => entry.botId)).toEqual(["writer"]);
    expect(jobs[1]!.terminated).toBe(1);
    expect(jobs[1]!.closed).toBe(1);
    expect(jobs[0]!.terminated).toBe(0);
    expect(killed).toEqual([101]);
    // A stopped computer's token is not handed out again by a read; only ensure starts one.
    expect(computers.token("bookkeeper")).toBeNull();
    advance(COMPUTER_IDLE_STOP_MS);
    expect(await computers.sweepIdle()).toEqual(["writer"]);
    expect(computers.list()).toEqual([]);
  });

  test("an explicit stop and stopAll end the job of every computer, leaving nothing running", async () => {
    const { computers, jobs } = rig();
    await computers.ensure("writer");
    await computers.ensure("bookkeeper");
    await computers.ensure("designer");
    expect(await computers.stop("writer")).toBe(true);
    expect(await computers.stop("writer")).toBe(false);
    await computers.stopAll();
    expect(computers.list()).toEqual([]);
    expect(jobs.map((job) => job.terminated)).toEqual([1, 1, 1]);
    expect(jobs.map((job) => job.closed)).toEqual([1, 1, 1]);
  });
});

describe("what a started computer is", () => {
  test("is put in a job object before it is used, and is not started if Windows refuses", async () => {
    const ok = rig();
    await ok.computers.ensure("writer");
    expect(ok.jobs[0]!.assigned).toEqual([100]);

    const refused = rig({ assigns: false });
    await expect(refused.computers.ensure("writer")).rejects.toThrow(
      "job object",
    );
    expect(refused.killed).toEqual([100]);
    expect(refused.jobs[0]!.closed).toBe(1);
    expect(refused.computers.list()).toEqual([]);
  });

  test("a computer that never answers is ended, with its tree", async () => {
    const { computers, jobs } = rig({ answers: () => false });
    await expect(computers.ensure("writer")).rejects.toBeInstanceOf(
      NativeComputerError,
    );
    expect(jobs[0]!.terminated).toBe(1);
    expect(computers.list()).toEqual([]);
  });

  test("runs the existing computer as a local Chrome, headless, with no shell, and has its own folders", async () => {
    const { computers, spawned } = rig();
    await computers.ensure("writer");
    const { command, env, cwd } = spawned[0]!;
    expect(command).toEqual(["C:\\bun.exe", "--no-env-file", "src/index.ts"]);
    expect(cwd).toBe("C:\\src\\agent-computer");
    expect(env.COMPUTER_BROWSER_BACKEND).toBe("local-chrome");
    expect(env.COMPUTER_BROWSER_MODE).toBe("headless");
    expect(env.COMPUTER_TOKEN).toBe(
      computerTokenFor(SECRET, "freeduet", "writer"),
    );
    // The agent-computer's own rule for that environment: no exec tool.
    expect(browserRuntimeFromEnv(env, "win32")).toMatchObject({
      backend: "local-chrome",
      mode: "headless",
      allowExec: false,
    });
    expect(env.PROFILES_DIR).toBe(join("C:\\data\\computers", "profiles"));
    expect(env.WORKSPACE_DIR).toBe(
      join("C:\\data\\computers", "workspace", "writer"),
    );
  });

  test("gets an allowlisted environment: the secret its token is made from, the vault key and model keys stay out", () => {
    const env = computerEnvironment(
      {
        secret: SECRET,
        namespace: "freeduet",
        rootDir: "C:\\d",
        env: {
          systemroot: "C:\\Windows",
          PATH: "C:\\bin",
          SUPERVISOR_TOKEN: SECRET,
          KEY_ENCRYPTION_KEY: "vault",
          DATABASE_URL: "postgres://x",
          ANTHROPIC_API_KEY: "sk-test",
          EGRESS_PROXY_DEFAULT: "http://upstream.test:3128",
        },
      },
      "writer",
      4000,
    );
    expect(Object.keys(env).sort()).toEqual(
      [
        "COMPUTER_BOT_ID",
        "COMPUTER_BROWSER_BACKEND",
        "COMPUTER_BROWSER_MODE",
        "COMPUTER_SANDBOX",
        "COMPUTER_TOKEN",
        "EGRESS_PROXY_DEFAULT",
        "PATH",
        "PORT",
        "PROFILES_DIR",
        "WORKSPACE_DIR",
        "systemroot",
      ].sort(),
    );
    expect(Object.values(env)).not.toContain(SECRET);
  });

  test("D314: the browser the launcher found (msedge) reaches the computer, and a computer with an environment that names none gets none", () => {
    const base = { secret: SECRET, namespace: "freeduet", rootDir: "C:\\d" };
    const withEdge = computerEnvironment(
      { ...base, env: { PATH: "C:\\bin", COMPUTER_LOCAL_BROWSER: "msedge" } },
      "writer",
      4000,
    );
    expect(withEdge.COMPUTER_LOCAL_BROWSER).toBe("msedge");
    expect(withEdge.COMPUTER_BROWSER_BACKEND).toBe("local-chrome");
    expect(withEdge.COMPUTER_BROWSER_MODE).toBe("headless");
    const without = computerEnvironment(
      { ...base, env: { PATH: "C:\\bin" } },
      "writer",
      4000,
    );
    expect("COMPUTER_LOCAL_BROWSER" in without).toBe(false);
  });

  test("refuses a name that is not a plain member id", async () => {
    const { computers, spawned } = rig();
    for (const bad of ["..\\x", "a/b", "", "x".repeat(65)]) {
      await expect(computers.ensure(bad)).rejects.toThrow("bot id");
    }
    expect(spawned).toHaveLength(0);
  });

  test("each member has a workspace folder of its own, made before the computer starts", async () => {
    const { computers, spawned, made } = rig();
    await computers.ensure("writer");
    await computers.ensure("bookkeeper");
    expect(spawned[0]!.env.WORKSPACE_DIR).toBe(
      join("C:\\data\\computers", "workspace", "writer"),
    );
    expect(spawned[1]!.env.WORKSPACE_DIR).toBe(
      join("C:\\data\\computers", "workspace", "bookkeeper"),
    );
    expect(spawned[0]!.env.WORKSPACE_DIR).not.toBe(
      spawned[1]!.env.WORKSPACE_DIR,
    );
    expect(made).toEqual([
      join("C:\\data\\computers", "workspace", "writer"),
      join("C:\\data\\computers", "workspace", "bookkeeper"),
    ]);
  });

  test("reset stops the computer and deletes the folder the computer really used", async () => {
    const { computers, spawned, removed } = rig();
    await computers.ensure("writer");
    expect(await computers.reset("writer")).toBe(true);
    expect(removed).toContain(spawned[0]!.env.WORKSPACE_DIR!);
    expect(removed).toContain(
      join("C:\\data\\computers", "profiles", "writer"),
    );
    expect(computers.list()).toEqual([]);
  });

  test("a job object Windows will not make is a clean error, and nothing was started", async () => {
    const { computers, spawned } = rig({ jobFails: true });
    await expect(computers.ensure("writer")).rejects.toBeInstanceOf(
      NativeComputerError,
    );
    await expect(computers.ensure("writer")).rejects.toThrow("job object");
    expect(spawned).toHaveLength(0);
  });
});
