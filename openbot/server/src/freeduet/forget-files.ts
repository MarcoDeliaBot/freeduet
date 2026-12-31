/**
 * D479: asks agent-freeduet to remove the files it keeps by thread (`freeduet/forget.py`). It needs the key
 * only this server and agent-freeduet hold, besides the managed agent's token.
 */
import { managedHeaders } from "../agents/managed-endpoint";
import type { ForgetFiles } from "../channels/delete-forever";
import type { ManagedAgentConfig } from "../config";

const TIMEOUT_MS = 10_000;

/** Undefined where the managed endpoint is not agent-freeduet: nothing here can remove those files. */
export function createForgetFiles(
  managed: ManagedAgentConfig | undefined,
  send: typeof fetch = fetch,
): ForgetFiles | undefined {
  // D442: `serverKey` is set only when the managed endpoint is agent-freeduet.
  if (!managed?.endpoint || !managed.token || !managed.serverKey)
    return undefined;
  const { endpoint, token, serverKey } = managed;
  return async (threadIds) => {
    try {
      const response = await send(new URL("/conversations/forget", endpoint), {
        method: "POST",
        headers: {
          ...managedHeaders({ token, serverKey }),
          "content-type": "application/json",
        },
        body: JSON.stringify({ threads: threadIds }),
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status !== 200) return false;
      const answer = (await response.json()) as {
        removed?: unknown;
        left?: unknown;
      };
      if (answer?.removed === true) return true;
      // `left`: these are still there and the others are gone.
      return Array.isArray(answer?.left) &&
        answer.left.length > 0 &&
        answer.left.every((id) => threadIds.includes(id as string))
        ? { left: answer.left as string[] }
        : false;
    } catch {
      return false;
    }
  };
}
