/**
 * Writes, or checks, the lists and counts of live eval results in the documents (D216).
 *
 *   bun evals/team/live-lists.ts           rewrite every block between the markers
 *   bun evals/team/live-lists.ts --check   exit 1 when a document differs from what would be written
 *   bun run evals:lists / evals:lists:check   the same, from openbot/
 *
 * A block is `<!-- live-results:begin KIND -->text<!-- live-results:end KIND -->`; KIND is summary,
 * detail, notrun-count or conversations (live-results.ts). The data are evals/team/live-results.json
 * and evals/team/cases.yaml; a hand-edit of a block is undone by the next run and fails CI.
 */
import {
  checkDocs,
  computeLists,
  DOCS,
  readCases,
  readLive,
  writeDocs,
} from "./live-results";

const check = Bun.argv.includes("--check");
const lists = computeLists(await readLive(), await readCases());
if (check) {
  const { drift, missing } = await checkDocs(lists);
  for (const d of missing)
    console.error(`${d}: no live-results block (it must hold at least one)`);
  for (const d of drift)
    console.error(
      `${d}: a generated block differs from live-results.json. Run: bun run evals:lists, and commit the result.`,
    );
  if (drift.length || missing.length) process.exit(1);
  console.log(
    `${DOCS.length} documents match live-results.json (${lists.live.length} run live, ${lists.notRun.length} not yet run live).`,
  );
} else {
  const changed = await writeDocs(lists);
  console.log(
    changed.length
      ? `rewrote ${changed.join(", ")}`
      : "nothing to change: every block is current",
  );
}
