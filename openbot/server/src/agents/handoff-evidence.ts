/**
 * D426: "done" only with evidence (docs/design/handoff-done-when.md).
 *
 * The member asked through a hand-off with a "done when" line names, for each part of it, something it
 * collected in that hop: a file it offered, a snapshot it took, or a tool that answered it. The server
 * keeps what the run's own events show happened, looks each citation up in it, and writes a short
 * record for the member that asked.
 *
 * THE LIMIT: this confirms that cited evidence exists, never that it proves the result. A snapshot of
 * the wrong page is still a snapshot.
 *
 * Read from the run's tool events only, never from what a model says it did. Nothing here is an input
 * to an approval.
 */
import { readOfferedFile } from "@openbot/shared/member-file";
import { UNCERTAIN_OUTCOME_ADVICE } from "../computer/client";
import { REFUSAL_MARKER, TOOL_NOT_CALLED } from "../plugins/tools";

/** What one hop's run showed happened. */
export type HopEvidence = {
  /** Paths of the files the server's own `offer_file` accepted. */
  files: string[];
  /** Ids of the snapshots the member took. */
  snapshots: number[];
  /** Names of the tools that answered without a failure or a refusal. */
  tools: string[];
  /** Actions that were sent and whose answer was lost (D424). */
  uncertain: number;
};

/** The one prefix FreeDuet registers its server tools by (D177). */
const OWN_PREFIX = "mcp__freeduet__";

/**
 * How a call that never got through reads when the member's engine reaches the server over the callback
 * route. The words are `agent-freeduet/freeduet/bridge/callback.py`'s; a test reads that file for them.
 */
export const CALLBACK_FAILURES = [
  "The tool callback could not be completed:",
  "The tool callback returned no readable result.",
] as const;

/**
 * Tools that keep the member's own notes, ask the person, or only queue or show something for later:
 * an answer from one shows nothing done.
 */
const NOT_EVIDENCE = new Set([
  "offer_file", // cited as a file
  "update_whiteboard",
  "write_note",
  "write_review",
  "report_refusal",
  "computer_request_help",
  "computer_request_secret",
  "computer_request_sign_in",
  "message_bot",
  "ask_person",
  "ask_iris",
  "offer_task",
  "start_task",
  "add_tasks",
  "suggest_replies",
  "schedule_follow_up",
  "show_app_access",
]);

const MOST_KEPT = 100;

function objectOf(content: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(content) as unknown;
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** The server's shapes of "this did not work": a thrown headless tool, a refusal, a vendor's error. */
function failed(
  content: string,
  body: Record<string, unknown> | null,
): boolean {
  if (content.startsWith(REFUSAL_MARKER)) return true;
  if (content.startsWith("The vendor reported an error:")) return true;
  if (content.startsWith(TOOL_NOT_CALLED)) return true;
  if (CALLBACK_FAILURES.some((words) => content.startsWith(words))) return true;
  if (!body) return false;
  return (
    body.ok === false ||
    typeof body.error === "string" ||
    body.timedOut === true ||
    (typeof body.exitCode === "number" && body.exitCode !== 0)
  );
}

export function createEvidenceRecorder() {
  const calls = new Map<string, string>();
  const files = new Set<string>();
  const snapshots = new Set<number>();
  const tools = new Set<string>();
  let uncertain = 0;

  /** One tool result, under the name of the call that made it. */
  function result(rawName: string, content: string): void {
    const name = rawName.startsWith(OWN_PREFIX)
      ? rawName.slice(OWN_PREFIX.length)
      : rawName;
    const body = objectOf(content);
    // The gateway's own sentence, at the end of the error of a failed call: never text inside a page.
    if (
      typeof body?.error === "string" &&
      body.error.endsWith(UNCERTAIN_OUTCOME_ADVICE)
    ) {
      uncertain += 1;
      return;
    }
    if (failed(content, body)) return;
    // `computer_read_pages` answers `ok` even when it read none of its pages.
    if (
      name === "computer_read_pages" &&
      Array.isArray(body?.pages) &&
      body.pages.every(
        (page: { error?: unknown }) => typeof page?.error === "string",
      )
    )
      return;
    if (name === "offer_file") {
      const file = readOfferedFile(content);
      if (file && files.size < MOST_KEPT) files.add(file.path);
      return;
    }
    if (
      name === "computer_snapshot" &&
      typeof body?.snapshotId === "number" &&
      snapshots.size < MOST_KEPT
    )
      snapshots.add(body.snapshotId);
    if (!NOT_EVIDENCE.has(name) && tools.size < MOST_KEPT) tools.add(name);
  }

  return {
    result,
    /** One event of the run, as it goes past. */
    event(event: {
      type?: unknown;
      toolCallId?: unknown;
      toolCallName?: unknown;
      content?: unknown;
    }): void {
      if (typeof event.toolCallId !== "string") return;
      if (
        event.type === "TOOL_CALL_START" &&
        typeof event.toolCallName === "string"
      )
        calls.set(event.toolCallId, event.toolCallName);
      if (
        event.type === "TOOL_CALL_RESULT" &&
        typeof event.content === "string"
      )
        result(calls.get(event.toolCallId) ?? "", event.content);
    },
    /** An action carried out outside the run (after a card) whose outcome is unknown. */
    uncertainAction(error: string): void {
      if (error.includes(UNCERTAIN_OUTCOME_ADVICE)) uncertain += 1;
    },
    collected(): HopEvidence {
      return {
        files: [...files],
        snapshots: [...snapshots],
        tools: [...tools],
        uncertain,
      };
    },
  };
}

type Citation = {
  part: string;
  kind: "file" | "snapshot" | "tool" | "none";
  value: string;
};

const CITATION =
  /^[\s>*_`-]*Evidence[*_`]*\s*:\s*(.*?)\s*=\s*[*_`]*(none|file|snapshot|tool)\b[*_`]*\s*(.*)$/i;

const MOST_CITATIONS = 12;

/** The `Evidence: <part> = <citation>` lines of an answer. */
export function citationsIn(answer: string): Citation[] {
  const found: Citation[] = [];
  for (const line of answer.split("\n")) {
    const match = CITATION.exec(line);
    if (!match) continue;
    const kind = (match[2] ?? "none").toLowerCase() as Citation["kind"];
    const value = (match[3] ?? "")
      .trim()
      .replace(/^[`"'*\s]+|[`"'*.;,\s]+$/g, "");
    found.push({ part: match[1] ?? "", kind, value });
    if (found.length === MOST_CITATIONS) break;
  }
  return found;
}

function pathOf(path: string): string {
  return path.replace(/^\/workspace\//, "").replace(/^\.\//, "");
}

function exists(citation: Citation, evidence: HopEvidence): boolean {
  if (citation.kind === "file")
    return evidence.files.some(
      (file) => pathOf(file) === pathOf(citation.value),
    );
  if (citation.kind === "snapshot")
    return (
      /^\d+$/.test(citation.value) &&
      evidence.snapshots.includes(Number(citation.value))
    );
  if (citation.kind === "tool") {
    const name = citation.value.startsWith(OWN_PREFIX)
      ? citation.value.slice(OWN_PREFIX.length)
      : citation.value;
    return evidence.tools.includes(name);
  }
  return false;
}

/** Text a member or a page chose, as data in a sentence a model reads: JSON-quoted and cut. */
function quoted(text: string): string {
  const chars = Array.from(text);
  return JSON.stringify(
    chars.length > 80 ? `${chars.slice(0, 80).join("")}...` : text,
  );
}

function list(items: readonly string[]): string {
  if (items.length === 0) return "none";
  const shown = items.slice(0, 10).join(", ");
  return items.length > 10 ? `${shown} and ${items.length - 10} more` : shown;
}

/**
 * The server's record of one hop, for the member that asked. Written by the server; the only words of
 * the member in it are the parts and values it cited, quoted and cut.
 */
export function evidenceRecord(input: {
  memberName: string;
  answer: string;
  evidence: HopEvidence;
  /** Whether the hop carried a "done when" line, and so the member was asked to cite evidence. */
  lined: boolean;
  /** What the record cannot see: an earlier attempt, or the part before a card. */
  unseen?: string;
}): string {
  const { evidence } = input;
  const recorded = `in this hop: files offered: ${list(evidence.files.map(quoted))}; snapshots: ${list(evidence.snapshots.map(String))}; tools that answered: ${list(evidence.tools)}.`;
  const uncertain = `- Actions with an uncertain outcome: ${evidence.uncertain}.`;
  const unseen = input.unseen ? [`- Not in this record: ${input.unseen}`] : [];
  // D428: nothing was asked of the member, so there is no citation to report and nothing was checked.
  if (!input.lined)
    return [
      `Server's record for this job, written by the server from the run's own events and not by ${input.memberName}. No "done when" line was given for this job, so nothing was checked against one.`,
      `- Called ${recorded}`,
      uncertain,
      ...unseen,
    ].join("\n");
  const citations = citationsIn(input.answer);
  const cite = (each: Citation) =>
    `${quoted(each.part)} = ${each.kind} ${quoted(each.value)}`;
  const claimed = citations.filter((each) => each.kind !== "none");
  const found = claimed.filter((each) => exists(each, evidence));
  const missing = claimed.filter((each) => !exists(each, evidence));
  const without = citations.filter((each) => each.kind === "none");
  return [
    `Server's evidence record for this job, written by the server from the run's own events and not by ${input.memberName}. It confirms that cited evidence exists, not that it proves the result.`,
    `- Evidence recorded ${recorded}`,
    `- Cited by the member and found: ${list(found.map(cite))}.`,
    `- Cited by the member but not found: ${list(missing.map(cite))}.`,
    `- Parts the member says it has no evidence for: ${list(without.map((each) => quoted(each.part)))}.`,
    ...(citations.length === 0 ? ["- The member cited nothing."] : []),
    uncertain,
    ...unseen,
  ].join("\n");
}
