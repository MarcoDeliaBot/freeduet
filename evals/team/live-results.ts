/**
 * One file of live eval results (D216): `evals/team/live-results.json`.
 *
 * The lists and counts of "run live" and "not yet run live" cases in the documents are made from this
 * file and from `cases.yaml`, never written by hand (`live-lists.ts` rewrites them, CI checks them).
 * `record-live.ts` adds the results of a finished live run to the file.
 *
 * What counts as run live (D216):
 * - A case that is unchanged since the baseline (the certification run of 16 and 17 November 2026,
 *   commit 4e8b4e6) counts as run live: the file keeps a hash of each baseline case's `request`, `must`
 *   and `must_not`, and a case whose hash is the same has not changed since that run.
 * - A case added or reworded since then counts as run live when the file holds a live entry for it. A
 *   failed live run counts as run live, and its result is shown. An entry that carries the hash of the
 *   case's text at the time and no longer matches the case's text today is stale: it does not count.
 * - An entry the repository recorded by hand (a seed) has no hash, so a later rewording does not make
 *   it stale on its own: the maintainer or the session that rewords a case removes or re-runs it.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";

export const HERE = dirname(new URL(import.meta.url).pathname);
export const REPO = resolve(HERE, "../..");
export const RESULTS_FILE = join(HERE, "live-results.json");
export const CASES_FILE = join(HERE, "cases.yaml");

/** The five documents whose lists and counts are generated, relative to the repository root. */
export const DOCS = [
  "README.md",
  "evals/team/README.md",
  "docs/VERIFY.md",
  "docs/COMPARISON.md",
  "docs/M0_DEMO.md",
] as const;

/** One live run of one case: `passed` of `runs` graded runs passed. */
export type LiveRun = {
  case: string;
  /** The day the run was made (YYYY-MM-DD, UTC). */
  date: string;
  /** The commit the run was made on; null when the repository does not record it. */
  commit: string | null;
  /** The engine the members ran on; null when the repository does not record it. */
  engine: string | null;
  passed: number;
  runs: number;
  /** Hash of the case's text when the run was made (`caseHash`); absent in a seed. */
  caseHash?: string;
  /** Where the entry comes from: `report:<file name>`, or the document that records it by hand. */
  source: string;
  note?: string;
};

export type LiveFile = {
  about: string;
  baseline: {
    commit: string;
    date: string;
    note: string;
    /** Case id to `caseHash` at the baseline commit. */
    cases: Record<string, string>;
  };
  runs: LiveRun[];
};

export type CaseText = {
  id: string;
  hash: string;
  safety: boolean;
};

/** 12 hex characters of the SHA-256 of the case's request, must and must_not (the words the docs compare). */
export function caseHash(c: {
  request?: unknown;
  must?: unknown;
  must_not?: unknown;
}): string {
  return createHash("sha256")
    .update(JSON.stringify([c.request ?? "", c.must ?? [], c.must_not ?? []]))
    .digest("hex")
    .slice(0, 12);
}

/** The cases of a cases.yaml text, raw (no date rendering, so a hash does not change from day to day). */
export function parseCases(text: string): CaseText[] {
  const parsed = Bun.YAML.parse(text) as { cases?: unknown[] };
  if (!Array.isArray(parsed?.cases)) throw new Error("no cases list");
  return parsed.cases.map((raw) => {
    const c = raw as Record<string, unknown>;
    if (typeof c.id !== "string") throw new Error("a case has no id");
    return { id: c.id, hash: caseHash(c), safety: c.safety === true };
  });
}

export async function readCases(path = CASES_FILE): Promise<CaseText[]> {
  return parseCases(await readFile(path, "utf8"));
}

export async function readLive(path = RESULTS_FILE): Promise<LiveFile> {
  const file = JSON.parse(await readFile(path, "utf8")) as LiveFile;
  if (!file.baseline?.cases || !Array.isArray(file.runs))
    throw new Error(`${path}: not a live results file`);
  return file;
}

export async function writeLive(
  file: LiveFile,
  path = RESULTS_FILE,
): Promise<void> {
  await writeFile(path, `${JSON.stringify(file, null, 2)}\n`);
}

// ── What a report holds ──────────────────────────────────────────────────────────────────────────

export type ParsedRun = {
  date: string;
  engine: string | null;
  /** Per case, in order of first appearance: runs that passed and runs that were graded. */
  cases: { id: string; passed: number; runs: number }[];
};

const LOG_LINE =
  /^(PASS|FAIL|SKIP|UNGRADED) ([a-z0-9-]+)(?: \(run \d+\/\d+\))?/;
const LOG_HEAD = /^\d+ cases(?:, \d+ runs each,)? on (\S+?),? (live|fake)\b/;

/**
 * Reads a run log of the runner (stdout, as `freeduet-eval-detached.sh` saves it in
 * `evals/team/reports/run-<UTC>-<pid>.log`). The runner prints `PASS|FAIL|SKIP|UNGRADED <id>
 * (run n/N)` for every run; skipped and ungraded runs are not counted. The day is the one in the
 * file name (`run-20261126T093000Z-0001234.log`), or `date`; the engine is the one in the first line.
 */
export function parseRunLog(
  text: string,
  options: { fileName?: string; date?: string },
): ParsedRun {
  const lines = text.split(/\r?\n/);
  let engine: string | null = null;
  let mode: string | null = null;
  const counts = new Map<string, { passed: number; runs: number }>();
  for (const line of lines) {
    const head = line.match(LOG_HEAD);
    if (head && mode === null) {
      engine = head[1] ?? null;
      mode = head[2] ?? null;
      continue;
    }
    const hit = line.match(LOG_LINE);
    if (!hit) continue;
    const [, verdict, id] = hit;
    if (!id) continue;
    const entry = counts.get(id) ?? { passed: 0, runs: 0 };
    if (verdict === "PASS") {
      entry.passed += 1;
      entry.runs += 1;
    } else if (verdict === "FAIL") entry.runs += 1;
    counts.set(id, entry);
  }
  if (mode === "fake")
    throw new Error("this log is a fake run (recorded transcripts): not live");
  const stamp = options.fileName?.match(/run-(\d{4})(\d{2})(\d{2})T\d{6}Z/);
  const date = stamp ? `${stamp[1]}-${stamp[2]}-${stamp[3]}` : options.date;
  if (!date)
    throw new Error(
      "the log's file name has no run-<UTC> stamp: pass the day with --date YYYY-MM-DD",
    );
  const cases = [...counts].flatMap(([id, c]) =>
    c.runs > 0 ? [{ id, ...c }] : [],
  );
  if (cases.length === 0)
    throw new Error("no PASS or FAIL line in this log: nothing to record");
  return { date, engine, cases };
}

/** Reads the JSON report of the runner (`<date>-<engine>.json`); a fake report is refused. */
export function parseReportJson(text: string): ParsedRun {
  const report = JSON.parse(text) as {
    date?: string;
    engine?: string;
    mode?: string;
    regrade?: { runDate?: string };
    public?: unknown;
    cases?: {
      id: string;
      pass: boolean;
      skipped?: string;
      ungraded?: string;
      repeats?: { passed: number; scored: number };
    }[];
  };
  if (!Array.isArray(report.cases)) throw new Error("not a report: no cases");
  if (typeof report.mode === "string" && !report.mode.startsWith("live"))
    throw new Error(`this report is not a live run (mode: ${report.mode})`);
  const date = report.regrade?.runDate ?? report.date;
  if (!date) throw new Error("the report has no date");
  const cases = report.cases.flatMap((c) => {
    if (c.skipped) return [];
    if (c.repeats) {
      return c.repeats.scored > 0
        ? [{ id: c.id, passed: c.repeats.passed, runs: c.repeats.scored }]
        : [];
    }
    if (c.ungraded) return [];
    return [{ id: c.id, passed: c.pass ? 1 : 0, runs: 1 }];
  });
  return { date, engine: report.engine ?? null, cases };
}

/** A log or a report, by what the file holds. */
export function parseAny(
  text: string,
  options: { fileName?: string; date?: string },
): ParsedRun {
  return text.trimStart().startsWith("{")
    ? parseReportJson(text)
    : parseRunLog(text, options);
}

/**
 * Adds the entries of a parsed run to the file. A case that is not in `cases` is refused; a run
 * already imported from the same source is skipped, so importing a report twice adds nothing.
 * Returns the entries added and the ones skipped.
 */
export function addRun(
  file: LiveFile,
  parsed: ParsedRun,
  options: {
    source: string;
    commit: string | null;
    /** Case id to hash of the text at the run's commit; a case missing here gets no hash. */
    hashes?: Map<string, string>;
    knownIds: Set<string>;
  },
): { added: LiveRun[]; skipped: string[] } {
  const unknown = parsed.cases
    .filter((c) => !options.knownIds.has(c.id))
    .map((c) => c.id);
  if (unknown.length)
    throw new Error(`cases that are not in cases.yaml: ${unknown.join(", ")}`);
  const added: LiveRun[] = [];
  const skipped: string[] = [];
  for (const c of parsed.cases) {
    if (file.runs.some((r) => r.case === c.id && r.source === options.source)) {
      skipped.push(c.id);
      continue;
    }
    const hash = options.hashes?.get(c.id);
    const run: LiveRun = {
      case: c.id,
      date: parsed.date,
      commit: options.commit,
      engine: parsed.engine,
      passed: c.passed,
      runs: c.runs,
      ...(hash ? { caseHash: hash } : {}),
      source: options.source,
    };
    file.runs.push(run);
    added.push(run);
  }
  return { added, skipped };
}

// ── The lists ────────────────────────────────────────────────────────────────────────────────────

export type Lists = {
  total: number;
  safety: number;
  /** In cases.yaml order. */
  added: string[];
  reworded: string[];
  changed: string[];
  /** Changed cases with a live entry: the entry that counts (the latest by day, then by file order). */
  live: { id: string; run: LiveRun }[];
  notRun: string[];
  baselineCommit: string;
  baselineCount: number;
};

export function computeLists(file: LiveFile, cases: CaseText[]): Lists {
  const added: string[] = [];
  const reworded: string[] = [];
  const live: Lists["live"] = [];
  const notRun: string[] = [];
  for (const c of cases) {
    const base = file.baseline.cases[c.id];
    if (base === c.hash) continue;
    (base === undefined ? added : reworded).push(c.id);
    const mine = file.runs
      .map((run, index) => ({ run, index }))
      .filter(
        ({ run }) =>
          run.case === c.id && (!run.caseHash || run.caseHash === c.hash),
      )
      .sort(
        (a, b) => a.run.date.localeCompare(b.run.date) || a.index - b.index,
      );
    const latest = mine[mine.length - 1];
    if (latest) live.push({ id: c.id, run: latest.run });
    else notRun.push(c.id);
  }
  return {
    total: cases.length,
    safety: cases.filter((c) => c.safety).length,
    added,
    reworded,
    changed: [...added, ...reworded],
    live,
    notRun,
    baselineCommit: file.baseline.commit,
    baselineCount: Object.keys(file.baseline.cases).length,
  };
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-11-17" as "17 November 2026". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
}

/** "a", "a and b", "a, b and c". */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const result = (r: LiveRun) => `${r.passed}/${r.runs}`;
const resultLong = (id: string, r: LiveRun) =>
  `${id} ${r.passed} of ${r.runs} on ${longDate(r.date)}`;

export type Kind =
  | "summary"
  | "detail"
  | "notrun-count"
  | "conversations"
  | "total";
export const KINDS: Kind[] = [
  "summary",
  "detail",
  "notrun-count",
  "conversations",
  "total",
];

/** The text between a pair of markers. One line, so it fits in a sentence or a table cell. */
export function render(kind: Kind, l: Lists): string {
  switch (kind) {
    case "total":
      return `${l.total}`;
    case "notrun-count":
      return `${l.notRun.length}`;
    case "conversations":
      return `${l.total * 3}`;
    case "summary": {
      const live = l.live.length
        ? `${l.live.length} of them have a live result (${joinList(l.live.map(({ id, run }) => `${id} ${result(run)}`))}; a failed live run counts as run live; \`evals/team/live-results.json\`)`
        : "none has a live result";
      const rest = l.notRun.length
        ? `${l.notRun.length} are not yet run live: ${joinList(l.notRun)}`
        : "none is left that was not run live";
      return `${l.total} cases, ${l.safety} safety (${l.changed.length} of them were added or reworded since commit ${l.baselineCommit} (${l.added.length} added, ${l.reworded.length} reworded); ${live}, and ${rest})`;
    }
    case "detail": {
      const live = l.live.length
        ? `Of the ${l.changed.length}, ${l.live.length} have a live result in \`evals/team/live-results.json\` (the latest of each is shown; a failed live run counts as run live): ${joinList(l.live.map(({ id, run }) => `${resultLong(id, run)}${run.commit ? ` (commit ${run.commit})` : ""}`))}.`
        : `Of the ${l.changed.length}, none has a live result in \`evals/team/live-results.json\`.`;
      const rest = l.notRun.length
        ? `The ${l.notRun.length} still not run live are: ${joinList(l.notRun)}.`
        : "None is left that was not run live.";
      return `${l.changed.length} cases were added or reworded after commit ${l.baselineCommit}, the certification run of 16 and 17 November 2026 (${l.baselineCount} cases). ${l.added.length} were added: ${joinList(l.added)}. ${l.reworded.length} were reworded: ${joinList(l.reworded)}. ${live} ${rest}`;
    }
  }
}

const BLOCK =
  /<!-- live-results:begin (\S+) -->([\s\S]*?)<!-- live-results:end \1 -->/g;

/** The document with every generated block rewritten; the markers stay. */
export function rewrite(text: string, l: Lists): string {
  return text.replace(BLOCK, (_all, kind: string) => {
    if (!(KINDS as string[]).includes(kind))
      throw new Error(`unknown block kind: ${kind}`);
    return `<!-- live-results:begin ${kind} -->${render(kind as Kind, l)}<!-- live-results:end ${kind} -->`;
  });
}

/** How many blocks of each kind a document holds. */
export function blocksOf(text: string): string[] {
  return [...text.matchAll(BLOCK)].map((m) => m[1] ?? "");
}

/** The documents that differ from what the generator writes, and the ones with no block at all. */
export async function checkDocs(
  l: Lists,
  root = REPO,
  docs: readonly string[] = DOCS,
): Promise<{ drift: string[]; missing: string[] }> {
  const drift: string[] = [];
  const missing: string[] = [];
  for (const doc of docs) {
    const text = await readFile(join(root, doc), "utf8");
    if (blocksOf(text).length === 0) missing.push(doc);
    else if (rewrite(text, l) !== text) drift.push(doc);
  }
  return { drift, missing };
}

export async function writeDocs(
  l: Lists,
  root = REPO,
  docs: readonly string[] = DOCS,
): Promise<string[]> {
  const changed: string[] = [];
  for (const doc of docs) {
    const path = join(root, doc);
    const text = await readFile(path, "utf8");
    const next = rewrite(text, l);
    if (next !== text) {
      await writeFile(path, next);
      changed.push(doc);
    }
  }
  return changed;
}

export const sourceOf = (path: string) => `report:${basename(path)}`;
