import { useCopilotChatConfiguration } from "@copilotkit/react-core/v2";
import { IconAlertTriangle, IconMessage } from "@tabler/icons-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { StalledActions } from "@/components/bot-profile/stalled-handoff";
import { Button } from "@/components/ui/button";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { memberTarget } from "@/freeduet/wide/team";
import { primaryBot } from "@/lib/agents/primary-bot";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { membersNamed } from "@/lib/approvals";
import { channelListQueryOptions } from "@/lib/channels/queries";
import {
  cardLine,
  isActive,
  type WorkHandoff,
  workStatusQueryOptions,
} from "./status";
import { WatchButton } from "./work-mirror";
import { durationText } from "./work-strip";
import "./work-status.css";

/**
 * D168: under a hand-off line, a live card for the member it asked: who, for how long, the last step
 * in plain words, and one click to that member's own conversation. It reads the hop queue through
 * `GET /api/freeduet/work-status`, found by this conversation and the member the line names; a hand-off
 * the server no longer holds draws nothing.
 */
export function HandoffWorkCard({ bot }: { bot: string | undefined }) {
  const threadId = useCopilotChatConfiguration()?.threadId;
  const roster = useQuery(agentListQueryOptions());
  const status = useQuery(workStatusQueryOptions());
  const asked = membersNamed(bot, roster.data);
  const hop = (status.data?.handoffs ?? []).find(
    (each) => each.threadId === threadId && asked.has(each.toBotId),
  );
  if (!hop) return null;
  return <WorkCard hop={hop} active={isActive(status.data)} />;
}

/**
 * The card itself, drawn from one hand-off; exported for its tests. D189: under it, a Watch button for the one-way
 * mirror. It sits beside the card, not inside it, because the card is a link to the colleague's conversation.
 */
export function WorkCard(props: {
  hop: WorkHandoff;
  active: boolean;
  now?: number;
}) {
  return (
    <>
      <WorkCardBody {...props} />
      <div className="mt-1">
        <WatchButton hopId={props.hop.id} name={props.hop.toName} />
      </div>
    </>
  );
}

function WorkCardBody({
  hop,
  active,
  now: fixedNow,
}: {
  hop: WorkHandoff;
  active: boolean;
  now?: number;
}) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active || fixedNow !== undefined) return;
    const timer = setInterval(() => setTick((n) => n + 1), 15_000);
    return () => clearInterval(timer);
  }, [active, fixedNow]);
  const agents = useQuery(agentListQueryOptions());
  const roster = useInfiniteQuery(channelListQueryOptions());
  const member = agents.data?.find((agent) => agent.id === hop.toBotId);
  const target = member
    ? memberTarget(member, primaryBot(agents.data)?.id, roster.data)
    : null;
  const now = fixedNow ?? Date.now();
  const { t, number } = useAppLanguage();
  const line = cardLine(hop, now, t, (ms) =>
    durationText(ms, { t, number: (value) => number(value) }),
  );
  const body = (
    <>
      <span aria-hidden className="fd-ws-dot" data-state={hop.state} />
      <span className="fd-ws-text">
        <span aria-live="polite">{line}</span>
        <span className="fd-ws-title">{hop.title}</span>
        {hop.plan ? (
          <span className="fd-ws-title" data-testid="work-card-plan">
            {t("whiteboard.progress", {
              tested: String(hop.plan.tested),
              total: String(hop.plan.total),
            })}
          </span>
        ) : null}
      </span>
      {target ? <span className="fd-ws-open">{t("workCard.open")}</span> : null}
    </>
  );
  if (hop.stalled) {
    // D172: a hand-off that gave up has no live line to read; it says why and offers the same buttons as
    // the Bots page (one component), with "Open conversation" going to the member that was asked.
    const open = target ? (
      <Button
        render={(props) =>
          target.to === "/" ? (
            <Link {...props} to="/" />
          ) : target.to === "/channel/$channelId" ? (
            <Link
              {...props}
              params={{ channelId: target.channelId }}
              to="/channel/$channelId"
            />
          ) : (
            <Link
              {...props}
              search={{ agent: target.agent }}
              to="/channel/new"
            />
          )
        }
        size="sm"
        variant="ghost"
      >
        <IconMessage />
        {t("stalled.open")}
      </Button>
    ) : null;
    return (
      <div
        className="fd-ws fd-ws-card flex flex-wrap items-center gap-3"
        data-handoff={hop.id}
        data-state={hop.state}
        data-testid="work-card"
      >
        <IconAlertTriangle aria-hidden className="size-4 text-duet-accent" />
        <span className="fd-ws-text min-w-0 flex-1">
          <span aria-live="polite">{line}</span>
          <span className="fd-ws-title">{hop.title}</span>
          <span className="fd-ws-title" data-testid="work-card-reason">
            {t("workCard.why", { reason: hop.stalled.reason })}
          </span>
        </span>
        <StalledActions agentId={hop.fromBotId} id={hop.id} open={open} />
      </div>
    );
  }
  const common = {
    className: "fd-ws fd-ws-card",
    "data-state": hop.state,
    "data-testid": "work-card",
    "data-handoff": hop.id,
  } as const;
  if (!target) return <div {...common}>{body}</div>;
  const label = t("workCard.openLabel", { line, name: hop.toName });
  if (target.to === "/")
    return (
      <Link aria-label={label} to="/" {...common}>
        {body}
      </Link>
    );
  if (target.to === "/channel/$channelId")
    return (
      <Link
        aria-label={label}
        params={{ channelId: target.channelId }}
        to="/channel/$channelId"
        {...common}
      >
        {body}
      </Link>
    );
  return (
    <Link
      aria-label={label}
      search={{ agent: target.agent }}
      to="/channel/new"
      {...common}
    >
      {body}
    </Link>
  );
}
