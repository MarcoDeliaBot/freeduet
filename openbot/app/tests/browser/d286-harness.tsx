/**
 * D286 harness: the real Engines page (`FreeDuetEngines`) with the network stubbed, served by Vite for
 * `d286-preview.ts`; never part of the app build.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { FreeDuetEngines } from "@/freeduet/engines-section";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import "@/styles.css";

const counts = (input: number, output: number) => ({
  turns: 3,
  reportedTurns: 3,
  inputTokens: input,
  outputTokens: output,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  seconds: 12,
});
const card = (id: string, tag: string, over: Record<string, unknown> = {}) => ({
  id,
  tag,
  enabled: false,
  baseUrl: `https://api.${id}.test/v1`,
  model: "",
  keySaved: false,
  needsKey: tag !== "local",
  cloud: tag !== "local",
  forMembers: false,
  forAssistants: tag !== "paid",
  blocked: tag === "paid" ? "paid" : null,
  addressFixed: true,
  useFor: null,
  ...over,
});
const providers = [
  card("ollama", "local", {
    enabled: true,
    model: "qwen2.5:7b",
    forMembers: true,
    addressFixed: false,
  }),
  card("groq", "free", {
    enabled: true,
    keySaved: true,
    model: "llama-3.1-8b-instant",
  }),
  card("google", "free"),
  card("zai", "free", { keySaved: true, model: "glm-4.7-flash" }),
  card("mistral", "free"),
  card("anthropic-api", "paid"),
  card("xai", "paid"),
  card("openai-api", "paid"),
  card("zai-paid", "paid"),
  card("google-paid", "paid"),
];
const chain = (...ids: string[]) => ({
  chain: ids,
  leftOut: [],
  mode: "automatic",
  fileMode: "automatic",
  chosen: false,
  pin: null,
  ownOrder: false,
  recommendedChain: ids,
});
const team: [string, string, string[]][] = [
  ["freeduet", "Iris", ["claude-code", "ollama-member", "groq-assist"]],
  ["creator", "Leo", ["claude-code", "ollama-member"]],
  ["inbox", "Otto", ["claude-code", "groq-assist"]],
  ["writer", "Wren", ["claude-code", "ollama-member"]],
];
const engine = (id: string, name: string, kind: string) => ({
  id,
  name,
  kind,
  state: "ready",
  until: null,
  refusal: null,
});
const reading = {
  reason: null,
  engines: [
    engine("claude-code", "Claude Code", "cli"),
    engine("ollama-member", "Ollama", "anthropic-compatible"),
    engine("groq-assist", "Groq", "openai-compatible"),
  ],
  providers,
  members: team.map(([id, , ids]) => ({ id, ...chain(...ids) })),
  choices: { state: "ok" },
  canChange: true,
  cannotChange: null,
};
const usage = {
  reason: null,
  timezone: "UTC",
  windowDays: 7,
  rows: [
    {
      member: "freeduet",
      engine: "claude-code",
      class: "login",
      today: counts(9800, 4100),
      week: counts(40000, 20000),
    },
    {
      member: "inbox",
      engine: "groq-assist",
      class: "free_cloud",
      today: counts(2200, 600),
      week: counts(9000, 3000),
    },
  ],
  engines: [
    {
      member: null,
      engine: "groq-assist",
      class: "free_cloud",
      today: counts(2200, 600),
      week: counts(9000, 3000),
    },
    {
      member: null,
      engine: "ollama-member",
      class: "local",
      today: counts(1500, 700),
      week: counts(4000, 2000),
    },
  ],
  problem: false,
};
const agents = team.map(([id, name]) => ({
  id,
  name,
  title: "",
  roleDescription: "",
  avatarSeed: id,
  visibility: "public",
  endpoint: null,
  builtIn: true,
  hasAuth: false,
  hasCallbackToken: false,
  hidden: false,
  pinned: false,
  systemOwned: false,
  canManage: false,
  mine: false,
}));

const realFetch = window.fetch.bind(window);
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const path = new URL(String(input), window.location.origin).pathname;
  if (path === "/api/freeduet/engines") return Response.json(reading);
  if (path === "/api/freeduet/engines/usage") return Response.json(usage);
  if (path === "/api/agents") return Response.json(agents);
  if (path.startsWith("/api/")) return Response.json({});
  return realFetch(input, init);
}) as typeof fetch;

const root = createRootRoute({ component: () => <FreeDuetEngines /> });
const index = createRoute({ getParentRoute: () => root, path: "/" });
const router = createRouter({
  routeTree: root.addChildren([index]),
  history: createMemoryHistory({ initialEntries: ["/"] }),
});

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language="it">
        <RouterProvider router={router} />
      </AppLanguageValue>
    </QueryClientProvider>
  </StrictMode>,
);
