import { type RefObject, useEffect, useRef, useState } from "react";
import { useChatDrafting } from "@/components/shell/chat-presence";
import {
  type CheckOutcome,
  chainIsClaudeOnly,
  type ClaudeProblem,
} from "@/freeduet/claude-connect";
import { checkClaudeNow, memberChain } from "@/freeduet/claude-connect-card";
import { claimFirstDay } from "@/lib/channels/first-day-claim";

/**
 * What Chat asks for on the person's first day, declared in `shared/first-day.ts` (with why it reads
 * as it does) because the server builds the message from it and the browser only says which.
 */
export { FIRST_DAY_REQUEST } from "@openbot/shared/first-day";

/** The sentence the first day's answer ends on, as the request asks for it. */
export const FIRST_DAY_CLOSE =
  "If any of these sound off, just let me know and I'll learn.";

/** The problem a held greeting shows the card for: a program not installed, or Claude not signed in. */
function problemOf(outcome: CheckOutcome): ClaudeProblem {
  return outcome === "not_installed" ? "not_installed" : "not_connected";
}

/**
 * On the first day the Bot speaks first: Chat opened on nothing sends the greeting itself, once,
 * instead of waiting for the person to press anything.
 *
 * FIRST START (docs/design/first-start.md, S6): the greeting goes to the Bot's engine, so it waits for Claude. Before
 * it is sent, the server is asked whether Claude is signed in; if it is not, nothing is sent and `held` says which
 * card to show. `connected` is what the card calls once Check again answers signed in, and `retry` is "Send my message
 * again": both run the same claim as the first time, so the greeting goes once. A send that fails gives its claim back
 * (`first-day-claim.ts`) and keeps the card on screen with its retry. A hosted deployment has no Claude card, and the
 * check answers 404 there, which sends as before.
 *
 * `claimKey` names whose first day it is, with which Bot; null while that is not known yet, which
 * waits. `clear` is read at the last moment, after the claim is held and in the same tick as the
 * send, so a message the person sent or started typing in the meantime wins and nothing goes.
 * `greet` sends it through the same start the composer uses; when it throws, the screen has
 * already said what went wrong, so the throw stops here.
 */
export function useFirstDayGreeting({
  claimKey,
  memberId,
  clear,
  greet,
}: {
  claimKey: string | null;
  /** The Bot the greeting goes to: its engine chain decides whether the greeting waits for Claude. */
  memberId: string;
  clear: () => boolean;
  greet: () => Promise<void>;
}): {
  held: ClaudeProblem | null;
  connected: () => void;
  retry: () => void;
} {
  const latest = useRef({ clear, greet, memberId });
  latest.current = { clear, greet, memberId };
  /** Claude said signed in (or there is no Claude card) on this page: no need to ask again. */
  const confirmed = useRef(false);
  const [held, setHeld] = useState<ClaudeProblem | null>(null);
  /** Bumped to run the claim again: after a Check again that found Claude, or to retry a failed send. */
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    // `turn` is what runs this again: a Check again that found Claude, or a retry of a failed send.
    void turn;
    if (claimKey === null) return;
    /*
     * No cancellation on cleanup, on purpose. StrictMode runs this, cleans it up and runs it again
     * on the same component; the claim turns the second run away, so a first run that cancelled
     * itself would leave nothing sent at all.
     */
    claimFirstDay(claimKey, async () => {
      if (!latest.current.clear()) return false;
      /*
       * Only a chain that is Claude Code and nothing else waits for Claude. With any other engine in it the chain falls
       * back by itself, and an unreadable chain sends as before, so this can never hold a greeting by mistake.
       */
      const claudeOnly = chainIsClaudeOnly(
        await memberChain(latest.current.memberId),
      );
      if (claudeOnly && !confirmed.current) {
        const outcome = await checkClaudeNow();
        if (outcome !== "connected" && outcome !== "hosted") {
          setHeld(problemOf(outcome));
          return false;
        }
        confirmed.current = true;
      }
      // The send's own throw keeps the card and gives the claim back; only a sent greeting clears it.
      await latest.current.greet();
      setHeld(null);
      return true;
    }).catch(() => {});
  }, [claimKey, turn]);

  return {
    held,
    connected: () => {
      confirmed.current = true;
      setTurn((count) => count + 1);
    },
    retry: () => setTurn((count) => count + 1),
  };
}

/**
 * Keeps `into` true once the person has typed into Chat's composer.
 *
 * A leaf that draws nothing, because the draft it reads changes on every keystroke and only this
 * should re-render for it. It latches: somebody who typed and cleared the box has still started
 * the conversation themselves.
 */
export function DraftWatch({ into }: { into: RefObject<boolean> }) {
  const drafting = useChatDrafting();
  useEffect(() => {
    if (drafting) into.current = true;
  }, [drafting, into]);
  return null;
}
