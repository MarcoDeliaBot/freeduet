/**
 * D443. Which Bots agent-freeduet serves, and what a tool called back over `POST /api/agent-tools/call` is answered with.
 * Apart from outside-text-model.ts because app.ts reads it and never imports the model runtime.
 */
import { isManagedEndpoint } from "../agents/managed-endpoint";
import { DEFAULT_ROUTER_PORT, routerOn } from "./model-base";
import { cleanOutsideText } from "./outside-text";

type Environment = Record<string, string | undefined>;

const LOCAL_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "[::1]",
  "agent-freeduet",
]);

/**
 * Whether this endpoint is agent-freeduet, which cleans for itself. Erring towards yes: cleaning before its masking would
 * be worse than not cleaning here.
 */
export function servedByFreeDuet(
  endpoint: string,
  environment: Environment = process.env,
): boolean {
  if (!routerOn(environment)) return false;
  if (isManagedEndpoint(endpoint, [environment.MANAGED_AGENT_AG_UI_URL]))
    return true;
  const port = environment.FREEDUET_PORT?.trim() || `${DEFAULT_ROUTER_PORT}`;
  try {
    const url = new URL(endpoint);
    return url.port === port && LOCAL_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

/**
 * The answer of `POST /api/agent-tools/call` as the calling model reads it. `endpoint` is the Bot's, as the server stores it;
 * agent-freeduet gets the answer as it is, because it masks the text before it cleans it.
 */
export function cleanedAnswer<T extends { text: string }>(
  answer: T,
  endpoint: string | null,
  environment: Environment = process.env,
): T {
  if (endpoint !== null && servedByFreeDuet(endpoint, environment))
    return answer;
  const text = cleanOutsideText(answer.text);
  return text === answer.text ? answer : { ...answer, text };
}
