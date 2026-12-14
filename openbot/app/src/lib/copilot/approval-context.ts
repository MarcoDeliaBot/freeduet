import type { RunAgentInput } from "@ag-ui/core";
import type { ReactFrontendTool } from "@copilotkit/react-core/v2";

type HandlerContext = Parameters<NonNullable<ReactFrontendTool["handler"]>>[1];
type Agent = NonNullable<HandlerContext["agent"]>;
const inputs = new WeakMap<Agent, RunAgentInput>();
/** The Bot whose conversation an agent belongs to, kept with its run input (D355). */
const bots = new WeakMap<Agent, string>();
/** The latest observation per agent, so an older one's late release cannot undo a newer one. */
const observers = new WeakMap<Agent, symbol>();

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
  const owner = Symbol("observation");
  observers.set(agent, owner);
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
  return () => {
    const release = () => {
      subscription.unsubscribe();
      if (observers.get(agent) !== owner) return;
      inputs.delete(agent);
      bots.delete(agent);
      observers.delete(agent);
    };
    const timer = setTimeout(release, LEFT_CONVERSATION_GRACE_MS);
    (timer as { unref?: () => void }).unref?.();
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
