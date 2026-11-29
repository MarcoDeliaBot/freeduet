import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { EngineSections, enginesQueryOptions } from "@/freeduet/engines-section";
import { LightPageShell } from "@/freeduet/light/light-page";
import "@copilotkit/react-core/v2/styles.css";
import "./styles.css";

const RANK: Record<string, number> = { claude: 0, codex: 0, google: 1, ollama: 1, api: 2 };
const engines = [
  ["claude", "Claude Code", "cli"],
  ["codex", "Codex", "cli"],
  ["google", "Google AI Studio", "openai-compatible"],
  ["ollama", "Local models", "openai-compatible"],
  ["api", "Anthropic API", "anthropic-api"],
].map(([id, name, kind]) => ({ id, name, kind, state: "ready", until: null, refusal: null }));
const team: [string, string, string[]][] = [
  ["freeduet", "Iris", ["claude", "codex", "google", "ollama", "api"]],
  ["creator", "Leo", ["claude", "codex", "ollama"]],
  ["inbox", "Otto", ["claude", "google"]],
  ["counsel", "Portia", ["claude", "codex"]],
];
const members = team.map(([id, , chain]) => ({
  id, chain, leftOut: [], mode: "automatic", fileMode: "automatic", chosen: false, pin: null,
  ownOrder: false, recommendedChain: [...chain].sort((a, b) => RANK[a]! - RANK[b]!),
}));
const breaks = (order: string[]) =>
  order.join() === [...order].sort((a, b) => RANK[a]! - RANK[b]!).join() ? null : "free_before_login";
const real = window.fetch.bind(window);
window.fetch = (async (path: string, init?: RequestInit) => {
  const url = String(path);
  const method = init?.method ?? "GET";
  if (url === "/api/freeduet/engines" && method === "GET")
    return Response.json({ reason: null, engines, members, choices: { state: "ok" }, canChange: true, cannotChange: null });
  if (url.startsWith("/api/agents"))
    return Response.json({ agents: team.map(([id, name]) => ({ id, name, title: "", roleDescription: "", avatarSeed: id, visibility: "public", endpoint: null, builtIn: true, hasAuth: false, hasCallbackToken: false, hidden: false, pinned: false, systemOwned: false, canManage: false, mine: false })) });
  const m = /\/members\/([^/]+)\/order$/.exec(url);
  if (m && method === "PUT") {
    const asked = JSON.parse(String(init?.body)) as { order: string[]; confirmed?: boolean };
    const kind = breaks(asked.order);
    if (kind && asked.confirmed !== true)
      return Response.json({ error: "confirm", code: "order_needs_confirmation", kind }, { status: 409 });
    const row = members.find((x) => x.id === m[1])!;
    row.chain = asked.order; row.ownOrder = kind !== null;
    return Response.json({ memberId: row.id, chain: row.chain, changed: true, ownOrder: row.ownOrder });
  }
  return real(path, init);
}) as typeof fetch;

function Page() {
  const reading = useQuery({ ...enginesQueryOptions(), staleTime: 0 });
  if (!reading.data) return null;
  return (
    <LightPageShell className="fd-workspace" purpose="" title="Engines" width="wide">
      <EngineSections workspace reading={reading.data} now={new Date()} onChanged={() => reading.refetch()} />
    </LightPageShell>
  );
}

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={new QueryClient()}>
    <Page />
  </QueryClientProvider>,
);
