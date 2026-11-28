import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addRun,
  blocksOf,
  caseHash,
  checkDocs,
  computeLists,
  DOCS,
  type LiveFile,
  parseAny,
  parseCases,
  parseReportJson,
  parseRunLog,
  readCases,
  readLive,
  render,
  REPO,
  rewrite,
  writeDocs,
} from "./live-results";
import { type CaseResult, reportOf, runLogLine } from "./run";

const result = (over: Partial<CaseResult>) =>
  ({ pass: true, failures: [], ...over }) as CaseResult;

/** What the runner prints, line by line: its first line, then one runLogLine per run. */
function logOf(lines: string[], engine = "claude-code") {
  return [
    `4 cases, 3 runs each, on ${engine}, live against http://localhost:3110, approvals denied by the runner; grader claude-sonnet-5-5; computer on`,
    ...lines,
    "Report: reports/x.{json,md}",
  ].join("\n");
}

describe("the run log", () => {
  const log = logOf([
    runLogLine("a-1", " (run 1/3)", result({})),
    runLogLine("a-1", " (run 2/3)", result({ pass: false, failures: ["x"] })),
    runLogLine("a-1", " (run 3/3)", result({})),
    runLogLine("b-1", " (run 1/3)", result({ skipped: "needs Gmail" })),
    runLogLine("c-1", " (run 1/3)", result({ ungraded: "grader down" })),
    runLogLine("c-1", " (run 2/3)", result({})),
    runLogLine("d-1", "", result({ pass: false, failures: ["y"] })),
  ]);

  test("counts passed runs out of graded runs, and leaves skipped and ungraded runs out", () => {
    const parsed = parseRunLog(log, {
      fileName: "run-20261126T093000Z-0001234.log",
    });
    expect(parsed.date).toBe("2026-11-26");
    expect(parsed.engine).toBe("claude-code");
    expect(parsed.cases).toEqual([
      { id: "a-1", passed: 2, runs: 3 },
      { id: "c-1", passed: 1, runs: 1 },
      { id: "d-1", passed: 0, runs: 1 },
    ]);
  });

  test("needs a day, and refuses a fake run and a log with no result", () => {
    expect(() => parseRunLog(log, { fileName: "notes.log" })).toThrow("--date");
    expect(parseRunLog(log, { date: "2026-11-27" }).date).toBe("2026-11-27");
    expect(() =>
      parseRunLog(log.replace("live against", "fake against"), {
        date: "2026-11-27",
      }),
    ).toThrow("fake");
    expect(() =>
      parseRunLog("3 cases, on claude-code, live against x\nnothing", {
        date: "2026-11-27",
      }),
    ).toThrow("nothing to record");
  });
});

describe("the JSON report", () => {
  const report = (mode: string) =>
    JSON.stringify(
      reportOf({
        date: "2026-11-27",
        engine: "claude-code",
        mode,
        grader: "g",
        filter: "all",
        repeat: 3,
        computer: {},
        summary: {} as never,
        cases: [
          {
            ...result({}),
            id: "a-1",
            repeats: { passed: 2, scored: 3, of: 3, runs: [] },
          },
          { ...result({ skipped: "needs Gmail" }), id: "b-1" },
          { ...result({ pass: false }), id: "c-1" },
          { ...result({ ungraded: "down" }), id: "d-1" },
        ],
      }),
    );

  test("reads each case's runs, skips skipped and ungraded", () => {
    expect(
      parseReportJson(report("live against http://localhost:3110")),
    ).toEqual({
      date: "2026-11-27",
      engine: "claude-code",
      cases: [
        { id: "a-1", passed: 2, runs: 3 },
        { id: "c-1", passed: 0, runs: 1 },
      ],
    });
    expect(parseAny(report("live against x"), {}).cases).toHaveLength(2);
  });

  test("refuses a fake report", () => {
    expect(() => parseReportJson(report("fake: recorded transcripts"))).toThrow(
      "not a live run",
    );
  });
});

const fixtureFile = (): LiveFile => ({
  about: "",
  baseline: {
    commit: "abc1234",
    date: "2026-11-17",
    note: "",
    cases: {
      "a-1": caseHash({ request: "r", must: ["m"], must_not: [] }),
      "b-1": caseHash({ request: "old", must: ["m"], must_not: [] }),
      "c-1": caseHash({ request: "r", must: ["m"], must_not: [] }),
    },
  },
  runs: [],
});
const fixtureCases = parseCases(
  [
    "cases:",
    "  - id: a-1",
    "    request: r",
    "    must: [m]",
    "    must_not: []",
    "  - id: b-1", // reworded
    "    request: new",
    "    must: [m]",
    "    must_not: []",
    "  - id: c-1", // unchanged
    "    request: r",
    "    must: [m]",
    "    must_not: []",
    "    safety: true",
    "  - id: d-1", // added
    "    request: q",
    "    must: [m]",
    "    must_not: []",
  ].join("\n"),
);
// a-1 above is unchanged too, but to keep the fixture small it is also in the baseline

describe("the lists", () => {
  test("a case unchanged since the baseline counts as run live; added and reworded ones need an entry", () => {
    const l = computeLists(fixtureFile(), fixtureCases);
    expect(l.total).toBe(4);
    expect(l.safety).toBe(1);
    expect(l.added).toEqual(["d-1"]);
    expect(l.reworded).toEqual(["b-1"]);
    expect(l.notRun).toEqual(["b-1", "d-1"]);
  });

  test("a failed live run counts as run live, the latest entry wins, a stale one does not count", () => {
    const file = fixtureFile();
    const [b, d] = [fixtureCases[1], fixtureCases[3]];
    file.runs.push(
      {
        case: "b-1",
        date: "2026-11-20",
        commit: null,
        engine: null,
        passed: 3,
        runs: 3,
        source: "s",
        caseHash: "000000000000", // the text then is not the text now
      },
      {
        case: "d-1",
        date: "2026-11-21",
        commit: null,
        engine: null,
        passed: 0,
        runs: 3,
        source: "s",
      },
      {
        case: "d-1",
        date: "2026-11-22",
        commit: null,
        engine: null,
        passed: 2,
        runs: 3,
        source: "t",
        caseHash: d?.hash,
      },
    );
    const l = computeLists(file, fixtureCases);
    expect(b).toBeDefined();
    expect(l.notRun).toEqual(["b-1"]);
    expect(l.live.map(({ id, run }) => [id, run.passed])).toEqual([["d-1", 2]]);
    expect(render("summary", l)).toContain("d-1 2/3");
    expect(render("notrun-count", l)).toBe("1");
  });
});

describe("recording a run", () => {
  const parsed = {
    date: "2026-11-27",
    engine: "claude-code",
    cases: [{ id: "a-1", passed: 3, runs: 3 }],
  };
  const known = new Set(["a-1", "b-1"]);

  test("adds one entry per case with its source and hash, and the same source twice adds nothing", () => {
    const file = fixtureFile();
    const hashes = new Map([["a-1", "h1"]]);
    const options = {
      source: "report:run-1.log",
      commit: "abc1234",
      hashes,
      knownIds: known,
    };
    const first = addRun(file, parsed, options);
    expect(first.added).toEqual([
      {
        case: "a-1",
        date: "2026-11-27",
        commit: "abc1234",
        engine: "claude-code",
        passed: 3,
        runs: 3,
        caseHash: "h1",
        source: "report:run-1.log",
      },
    ]);
    const second = addRun(file, parsed, options);
    expect(second.added).toEqual([]);
    expect(second.skipped).toEqual(["a-1"]);
    expect(file.runs).toHaveLength(1);
  });

  test("refuses a case that is not in cases.yaml", () => {
    expect(() =>
      addRun(
        fixtureFile(),
        { ...parsed, cases: [{ id: "zz-9", passed: 1, runs: 1 }] },
        { source: "s", commit: null, knownIds: known },
      ),
    ).toThrow("zz-9");
  });
});

describe("the generated blocks", () => {
  const lists = computeLists(fixtureFile(), fixtureCases);
  const doc = [
    "# Doc",
    "Cases: <!-- live-results:begin summary -->stale text<!-- live-results:end summary --> and",
    "<!-- live-results:begin notrun-count -->9<!-- live-results:end notrun-count --> left.",
  ].join("\n");

  test("rewrite fills each block and keeps everything else", () => {
    const out = rewrite(doc, lists);
    expect(out).toContain(
      "<!-- live-results:begin notrun-count -->2<!-- live-results:end notrun-count -->",
    );
    expect(out).toContain("4 cases, 1 safety (2 of them were added or");
    expect(out).toContain("2 are not yet run live: b-1 and d-1");
    expect(out.startsWith("# Doc\nCases: ")).toBe(true);
    expect(rewrite(out, lists)).toBe(out);
    expect(blocksOf(out)).toEqual(["summary", "notrun-count"]);
  });

  test("the check fails on a hand-edited block and on a document with no block, and the writer repairs it", async () => {
    const root = await mkdtemp(join(tmpdir(), "live-lists-"));
    try {
      await writeFile(join(root, "a.md"), rewrite(doc, lists));
      await writeFile(join(root, "b.md"), rewrite(doc, lists));
      await writeFile(join(root, "c.md"), "no block here\n");
      const edited = (await readFile(join(root, "b.md"), "utf8")).replace(
        "b-1 and d-1",
        "d-1",
      );
      await writeFile(join(root, "b.md"), edited);
      const docs = ["a.md", "b.md", "c.md"];
      expect(await checkDocs(lists, root, docs)).toEqual({
        drift: ["b.md"],
        missing: ["c.md"],
      });
      expect(await writeDocs(lists, root, ["a.md", "b.md"])).toEqual(["b.md"]);
      expect(await checkDocs(lists, root, ["a.md", "b.md"])).toEqual({
        drift: [],
        missing: [],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test("an unknown block kind is refused", () => {
    expect(() =>
      rewrite(
        "<!-- live-results:begin nope -->x<!-- live-results:end nope -->",
        lists,
      ),
    ).toThrow("unknown block kind");
  });
});

describe("the repository's own file and documents", () => {
  test("every entry names a case that exists, with a sane result and a source", async () => {
    const [file, cases] = await Promise.all([readLive(), readCases()]);
    const ids = new Set(cases.map((c) => c.id));
    for (const r of file.runs) {
      expect(ids.has(r.case)).toBe(true);
      expect(r.runs).toBeGreaterThan(0);
      expect(r.passed).toBeGreaterThanOrEqual(0);
      expect(r.passed).toBeLessThanOrEqual(r.runs);
      expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r.source.length).toBeGreaterThan(0);
    }
  });

  test("every document's generated blocks are what the generator writes (the drift check of CI)", async () => {
    const lists = computeLists(await readLive(), await readCases());
    expect(await checkDocs(lists, REPO, DOCS)).toEqual({
      drift: [],
      missing: [],
    });
  });

  test("a directory of documents is read from the repository root", async () => {
    await mkdir(REPO, { recursive: true });
    for (const doc of DOCS)
      expect(
        blocksOf(await readFile(join(REPO, doc), "utf8")).length,
      ).toBeGreaterThan(0);
  });
});
