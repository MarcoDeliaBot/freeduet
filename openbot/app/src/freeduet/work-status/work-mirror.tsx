import { useCopilotChatConfiguration } from "@copilotkit/react-core/v2";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { DuetIcon } from "@/components/duet/icons";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { englishT, type T, useAppLanguage } from "@/freeduet/i18n/provider";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { client } from "@/lib/client";
import { readScreenshot, type Screenshot } from "@/lib/computers/screen";
import { type HandoffState, stepText, workStatusQueryOptions } from "./status";
import "./work-status.css";

/**
 * D189: the one-way mirror. A window on one hand-off that lets the person watch a colleague work without disturbing
 * him: the task as handed over, his steps so far, the state, and his screen when he has one.
 *
 * READ ONLY, AND SAYS SO IN THE CODE. It has no text box, no send button and no control of any kind. Opening it, and
 * every poll while it is open, is a GET: `GET /api/freeduet/work-status/:id` (the steps) and the screen read the
 * computer panel already makes. Nothing here posts, so watching adds no message, no run, no approval and no wake-up
 * to the hand-off. The live screen is NOT `ComputerView`: that component carries Take control, a secret box with a
 * Send button and the demonstration recorder, which a mirror must not offer.
 */
export type MirrorStep = {
  at: string;
  role: "assistant" | "tool";
  text?: string;
  tool?: string;
  label?: string;
};

/** D190: the colleague's whiteboard as the server filtered it. Drawn read-only. */
export type WhiteboardState = "to do" | "doing" | "tested" | "failed";
export type Whiteboard = {
  understand: string;
  plan: string;
  parts: Array<{ text: string; state: WhiteboardState }>;
  join: WhiteboardState;
  retest: WhiteboardState;
  deliver: string;
  updatedAt: string;
};

const BOARD_STATE_KEYS = {
  "to do": "whiteboard.state.todo",
  doing: "whiteboard.state.doing",
  tested: "whiteboard.state.tested",
  failed: "whiteboard.state.failed",
} as const;

/** The whiteboard section of the mirror: plain text only, no input of any kind. */
export function WhiteboardView({ board }: { board: Whiteboard }) {
  const { t } = useAppLanguage();
  const state = (value: WhiteboardState) => t(BOARD_STATE_KEYS[value]);
  return (
    <section data-testid="mirror-whiteboard">
      <h3 className="font-medium text-sm">{t("whiteboard.title")}</h3>
      <dl>
        {board.understand ? (
          <>
            <dt className="fd-ws-title">{t("whiteboard.understand")}</dt>
            <dd data-testid="whiteboard-understand">{board.understand}</dd>
          </>
        ) : null}
        {board.plan ? (
          <>
            <dt className="fd-ws-title">{t("whiteboard.plan")}</dt>
            <dd data-testid="whiteboard-plan">{board.plan}</dd>
          </>
        ) : null}
        {board.parts.length > 0 ? (
          <>
            <dt className="fd-ws-title">{t("whiteboard.parts")}</dt>
            <dd>
              <ul>
                {board.parts.map((part, index) => (
                  <li
                    data-state={part.state}
                    data-testid="whiteboard-part"
                    // biome-ignore lint/suspicious/noArrayIndexKey: parts have no id; the list is replaced whole on each write.
                    key={`${index}-${part.text}`}
                  >
                    {part.text} · {state(part.state)}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        ) : null}
        <dt className="fd-ws-title">{t("whiteboard.join")}</dt>
        <dd data-testid="whiteboard-join">{state(board.join)}</dd>
        <dt className="fd-ws-title">{t("whiteboard.retest")}</dt>
        <dd data-testid="whiteboard-retest">{state(board.retest)}</dd>
        {board.deliver ? (
          <>
            <dt className="fd-ws-title">{t("whiteboard.deliver")}</dt>
            <dd data-testid="whiteboard-deliver">{board.deliver}</dd>
          </>
        ) : null}
      </dl>
    </section>
  );
}

export type Mirror = {
  id: string;
  fromBotId: string;
  toBotId: string;
  toName: string;
  threadId: string | null;
  state: HandoffState;
  since: string;
  lastEventAt: string | null;
  stalled: { reason: string } | null;
  task: string;
  steps: MirrorStep[];
  more: boolean;
  /** D190: absent or null when the colleague wrote no whiteboard. */
  whiteboard?: Whiteboard | null;
  plan?: { tested: number; total: number } | null;
  at: string;
};

/** How often the open panel asks again while the hand-off is open. */
export const MIRROR_POLL_MS = 3_000;

export const mirrorQueryOptions = (
  hopId: string,
  fallback: string = englishT("mirror.loadFallback"),
) => ({
  queryKey: ["freeduet", "work-mirror", hopId],
  queryFn: () =>
    client<Mirror>(
      `/api/freeduet/work-status/${encodeURIComponent(hopId)}`,
      "work-mirror",
      { fallback },
    ),
  // Stops when the hand-off ends; the query is only mounted while the panel is open, so closing it stops it too.
  refetchInterval: (query: { state: { data: Mirror | undefined } }) =>
    query.state.data && query.state.data.state !== "done"
      ? MIRROR_POLL_MS
      : (false as const),
  retry: false,
});

function stateKey(mirror: Pick<Mirror, "state" | "stalled">) {
  if (mirror.stalled) return "mirror.state.didNotFinish" as const;
  return `mirror.state.${mirror.state}` as const;
}

/** The colleague's screen, read-only: one frame at a time from the same read the computer panel uses. */
function MirrorScreen({ botId, name }: { botId: string; name: string }) {
  const { t } = useAppLanguage();
  const [frame, setFrame] = useState<Screenshot | null>(null);
  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const { frame: next } = await readScreenshot(botId);
      if (!current) return;
      setFrame(next ?? null);
      timer = setTimeout(tick, 2_000);
    };
    void tick();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [botId]);
  return (
    <section
      aria-label={t("mirror.screen", { name })}
      data-testid="mirror-screen"
    >
      {frame ? (
        <img
          alt={t("mirror.screen", { name })}
          className="w-full rounded-2xl border"
          src={`data:image/png;base64,${frame.base64}`}
        />
      ) : (
        <p className="fd-ws-title">{t("mirror.noScreen")}</p>
      )}
    </section>
  );
}

function StepRow({ step, name, t }: { step: MirrorStep; name: string; t: T }) {
  return (
    <li className="py-2" data-role={step.role} data-testid="mirror-step">
      {step.role === "assistant" ? (
        <>
          <span className="fd-ws-title">{t("mirror.said", { name })}</span>
          <span>{step.text}</span>
        </>
      ) : (
        <span>
          {t("mirror.usedTool", {
            step: stepText(step.label ?? "working", t),
            tool: step.tool ?? "",
          })}
        </span>
      )}
    </li>
  );
}

/** The panel's body, from one `Mirror`; exported for its tests. Nothing in it can send anything. */
export function MirrorBody({ mirror }: { mirror: Mirror }) {
  const { t } = useAppLanguage();
  const name = mirror.toName;
  const live = ["working", "waiting", "stuck"].includes(mirror.state);
  return (
    <div className="grid gap-4 p-4" data-testid="mirror-body">
      <p className="fd-ws-title">{t("mirror.purpose", { name })}</p>
      <p
        aria-live="polite"
        data-state={mirror.state}
        data-testid="mirror-state"
      >
        <strong>{t(stateKey(mirror))}</strong>
        {mirror.stalled
          ? ` · ${t("mirror.why", { reason: mirror.stalled.reason })}`
          : null}
      </p>
      <section>
        <h3 className="font-medium text-sm">{t("mirror.task")}</h3>
        <p data-testid="mirror-task">{mirror.task}</p>
      </section>
      {mirror.whiteboard ? <WhiteboardView board={mirror.whiteboard} /> : null}
      <section>
        <h3 className="font-medium text-sm">{t("mirror.steps", { name })}</h3>
        {mirror.steps.length === 0 ? (
          <p className="fd-ws-title">{t("mirror.noSteps", { name })}</p>
        ) : (
          <ul>
            {mirror.steps.map((step, index) => (
              <StepRow
                // biome-ignore lint/suspicious/noArrayIndexKey: a step has no id; two can share a second, and the list only grows at its end.
                key={`${step.at}-${index}`}
                name={name}
                step={step}
                t={t}
              />
            ))}
          </ul>
        )}
        {mirror.more ? (
          <p className="fd-ws-title" data-testid="mirror-more">
            {t("mirror.more")}
          </p>
        ) : null}
      </section>
      {live ? <MirrorScreen botId={mirror.toBotId} name={name} /> : null}
      {mirror.state === "done" ? (
        <p className="fd-ws-title">{t("mirror.ended")}</p>
      ) : null}
    </div>
  );
}

/** Fetches one hand-off's view and polls while it is open. Mounted only while the panel is open. */
export function MirrorPanel({ hopId }: { hopId: string }) {
  const { t } = useAppLanguage();
  const mirror = useQuery(mirrorQueryOptions(hopId, t("mirror.loadFallback")));
  if (mirror.data) return <MirrorBody mirror={mirror.data} />;
  return (
    <p className="fd-ws-title p-4" role="status">
      {mirror.isError ? t("mirror.loadError") : t("mirror.loading")}
    </p>
  );
}

/**
 * "Watch": a button that opens the mirror as a sheet. It is a plain button (never inside a link), so it can sit in
 * the strip row, under the work card and in the colleague's own chat.
 */
export function WatchButton({ hopId, name }: { hopId: string; name: string }) {
  const { t } = useAppLanguage();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        aria-label={t("mirror.watchLabel", { name })}
        className="fd-ws-watch"
        data-testid="watch-button"
        onClick={() => setOpen(true)}
        type="button"
      >
        {t("mirror.watch")}
      </button>
      <Sheet onOpenChange={setOpen} open={open}>
        <SheetContent
          className="duet-face max-h-[92svh] gap-0 overflow-y-auto rounded-t-[38px] border-0 bg-duet-surface text-duet-ink"
          showCloseButton={false}
          side="bottom"
        >
          <SheetHeader className="flex-row items-center justify-between px-4 pt-4 pb-0">
            <SheetTitle className="type-body font-semibold text-duet-ink">
              {t("mirror.title", { name })}
            </SheetTitle>
            <SheetClose
              render={
                <button
                  aria-label={t("mirror.close")}
                  className="duet-glass grid size-11 place-items-center rounded-full text-duet-ink shadow-duet-glass"
                  type="button"
                />
              }
            >
              <DuetIcon name="x" size={18} />
            </SheetClose>
          </SheetHeader>
          {open ? <MirrorPanel hopId={hopId} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

/**
 * In the colleague's own chat, while he has an open hand-off: "Working on a task for <asker>: Watch". The asker is the
 * member that handed the work over (Iris, usually); the conversation itself is not named, because the hop knows its id and
 * not its title. Nothing when no hand-off to this colleague is open.
 */
export function WorkingOnTaskLine({ botId }: { botId: string | undefined }) {
  // As the strip does: with no conversation id (a screen outside a chat, or a test with no query client) nothing is read.
  const threadId = useCopilotChatConfiguration()?.threadId;
  if (!threadId) return null;
  return <TaskLine botId={botId} />;
}

function TaskLine({ botId }: { botId: string | undefined }) {
  const { t } = useAppLanguage();
  const status = useQuery(workStatusQueryOptions());
  const agents = useQuery(agentListQueryOptions());
  const hop = (status.data?.handoffs ?? []).find(
    (each) => each.toBotId === botId && each.state !== "done",
  );
  if (!hop) return null;
  const asker =
    agents.data?.find((agent) => agent.id === hop.fromBotId)?.name ??
    hop.fromBotId;
  return (
    <div className="fd-ws fd-ws-strip" data-testid="working-on-task">
      <span>{t("mirror.chatLine", { asker })}</span>{" "}
      <WatchButton hopId={hop.id} name={hop.toName} />
    </div>
  );
}
