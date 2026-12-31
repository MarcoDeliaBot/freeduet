import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/freeduet/i18n/provider";
import {
  continueClaimed,
  continueIsOpen,
  isHandOffTool,
} from "@/lib/channels/continue-turn";
import type { ContinueOffer } from "@/lib/channels/run-error-memory";
import { readToolName } from "@/lib/plugins/tool-name";

/*
 * D457: the Continue button under a turn that stopped. The conversation says what may be offered
 * (`ContinueTurnContext`); the transcript draws it under the failure's sentence. It never sends by itself.
 */

export type ContinueTurnValue = {
  /** Null when there is nothing to offer. */
  offer: ContinueOffer | null;
  channelId: string;
  threadId: string;
  memberId: string;
  /** The last press for this offer sent nothing. Held by the conversation: the button is redrawn mid-press. */
  notSent: boolean;
  /** Sends the message, once. */
  onContinue: (offer: ContinueOffer) => void;
  /** How many messages are parked: with any, nothing is offered and a failed turn keeps today's draft. */
  noteQueued: (count: number) => void;
};

export const ContinueTurnContext = createContext<ContinueTurnValue | null>(
  null,
);

/** How often the reasons against the button are read again while it could show. */
const REREAD_MS = 5000;

export function useNoteQueued(count: number): void {
  const note = useContext(ContinueTurnContext)?.noteQueued;
  useEffect(() => note?.(count), [note, count]);
}

export function StoppedContinue({
  queued,
  folded = false,
}: {
  queued: number;
  folded?: boolean;
}) {
  const value = useContext(ContinueTurnContext);
  if (!value) return null;
  return (
    <Offer
      notSent={!folded && value.notSent}
      offer={folded || queued > 0 ? null : value.offer}
      value={value}
    />
  );
}

/*
 * Always drawn, hidden from sight while empty: focus has somewhere to stay when the pressed button goes, and
 * the two live regions are there before their words, so a screen reader is told them once.
 */
function Offer({
  notSent,
  offer,
  value,
}: {
  notSent: boolean;
  offer: ContinueOffer | null;
  value: ContinueTurnValue;
}) {
  const t = useT();
  const client = useQueryClient();
  const warningId = useId();
  const anchor = useRef<HTMLFieldSetElement>(null);
  const { channelId, threadId, memberId } = value;
  const open = useQuery({
    queryKey: ["freeduet", "continue-open", channelId, offer?.after],
    queryFn: () =>
      offer ? continueIsOpen(client, offer, { memberId, threadId }) : false,
    enabled: offer !== null,
    refetchInterval: REREAD_MS,
    refetchOnMount: "always",
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  const shown =
    offer && open.data === true && !continueClaimed(channelId, offer.after)
      ? offer
      : null;
  const { refetch } = open;
  // A press that sent nothing is asked again at once: a card may be what stopped it.
  useEffect(() => {
    if (notSent) void refetch();
  }, [notSent, refetch]);
  const acted = (shown?.calls.length ?? 0) > 0;

  return (
    <fieldset
      // Named only while it holds something: an empty group named "Continue" says there is a button.
      aria-label={shown || notSent ? t("chat.continue.button") : undefined}
      className={
        shown || notSent ? "flex flex-col items-start gap-2" : "sr-only"
      }
      data-continue-anchor
      ref={anchor}
      tabIndex={-1}
    >
      <div className={acted ? "max-w-full" : "sr-only"} role="status">
        {shown && acted ? (
          <div
            className="type-sub rounded-xl border border-duet-amber/60 px-3 py-2 text-duet-ink"
            id={warningId}
          >
            <p>{t("chat.continue.warning")}</p>
            <ul className="mt-1 list-disc pl-5 text-duet-ink-2">
              {shown.calls.map((call) => (
                <li className="break-words" key={call.id}>
                  {titleOf(call.name, t)}
                  {call.done ? null : (
                    <strong className="text-duet-ink">
                      {" "}
                      ({t("chat.continue.noResult")})
                    </strong>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {shown ? (
        <Button
          aria-describedby={acted ? warningId : undefined}
          data-continue-turn
          onClick={() => {
            anchor.current?.focus({ preventScroll: true });
            value.onContinue(shown);
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          {t(acted ? "chat.continue.buttonChecked" : "chat.continue.button")}
        </Button>
      ) : null}
      <div className={notSent ? undefined : "sr-only"} role="status">
        {notSent ? (
          <p className="type-sub text-duet-ink-2">
            {t("chat.continue.notSent")}
          </p>
        ) : null}
      </div>
    </fieldset>
  );
}

/** The app's own name for a step: from the tool's name alone, never its arguments or its result. */
function titleOf(name: string, t: ReturnType<typeof useT>): string {
  if (isHandOffTool(name)) return t("chat.continue.handoff");
  if (!/^[A-Za-z0-9_.-]{1,80}$/.test(name))
    return t("chat.continue.otherAction");
  return readToolName(name, "plain", null, t).label;
}
