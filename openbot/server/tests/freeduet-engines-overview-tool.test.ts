/**
 * D374: Rex's `engines_overview`. It reads the Engines page (agent-freeduet's engines, panel and usage answers) and
 * answers as text; it is held by Rex only, asks for nothing, and never passes on a key, an address or a field it did
 * not name. The fake agent below holds secret-looking marker values in every place a real one might.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { EngineChoices } from "../src/freeduet/engine-choices";
import {
  ENGINES_OVERVIEW_TOOL,
  enginesOverviewTools,
  PROVIDER_NAMES,
  REX_MEMBER_ID,
} from "../src/freeduet/engines-overview-tool";
import {
  AGENT_TOKEN_HEADER,
  type EnginesReach,
  PROVIDER_IDS,
} from "../src/freeduet/engines-routes";

const TOKEN = "agent-token-marker-91c2";
const KEY = "sk-key-marker-5f0e7a";
const SECRET_URL = "https://user:pw-marker-33@internal.example/v1";

const counts = (turns: number, seconds: number) => ({
  turns,
  reported_turns: turns,
  input_tokens: turns * 100,
  output_tokens: turns * 10,
  cache_read_tokens: 0,
  cache_write_tokens: 0,
  seconds,
});

function agentAnswer(path: string): unknown {
  if (path === "/engines")
    return {
      choices_version: 1,
      engines: [
        {
          id: "claude",
          label: "Claude Code",
          kind: "cli",
          state: "ready",
          api_key: KEY,
          base_url: SECRET_URL,
        },
        {
          id: "groq",
          label: "Groq",
          kind: "openai-compatible",
          state: "open",
          last_failure_kind: "usage_limit",
          limited_until: "2026-12-16T10:00:00Z",
        },
        {
          id: "ollama",
          label: "Ollama",
          kind: "openai-compatible",
          state: "ready",
        },
      ],
      members: [
        {
          id: "basil",
          chain: ["claude", "ollama"],
          mode: "automatic",
          own_order: false,
          key: KEY,
        },
        {
          id: "otto",
          chain: ["ollama", "claude"],
          mode: "ask-first",
          own_order: true,
          left_out: [{ id: "groq", why: "disabled" }],
        },
      ],
    };
  if (path === "/engines/panel")
    return {
      providers: [
        {
          id: "groq",
          tag: "free",
          enabled: true,
          baseUrl: SECRET_URL,
          model: "llama-3.1-8b-instant",
          keySaved: true,
          needsKey: true,
          cloud: true,
          forMembers: true,
          forAssistants: false,
          key: KEY,
          useFor: { available: ["basil", "otto"], chosen: ["basil"] },
        },
        {
          id: "ollama",
          tag: "local",
          enabled: true,
          baseUrl: "http://localhost:11434/v1",
          model: "qwen3",
          keySaved: false,
          needsKey: false,
          cloud: false,
          forMembers: true,
          forAssistants: true,
          useFor: null,
        },
      ],
    };
  if (path === "/engines/usage")
    return {
      rows: [
        {
          member: "basil",
          engine: "ollama",
          class: "local",
          today: counts(1, 5),
          week: counts(7, 321),
        },
        {
          member: "otto",
          engine: "claude",
          class: "login",
          today: counts(0, 0),
          week: counts(0, 0),
        },
      ],
      engines: [
        {
          engine: "ollama",
          class: "local",
          today: counts(1, 5),
          week: counts(7, 321),
        },
      ],
      daily: [],
      problem: false,
    };
  return null;
}

function reachWith(
  answer: (path: string) => unknown = agentAnswer,
  seen: { path: string; method: string; token: string | null }[] = [],
): EnginesReach {
  return {
    environment: {},
    managedAgent: { endpoint: new URL("http://agent.test/"), token: TOKEN },
    fetch: (async (url: URL | string, init?: RequestInit) => {
      const path = new URL(String(url)).pathname;
      seen.push({
        path,
        method: init?.method ?? "GET",
        token: new Headers(init?.headers).get(AGENT_TOKEN_HEADER),
      });
      const body = answer(path);
      return body === null
        ? new Response("{}", { status: 404 })
        : new Response(JSON.stringify(body), { status: 200 });
    }) as unknown as typeof fetch,
  };
}

const choices = {
  current: () => ({
    state: "ok",
    members: new Map([["basil", { mode: "ask-first" }]]),
  }),
} as unknown as Pick<EngineChoices, "current">;
const initiator = { kind: "person" } as const;
const build = (reach: EnginesReach, isAdmin = async () => true) =>
  enginesOverviewTools({ reach: () => reach, choices, isAdmin });
const rexTool = async (reach: EnginesReach, isAdmin?: () => Promise<boolean>) =>
  (
    await build(
      reach,
      isAdmin,
    )({ ownerUserId: "p", agentId: REX_MEMBER_ID, initiator })
  )[0];

describe("what the tool returns", () => {
  test("cards, chains, states and usage, as the page shows them", async () => {
    const seen: { path: string; method: string; token: string | null }[] = [];
    const out = String(
      await (await rexTool(reachWith(agentAnswer, seen)))?.execute({}),
    );
    const text = JSON.parse(out);
    expect(text.cards).toEqual([
      {
        name: "Groq",
        kind: "free cloud",
        on: true,
        model: "llama-3.1-8b-instant",
        has_a_key: true,
        needs_a_key: true,
        members_may_use: {
          chosen: ["basil"],
          may_choose_from: ["basil", "otto"],
        },
      },
      {
        name: "Ollama",
        kind: "local",
        on: true,
        model: "qwen3",
        has_a_key: false,
        needs_a_key: false,
        members_may_use: "every member",
      },
    ]);
    expect(text.members).toEqual([
      {
        member: "basil",
        chain: ["Claude Code", "Ollama"],
        order: "automatic order",
        mode: "ask first",
        mode_chosen_by_person: true,
        not_run: [],
      },
      {
        member: "otto",
        chain: ["Ollama", "Claude Code"],
        order: "the person's own order (D115)",
        mode: "ask first",
        mode_chosen_by_person: false,
        not_run: [{ engine: "Groq", why: "disabled" }],
      },
    ]);
    const states = Object.fromEntries(
      text.engines.map((e: { name: string }) => [e.name, e]),
    );
    expect(states["Claude Code"].state).toBe("ready");
    expect(states.Groq).toMatchObject({
      state: "limited",
      limited_until: "2026-12-16T10:00:00.000Z",
    });
    expect(text.usage.per_member_and_engine).toEqual([
      {
        member: "basil",
        engine: "Ollama",
        turns: 7,
        input_tokens: 700,
        output_tokens: 70,
        seconds: 321,
      },
    ]);
    expect(text.usage.per_engine[0]).toMatchObject({
      engine: "Ollama",
      seconds: 321,
    });
    // Read only: three GETs, each with the token to the one address, and nothing else.
    expect(seen.map((call) => call.method)).toEqual(["GET", "GET", "GET"]);
    expect(seen.map((call) => call.path).sort()).toEqual([
      "/engines",
      "/engines/panel",
      "/engines/usage",
    ]);
    expect(seen.every((call) => call.token === TOKEN)).toBe(true);
  });

  test("no key, no address and no field it did not name leaves, whatever the agent sent", async () => {
    const out = String(await (await rexTool(reachWith()))?.execute({}));
    for (const marker of [
      KEY,
      "pw-marker-33",
      "internal.example",
      TOKEN,
      "11434",
      "localhost",
    ])
      expect(out).not.toContain(marker);
    expect(out).not.toMatch(/api_key|base_url|baseUrl/);
  });

  test("D387: usage rows name the engine as the page does, never by its id", async () => {
    const reach = reachWith((path) => {
      const body = agentAnswer(path) as { rows?: Record<string, unknown>[] };
      if (path === "/engines/usage" && body.rows) {
        const week = counts(3, 9);
        for (const engine of ["openrouter-member", "local-models"])
          body.rows.push({
            member: "basil",
            engine,
            class: "free",
            today: week,
            week,
          });
      }
      return body;
    });
    const text = JSON.parse(String(await (await rexTool(reach))?.execute({})));
    const named = text.usage.per_member_and_engine.map(
      (row: { engine: string }) => row.engine,
    );
    expect(named).toContain("OpenRouter");
    expect(named).toContain("Local models");
    expect(JSON.stringify(text.usage)).not.toContain("openrouter-member");
    expect(JSON.stringify(text.usage)).not.toContain("local-models");
  });

  test("D376: chain entries are the card titles the page shows, not engine ids, and no key or address comes with them", async () => {
    const reach = reachWith((path) => {
      const body = agentAnswer(path) as {
        engines?: Record<string, unknown>[];
        members?: { chain: string[] }[];
      };
      if (path === "/engines" && body.engines && body.members) {
        for (const id of [
          "openrouter-member",
          "local-models",
          "llamacpp-member",
          "mystery-engine",
        ])
          body.engines.push({
            id,
            label: id === "mystery-engine" ? "Mystery" : id,
            kind: "openai-compatible",
            state: "ready",
            api_key: KEY,
            base_url: SECRET_URL,
          });
        body.members[0].chain = [
          "claude",
          "openrouter-member",
          "local-models",
          "llamacpp-member",
          "mystery-engine",
        ];
      }
      return body;
    });
    const out = String(await (await rexTool(reach))?.execute({}));
    const parsed = JSON.parse(out);
    expect(parsed.members[0].chain).toEqual([
      "Claude Code",
      "OpenRouter",
      "Local models",
      "llama.cpp server",
      "Mystery",
    ]);
    for (const id of ["openrouter-member", "local-models", "llamacpp-member"])
      expect(out).not.toContain(id);
    for (const marker of [KEY, "pw-marker-33", "internal.example"])
      expect(out).not.toContain(marker);
  });

  test("a name that is an address is not passed on", async () => {
    const reach = reachWith((path) => {
      const body = agentAnswer(path) as { engines?: { label: string }[] };
      if (path === "/engines" && body.engines)
        body.engines[0].label = `Mine ${SECRET_URL} x`;
      return body;
    });
    const out = String(await (await rexTool(reach))?.execute({}));
    expect(out).not.toContain("pw-marker-33");
    expect(out).toContain("[removed]");
  });
});

describe("failure and authority", () => {
  test("agent-freeduet unreachable: one plain sentence, no stack trace", async () => {
    const reach: EnginesReach = {
      ...reachWith(),
      fetch: (async () => {
        throw new Error("connect ECONNREFUSED 10.0.0.9:4230 at stack frame");
      }) as unknown as typeof fetch,
    };
    const out = String(await (await rexTool(reach))?.execute({}));
    expect(out).toBe(
      "FreeDuet's engine service did not answer, so the Engines page cannot be read now. Ask the person to try again in a minute.",
    );
    expect(out).not.toMatch(/ECONNREFUSED|10\.0\.0\.9|at stack/);
  });

  test("engines switched off: one plain sentence", async () => {
    const reach = { ...reachWith(), environment: { FREEDUET_ROUTER: "off" } };
    expect(String(await (await rexTool(reach))?.execute({}))).toContain(
      "switched off",
    );
  });

  test("a person who is not an administrator reads nothing", async () => {
    const seen: { path: string; method: string; token: string | null }[] = [];
    const out = String(
      await (
        await rexTool(reachWith(agentAnswer, seen), async () => false)
      )?.execute({}),
    );
    expect(out).toContain("administrator");
    expect(seen).toEqual([]);
  });

  test("an error in the admin check is a plain sentence too", async () => {
    const out = String(
      await (
        await rexTool(reachWith(), async () => {
          throw new Error("boom stack");
        })
      )?.execute({}),
    );
    expect(out).not.toContain("boom");
  });
});

describe("only Rex holds it, and it asks for nothing", () => {
  test("Rex holds exactly one tool, named as a read", async () => {
    const tools = await build(reachWith())({
      ownerUserId: "p",
      agentId: REX_MEMBER_ID,
      initiator,
    });
    expect(tools.map((tool) => tool.name)).toEqual([ENGINES_OVERVIEW_TOOL]);
    expect(tools[0].ref).toBe(`freeduet/${ENGINES_OVERVIEW_TOOL}`);
    expect(tools[0].parameters.safeParse({}).success).toBe(true);
    expect(
      tools[0].parameters.safeParse({ provider: "groq", key: "x" }).success,
    ).toBe(false);
  });

  test("no other member of the package is given it", async () => {
    const file = join(import.meta.dir, "../../examples/freeduet/agents.yaml");
    const ids = (
      parse(readFileSync(file, "utf8")) as { agents: { id: string }[] }
    ).agents.map((a) => a.id);
    expect(ids).toContain(REX_MEMBER_ID);
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids.filter((id) => id !== REX_MEMBER_ID))
      expect(
        await build(reachWith())({ ownerUserId: "p", agentId: id, initiator }),
      ).toEqual([]);
  });

  test("the tool's file imports no approval code and calls no write route", () => {
    const source = readFileSync(
      join(import.meta.dir, "../src/freeduet/engines-overview-tool.ts"),
      "utf8",
    );
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    const imports = code.match(/from "[^"]+"/g) ?? [];
    expect(imports.join(" ")).not.toMatch(/approvals|policy|gate/i);
    expect(code).not.toMatch(/\b(PUT|POST|DELETE|PATCH)\b/);
    expect(code).not.toContain("setMode");
  });

  test("every provider card has the name the page shows", () => {
    for (const id of PROVIDER_IDS)
      expect(PROVIDER_NAMES[id].length).toBeGreaterThan(0);
    const page = readFileSync(
      join(import.meta.dir, "../../app/src/freeduet/engines-providers-text.ts"),
      "utf8",
    );
    for (const id of PROVIDER_IDS)
      expect(page).toContain(`name: ${JSON.stringify(PROVIDER_NAMES[id])}`);
  });

  test("Rex's prompt names the tool and still asks for reports", () => {
    const file = join(import.meta.dir, "../../examples/freeduet/agents.yaml");
    const rex = (
      parse(readFileSync(file, "utf8")) as {
        agents: { id: string; system_prompt: string }[];
      }
    ).agents.find((a) => a.id === REX_MEMBER_ID);
    const prompt = String(rex?.system_prompt).replace(/\s+/g, " ");
    expect(prompt).toContain(ENGINES_OVERVIEW_TOOL);
    expect(prompt).toContain("-public.md");
    expect(prompt).toContain(
      "you never change an engine".replace("you", "You"),
    );
  });
});
