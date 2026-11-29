import { queryOptions } from "@tanstack/react-query";
import { client } from "@/lib/client";

/** One starred message, as the server keeps it (docs/M1_PLAN.md D262). Only the person's own are ever returned. */
export type SavedMessage = {
  id: string;
  channelId: string;
  memberId: string;
  messageId: string;
  role: "user" | "assistant";
  text: string;
  cut: boolean;
  messageAt: string | null;
  createdAt: string;
};

const ROUTE = "/api/freeduet/saved-messages";

export const savedMessagesKey = ["freeduet", "saved-messages"] as const;

/** Every star of the person, newest first (the page "Salvati"). */
export const savedMessagesQueryOptions = () =>
  queryOptions({
    queryKey: [...savedMessagesKey, "all"],
    queryFn: () =>
      client<SavedMessage[]>(ROUTE, "saved", {
        fallback: "Couldn't read your saved messages.",
      }),
    staleTime: 15_000,
  });

/** The stars in one conversation, to draw the filled star under its messages. */
export const savedInChannelQueryOptions = (channelId: string) =>
  queryOptions({
    queryKey: [...savedMessagesKey, "channel", channelId],
    queryFn: () =>
      client<SavedMessage[]>(
        `${ROUTE}?channel=${encodeURIComponent(channelId)}`,
        "saved",
        { fallback: "Couldn't read your saved messages." },
      ),
    staleTime: 15_000,
  });

export function saveMessage(input: {
  channelId: string;
  messageId: string;
  memberId?: string;
  role: "user" | "assistant";
  text: string;
  messageAt?: string;
}): Promise<SavedMessage> {
  return client<SavedMessage>(ROUTE, "saved", {
    method: "PUT",
    body: input,
    fallback: "Couldn't save this message.",
  });
}

export async function removeSavedMessage(id: string): Promise<void> {
  await client(`${ROUTE}/${encodeURIComponent(id)}`, {
    method: "DELETE",
    fallback: "Couldn't remove this message from your saved ones.",
  });
}

/** The first lines of a saved text, for a row of the page: at most `lines` lines and `chars` characters. */
export function firstLines(text: string, lines = 3, chars = 240): string {
  const kept = text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .slice(0, lines)
    .join("\n");
  const points = Array.from(kept);
  return points.length > chars
    ? `${points.slice(0, chars).join("").trimEnd()}…`
    : kept;
}

/** Where "Apri" goes: the conversation, with the message to bring into view. */
export function openSavedTarget(
  saved: Pick<SavedMessage, "channelId" | "messageId">,
) {
  return {
    to: "/channel/$channelId" as const,
    params: { channelId: saved.channelId },
    search: { message: saved.messageId },
  };
}
