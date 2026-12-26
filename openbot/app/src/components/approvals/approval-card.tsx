import { localizedReason } from "@openbot/shared/approval-text";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentProps,
  Fragment,
  type ReactNode,
  useId,
  useState,
} from "react";
import { DuetIcon, type DuetIconName } from "@/components/duet/icons";
import { DuetCard, OutcomePill, Rule, Tile } from "@/components/duet/kit";
import type { MessageId } from "@/freeduet/i18n/catalogs";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { useApprovalLanguage } from "@/freeduet/person-language/approval-language";
import { useWideBand } from "@/freeduet/wide/band";
import {
  approvalOutcome,
  approvalPlace,
  clockTime,
  describeApproval,
} from "@/lib/approval-view";
import type { ApprovalDecision, ApprovalRequest } from "@/lib/approvals";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { useReducedMotionPreference } from "@/lib/reduced-motion";
import { cn } from "@/lib/utils";

const KIND_ICON: Record<
  ReturnType<typeof describeApproval>["kind"],
  DuetIconName
> = {
  mail: "mail",
  browser: "globe",
  command: "wrench",
  other: "shield",
};

/** The receipt after a decision, as a catalogue id (the English is in en.ts). */
const RECEIPT_WORDS: Partial<Record<ApprovalDecision, MessageId>> = {
  allow_once: "approvals.card.receipt.allowOnce",
  allow_always: "approvals.card.receipt.allowAlways",
  deny: "approvals.card.receipt.deny",
  handled: "approvals.card.receipt.handled",
};

/** The pill's word for how the action ended, by the English label `approvalOutcome` gives it. */
const OUTCOME_WORDS: Record<string, MessageId> = {
  Sent: "approvals.card.outcome.sent",
  Done: "approvals.card.outcome.done",
  "Didn't work": "approvals.card.outcome.didntWork",
  Refused: "approvals.card.outcome.refused",
  Allowed: "approvals.card.outcome.allowed",
};

/**
 * The left edge of a card on a wide screen (D55): coral while it waits on the person, and the colour of
 * the outcome once it has one, green when it is done.
 */
function wideEdge(tone: "green" | "red" | "amber" | "blue" | null): string {
  const colour =
    tone === "green"
      ? "border-l-duet-green"
      : tone === "red"
        ? "border-l-duet-red"
        : tone === "amber"
          ? "border-l-duet-amber"
          : tone === "blue"
            ? "border-l-duet-blue"
            : "border-l-[var(--wide-coral)]";
  return cn(
    "border-l-4 [--wide-coral:#c8402a] dark:[--wide-coral:#f2907c]",
    colour,
  );
}

/** A pill button half the card wide, as the film draws Refuse and Allow once. */
export function PillButton({
  children,
  primary = false,
  className,
  ...props
}: ComponentProps<"button"> & { primary?: boolean }) {
  return (
    <button
      className={cn(
        "type-row inline-flex min-h-[46px] min-w-0 flex-1 basis-[7rem] items-center justify-center rounded-full px-4 py-2.5 font-semibold transition-[filter,transform,opacity,background-color] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50",
        primary
          ? "bg-duet-black text-duet-on-black hover:brightness-125"
          : "text-duet-ink shadow-[inset_0_0_0_1px_var(--duet-hair)] hover:bg-duet-tile",
        className,
      )}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * One action a Bot wants to take, drawn the way the film draws the email it wants to send: what it
 * is, who it goes to, what it says, and the person's three answers. "Always allow" is a quiet text
 * button under the two, because it changes a rule rather than answering this one request.
 *
 * Once decided, the answers fold into a line saying who decided and when, and a pill says how it
 * ended. Everything the request carries stays one tap away under Details.
 *
 * Decided while the person watched, the line arrives the way a word swaps in, rising out of a short
 * blur, with its check landing, and the pill pops in beside the title. When the pill's word changes
 * after that, Allowed to Sent, it turns over in place. A card drawn already decided, read back from
 * history, is drawn still: `decidedNow` says the card was put up in place of a waiting one, which a
 * conversation does by drawing a new, folded card (inline-approval.tsx).
 */
export function ApprovalCard({
  request,
  botName,
  busy = false,
  error,
  onDecide,
  compact = false,
  decidedNow = false,
  className,
}: {
  request: ApprovalRequest;
  /** Said when the card is shown away from the Bot's own conversation. */
  botName?: string;
  busy?: boolean;
  error?: string | null;
  onDecide?: (choice: ApprovalDecision) => void;
  /** Only the title, the outcome and who decided: a decided card left in a conversation. */
  compact?: boolean;
  /** The request was decided while it was on screen, in a card this one replaces. */
  decidedNow?: boolean;
  className?: string;
}) {
  const language = useApprovalLanguage();
  const { t, language: appLanguage } = useAppLanguage();
  // With no approval language set, the card's messages follow the app's language (D181).
  const shownLanguage = language ?? appLanguage;
  const view = describeApproval(request, shownLanguage, t);
  const waiting = request.status === "pending";
  // Drawn waiting at some point, so a decision that comes in is one the person saw being made.
  const [sawWaiting, setSawWaiting] = useState(waiting);
  if (waiting && !sawWaiting) setSawWaiting(true);
  const arrives = decidedNow || sawWaiting;
  const reduced = useReducedMotionPreference();
  const handOff = request.action.policy?.behaviour === "hand_off";
  // A new email is asked about every time: there is nothing to "always allow" (server/src/proactive).
  const askEveryTime = request.action.policy?.source === "always_ask";
  const outcome = approvalOutcome(request);
  // D55: from 1024 px the card is large, text on the left and the answers on the right.
  const wide = useWideBand() !== "off";
  const receiptId =
    waiting || !request.decision ? undefined : RECEIPT_WORDS[request.decision];
  const receipt = receiptId ? t(receiptId) : null;
  // The place is the server's matching key; when it only repeats the app's name ("Routines · routines"), it is left out.
  const place = approvalPlace(request);
  const caption = [
    botName,
    view.app,
    view.app?.toLowerCase() === place.toLowerCase() ||
    place.toLowerCase() === "routines"
      ? null
      : place,
  ]
    .filter(Boolean)
    .join(" · ");

  const actions =
    waiting && onDecide ? (
      // Sticky, so a long card never takes its answers off the screen. A scroller under a floating
      // header sets `--duet-sticky-top` to clear it; the value counts from inside the scroller's own
      // padding. In the page they stay where they were, before the content, so the focus and reading
      // order are the same.
      <div
        className={cn(
          "sticky top-[var(--duet-sticky-top,0px)] z-10 bg-duet-card px-4 pt-1 pb-3",
          wide && "self-start pr-5 pl-2 pt-3",
        )}
        data-approval-actions=""
      >
        <div
          className={cn(
            "flex flex-wrap gap-2",
            wide &&
              "flex-nowrap [&>button]:flex-none [&>button]:whitespace-nowrap [&>button]:px-6",
          )}
        >
          {handOff ? (
            <>
              <PillButton disabled={busy} onClick={() => onDecide("deny")}>
                {t("approvals.card.dontDoIt")}
              </PillButton>
              <PillButton
                disabled={busy}
                onClick={() => onDecide("handled")}
                primary
              >
                {t("approvals.card.iDidIt")}
              </PillButton>
            </>
          ) : (
            <>
              <PillButton disabled={busy} onClick={() => onDecide("deny")}>
                {t("approvals.card.refuse")}
              </PillButton>
              <PillButton
                disabled={busy}
                onClick={() => onDecide("allow_once")}
                primary
              >
                {t("approvals.card.allowOnce")}
              </PillButton>
            </>
          )}
        </div>
        {handOff || askEveryTime ? null : (
          <button
            className="type-sub mx-auto mt-1 flex h-11 items-center rounded-full px-3 font-medium text-duet-ink-2 transition-colors hover:text-duet-ink focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-accent/40 disabled:opacity-50"
            disabled={busy}
            onClick={() => onDecide("allow_always")}
            type="button"
          >
            {t("approvals.card.alwaysAllow")}
          </button>
        )}
      </div>
    ) : null;

  return (
    <DuetCard
      aria-label={waiting ? t("approvals.card.waitingAria") : undefined}
      className={cn(
        // `overflow-clip` rounds the corners like `overflow-hidden` without being a scroller, which
        // would hold the sticky answers inside the card. A focused control under them scrolls clear.
        actions &&
          "overflow-clip [&_:is([aria-controls],section)]:scroll-mt-64",
        wide && wideEdge(outcome?.tone ?? null),
        className,
      )}
      raised
      role={waiting ? "region" : undefined}
    >
      <div
        className={
          wide ? "grid grid-cols-[minmax(0,1fr)_auto] items-start" : "contents"
        }
      >
        <div className={wide ? "min-w-0 py-1" : "contents"}>
          <div className="relative flex min-h-[54px] items-center gap-2.5 px-4 py-2.5">
            <Tile icon={KIND_ICON[view.kind]} size={32} />
            <div className="min-w-0 flex-1">
              {wide && waiting ? (
                <p className="type-label font-semibold text-[var(--wide-coral)]">
                  {t("approvals.card.waiting")}
                </p>
              ) : null}
              <p className="type-row font-semibold">
                {handOff && waiting
                  ? t("approvals.card.needsYou", { title: view.title })
                  : view.title}
              </p>
              {caption ? (
                <p className="type-label truncate text-duet-ink-3">{caption}</p>
              ) : null}
            </div>
            <AnimatePresence initial={arrives} mode="popLayout">
              {outcome ? (
                <motion.span
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  className="shrink-0"
                  data-outcome={outcome.label}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.9, filter: "blur(2px)" }
                  }
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.85, filter: "blur(2px)" }
                  }
                  key={outcome.label}
                  transition={{ duration: DURATION.swap, ease: EASE_OUT }}
                >
                  <OutcomePill
                    icon={outcome.tone === "green" ? "check" : null}
                    tone={outcome.tone}
                  >
                    {OUTCOME_WORDS[outcome.label]
                      ? t(OUTCOME_WORDS[outcome.label])
                      : outcome.label}
                  </OutcomePill>
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>
          {wide ? null : actions}
          {compact ? null : (
            <ApprovalContent
              handOff={handOff}
              language={shownLanguage}
              request={request}
              view={view}
            />
          )}
          {error ? (
            <p className="type-label px-4 pb-2 text-duet-red" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        {wide ? actions : null}
      </div>
      <AnimatePresence initial={arrives}>
        {receipt ? (
          <motion.div
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            data-decided-line=""
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: 4, filter: "blur(2px)" }
            }
            key="decided"
            transition={{ duration: DURATION.swap, ease: EASE_OUT }}
          >
            <DecidedLine
              at={request.decidedAt ?? null}
              landing={arrives}
              tone={request.decision === "deny" ? "red" : "green"}
            >
              {receipt}
            </DecidedLine>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </DuetCard>
  );
}

/** The fields, the body, why the Bot asked, and everything else it would send. */
function ApprovalContent({
  request,
  view,
  handOff,
  language,
}: {
  language: string | null;
  request: ApprovalRequest;
  view: ReturnType<typeof describeApproval>;
  handOff: boolean;
}) {
  const detailsId = useId();
  const { t } = useAppLanguage();
  return (
    <>
      {view.fields.map((field) => (
        <Fragment key={field.label}>
          <Rule />
          <div className="flex min-h-[43px] items-baseline gap-2 px-4 py-2.5">
            <span className="type-sub min-w-[66px] max-w-[45%] shrink-0 font-medium text-duet-ink-3">
              {field.label}
            </span>
            <FieldValue label={field.label} value={field.value} />
          </div>
        </Fragment>
      ))}
      {view.body ? <ApprovalBody body={view.body} /> : null}
      {request.action.policy?.reason ? (
        <p className="type-label px-4 pt-1 pb-1 text-duet-ink-2">
          {handOff
            ? t("approvals.card.handedToYou", {
                reason: localizedReason(request.action.policy.reason, language),
              })
            : localizedReason(request.action.policy.reason, language)}
        </p>
      ) : null}
      <details className="group px-4 pb-1">
        <summary
          aria-controls={detailsId}
          className="type-label inline-flex min-h-11 cursor-pointer list-none items-center gap-1 py-1 font-medium text-duet-ink-3 outline-none focus-visible:underline [&::-webkit-details-marker]:hidden"
        >
          {t("approvals.card.details")}
          <DuetIcon
            className="transition-transform group-open:rotate-90"
            name="chevronRight"
            size={14}
            stroke={2.2}
          />
        </summary>
        <pre
          className="mt-1 mb-2 max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-duet-tile p-3 font-mono text-duet-ink-2 text-xs"
          id={detailsId}
        >
          {JSON.stringify(request.action.args, null, 2)}
        </pre>
      </details>
    </>
  );
}

/** A field value past this many characters, or lines, is bounded to FIELD_MAX_LINES with its own scroll. */
export const FIELD_MAX_LINES = 16;

/**
 * One field's value. A long one (a script to write to a file) is bounded to about sixteen lines and
 * scrolls inside its own box, and "Show all" opens it in place: the whole text is always on the page
 * and can be read before deciding, but it cannot push the decision buttons off the screen.
 */
function FieldValue({ label, value }: { label: string; value: string }) {
  const valueId = useId();
  const { t, number } = useAppLanguage();
  const [open, setOpen] = useState(false);
  const long =
    value.length > FOLD_CHARS || value.split("\n").length > FIELD_MAX_LINES;
  if (!long) {
    return (
      <span className="type-sub min-w-0 font-medium [overflow-wrap:anywhere]">
        {value}
      </span>
    );
  }
  return (
    <div className="min-w-0 flex-1">
      <section
        aria-label={label}
        className={cn(
          "type-sub whitespace-pre-wrap font-medium leading-5 [overflow-wrap:anywhere]",
          !open && "max-h-80 overflow-y-auto overscroll-contain",
        )}
        data-bounded={open ? undefined : "true"}
        id={valueId}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard
        tabIndex={0}
      >
        {value}
      </section>
      <button
        aria-controls={valueId}
        aria-expanded={open}
        className="type-label inline-flex min-h-11 items-center gap-1 rounded-full font-semibold text-duet-ink-2 transition-colors hover:text-duet-ink focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-accent/40"
        onClick={() => setOpen((shown) => !shown)}
        type="button"
      >
        {open
          ? t("approvals.card.showLess")
          : t("approvals.card.showAll", { count: number(value.length) })}
        <DuetIcon
          className={open ? "-rotate-90" : "rotate-90"}
          name="chevronRight"
          size={14}
          stroke={2.2}
        />
      </button>
    </div>
  );
}

/** A body past this many characters, or lines, starts folded with "Show all" under it. */
export const FOLD_CHARS = 600;
export const FOLD_LINES = 10;

/**
 * What the Bot would send, all of it, folded when it is long.
 *
 * It was a box of fixed height that scrolled, over a body the server had already cut to 280
 * characters: the card stopped mid-word, nothing said there was more, and Allow once sent the rest
 * unseen. The server now sends the whole body (approvals/service.ts `publicApproval`), and a long
 * one is folded rather than boxed: the whole text is on the page, cut off visibly at the fold with
 * a fade, and "Show all" under it says how much there is and opens it in place. Nothing is ever
 * held back from the page, so a screen reader reads it all, folded or not.
 */
function ApprovalBody({ body }: { body: string }) {
  const bodyId = useId();
  const { t, number } = useAppLanguage();
  const [open, setOpen] = useState(false);
  const long = body.length > FOLD_CHARS || body.split("\n").length > FOLD_LINES;
  const folded = long && !open;
  return (
    <>
      <Rule />
      <p
        className={cn(
          "type-row whitespace-pre-wrap px-4 py-3 leading-6 [overflow-wrap:anywhere]",
          folded &&
            "max-h-60 overflow-hidden [mask-image:linear-gradient(to_bottom,black_65%,transparent)]",
        )}
        data-folded={folded ? "true" : undefined}
        id={bodyId}
      >
        {body}
      </p>
      {long ? (
        <button
          aria-controls={bodyId}
          aria-expanded={open}
          className="type-label mx-4 mb-1 inline-flex min-h-11 items-center gap-1 rounded-full font-semibold text-duet-ink-2 transition-colors hover:text-duet-ink focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-accent/40"
          onClick={() => setOpen((shown) => !shown)}
          type="button"
        >
          {open
            ? t("approvals.card.showLess")
            : t("approvals.card.showAll", { count: number(body.length) })}
          <DuetIcon
            className={open ? "-rotate-90" : "rotate-90"}
            name="chevronRight"
            size={14}
            stroke={2.2}
          />
        </button>
      ) : null}
    </>
  );
}

function DecidedLine({
  children,
  at,
  tone,
  landing,
}: {
  children: ReactNode;
  at: string | null;
  tone: "green" | "red";
  /** Decided just now: the check lands as Tasks' does when a task is checked off. */
  landing: boolean;
}) {
  return (
    <div className="relative flex min-h-[52px] items-center gap-[9px] px-4">
      <div
        aria-hidden
        className="absolute top-0 right-4 left-4 h-px bg-duet-hair-2"
      />
      <span
        className={cn(
          tone === "green" ? "text-duet-green" : "text-duet-red",
          landing && "duet-check-land",
        )}
      >
        <DuetIcon
          name={tone === "green" ? "checkCircle" : "x"}
          size={20}
          stroke={2.2}
        />
      </span>
      <span className="type-sub font-semibold">{children}</span>
      {at ? (
        <span className="type-label ml-auto font-medium text-duet-ink-3">
          {clockTime(at)}
        </span>
      ) : null}
    </div>
  );
}
