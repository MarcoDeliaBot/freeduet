import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { PAPER_ALLOWLIST, PAPER_LIMITS } from "../src/freeduet/dax-paper";
import {
  DAX_ROUTINE_CRON,
  DAX_ROUTINE_INSTRUCTION,
} from "../src/freeduet/dax-routine";
import { DAX_TOOLS } from "../src/freeduet/dax-tools";

/**
 * D309: Dax, the member, as the package writes him: his prompt says what the code enforces, the routine
 * template is the one Iris's prompt carries word for word, and nothing runs by default.
 */

const root = join(import.meta.dir, "../..");
const agents = (
  parse(readFileSync(join(root, "examples/freeduet/agents.yaml"), "utf8")) as {
    agents: { id: string; system_prompt: string; skills?: string[] }[];
  }
).agents;
const flat = (id: string) =>
  String(agents.find((agent) => agent.id === id)?.system_prompt ?? "").replace(
    /\s+/g,
    " ",
  );

describe("Dax's prompt says what the tools enforce", () => {
  const dax = flat("markets");

  test("it names exactly the three tools and the allowlist and limits of the code", () => {
    for (const tool of DAX_TOOLS) expect(dax).toContain(tool);
    for (const instrument of PAPER_ALLOWLIST) expect(dax).toContain(instrument);
    expect(dax).toContain(
      `(${PAPER_LIMITS.maxOrderNotional.toLocaleString("en-US")} USDT an order, ${PAPER_LIMITS.maxPositionNotional.toLocaleString("en-US")} in one coin, ${PAPER_LIMITS.maxOrdersPer24h} orders a day)`,
    );
  });

  test("it has no real order tool, no leverage, no short sale and no advice to anyone else", () => {
    expect(dax).toContain("You have no tool that places a real order");
    expect(dax).toContain(
      "never use leverage, margin, futures, options or any short sale",
    );
    expect(dax).toContain(
      "never tell another person what to buy, sell or hold",
    );
    expect(dax).toContain("Simulated orders ask for no card");
  });

  test("it creates no routine, and the four-hour check is off until the person allows it", () => {
    expect(dax).toContain("You create no routine.");
    expect(dax).toContain(
      "it is off until they allow it, and it spends the person's engine requests",
    );
  });
});

describe("the routine template", () => {
  test("Iris's prompt carries the instruction and the schedule word for word, and offers it only when asked", () => {
    const iris = flat("freeduet");
    expect(iris).toContain(`"${DAX_ROUTINE_INSTRUCTION}"`);
    expect(iris).toContain(`the schedule ${DAX_ROUTINE_CRON}`);
    expect(iris).toContain(
      "Dax's market check is off until the person asks for it, and you never offer it unprompted.",
    );
    expect(iris).toContain("a card will ask them to allow the routine");
  });

  test("it is every four hours, within the most a routine may run (every 15 minutes), and states no schedule in the instruction", () => {
    expect(DAX_ROUTINE_CRON).toBe("0 */4 * * *");
    expect(DAX_ROUTINE_INSTRUCTION).not.toMatch(/\bevery\b|\bcron\b|\*/);
    expect(DAX_ROUTINE_INSTRUCTION.startsWith("Market check.")).toBe(true);
  });

  test("nothing creates it: no code in the server imports the template except the tests", () => {
    const { readdirSync } = require("node:fs") as typeof import("node:fs");
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (
          path.endsWith(".ts") &&
          readFileSync(path, "utf8").includes("dax-routine")
        )
          hits.push(path);
      }
    };
    walk(join(root, "server/src"));
    expect(hits).toEqual([]);
  });
});

describe("the member", () => {
  test("holds his four skills, and Iris and Leo name him", () => {
    expect(agents.find((agent) => agent.id === "markets")?.skills).toEqual([
      "market-note",
      "bull-bear",
      "risk-check",
      "trade-journal",
    ]);
    expect(flat("creator")).toContain("Dax, markets analyst");
    expect(flat("freeduet")).toContain(
      "crypto markets and trading in a simulation with no real money to Dax",
    );
  });
});
