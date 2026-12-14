import type { RunAgentInput } from "@ag-ui/core";
import type { ReactFrontendTool } from "@copilotkit/react-core/v2";

type HandlerContext = Parameters<NonNullable<ReactFrontendTool["handler"]>>[1];
type Agent = NonNullable<HandlerContext["agent"]>;
const inputs = new WeakMap<Agent, RunAgentInput>();
/** The Bot whose conversation an agent belongs to, kept with its run input (D355). */
const bots = new WeakMap<Agent, string>();
/** The one live observation of an agent: its subscription and, once left, its pending release. */
const observations = new WeakMap<
  Agent,
  {
    subscription: { unsubscribe: () => void };
    timer?: ReturnType<typeof setTimeout>;
  }
>();

/**
 * How long a left conversation's run input is kept (D355). Matches the channel's busy claim
 * (`announceBusy` in `server/src/channels/routes.ts`): a turn the person left is still carried on
 * by the SDK, and the handler it runs next needs the snapshot and the Bot of that conversation.
 */
export const LEFT_CONVERSATION_GRACE_MS = 15 * 60_000;

/**
 * Capture the SDK's real run input before a frontend tool is dispatched.
 *
 * D355: leaving the conversation does not drop the input at once. The SDK goes on with a run the
 * person left (it runs the tool, then posts the follow-up), and a handler with no snapshot used to
 * fall back to the ungated path, on whatever Bot the screen then held. The input is kept for
 * {@link LEFT_CONVERSATION_GRACE_MS}, with the Bot it was observed for.
 */
export function observeApprovalAgent(agent: Agent, botId?: string) {
  // Observed again (the conversation was opened again within the grace): one live observation only.
  const previous = observations.get(agent);
  if (previous) {
    clearTimeout(previous.timer);
    previous.subscription.unsubscribe();
  }
  if (botId) bots.set(agent, botId);
  const subscription = agent.subscribe({
    onRunInitialized: ({ input }) => {
      inputs.set(agent, input);
    },
    onRunStartedEvent: ({ input, event }) => {
      inputs.set(agent, {
        ...input,
        runId: event.runId,
        threadId: event.threadId,
      });
    },
  });
  const observation: NonNullable<ReturnType<typeof observations.get>> = {
    subscription,
  };
  observations.set(agent, observation);
  return () => {
    if (observations.get(agent) !== observation) return;
    observation.timer = setTimeout(() => {
      subscription.unsubscribe();
      inputs.delete(agent);
      bots.delete(agent);
      observations.delete(agent);
    }, LEFT_CONVERSATION_GRACE_MS);
    (observation.timer as { unref?: () => void }).unref?.();
  };
}

/** The Bot of the conversation this agent was observed in, if any. */
export function approvalBotFor(agent: Agent | undefined): string | undefined {
  return agent ? bots.get(agent) : undefined;
}

export function frontendApprovalSnapshot(context: HandlerContext) {
  const agent = context.agent;
  const input = agent ? inputs.get(agent) : undefined;
  if (!agent || !input || input.threadId !== agent.threadId)
    throw new Error(
      "This action needs an active conversation before it can be approved.",
    );
  return {
    runId: input.runId,
    threadId: agent.threadId,
    toolCallId: context.toolCall.id,
    toolName: context.toolCall.function.name,
    args: JSON.parse(context.toolCall.function.arguments),
    messages: agent.messages,
    state: agent.state,
    context: input.context,
    forwardedProps: input.forwardedProps,
  };
}
