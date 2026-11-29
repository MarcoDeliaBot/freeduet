import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { memberStates } from "@/freeduet/wide/team";
import { nextWorkingGroup, orderByWork } from "@/freeduet/wide/team-work-order";
import {
  otherWorkers,
  type WorkHandoff,
  type WorkStatus,
} from "@/freeduet/work-status/status";
import { useWorkStatus } from "@/freeduet/work-status/use-work-status";
import { WorkStrip } from "@/freeduet/work-status/work-strip";
import { channelKeys } from "@/lib/channels/queries";
import { settleReactWork } from "./settle-react-work";

/** D233: the strip and the team column read one server answer, so they say the same about who is working. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const NOW = Date.parse("2026-11-29T00:47:00Z");
const ago = (seconds: number) => new Date(NOW - seconds * 1000).toISOString();
const member = (
  over: Partial<WorkStatus["members"][number]> = {},
): WorkStatus["members"][number] => ({
  agentId: "freeduet",
  name: "freeduet",
  state: "working",
  since: ago(30),
  handoffId: null,
  title: null,
  lastStep: null,
  ...over,
});
const hop = (over: Partial<WorkHandoff> = {}): WorkHandoff => ({
  id: "k1",
  fromBotId: "freeduet",
  toBotId: "chef",
  toName: "Basil",
  threadId: "t1",
  state: "working",
  since: ago(60),
  title: "A pizza recipe",
  lastStep: null,
  lastEventAt: ago(10),
  ...over,
});

function strip(data: WorkStatus, names = new Map([["freeduet", "Iris"]])) {
  const hops = data.handoffs.filter((each) => each.state !== "done");
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language="en">
        <WorkStrip
          hops={hops}
          names={names}
          now={NOW}
          others={otherWorkers(data, hops)}
        />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

/** The members the column calls working, and the ones the strip lists. */
function columnWorking(data: WorkStatus) {
  return [...memberStates(undefined, data)]
    .filter(([, state]) => state === "working")
    .map(([id]) => id)
    .sort();
}
function stripWorking(view: ReturnType<typeof strip>) {
  return view
    .queryAllByTestId("working-now-row")
    .map((row) => row.querySelector(".fd-ws-strip-name")?.textContent ?? "")
    .sort();
}

test("Iris answering the person: the column says working and the strip lists her, as her own turn", () => {
  const data: WorkStatus = {
    handoffs: [],
    members: [member({ own: true })],
    at: ago(0),
  };
  expect(columnWorking(data)).toEqual(["freeduet"]);
  const view = strip(data);
  expect(stripWorking(view)).toEqual(["Iris"]);
  expect(view.getByTestId("working-now").textContent).toContain(
    "answering you",
  );
  expect(view.queryByTestId("working-now-none")).toBeNull();
});

test("a colleague with a hand-off: both name him, and neither calls Iris working while she waits", () => {
  const data: WorkStatus = {
    handoffs: [hop()],
    members: [
      member({
        agentId: "chef",
        name: "Basil",
        handoffId: "k1",
        title: "A pizza recipe",
      }),
    ],
    at: ago(0),
  };
  expect(columnWorking(data)).toEqual(["chef"]);
  expect(stripWorking(strip(data))).toEqual(["Basil"]);
});

test("a colleague working for another conversation is listed by the strip too", () => {
  const data: WorkStatus = {
    handoffs: [hop({ threadId: "elsewhere" })],
    members: [
      member({ agentId: "chef", name: "Basil", handoffId: "k1", title: "x" }),
    ],
    at: ago(0),
  };
  // The strip of conversation t1 has no hop of its own, and still lists Basil.
  const view = strip({ ...data, handoffs: [] });
  expect(stripWorking(view)).toEqual(["Basil"]);
  expect(columnWorking(data)).toEqual(["chef"]);
});

test("nothing open: the column marks nobody and the strip says nobody", () => {
  const data: WorkStatus = { handoffs: [], members: [], at: ago(0) };
  expect(columnWorking(data)).toEqual([]);
  expect(strip(data).getByTestId("working-now-none")).not.toBeNull();
});

test("the team order puts the member whose own turn runs among the workers", () => {
  const data: WorkStatus = {
    handoffs: [],
    members: [member({ agentId: "inbox", name: "Otto", own: true })],
    at: ago(0),
  };
  const group = nextWorkingGroup([], data);
  expect(
    orderByWork(
      [{ id: "freeduet" }, { id: "chef" }, { id: "inbox" }],
      "freeduet",
      group,
    ).map((each) => each.id),
  ).toEqual(["freeduet", "inbox", "chef"]);
});

test("a busy conversation in the roster makes the work read ask again, though the last answer was idle", async () => {
  let asked = 0;
  global.fetch = (async (input: RequestInfo | URL) => {
    if (String(input).startsWith("/api/freeduet/work-status")) {
      asked += 1;
      return Response.json({
        "work-status": {
          handoffs: [],
          members:
            asked > 1
              ? [member({ agentId: "inbox", name: "Otto", own: true })]
              : [],
          at: ago(0),
        },
      });
    }
    return new Response(null, { status: 404 });
  }) as unknown as typeof fetch;
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(channelKeys.list(), {
    pages: [{ channels: [], nextCursor: null }],
    pageParams: [""],
  });
  let seen: WorkStatus | undefined;
  function Probe() {
    seen = useWorkStatus().data;
    return null;
  }
  render(
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(seen?.members).toEqual([]));
  expect(asked).toBe(1);
  // Iris's turn begins: the roster flips busy, and the strip learns of it without waiting for a focus.
  client.setQueryData(channelKeys.list(), {
    pages: [
      {
        channels: [{ id: "c1", busy: true, agentIds: ["inbox"] }],
        nextCursor: null,
      },
    ],
    pageParams: [""],
  });
  await waitFor(() => expect(seen?.members.length).toBe(1));
  expect(asked).toBe(2);
});
