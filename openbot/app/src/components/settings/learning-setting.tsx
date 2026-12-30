import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Segmented } from "@/components/duet/kit";
import { PageRows, PageSection } from "@/components/layout/page-shell";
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
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { useT } from "@/freeduet/i18n/provider";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { client, tryClient } from "@/lib/client";

const LEARNING_URL = "/api/freeduet/learning";
const KEY = ["freeduet", "learning-from-mistakes"] as const;

type Mode = "off" | "propose" | "apply";
type State = {
  mode: Mode;
  capPerDay: number;
  appliedToday: number;
  applied: {
    code: string;
    member: string;
    lesson: string;
    days: number;
    appliedAt: string | null;
  }[];
  canChange: boolean;
  canApply: boolean;
};

/**
 * "Learning from mistakes" in Settings (D435, switch 9 of "The person decides"): off, proposals only (the default) or apply alone,
 * and the lessons applied alone, each with one button that switches it off. "Apply alone" opens a warning and a confirmation; the
 * server refuses it without them, from anywhere but the computer, and from a remote session. Drawn only when the server answers
 * with a mode (an administrator, on an installation with FreeDuet's engine service: with FREEDUET_ROUTER=off it sends none).
 */
export function LearningSetting() {
  const t = useT();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const reading = useQuery({
    queryKey: KEY,
    retry: false,
    queryFn: async (): Promise<State | "unreachable"> => {
      const response = await tryClient(LEARNING_URL);
      // 502 is said only to an administrator: the service or its key is missing.
      if (response.status === 502) return "unreachable";
      if (!response.ok) throw new Error(t("learningSwitch.loadError"));
      return response.json();
    },
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });
  const change = useMutation({
    mutationFn: (body: { mode: Mode; confirm?: boolean }) =>
      client(LEARNING_URL, {
        method: "PUT",
        body,
        fallback: t("learningSwitch.saveError"),
      }),
    onSuccess: async () => {
      await refresh();
      setAsking(false);
    },
  });
  const switchOff = useMutation({
    mutationFn: async (
      code: string,
    ): Promise<{ code: string; withdrawn?: string[] }> =>
      (
        await client(`${LEARNING_URL}/lessons/${encodeURIComponent(code)}`, {
          method: "DELETE",
          fallback: t("learningSwitch.saveError"),
        })
      ).json(),
    onSuccess: refresh,
  });
  const members = useQuery({
    ...agentListQueryOptions(),
    enabled:
      reading.data !== "unreachable" &&
      (reading.data?.applied?.length ?? 0) > 0,
  });
  const state = reading.data;
  if (state === "unreachable")
    return (
      <PageSection title={t("learningSwitch.title")}>
        <p className="mt-3 text-sm" role="status">
          {t("learningSwitch.unreachable")}
        </p>
      </PageSection>
    );
  if (!state?.mode) return null;
  const nameOf = (id: string) =>
    members.data?.find((member) => member.id === id)?.name ?? id;
  const labels: Record<Mode, string> = {
    off: t("learningSwitch.off"),
    propose: t("learningSwitch.propose"),
    apply: t("learningSwitch.apply"),
  };
  const help: Record<Mode, string> = {
    off: t("learningSwitch.offHelp"),
    propose: t("learningSwitch.proposeHelp"),
    apply: t("learningSwitch.applyHelp", { cap: state.capPerDay }),
  };
  const modes: Mode[] = state.canApply
    ? ["off", "propose", "apply"]
    : ["off", "propose"];
  const failed = change.error ?? switchOff.error;

  return (
    <PageSection title={t("learningSwitch.title")}>
      <div className="mt-3 grid gap-2">
        {state.canChange ? (
          <Segmented
            label={t("learningSwitch.title")}
            onChange={(mode: Mode) => {
              if (mode === state.mode || change.isPending) return;
              change.reset();
              if (mode === "apply") {
                setUnderstood(false);
                setAsking(true);
              } else change.mutate({ mode });
            }}
            options={modes.map((value) => ({ value, label: labels[value] }))}
            value={state.mode}
          />
        ) : (
          <p className="text-sm">
            {labels[state.mode]}. {t("learningSwitch.atTheComputer")}
          </p>
        )}
        <p className="text-muted-foreground text-sm">{help[state.mode]}</p>
        {state.canApply ? null : (
          <p className="text-muted-foreground text-sm">
            {t("learningSwitch.cannotApply")}
          </p>
        )}
        {switchOff.data?.withdrawn?.length ? (
          <p className="text-sm" role="status">
            {t("learningSwitch.withdrawn", {
              code: switchOff.data.code,
              change: switchOff.data.withdrawn.join(", "),
            })}
          </p>
        ) : null}
        {failed && !asking ? (
          <p className="text-destructive text-sm" role="alert">
            {failed.message}
          </p>
        ) : null}
      </div>
      {state.applied.length > 0 ? (
        <>
          <h3 className="mt-4 font-medium text-sm">
            {t("learningSwitch.appliedTitle")}
          </h3>
          <PageRows>
            {state.applied.map((lesson) => (
              <Item key={lesson.code}>
                <ItemContent>
                  <ItemTitle>
                    {nameOf(lesson.member)} · {lesson.code}
                  </ItemTitle>
                  <ItemDescription className="line-clamp-none break-words">
                    {lesson.lesson}
                  </ItemDescription>
                  {state.mode === "apply" ? null : (
                    <ItemDescription className="line-clamp-none font-medium">
                      {t("learningSwitch.paused")}
                    </ItemDescription>
                  )}
                  <ItemDescription>
                    {t("learningSwitch.seen", {
                      days: lesson.days,
                      date: (lesson.appliedAt ?? "").slice(0, 10),
                    })}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button
                    aria-label={t("learningSwitch.switchOffAria", {
                      code: lesson.code,
                    })}
                    disabled={switchOff.isPending}
                    onClick={() => switchOff.mutate(lesson.code)}
                    size="sm"
                    variant="outline"
                  >
                    {t("learningSwitch.switchOff")}
                  </Button>
                </ItemActions>
              </Item>
            ))}
          </PageRows>
        </>
      ) : null}
      <Dialog onOpenChange={setAsking} open={asking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("learningSwitch.dialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("learningSwitch.applyHelp", { cap: state.capPerDay })}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="mt-4 grid gap-3 overflow-y-auto">
            <section
              aria-label={t("learningSwitch.warningAria")}
              className="rounded-lg border border-destructive/40 bg-destructive/5 p-3"
            >
              <p className="text-sm">{t("learningSwitch.warning")}</p>
              <ul className="mt-2 list-disc pl-5 text-sm">
                <li>{t("learningSwitch.warningUnread")}</li>
                <li>{t("learningSwitch.warningAccess")}</li>
                <li>{t("learningSwitch.warningStays")}</li>
                <li>{t("learningSwitch.warningWhere")}</li>
                <li>{t("learningSwitch.warningEveryone")}</li>
              </ul>
            </section>
            <label className="flex items-start gap-2 text-sm">
              <input
                checked={understood}
                className="mt-1"
                onChange={(event) => setUnderstood(event.target.checked)}
                type="checkbox"
              />
              {t("learningSwitch.understood")}
            </label>
            {change.error ? (
              <p className="text-destructive text-sm" role="alert">
                {change.error.message}
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter className="mt-4">
            <Button onClick={() => setAsking(false)} variant="outline">
              {t("settings.cancel")}
            </Button>
            <Button
              disabled={!understood || change.isPending}
              onClick={() => change.mutate({ mode: "apply", confirm: true })}
            >
              {t("learningSwitch.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageSection>
  );
}
