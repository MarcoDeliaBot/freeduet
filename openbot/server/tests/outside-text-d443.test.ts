/**
 * D443. What the server hands a model that does not go through agent-freeduet holds no hidden characters, and nothing else
 * changes: not the stored conversation, not a tool's arguments, not what an approval keeps. The runs go through `buildAgents`,
 * with a fake provider and a fake harness. The characters are written as escapes, so this file holds none.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type AbstractAgent,
  type BaseEvent,
  EventType,
  type RunAgentInput,
} from "@ag-ui/client";
import { LLMock } from "@copilotkit/aimock";
import type { GrantedTool } from "@openbot/toolkit/granted-tool";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { firstValueFrom, from, toArray } from "rxjs";
import { z } from "zod";
import { buildAgents, type RegisteredAgent } from "../src/copilot";
import { cleanOutsideText } from "../src/freeduet/outside-text";
import {
  cleanedCallOptions,
  cleanedCompleter,
  cleanedInput,
  cleanedRun,
} from "../src/freeduet/outside-text-model";
import { servedByFreeDuet } from "../src/freeduet/outside-text-served";

// ── the rules, on the cases the Python tests read too ────────────────────────────────────────────

type Segments = [string, number][];
const CASES = JSON.parse(
  readFileSync(
    join(
      import.meta.dir,
      "../../agent-freeduet/tests/fixtures/outside_text_cases.json",
    ),
    "utf8",
  ),
) as { name: string; input: Segments; expected: Segments }[];
const built = (segments: Segments) =>
  segments.map(([piece, count]) => piece.repeat(count)).join("");

describe("cleanOutsideText", () => {
  test.each(CASES.map((entry) => [entry.name, entry] as const))(
    "%s",
    (_name, { input, expected }) => {
      const started = performance.now();
      const cleaned = cleanOutsideText(built(input));
      const took = performance.now() - started;
      expect(cleaned).toBe(built(expected));
      expect(cleanOutsideText(cleaned)).toBe(cleaned);
      // Runs of 100,000 characters are among the cases: a pass that reads a run once per character takes minutes.
      expect(took).toBeLessThan(2000);
    },
  );

  test("the file of cases holds the long runs and the languages", () => {
    expect(CASES.length).toBeGreaterThan(80);
    expect(
      CASES.filter((entry) => entry.input.some(([, n]) => n === 100_000))
        .length,
    ).toBeGreaterThan(25);
  });
});

// ── nothing hidden, nothing touched ──────────────────────────────────────────────────────────────

test("a run input and a model call with nothing hidden are the same objects", () => {
  const input = {
    threadId: "t",
    runId: "r",
    state: {},
    forwardedProps: {},
    messages: [{ id: "u", role: "user", content: "caf\u00e9 \u2764\ufe0f" }],
    context: [{ description: "d", value: "v" }],
    tools: [
      {
        name: "n",
        description: "d",
        parameters: { type: "object", properties: { a: { type: "string" } } },
      },
    ],
  } as unknown as RunAgentInput;
  expect(cleanedInput(input)).toBe(input);
  const options = {
    prompt: [
      { role: "system", content: "role" },
      {
        role: "tool",
        content: [
          { type: "tool-result", output: { type: "json", value: { a: "b" } } },
        ],
      },
    ],
    tools: [{ type: "function", description: "d", inputSchema: {} }],
  };
  expect(cleanedCallOptions(options)).toBe(options);
});

test("a model call keeps tool arguments, reasoning, ids and file bytes", () => {
  const call = {
    type: "tool-call",
    toolCallId: "id\u200b1",
    input: { q: "a\u200bb" },
  };
  const reasoning = { type: "reasoning", text: "a\u200bb" };
  const cleaned = cleanedCallOptions({
    prompt: [
      { role: "assistant", content: [call, reasoning] },
      {
        role: "user",
        content: [
          {
            type: "file",
            data: "a\u200bb",
            filename: "a\u200bb.pdf",
            mediaType: "application/pdf",
          },
        ],
      },
      {
        role: "tool",
        content: [
          {
            type: "tool-result",
            toolCallId: "id\u200b1",
            output: {
              type: "json",
              value: { "no\u200bte": ["x\u202ey", 3, null] },
            },
          },
          {
            type: "tool-result",
            toolCallId: "2",
            output: {
              type: "content",
              value: [{ type: "text", text: "a\u200bb" }],
            },
          },
          {
            type: "tool-result",
            toolCallId: "3",
            output: { type: "execution-denied", reason: "a\u200bb" },
          },
        ],
      },
    ],
  });
  expect(cleaned.prompt[0]?.content).toEqual([call, reasoning]);
  expect(cleaned.prompt[1]?.content).toEqual([
    {
      type: "file",
      data: "a\u200bb",
      filename: "ab.pdf",
      mediaType: "application/pdf",
    },
  ]);
  expect(cleaned.prompt[2]?.content).toEqual([
    {
      type: "tool-result",
      toolCallId: "id\u200b1",
      output: { type: "json", value: { note: ["x[U+202E]y", 3, null] } },
    },
    {
      type: "tool-result",
      toolCallId: "2",
      output: { type: "content", value: [{ type: "text", text: "ab" }] },
    },
    {
      type: "tool-result",
      toolCallId: "3",
      output: { type: "execution-denied", reason: "ab" },
    },
  ] as never);
});

test("a tool's descriptions are cleaned at any depth; its names, enums and defaults are not", () => {
  const schema = {
    type: "object",
    properties: {
      "a\u200b": {
        type: "string",
        description: "the\u2063 path",
        enum: ["a\u200bb"],
        default: "a\u200bb",
      },
    },
  };
  const tool = cleanedCallOptions({
    tools: [{ name: "n", description: "d\u200b", inputSchema: schema }],
  }).tools[0];
  expect(tool?.description).toBe("d");
  expect(tool?.inputSchema.properties["a\u200b"]).toEqual({
    ...schema.properties["a\u200b"],
    description: "the path",
  });
});

test("a run input keeps ids, arguments, picture bytes and a decision; text parts and file names are cleaned", () => {
  const assistant = {
    id: "a\u200b",
    role: "assistant",
    content: "o\u200bk",
    toolCalls: [
      {
        id: "c",
        type: "function",
        function: { name: "n", arguments: '{"q":"a\u200bb"}' },
      },
    ],
  };
  const picture = { type: "data", value: "a\u200bb", mimeType: "image/png" };
  const decision = { approved: true, note: "a\u200bb" };
  const sent = cleanedInput({
    threadId: "t",
    runId: "r",
    state: { s: "a\u200bb" },
    forwardedProps: { openbotRun: "a\u200bb" },
    messages: [
      assistant,
      {
        id: "u",
        role: "user",
        content: [
          { type: "text", text: "a\u200bb" },
          {
            type: "image",
            source: picture,
            metadata: { filename: "p\u200b.png" },
          },
        ],
      },
    ],
    resume: [
      { interruptId: "i", status: "resolved", payload: decision },
      { interruptId: "j", status: "resolved", payload: "a\u200bb" },
    ],
    tools: [],
    context: [],
  } as unknown as RunAgentInput);
  expect(sent.messages[0]).toEqual({ ...assistant, content: "ok" } as never);
  expect(sent.messages[1]?.content).toEqual([
    { type: "text", text: "ab" },
    { type: "image", source: picture, metadata: { filename: "p.png" } },
  ] as never);
  expect(sent.resume?.map((entry) => entry.payload)).toEqual([decision, "ab"]);
  expect(sent.state).toEqual({ s: "a\u200bb" });
  expect(sent.forwardedProps).toEqual({ openbotRun: "a\u200bb" });
});

test("a harness that repeats the input it was given does not bring the copy back", async () => {
  const input = {
    threadId: "t",
    runId: "r",
    messages: [{ id: "u", role: "user", content: "a\u200bb" }],
    tools: [],
    context: [],
    state: {},
    forwardedProps: {},
  } as unknown as RunAgentInput;
  const events = await firstValueFrom(
    cleanedRun(input, (sent) =>
      from([
        { type: EventType.RUN_STARTED, input: sent } as unknown as BaseEvent,
        {
          type: EventType.MESSAGES_SNAPSHOT,
          // The same message under another id, and one the harness rewrote.
          messages: [
            { id: "other", role: "user", content: "ab" },
            { id: "w", role: "user", content: "rewritten" },
          ],
        } as unknown as BaseEvent,
      ]),
    ).pipe(toArray()),
  );
  const [started, snapshot] = events as unknown as [
    { input: { messages: { content: string }[] } },
    { messages: { content: string }[] },
  ];
  expect(started.input.messages.map((m) => m.content)).toEqual(["a\u200bb"]);
  expect(snapshot.messages.map((m) => m.content)).toEqual([
    "a\u200bb",
    "rewritten",
  ]);
});

const userMessage = (id: string, content: unknown) => ({
  id,
  role: "user",
  content,
});

/** What the conversation holds after a harness answers `sent` with the messages `answer` makes of them. */
async function restored(
  messages: unknown[],
  answer: (sent: RunAgentInput["messages"]) => unknown[],
) {
  const [event] = await firstValueFrom(
    cleanedRun(
      {
        threadId: "t",
        runId: "r",
        messages,
        tools: [],
        context: [],
        state: {},
        forwardedProps: {},
      } as unknown as RunAgentInput,
      (sent) =>
        from([
          {
            type: EventType.MESSAGES_SNAPSHOT,
            messages: answer(sent.messages),
          } as unknown as BaseEvent,
        ]),
    ).pipe(toArray()),
  );
  return (
    event as unknown as { messages: { content: unknown }[] }
  ).messages.map((message) => message.content);
}

describe("putting the originals back", () => {
  const dirty = userMessage("d", "yes\u200b");
  const clean = userMessage("c", "yes");

  test.each([
    ["dirty first", [dirty, clean]],
    ["clean first", [clean, dirty]],
  ])("a message that was already clean stays clean (%s)", async (_n, list) => {
    expect(await restored(list, (sent) => sent)).toEqual(
      list.map((message) => message.content),
    );
  });

  test("two originals with one copy are not guessed at under new ids", async () => {
    for (const other of ["yes\u2063", "yes"]) {
      expect(
        await restored([dirty, userMessage("e", other)], (sent) =>
          sent.map((message) => ({ ...message, id: `new-${message.id}` })),
        ),
      ).toEqual(["yes", "yes"]);
    }
    // Under their own ids each gets its own back.
    expect(
      await restored([dirty, userMessage("e", "yes\u2063")], (sent) => sent),
    ).toEqual(["yes\u200b", "yes\u2063"]);
  });

  test("a harness's own new message with that text is left as it wrote it", async () => {
    expect(
      await restored([dirty], (sent) => [userMessage("own", "yes"), ...sent]),
    ).toEqual(["yes", "yes\u200b"]);
    // Renamed, then one of its own: the first is the echo.
    expect(
      await restored([dirty], () => [
        userMessage("renamed", "yes"),
        userMessage("own", "yes"),
      ]),
    ).toEqual(["yes\u200b", "yes"]);
  });

  test("keys in another order are still the same text", async () => {
    expect(
      await restored(
        [userMessage("u", [{ type: "text", text: "a\u200bb" }])],
        () => [userMessage("u", [{ text: "ab", type: "text" }])],
      ),
    ).toEqual([[{ type: "text", text: "a\u200bb" }]]);
  });
});

// ── through buildAgents ──────────────────────────────────────────────────────────────────────────

const HIDDEN = /[\u200b\u2063\u202e]/;
const ARGS = { path: "rep\u200bort\u202e.txt" };
const RESULT = "Dear\u200b you\u202e";

const ENVIRONMENT = [
  "OPENAI_BASE_URL",
  "ANTHROPIC_BASE_URL",
  "FREEDUET_PORT",
  "FREEDUET_ROUTER",
  "MANAGED_AGENT_AG_UI_URL",
] as const;
const before = new Map(ENVIRONMENT.map((key) => [key, process.env[key]]));
const stops: (() => unknown)[] = [];

afterEach(async () => {
  for (const [key, value] of before) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  for (const stop of stops.splice(0)) await stop();
});

function lookup(seen: unknown[], execute?: () => Promise<string>): GrantedTool {
  return {
    name: "lookup",
    description: "Read\u200b a file",
    parameters: z.object({ path: z.string().describe("the\u2063 path") }),
    execute: async (args: unknown) => {
      seen.push(args);
      return execute ? execute() : RESULT;
    },
    ref: "files/lookup",
  };
}

async function agentFor(
  agent: RegisteredAgent,
  tools: GrantedTool[],
  provider: "openai" | "anthropic" = "openai",
): Promise<AbstractAgent> {
  const agents = await buildAgents(
    [agent],
    { provider, defaultModel: "test-model" },
    "synthetic-model-key",
    undefined,
    async () => tools,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    async () => "Write\u200b briefly.",
    undefined,
    undefined,
    undefined,
    undefined,
    async () => "Remember:\u2063 the invoice.",
  );
  // The runtime clones before every run, so the clone is what has to clean.
  const clone = agents[agent.id]?.clone();
  if (!clone) throw new Error("no agent");
  return clone;
}

const BUILT_IN: RegisteredAgent = {
  id: "general-assistant",
  name: "General Assistant",
  type: "built_in",
  systemPrompt: "Be\u200b helpful.",
};

/** A provider that calls `lookup` with hidden characters in its arguments, then answers. */
async function provider() {
  const recorder = new LLMock();
  recorder.onToolResult("call-1", { content: "Done." });
  recorder.onMessage(/.*/, {
    toolCalls: [
      { id: "call-1", name: "lookup", arguments: JSON.stringify(ARGS) },
    ],
  });
  const url = await recorder.start();
  stops.push(() => recorder.stop());
  return { recorder, url };
}

const bodies = (recorder: LLMock) =>
  recorder.getRequests().map((request) => JSON.stringify(request.body));

describe("a built-in Bot", () => {
  test("its model reads no hidden character; the tool gets its exact arguments and the conversation stays as it was", async () => {
    const { recorder, url } = await provider();
    process.env.OPENAI_BASE_URL = url;
    const seen: unknown[] = [];
    const agent = await agentFor(BUILT_IN, [lookup(seen)]);
    agent.addMessage({ id: "u", role: "user", content: "Read\u200b it\u202e" });
    await agent.runAgent();

    const [first, second] = bodies(recorder);
    expect(bodies(recorder)).toHaveLength(2);
    expect(first).not.toMatch(HIDDEN);
    for (const read of [
      "Be helpful.",
      "Write briefly.",
      "Remember: the invoice.",
      "Read it[U+202E]",
      "Read a file",
    ])
      expect(first).toContain(read);
    expect(second).toContain("Dear you[U+202E]");

    expect(seen).toEqual([ARGS]);
    expect(agent.messages[0]?.content).toBe("Read\u200b it\u202e");
    expect(
      agent.messages.find((message) => message.role === "tool")?.content,
    ).toContain(RESULT);
    const call = agent.messages.find(
      (message) => message.role === "assistant" && message.toolCalls,
    );
    expect(
      JSON.parse(
        (call?.role === "assistant" &&
          call.toolCalls?.[0]?.function.arguments) ||
          "{}",
      ),
    ).toEqual(ARGS);
  });

  test("whose model call goes to agent-freeduet is sent as it is, so masking sees the text first", async () => {
    const recorder = new LLMock();
    recorder.onMessage(/.*/, { content: "Done." });
    const url = await recorder.start();
    stops.push(() => recorder.stop());
    process.env.FREEDUET_PORT = new URL(url).port;
    delete process.env.FREEDUET_ROUTER;
    process.env.ANTHROPIC_BASE_URL = `http://localhost:${new URL(url).port}/v1`;
    const agent = await agentFor(BUILT_IN, [], "anthropic");
    agent.addMessage({ id: "u", role: "user", content: "key\u200bsk-test" });
    await agent.runAgent();
    expect(bodies(recorder)).toHaveLength(1);
    expect(bodies(recorder)[0]).toContain("key\u200bsk-test");
  });
});

/** A harness that asks for `lookup` once, then repeats its input as a snapshot and answers. */
function harness() {
  const received: RunAgentInput[] = [];
  const server = Bun.serve({
    port: 0,
    async fetch(request) {
      const input = (await request.json()) as RunAgentInput;
      received.push(input);
      const base = { threadId: input.threadId, runId: input.runId };
      const events: unknown[] = [{ type: "RUN_STARTED", ...base }];
      if (!input.messages.some((message) => message.role === "tool"))
        events.push(
          {
            type: "TOOL_CALL_START",
            toolCallId: "call-1",
            toolCallName: "lookup",
          },
          {
            type: "TOOL_CALL_ARGS",
            toolCallId: "call-1",
            delta: JSON.stringify(ARGS),
          },
          { type: "TOOL_CALL_END", toolCallId: "call-1" },
        );
      else
        events.push({
          type: "MESSAGES_SNAPSHOT",
          messages: input.messages.filter(
            (message) => message.role !== "system",
          ),
        });
      events.push({ type: "RUN_FINISHED", ...base });
      return new Response(
        events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""),
        { headers: { "content-type": "text/event-stream" } },
      );
    },
  });
  stops.push(() => server.stop(true));
  return { received, endpoint: `http://127.0.0.1:${server.port}/` };
}

const remote = (endpoint: string): RegisteredAgent => ({
  id: "outside",
  name: "Outside",
  type: "remote_ag_ui",
  endpoint,
  standingMessage: {
    id: "standing-role:outside",
    role: "system",
    content: "You\u200b help.",
  },
});

async function runRemote(endpoint: string, tools: GrantedTool[]) {
  const agent = await agentFor(remote(endpoint), tools);
  agent.addMessage({ id: "u", role: "user", content: "Read\u200b it\u202e" });
  await agent.runAgent({
    context: [{ description: "Page", value: "con\u200btext" }],
  });
  return agent;
}

describe("another harness", () => {
  test("it gets no hidden character; the tool gets its exact arguments and the conversation stays as it was", async () => {
    const { received, endpoint } = harness();
    const seen: unknown[] = [];
    const agent = await runRemote(endpoint, [lookup(seen)]);

    expect(received).toHaveLength(2);
    const [first, second] = received as [RunAgentInput, RunAgentInput];
    // A granted tool is run by the server over the run itself, so it is not named for the harness to call back.
    expect(first.forwardedProps.openbotDeploymentTools).toEqual([]);
    const read = JSON.stringify([first.messages, first.context, first.tools]);
    expect(read).not.toMatch(HIDDEN);
    for (const text of [
      "You help.",
      "Remember: the invoice.",
      "Read it[U+202E]",
      "context",
      "Read a file",
      "the path",
    ])
      expect(read).toContain(text);
    expect(
      second.messages.find((message) => message.role === "tool")?.content,
    ).toBe("Dear you[U+202E]");
    // The call's arguments go back as the harness wrote them.
    const call = second.messages.find(
      (message) => message.role === "assistant",
    );
    expect(
      call?.role === "assistant" && call.toolCalls?.[0]?.function.arguments,
    ).toBe(JSON.stringify(ARGS));

    expect(seen).toEqual([ARGS]);
    // After the harness's snapshot of the cleaned copy.
    expect(
      agent.messages.find((message) => message.role === "user")?.content,
    ).toBe("Read\u200b it\u202e");
    expect(
      agent.messages.find((message) => message.role === "tool")?.content,
    ).toBe(RESULT);
  });

  test("an action held for approval keeps its exact arguments and the conversation as it was", async () => {
    const { endpoint } = harness();
    const waiting: {
      kind: string;
      continuation?: { args: unknown; messages: { content?: unknown }[] };
    } = { kind: "approval" };
    await runRemote(endpoint, [
      lookup([], async () => {
        throw new HeadlessToolSuspension("Waiting.", waiting);
      }),
    ]);
    expect(waiting.continuation?.args).toEqual(ARGS);
    expect(
      waiting.continuation?.messages.map((message) => message.content),
    ).toContain("Read\u200b it\u202e");
  });

  test("agent-freeduet gets the run as it is: it cleans and masks itself", async () => {
    const { received, endpoint } = harness();
    process.env.MANAGED_AGENT_AG_UI_URL = endpoint;
    delete process.env.FREEDUET_ROUTER;
    await runRemote(endpoint, [lookup([])]);
    expect(
      received[0]?.messages.find((message) => message.role === "user")?.content,
    ).toBe("Read\u200b it\u202e");
    expect(
      received[1]?.messages.find((message) => message.role === "tool")?.content,
    ).toBe(RESULT);
  });

  test("which addresses count as agent-freeduet", () => {
    const managed = { MANAGED_AGENT_AG_UI_URL: "http://host.example:9000/" };
    expect(servedByFreeDuet("http://host.example:9000", managed)).toBe(true);
    expect(servedByFreeDuet("http://agent-freeduet:4230/", {})).toBe(true);
    expect(servedByFreeDuet("http://localhost:4230/", {})).toBe(true);
    expect(servedByFreeDuet("http://127.0.0.2:4230/", {})).toBe(true);
    expect(servedByFreeDuet("http://192.168.1.5:4230/", {})).toBe(false);
    expect(servedByFreeDuet("http://localhost:4201/ag-ui", managed)).toBe(
      false,
    );
    expect(
      servedByFreeDuet("http://localhost:4230/", { FREEDUET_ROUTER: "off" }),
    ).toBe(false);
  });
});

describe("the morning brief's sorting of mail", () => {
  test("reads the mail without hidden characters, unless agent-freeduet answers", async () => {
    const prompts: string[] = [];
    const complete = async (prompt: string) => {
      prompts.push(prompt);
      return "{}";
    };
    await cleanedCompleter(complete, "openai", {})("Subject: pay\u200b now");
    await cleanedCompleter(complete, "anthropic", {
      ANTHROPIC_BASE_URL: "http://localhost:4230/v1",
    })("Subject: pay\u200b now");
    await cleanedCompleter(complete, "anthropic", {
      ANTHROPIC_BASE_URL: "http://127.0.0.1:4230",
    })("Subject: pay\u200b now");
    expect(prompts).toEqual([
      "Subject: pay now",
      "Subject: pay\u200b now",
      "Subject: pay\u200b now",
    ]);
  });

  test("is what the server wires to it", () => {
    const wiring = readFileSync(
      join(import.meta.dir, "../src/index.ts"),
      "utf8",
    );
    expect(wiring).toContain(
      "complete: cleanedCompleter(chooseSkills, runtimeModel.provider),",
    );
  });
});
