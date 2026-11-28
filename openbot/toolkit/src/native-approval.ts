import { AsyncLocalStorage } from "node:async_hooks";
import {
  AbstractAgent,
  type BaseEvent,
  EventType,
  type Message,
  Middleware,
  type RunAgentInput,
} from "@ag-ui/client";
import { Observable, type Subscription } from "rxjs";
import { withApprovalContext } from "./continuation";
import {
  HeadlessToolSuspension,
  OPENBOT_WAITING_METADATA,
} from "./headless-tools";
import type { AuditInitiator } from "./initiator";

export { OPENBOT_WAITING_METADATA };

type NativeRun = {
  input: RunAgentInput;
  messages: Message[];
  state: unknown;
  waiting?: HeadlessToolSuspension;
  /** The calls started and not yet settled, so the run stops only once each has. */
  pending: Set<Promise<unknown>>;
  /**
   * What each call that ran came back with, by its id. A call in the step of one that waits is
   * started beside it and finishes while the run is stopping, after the provider's stream that would
   * have carried its result is gone; see `suspend`.
   */
  results: Map<string, unknown>;
  waitForCall(id: string): Promise<void>;
  suspend(error: HeadlessToolSuspension): Promise<void>;
};
const nativeRuns = new AsyncLocalStorage<NativeRun>();

/**
 * Whether the run the caller is part of is waiting on a person: one of its tool calls was held for
 * an approval or a question, and the run has stopped to wait for the answer.
 *
 * Read by a tool that must not act on a turn the person has not finished, such as the reply chips,
 * which would otherwise offer the next choice under an approval card nobody has answered yet.
 */
export function nativeRunWaiting(): boolean {
  return nativeRuns.getStore()?.waiting !== undefined;
}

export async function executeNativeApprovalTool<T>(
  name: string,
  args: unknown,
  toolCallId: string | undefined,
  initiator: AuditInitiator | undefined,
  execute: () => Promise<T>,
): Promise<T> {
  const run = nativeRuns.getStore();
  if (!run || !toolCallId) return execute();
  if (run.waiting) throw run.waiting;
  await run.waitForCall(toolCallId);
  if (run.waiting) throw run.waiting;
  const callMessage = run.messages.find(
    (message) =>
      message.role === "assistant" &&
      message.toolCalls?.some((call) => call.id === toolCallId),
  );
  if (!callMessage)
    throw new Error(
      "The native tool call was not captured in its AG-UI conversation.",
    );
  const continuation = {
    runId: run.input.runId,
    threadId: run.input.threadId,
    toolCallId,
    toolName: name,
    args,
    messages: run.messages,
    state: run.state,
    context: run.input.context,
    forwardedProps: run.input.forwardedProps,
    initiator,
  };
  const pending = Promise.resolve().then(() =>
    withApprovalContext(continuation, execute),
  );
  run.pending.add(pending);
  try {
    const result = await pending;
    run.results.set(toolCallId, result);
    return result;
  } catch (error) {
    /*
     * The run stops on the first decision. Another call the same step made can still stop on a
     * decision of its own while this one is ending the run: that decision stands, is drawn as its
     * own card, and is carried on with the first in one continuation once both are answered
     * (`server/src/approvals/service.ts`, `carryOn`). It must not replace the decision the run
     * already ended on.
     */
    if (error instanceof HeadlessToolSuspension && !run.waiting) {
      run.waiting = error;
      /*
       * Not waited for here. The run ends once every call it started has settled, and a call that
       * waits on this one's own outcome (the reply chips wait for a send beside them to reach its
       * approval) is among them: waiting here for it would wait on each other for ever. `waiting` is
       * set above, so that call sees the run is waiting and answers at once.
       */
      void run.suspend(error);
    }
    throw error;
  } finally {
    run.pending.delete(pending);
  }
}

class NativeStream extends AbstractAgent {
  constructor(
    private readonly source: () => Observable<BaseEvent>,
    input: RunAgentInput,
  ) {
    super({ initialMessages: input.messages, initialState: input.state });
  }
  run() {
    return this.source();
  }
}
class NativeApprovalMiddleware extends Middleware {
  run(input: RunAgentInput, next: AbstractAgent) {
    return new Observable<BaseEvent>((subscriber) => {
      let subscription: Subscription | undefined;
      const captured = new Set<string>();
      /** The calls whose result has already gone out in this run. */
      const answered = new Set<string>();
      const awaiting = new Map<
        string,
        {
          resolve(): void;
          reject(error: Error): void;
          timer: ReturnType<typeof setTimeout>;
        }
      >();
      const run: NativeRun = {
        input,
        messages: input.messages,
        state: input.state,
        pending: new Set(),
        results: new Map(),
        waitForCall(id) {
          if (captured.has(id)) return Promise.resolve();
          return new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => {
              awaiting.delete(id);
              reject(
                new Error(
                  "The native tool call was not emitted through AG-UI.",
                ),
              );
            }, 2_000);
            awaiting.set(id, { resolve, reject, timer });
          });
        },
        async suspend(error) {
          // Stop the provider, then let every call it already started settle before ending the run:
          // one allowed beside the call that waits is already on its way to the app.
          subscription?.unsubscribe();
          await Promise.allSettled(run.pending);
          if (subscriber.closed) return;
          try {
            /*
             * A CALL THAT RAN IS ANSWERED WITH WHAT IT DID. The AI SDK starts a step's calls together,
             * so one allowed beside the call that waits has reached the app by now, and its result
             * would have come back on the stream this stopped. Left out, the turn picked up after the
             * person decides answered it "Not run", and the Bot did it a second time. Sent as the
             * provider's stream sends a result, so the thread keeps it and the picked-up turn answers
             * with it (`notRunBeside` in run-turn.ts).
             */
            for (const [toolCallId, result] of run.results) {
              if (answered.has(toolCallId)) continue;
              answered.add(toolCallId);
              subscriber.next({
                type: EventType.TOOL_CALL_RESULT,
                role: "tool",
                messageId: crypto.randomUUID(),
                toolCallId,
                content: serializedResult(result),
              } as BaseEvent);
            }
            subscriber.next({
              type: EventType.CUSTOM,
              name: "openbot.headless.waiting",
              value: { ...error.waiting, message: error.message },
            });
            subscriber.next({
              type: EventType.RUN_FINISHED,
              runId: input.runId,
              threadId: input.threadId,
              outcome: {
                type: "interrupt",
                interrupts: [
                  {
                    id: String(
                      error.waiting.continuation &&
                        typeof error.waiting.continuation === "object" &&
                        "toolCallId" in error.waiting.continuation
                        ? error.waiting.continuation.toolCallId
                        : (error.waiting.requestId ?? "approval"),
                    ),
                    reason: "human_input",
                    message: error.message,
                    // Also on the interrupt: a run relayed through Intelligence arrives without the
                    // CUSTOM event above, and the interrupt is what a headless turn still sees.
                    metadata: {
                      [OPENBOT_WAITING_METADATA]: {
                        ...error.waiting,
                        message: error.message,
                      },
                    },
                  },
                ],
              },
            });
            subscriber.complete();
            subscription?.unsubscribe();
          } catch (failure) {
            subscriber.error(failure);
          }
        },
      };
      subscription = nativeRuns.run(run, () =>
        this.runNextWithState(input, next).subscribe({
          next({ event, messages, state }) {
            run.messages = messages;
            run.state = state;
            if (!run.waiting) {
              subscriber.next(event);
              if (
                event.type === EventType.TOOL_CALL_RESULT &&
                typeof event.toolCallId === "string"
              )
                answered.add(event.toolCallId);
            }
            if (
              event.type === EventType.TOOL_CALL_END &&
              typeof event.toolCallId === "string"
            ) {
              captured.add(event.toolCallId);
              const pending = awaiting.get(event.toolCallId);
              if (pending) {
                clearTimeout(pending.timer);
                awaiting.delete(event.toolCallId);
                pending.resolve();
              }
            }
          },
          error: (error) => subscriber.error(error),
          complete: () => subscriber.complete(),
        }),
      );
      return () => {
        subscription?.unsubscribe();
        for (const pending of awaiting.values()) {
          clearTimeout(pending.timer);
          pending.reject(new Error("The native tool run was stopped."));
        }
        awaiting.clear();
      };
    });
  }
}
/** A tool's result as the built-in agent puts it on the stream: as JSON. */
function serializedResult(result: unknown): string {
  try {
    return JSON.stringify(result) ?? "null";
  } catch {
    return "[Unserializable tool result]";
  }
}

export function nativeApprovalRun(
  input: RunAgentInput,
  source: () => Observable<BaseEvent>,
) {
  return new NativeApprovalMiddleware().run(
    input,
    new NativeStream(source, input),
  );
}
