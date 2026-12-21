import {
  IconClock,
  IconHistory,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import {
  PageEmpty,
  PageRows,
  PageSection,
} from "@/components/layout/page-shell";
import { RoutineCalendar } from "@/components/routines/routine-calendar";
import {
  RoutineHistory,
  runStatusOf,
} from "@/components/routines/routine-history";
import { RoutineWeek } from "@/components/routines/routine-week";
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
  ItemFooter,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { MessageId } from "@/freeduet/i18n/catalogs";
import { type T, useAppLanguage } from "@/freeduet/i18n/provider";
import { RoutineAutonomyControl } from "@/freeduet/routine-autonomy-control";
import { appConfig } from "@/lib/generated/application-config";
import { relativeTime } from "@/lib/relative-time";
import {
  deleteRoutineMutationOptions,
  runRoutineNowMutationOptions,
  setRoutineEnabledMutationOptions,
  setRoutineSkipWhenQuietMutationOptions,
} from "@/lib/routines/mutations";
import {
  nothingIsFiring,
  type RoutineRecord,
  routineRunsQueryOptions,
  routinesQueryOptions,
} from "@/lib/routines/queries";
import { routineScheduleText } from "@/lib/routines/schedule-view";
import { readRememberedView, rememberView } from "@/lib/routines/week-view";
import { cn } from "@/lib/utils";
import { queryClient } from "@/query-client";

/**
 * What the last-run cell says, and in what tone.
 *
 * `lastRun === null` and `lastRun.status === null` are different facts, and saying the wrong one
 * invents news: the first is "this routine has never finished a run," the second is "one is open
 * right now" — which is also what a run stuck open after repeated dispatch failures looks like from
 * here. Neither is a failure, so neither gets the destructive tone; only `status: "failed"` does.
 */
function lastRunLabel(
  lastRun: RoutineRecord["lastRun"],
  t: T,
  language: string,
): {
  text: string;
  className: string;
  /** The chip's dot, which carries the tone so the text can stay readable. */
  dot: string;
} {
  if (lastRun === null) {
    return {
      text: t("routines.neverRun"),
      className: "text-muted-foreground",
      dot: "bg-muted-foreground/40",
    };
  }
  if (lastRun.status === null) {
    return {
      text: t("routines.running"),
      className: "text-muted-foreground",
      dot: "animate-pulse bg-muted-foreground",
    };
  }
  const when = lastRun.at
    ? relativeTime(lastRun.at, language)
    : t("time.recently");
  // Before the skip: a missed firing is stored as skipped, and the list must not call it a choice.
  if (lastRun.missed) {
    return {
      text: t("routines.missed", { when }),
      className: "text-amber-600 dark:text-amber-500",
      dot: "bg-amber-500",
    };
  }
  if (lastRun.status === "failed") {
    return {
      text: t("routines.failed", { when }),
      className: "text-destructive",
      dot: "bg-destructive",
    };
  }
  if (lastRun.status === "skipped_quiet") {
    return {
      text: t("routines.skippedQuiet", { when }),
      className: "text-muted-foreground",
      dot: "bg-muted-foreground/40",
    };
  }
  if (lastRun.status === "skipped") {
    return {
      text: t("routines.skipped", { when }),
      className: "text-amber-600 dark:text-amber-500",
      dot: "bg-amber-500",
    };
  }
  if (lastRun.status === "succeeded") {
    return {
      text: t("routines.ran", { when }),
      className: "text-muted-foreground",
      dot: "bg-emerald-500",
    };
  }
  // An outcome this DTO doesn't recognise degrades to a neutral label rather than an invented
  // success — the contract typing (`RoutineRunOutcome | null`) makes a fourth outcome a build-time
  // error, but this is the runtime fallback if that ever slips through.
  return {
    text: t("routines.finished", { when }),
    className: "text-muted-foreground",
    dot: "bg-muted-foreground/40",
  };
}

/**
 * One fact about a routine, worn as a small pill so the footer reads as a row of states rather
 * than a sentence.
 */
function Chip({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-2 py-0.5 text-xs",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Every firing of one routine, newest first, each linking to the thread it ran in. */
function RoutineRuns({ routine }: { routine: RoutineRecord }) {
  const { t, language } = useAppLanguage();
  const runs = useQuery(routineRunsQueryOptions(routine.id, t));
  // Pending renders nothing: "No runs yet." would otherwise flash for the fetch.
  if (runs.isPending) return null;
  if (runs.error)
    return (
      <p className="text-destructive text-xs" role="alert">
        {runs.error.message}
      </p>
    );
  if (!runs.data?.length)
    return (
      <p className="text-muted-foreground text-xs">{t("routines.noRuns")}</p>
    );
  return (
    <ul className="flex w-full flex-col gap-1.5">
      {runs.data.map((run) => {
        const status = runStatusOf(run);
        return (
          <li
            className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs"
            key={run.id}
          >
            <span
              className={cn(
                "inline-flex items-center gap-1.5",
                status.className,
              )}
            >
              <span className={cn("size-1.5 rounded-full", status.dot)} />
              {t(status.key)}
            </span>
            <span className="text-muted-foreground">
              {run.source === "run_now"
                ? t("routines.runNow")
                : run.source === "trigger"
                  ? t("routines.triggered")
                  : t("routines.scheduled")}{" "}
              · {relativeTime(run.startedAt, language)}
            </span>
            {run.channelId ? (
              <Link
                className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
                params={{ channelId: run.channelId }}
                to="/channel/$channelId"
              >
                {t("stalled.open")}
              </Link>
            ) : null}
            {run.error ? (
              <span className="basis-full text-muted-foreground">
                {run.error}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** The three ways to read this screen: the standing instructions, the runs coming up, and the runs that ran. */
type RoutinesView = "routines" | "week" | "next-runs" | "history";

const VIEWS: { id: RoutinesView; label: MessageId }[] = [
  { id: "routines", label: "routines.list" },
  { id: "week", label: "routines.week" },
  { id: "next-runs", label: "routines.nextRuns" },
  { id: "history", label: "routines.history" },
];

/**
 * The signed-in person's standing instructions: a switch to stop one taking effect, and a delete
 * that ends it for good. The Next runs and History views read the same routines, read-only.
 *
 * Scoped by `agentId` on a Bot's Routines page, unscoped on the Routines page. One query either way —
 * the list is owner-scoped and small, so the scope is a filter here rather than a second endpoint.
 */
export function RoutinesList({
  agentId,
  embedded = false,
}: {
  /** Show only the routines this Bot carries out. Absent shows all of the person's. */
  agentId?: string;
  /** Where the page section's own top margin is somebody else's spacing. */
  embedded?: boolean;
} = {}) {
  const { t, language } = useAppLanguage();
  const routines = useQuery(routinesQueryOptions(t));
  const setEnabled = useMutation(
    setRoutineEnabledMutationOptions(queryClient, t),
  );
  const setSkipWhenQuiet = useMutation(
    setRoutineSkipWhenQuietMutationOptions(queryClient, t),
  );
  const deleteRoutine = useMutation(
    deleteRoutineMutationOptions(queryClient, t),
  );
  const runNow = useMutation(runRoutineNowMutationOptions(queryClient, t));
  /** Which routine's run history is open. One at a time keeps the list scannable. */
  const [historyId, setHistoryId] = useState<string | null>(null);
  /** The routine a delete is being confirmed for, or null. Its own dialog rather than one per row. */
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  /** Which view is on. The list is the default; the other two only read. */
  const [view, setView] = useState<RoutinesView>(() => readRememberedView());
  const rows = (routines.data?.routines ?? []).filter(
    (row) => agentId === undefined || row.agentId === agentId,
  );
  const sweep = routines.data?.sweep;
  const noWorker = nothingIsFiring(sweep, rows.length);
  const confirming = rows.find((row) => row.id === confirmingId) ?? null;

  return (
    <PageSection className={embedded ? "mt-0" : undefined}>
      <fieldset
        aria-label={t("routines.viewAria")}
        className="mt-4 flex flex-wrap gap-1"
      >
        {VIEWS.map((item) => (
          <Button
            aria-pressed={view === item.id}
            key={item.id}
            onClick={() => {
              setView(item.id);
              // Only the List | Week choice is kept; the two read-only views are visits.
              if (item.id === "routines" || item.id === "week")
                rememberView(item.id);
            }}
            size="sm"
            type="button"
            variant={view === item.id ? "secondary" : "ghost"}
          >
            {t(item.label)}
          </Button>
        ))}
      </fieldset>

      {setEnabled.error || runNow.error || setSkipWhenQuiet.error ? (
        <p className="mt-4 text-destructive text-sm" role="alert">
          {setEnabled.error?.message ??
            runNow.error?.message ??
            setSkipWhenQuiet.error?.message}
        </p>
      ) : null}

      {/* A fact about the deployment rather than a row to act on, so said as a sentence. */}
      {noWorker ? (
        <p className="mt-4 text-muted-foreground text-sm" role="alert">
          <span className="font-medium text-amber-600 dark:text-amber-500">
            {t("routines.notRunning")}
          </span>{" "}
          {sweep?.lastSweptAt
            ? t("routines.sweepChecked", {
                product: appConfig.brand.productName,
                when: relativeTime(sweep.lastSweptAt, language),
              })
            : t("routines.sweepNever", {
                product: appConfig.brand.productName,
              })}
        </p>
      ) : null}

      {/* Pending renders nothing: the empty-state sentence would otherwise flash for the fetch. The
          other two views wait for the same list, because their rows name each routine. */}
      {routines.isPending ? null : routines.error ? (
        <p className="mt-4 text-destructive text-sm" role="alert">
          {t("routines.loadError")}
        </p>
      ) : view === "week" ? (
        <RoutineWeek agentId={agentId} routines={rows} />
      ) : view === "next-runs" ? (
        <RoutineCalendar agentId={agentId} routines={rows} />
      ) : view === "history" ? (
        <RoutineHistory agentId={agentId} routines={rows} />
      ) : rows.length === 0 ? (
        <PageEmpty>
          {agentId ? t("routines.emptyBot") : t("routines.empty")}
        </PageEmpty>
      ) : (
        <PageRows>
          {rows.map((routine, index) => {
            const lastRun = lastRunLabel(routine.lastRun, t, language);
            return (
              <Fragment key={routine.id}>
                {index > 0 ? <Separator /> : null}
                <Item size="sm">
                  <ItemMedia variant="icon">
                    {routine.enabled ? <IconClock /> : <IconPlayerPause />}
                  </ItemMedia>
                  {/* Paused reads at a glance: the content dims, and a chip below says the word. */}
                  <ItemContent className={routine.enabled ? "" : "opacity-60"}>
                    <ItemTitle>
                      {routineScheduleText(routine, t, language)}
                      <span className="font-normal text-muted-foreground text-xs">
                        {routine.timezone}
                      </span>
                    </ItemTitle>
                    <ItemDescription>{routine.instruction}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    {/*
                     * Binary and immediate: it takes effect when switched, there is no save.
                     * Disabled only while its own write is in flight, so switching one routine
                     * does not freeze the rest of the list — the same idiom the per-tool plugins
                     * page uses for its per-Bot grant switches.
                     */}
                    <Switch
                      aria-label={t("routines.enableAria", {
                        schedule: routineScheduleText(routine, t, language),
                      })}
                      checked={routine.enabled}
                      disabled={
                        setEnabled.isPending &&
                        setEnabled.variables?.id === routine.id
                      }
                      onCheckedChange={(next) =>
                        setEnabled.mutate({ id: routine.id, enabled: next })
                      }
                    />
                  </ItemActions>
                  {/* Two sets — where it stands, and what can be done to it — so they wrap onto a
                      line of their own rather than crowding the title. */}
                  <ItemFooter className="flex-wrap">
                    <div
                      className={cn(
                        "flex flex-wrap items-center gap-1.5",
                        routine.enabled ? "" : "opacity-60",
                      )}
                    >
                      {routine.channel.gone ? (
                        <Chip className="border-destructive/40 text-destructive">
                          {t("routines.channelGone")}
                        </Chip>
                      ) : (
                        // Where it posts is a place, so the chip goes there.
                        <Link
                          params={{ channelId: routine.channel.id }}
                          to="/channel/$channelId"
                        >
                          <Chip className="text-muted-foreground transition-colors hover:text-foreground">
                            {routine.channel.name ??
                              t("routines.untitledChannel")}
                          </Chip>
                        </Link>
                      )}
                      <Chip className={lastRun.className}>
                        <span
                          className={cn("size-1.5 rounded-full", lastRun.dot)}
                        />
                        {lastRun.text}
                      </Chip>
                      {/*
                       * Enabled only: the store recomputes nextRunAt on cron/timezone change or
                       * re-enable, so a disabled routine's stamp is frozen in the past — rendering
                       * it unguarded would announce a stale "3 days ago" as the next run. Paused
                       * takes its place, so the switch's state has a word as well as a position.
                       */}
                      {!routine.enabled ? (
                        <Chip className="text-muted-foreground">
                          {t("bots.paused")}
                        </Chip>
                      ) : new Date(routine.nextRunAt).getTime() <=
                        Date.now() ? (
                        /*
                         * A stamp in the past is a firing the sweep has not picked up, and "Next 5
                         * hours ago" is nonsense. Said as what it is: due, and visibly waiting.
                         */
                        <Chip className="text-amber-600 dark:text-amber-500">
                          <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
                          {t("routines.due")}
                        </Chip>
                      ) : (
                        <Chip className="text-muted-foreground">
                          {t("routines.next", {
                            when: relativeTime(routine.nextRunAt, language),
                          })}
                        </Chip>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {/*
                       * Run now is the Test button, and it does real work: the Bot carries out the
                       * instruction in the channel right away. Offered only while the routine is
                       * on, because a paused routine never runs.
                       */}
                      <Button
                        aria-label={t("routines.runNowAria", {
                          schedule: routineScheduleText(routine, t, language),
                        })}
                        disabled={
                          !routine.enabled ||
                          (runNow.isPending && runNow.variables === routine.id)
                        }
                        onClick={() =>
                          runNow.mutate(routine.id, {
                            onSuccess: () => setHistoryId(routine.id),
                          })
                        }
                        size="sm"
                        title={
                          routine.enabled
                            ? t("routines.runNowTitle")
                            : t("routines.pausedTurnOn")
                        }
                        type="button"
                        variant="outline"
                      >
                        <IconPlayerPlay />
                        {t("routines.runNow")}
                      </Button>
                      <Button
                        aria-expanded={historyId === routine.id}
                        aria-label={t("routines.historyAria", {
                          schedule: routineScheduleText(routine, t, language),
                        })}
                        onClick={() =>
                          setHistoryId(
                            historyId === routine.id ? null : routine.id,
                          )
                        }
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <IconHistory />
                        {t("routines.history")}
                      </Button>
                      <Button
                        aria-label={t("routines.deleteAria", {
                          schedule: routineScheduleText(routine, t, language),
                        })}
                        onClick={() => {
                          deleteRoutine.reset();
                          setConfirmingId(routine.id);
                        }}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <IconTrash />
                        {t("bot.manage.delete")}
                      </Button>
                    </div>
                  </ItemFooter>
                  {/*
                   * D393. One switch and one line of help: a scheduled run is skipped, with no model call,
                   * when nothing new happened since the last run. Run now is never skipped.
                   */}
                  <div className="flex basis-full items-start gap-2">
                    <Switch
                      aria-label={t("routines.skipWhenQuiet.aria", {
                        schedule: routineScheduleText(routine, t, language),
                      })}
                      checked={routine.skipWhenQuiet === true}
                      disabled={
                        setSkipWhenQuiet.isPending &&
                        setSkipWhenQuiet.variables?.id === routine.id
                      }
                      onCheckedChange={(next) =>
                        setSkipWhenQuiet.mutate({
                          id: routine.id,
                          skipWhenQuiet: next,
                        })
                      }
                      size="sm"
                    />
                    <div className="flex flex-col">
                      <span className="text-xs">
                        {t("routines.skipWhenQuiet.label")}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {t("routines.skipWhenQuiet.help")}
                      </span>
                    </div>
                  </div>
                  {/* D408: the person's own switch, off by default (docs/design/routine-autonomy.md). */}
                  <RoutineAutonomyControl
                    botId={routine.agentId}
                    id={routine.id}
                    kind="routine"
                    name={routineScheduleText(routine, t, language)}
                  />
                  {historyId === routine.id ? (
                    <div className="basis-full border-border border-t pt-2">
                      <RoutineRuns routine={routine} />
                    </div>
                  ) : null}
                </Item>
              </Fragment>
            );
          })}
        </PageRows>
      )}

      {/*
       * One dialog for the whole list rather than one per row, keyed by which routine is being
       * confirmed. It names the schedule, not the id or the instruction, because the schedule is
       * the word a person reads first on the row and the one most likely to tell two routines apart
       * at a glance.
       */}
      <Dialog
        onOpenChange={(open) => {
          if (!open) setConfirmingId(null);
        }}
        open={confirming !== null}
      >
        {/* The heavier backdrop, forced: opened from a Bot's dialog this stacks over it, and Base
            UI would otherwise render a nested dialog with no backdrop at all. */}
        <DialogContent overlayClassName="bg-black/20 supports-backdrop-filter:backdrop-blur-sm">
          <DialogHeader>
            <DialogTitle>
              {t("routines.deleteTitle", {
                schedule: confirming
                  ? routineScheduleText(confirming, t, language)
                  : "",
              })}
            </DialogTitle>
            <DialogDescription>
              {t("routines.deleteDescription")}
            </DialogDescription>
          </DialogHeader>
          {deleteRoutine.error ? (
            <DialogBody className="mt-4">
              <p className="text-destructive text-sm" role="alert">
                {deleteRoutine.error.message}
              </p>
            </DialogBody>
          ) : null}
          <DialogFooter className="mt-4">
            <Button
              onClick={() => setConfirmingId(null)}
              size="sm"
              type="button"
              variant="outline"
            >
              {t("settings.cancel")}
            </Button>
            <Button
              disabled={deleteRoutine.isPending}
              onClick={() => {
                if (!confirmingId) return;
                deleteRoutine.mutate(confirmingId, {
                  onSuccess: () => setConfirmingId(null),
                });
              }}
              size="sm"
              type="button"
              variant="destructive"
            >
              {deleteRoutine.isPending
                ? t("bot.manage.deleting")
                : t("bot.manage.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageSection>
  );
}
