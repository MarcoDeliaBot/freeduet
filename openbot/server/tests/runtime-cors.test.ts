/**
 * The runtime answers CORS only for FreeDuet's own origins (D208, upstream OpenBot #984).
 *
 * Left unset, the CopilotKit runtime answers `Access-Control-Allow-Origin: *` and 204 to every
 * preflight, so any page the person visits could READ their threads and messages. Driven through
 * the real mount (`mountCopilotRuntime`, SSE mode) with a foreign Origin, reading the answer a
 * browser would read.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import {
  AbstractAgent,
  type BaseEvent,
  EventType,
  type RunAgentInput,
} from "@ag-ui/client";
import { Observable } from "rxjs";
import type { Hono } from "hono";
import { corsOrigin } from "../src/auth/same-origin";
import { loadConfig } from "../src/config";
import { mountCopilotRuntime } from "../src/copilot";
import type { Database } from "../src/db/client";
import {
  createThreadBackend,
  localThreadBackend,
} from "../src/freeduet/backend";
import { guardThreadRoutes } from "../src/freeduet/thread-routes";
import { testEnvironment } from "./support/environment";
import { createFakeThreadsModule } from "./support/fake-local-threads";

/** What the agent saw on itself when a run reached it: its own headers after the runtime's merge. */
const seen: Record<string, string>[] = [];
class RecordingAgent extends AbstractAgent {
  /** The runtime merges the request's forwardable headers into this, as it does on a remote Bot. */
  headers: Record<string, string> = {};
  /** The runtime runs a clone; this keeps the Bot's own headers on it, as a remote Bot's clone does. */
  clone(): RecordingAgent {
    const copy = new RecordingAgent({ agentId: this.agentId });
    copy.headers = { ...this.headers };
    return copy;
  }
  run(input: RunAgentInput): Observable<BaseEvent> {
    seen.push({ ...this.headers });
    return new Observable<BaseEvent>((observer) => {
      observer.next({
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
      } as BaseEvent);
      observer.next({
        type: EventType.RUN_FINISHED,
        threadId: input.threadId,
        runId: input.runId,
      } as BaseEvent);
      observer.complete();
    });
  }
}

const EVIL = "https://evil.example";
const config = loadConfig(
  testEnvironment({
    FREEDUET_INTELLIGENCE: "off",
    PORT: "3001",
    OPENBOT_PUBLIC_URL: "http://localhost:3001",
    TRUSTED_ORIGINS: "http://localhost:3010",
  }),
);
const identifyUser = async (request: Request) => {
  const id = request.headers.get("x-test-person");
  if (!id) throw new Error("Not signed in");
  return { id, name: id };
};

/** A Bot with a header of its own, as the runtime loader sets one (a key, the server's agent token). */
const botAgent = () => {
  const agent = new RecordingAgent({ agentId: "bot" });
  agent.headers = { "x-bot-key": "the-bots-own-key" };
  return agent;
};

let app: Hono;
beforeEach(async () => {
  const backend = localThreadBackend(
    await createThreadBackend(config, {} as Database, {
      threads: createFakeThreadsModule().module,
      log: () => {},
    }),
  );
  const runtime = mountCopilotRuntime(
    config,
    {
      resolveAgentsForActor: async () => ({
        bot: botAgent(),
      }),
      resolveAgentForActor: async () => botAgent(),
    },
    identifyUser,
    async (request) => ({
      id: request.headers.get("x-test-person") ?? "",
      role: "user",
    }),
    { threadBackend: backend },
  );
  app = guardThreadRoutes(runtime.handler, backend, identifyUser);
});

const get = (origin?: string) =>
  app.fetch(
    new Request("http://localhost:3001/api/copilotkit/info", {
      headers: {
        "x-test-person": "p1",
        ...(origin ? { origin } : {}),
      },
    }),
  );
const preflight = (origin: string) =>
  app.fetch(
    new Request("http://localhost:3001/api/copilotkit/info", {
      method: "OPTIONS",
      headers: {
        origin,
        "access-control-request-method": "GET",
        "access-control-request-headers": "content-type",
      },
    }),
  );
const allowed = (response: Response) =>
  response.headers.get("access-control-allow-origin");

describe("the runtime's CORS answer", () => {
  test("a foreign page's GET is not given Access-Control-Allow-Origin", async () => {
    const response = await get(EVIL);
    expect(allowed(response)).toBeNull();
  });
  test("a foreign page's preflight is not given Access-Control-Allow-Origin", async () => {
    const response = await preflight(EVIL);
    expect(allowed(response)).toBeNull();
  });
  test("origin null (sandboxed frame, file: page) is refused too", async () => {
    expect(allowed(await get("null"))).toBeNull();
    expect(allowed(await preflight("null"))).toBeNull();
  });
  test("no answer is ever the wildcard", async () => {
    for (const origin of [EVIL, "http://localhost:3010", undefined]) {
      expect(allowed(await get(origin))).not.toBe("*");
    }
    expect(allowed(await preflight(EVIL))).not.toBe("*");
  });
  test("the app's own origins are echoed, not widened", async () => {
    expect(allowed(await get("http://localhost:3010"))).toBe(
      "http://localhost:3010",
    );
    expect(allowed(await preflight("http://localhost:3001"))).toBe(
      "http://localhost:3001",
    );
  });
});

describe("corsOrigin", () => {
  const origin = corsOrigin(config);
  test("echoes a configured origin and the loopback spellings", () => {
    expect(origin("http://localhost:3010")).toBe("http://localhost:3010");
    expect(origin("http://127.0.0.1:3010")).toBe("http://127.0.0.1:3010");
  });
  test("returns null for anything else", () => {
    expect(origin(EVIL)).toBeNull();
    expect(origin("null")).toBeNull();
    expect(origin("")).toBeNull();
    expect(origin("http://localhost:3010.evil.example")).toBeNull();
    expect(origin("*")).toBeNull();
  });
});

describe("what the person's request carries is not passed to a Bot", () => {
  test("authorization and x-* headers of the request stop at the runtime; the Bot's own header still goes", async () => {
    seen.length = 0;
    const response = await app.fetch(
      new Request("http://localhost:3001/api/copilotkit/agent/bot/run", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-test-person": "p1",
          authorization: "Bearer persons-own-token",
          "x-persons-header": "secret",
          "x-bot-key": "forged-by-the-request",
        },
        body: JSON.stringify({
          threadId: "t1",
          runId: "r1",
          messages: [{ id: "m1", role: "user", content: "Hi" }],
          tools: [],
          context: [],
          state: {},
          forwardedProps: {},
        }),
      }),
    );
    await response.text();
    expect(seen.length).toBeGreaterThan(0);
    for (const headers of seen) {
      const names = Object.keys(headers).map((name) => name.toLowerCase());
      expect(names).not.toContain("authorization");
      expect(names).not.toContain("x-persons-header");
      expect(headers["x-bot-key"]).toBe("the-bots-own-key");
    }
  });
});
