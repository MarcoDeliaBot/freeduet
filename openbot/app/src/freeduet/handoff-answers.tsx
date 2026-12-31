import { useCopilotChatConfiguration } from "@copilotkit/react-core/v2";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { ChannelAvatar } from "@/components/channels/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { englishT, useT } from "@/freeduet/i18n/provider";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { membersNamed } from "@/lib/approvals";
import { client } from "@/lib/client";
import { markdownComponents } from "@/lib/markdown";
import { cn } from "@/lib/utils";
import { Markdown } from "@/freeduet/safe-markdown";

/*
 * D330: under a hand-off line, what the colleague said, as that colleague's own message: its face, its name
 * and its words, drawn like any Bot's message.
 *
 * The colleague's run is in a scratch thread nobody sees, so its words reached the person only through the
 * summary of the Bot that asked. The server keeps one row per hop for the person's conversation
 * (`GET /api/freeduet/handoff-answers?thread=`, narrowed to the signed-in person) and this draws those of the
 * member the line names, in the order they were said. Text only, drawn as markdown the way every Bot's
 * message is; nothing here fetches anything but that list.
 */

export type HandoffAnswerRow = {
  id: string;
  askerBotId: string;
  memberBotId: string;
  answer: string;
  createdAt: string;
};

const POLL_MS = 5_000;
/** About thirty minutes of asking after the conversation opens; a focus asks again. */
const POLL_TIMES = 360;

const BUBBLE_CONTENT =
  "duet-face type-body rounded-[var(--duet-radius-bubble)] px-4 py-3 text-duet-ink [&>*:first-child]:mt-0 [&>*:last-child]:mb-0";
const AGENT_PROSE =
  "[&>div]:space-y-2.5 [&_ol]:list-outside [&_ol]:pl-5 [&_ul]:list-outside [&_ul]:pl-5 [&_li]:py-0.5";
const AGENT_BUBBLE =
  "max-w-[82%] *:data-[slot=bubble-content]:bg-duet-bubble *:data-[slot=bubble-content]:text-duet-ink";

export function handoffAnswersQueryOptions(
  threadId: string | undefined,
  fallback: string = englishT("handoff.answersUnreadable"),
) {
  return queryOptions({
    queryKey: ["freeduet", "handoff-answers", threadId ?? ""],
    enabled: threadId !== undefined,
    queryFn: () =>
      client<HandoffAnswerRow[]>(
        `/api/freeduet/handoff-answers?thread=${encodeURIComponent(threadId ?? "")}`,
        "answers",
        { fallback },
      ).then((rows) => rows ?? []),
    refetchInterval: (query) =>
      query.state.dataUpdateCount < POLL_TIMES ? POLL_MS : false,
    retry: false,
  });
}

/** The messages of the member this line asked, said while it worked on this conversation's hand-offs. */
export function HandoffAnswers({ bot }: { bot: string | undefined }) {
  const t = useT();
  const threadId = useCopilotChatConfiguration()?.threadId;
  const roster = useQuery(agentListQueryOptions());
  const answers = useQuery(
    handoffAnswersQueryOptions(threadId, t("handoff.answersUnreadable")),
  );
  const asked = membersNamed(bot, roster.data);
  const mine = (answers.data ?? []).filter((each) =>
    asked.has(each.memberBotId),
  );
  if (mine.length === 0) return null;
  return (
    <div className="mt-3 space-y-3" data-handoff-answers>
      {mine.map((each) => {
        const name =
          roster.data?.find((member) => member.id === each.memberBotId)?.name ??
          each.memberBotId;
        return (
          <div
            className="flex items-start gap-2"
            data-handoff-answer
            key={each.id}
          >
            <div className="mt-1 shrink-0">
              <ChannelAvatar participantIds={[each.memberBotId]} size={28} />
            </div>
            <div className="flex min-w-0 flex-col items-start gap-1">
              <span className="type-caption text-duet-ink-3" data-answer-from>
                {name}
              </span>
              <Bubble
                align="start"
                className={AGENT_BUBBLE}
                variant="secondary"
              >
                <BubbleContent className={cn(BUBBLE_CONTENT, AGENT_PROSE)}>
                  <Markdown components={markdownComponents}>
                    {each.answer}
                  </Markdown>
                </BubbleContent>
              </Bubble>
            </div>
          </div>
        );
      })}
    </div>
  );
}
