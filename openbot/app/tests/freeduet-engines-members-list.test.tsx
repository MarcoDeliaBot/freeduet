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
import {
  cleanup,
  fireEvent,
  render,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { orderLike } from "@/freeduet/engines-members-list";
import {
  EngineSections,
  enginesQueryOptions,
} from "@/freeduet/engines-section";
import type {
  EnginesReading,
  MemberSummary,
  OrderBreakKind,
} from "@/freeduet/engines-text";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { chipOf, moveChip } from "./engines-order-helper";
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
  await moveChip(user, view, "freeduet", "Local models", -1);
  // Moving only changes a draft: nothing is sent until "Save the order".
  expect(puts()).toHaveLength(0);
  await user.click(
    view.getByRole("button", { name: "Save the new order for Iris" }),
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

// ── D275: one row of small chips, drag and drop into a draft, one confirmation ───────────────────

const namesIn = (view: Drawn, id: string) =>
  within(view.container.querySelector(`[data-member="${id}"]`) as HTMLElement)
    .getAllByRole("listitem")
    .map((item) => item.textContent?.replace(/^\d/, ""));
const save = (view: Drawn, name: string) =>
  view.queryByRole("button", { name: `Save the new order for ${name}` });
const boxes = (view: Drawn) =>
  view.queryAllByRole("group", { name: "Confirm the new order for Iris" });

/** happy-dom has no layout: the chips sit side by side, 100 wide, so a drag has places to land. */
function layOutChips() {
  const original = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () {
    const item = this as HTMLElement;
    const place =
      item.tagName === "LI" && item.parentElement?.tagName === "OL"
        ? Array.from(item.parentElement.children).indexOf(item)
        : -1;
    if (place < 0) return original.call(this);
    return {
      x: place * 100,
      y: 0,
      left: place * 100,
      top: 0,
      right: place * 100 + 90,
      bottom: 20,
      width: 90,
      height: 20,
      toJSON: () => ({}),
    } as DOMRect;
  };
  return () => {
    Element.prototype.getBoundingClientRect = original;
  };
}

const CHAIN3 = ["claude-code", "codex", "ollama"];

test("the member's engines are one row of small chips, with no arrows and no second row of big pills", async () => {
  const { view } = await draw();
  expect(
    view.queryByRole("button", { name: /^Move .* (up|down) for/ }),
  ).toBeNull();
  expect(
    rowOf(view, "freeduet").getByRole("button", {
      name: "Claude Code, position 1 of 2",
    }),
  ).toBeTruthy();
  const row = view.container.querySelector(
    '[data-member="freeduet"]',
  ) as HTMLElement;
  // Open or closed, the same single list of chips: opening the row adds no second one.
  expect(row.querySelectorAll("ol")).toHaveLength(1);
  await userEvent
    .setup({ document })
    .click(view.getByRole("button", { name: "Settings for Iris" }));
  expect(row.querySelectorAll("ol")).toHaveLength(1);
  expect(save(view, "Iris")).toBeNull();
});

test("the keyboard picks up a chip with Space, moves it with the arrows, drops it with Space, and nothing is written", async () => {
  members[0] = member("freeduet", CHAIN3);
  const { view, user } = await draw();
  chipOf(view, "freeduet", "Codex").focus();
  await user.keyboard(" ");
  expect(
    view.container.querySelector(
      '[data-member="freeduet"] [aria-live="polite"]',
    )?.textContent,
  ).toContain("Codex picked up, position 2 of 3");
  await user.keyboard("{ArrowLeft}");
  expect(namesIn(view, "freeduet")).toEqual([
    "Codex",
    "Claude Code",
    "Local models",
  ]);
  // The numbers follow the draft.
  expect(
    view.getByRole("button", { name: "Codex, position 1 of 3" }),
  ).toBeTruthy();
  await user.keyboard(" ");
  expect(save(view, "Iris")).toBeTruthy();
  expect(puts()).toHaveLength(0);
  expect(members[0]?.chain).toEqual(CHAIN3);
});

test("Escape puts a picked-up chip back where it was, and Discard drops the whole draft", async () => {
  members[0] = member("freeduet", CHAIN3);
  const { view, user } = await draw();
  chipOf(view, "freeduet", "Local models").focus();
  await user.keyboard(" {ArrowLeft}{ArrowLeft}");
  expect(namesIn(view, "freeduet")[0]).toBe("Local models");
  await user.keyboard("{Escape}");
  expect(namesIn(view, "freeduet")).toEqual([
    "Claude Code",
    "Codex",
    "Local models",
  ]);
  expect(save(view, "Iris")).toBeNull();
  await moveChip(user, view, "freeduet", "Codex", -1);
  expect(save(view, "Iris")).toBeTruthy();
  await user.click(
    view.getByRole("button", {
      name: "Discard the changes to the order of Iris",
    }),
  );
  expect(namesIn(view, "freeduet")).toEqual([
    "Claude Code",
    "Codex",
    "Local models",
  ]);
  expect(save(view, "Iris")).toBeNull();
  expect(puts()).toHaveLength(0);
});

test("a mouse drag moves a chip into the draft, the numbers follow, and nothing is written", async () => {
  members[0] = member("freeduet", CHAIN3);
  const restore = layOutChips();
  try {
    const { view } = await draw();
    const chip = chipOf(view, "freeduet", "Local models");
    fireEvent.mouseDown(chip, { button: 0, clientX: 250, clientY: 10 });
    fireEvent.mouseMove(document, { clientX: 240, clientY: 10 });
    fireEvent.mouseMove(document, { clientX: 20, clientY: 10 });
    await waitFor(() =>
      expect(
        view.getByRole("button", { name: "Local models, position 1 of 3" }),
      ).toBeTruthy(),
    );
    // Still dragging: nothing is saved and nothing is sent.
    expect(puts()).toHaveLength(0);
    fireEvent.mouseUp(document, { clientX: 20, clientY: 10 });
    await waitFor(() =>
      expect(namesIn(view, "freeduet")).toEqual([
        "Local models",
        "Claude Code",
        "Codex",
      ]),
    );
    expect(save(view, "Iris")).toBeTruthy();
    expect(puts()).toHaveLength(0);
  } finally {
    restore();
  }
});

test("a finger drag works too: a press that is held, then moved, then lifted", async () => {
  members[0] = member("freeduet", CHAIN3);
  const restore = layOutChips();
  try {
    const { view } = await draw();
    const chip = chipOf(view, "freeduet", "Local models");
    const touch = (x: number) => ({
      touches: [{ identifier: 1, clientX: x, clientY: 10, target: chip }],
      changedTouches: [
        { identifier: 1, clientX: x, clientY: 10, target: chip },
      ],
    });
    fireEvent.touchStart(chip, touch(250));
    await new Promise((resolve) => setTimeout(resolve, 250));
    fireEvent.touchMove(document, touch(20));
    fireEvent.touchEnd(document, touch(20));
    await waitFor(() =>
      expect(namesIn(view, "freeduet")[0]).toBe("Local models"),
    );
    expect(puts()).toHaveLength(0);
  } finally {
    restore();
  }
});

test("saving a draft that keeps logins first writes it at once, once, with no box", async () => {
  members[0] = member("freeduet", CHAIN3);
  const { view, user } = await draw();
  await moveChip(user, view, "freeduet", "Codex", -1);
  expect(puts()).toHaveLength(0);
  await user.click(
    view.getByRole("button", { name: "Save the new order for Iris" }),
  );
  await waitFor(() => expect(puts()).toHaveLength(1));
  expect(puts()[0]?.body).toEqual({
    order: ["codex", "claude-code", "ollama"],
  });
  expect(members[0]?.chain).toEqual(["codex", "claude-code", "ollama"]);
  expect(boxes(view)).toHaveLength(0);
  await waitFor(() => expect(save(view, "Iris")).toBeNull());
});

test("several moves, then one save: the box shows once, nothing is confirmed until the tick and Confirm, and Cancel restores the saved order", async () => {
  members[0] = member("freeduet", CHAIN3);
  const { view, user } = await draw();
  // Three moves that each leave logins first: no box while moving.
  await moveChip(user, view, "freeduet", "Local models", -1, 2);
  expect(boxes(view)).toHaveLength(0);
  await moveChip(user, view, "freeduet", "Codex", 1);
  expect(boxes(view)).toHaveLength(0);
  expect(puts()).toHaveLength(0);
  await user.click(
    view.getByRole("button", { name: "Save the new order for Iris" }),
  );
  await waitFor(() => expect(boxes(view)).toHaveLength(1));
  expect(puts()).toHaveLength(1);
  expect(puts()[0]?.body).toEqual({
    order: ["ollama", "claude-code", "codex"],
  });
  expect(members[0]?.chain).toEqual(CHAIN3);
  expect(boxes(view)[0]?.textContent).toContain("New order: Local models");
  // The one box asks for the tick; Confirm is off until then.
  expect(
    (
      view.getByRole("button", {
        name: "Confirm the new order for Iris",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  await user.click(
    view.getByRole("button", { name: "Cancel the new order for Iris" }),
  );
  expect(boxes(view)).toHaveLength(0);
  expect(puts()).toHaveLength(1);
  expect(namesIn(view, "freeduet")).toEqual([
    "Claude Code",
    "Codex",
    "Local models",
  ]);
  expect(members[0]?.chain).toEqual(CHAIN3);
  expect(save(view, "Iris")).toBeNull();
});

test("after the tick, Confirm writes the draft with confirmed true, for that member alone", async () => {
  members[0] = member("freeduet", CHAIN3);
  const { view, user } = await draw();
  await moveChip(user, view, "freeduet", "Local models", -1, 2);
  await user.click(
    view.getByRole("button", { name: "Save the new order for Iris" }),
  );
  await waitFor(() => expect(boxes(view)).toHaveLength(1));
  await user.click(
    view.getByRole("checkbox", {
      name: "I understand, use this order for Iris",
    }),
  );
  await user.click(
    view.getByRole("button", { name: "Confirm the new order for Iris" }),
  );
  await waitFor(() => expect(puts()).toHaveLength(2));
  expect(puts()[1]?.body).toEqual({
    order: ["ollama", "claude-code", "codex"],
    confirmed: true,
  });
  expect(members[0]?.ownOrder).toBe(true);
  expect(members.slice(1).every((entry) => !entry.ownOrder)).toBe(true);
  await waitFor(() => expect(boxes(view)).toHaveLength(0));
});

test("Use the recommended order sets the draft, and the same save rules apply", async () => {
  members[0] = member("freeduet", ["ollama", "claude-code", "codex"], true);
  const { view, user } = await draw();
  await user.click(
    view.getByRole("button", { name: "Use the recommended order for Iris" }),
  );
  expect(puts()).toHaveLength(0);
  expect(save(view, "Iris")).toBeTruthy();
  await user.click(
    view.getByRole("button", { name: "Save the new order for Iris" }),
  );
  await waitFor(() => expect(puts()).toHaveLength(1));
  expect(puts()[0]?.body).toEqual({
    order: ["claude-code", "codex", "ollama"],
  });
  expect(boxes(view)).toHaveLength(0);
});

test("Apply to uses the order of the draft when the source member has one", async () => {
  members[0] = member("freeduet", CHAIN3);
  members[1] = member("creator", CHAIN3);
  const { view, user } = await draw();
  await moveChip(user, view, "freeduet", "Codex", -1);
  await user.click(
    view.getByRole("button", {
      name: "Apply the order of Iris to other members",
    }),
  );
  await user.click(view.getByRole("checkbox", { name: "Apply to Leo" }));
  await user.click(view.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(puts()).toHaveLength(1));
  expect(puts()[0]?.path).toContain("/creator/");
  expect(puts()[0]?.body).toEqual({
    order: ["codex", "claude-code", "ollama"],
  });
});

test("a box that went stale (the chain changed in another tab) is dropped, and shown again later it starts unticked", async () => {
  members[0] = member("freeduet", CHAIN3);
  const { view, user } = await draw();
  await moveChip(user, view, "freeduet", "Local models", -1, 2);
  await user.click(
    view.getByRole("button", { name: "Save the new order for Iris" }),
  );
  await waitFor(() => expect(boxes(view)).toHaveLength(1));
  const tick = () =>
    view.getByRole("checkbox", {
      name: "I understand, use this order for Iris",
    }) as HTMLInputElement;
  await user.click(tick());
  expect(tick().checked).toBe(true);
  // Another tab changes Iris's saved order; the next read of the list shows it.
  members[0]!.chain = ["codex", "claude-code", "ollama"];
  await user.click(view.getByRole("button", { name: "Settings for Leo" }));
  await user.click(
    await view.findByRole("radio", { name: "Ask me first for Leo" }),
  );
  await waitFor(() => expect(boxes(view)).toHaveLength(0));
  // Saving the draft again asks again, and the tick starts empty.
  await user.click(
    await view.findByRole("button", { name: "Save the new order for Iris" }),
  );
  await waitFor(() => expect(boxes(view)).toHaveLength(1));
  expect(tick().checked).toBe(false);
  expect(
    (
      view.getByRole("button", {
        name: "Confirm the new order for Iris",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
});

test("D376: in Italian the per-member order list names local models and the llama.cpp card by their card titles, not ids", async () => {
  const extra = [
    { id: "local-models", name: "local-models", kind: "openai-compatible" },
    {
      id: "llamacpp-member",
      name: "llamacpp-member",
      kind: "openai-compatible",
    },
  ].map((engine) => ({
    ...engine,
    kind: "openai-compatible" as const,
    state: "ready" as const,
    until: null,
    refusal: null,
  }));
  ENGINES.push(...extra);
  members[0] = member("freeduet", [
    "claude-code",
    "local-models",
    "llamacpp-member",
  ]);
  try {
    const view = render(
      <AppLanguageValue language="it">
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          <Page />
        </QueryClientProvider>
      </AppLanguageValue>,
    );
    await waitFor(() => {
      expect(
        view.container.querySelector('[data-member="freeduet"]'),
      ).not.toBeNull();
    });
    const text =
      view.container.querySelector('[data-member="freeduet"]')?.textContent ??
      "";
    expect(text).toContain("Modelli locali");
    expect(text).toContain("llama.cpp server");
    expect(text).not.toContain("local-models");
    expect(text).not.toContain("llamacpp-member");
  } finally {
    ENGINES.length -= extra.length;
  }
});
