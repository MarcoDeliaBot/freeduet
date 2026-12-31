import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { BotFace } from "@/components/agents/abstract-avatar";
import { ApprovalCard } from "@/components/approvals/approval-card";
import { DuetIcon } from "@/components/duet/icons";
import {
  useChatDrafting,
  useChatWorking,
} from "@/components/shell/chat-presence";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { useApprovalLanguage } from "@/freeduet/person-language/approval-language";
import { useWideBand } from "@/freeduet/wide/band";
import { botNameForDecision } from "@/lib/agents/bot-names";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { describeApproval } from "@/lib/approval-view";
import {
  approvalInboxOptions,
  decideApprovalMutationOptions,
} from "@/lib/approvals";
import { currentUserQueryOptions } from "@/lib/auth/queries";
import { agoShort } from "@/lib/relative-time";
import { queryClient } from "@/query-client";
import { type OpeningChoice, useOpening } from "./choice";
import { OpeningCoverProvider } from "./cover";
import {
  canAllowFromOpening,
  markSeen,
  type OpeningDecision,
  openingDecisions,
  seenDecisions,
} from "./decisions";
import "./opening.css";

/** How many decisions the screen draws; the rest are one press away, in Tasks. */
const SHOWN = 3;
/** How long the buttons rest after the list changed, in ms: the next request slides under the same finger. */
export const SETTLE_MS = 700;

/**
 * D506: Chat's first screen. When Chat opens and something waits for the person, it shows how many
 * decisions wait, large, and the first three with who raised them, over the conversation. It goes as soon
 * as the person writes, closes it or has answered everything, and it does not come back in this tab for
 * the same decisions. One that arrives while the person is already in the conversation does not open it:
 * its card is drawn there, as always.
 */
export function OpeningScreen({ children }: { children: ReactNode }) {
  const choice = useOpening();
  const inbox = useQuery(approvalInboxOptions());
  const decisions = openingDecisions(inbox.data);
  /** Null until the first answer of the inbox says whether anything new waits. */
  const [open, setOpen] = useState<boolean | null>(null);
  if (open === null && inbox.data) {
    const seen = seenDecisions();
    setOpen(decisions.some((decision) => !seen.has(decision.id)));
  }
  // Everything answered: the screen is done, and one that arrives later is drawn in the conversation.
  if (open && inbox.data && decisions.length === 0) setOpen(false);
  const drawn = open === true && choice.look !== "off" && decisions.length > 0;
  const close = () => {
    markSeen([...seenDecisions(), ...decisions.map((one) => one.id)]);
    setOpen(false);
  };
  return (
    <OpeningCoverProvider
      value={
        drawn ? (
          <Cover choice={choice} close={close} decisions={decisions} />
        ) : null
      }
    >
      {children}
    </OpeningCoverProvider>
  );
}

/**
 * Closes the screen when the person starts writing, or acts on the conversation's dock without typing (a
 * dictated message, a suggestion's Start). A turn the server started, the morning brief for one, does
 * not close it: nobody asked for it. Its own component, so a keystroke does not draw the screen again.
 */
function CloseOnWriting({ close }: { close: () => void }) {
  const drafting = useChatDrafting();
  const working = useChatWorking();
  const acted = useRef(false);
  useEffect(() => {
    const press = (event: Event) => {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest("main") &&
        !target.closest("[data-opening]")
      )
        acted.current = true;
    };
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("keydown", press, true);
    return () => {
      document.removeEventListener("pointerdown", press, true);
      document.removeEventListener("keydown", press, true);
    };
  }, []);
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (drafting || (working && acted.current)) latest.current();
  }, [drafting, working]);
  return null;
}

function Cover({
  choice,
  decisions,
  close,
}: {
  choice: OpeningChoice;
  decisions: OpeningDecision[];
  close: () => void;
}) {
  const { t } = useAppLanguage();
  const agents = useQuery(agentListQueryOptions());
  const me = useQuery(currentUserQueryOptions());
  const wide = useWideBand() !== "off";
  const decision = useMutation(decideApprovalMutationOptions(queryClient));
  const [reading, setReading] = useState<string | null>(null);
  const read = decisions.find((one) => one.id === reading);
  const nameOf = (botId: string) =>
    botNameForDecision(
      agents.data?.find((agent) => agent.id === botId),
      botId,
    );
  /*
   * One answer at a time, and none while the list is moving: when one is saved, or a poll brings another,
   * the next request takes its place, and the second tap of a double tap would answer that one unread.
   */
  const order = decisions.map((one) => one.id).join(" ");
  const [settled, setSettled] = useState(order);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(order), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [order]);
  const held = decision.isPending || settled !== order;
  const problem = (id: string) =>
    decision.variables?.id === id ? (decision.error?.message ?? null) : null;
  const shown = decisions.slice(0, SHOWN);
  const botOf = (one: OpeningDecision) =>
    one.kind === "request" ? one.request.action.botId : one.question.botId;
  // On a wide screen each member stands over its own decision; on a phone nobody is drawn twice.
  const swimmers = wide
    ? shown
    : shown.filter(
        (one, index) =>
          shown.findIndex((other) => botOf(other) === botOf(one)) === index,
      );
  const person = me.data?.name?.trim().split(/\s+/)[0];
  const lake = choice.look === "lake";

  return (
    <section
      aria-label={t("opening.label")}
      className="fd-opening duet-face"
      data-opening={choice.look}
      data-reading={read ? "" : undefined}
    >
      <CloseOnWriting close={close} />
      {lake ? <div aria-hidden className="fd-lake" /> : null}
      <div className="fd-opening-scroll">
        {read?.kind === "request" ? (
          <div className="fd-opening-read">
            <button
              className="fd-opening-link"
              onClick={() => setReading(null)}
              type="button"
            >
              <DuetIcon name="chevronLeft" size={18} />
              {t("opening.back")}
            </button>
            {/* The one card of the app, with every field, its details and its own buttons. */}
            <ApprovalCard
              botName={nameOf(read.request.action.botId)}
              busy={decision.isPending}
              error={problem(read.id)}
              onDecide={(value) =>
                decision.mutate(
                  { id: read.id, choice: value },
                  { onSuccess: () => setReading(null) },
                )
              }
              request={read.request}
            />
          </div>
        ) : (
          <>
            <header className="fd-opening-head">
              <div>
                <p className="fd-opening-lead">
                  {person
                    ? t("opening.waitingNamed", { name: person })
                    : t("wide.stateWaiting")}
                </p>
                <h1>
                  <span className="fd-opening-count">{decisions.length}</span>{" "}
                  <span className="fd-opening-word">
                    {t("opening.toDecide")}
                  </span>
                </h1>
                <p className="fd-opening-since">
                  <i aria-hidden />
                  {t("opening.first", {
                    ago: agoShort(decisions[0]?.at ?? "", Date.now(), t),
                  })}
                </p>
              </div>
              <button
                aria-label={t("opening.toChat")}
                className="fd-opening-link"
                onClick={close}
                type="button"
              >
                {wide ? t("opening.toChat") : t("tab.chat")}
                <DuetIcon name="chevronRight" size={18} />
              </button>
            </header>
            {lake ? (
              <div
                aria-hidden
                className="fd-opening-stage"
                data-count={swimmers.length}
              >
                {swimmers.map((one) => (
                  <Swimmer
                    botId={botOf(one)}
                    key={one.id}
                    size={wide ? 132 : 80}
                  />
                ))}
              </div>
            ) : null}
            <div className="fd-opening-panel">
              <ul data-count={shown.length}>
                {shown.map((one) => (
                  <li key={one.id}>
                    <Decision
                      answer={choice.answer}
                      busy={held}
                      error={problem(one.id)}
                      nameOf={nameOf}
                      onAnswer={(value) =>
                        decision.mutate({ id: one.id, choice: value })
                      }
                      onRead={() => setReading(one.id)}
                      one={one}
                      wide={wide}
                    />
                  </li>
                ))}
              </ul>
              {decisions.length > shown.length ? (
                <Link className="fd-opening-more" to="/tasks">
                  {t("opening.more", { count: decisions.length })}
                </Link>
              ) : null}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** A member on the water, with its reflection. */
function Swimmer({ botId, size }: { botId: string; size: number }) {
  return (
    <span className="fd-swimmer">
      <BotFace id={botId} size={size} />
      <span className="fd-reflection">
        <BotFace id={botId} size={size} />
      </span>
    </span>
  );
}

function Decision({
  one,
  answer,
  wide,
  busy,
  error,
  nameOf,
  onAnswer,
  onRead,
}: {
  one: OpeningDecision;
  answer: OpeningChoice["answer"];
  wide: boolean;
  busy: boolean;
  error: string | null;
  nameOf: (botId: string) => string;
  onAnswer: (choice: "allow_once" | "deny") => void;
  onRead: () => void;
}) {
  const { t } = useAppLanguage();
  const language = useApprovalLanguage();
  if (one.kind === "question") {
    const { question } = one;
    return (
      <div className="fd-decision">
        <div className="fd-decision-copy">
          <h2>{t("duet.question.asks", { name: nameOf(question.botId) })}</h2>
          <p>
            {question.withheld
              ? t("duet.question.withheld")
              : question.question}
          </p>
        </div>
        <div className="fd-decision-buttons">
          <Link
            className="fd-pill"
            data-primary=""
            params={{ questionId: question.id }}
            to="/tasks/questions/$questionId"
          >
            {t("opening.answerButton")}
          </Link>
        </div>
      </div>
    );
  }
  const view = describeApproval(one.request, language, t);
  const name = nameOf(one.request.action.botId);
  // Who it goes to and what it is about, or the first thing the card would say.
  const about = view.fields
    .slice(0, 2)
    .map((field) => field.value)
    .join(" · ");
  const direct = canAllowFromOpening(one.request, answer);
  return (
    <div className="fd-decision" data-direct={direct ? "" : undefined}>
      <div className="fd-decision-copy">
        <h2>{view.title}</h2>
        <p>{about ? `${name} · ${about}` : name}</p>
        {error ? (
          <p className="text-duet-red" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <div className="fd-decision-buttons">
        <button
          aria-label={t("opening.reviewNamed", { title: view.title })}
          className="fd-pill"
          data-primary={direct ? undefined : ""}
          disabled={busy}
          onClick={onRead}
          type="button"
        >
          {t("opening.review")}
        </button>
        {wide && !direct ? (
          <button
            className="fd-pill"
            disabled={busy}
            onClick={() => onAnswer("deny")}
            type="button"
          >
            {t("approvals.card.refuse")}
          </button>
        ) : null}
        {direct ? (
          <button
            className="fd-pill"
            data-primary=""
            disabled={busy}
            onClick={() => onAnswer("allow_once")}
            type="button"
          >
            {t("approvals.card.allowOnce")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
