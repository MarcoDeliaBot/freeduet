/**
 * The runs the CopilotKit runtime could start for itself (upstream OpenBot #997, #1084, #1446; D302).
 *
 * Upstream found that the runtime names a new conversation by running the conversation's Bot again
 * on a title prompt, on the same per-request agents as the person's run, so the naming run held
 * every grant the Bot has. This file pins what FreeDuet does about each of the two runs the runtime
 * can make:
 *
 *  - NAMING exists only in Intelligence mode. In SSE mode (FREEDUET_INTELLIGENCE=off) the option is
 *    not even in the runtime's types and the run route starts one run, which is read here from a
 *    real first message. In Intelligence mode the runtime is built with `generateThreadNames: false`.
 *  - SUGGESTION (`agent/<id>/suggest`) would run the Bot from the same map on the caller's
 *    messages, in either mode. It is refused with 404 by a runtime hook (`docs/M1_PLAN.md` section 239).
 */
import { beforeEach, describe, expect, test } from "bun:test";
import {
  AbstractAgent,
  type BaseEvent,
  EventType,
  type RunAgentInput,
} from "@ag-ui/client";
import type { Hono } from "hono";
import { Observable } from "rxjs";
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

/** Every run that reached an agent, with what it was asked. */
const runs: { agentId: string; messages: string[]; tools: string[] }[] = [];
class CountingAgent extends AbstractAgent {
  clone(): CountingAgent {
    return new CountingAgent({ agentId: this.agentId });
  }
  run(input: RunAgentInput): Observable<BaseEvent> {
    runs.push({
      agentId: this.agentId ?? "",
      messages: input.messages.map((m) =>
        typeof m.content === "string" ? m.content : "",
      ),
      tools: input.tools.map((tool) => tool.name),
    });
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

const resolver = {
  resolveAgentsForActor: async () => ({
    bot: new CountingAgent({ agentId: "bot" }),
  }),
  resolveAgentForActor: async () => new CountingAgent({ agentId: "bot" }),
};
const identifyUser = async () => ({ id: "ada", name: "ada" });
const identifyActor = async () => ({ id: "ada", role: "user" as const });

describe("SSE mode (FREEDUET_INTELLIGENCE=off)", () => {
  const config = loadConfig(testEnvironment({ FREEDUET_INTELLIGENCE: "off" }));
  let app: Hono;
  let mounted: ReturnType<typeof mountCopilotRuntime>;

  beforeEach(async () => {
    runs.length = 0;
    const fake = createFakeThreadsModule();
    const backend = localThreadBackend(
      await createThreadBackend(config, {} as Database, {
        threads: fake.module,
        log: () => {},
      }),
    );
    mounted = mountCopilotRuntime(
      config,
      resolver,
      identifyUser,
      identifyActor,
      {
        threadBackend: backend,
      },
    );
    app = guardThreadRoutes(mounted.handler, backend, identifyUser);
  });

  const post = (path: string, body: unknown) =>
    app.fetch(
      new Request(`http://localhost/api/copilotkit${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  const input = (text: string) => ({
    threadId: `thread-${crypto.randomUUID()}`,
    runId: crypto.randomUUID(),
    messages: [{ id: crypto.randomUUID(), role: "user", content: text }],
    tools: [],
    context: [],
    state: {},
    forwardedProps: {},
  });

  test("the runtime has no thread-naming option here, and a first message starts exactly one run", async () => {
    expect(mounted.runtime.generateThreadNames).toBeUndefined();
    const response = await post("/agent/bot/run", input("Hello"));
    expect(response.status).toBe(200);
    await response.text();
    // A naming run would start beside the person's run; give one time to show itself.
    await new Promise((done) => setTimeout(done, 300));
    expect(runs.map((run) => run.messages)).toEqual([["Hello"]]);
  });

  test("a suggestion request answers 404 and starts no run (closed server-side, D302)", async () => {
    const response = await post("/agent/bot/suggest", input("Anything at all"));
    expect(response.status).toBe(404);
    await response.text();
    await new Promise((done) => setTimeout(done, 200));
    expect(runs).toEqual([]);
    // The normal chat path is unchanged.
    const chat = await post("/agent/bot/run", input("Hello"));
    expect(chat.status).toBe(200);
    await chat.text();
    expect(runs.map((run) => run.messages)).toEqual([["Hello"]]);
  });
});

describe("Intelligence mode", () => {
  test("the runtime is built with thread naming off", () => {
    const config = loadConfig(testEnvironment());
    expect(config.runtime.mode).toBe("intelligence");
    const mounted = mountCopilotRuntime(
      config,
      resolver,
      identifyUser,
      identifyActor,
    );
    expect(mounted.runtime.generateThreadNames).toBe(false);
  });

  test("a suggestion request answers 404 and starts no run", async () => {
    runs.length = 0;
    const config = loadConfig(testEnvironment());
    const mounted = mountCopilotRuntime(
      config,
      resolver,
      identifyUser,
      identifyActor,
    );
    const response = await mounted.handler.fetch(
      new Request("http://localhost/api/copilotkit/agent/bot/suggest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          threadId: "t",
          runId: "r",
          messages: [{ id: "m", role: "user", content: "x" }],
          tools: [],
          context: [],
          state: {},
          forwardedProps: {},
        }),
      }),
    );
    expect(response.status).toBe(404);
    expect(runs).toEqual([]);
  });
});
