import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useId, useState } from "react";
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
  /** Sends the message. Resolves false when nothing was sent, so the button comes back with a line. */
  onContinue: (offer: ContinueOffer) => Promise<boolean>;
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

export function StoppedContinue({ queued }: { queued: number }) {
  const value = useContext(ContinueTurnContext);
  if (!value?.offer || queued > 0) return null;
  return <Offer key={value.offer.after} offer={value.offer} value={value} />;
}

function Offer({
  offer,
  value,
}: {
  offer: ContinueOffer;
  value: ContinueTurnValue;
}) {
  const t = useT();
  const client = useQueryClient();
  const warningId = useId();
  const [pressed, setPressed] = useState(false);
  const [notSent, setNotSent] = useState(false);
  const { channelId, threadId, memberId } = value;
  const open = useQuery({
    queryKey: ["freeduet", "continue-open", channelId, offer.after],
    queryFn: () => continueIsOpen(client, offer, { memberId, threadId }),
    refetchInterval: REREAD_MS,
    refetchOnMount: "always",
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  const shown =
    open.data === true && !pressed && !continueClaimed(channelId, offer.after);
  const acted = offer.calls.length > 0;

  // The region is there before its words, so a screen reader is told them once.
  return (
    <div role="status">
      {shown ? (
        <div className="flex flex-col items-start gap-2" data-continue-turn>
          {acted ? (
            <div
              className="type-sub max-w-full rounded-xl border border-duet-amber/60 px-3 py-2 text-duet-ink"
              id={warningId}
            >
              <p>{t("chat.continue.warning")}</p>
              <ul className="mt-1 list-disc pl-5 text-duet-ink-2">
                {offer.calls.map((call) => (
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
          <Button
            aria-describedby={acted ? warningId : undefined}
            onClick={() => {
              if (pressed) return;
              setPressed(true);
              setNotSent(false);
              void value.onContinue(offer).then((sent) => {
                if (sent) return;
                setPressed(false);
                setNotSent(true);
                void open.refetch();
              });
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            {t(acted ? "chat.continue.buttonChecked" : "chat.continue.button")}
          </Button>
          {notSent ? (
            <p className="type-sub text-duet-ink-2">
              {t("chat.continue.notSent")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** The app's own name for a step: from the tool's name alone, never its arguments or its result. */
function titleOf(name: string, t: ReturnType<typeof useT>): string {
  if (isHandOffTool(name)) return t("chat.continue.handoff");
  if (!/^[A-Za-z0-9_.-]{1,80}$/.test(name))
    return t("chat.continue.otherAction");
  return readToolName(name, "plain", null, t).label;
}
