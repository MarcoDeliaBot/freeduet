import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { AuditEventInput, AuditStore } from "../src/audit";
import {
  ComputerStoppedError,
  ComputerUnavailableError,
  createComputerTransport,
} from "../src/computer/client";
import { createComputerGateway } from "../src/computer/gateway";
import { createHeadlessComputerTools } from "../src/computer/headless-tools";
import type { ActionPolicy } from "../src/computer/policy";
import { dryRunAgainstHistory } from "../src/computer/policy-dry-run";
import { createSharedComputerProvider } from "../src/computer/provider";

/**
 * D424. A computer that carries an action out and then loses the answer: the member must be told the
 * outcome is uncertain, the trail must say so, and nothing may send the action a second time.
 *
 * A real loopback server, so the two ways an answer is lost are the runtime's own errors: a timeout
 * and a closed socket.
 */

type Drop =
  | "hang"
  | "close"
  | "half"
  | "empty500"
  | "empty200"
  | "gaveup"
  | "answer";

let server: Server;
let base = "";
let drop: Drop = "answer";
/** Every request that reached the computer, by route. A click that arrives twice shows here. */
const received: string[] = [];

const SNAPSHOT = {
  snapshotId: 7,
  url: "https://example.com/order",
  title: "Order",
  truncated: false,
  elements: [{ ref: "e9", role: "button", name: "Submit order" }],
};

beforeAll(async () => {
  server = createServer((request, response) => {
    const route = (request.url ?? "").split("?")[0] ?? "";
    received.push(route);
    request.resume();
    request.on("end", () => {
      // The snapshot and the run are what the gateway needs to resolve the ref, and always answer.
      if (route === "/snapshot" || route === "/run" || drop === "answer") {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(
          JSON.stringify(route === "/snapshot" ? SNAPSHOT : { ok: true }),
        );
        return;
      }
      if (drop === "close") return void request.socket.destroy();
      if (drop === "empty500") return void response.writeHead(500).end();
      if (drop === "empty200") return void response.writeHead(200).end();
      if (drop === "gaveup") {
        // What the computer answers when Playwright's wait ran out after the action started.
        response.writeHead(502, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            error: "The action did not finish in time.",
            outcomeUncertain: true,
          }),
        );
        return;
      }
      if (drop === "half") {
        // The status says done, and the body never arrives whole.
        response.writeHead(200, {
          "content-type": "application/json",
          "content-length": "500",
        });
        response.write('{"action":');
        setTimeout(() => request.socket.destroy(), 20);
      }
      // "hang": the action was carried out, and nothing comes back.
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve()),
  );
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

/** The transport's own deadline is 45 s; this one is short, so a hang is a timeout inside the test. */
const quickFetch = ((url: string, init?: RequestInit) =>
  fetch(url, {
    ...init,
    signal: AbortSignal.timeout(300),
  })) as unknown as typeof fetch;

const PERMISSIVE: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };
const ACTOR = { id: "dev-local-user" };

async function setUp() {
  const rows: AuditEventInput[] = [];
  const store: AuditStore = { insert: async (event) => void rows.push(event) };
  const gateway = createComputerGateway({
    provider: createSharedComputerProvider({ baseUrl: base }),
    fetchImpl: quickFetch,
    auditStore: store,
    policy: () => PERMISSIVE,
  });
  const tools = createHeadlessComputerTools({
    gateway,
    botId: "bot-1",
    actor: ACTOR,
  });
  drop = "answer";
  await gateway.snapshot("bot-1");
  received.length = 0;
  const run = (name: string, args: unknown) => {
    const tool = tools.find((each) => each.definition.name === name);
    if (!tool) throw new Error(`no tool ${name}`);
    return tool.execute(args, {
      toolCallId: "call-1",
      signal: new AbortController().signal,
    });
  };
  return { rows, run };
}

async function failureOf(work: Promise<unknown>): Promise<Error> {
  try {
    await work;
  } catch (error) {
    return error as Error;
  }
  throw new Error("expected the action to fail");
}

const UNCERTAIN =
  /may already have happened.*new snapshot.*Never repeat it blind.*ask the person/s;

describe("an action whose answer is lost is uncertain (D424)", () => {
  for (const [how, first] of [
    ["hang", /didn't respond in time/],
    ["close", /closed the connection before it answered/],
    ["half", /closed the connection|didn't respond in time/],
  ] as const) {
    test(`a click that happened and then ${how}: the member is told, the trail says uncertain, one click`, async () => {
      const { rows, run } = await setUp();
      drop = how;
      const error = await failureOf(
        run("computer_click", { ref: "e9", snapshotId: 7 }),
      );
      expect(error.message).toMatch(first);
      expect(error.message).toMatch(UNCERTAIN);
      expect(error.name).toBe("ComputerOutcomeUncertainError");
      // A subclass, so everything that catches an unavailable computer still does.
      expect(error).toBeInstanceOf(ComputerUnavailableError);
      expect(received.filter((route) => route === "/click")).toEqual([
        "/click",
      ]);
      expect(rows.map((row) => row.eventType)).toEqual([
        "computer.action_allowed",
        "computer.action_uncertain",
      ]);
      expect(rows[1]?.payload.attempt).toBe(rows[0]?.payload.attempt);
      expect(rows[1]?.payload.failure).toMatch(UNCERTAIN);
    });
  }

  const CHANGING: [string, unknown, string][] = [
    ["computer_type", { ref: "e9", snapshotId: 7, text: "x" }, "/type"],
    ["computer_select", { ref: "e9", snapshotId: 7, value: "x" }, "/select"],
    ["computer_key", { key: "Enter" }, "/key"],
    ["computer_navigate", { url: "https://example.com/go" }, "/navigate"],
    ["computer_run_command", { command: "ls" }, "/exec"],
    ["computer_write_file", { path: "a.txt", contents: "x" }, "/files/write"],
  ];
  for (const [name, args, route] of CHANGING) {
    test(`${name} is uncertain too, and is sent once`, async () => {
      const { rows, run } = await setUp();
      drop = "close";
      const error = await failureOf(run(name, args));
      expect(error.message).toMatch(UNCERTAIN);
      expect(received.filter((each) => each === route)).toHaveLength(1);
      expect(rows.at(-1)?.eventType).toBe("computer.action_uncertain");
    });
  }

  test("guard: a 500 with an empty body on a click is uncertain", async () => {
    const { run } = await setUp();
    drop = "empty500";
    const error = await failureOf(
      run("computer_click", { ref: "e9", snapshotId: 7 }),
    );
    expect(error.message).toMatch(UNCERTAIN);
    expect(received.filter((each) => each === "/click")).toHaveLength(1);
  });

  for (const [name, args, route] of [
    ["computer_click", { ref: "e9", snapshotId: 7 }, "/click"],
    ...CHANGING,
  ] as [string, unknown, string][]) {
    test(`a 200 with an empty body on ${name} is uncertain, not a success`, async () => {
      const { rows, run } = await setUp();
      drop = "empty200";
      const error = await failureOf(run(name, args));
      expect(error.message).toMatch(/couldn't be read/);
      expect(error.message).toMatch(UNCERTAIN);
      expect(received.filter((each) => each === route)).toHaveLength(1);
      expect(rows.at(-1)?.eventType).toBe("computer.action_uncertain");
    });
  }

  for (const [name, args] of [
    ["computer_click", { ref: "e9", snapshotId: 7 }],
    ["computer_type", { ref: "e9", snapshotId: 7, text: "x" }],
  ] as const) {
    test(`the computer says ${name} may have gone through: uncertain, not "not on the page"`, async () => {
      const { rows, run } = await setUp();
      drop = "gaveup";
      const error = await failureOf(run(name, args));
      expect(error.name).toBe("ComputerOutcomeUncertainError");
      expect(error.message).toMatch(/did not finish in time/);
      expect(error.message).toMatch(UNCERTAIN);
      expect(rows.at(-1)?.eventType).toBe("computer.action_uncertain");
    });
  }

  test("guard: a 200 with an empty body on a read is as before", async () => {
    const transport = createComputerTransport({ log: () => {} });
    drop = "empty200";
    expect(await transport.call(base, "bot-1", "/read")).toBeNull();
  });

  test("guard: a lost read keeps today's sentence", async () => {
    const { run } = await setUp();
    drop = "close";
    const error = await failureOf(run("computer_read", {}));
    expect(error.message).toBe(
      "The Bot's computer closed the connection before it answered.",
    );
  });

  test("guard: a refused connection stays definite, because nothing was sent", async () => {
    const closed = createServer();
    await new Promise<void>((resolve) =>
      closed.listen(0, "127.0.0.1", () => resolve()),
    );
    const port = (closed.address() as AddressInfo).port;
    await new Promise<void>((resolve) => closed.close(() => resolve()));
    const transport = createComputerTransport({ log: () => {} });
    const error = await failureOf(
      transport.post(`http://127.0.0.1:${port}`, "bot-1", "/click", {}),
    );
    expect(error.message).toBe("The Bot's computer isn't running.");
    expect(error.name).toBe("ComputerUnavailableError");
  });

  test("guard: the person's Stop stays a stop", async () => {
    const transport = createComputerTransport({ log: () => {} });
    const stop = new AbortController();
    drop = "hang";
    const work = transport.post(base, "bot-1", "/click", {}, stop.signal);
    setTimeout(() => stop.abort(), 50);
    const error = await failureOf(work);
    expect(error).toBeInstanceOf(ComputerStoppedError);
    expect(error.message).toBe("The action was stopped.");
  });

  test("a policy replay skips the uncertain row, as it skips a failed one", async () => {
    const { rows, run } = await setUp();
    drop = "close";
    await failureOf(run("computer_click", { ref: "e9", snapshotId: 7 }));
    const report = dryRunAgainstHistory(
      PERMISSIVE,
      rows.map((row, index) => ({
        ...row,
        id: String(index),
        createdAt: new Date(),
      })) as never,
    );
    expect(report.scanned).toBe(1);
  });
});
