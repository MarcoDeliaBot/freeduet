import { expect, test } from "bun:test";
import { nextWorkingGroup, orderByWork } from "@/freeduet/wide/team-work-order";
import type { WorkStatus } from "@/freeduet/work-status/status";

const team = ["iris", "otto", "portia", "kai", "lumi", "leo"].map((id) => ({
  id,
}));
const ids = (list: { id: string }[]) => list.map((m) => m.id);
const hop = (to: string, state: string, since: string) => ({
  toBotId: to,
  state,
  since,
});
const status = (...hops: ReturnType<typeof hop>[]) =>
  ({ handoffs: hops, members: [], at: "" }) as unknown as WorkStatus;
const step = (prev: string[], data: WorkStatus | undefined) =>
  nextWorkingGroup(prev, data);

test("nobody working: the usual order", () => {
  const group = step([], status());
  expect(ids(orderByWork(team, "iris", group))).toEqual(ids(team));
});

test("Kai working: Iris, Kai, then the others", () => {
  const group = step([], status(hop("kai", "working", "2026-11-28T10:00:00Z")));
  expect(ids(orderByWork(team, "iris", group))).toEqual([
    "iris",
    "kai",
    "otto",
    "portia",
    "lumi",
    "leo",
  ]);
});

test("Kai and Lumi working: earliest start first, queued and stuck count as open", () => {
  const data = status(
    hop("lumi", "queued", "2026-11-28T10:05:00Z"),
    hop("kai", "stuck", "2026-11-28T10:00:00Z"),
  );
  expect(ids(orderByWork(team, "iris", step([], data)))).toEqual([
    "iris",
    "kai",
    "lumi",
    "otto",
    "portia",
    "leo",
  ]);
});

test("Kai finished while Lumi works: Kai keeps his place; a new worker goes below", () => {
  const both = step(
    [],
    status(
      hop("kai", "working", "2026-11-28T10:00:00Z"),
      hop("lumi", "working", "2026-11-28T10:05:00Z"),
    ),
  );
  const later = step(
    both,
    status(
      hop("kai", "done", "2026-11-28T10:00:00Z"),
      hop("lumi", "working", "2026-11-28T10:05:00Z"),
      hop("leo", "working", "2026-11-28T10:09:00Z"),
    ),
  );
  expect(ids(orderByWork(team, "iris", later))).toEqual([
    "iris",
    "kai",
    "lumi",
    "leo",
    "otto",
    "portia",
  ]);
});

test("all finished: everyone returns to the usual order", () => {
  const group = step(
    ["kai", "lumi"],
    status(hop("kai", "done", "x"), hop("lumi", "done", "y")),
  );
  expect(group).toEqual([]);
  expect(ids(orderByWork(team, "iris", group))).toEqual(ids(team));
});

test("no reading yet keeps the group; Iris working stays first once", () => {
  expect(step(["kai"], undefined)).toEqual(["kai"]);
  const group = step(
    [],
    status(hop("iris", "working", "2026-11-28T10:00:00Z")),
  );
  expect(ids(orderByWork(team, "iris", group))[0]).toBe("iris");
  expect(ids(orderByWork(team, "iris", group))).toHaveLength(6);
});
