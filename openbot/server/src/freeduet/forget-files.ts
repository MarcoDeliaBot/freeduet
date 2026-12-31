/**
 * D479: asks agent-freeduet to remove the files it keeps by thread (`freeduet/forget.py`). It needs the key
 * only this server and agent-freeduet hold, besides the managed agent's token.
 */
import { managedHeaders } from "../agents/managed-endpoint";
import type { ForgetFiles } from "../channels/delete-forever";
import type { ManagedAgentConfig } from "../config";

const TIMEOUT_MS = 30_000;

export function createForgetFiles(
  managed: ManagedAgentConfig | undefined,
  send: typeof fetch = fetch,
): ForgetFiles {
  return async (threadIds) => {
    // D442: `serverKey` is set only when the managed endpoint is agent-freeduet.
    if (!managed?.endpoint || !managed.token || !managed.serverKey)
      return false;
    try {
      const response = await send(
        new URL("/conversations/forget", managed.endpoint),
        {
          method: "POST",
          headers: {
            ...managedHeaders({
              token: managed.token,
              serverKey: managed.serverKey,
            }),
            "content-type": "application/json",
          },
          body: JSON.stringify({ threads: threadIds }),
          redirect: "error",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
      if (response.status !== 200) return false;
      const answer = (await response.json()) as { removed?: unknown };
      return answer?.removed === true;
    } catch {
      return false;
    }
  };
}
