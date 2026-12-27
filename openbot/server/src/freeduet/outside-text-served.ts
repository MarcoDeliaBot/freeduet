/**
 * D443. Which Bots agent-freeduet serves, and what a tool called back over `POST /api/agent-tools/call` is answered with.
 * Apart from outside-text-model.ts because app.ts reads it and never imports the model runtime.
 */
import { isManagedEndpoint } from "../agents/managed-endpoint";
import { isRouterHost, routerOn, routerPort } from "./model-base";
import { cleanOutsideText } from "./outside-text";

type Environment = Record<string, string | undefined>;

/** Whether this address is the router's port on a host the router is known by (model-base.ts, as D442 reads it). */
export function atRouterAddress(
  address: string,
  environment: Environment = process.env,
): boolean {
  try {
    const url = new URL(address);
    return (
      isRouterHost(url.hostname) &&
      Number(url.port || 80) === routerPort(environment)
    );
  } catch {
    return false;
  }
}

/**
 * Whether this endpoint is agent-freeduet, which cleans for itself. Erring towards yes: cleaning before its masking would
 * be worse than not cleaning here.
 */
export function servedByFreeDuet(
  endpoint: string,
  environment: Environment = process.env,
): boolean {
  if (!routerOn(environment)) return false;
  return (
    isManagedEndpoint(endpoint, [environment.MANAGED_AGENT_AG_UI_URL]) ||
    atRouterAddress(endpoint, environment)
  );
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
