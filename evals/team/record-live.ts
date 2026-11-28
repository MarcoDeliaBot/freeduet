/**
 * Records a finished live run in evals/team/live-results.json (D216).
 *
 *   bun evals/team/record-live.ts <run log or report.json> [--commit <sha>] [--date YYYY-MM-DD] [--dry-run]
 *   bun run evals:record <run log or report.json> ...        (from openbot/, path relative to the repository root)
 *
 * The file is either the log of the detached script (`evals/team/reports/run-<UTC>-<pid>.log`) or the
 * JSON report the runner writes at the end. One entry per case is added: runs that passed out of runs
 * graded (a skipped or ungraded run is not counted). `--commit` is the commit the run was made on (default: this
 * checkout's HEAD); the case texts of that commit give each entry its hash, so a later rewording
 * makes the entry stale. Importing the same file twice adds nothing. Then run `bun run evals:lists`.
 */
import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  addRun,
  parseAny,
  parseCases,
  readCases,
  readLive,
  REPO,
  sourceOf,
  writeLive,
} from "./live-results";

function git(args: string[]): string | null {
  const out = Bun.spawnSync(["git", "-C", REPO, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return out.exitCode === 0 ? out.stdout.toString().trim() : null;
}

const { values, positionals } = parseArgs({
  args: Bun.argv.slice(2),
  allowPositionals: true,
  options: {
    commit: { type: "string" },
    date: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});
const path = positionals[0];
if (!path || positionals.length > 1) {
  console.error(
    "usage: record-live.ts <run log or report.json> [--commit <sha>] [--date YYYY-MM-DD] [--dry-run]",
  );
  process.exit(2);
}
// `bun run` starts in openbot/: a path is read from the invoking directory first, then the repository root.
const file = [resolve(path), resolve(REPO, path)].find(
  (p) => Bun.file(p).size > 0,
);
if (!file) {
  console.error(`${path}: no such file`);
  process.exit(2);
}
const parsed = parseAny(await readFile(file, "utf8"), {
  fileName: basename(file),
  date: values.date,
});
const known = await readCases();
const commit = values.commit ?? git(["rev-parse", "--short", "HEAD"]);
let hashes: Map<string, string> | undefined;
const atCommit = commit
  ? git(["show", `${commit}:evals/team/cases.yaml`])
  : null;
if (atCommit) {
  hashes = new Map(parseCases(atCommit).map((c) => [c.id, c.hash]));
} else {
  console.warn(
    `note: cases.yaml at ${commit ?? "(no commit)"} could not be read, so the entries carry no case hash`,
  );
}
const live = await readLive();
const { added, skipped } = addRun(live, parsed, {
  source: sourceOf(file),
  commit: commit ?? null,
  hashes,
  knownIds: new Set(known.map((c) => c.id)),
});
if (!values["dry-run"]) await writeLive(live);
for (const r of added)
  console.log(`${r.case}: ${r.passed} of ${r.runs} (${r.date})`);
console.log(
  `${values["dry-run"] ? "would add" : "added"} ${added.length} entries${skipped.length ? `, ${skipped.length} already recorded from this file` : ""}. Now run: bun run evals:lists`,
);
