import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  chainText,
  type MemberSummary,
  type OrderBreakKind,
  orderCancelLabel,
  orderConfirmLabel,
  orderTickLabel,
  orderWarningGroupLabel,
  orderWarningText,
  orderWarningTitle,
  recommendedOrderLabel,
} from "./engines-text";
import type { T } from "./i18n/provider";

/**
 * D275: one member's engines as one row of small chips, moved by drag and drop (mouse, finger or keyboard) into a draft.
 *
 * Nothing is written while a chip moves: the moves only change a draft that the parent holds. "Save the order" (shown
 * only when the draft differs from the saved order) sends the draft as before, WITHOUT `confirmed`. The server, not this
 * page, judges whether it leaves the group order (logins, then free, then paid): if it does not, it is written at once;
 * if it does, the server answers 409 `order_needs_confirmation`, the parent keeps that as `pending`, and the one
 * yellow box below asks for the tick and Confirm. Only Confirm sends `confirmed: true` (D115), and the order then applies
 * to that member alone. Cancel in the box drops the draft and shows the saved order again.
 *
 * Pointer and touch dragging is the maintained `@dnd-kit` library (MIT, NOTICE.md). The keyboard has its own small
 * pick-up / move / drop / cancel (Space, arrows, Space, Escape), because the library's keyboard sensor needs real
 * layout; both announce to screen readers.
 */

/** `draft` when it is a different order of the same engines as `chain`, else null: a stale draft is never shown. */
export function liveDraft(
  draft: string[] | undefined | null,
  chain: string[],
): string[] | null {
  if (!draft || draft.length !== chain.length) return null;
  if (!draft.every((id) => chain.includes(id))) return null;
  if (new Set(draft).size !== draft.length) return null;
  return draft.join() === chain.join() ? null : draft;
}

export type PendingConfirmation = { order: string[]; kind: OrderBreakKind };

type EditorProps = {
  member: MemberSummary;
  name: string;
  engineName: (id: string) => string;
  usable: boolean;
  busy: boolean;
  t: T;
  /** The draft held by the parent, or null when the person has not moved anything. */
  draft: string[] | null;
  setDraft: (order: string[] | null) => void;
  /** Writes the draft, unconfirmed. */
  onSave: (order: string[]) => void;
  /** The server asked for a confirmation of this order: the one box shows. */
  pending: PendingConfirmation | undefined;
  ticked: boolean;
  setTicked: (value: boolean) => void;
  /** Confirm in the box: writes the pending order with `confirmed: true`. */
  /** Receives the state of the tick, so the parent checks it again before it sends `confirmed: true`. */
  onConfirm: (ticked: boolean) => void;
  /** Cancel in the box. The editor also drops the draft. */
  onCancelPending: () => void;
};

function Chip({
  id,
  position,
  label,
  disabled,
  lifted,
  describedBy,
  chipLabel,
  onKeyDown,
  focusRequest,
}: {
  id: string;
  position: number;
  label: string;
  disabled: boolean;
  lifted: boolean;
  describedBy: string;
  chipLabel: string;
  onKeyDown: (event: React.KeyboardEvent, id: string) => void;
  focusRequest: string | null;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });
  const handle = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (focusRequest === id) handle.current?.focus();
  }, [focusRequest, id]);
  return (
    <li
      className="list-none"
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
    >
      <button
        {...attributes}
        {...listeners}
        aria-describedby={describedBy}
        aria-disabled={disabled}
        aria-label={chipLabel}
        aria-pressed={lifted}
        className={`inline-flex select-none items-center gap-1 rounded-full border bg-duet-tile px-2 py-0.5 text-duet-ink text-xs ${
          lifted || isDragging
            ? "border-duet-ink shadow-sm"
            : "border-duet-hair"
        } ${disabled ? "opacity-70" : "cursor-grab active:cursor-grabbing"}`}
        data-engine={id}
        data-slot="engine-chip"
        data-position={position}
        type="button"
        onKeyDown={(event) => onKeyDown(event, id)}
        ref={(node) => {
          handle.current = node;
          setActivatorNodeRef(node);
        }}
      >
        <span aria-hidden="true" className="font-semibold text-duet-ink-2">
          {position}
        </span>
        <span aria-hidden="true">{label}</span>
      </button>
    </li>
  );
}

export function OrderEditor(props: EditorProps) {
  const {
    member,
    name,
    engineName,
    usable,
    busy,
    t,
    draft,
    setDraft,
    onSave,
    pending,
    ticked,
    setTicked,
    onConfirm,
    onCancelPending,
  } = props;
  const hintId = useId();
  const shown = draft ?? member.chain;
  const locked = !usable || busy || Boolean(pending);
  /** The order the numbers show while a chip is being dragged by pointer or finger. */
  const [preview, setPreview] = useState<string[] | null>(null);
  /** Keyboard: the chip that is picked up, and the order it was picked up from (Escape puts that back). */
  const [lifted, setLifted] = useState<string | null>(null);
  const liftedFrom = useRef<string[] | null>(null);
  const [focusRequest, setFocusRequest] = useState<string | null>(null);
  const [said, setSaid] = useState("");

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
  );

  const commit = (order: string[]) =>
    setDraft(order.join() === member.chain.join() ? null : order);
  const total = shown.length;
  const where = (order: string[], id: string) => order.indexOf(id) + 1;
  const say = (key: Parameters<T>[0], id: string, order: string[]) =>
    t(key, {
      engine: engineName(id),
      position: String(where(order, id)),
      total: String(order.length),
    });

  const numbers = preview ?? shown;

  const keyDown = (event: React.KeyboardEvent, id: string) => {
    if (locked) return;
    const at = shown.indexOf(id);
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      if (lifted === id) {
        setLifted(null);
        liftedFrom.current = null;
        setSaid(say("engines.order.droppedAnnounce", id, shown));
      } else {
        setLifted(id);
        liftedFrom.current = shown;
        setSaid(say("engines.order.liftedAnnounce", id, shown));
      }
      return;
    }
    if (lifted !== id) return;
    const by =
      event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? 1
          : 0;
    if (by !== 0) {
      event.preventDefault();
      const to = at + by;
      if (to < 0 || to >= shown.length) return;
      const next = arrayMove(shown, at, to);
      commit(next);
      setFocusRequest(null);
      setTimeout(() => setFocusRequest(id), 0);
      setSaid(say("engines.order.movedAnnounce", id, next));
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      const back = liftedFrom.current ?? shown;
      commit(back);
      setLifted(null);
      liftedFrom.current = null;
      setFocusRequest(null);
      setTimeout(() => setFocusRequest(id), 0);
      setSaid(say("engines.order.cancelledAnnounce", id, back));
    }
  };

  const dragStart = (event: DragStartEvent) => {
    setPreview(shown);
    setSaid(
      say("engines.order.liftedAnnounce", String(event.active.id), shown),
    );
  };
  const dragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = shown.indexOf(String(active.id));
    const to = shown.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    const next = arrayMove(shown, from, to);
    setPreview(next);
    setSaid(say("engines.order.movedAnnounce", String(active.id), next));
  };
  const dragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setPreview(null);
    if (!over || active.id === over.id) {
      setSaid(say("engines.order.droppedAnnounce", String(active.id), shown));
      return;
    }
    const from = shown.indexOf(String(active.id));
    const to = shown.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    const next = arrayMove(shown, from, to);
    commit(next);
    setSaid(say("engines.order.droppedAnnounce", String(active.id), next));
  };
  const dragCancel = (event: { active: { id: string | number } }) => {
    setPreview(null);
    setSaid(
      say("engines.order.cancelledAnnounce", String(event.active.id), shown),
    );
  };

  const offRecommended =
    member.ownOrder &&
    member.recommendedChain.length === member.chain.length &&
    member.recommendedChain.join() !== member.chain.join() &&
    !draft &&
    !pending;

  if (member.chain.length === 0) {
    return (
      <span className="mt-1 block text-duet-ink-2 text-xs">
        {chainText(member.chain, engineName, t)}
      </span>
    );
  }

  return (
    <div className="mt-1" data-order-editor={member.id}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <DndContext
          accessibility={{
            screenReaderInstructions: {
              draggable: t("engines.order.dragHint"),
            },
            announcements: {
              onDragStart: () => "",
              onDragOver: () => "",
              onDragEnd: () => "",
              onDragCancel: () => "",
            },
          }}
          collisionDetection={closestCenter}
          onDragCancel={dragCancel}
          onDragEnd={dragEnd}
          onDragOver={dragOver}
          onDragStart={dragStart}
          sensors={sensors}
        >
          <SortableContext items={shown} strategy={rectSortingStrategy}>
            <ol
              aria-label={chainText(shown, engineName, t)}
              className="flex flex-wrap gap-1"
            >
              {shown.map((id) => (
                <Chip
                  chipLabel={t("engines.order.chipLabel", {
                    engine: engineName(id),
                    position: String(where(numbers, id)),
                    total: String(total),
                  })}
                  describedBy={hintId}
                  disabled={locked}
                  focusRequest={focusRequest}
                  id={id}
                  key={id}
                  label={engineName(id)}
                  lifted={lifted === id}
                  onKeyDown={keyDown}
                  position={where(numbers, id)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
        <span className="sr-only" id={hintId}>
          {t("engines.order.dragHint")}
        </span>
        <span aria-live="polite" className="sr-only" role="status">
          {said}
        </span>
        {draft && !pending ? (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="text-duet-ink-2 text-xs">
              {t("engines.order.unsaved")}
            </span>
            <Button
              aria-label={t("engines.order.saveLabel", { name })}
              disabled={!usable || busy}
              onClick={() => onSave(draft)}
              size="xs"
            >
              {t("engines.order.save")}
            </Button>
            <Button
              aria-label={t("engines.order.discardLabel", { name })}
              disabled={busy}
              onClick={() => {
                setLifted(null);
                setDraft(null);
              }}
              size="xs"
              variant="outline"
            >
              {t("engines.order.discard")}
            </Button>
          </span>
        ) : null}
        {offRecommended ? (
          <span className="inline-flex flex-wrap items-center gap-1.5 text-duet-ink-2 text-xs">
            <span>{t("engines.order.own")}</span>
            <Button
              aria-label={recommendedOrderLabel(name, t)}
              disabled={!usable || busy}
              onClick={() => commit(member.recommendedChain)}
              size="xs"
              variant="outline"
            >
              {t("engines.order.recommended")}
            </Button>
          </span>
        ) : null}
      </div>
      {pending ? (
        <fieldset
          aria-label={orderWarningGroupLabel(name, t)}
          className="mt-3 min-w-0 rounded-md border border-amber-500/60 bg-amber-500/10 px-3 py-3 text-sm"
        >
          <p className="font-semibold">{orderWarningTitle(pending.kind, t)}</p>
          <p className="mt-1">{orderWarningText(pending.kind, t)}</p>
          <p className="mt-1 text-duet-ink-2">
            {t("engines.order.newLabel")}{" "}
            {pending.order.map(engineName).join(t("engines.chain.then"))}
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
                onConfirm(ticked);
              }}
              size="sm"
            >
              {t("engines.order.confirm")}
            </Button>
            <Button
              aria-label={orderCancelLabel(name, t)}
              disabled={busy}
              onClick={() => {
                setDraft(null);
                onCancelPending();
              }}
              size="sm"
              variant="outline"
            >
              {t("settings.cancel")}
            </Button>
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}
