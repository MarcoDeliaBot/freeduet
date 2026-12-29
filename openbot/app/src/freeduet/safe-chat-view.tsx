/**
 * The same care as `safe-markdown.tsx` for the packaged chat, which draws its replies and its
 * reasoning with a Markdown renderer of its own.
 */
import { CopilotChatAssistantMessage } from "@copilotkit/react-core/v2";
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
};
