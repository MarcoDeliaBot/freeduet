/**
 * D451: what the person reads about their learned skills (docs/design/lessons-to-skills.md 4.4). Everything the card
 * shows is decided or computed here, so that the app computes nothing: which version is in front, what may be done with
 * it, the share grounded, the old text of a revision, the member and date of each quote.
 */
import { and, eq, inArray } from "drizzle-orm";
import type { Database } from "../../db/client";
import { agents, noteIndex, type StepLabel } from "../../db/schema";
import {
  approvedBase,
  type LearnedSkills,
  partsOf,
  verdictStamp,
} from "./store";

type Skill = Awaited<ReturnType<LearnedSkills["list"]>>[number];
type Version = Skill["versions"][number];

export type Member = { id: string; name: string };
export type TextView = {
  title: string;
  summary: string;
  steps: string[];
  ifFails: string;
};
export type VersionView = {
  id: string;
  number: number;
  state: Version["state"];
  title: string;
  summary: string;
  ifFails: string;
  steps: {
    text: string;
    member: Member | null;
    /** When the quoted note was written, ISO, or null. */
    date: string | null;
    /** Empty when the quote did not hold, or the note is gone. */
    quote: string;
    unavailable: boolean;
    label: StepLabel | null;
  }[];
  /** The SHA-256 of the title, summary and instructions above: sent back to approve exactly this text. */
  fingerprint: string;
  /** The verdict shown here (`verdictStamp`): sent back with "Approve". */
  stamp: string;
  /** Why it did not pass, or why it is not checked. */
  reason: string | null;
  check: null | {
    engine: string;
    model: string;
    grounded: number;
    total: number;
    percent: number;
    score: number | null;
    previousScore: number | null;
  };
  /** The approved text a revision changes. */
  previous: (TextView & { number: number }) | null;
  evidenceUnavailable: boolean;
  createdAt: string;
  activatedAt: string | null;
  canApprove: boolean;
  /** It did not pass: approving it is the use of the person's setting. */
  didNotPass: boolean;
  canRollback: boolean;
};
export type SkillView = {
  id: string;
  scope: "member" | "team";
  /** The member of a `member` skill; null for the whole team. */
  member: Member | null;
  status: "waiting" | "on" | "off" | "closed";
  /** The version the card shows in front: the waiting one, else the active one, else the last approved. */
  mainId: string;
  activeId: string | null;
  waitingId: string | null;
  /** Newest first. */
  versions: VersionView[];
};

const WAITING = new Set<Version["state"]>([
  "proposed",
  "did_not_pass",
  "not_checked",
]);

/** A note's name starts with the time it was written (`notebook.ts`). Used when the note is gone. */
function stampOf(noteId: string): string | null {
  const parts = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)-/.exec(noteId);
  if (!parts) return null;
  const [, year, month, day, hour, minute, second] = parts;
  const at = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}

const textOf = (version: Version): TextView => ({
  title: version.title,
  summary: version.summary,
  ...partsOf(version.instructions),
});

export async function skillsFor(
  database: Database,
  store: LearnedSkills,
  ownerId: string,
  /** Whether this request may activate anything: the person at the computer (routes.ts). */
  mayActivate: boolean,
): Promise<SkillView[]> {
  let skills = await store.list(ownerId);
  // A verdict holds only against its base: the version in front is opened again before a score is shown.
  let reopened = false;
  for (const skill of skills) {
    const waiting = skill.versions.find((each) => WAITING.has(each.state));
    if (waiting && waiting.state !== "not_checked")
      reopened =
        (await store.reopen(ownerId, waiting.id)) === "not_checked" || reopened;
  }
  if (reopened) skills = await store.list(ownerId);
  const approveFailed = await store.approveFailed(ownerId);

  const evidence = skills.flatMap((skill) =>
    skill.versions.flatMap((version) => version.evidence),
  );
  const memberIds = [
    ...new Set([
      ...evidence.map((each) => each.member),
      ...skills.flatMap((skill) => skill.memberBotId ?? []),
    ]),
  ];
  const names = new Map(
    memberIds.length
      ? (
          await database
            .select({ id: agents.id, name: agents.name })
            .from(agents)
            .where(inArray(agents.id, memberIds))
        ).map((each) => [each.id, each.name])
      : [],
  );
  const memberOf = (id: string): Member => ({ id, name: names.get(id) ?? id });
  const noteIds = [...new Set(evidence.map((each) => each.noteId))];
  const dates = new Map(
    noteIds.length
      ? (
          await database
            .select({
              member: noteIndex.memberBotId,
              noteId: noteIndex.noteId,
              at: noteIndex.notedAt,
            })
            .from(noteIndex)
            .where(
              and(
                eq(noteIndex.ownerUserId, ownerId),
                inArray(noteIndex.noteId, noteIds),
              ),
            )
        ).map((each) => [
          JSON.stringify([each.member, each.noteId]),
          each.at.toISOString(),
        ])
      : [],
  );

  return Promise.all(
    skills
      .filter((skill) => skill.versions.length > 0)
      .map(async (skill) => {
        const { versions } = skill;
        const active = versions.find((each) => each.state === "active");
        const waiting = versions.find((each) => WAITING.has(each.state));
        const approved = [...versions]
          .filter((each) => each.activatedAt)
          .sort(
            (a, b) =>
              (b.activatedAt?.getTime() ?? 0) - (a.activatedAt?.getTime() ?? 0),
          )[0];
        const main = waiting ?? active ?? approved ?? versions[0];
        const base = waiting
          ? await approvedBase(database, skill.id)
          : undefined;
        const view = (version: Version): VersionView => {
          const text = textOf(version);
          // Not checked yet: the text it will be compared with is the approved one now.
          const previousId =
            version.baseVersionId ??
            (version.id === waiting?.id && version.state === "not_checked"
              ? base?.id
              : undefined);
          const previous = versions.find(
            (each) => each.id === previousId && each.id !== version.id,
          );
          const total = version.verdict?.labels.length ?? 0;
          const didNotPass = version.reason !== null && version.score !== null;
          const inFront = version.id === waiting?.id;
          return {
            id: version.id,
            number: version.number,
            state: version.state,
            title: version.title,
            summary: version.summary,
            ifFails: text.ifFails,
            steps: text.steps.map((step, at) => {
              const each = version.evidence.find(
                (item) => item.step === at + 1,
              );
              return {
                text: step,
                member: each ? memberOf(each.member) : null,
                date: each
                  ? (dates.get(JSON.stringify([each.member, each.noteId])) ??
                    stampOf(each.noteId))
                  : null,
                quote: each?.quote ?? "",
                unavailable: each?.unavailable === true,
                label: version.verdict?.labels[at] ?? null,
              };
            }),
            fingerprint: version.fingerprint,
            stamp: verdictStamp(version),
            reason: version.reason,
            check:
              version.verdict && total > 0
                ? {
                    engine: version.checkEngine ?? "",
                    model: version.checkModel ?? "",
                    grounded: version.verdict.grounded,
                    total,
                    // Rounded down, so that 79 and a half never reads as the 80 it did not reach.
                    percent: Math.floor(
                      (version.verdict.grounded * 100) / total,
                    ),
                    score: version.score,
                    previousScore: version.previousScore,
                  }
                : null,
            previous: previous
              ? { number: previous.number, ...textOf(previous) }
              : null,
            evidenceUnavailable: version.evidenceUnavailable,
            createdAt: version.createdAt.toISOString(),
            activatedAt: version.activatedAt?.toISOString() ?? null,
            canApprove:
              mayActivate &&
              inFront &&
              (version.state === "proposed" ||
                (version.state === "did_not_pass" && approveFailed)),
            didNotPass,
            canRollback:
              mayActivate &&
              version.state === "superseded" &&
              version.activatedAt !== null,
          };
        };
        return {
          id: skill.id,
          scope: skill.scope,
          member: skill.memberBotId ? memberOf(skill.memberBotId) : null,
          status: waiting
            ? "waiting"
            : active
              ? "on"
              : approved
                ? "off"
                : "closed",
          mainId: (main as Version).id,
          activeId: active?.id ?? null,
          waitingId: waiting?.id ?? null,
          versions: versions.map(view),
        } satisfies SkillView;
      }),
  );
}
