/**
 * The same care as `safe-markdown.tsx` for the packaged chat, which draws its replies and its
 * reasoning with a Markdown renderer of its own.
 */
import {
  CopilotChatAssistantMessage,
  CopilotChatReasoningMessage,
} from "@copilotkit/react-core/v2";
import type { ComponentProps } from "react";
import { MarkdownBoundary } from "./safe-markdown";

function ReplyMarkdown({
  content,
  ...props
}: ComponentProps<typeof CopilotChatAssistantMessage.MarkdownRenderer>) {
  const text = (content ?? "").toWellFormed();
  return (
    <MarkdownBoundary text={text}>
      <CopilotChatAssistantMessage.MarkdownRenderer {...props} content={text} />
    </MarkdownBoundary>
  );
}

function Reasoning(props: ComponentProps<typeof CopilotChatReasoningMessage>) {
  const { content } = props.message;
  const text = typeof content === "string" ? content.toWellFormed() : "";
  return (
    <MarkdownBoundary text={text}>
      <CopilotChatReasoningMessage {...props} />
    </MarkdownBoundary>
  );
}

export function wellFormedMessages<Message extends { content?: unknown }>(
  messages: Message[],
): Message[] {
  return messages.map((message) =>
    typeof message.content === "string" && !message.content.isWellFormed()
      ? { ...message, content: message.content.toWellFormed() }
      : message,
  );
}

export const SAFE_MESSAGE_VIEW = {
  transformMessages: wellFormedMessages,
  assistantMessage: { markdownRenderer: ReplyMarkdown },
  reasoningMessage: Reasoning as typeof CopilotChatReasoningMessage,
};
