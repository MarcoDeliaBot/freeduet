import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import {
  type LearnedSkill,
  type LearnedText,
  type LearnedVersion,
  useLearnedSkillAction,
} from "@/lib/plugins/learned-skills";

/**
 * One learned skill (D451, docs/design/lessons-to-skills.md 4.4), for the Skills page and the conversation with
 * Iris (D454). It holds its own actions, so it needs only the skill and what this browser may do.
 *
 * Every text of a skill and of a note is drawn as a text node: no HTML, no markdown, no link. The words a model wrote are
 * only ever read.
 */
export function LearnedSkillCard({
  skill,
  canChange,
  canActivate,
}: {
  skill: LearnedSkill;
  canChange: boolean;
  canActivate: boolean;
}) {
  const { t, number } = useAppLanguage();
  const headingId = useId();
  const action = useLearnedSkillAction();
  const [deleting, setDeleting] = useState(false);
  const main = skill.versions.find((each) => each.id === skill.mainId);
  if (!main) return null;
  const earlier = skill.versions.filter((each) => each.id !== main.id);
  const waiting = skill.waitingId === main.id;
  const busy = action.isPending;
  // The fingerprint that came with the text drawn here, and the stamp of the verdict drawn with it.
  const shown = (version: LearnedVersion) => ({
    skillId: skill.id,
    versionId: version.id,
    fingerprint: version.fingerprint,
  });
  const approve = (version: LearnedVersion) =>
    action.mutate({
      kind: "approve",
      ...shown(version),
      stamp: version.stamp,
    });
  const rollBack = (version: LearnedVersion) =>
    action.mutate({ kind: "rollback", ...shown(version) });
  // A button's accessible name starts with the words on it, then says which skill.
  const named = (words: string) => `${words}: ${main.title}`;
  const approveWords = main.didNotPass
    ? t("learnedSkills.approveAnyway")
    : t("learnedSkills.approve");
  const status = {
    waiting:
      skill.activeId === null
        ? t("learnedSkills.statusWaiting")
        : t("learnedSkills.statusWaitingRevision"),
    on: t("learnedSkills.statusOn"),
    off: t("learnedSkills.statusOff"),
    closed: t("learnedSkills.statusClosed"),
  }[skill.status];

  return (
    <article
      aria-labelledby={headingId}
      className="min-w-0 rounded-xl border border-border bg-card p-4 text-card-foreground"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="min-w-0 break-words font-medium" id={headingId}>
          {main.title}
        </h3>
        <span className="rounded-full border border-border px-2 py-0.5 text-xs">
          {status}
        </span>
      </header>
      <p className="mt-1 text-muted-foreground text-sm">
        {skill.member
          ? t("learnedSkills.forMember", { name: skill.member.name })
          : t("learnedSkills.forTeam")}
      </p>

      {main.previous ? (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <section
            aria-label={t("learnedSkills.oldText")}
            className="min-w-0 rounded-lg bg-muted/50 p-3"
          >
            <h4 className="font-medium text-sm">
              {t("learnedSkills.oldText")}
            </h4>
            <PlainText text={main.previous} />
          </section>
          <section
            aria-label={t("learnedSkills.newText")}
            className="min-w-0 rounded-lg border border-border p-3"
          >
            <h4 className="font-medium text-sm">
              {t("learnedSkills.newText")}
            </h4>
            <VersionText version={main} />
          </section>
        </div>
      ) : (
        <VersionText version={main} />
      )}

      <Verdict version={main} />

      {waiting || skill.activeId === main.id ? (
        <p className="mt-3 text-sm">{t("learnedSkills.use")}</p>
      ) : null}
      {main.evidenceUnavailable ? (
        <p className="mt-2 text-muted-foreground text-sm">
          {t("learnedSkills.evidenceGone")}
        </p>
      ) : null}
      {skill.checking ? (
        <p className="mt-2 text-sm" role="status">
          {t("learnedSkills.checking")}
        </p>
      ) : null}
      {canChange && waiting && !main.canApprove && main.didNotPass ? (
        <p className="mt-2 text-sm">
          {canActivate
            ? t("learnedSkills.needsSetting")
            : t("learnedSkills.cannotActivate")}
        </p>
      ) : null}
      {action.error ? (
        <p className="mt-2 text-destructive text-sm" role="alert">
          {action.error.message}
        </p>
      ) : null}

      {canChange ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {main.canApprove ? (
            <Button
              aria-label={named(approveWords)}
              disabled={busy}
              onClick={() => approve(main)}
              size="sm"
            >
              {approveWords}
            </Button>
          ) : null}
          {main.canRollback ? (
            <Button
              aria-label={named(t("learnedSkills.switchOn"))}
              disabled={busy}
              onClick={() => rollBack(main)}
              size="sm"
            >
              {t("learnedSkills.switchOn")}
            </Button>
          ) : null}
          {waiting ? (
            <Button
              aria-label={named(t("learnedSkills.refuse"))}
              disabled={busy}
              onClick={() =>
                action.mutate({
                  kind: "refuse",
                  skillId: skill.id,
                  versionId: main.id,
                })
              }
              size="sm"
              variant="outline"
            >
              {t("learnedSkills.refuse")}
            </Button>
          ) : null}
          {waiting && main.state === "not_checked" && !skill.checking ? (
            <Button
              aria-label={named(t("learnedSkills.recheck"))}
              disabled={busy}
              onClick={() =>
                action.mutate({
                  kind: "recheck",
                  skillId: skill.id,
                  versionId: main.id,
                })
              }
              size="sm"
              variant="outline"
            >
              {t("learnedSkills.recheck")}
            </Button>
          ) : null}
          {skill.activeId ? (
            <Button
              aria-label={named(t("learnedSkills.switchOff"))}
              disabled={busy}
              onClick={() =>
                action.mutate({ kind: "switch-off", skillId: skill.id })
              }
              size="sm"
              variant="outline"
            >
              {t("learnedSkills.switchOff")}
            </Button>
          ) : null}
          <Button
            aria-label={named(t("learnedSkills.delete"))}
            disabled={busy}
            onClick={() => setDeleting(true)}
            size="sm"
            variant="ghost"
          >
            {t("learnedSkills.delete")}
          </Button>
        </div>
      ) : null}

      {skill.activeId ? (
        <p className="mt-2 text-muted-foreground text-xs">
          {t("learnedSkills.switchOffNote")}
        </p>
      ) : null}

      {earlier.length > 0 ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm">
            {t("learnedSkills.history", { count: number(earlier.length) })}
          </summary>
          <ul className="mt-2 grid gap-2">
            {earlier.map((version) => (
              <li
                className="min-w-0 rounded-lg border border-border p-3"
                key={version.id}
              >
                <details>
                  <summary className="cursor-pointer break-words text-sm">
                    {t("learnedSkills.version", {
                      number: number(version.number),
                    })}
                    {" · "}
                    <StateName version={version} />
                    {" · "}
                    {version.title}
                  </summary>
                  <VersionText version={version} />
                  <Verdict version={version} />
                  {version.canRollback ? (
                    <Button
                      aria-label={`${t("learnedSkills.rollback")}: ${version.title} (${t("learnedSkills.version", { number: number(version.number) })})`}
                      className="mt-2"
                      disabled={busy}
                      onClick={() => rollBack(version)}
                      size="sm"
                      variant="outline"
                    >
                      {t("learnedSkills.rollback")}
                    </Button>
                  ) : null}
                </details>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <Dialog onOpenChange={setDeleting} open={deleting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("learnedSkills.deleteTitle")}</DialogTitle>
            <DialogDescription>
              {t("learnedSkills.deleteBody", { title: main.title })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button onClick={() => setDeleting(false)} variant="outline">
              {t("settings.cancel")}
            </Button>
            <Button
              disabled={busy}
              onClick={() => {
                setDeleting(false);
                action.mutate({ kind: "delete", skillId: skill.id });
              }}
              variant="destructive"
            >
              {t("learnedSkills.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}

function StateName({ version }: { version: LearnedVersion }) {
  const { t } = useAppLanguage();
  return {
    proposed: t("learnedSkills.stateProposed"),
    active: t("learnedSkills.stateActive"),
    superseded: t("learnedSkills.stateSuperseded"),
    refused: t("learnedSkills.stateRefused"),
    not_checked: t("learnedSkills.stateNotChecked"),
    did_not_pass: t("learnedSkills.stateDidNotPass"),
    withdrawn: t("learnedSkills.stateWithdrawn"),
  }[version.state];
}

/** A text with no evidence: the approved text a revision changes. */
function PlainText({ text }: { text: LearnedText }) {
  const { t } = useAppLanguage();
  return (
    <div className="mt-2 break-words text-sm">
      <p className="font-medium">{text.title}</p>
      <p className="mt-1">
        <span className="text-muted-foreground">
          {t("learnedSkills.whenToUse")}
        </span>{" "}
        {text.summary}
      </p>
      <ol className="mt-2 list-decimal pl-5">
        {text.steps.map((step, at) => (
          // The same words may be two steps of one text.
          // biome-ignore lint/suspicious/noArrayIndexKey: the text of a version never changes.
          <li key={at}>{step}</li>
        ))}
      </ol>
      <p className="mt-2">
        <span className="text-muted-foreground">
          {t("learnedSkills.ifFails")}
        </span>{" "}
        {text.ifFails}
      </p>
    </div>
  );
}

/** A version's text as it would be activated, each step with the words it rests on. */
function VersionText({ version }: { version: LearnedVersion }) {
  const { t, date } = useAppLanguage();
  const labels = {
    grounded: t("learnedSkills.labelGrounded"),
    hallucinated: t("learnedSkills.labelHallucinated"),
    contradicted: t("learnedSkills.labelContradicted"),
  };
  return (
    <div className="mt-2 break-words text-sm">
      <p>
        <span className="text-muted-foreground">
          {t("learnedSkills.whenToUse")}
        </span>{" "}
        {version.summary}
      </p>
      <ol className="mt-2 grid list-decimal gap-2 pl-5">
        {version.steps.map((step, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the text of a version never changes.
          <li key={at}>
            <p>{step.text}</p>
            <div className="mt-1 border-border border-l-2 pl-2 text-muted-foreground">
              {step.unavailable ? (
                <p>{t("learnedSkills.evidenceGone")}</p>
              ) : step.quote ? (
                <blockquote className="whitespace-pre-wrap">
                  “{step.quote}”
                </blockquote>
              ) : (
                <p>{t("learnedSkills.noQuote")}</p>
              )}
              <p className="text-xs">
                {[
                  step.member?.name,
                  step.date
                    ? date(new Date(step.date), { dateStyle: "medium" })
                    : null,
                  step.label ? labels[step.label] : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-2">
        <span className="text-muted-foreground">
          {t("learnedSkills.ifFails")}
        </span>{" "}
        {version.ifFails}
      </p>
    </div>
  );
}

/** What the second model said, and why a version is not offered. */
function Verdict({ version }: { version: LearnedVersion }) {
  const { t, number } = useAppLanguage();
  const reasons: Record<string, string> = {
    contradicted: t("learnedSkills.reasonContradicted"),
    not_grounded: t("learnedSkills.reasonNotGrounded"),
    no_higher_score: t("learnedSkills.reasonNoHigherScore"),
    no_answer: t("learnedSkills.reasonNoAnswer"),
    bad_answer: t("learnedSkills.reasonBadAnswer"),
    base_changed: t("learnedSkills.reasonBaseChanged"),
  };
  const { check } = version;
  const score = (value: number) =>
    number(value, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  return (
    <div className="mt-3 text-sm">
      {version.reason || version.state === "not_checked" ? (
        <p className="font-medium">
          {(version.reason && reasons[version.reason]) ||
            t("learnedSkills.stateNotChecked")}
        </p>
      ) : null}
      {check ? (
        <ul className="text-muted-foreground">
          <li>
            {t("learnedSkills.checkedBy", {
              engine: [check.engine, check.model].filter(Boolean).join(", "),
            })}
          </li>
          <li>
            {t("learnedSkills.share", {
              grounded: number(check.grounded),
              total: number(check.total),
              percent: number(check.percent),
            })}
          </li>
          {check.score === null ? null : (
            <li>
              {check.previousScore === null
                ? t("learnedSkills.score", { score: score(check.score) })
                : t("learnedSkills.scores", {
                    score: score(check.score),
                    previous: score(check.previousScore),
                  })}
            </li>
          )}
        </ul>
      ) : null}
    </div>
  );
}
