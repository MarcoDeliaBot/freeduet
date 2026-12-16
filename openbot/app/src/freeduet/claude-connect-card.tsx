import { useQuery } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { DuetCard } from "@/components/duet/kit";
import { useT } from "@/freeduet/i18n/provider";
import { client, tryClient } from "@/lib/client";
import { deploymentCapabilitiesQueryOptions } from "@/lib/deployment/queries";
import {
  type CheckAnswer,
  type CheckOutcome,
  type ClaudeProblem,
  cardWordsOf,
  checkOutcome,
  OUTCOME_TONE,
  outcomeWordsOf,
} from "./claude-connect";
import { TILES, tileName } from "./connect-tiles";

/*
 * The card under a failed turn when Claude is not connected or not installed (docs/design/first-start.md, slice S5,
 * option (b) of decision D1): it says so in plain words, shows the exact command to copy, and has Check again.
 *
 * NO CODE PASSES THROUGH FREEDUET. There is no input on this card and no request that carries one: the person signs in
 * in a terminal of their own, and Check again asks the server only whether Claude is now installed and signed in.
 *
 * A hosted deployment (`/api/capabilities` says `deployment: "hosted"`) gets no card, and while that answer has not
 * come the sentence stands alone: the card appears only once it is known that this is a person's own installation.
 */

const BUTTON =
  "type-label min-h-11 shrink-0 rounded-full px-4 py-2 font-semibold transition-[filter,transform,opacity] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50";

function Plain({ reason }: { reason: string }) {
  return (
    <p
      className="text-destructive text-sm"
      data-testid="transcript-stopped"
      role="alert"
    >
      {reason}
    </p>
  );
}

/**
 * Asks the server whether Claude is signed in now, and says the answer as one outcome. The card's Check again and the
 * first-day greeting (first-day.tsx) both ask this way, so both read the same answer.
 */
export async function checkClaudeNow(): Promise<CheckOutcome> {
  try {
    const response = await tryClient("/api/freeduet/engines/claude/check", {
      method: "POST",
    });
    let body: Partial<CheckAnswer> | null = null;
    try {
      body = (await response.json()) as Partial<CheckAnswer>;
    } catch {
      // Not JSON: the outcome below says the engine did not answer.
    }
    return checkOutcome(response.status, body);
  } catch {
    return "no_engine";
  }
}

/**
 * The engine chain a member is given, read from the Engines page's own read (`GET /api/freeduet/engines`, the members'
 * `chain`). Undefined when it cannot be read or the member is not in it: the caller then sends the greeting as before.
 */
export async function memberChain(memberId: string): Promise<unknown> {
  try {
    const response = await client("/api/freeduet/engines");
    const reading = (await response.json()) as {
      members?: { id?: unknown; chain?: unknown }[];
    };
    return reading.members?.find((member) => member.id === memberId)?.chain;
  } catch {
    return undefined;
  }
}

export function ClaudeConnectCard({
  problem,
  reason,
  onConnected,
  onRetry,
}: {
  problem: ClaudeProblem;
  reason: string;
  /** Called once Check again answers signed in (the first-day greeting waits for it). */
  onConnected?: () => void;
  /**
   * Offered once Claude is signed in, as "Send my message again": the message whose send failed is sent through
   * the retry its owner gives. Absent where there is no message to send again.
   */
  onRetry?: () => void;
}) {
  const t = useT();
  // Drawn with no router (a test of the card on its own) the link is a plain address; in the app it is a Link.
  const inRouter = Boolean(useRouter({ warn: false }));
  const capabilities = useQuery(deploymentCapabilitiesQueryOptions());
  const [checking, setChecking] = useState(false);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [copied, setCopied] = useState(false);

  if (!capabilities.data || capabilities.data.deployment === "hosted")
    return <Plain reason={reason} />;

  const words = cardWordsOf(problem, t);

  const checkAgain = async () => {
    setChecking(true);
    const answer = await checkClaudeNow();
    setOutcome(answer);
    setChecking(false);
    if (answer === "connected") onConnected?.();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(words.command);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <DuetCard
      aria-label={t("claude.aria")}
      className="px-4 py-3"
      data-testid="claude-connect-card"
      role="region"
    >
      <p className="type-row font-semibold" data-testid="connect-chat-title">
        {t("connect.chat.title")}
      </p>
      <p className="type-label mt-1 text-duet-ink-3">
        {t("connect.chat.body")}
      </p>
      <ul
        aria-label={t("connect.chat.choices")}
        className="mt-2 flex list-none flex-wrap gap-2 p-0"
        data-testid="connect-chat-choices"
      >
        {TILES.map((tile) => (
          <li key={tile.id}>
            {inRouter ? (
              <Link
                className="type-label inline-flex min-h-11 items-center rounded-full bg-duet-black/5 px-4 py-2 font-semibold hover:brightness-95"
                data-tile={tile.id}
                search={{ tile: tile.id }}
                to="/settings/connect"
              >
                {tileName(tile, t)}
              </Link>
            ) : (
              <a
                className="type-label inline-flex min-h-11 items-center rounded-full bg-duet-black/5 px-4 py-2 font-semibold hover:brightness-95"
                data-tile={tile.id}
                href={`/settings/connect?tile=${tile.id}`}
              >
                {tileName(tile, t)}
              </a>
            )}
          </li>
        ))}
      </ul>
      <p className="type-row mt-3 font-semibold">{words.title}</p>
      <p className="type-label mt-1 text-duet-ink-3">{words.body}</p>
      <pre
        className="type-label mt-2 overflow-x-auto rounded-lg bg-duet-black/5 px-3 py-2 [overflow-wrap:anywhere] whitespace-pre-wrap"
        data-testid="claude-connect-command"
      >
        {words.command}
      </pre>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          className={`${BUTTON} bg-duet-black text-duet-on-black hover:brightness-125`}
          disabled={checking}
          onClick={checkAgain}
          type="button"
        >
          {checking ? t("claude.checking") : t("claude.checkAgain")}
        </button>
        <button
          className={`${BUTTON} bg-duet-black/5 text-duet-ink hover:brightness-95`}
          onClick={copy}
          type="button"
        >
          {copied ? t("claude.copied") : t("claude.copy")}
        </button>
      </div>
      <p className="type-label mt-2">
        {inRouter ? (
          <Link
            className="font-semibold underline"
            data-testid="claude-connect-other-ways"
            to="/settings/connect"
          >
            {t("connect.otherWays")}
          </Link>
        ) : (
          <a
            className="font-semibold underline"
            data-testid="claude-connect-other-ways"
            href="/settings/connect"
          >
            {t("connect.otherWays")}
          </a>
        )}
      </p>
      {outcome ? (
        <p
          className={`type-label mt-2 font-semibold ${OUTCOME_TONE[outcome]}`}
          role="status"
        >
          {outcomeWordsOf(outcome, t)}
        </p>
      ) : null}
      {outcome === "connected" && onRetry ? (
        <button
          className={`${BUTTON} mt-2 bg-duet-black text-duet-on-black hover:brightness-125`}
          data-testid="claude-connect-send-again"
          onClick={onRetry}
          type="button"
        >
          {t("claude.sendAgain")}
        </button>
      ) : null}
    </DuetCard>
  );
}
