import { afterEach, describe, expect, test } from "bun:test";
import { connect } from "node:net";
import { browserRuntimeFromEnv } from "../src/browser-runtime";
import {
  egressFor,
  setEgressPolicy,
  startEgressFilter,
  stopEgressFilter,
} from "../src/egress";

/**
 * The browser-only computer of the Windows launcher (D310): `local-chrome`, headless, no shell, and the browser
 * pointed at the filter that judges every connection by the member's policy. The filter is the one the Docker
 * computers use; what is checked here is that this configuration reaches it and that the two refusals the
 * brief names hold through real sockets. Nothing is dialled: a refused connection never leaves the filter,
 * and no test below allows one that would.
 */

const BOT = "writer";

function exchange(filterPort: number, payload: string) {
  const secret = egressFor(BOT, {})?.password;
  const auth = `Proxy-Authorization: Basic ${Buffer.from(`${BOT}:${secret}`).toString("base64")}\r\n`;
  return new Promise<string>((resolve, reject) => {
    const socket = connect(filterPort, "127.0.0.1", () =>
      socket.write(payload.replace("\r\n\r\n", `\r\n${auth}\r\n`)),
    );
    let seen = "";
    const finish = () => {
      socket.destroy();
      resolve(seen);
    };
    socket.setTimeout(3_000, finish);
    socket.on("data", (chunk) => {
      seen += chunk.toString();
    });
    socket.on("end", finish);
    socket.on("error", reject);
  });
}

const tunnel = (port: number, target: string) =>
  exchange(port, `CONNECT ${target} HTTP/1.1\r\nHost: ${target}\r\n\r\n`);
const first = (answer: string) => answer.split("\r\n")[0] ?? "";

describe("the browser-only computer's configuration", () => {
  const env = {
    COMPUTER_BROWSER_BACKEND: "local-chrome",
    COMPUTER_BROWSER_MODE: "headless",
  };

  test("has no shell and no virtual display, on Windows", () => {
    expect(browserRuntimeFromEnv(env, "win32")).toMatchObject({
      backend: "local-chrome",
      mode: "headless",
      allowExec: false,
      useVirtualDisplay: false,
    });
  });
});

describe("the filter in front of that browser", () => {
  afterEach(stopEgressFilter);

  test("a browser launched with no other proxy goes to the filter, carrying the member", async () => {
    const filter = await startEgressFilter({ env: {} });
    expect(egressFor(BOT, {})).toMatchObject({
      server: `http://127.0.0.1:${filter.port}`,
      username: BOT,
    });
  });

  test("a computer with no policy yet refuses everything (the server pushes it before use)", async () => {
    const filter = await startEgressFilter({ env: {} });
    expect(first(await tunnel(filter.port, "93.184.216.34:443"))).toBe(
      "HTTP/1.1 403 Forbidden",
    );
  });

  test("a metadata address is refused in allow_all, and with the home-network switch on", async () => {
    const filter = await startEgressFilter({ env: {} });
    for (const allowPrivateNetwork of [false, true]) {
      setEgressPolicy(BOT, {
        mode: "allow_all",
        rules: [],
        allowPrivateNetwork,
      });
      for (const target of [
        "169.254.169.254:80",
        "[fd00:ec2::254]:80",
        "100.100.100.200:80",
      ]) {
        const answer = await tunnel(filter.port, target);
        expect({ target, allowPrivateNetwork, line: first(answer) }).toEqual({
          target,
          allowPrivateNetwork,
          line: "HTTP/1.1 403 Forbidden",
        });
        expect(answer).toContain("metadata or link-local");
      }
    }
  });

  test("a private address is refused with the home-network switch off, naming the setting", async () => {
    const filter = await startEgressFilter({ env: {} });
    setEgressPolicy(BOT, { mode: "allow_all", rules: [] });
    for (const target of ["192.168.1.10:80", "10.0.0.5:443", "172.16.0.1:80"]) {
      const answer = await tunnel(filter.port, target);
      expect({ target, line: first(answer) }).toEqual({
        target,
        line: "HTTP/1.1 403 Forbidden",
      });
      expect(answer).toContain("Home and office network access");
    }
  });
});
