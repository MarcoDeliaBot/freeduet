import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { cleanup, render, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  EngineSections,
  enginesQueryOptions,
} from "@/freeduet/engines-section";
import { orderLike } from "@/freeduet/engines-members-list";
import type {
  EnginesReading,
  MemberSummary,
  OrderBreakKind,
} from "@/freeduet/engines-text";
import { settleReactWork } from "./settle-react-work";

/**
 * D204: the "Member assignments" tab is one list of every member, and the common jobs take at most three clicks.
 * The server is a small stand-in that judges an order the way the agent does (logins, then free, then paid), asks for
 * `confirmed: true` when an order leaves that, and keeps the member's own order, so a click goes out as a request and
 * comes back as a list.
 */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;

const ENGINES = [
  { id: "claude-code", name: "Claude Code", kind: "cli" },
  { id: "codex", name: "Codex", kind: "cli" },
  { id: "ollama", name: "Local models", kind: "openai-compatible" },
  { id: "anthropic-api", name: "Anthropic API", kind: "anthropic-api" },
].map((engine) => ({
  ...engine,
  kind: engine.kind as "cli" | "openai-compatible" | "anthropic-api",
  state: "ready" as const,
  until: null,
  refusal: null,
}));

const RANK: Record<string, number> = {
  "claude-code": 0,
  codex: 0,
  ollama: 1,
  "anthropic-api": 2,
};
const recommended = (chain: string[]) =>
  [...chain].sort((a, b) => (RANK[a] ?? 1) - (RANK[b] ?? 1));
const breakOf = (chain: string[]): OrderBreakKind | null => {
  if (chain.join() === recommended(chain).join()) return null;
  const firstPaid = chain.findIndex((id) => RANK[id] === 2);
  const loginAfter = chain.findIndex(
    (id, at) => RANK[id] === 0 && at > Math.max(firstPaid, -1),
  );
  return firstPaid >= 0 && loginAfter > firstPaid
    ? "paid_before_free_or_login"
    : firstPaid >= 0 && chain.slice(firstPaid).some((id) => RANK[id] !== 2)
      ? "paid_before_free_or_login"
      : "free_before_login";
};

/** The sixteen members' ids, as in `agents.yaml`, with the names the app lists. */
const TEAM: [string, string][] = [
  ["freeduet", "Iris"],
  ["creator", "Leo"],
  ["inbox", "Otto"],
  ["counsel", "Portia"],
  ["bookkeeper", "Penny"],
  ["concierge", "Jules"],
  ["writer", "Wren"],
  ["fixer", "Gus"],
  ["chef", "Basil"],
  ["reviewer", "Vera"],
  ["marketer", "Mark"],
  ["video", "Cam"],
  ["trainer", "Rex"],
  ["webdev", "Ada"],
  ["gamedev", "Kai"],
  ["designer", "Lumi"],
];

function member(id: string, chain: string[], ownOrder = false): MemberSummary {
  return {
    id,
    chain,
    leftOut: [],
    mode: "automatic",
    fileMode: "automatic",
    chosen: false,
    pin: null,
    ownOrder,
    recommendedChain: recommended(chain),
  };
}

const agent = (id: string, name: string) => ({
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
});

let members: MemberSummary[];
const sent: { method: string; path: string; body: unknown }[] = [];
const puts = () =>
  sent.filter((entry) => entry.path.endsWith("/order")) as {
    method: string;
    path: string;
    body: { order: string[]; confirmed?: boolean };
  }[];

beforeEach(() => {
  sent.length = 0;
  members = TEAM.map(([id]) => member(id, ["claude-code", "ollama"]));
  global.fetch = Object.assign(
    async (path: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = String(path);
      const method = init?.method ?? "GET";
      if (method !== "GET")
        sent.push({
          method,
          path: url,
          body: init?.body ? JSON.parse(String(init.body)) : null,
        });
      if (url === "/api/freeduet/engines" && method === "GET")
        return Response.json({
          reason: null,
          engines: ENGINES,
          members,
          choices: { state: "ok" },
          canChange: true,
          cannotChange: null,
        } satisfies EnginesReading);
      if (url.startsWith("/api/agents"))
        return Response.json({
          agents: TEAM.map(([id, name]) => agent(id, name)),
        });
      const order = /^\/api\/freeduet\/engines\/members\/([^/]+)\/order$/.exec(
        url,
      );
      if (order && method === "PUT") {
        const row = members.find(
          (entry) => entry.id === decodeURIComponent(order[1] ?? ""),
        );
        const asked = JSON.parse(String(init?.body)) as {
          order: string[];
          confirmed?: boolean;
        };
        if (
          !row ||
          [...asked.order].sort().join() !== [...row.chain].sort().join()
        )
          return Response.json(
            { error: "That order is not accepted." },
            { status: 400 },
          );
        const breaks = breakOf(asked.order);
        if (breaks && asked.confirmed !== true)
          return Response.json(
            {
              error: "Confirm it to use it. Nothing was changed.",
              code: "order_needs_confirmation",
              kind: breaks,
            },
            { status: 409 },
          );
        const changed = asked.order.join() !== row.chain.join();
        row.chain = asked.order;
        row.ownOrder = breaks !== null;
        return Response.json({
          memberId: row.id,
          chain: row.chain,
          changed,
          ownOrder: row.ownOrder,
        });
      }
      return new Response(null, { status: 404 });
    },
    { preconnect: originalFetch.preconnect },
  );
});
afterEach(() => {
  global.fetch = originalFetch;
});

function Page() {
  const reading = useQuery({ ...enginesQueryOptions(), staleTime: 0 });
  if (!reading.data) return null;
  return (
    <EngineSections
      workspace
      reading={reading.data}
      now={new Date()}
      onChanged={() => reading.refetch()}
    />
  );
}

async function draw() {
  const view = render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <Page />
    </QueryClientProvider>,
  );
  const user = userEvent.setup({ document });
  await user.click(
    await view.findByRole("tab", { name: "Member assignments" }),
  );
  await view.findByRole("button", { name: "Settings for Iris" });
  return { view, user };
}

type Drawn = Awaited<ReturnType<typeof draw>>["view"];

const rowOf = (view: Drawn, id: string) =>
  within(view.container.querySelector(`[data-member="${id}"]`) as HTMLElement);

test("the list shows all sixteen members with their engines in order, with no member picked and no click", async () => {
  members[0] = member("freeduet", ["ollama", "claude-code"], true);
  members[1] = member("creator", ["claude-code", "anthropic-api"]);
  const { view } = await draw();
  expect(view.queryByLabelText("Member")).toBeNull();
  for (const [id, name] of TEAM) {
    expect(
      view.getByRole("button", { name: `Settings for ${name}` }),
    ).toBeTruthy();
    expect(view.container.querySelector(`[data-member="${id}"]`)).toBeTruthy();
  }
  expect(
    rowOf(view, "freeduet").getByRole("list", {
      name: "Tries Local models, then Claude Code.",
    }),
  ).toBeTruthy();
  expect(
    rowOf(view, "writer").getByRole("list", {
      name: "Tries Claude Code, then Local models.",
    }),
  ).toBeTruthy();
  // The badges: Iris's order is her own; Leo has a paid engine on.
  expect(rowOf(view, "freeduet").getByText("Own order")).toBeTruthy();
  expect(rowOf(view, "creator").getByText("Anthropic API on")).toBeTruthy();
  expect(rowOf(view, "writer").queryByText("Own order")).toBeNull();
  expect(rowOf(view, "writer").queryByText("Anthropic API on")).toBeNull();
  // Nothing was sent: seeing is zero clicks and zero requests.
  expect(sent).toEqual([]);
});

test("an order that leaves logins first still needs the tick and Confirm, and applies to that member alone", async () => {
  const { view, user } = await draw();
  await user.click(view.getByRole("button", { name: "Settings for Iris" }));
  await user.click(
    view.getByRole("button", { name: "Move Local models up for Iris" }),
  );
  // The first request carries no confirmation; the server asks, and nothing is written.
  await waitFor(() => expect(puts()).toHaveLength(1));
  expect(puts()[0]?.body).toEqual({ order: ["ollama", "claude-code"] });
  const group = await view.findByRole("group", {
    name: "Confirm the new order for Iris",
  });
  expect(members[0]?.chain).toEqual(["claude-code", "ollama"]);
  const confirm = view.getByRole("button", {
    name: "Confirm the new order for Iris",
  }) as HTMLButtonElement;
  expect(confirm.disabled).toBe(true);
  expect(within(group).getByText("I understand, use this order")).toBeTruthy();
  await user.click(
    view.getByRole("checkbox", {
      name: "I understand, use this order for Iris",
    }),
  );
  await user.click(confirm);
  await waitFor(() => expect(puts()).toHaveLength(2));
  expect(puts()[1]?.body).toEqual({
    order: ["ollama", "claude-code"],
    confirmed: true,
  });
  expect(members[0]?.ownOrder).toBe(true);
  // Only Iris: no other member was touched.
  expect(puts().every((entry) => entry.path.includes("/freeduet/"))).toBe(true);
  expect(members.slice(1).every((entry) => !entry.ownOrder)).toBe(true);
});

test("everyone back to the recommended order asks first, then writes logins first for every member that is off it", async () => {
  members[0] = member("freeduet", ["ollama", "claude-code"], true);
  members[1] = member("creator", ["anthropic-api", "claude-code"], true);
  members[2] = member(
    "inbox",
    ["ollama", "claude-code", "anthropic-api"],
    true,
  );
  const { view, user } = await draw();
  await user.click(
    view.getByRole("button", { name: "Recommended order for everyone" }),
  );
  // One click opened the question; nothing is written until the person says yes.
  expect(sent).toEqual([]);
  await view.findByText(/Put every member back to the recommended order/);
  await user.click(
    view.getByRole("button", { name: "Yes, use it for everyone" }),
  );
  await waitFor(() => expect(puts()).toHaveLength(3));
  expect(puts().map((entry) => entry.body)).toEqual([
    { order: ["claude-code", "ollama"] },
    { order: ["claude-code", "anthropic-api"] },
    { order: ["claude-code", "ollama", "anthropic-api"] },
  ]);
  for (const entry of members) {
    expect(entry.chain).toEqual(recommended(entry.chain));
    expect(entry.ownOrder).toBe(false);
  }
  await view.findByText("3 members are back on the recommended order.");
});

test("everyone back to the recommended order does nothing when the person cancels", async () => {
  members[0] = member("freeduet", ["ollama", "claude-code"], true);
  const { view, user } = await draw();
  await user.click(
    view.getByRole("button", { name: "Recommended order for everyone" }),
  );
  await user.click(view.getByRole("button", { name: "Cancel" }));
  expect(sent).toEqual([]);
  expect(members[0]?.chain).toEqual(["ollama", "claude-code"]);
});

test("Apply to changes only the ticked members, in three clicks", async () => {
  members[0] = member("freeduet", ["claude-code", "codex"]);
  members[1] = member("creator", ["codex", "claude-code"]);
  members[2] = member("inbox", ["codex", "claude-code"]);
  members[3] = member("counsel", ["codex", "claude-code"]);
  const { view, user } = await draw();
  // Click 1: Apply to... on Iris's row. Click 2: tick Leo. Click 3: Apply.
  await user.click(
    view.getByRole("button", {
      name: "Apply the order of Iris to other members",
    }),
  );
  await user.click(view.getByRole("checkbox", { name: "Apply to Leo" }));
  await user.click(view.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(puts()).toHaveLength(1));
  expect(puts()[0]?.path).toBe("/api/freeduet/engines/members/creator/order");
  expect(puts()[0]?.body).toEqual({ order: ["claude-code", "codex"] });
  expect(members[1]?.chain).toEqual(["claude-code", "codex"]);
  // Otto and Portia were not ticked: they keep their order.
  expect(members[2]?.chain).toEqual(["codex", "claude-code"]);
  expect(members[3]?.chain).toEqual(["codex", "claude-code"]);
  await view.findByText("1 members changed.");
});

test("Apply to an order that leaves logins first asks once, and sends confirmed only after the tick and Confirm", async () => {
  members[0] = member("freeduet", ["ollama", "claude-code"], true);
  members[1] = member("creator", ["claude-code", "ollama"]);
  members[2] = member("inbox", ["claude-code", "ollama"]);
  const { view, user } = await draw();
  await user.click(
    view.getByRole("button", {
      name: "Apply the order of Iris to other members",
    }),
  );
  await user.click(view.getByRole("checkbox", { name: "Apply to Leo" }));
  await user.click(view.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(puts()).toHaveLength(1));
  expect(puts()[0]?.body).toEqual({ order: ["ollama", "claude-code"] });
  expect(members[1]?.chain).toEqual(["claude-code", "ollama"]);
  const confirm = (await view.findByRole("button", {
    name: "Confirm",
  })) as HTMLButtonElement;
  expect(confirm.disabled).toBe(true);
  expect(
    view.getByText("Needs your confirmation: Leo", { exact: false }),
  ).toBeTruthy();
  await user.click(
    view.getByRole("checkbox", { name: "I understand, use this order" }),
  );
  await user.click(confirm);
  await waitFor(() => expect(puts()).toHaveLength(2));
  expect(puts()[1]?.body).toEqual({
    order: ["ollama", "claude-code"],
    confirmed: true,
  });
  expect(members[1]?.ownOrder).toBe(true);
  // Otto was never ticked.
  expect(members[2]?.chain).toEqual(["claude-code", "ollama"]);
  expect(members[2]?.ownOrder).toBe(false);
});

test("an order applied to a member with other engines keeps its own engines, and skips the ones it does not have", () => {
  expect(
    orderLike(["codex", "ollama", "claude-code"], ["claude-code", "codex"]),
  ).toEqual(["codex", "claude-code"]);
  expect(
    orderLike(
      ["codex", "claude-code"],
      ["claude-code", "anthropic-api", "codex"],
    ),
  ).toEqual(["codex", "claude-code", "anthropic-api"]);
});
