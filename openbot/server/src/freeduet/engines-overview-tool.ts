/**
 * Rex's one read tool: `engines_overview` (D374). It lets the model trainer read what the Engines page shows, so
 * that he does not need the person to paste the page.
 *
 * BUILT LIKE Dax's tools (dax-tools.ts): a factory the server calls for one person and one member. It returns the
 * tool to ONE member, Rex (`REX_MEMBER_ID`), and an empty list to everybody else.
 *
 * READ ONLY, AND IT ASKS FOR NOTHING, BY CONSTRUCTION. A server tool reaches the approval gate only when its own
 * code calls the gate; this file imports no approval code, so a call never opens a card. It makes three GET requests
 * (`readAgent`, `readProviders`, `readUsage` of engines-routes.ts) and writes nothing: no engine, order, mode, key or
 * card can change from here.
 *
 * SAME AUTHORITY AS THE PAGE. The Engines page is for administrators, so the tool answers only when the person whose
 * turn it is would be an administrator (`isAdmin`); otherwise it says so in one sentence and reads nothing.
 *
 * WHAT LEAVES. Only the reduced types of engines-routes.ts, spelled out field by field below: a card's name, kind,
 * on/off, model, "has a key: yes/no", the members that may use it; each member's chain, mode and whether the order is
 * the person's own; each engine's state; the last seven days of tokens and seconds. It never copies an address, a key,
 * a path or a raw field of the agent's answer, because it builds the text from named fields and not from the objects.
 */
import type { GrantedTool } from "@openbot/toolkit/granted-tool";
import { z } from "zod";
import type { AuditInitiator } from "../audit";
import type { EngineChoices } from "./engine-choices";
import {
  type EnginesReach,
  type MemberSummary,
  type ProviderId,
  type ProviderView,
  readAgent,
  readProviders,
  readUsage,
  type TokenCounts,
  type TokenRow,
  viewOf,
} from "./engines-routes";

export const ENGINES_OVERVIEW_TOOL = "engines_overview";
/** Rex, the model trainer: the id of his entry in agents.yaml. */
export const REX_MEMBER_ID = "trainer";

/** The name each card shows on the Engines page (app/src/freeduet/engines-providers-text.ts, `PROVIDER_TEXT`). */
export const PROVIDER_NAMES: Record<ProviderId, string> = {
  ollama: "Ollama",
  llamacpp: "llama.cpp server",
  lmstudio: "LM Studio",
  freellmapi: "FreeLLMAPI (router on your computer)",
  groq: "Groq",
  google: "Google AI Studio",
  kilo: "Kilo Gateway",
  anonrouter: "AnonRouter",
  zai: "Z.ai (GLM)",
  mistral: "Mistral",
  openrouter: "OpenRouter",
  cloudflare: "Cloudflare Workers AI",
  cerebras: "Cerebras",
  "anthropic-api": "Anthropic API",
  "kimi-api": "Kimi (Moonshot)",
  "mistral-api": "Mistral (paid models)",
  xai: "Grok (xAI)",
  "openai-api": "OpenAI API",
  "zai-paid": "Z.ai (paid models)",
  "google-paid": "Google AI (paid)",
};

const KIND_WORDS: Record<ProviderView["tag"], string> = {
  local: "local",
  router: "router on your computer",
  free: "free cloud",
  trial: "trial (needs a card)",
  paid: "paid",
};

const UNAVAILABLE = {
  off: "The engines are switched off in this installation, so there is nothing to read.",
  not_set_up:
    "No engine service is set up in this installation, so there is nothing to read.",
  unreachable:
    "FreeDuet's engine service did not answer, so the Engines page cannot be read now. Ask the person to try again in a minute.",
} as const;
const NOT_ADMIN =
  "The Engines page is for the administrator of this installation, so it is not read for this person. Nothing was read.";

/** An engine's name is free text in the person's engines file: an address or a user@host in it is not passed on. */
const scrub = (text: string) =>
  text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S*/gi, "[removed]")
    .replace(/\S+@\S+/g, "[removed]");

/**
 * What the Engines page calls an engine row (D376; app/src/freeduet/engines-text.ts, `readableEngineName`): a member or assistant
 * route of a card (`openrouter-member`, `llamacpp-assist`) takes the card's title, the local models' row is "Local models", and
 * any other engine keeps the server's name (scrubbed). The id stands in only when the server sent no name.
 */
export function engineTitle(id: string, serverName: string): string {
  if (id === "local-models") return "Local models";
  const card = /^(.+)-(member|assist)$/.exec(id)?.[1];
  return card !== undefined && Object.hasOwn(PROVIDER_NAMES, card)
    ? PROVIDER_NAMES[card as ProviderId]
    : scrub(serverName);
}

const parameters = z.object({}).strict();

export type EnginesOverviewDependencies = {
  reach: () => EnginesReach;
  /** The person's own choices of mode, read as the Engines page reads them. */
  choices?: Pick<EngineChoices, "current">;
  /** Whether the person whose turn it is is an administrator (the page's rule). */
  isAdmin: (ownerUserId: string) => Promise<boolean>;
};

const counts = (c: TokenCounts) => ({
  turns: c.turns,
  input_tokens: c.inputTokens,
  output_tokens: c.outputTokens,
  seconds: c.seconds,
});

/** A usage row names its engine as the Engines page does (D387): an id such as `openrouter-member` is never what a member repeats. */
const usageRow = (row: TokenRow, names: Map<string, string>) => ({
  ...(row.member ? { member: row.member } : {}),
  engine: names.get(row.engine) ?? engineTitle(row.engine, row.engine),
  ...counts(row.week),
});

function memberLine(view: MemberSummary, names: Map<string, string>) {
  const named = (id: string) => names.get(id) ?? id;
  return {
    member: view.id,
    chain: view.chain.map(named),
    order: view.ownOrder ? "the person's own order (D115)" : "automatic order",
    mode: view.mode === "ask-first" ? "ask first" : "automatic",
    mode_chosen_by_person: view.chosen,
    ...(view.pin ? { pinned_to: named(view.pin) } : {}),
    not_run: view.leftOut.map((item) => ({
      engine: named(item.id),
      why: item.why,
    })),
  };
}

function cardLine(card: ProviderView) {
  const members = card.useFor
    ? { chosen: card.useFor.chosen, may_choose_from: card.useFor.available }
    : card.forMembers
      ? "every member"
      : "none";
  return {
    name: PROVIDER_NAMES[card.id],
    kind: KIND_WORDS[card.tag],
    on: card.enabled,
    model: card.model || null,
    has_a_key: card.keySaved,
    needs_a_key: card.needsKey,
    ...(card.blocked ? { blocked: card.blocked } : {}),
    members_may_use: members,
  };
}

/** The Engines page as plain JSON text. Exported for tests. */
export async function enginesOverview(
  deps: Pick<EnginesOverviewDependencies, "reach" | "choices">,
): Promise<string> {
  const reach = deps.reach();
  const agent = await readAgent(reach);
  if (agent.reading.reason !== null) return UNAVAILABLE[agent.reading.reason];
  const saved = deps.choices?.current() ?? {
    state: "unreadable" as const,
  };
  const names = new Map(
    agent.reading.engines.map((e) => [e.id, engineTitle(e.id, e.name)]),
  );
  const [cards, usage] = await Promise.all([
    readProviders(reach),
    readUsage(reach),
  ]);
  return JSON.stringify({
    source:
      "the Engines page, read now; read only, nothing here can be changed from this tool",
    engines: agent.reading.engines.map((engine) => ({
      name: engineTitle(engine.id, engine.name),
      kind: engine.kind,
      state: engine.state,
      ...(engine.until ? { limited_until: engine.until } : {}),
      ...(engine.refusal ? { not_run_because: engine.refusal } : {}),
    })),
    members: agent.members.map((member) =>
      memberLine(viewOf(member, saved), names),
    ),
    cards: cards
      ? cards.providers.map(cardLine)
      : "The cards could not be read now.",
    usage:
      usage.reason === null
        ? {
            window: "last 7 days, UTC",
            per_member_and_engine: usage.rows
              .filter((row) => row.week.turns > 0)
              .map((row) => usageRow(row, names)),
            per_engine: usage.engines
              .filter((row) => row.week.turns > 0)
              .map((row) => usageRow(row, names)),
            ...(usage.problem
              ? { note: "The counter file could not be read fully." }
              : {}),
          }
        : "The token counter could not be read now.",
  });
}

export function enginesOverviewTools(deps: EnginesOverviewDependencies) {
  return async ({
    ownerUserId,
    agentId,
    initiator,
  }: {
    ownerUserId: string;
    agentId: string;
    initiator: AuditInitiator;
  }): Promise<GrantedTool[]> => {
    if (agentId !== REX_MEMBER_ID) return [];
    return [
      {
        name: ENGINES_OVERVIEW_TOOL,
        ref: `freeduet/${ENGINES_OVERVIEW_TOOL}`,
        description:
          "Read the Engines page: each engine card (name, kind, on or off, model, whether a key is saved, which members may use it), each member's engines in order and whether that order is the person's own, the state of each engine, and the last 7 days of tokens and seconds per member and engine. It is a read: it changes nothing and asks for no approval. It does not hold test reports.",
        parameters,
        initiator,
        async execute() {
          try {
            if (!(await deps.isAdmin(ownerUserId))) return NOT_ADMIN;
            return await enginesOverview(deps);
          } catch {
            return UNAVAILABLE.unreachable;
          }
        },
      },
    ];
  };
}
