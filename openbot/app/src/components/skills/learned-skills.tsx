import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageSection } from "@/components/layout/page-shell";
import { LearnedSkillCard } from "@/components/skills/learned-skill-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/freeduet/i18n/provider";
import {
  learnedSkillsQueryOptions,
  useLearnedSkillAction,
} from "@/lib/plugins/learned-skills";

/**
 * "Learned skills" on the Skills page (D451): the person's own, and the one setting of "The person decides" that lets
 * them approve a skill that did not pass. Switching it on opens a warning first; switching it off is one press.
 */
export function LearnedSkills() {
  const t = useT();
  const reading = useQuery(
    learnedSkillsQueryOptions(t("learnedSkills.loadError")),
  );
  const setting = useLearnedSkillAction();
  const [asking, setAsking] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const page = reading.data;
  const label = t("learnedSkills.setting");
  // Turning it on needs a place where approving works at all.
  const canToggle = page
    ? page.approveFailed
      ? page.canChange
      : page.canActivate
    : false;

  return (
    <PageSection
      description={t("learnedSkills.description")}
      title={t("learnedSkills.title")}
    >
      {reading.isPending ? null : !page?.skills ? (
        <p className="mt-4 text-destructive text-sm" role="alert">
          {t("learnedSkills.loadError")}
        </p>
      ) : (
        <div className="mt-4 grid gap-3">
          {page.canChange ? null : (
            <p className="text-sm">{t("learnedSkills.atTheComputer")}</p>
          )}
          {page.canChange && !page.canActivate ? (
            <p className="text-sm">{t("learnedSkills.cannotActivate")}</p>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm">{label}</span>
            <Switch
              aria-label={label}
              checked={page.approveFailed}
              disabled={!canToggle || setting.isPending}
              onCheckedChange={(on: boolean) => {
                setting.reset();
                if (on) {
                  setUnderstood(false);
                  setAsking(true);
                } else setting.mutate({ kind: "setting", enabled: false });
              }}
            />
          </div>
          {setting.error && !asking ? (
            <p className="text-destructive text-sm" role="alert">
              {setting.error.message}
            </p>
          ) : null}
          {page.skills.length === 0 ? (
            <Empty className="h-[140px] border border-dashed">
              <EmptyHeader>
                <EmptyTitle className="text-muted-foreground">
                  {t("learnedSkills.empty")}
                </EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            page.skills.map((skill) => (
              <LearnedSkillCard
                canActivate={page.canActivate}
                canChange={page.canChange}
                key={skill.id}
                skill={skill}
              />
            ))
          )}
        </div>
      )}
      <Dialog onOpenChange={setAsking} open={asking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>
              {t("learnedSkills.warningLead")}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="mt-4 grid gap-3 overflow-y-auto">
            <section
              aria-label={t("learnedSkills.warningAria")}
              className="rounded-lg border border-destructive/40 bg-destructive/5 p-3"
            >
              <ul className="list-disc pl-5 text-sm">
                <li>{t("learnedSkills.warningWrong")}</li>
                <li>{t("learnedSkills.warningRead")}</li>
                <li>{t("learnedSkills.warningAccess")}</li>
              </ul>
            </section>
            <label className="flex items-start gap-2 text-sm">
              <input
                checked={understood}
                className="mt-1"
                onChange={(event) => setUnderstood(event.target.checked)}
                type="checkbox"
              />
              {t("learnedSkills.understood")}
            </label>
            {setting.error ? (
              <p className="text-destructive text-sm" role="alert">
                {setting.error.message}
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter className="mt-4">
            <Button onClick={() => setAsking(false)} variant="outline">
              {t("settings.cancel")}
            </Button>
            <Button
              disabled={!understood || setting.isPending}
              onClick={() =>
                setting.mutate(
                  { kind: "setting", enabled: true },
                  { onSuccess: () => setAsking(false) },
                )
              }
            >
              {t("learnedSkills.turnOn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageSection>
  );
}
