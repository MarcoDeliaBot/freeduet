import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DuetCard } from "@/components/duet/kit";
import { PageSection } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { agentListQueryOptions } from "@/lib/agents/queries";
import {
  aloneText,
  blockText,
  CLAUDE_ENGINE_ID,
  CLAUDE_MODEL_OPTIONS,
  type ClaudeChoice,
  chainText,
  claudeEffortLabel,
  claudeEffortOptions,
  claudeModelLabel,
  type EngineMode,
  type EnginesReading,
  engineModes,
  leftOutText,
  type MemberSummary,
  modeControlLabel,
  modeGroupLabel,
  moveDownLabel,
  moveUpLabel,
  type OrderBreakKind,
  orderCancelLabel,
  orderConfirmLabel,
  orderTickLabel,
  orderWarningGroupLabel,
  orderWarningText,
  orderWarningTitle,
  pinText,
  recommendedOrderLabel,
  sourceText,
  undoLabel,
} from "./engines-text";
import {
  moved,
  OrderNeedsConfirmation,
  setClaude,
  setMode,
  setOrder,
  undoChange,
} from "./engines-members";
import { type T, useAppLanguage } from "./i18n/provider";
import { MemberPicture } from "./wide/mascot";

/**
 * The "Member assignments" tab (D204): every member's engines at once, and the common jobs in at most three clicks.
 *
 *   See every member's engines   0 clicks: one row per member, its engines as numbered chips.
 *   Change one member's order    open the row (1), move an engine one place (1 each): 2 clicks for one move.
 *   Everyone back to recommended 1 to open the question, 1 to confirm: 2 clicks.
 *   Apply one order to others    "Apply to..." on the row (1), tick one member or "All other members" (1), Apply (1): 3.
 *
 * Nothing about the rules changes. Every write is the request the table has always sent (`PUT .../members/:id/order`,
 * `/mode`, `/claude`), one member at a time, so the server judges each order as before: an order that leaves logins first
 * is refused with `order_needs_confirmation` until the person has ticked "I understand, use this order" and pressed
 * Confirm, and then it applies to that member alone (D115). The page never sends `confirmed` before that tick, for one
 * member or for several. The recommended order never needs a confirmation: it is the group order.
 */

/** An engine of the kind that bills by use, so a member whose list holds one has a paid engine on. */
function isPaidKind(reading: EnginesReading, engineId: string): boolean {
  return (
    reading.engines.find((engine) => engine.id === engineId)?.kind ===
    "anthropic-api"
  );
}

/** `source`'s order, restricted to the engines `target` has, with the engines only `target` has kept at the end. */
export function orderLike(source: string[], target: string[]): string[] {
  return [
    ...source.filter((id) => target.includes(id)),
    ...target.filter((id) => !source.includes(id)),
  ];
}

/** An order waiting for the person's yes, for one member. */
type Waiting = {
  memberId: string;
  order: string[];
  before: string[];
  kind: OrderBreakKind;
  undoing: boolean;
};

type Sheet = {
  from: string;
  picked: string[];
  /** Members whose new order the server wants confirmed, after the first attempt. */
  waiting: Waiting[];
  ticked: boolean;
};

export function EngineMembersList({
  reading,
  onChanged,
}: {
  reading: EnginesReading;
  onChanged: () => unknown;
}) {
  const { t } = useAppLanguage();
  const agents = useQuery(agentListQueryOptions());
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNoticeState] = useState<{
    text: string;
    bad: boolean;
  } | null>(null);
  const setNotice = (text: string | null, bad = false) =>
    setNoticeState(text === null ? null : { text, bad });
  const [said, setSaid] = useState<Record<string, string>>({});
  const [undoable, setUndoable] = useState<Record<string, string>>({});
  const [orderBefore, setOrderBefore] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState<Record<string, Waiting>>({});
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [asking, setAsking] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  const members = reading.members ?? [];
  if (reading.reason || members.length === 0) return null;

  const block = reading.cannotChange ?? null;
  const usable = reading.canChange === true;
  const engineName = (id: string) =>
    reading.engines.find((engine) => engine.id === id)?.name ?? id;
  const memberName = (id: string) =>
    agents.data?.find((agent) => agent.id === id)?.name ?? id;

  const clearPending = (memberId: string) => {
    setPending((now) => {
      const { [memberId]: _gone, ...rest } = now;
      return rest;
    });
    setTicked((now) => {
      const { [memberId]: _gone, ...rest } = now;
      return rest;
    });
  };

  /** Runs one change with the page locked, shows a refusal as a sentence, and reads the list again after it. */
  async function run(job: () => Promise<void>) {
    setBusy(true);
    setFailure(null);
    setNotice(null);
    try {
      await job();
    } catch (error) {
      if (!(error instanceof OrderNeedsConfirmation))
        setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      try {
        await onChanged();
      } finally {
        setBusy(false);
      }
    }
  }

  const sendOrder = (
    member: MemberSummary,
    order: string[],
    confirmed: boolean,
    undoing: boolean,
  ) =>
    run(async () => {
      try {
        const outcome = await setOrder(member.id, order, confirmed, t);
        clearPending(member.id);
        setUndoable((now) => {
          const { [member.id]: _mode, ...rest } = now;
          return rest;
        });
        setOrderBefore((now) => {
          const { [member.id]: _order, ...rest } = now;
          return undoing || !outcome.changed
            ? rest
            : { ...rest, [member.id]: member.chain };
        });
        setSaid((now) => ({
          ...now,
          [member.id]: undoing ? t("engines.undone") : t("engines.saved"),
        }));
      } catch (error) {
        if (error instanceof OrderNeedsConfirmation) {
          setTicked((now) => ({ ...now, [member.id]: false }));
          setPending((now) => ({
            ...now,
            [member.id]: {
              memberId: member.id,
              order,
              before: member.chain,
              kind: error.kind,
              undoing,
            },
          }));
          return;
        }
        throw error;
      }
    });

  const move = (member: MemberSummary, at: number, by: -1 | 1) => {
    const order = moved(member.chain, at, by);
    if (!usable || busy || !order) return;
    clearPending(member.id);
    void sendOrder(member, order, false, false);
  };

  const chooseMode = (member: MemberSummary, mode: EngineMode) => {
    if (!usable || busy || mode === member.mode) return;
    void run(async () => {
      const outcome = await setMode(member.id, mode, t);
      setUndoable((now) => {
        const { [member.id]: _before, ...rest } = now;
        return outcome.status === "changed"
          ? { ...rest, [member.id]: outcome.changeId }
          : rest;
      });
      setOrderBefore((now) => {
        const { [member.id]: _order, ...rest } = now;
        return rest;
      });
      setSaid((now) => ({ ...now, [member.id]: t("engines.saved") }));
    });
  };

  const chooseClaude = (member: MemberSummary, choice: ClaudeChoice) => {
    if (!usable || busy) return;
    void run(async () => {
      await setClaude(member.id, choice, t);
      setSaid((now) => ({ ...now, [member.id]: t("engines.claude.saved") }));
    });
  };

  const undoLast = (member: MemberSummary) => {
    const back = orderBefore[member.id];
    if (back) {
      void sendOrder(member, back, false, true);
      return;
    }
    const changeId = undoable[member.id];
    if (!changeId) return;
    void run(async () => {
      await undoChange(changeId, t);
      setUndoable((now) => {
        const { [member.id]: _undone, ...rest } = now;
        return rest;
      });
      setSaid((now) => ({ ...now, [member.id]: t("engines.undone") }));
    });
  };

  /** Everyone back to the recommended order: the group order, so the server asks for no confirmation. */
  const useRecommendedForAll = () => {
    if (!usable || busy) return;
    setAsking(false);
    void run(async () => {
      const targets = members.filter(
        (member) =>
          member.recommendedChain.length > 0 &&
          (member.ownOrder ||
            member.recommendedChain.join() !== member.chain.join()),
      );
      if (targets.length === 0) {
        setNotice(t("engines.list.bulkNothing"));
        return;
      }
      const failed: string[] = [];
      let done = 0;
      for (const member of targets) {
        try {
          await setOrder(member.id, member.recommendedChain, false, t);
          done += 1;
          clearPending(member.id);
        } catch {
          failed.push(memberName(member.id));
        }
      }
      setNotice(
        failed.length
          ? t("engines.list.bulkPartial", {
              count: String(done),
              failed: String(failed.length),
              names: failed.join(", "),
            })
          : t("engines.list.bulkDone", { count: String(done) }),
        failed.length > 0,
      );
    });
  };

  const openSheet = (from: string) => {
    if (!usable || busy) return;
    setAsking(false);
    setSheet({ from, picked: [], waiting: [], ticked: false });
  };

  const applyOrder = () => {
    if (!sheet || !usable || busy || sheet.picked.length === 0) return;
    const source = members.find((member) => member.id === sheet.from);
    if (!source) return;
    const current = sheet;
    void run(async () => {
      const waiting: Waiting[] = [];
      const failed: string[] = [];
      let done = 0;
      let same = 0;
      for (const id of current.picked) {
        const target = members.find((member) => member.id === id);
        if (!target || target.id === source.id) continue;
        const order = orderLike(source.chain, target.chain);
        if (order.join() === target.chain.join()) {
          same += 1;
          continue;
        }
        try {
          await setOrder(target.id, order, false, t);
          done += 1;
        } catch (error) {
          if (error instanceof OrderNeedsConfirmation)
            waiting.push({
              memberId: target.id,
              order,
              before: target.chain,
              kind: error.kind,
              undoing: false,
            });
          else failed.push(memberName(target.id));
        }
      }
      if (waiting.length > 0) setSheet({ ...current, waiting, ticked: false });
      else setSheet(null);
      setNotice(
        failed.length
          ? t("engines.apply.partial", {
              count: String(done),
              failed: String(failed.length),
              names: failed.join(", "),
            })
          : done === 0 && waiting.length === 0 && same > 0
            ? t("engines.apply.nothing")
            : done > 0
              ? t("engines.apply.done", { count: String(done) })
              : null,
        failed.length > 0,
      );
    });
  };

  const confirmApply = () => {
    if (!sheet || !usable || busy || !sheet.ticked) return;
    const current = sheet;
    void run(async () => {
      const failed: string[] = [];
      let done = 0;
      for (const item of current.waiting) {
        try {
          await setOrder(item.memberId, item.order, true, t);
          done += 1;
        } catch {
          failed.push(memberName(item.memberId));
        }
      }
      setSheet(null);
      setNotice(
        failed.length
          ? t("engines.apply.partial", {
              count: String(done),
              failed: String(failed.length),
              names: failed.join(", "),
            })
          : t("engines.apply.done", { count: String(done) }),
        failed.length > 0,
      );
    });
  };

  const others = sheet
    ? members.filter((member) => member.id !== sheet.from)
    : [];

  return (
    <PageSection
      className="mt-0"
      description={t("engines.list.hint")}
      title={t("engines.members.title")}
    >
      {reading.choices?.state === "unreadable" ? (
        <p
          className="mt-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm"
          role="status"
        >
          {t("engines.block.choices_unreadable")}
        </p>
      ) : null}
      {!usable && block && block !== "choices_unreadable" ? (
        <p className="mt-3 text-duet-ink-2 text-sm">{blockText(block, t)}</p>
      ) : null}
      {usable ? (
        <p className="mt-3 text-duet-ink-2 text-sm">
          {t("engines.order.note")}
        </p>
      ) : null}
      {failure ? (
        <p className="mt-3 mb-2 text-destructive text-sm" role="alert">
          {failure}
        </p>
      ) : null}
      {notice ? (
        <p
          className={
            notice.bad
              ? "mt-3 mb-2 text-destructive text-sm"
              : "mt-3 mb-2 text-sm"
          }
          role={notice.bad ? "alert" : "status"}
        >
          {notice.text}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          disabled={!usable || busy}
          onClick={() => {
            setSheet(null);
            setAsking(true);
          }}
          size="sm"
          variant="outline"
        >
          {t("engines.list.bulk")}
        </Button>
      </div>
      {asking ? (
        <fieldset
          aria-label={t("engines.list.bulk")}
          className="mt-3 min-w-0 rounded-md border border-duet-hair bg-duet-tile px-3 py-3 text-sm"
        >
          <p>{t("engines.list.bulkAsk")}</p>
          <div className="mt-2 flex gap-2">
            <Button
              disabled={!usable || busy}
              onClick={useRecommendedForAll}
              size="sm"
            >
              {t("engines.list.bulkConfirm")}
            </Button>
            <Button
              disabled={busy}
              onClick={() => setAsking(false)}
              size="sm"
              variant="outline"
            >
              {t("settings.cancel")}
            </Button>
          </div>
        </fieldset>
      ) : null}
      {sheet ? (
        <fieldset
          aria-label={t("engines.apply.title", {
            name: memberName(sheet.from),
          })}
          className="mt-3 min-w-0 rounded-md border border-duet-hair bg-duet-tile px-3 py-3 text-sm"
        >
          <legend className="px-1 font-semibold">
            {t("engines.apply.title", { name: memberName(sheet.from) })}
          </legend>
          <p className="text-duet-ink-2">{t("engines.apply.note")}</p>
          <ul className="mt-2 grid gap-x-4 sm:grid-cols-2">
            <li>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  checked={
                    others.length > 0 && sheet.picked.length === others.length
                  }
                  className="size-4"
                  disabled={busy || sheet.waiting.length > 0}
                  onChange={(event) =>
                    setSheet({
                      ...sheet,
                      picked: event.target.checked
                        ? others.map((member) => member.id)
                        : [],
                    })
                  }
                  type="checkbox"
                />
                <span className="font-medium">{t("engines.apply.all")}</span>
              </label>
            </li>
            {others.map((member) => (
              <li key={member.id}>
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    aria-label={t("engines.apply.tickLabel", {
                      name: memberName(member.id),
                    })}
                    checked={sheet.picked.includes(member.id)}
                    className="size-4"
                    disabled={busy || sheet.waiting.length > 0}
                    onChange={(event) =>
                      setSheet({
                        ...sheet,
                        picked: event.target.checked
                          ? [...sheet.picked, member.id]
                          : sheet.picked.filter((id) => id !== member.id),
                      })
                    }
                    type="checkbox"
                  />
                  <span>{memberName(member.id)}</span>
                </label>
              </li>
            ))}
          </ul>
          {sheet.waiting.length > 0 ? (
            <fieldset
              className="mt-3 min-w-0 rounded-md border border-amber-500/60 bg-amber-500/10 px-3 py-3"
              aria-label={t("engines.apply.confirmFor", {
                names: sheet.waiting
                  .map((item) => memberName(item.memberId))
                  .join(", "),
              })}
            >
              {[...new Set(sheet.waiting.map((item) => item.kind))].map(
                (kind) => (
                  <div className="mb-1" key={kind}>
                    <p className="font-semibold">
                      {orderWarningTitle(kind, t)}
                    </p>
                    <p className="mt-1">{orderWarningText(kind, t)}</p>
                  </div>
                ),
              )}
              <p className="mt-1 text-duet-ink-2">
                {t("engines.apply.confirmFor", {
                  names: sheet.waiting
                    .map((item) => memberName(item.memberId))
                    .join(", "),
                })}
              </p>
              <label className="mt-2 flex min-h-11 items-start gap-2">
                <input
                  aria-label={t("engines.order.tick")}
                  checked={sheet.ticked}
                  className="mt-1 size-4"
                  disabled={!usable || busy}
                  onChange={(event) =>
                    setSheet({ ...sheet, ticked: event.target.checked })
                  }
                  type="checkbox"
                />
                <span>{t("engines.order.tick")}</span>
              </label>
              <div className="mt-1 flex gap-2">
                <Button
                  disabled={!usable || busy || !sheet.ticked}
                  onClick={confirmApply}
                  size="sm"
                >
                  {t("engines.order.confirm")}
                </Button>
                <Button
                  disabled={busy}
                  onClick={() => setSheet(null)}
                  size="sm"
                  variant="outline"
                >
                  {t("settings.cancel")}
                </Button>
              </div>
            </fieldset>
          ) : (
            <div className="mt-2 flex gap-2">
              <Button
                disabled={!usable || busy || sheet.picked.length === 0}
                onClick={applyOrder}
                size="sm"
              >
                {t("engines.apply.go")}
              </Button>
              <Button
                disabled={busy}
                onClick={() => setSheet(null)}
                size="sm"
                variant="outline"
              >
                {t("settings.cancel")}
              </Button>
            </div>
          )}
        </fieldset>
      ) : null}
      <DuetCard className="mt-4">
        <ul
          aria-label={t("engines.list.label")}
          className="divide-y divide-duet-hair-2"
        >
          {members.map((member) => (
            <MemberRow
              busy={busy}
              chooseClaude={chooseClaude}
              chooseMode={chooseMode}
              clearPending={clearPending}
              engineName={engineName}
              isOpen={open === member.id}
              key={member.id}
              member={member}
              move={move}
              name={memberName(member.id)}
              onApplyTo={() => openSheet(member.id)}
              onToggle={() =>
                setOpen((now) => (now === member.id ? null : member.id))
              }
              paid={member.chain.some((id) => isPaidKind(reading, id))}
              pending={pending[member.id]}
              said={said[member.id]}
              sendOrder={sendOrder}
              setTicked={(value) =>
                setTicked((now) => ({ ...now, [member.id]: value }))
              }
              t={t}
              ticked={ticked[member.id] === true}
              undoLast={undoLast}
              undoShown={Boolean(undoable[member.id] || orderBefore[member.id])}
              usable={usable}
            />
          ))}
        </ul>
      </DuetCard>
    </PageSection>
  );
}

function MemberRow({
  member,
  name,
  engineName,
  isOpen,
  onToggle,
  onApplyTo,
  paid,
  usable,
  busy,
  said,
  pending,
  ticked,
  setTicked,
  clearPending,
  move,
  sendOrder,
  chooseMode,
  chooseClaude,
  undoLast,
  undoShown,
  t,
}: {
  member: MemberSummary;
  name: string;
  engineName: (id: string) => string;
  isOpen: boolean;
  onToggle: () => void;
  onApplyTo: () => void;
  paid: boolean;
  usable: boolean;
  busy: boolean;
  said: string | undefined;
  pending: Waiting | undefined;
  ticked: boolean;
  setTicked: (value: boolean) => void;
  clearPending: (memberId: string) => void;
  move: (member: MemberSummary, at: number, by: -1 | 1) => void;
  sendOrder: (
    member: MemberSummary,
    order: string[],
    confirmed: boolean,
    undoing: boolean,
  ) => unknown;
  chooseMode: (member: MemberSummary, mode: EngineMode) => void;
  chooseClaude: (member: MemberSummary, choice: ClaudeChoice) => void;
  undoLast: (member: MemberSummary) => void;
  undoShown: boolean;
  t: T;
}) {
  const alone = aloneText(member.chain, engineName, t);
  // A warning belongs to the chain it was made for: if the list changed meanwhile, it is not shown.
  const waitingNow =
    pending && pending.before.join() === member.chain.join()
      ? pending
      : undefined;
  const offRecommended =
    member.ownOrder &&
    member.recommendedChain.length === member.chain.length &&
    member.recommendedChain.join() !== member.chain.join();
  const panelId = `engines-row-${member.id}`;
  return (
    <li className="px-4 py-3" data-member={member.id}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          aria-controls={panelId}
          aria-expanded={isOpen}
          aria-label={t("engines.list.settingsLabel", { name })}
          className="flex min-h-11 min-w-0 flex-1 basis-60 items-center gap-3 rounded-md text-left"
          onClick={onToggle}
          type="button"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden">
            <MemberPicture agentId={member.id} size={40} />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold">{name}</span>
            {member.chain.length > 0 ? (
              <ol
                aria-label={chainText(member.chain, engineName, t)}
                className="mt-1 flex flex-wrap gap-1"
              >
                {member.chain.map((id, at) => (
                  <li
                    className="inline-flex items-center gap-1 rounded-full border border-duet-hair bg-duet-tile px-2 py-0.5 text-duet-ink text-xs"
                    key={id}
                  >
                    <span
                      aria-hidden="true"
                      className="font-semibold text-duet-ink-2"
                    >
                      {at + 1}
                    </span>
                    <span>{engineName(id)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <span className="mt-1 block text-duet-ink-2 text-xs">
                {chainText(member.chain, engineName, t)}
              </span>
            )}
          </span>
        </button>
        <span className="flex flex-wrap items-center gap-1.5">
          {member.ownOrder ? (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs">
              {t("engines.list.ownBadge")}
            </span>
          ) : null}
          {paid ? (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs">
              {t("engines.list.apiBadge")}
            </span>
          ) : null}
          <Button
            aria-label={t("engines.list.applyToLabel", { name })}
            disabled={!usable || busy || member.chain.length < 2}
            onClick={onApplyTo}
            size="sm"
            variant="outline"
          >
            {t("engines.list.applyTo")}
          </Button>
        </span>
      </div>
      {isOpen ? (
        <div className="mt-3 border-duet-hair-2 border-t pt-3" id={panelId}>
          {member.chain.length > 0 ? (
            <ol
              aria-label={t("engines.list.chainAria", { name })}
              className="flex flex-wrap gap-1.5"
            >
              {member.chain.map((id, at) => (
                <li
                  className="inline-flex items-center gap-1.5 rounded-full border border-duet-hair bg-duet-tile px-2.5 py-1 text-duet-ink"
                  key={id}
                >
                  <span
                    aria-hidden="true"
                    className="font-semibold text-duet-ink-2"
                  >
                    {at + 1}
                  </span>
                  <span>{engineName(id)}</span>
                  <span className="-mr-1 inline-flex">
                    {at > 0 ? (
                      <Button
                        aria-label={moveUpLabel(engineName(id), name, t)}
                        disabled={!usable || busy}
                        onClick={() => move(member, at, -1)}
                        size="icon-xs"
                        variant="ghost"
                      >
                        <IconChevronUp />
                      </Button>
                    ) : null}
                    {at < member.chain.length - 1 ? (
                      <Button
                        aria-label={moveDownLabel(engineName(id), name, t)}
                        disabled={!usable || busy}
                        onClick={() => move(member, at, 1)}
                        size="icon-xs"
                        variant="ghost"
                      >
                        <IconChevronDown />
                      </Button>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
          {offRecommended ? (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-duet-ink-2 text-sm">
              <span>{t("engines.order.own")}</span>
              <Button
                aria-label={recommendedOrderLabel(name, t)}
                disabled={!usable || busy}
                onClick={() => {
                  clearPending(member.id);
                  void sendOrder(member, member.recommendedChain, false, false);
                }}
                size="sm"
                variant="outline"
              >
                {t("engines.order.recommended")}
              </Button>
            </p>
          ) : null}
          {waitingNow ? (
            <fieldset
              aria-label={orderWarningGroupLabel(name, t)}
              className="mt-3 min-w-0 rounded-md border border-amber-500/60 bg-amber-500/10 px-3 py-3 text-sm"
            >
              <p className="font-semibold">
                {orderWarningTitle(waitingNow.kind, t)}
              </p>
              <p className="mt-1">{orderWarningText(waitingNow.kind, t)}</p>
              <p className="mt-1 text-duet-ink-2">
                {t("engines.order.newLabel")}{" "}
                {waitingNow.order.map(engineName).join(t("engines.chain.then"))}
              </p>
              <label className="mt-2 flex min-h-11 items-start gap-2">
                <input
                  aria-label={orderTickLabel(name, t)}
                  checked={ticked}
                  className="mt-1 size-4"
                  disabled={!usable || busy}
                  onChange={(event) => setTicked(event.target.checked)}
                  type="checkbox"
                />
                <span>{t("engines.order.tick")}</span>
              </label>
              <div className="mt-1 flex gap-2">
                <Button
                  aria-label={orderConfirmLabel(name, t)}
                  disabled={!usable || busy || !ticked}
                  onClick={() => {
                    if (!ticked) return;
                    void sendOrder(
                      member,
                      waitingNow.order,
                      true,
                      waitingNow.undoing,
                    );
                  }}
                  size="sm"
                >
                  {t("engines.order.confirm")}
                </Button>
                <Button
                  aria-label={orderCancelLabel(name, t)}
                  disabled={busy}
                  onClick={() => clearPending(member.id)}
                  size="sm"
                  variant="outline"
                >
                  {t("settings.cancel")}
                </Button>
              </div>
            </fieldset>
          ) : null}
          {member.chain.includes(CLAUDE_ENGINE_ID) ? (
            <div className="mt-3 text-sm">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <label className="inline-flex items-center gap-2 text-duet-ink-2">
                  <span>{t("admin.credentials.model")}</span>
                  <select
                    aria-label={claudeModelLabel(name, t)}
                    className="h-8 rounded-md border border-duet-hair bg-duet-tile px-2 text-duet-ink"
                    disabled={!usable || busy}
                    onChange={(event) =>
                      chooseClaude(member, {
                        model:
                          CLAUDE_MODEL_OPTIONS.find(
                            (option) => option.value === event.target.value,
                          )?.value ?? null,
                        effort: member.claude?.effort ?? null,
                      })
                    }
                    value={member.claude?.model ?? ""}
                  >
                    <option value="">{t("engines.claude.default")}</option>
                    {CLAUDE_MODEL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inline-flex items-center gap-2 text-duet-ink-2">
                  <span>{t("engines.claude.effortLabel")}</span>
                  <select
                    aria-label={claudeEffortLabel(name, t)}
                    className="h-8 rounded-md border border-duet-hair bg-duet-tile px-2 text-duet-ink"
                    disabled={!usable || busy}
                    onChange={(event) =>
                      chooseClaude(member, {
                        model: member.claude?.model ?? null,
                        effort:
                          claudeEffortOptions(t).find(
                            (option) => option.value === event.target.value,
                          )?.value ?? null,
                      })
                    }
                    value={member.claude?.effort ?? ""}
                  >
                    <option value="">{t("engines.claude.default")}</option>
                    {claudeEffortOptions(t).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="mt-1 text-duet-ink-2">{t("engines.claude.note")}</p>
            </div>
          ) : null}
          <fieldset className="mt-3 flex flex-col gap-2 text-sm">
            <legend className="sr-only">{modeGroupLabel(name, t)}</legend>
            {engineModes(t).map(({ mode, label, effect }) => (
              <label className="flex min-h-11 items-start gap-2" key={mode}>
                <input
                  aria-label={modeControlLabel(label, name, t)}
                  checked={member.mode === mode}
                  className="mt-1 size-4"
                  disabled={!usable || busy}
                  name={`engine-mode-${member.id}`}
                  onChange={() => chooseMode(member, mode)}
                  type="radio"
                  value={mode}
                />
                <span>
                  <span className="font-medium">{label}</span>
                  <span className="block text-duet-ink-2">{effect}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="mt-2 text-duet-ink-2 text-sm">
            {sourceText(member, t)}
          </p>
          {alone ? (
            <p className="mt-1 text-duet-ink-2 text-sm">{alone}</p>
          ) : null}
          {member.leftOut.map((entry) => (
            <p className="mt-2 text-duet-ink-2 text-sm" key={entry.id}>
              {leftOutText(entry, engineName, t)}
            </p>
          ))}
          {member.pin ? (
            <p className="mt-2 text-duet-ink-2 text-sm">
              {pinText(member.pin, engineName, t)}
            </p>
          ) : null}
          {said ? (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span role="status">{said}</span>
              {undoShown ? (
                <Button
                  aria-label={undoLabel(name, t)}
                  disabled={busy}
                  onClick={() => undoLast(member)}
                  size="sm"
                  variant="outline"
                >
                  {t("settings.undo")}
                </Button>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
