import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { computerTokenFor } from "../src/computer-token";

/**
 * The native supervisor as a process, with a stand-in for the computer (a script that answers /health and says
 * its own environment on /env). Linux runs it with FREEDUET_NATIVE_ANY_OS=1, where there is no job object and the
 * computer is ended by its id; the Windows job object is run by the end-to-end job on a Windows runner.
 */

const SECRET = "t".repeat(64);
let root = "";
let port = 0;
let supervisor: ReturnType<typeof Bun.spawn> | undefined;
const base = () => `http://127.0.0.1:${port}`;
const headers = { authorization: `Bearer ${SECRET}` };

async function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const probe = createServer();
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const value = typeof address === "object" && address ? address.port : 0;
      probe.close(() => resolve(value));
    });
  });
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "native-supervisor-"));
  const computerDir = join(root, "agent-computer");
  await mkdir(join(computerDir, "src"), { recursive: true });
  await writeFile(
    join(computerDir, "src", "index.ts"),
    `Bun.serve({ port: Number(process.env.PORT), hostname: "127.0.0.1", fetch: (r) =>
      new URL(r.url).pathname === "/env"
        ? Response.json({ pid: process.pid, env: process.env })
        : Response.json({ status: "ok" }) });`,
  );
  port = await freePort();
  supervisor = Bun.spawn(
    [
      process.execPath,
      "--no-env-file",
      join(import.meta.dir, "../src/native.ts"),
    ],
    {
      env: {
        PATH: process.env.PATH ?? "",
        FREEDUET_NATIVE_ANY_OS: "1",
        SUPERVISOR_TOKEN: SECRET,
        PORT: String(port),
        FREEDUET_COMPUTERS_DIR: join(root, "computers"),
        AGENT_COMPUTER_DIR: computerDir,
      },
      stdout: "ignore",
      stderr: "ignore",
    },
  );
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${base()}/health`)).ok) return;
    } catch {
      // not up yet
    }
    await Bun.sleep(100);
  }
  throw new Error("the supervisor did not start");
});

afterAll(async () => {
  supervisor?.kill();
  await rm(root, { recursive: true, force: true });
});

describe("the native supervisor over HTTP", () => {
  test("refuses a caller without the secret", async () => {
    expect((await fetch(`${base()}/computers`)).status).toBe(401);
    expect(
      (await fetch(`${base()}/computers/writer/ensure`, { method: "POST" }))
        .status,
    ).toBe(401);
  });

  test("starts nothing until ensure, then runs the member's computer, and stop ends it", async () => {
    const before = await (
      await fetch(`${base()}/computers`, { headers })
    ).json();
    expect(before).toEqual({ computers: [] });
    expect(
      (await fetch(`${base()}/computers/writer/token`, { headers })).status,
    ).toBe(404);

    const ensured = (await (
      await fetch(`${base()}/computers/writer/ensure`, {
        method: "POST",
        headers,
      })
    ).json()) as { url: string; token: string; port: number };
    expect(ensured.token).toBe(computerTokenFor(SECRET, "openbot", "writer"));
    const seen = (await (await fetch(`${ensured.url}/env`)).json()) as {
      pid: number;
      env: Record<string, string>;
    };
    // The computer holds its own token and never the secret it was made from.
    expect(seen.env.COMPUTER_TOKEN).toBe(ensured.token);
    expect(JSON.stringify(seen.env)).not.toContain(SECRET);
    expect(seen.env.COMPUTER_BROWSER_BACKEND).toBe("local-chrome");
    expect(alive(seen.pid)).toBe(true);

    const token = (await (
      await fetch(`${base()}/computers/writer/token`, { headers })
    ).json()) as { token: string };
    expect(token.token).toBe(ensured.token);

    const stopped = await (
      await fetch(`${base()}/computers/writer/stop`, {
        method: "POST",
        headers,
      })
    ).json();
    expect(stopped).toEqual({ stopped: true });
    for (let i = 0; i < 50 && alive(seen.pid); i++) await Bun.sleep(100);
    expect(alive(seen.pid)).toBe(false);
    expect(
      await (await fetch(`${base()}/computers`, { headers })).json(),
    ).toEqual({ computers: [] });
  });

  test("a name that is not a member id is a 400", async () => {
    const response = await fetch(
      `${base()}/computers/${encodeURIComponent("a b")}/ensure`,
      {
        method: "POST",
        headers,
      },
    );
    expect(response.status).toBe(400);
  });
});
