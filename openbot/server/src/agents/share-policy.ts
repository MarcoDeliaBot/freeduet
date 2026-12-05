import { isManagedEndpoint } from "./managed-endpoint";

/**
 * D305. Opening a Bot that runs on a member's own server to everybody is an administrator's call.
 *
 * `accessFilter` admits a `public` Bot to every signed-in person, and a run sends the conversation
 * to the Bot's endpoint, so a public Bot with a foreign endpoint sends everybody's conversation
 * content to a host one person typed in. The deployment's own endpoints are not that: the
 * deployment runs them, holds their token and decides who reaches them.
 *
 * This is the one decision, shared by `POST /` and `PATCH /:agentId`, so the two cannot drift.
 */

/** The message code the app turns into the person's language. A closed word, never a sentence. */
export const BOT_SHARE_REFUSED_CODE = "bot_share_admin_only";

/** The English sentence of the refusal. The app shows its own text for the code, in the person's language. */
export const BOT_SHARE_REFUSED_MESSAGE =
  "Only an administrator can open a Bot on your own server to everybody. Keep it private, or ask an administrator.";

export type ShareCheckInput = {
  actorRole: "admin" | "user";
  /** What the request asks the Bot to be. */
  visibility: "public" | "private";
  /**
   * The address the Bot will have after the request: the one in the request, or, when the request
   * leaves it out, the one it already has (the store keeps the stored endpoint when none is sent).
   */
  endpoint: string | null | undefined;
  /** What the Bot is now, for an edit. Absent for a create. */
  before?: { visibility: string; endpoint: string | null | undefined } | null;
  /** The addresses this deployment runs itself. */
  managedEndpoints: readonly (string | URL | undefined)[];
};

/** True when the request must be refused. */
export function opensForeignEndpointToEverybody(
  input: ShareCheckInput,
): boolean {
  if (input.actorRole === "admin") return false;
  if (input.visibility !== "public") return false;
  if (!input.endpoint) return false;
  if (isManagedEndpoint(input.endpoint, input.managedEndpoints)) return false;
  // Already public at this very address: an edit of something else opens nothing new, and the Bot
  // is left as it is (no data change).
  if (
    input.before?.visibility === "public" &&
    input.before.endpoint === input.endpoint
  ) {
    return false;
  }
  return true;
}

/** The host of an address and nothing else: no path, no query, no credentials a person may have typed in it. */
export function endpointHost(endpoint: string): string {
  try {
    return new URL(endpoint).host;
  } catch {
    return "unparseable";
  }
}
