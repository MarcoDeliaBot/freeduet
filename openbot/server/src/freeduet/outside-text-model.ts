/**
 * D443. Where the server hands text to a model that does not go through agent-freeduet, the model gets a copy without the
 * characters that hide words (outside-text.ts). Four places, and nothing else:
 *
 * - a built-in Bot's model call (`cleanedConfiguration`): the prompt as the AI SDK is about to send it, at every step of the
 *   tool loop, so the role, the memory, the messages, the attached text and the tool results are all covered at once;
 * - a run sent to another harness (`cleanedRun`): the copy of the run input that goes to its endpoint;
 * - a tool called back by a harness over `POST /api/agent-tools/call` (`cleanedAnswer`, outside-text-served.ts): the text of
 *   the answer;
 * - the morning brief's sorting of mail (`cleanedCompleter`), which calls the provider itself.
 *
 * What is never changed: stored rows and files, what the person sees, tool arguments, ids, names, the data of pictures and
 * files, resume decisions that are not plain text, approvals. A text with nothing hidden goes on as the same value.
 *
 * NOTHING THAT GOES TO agent-freeduet IS CLEANED HERE. It cleans what it reads itself, and with masking on it masks the text
 * as it came, then cleans, then masks again (D440). Cleaned here first, a secret that a hidden character had stuck to a word
 * would reach the first pass already glued to it.
 */
import type { BaseEvent, Message, RunAgentInput } from "@ag-ui/client";
import { EventType } from "@ag-ui/client";
import type { BuiltInAgentConfiguration } from "@copilotkit/runtime/v2";
import { map, type Observable } from "rxjs";
import { endingTurns } from "../openduet/reply-turn";
import { routerModelBase, routerOn } from "./model-base";
import { cleanOutsideText } from "./outside-text";

type Environment = Record<string, string | undefined>;
type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** `list` with each item passed through `change`; the same array when no item changed. */
function each<T>(list: T[], change: (item: T) => T): T[] {
  let changed = false;
  const next = list.map((item) => {
    const out = change(item);
    changed ||= out !== item;
    return out;
  });
  return changed ? next : list;
}

/** `value` with the string at `key` cleaned; the same object when there is nothing to do. */
function withText<T>(value: T, key: string): T {
  if (!isObject(value)) return value;
  const text = value[key];
  if (typeof text !== "string") return value;
  const cleaned = cleanOutsideText(text);
  return cleaned === text ? value : ({ ...value, [key]: cleaned } as T);
}

/** `value` with the field at `key` replaced, when `change` makes something else of it. */
function withField<T>(
  value: T,
  key: string,
  change: (field: unknown) => unknown,
): T {
  if (!isObject(value) || value[key] === undefined) return value;
  const next = change(value[key]);
  return next === value[key] ? value : ({ ...value, [key]: next } as T);
}

/** Every string of a JSON value, keys included. A key that would land on another one stays as it was. */
function cleanedJson(value: unknown): unknown {
  if (typeof value === "string") return cleanOutsideText(value);
  if (Array.isArray(value)) return value.map(cleanedJson);
  if (!isObject(value)) return value;
  const keys = new Set(Object.keys(value));
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => {
      const cleaned = cleanOutsideText(key);
      if (cleaned === key || keys.has(cleaned)) return [key, cleanedJson(item)];
      keys.add(cleaned);
      return [cleaned, cleanedJson(item)];
    }),
  );
}

function cleanedValue(value: unknown): unknown {
  if (typeof value === "string") return cleanOutsideText(value);
  const written = JSON.stringify(value);
  if (written === undefined || cleanOutsideText(written) === written)
    return value;
  return cleanedJson(JSON.parse(written));
}

/** A tool's input schema with every `description` cleaned. Names, enums and defaults are copied back into calls. */
function cleanedDescriptions(value: unknown): unknown {
  if (Array.isArray(value)) return each(value, cleanedDescriptions);
  if (!isObject(value)) return value;
  let changed = false;
  const entries = Object.entries(value).map(([key, item]) => {
    const next =
      key === "description" && typeof item === "string"
        ? cleanOutsideText(item)
        : cleanedDescriptions(item);
    changed ||= next !== item;
    return [key, next] as const;
  });
  return changed ? Object.fromEntries(entries) : value;
}

// ── a built-in Bot's model call ──────────────────────────────────────────────────────────────────

/** A part of the AI SDK's prompt. A tool call's `input`, reasoning and the bytes of a file are left as they are. */
function promptPart(part: unknown): unknown {
  if (!isObject(part)) return part;
  if (part.type === "text") return withText(part, "text");
  if (part.type === "file") return withText(part, "filename");
  if (part.type !== "tool-result") return part;
  return withField(part, "output", (output) => {
    if (!isObject(output)) return output;
    if (output.type === "execution-denied") return withText(output, "reason");
    if (output.type === "content")
      return withField(output, "value", (value) =>
        Array.isArray(value) ? each(value, promptPart) : value,
      );
    return withField(output, "value", cleanedValue);
  });
}

function promptMessage(message: unknown): unknown {
  return withField(message, "content", (content) => {
    if (typeof content === "string") return cleanOutsideText(content);
    return Array.isArray(content) ? each(content, promptPart) : content;
  });
}

/** The options of one model call, with the prompt and the tools' descriptions cleaned. */
export function cleanedCallOptions<T>(options: T): T {
  const prompted = withField(options, "prompt", (prompt) =>
    Array.isArray(prompt) ? each(prompt, promptMessage) : prompt,
  );
  return withField(prompted, "tools", (tools) =>
    Array.isArray(tools)
      ? each(tools, (tool) =>
          withField(
            withText(tool, "description"),
            "inputSchema",
            cleanedDescriptions,
          ),
        )
      : tools,
  );
}

type Model = ReturnType<typeof endingTurns>;

function cleaningModel(model: Model): Model {
  return {
    get specificationVersion() {
      return model.specificationVersion;
    },
    get provider() {
      return model.provider;
    },
    get modelId() {
      return model.modelId;
    },
    get supportedUrls() {
      return model.supportedUrls;
    },
    doGenerate: (options: Parameters<Model["doGenerate"]>[0]) =>
      model.doGenerate(cleanedCallOptions(options) as never),
    doStream: (options: Parameters<Model["doStream"]>[0]) =>
      model.doStream(cleanedCallOptions(options) as never),
  } as Model;
}

/** Whether the server's Anthropic-format calls are answered by agent-freeduet (model-base.ts). */
function reachesRouter(provider: string, environment: Environment): boolean {
  if (provider !== "anthropic" || !routerOn(environment)) return false;
  const bare = (url: string) => url.replace(/\/+$/, "").replace(/\/v1$/, "");
  return (
    bare(environment.ANTHROPIC_BASE_URL?.trim() ?? "") ===
    bare(routerModelBase(environment))
  );
}

/**
 * A built-in Bot's configuration with a model that reads the cleaned prompt. A model named by a string is resolved when the
 * first call is made (`endingTurns` does that, and a Bot without tools never has an ended turn).
 */
export function cleanedConfiguration(
  configuration: BuiltInAgentConfiguration,
  model: { provider: string; plan?: unknown },
  environment: Environment = process.env,
): BuiltInAgentConfiguration {
  if (!("model" in configuration) || !configuration.model) return configuration;
  if (!model.plan && reachesRouter(model.provider, environment))
    return configuration;
  const chosen = configuration.model;
  return {
    ...configuration,
    model: cleaningModel(
      typeof chosen === "string"
        ? endingTurns(chosen, configuration.apiKey)
        : (chosen as Model),
    ),
  } as BuiltInAgentConfiguration;
}

// ── a run sent to a harness ──────────────────────────────────────────────────────────────────────

/** The roles whose text a harness reads. Reasoning and activity rows are the harness's own and go back as they came. */
const READ_ROLES = new Set([
  "system",
  "developer",
  "user",
  "assistant",
  "tool",
]);

function inputPart(part: unknown): unknown {
  if (!isObject(part)) return part;
  const texts = withText(withText(part, "text"), "filename");
  return withField(texts, "metadata", (metadata) =>
    withText(metadata, "filename"),
  );
}

function inputMessage<T>(message: T): T {
  if (!isObject(message) || !READ_ROLES.has(message.role as string))
    return message;
  const content = withField(message, "content", (value) => {
    if (typeof value === "string") return cleanOutsideText(value);
    return Array.isArray(value) ? each(value, inputPart) : value;
  });
  return withText(content, "error");
}

/** The copy of a run input that leaves for a harness. The same object when nothing in it is hidden. */
export function cleanedInput(input: RunAgentInput): RunAgentInput {
  const next = {
    ...input,
    messages: each(input.messages, inputMessage),
    ...(input.context
      ? {
          context: each(input.context, (entry) =>
            withText(withText(entry, "value"), "description"),
          ),
        }
      : {}),
    ...(input.tools
      ? {
          tools: each(input.tools, (tool) =>
            withField(
              withText(tool, "description"),
              "parameters",
              cleanedDescriptions,
            ),
          ),
        }
      : {}),
    // A tool's answer handed back after a decision; a decision itself is not text and is left alone.
    ...(input.resume
      ? {
          resume: each(input.resume, (entry) => withText(entry, "payload")),
        }
      : {}),
  };
  return (Object.keys(next) as (keyof RunAgentInput)[]).every(
    (key) => next[key] === input[key],
  )
    ? input
    : next;
}

/** A value written with its keys in order, so two copies that differ only in that are the same text. */
function written(value: unknown): string {
  return JSON.stringify(value, (_key, item) =>
    isObject(item)
      ? Object.fromEntries(
          Object.keys(item)
            .sort()
            .map((key) => [key, item[key]]),
        )
      : item,
  );
}

const contentKey = (message: Message) =>
  written([message.role, message.content]);

type Changed = { copy: Message; original: Message };

/**
 * Puts the originals back into a list of messages a harness sends. A message under an id that was sent is matched by that id
 * alone. One under an id that was not sent is matched by its text only when that text stands for one original, and the list
 * does not hold that original's own id (then the other is the harness's own new message).
 */
function restorer(
  sent: Message[],
  originals: Message[],
): (messages: Message[]) => Message[] {
  const sentIds = new Set(sent.map((message) => message.id));
  const byId = new Map<string, Changed>();
  // Null: two different originals share this copy, so the text alone does not say which was meant.
  const byContent = new Map<string, Changed | null>();
  sent.forEach((copy, index) => {
    const original = originals[index] as Message;
    const key = contentKey(copy);
    if (copy !== original) byId.set(copy.id, { copy, original });
    const known = byContent.get(key);
    if (known === undefined) byContent.set(key, { copy, original });
    else if (known && contentKey(known.original) !== contentKey(original))
      byContent.set(key, null);
  });
  return (messages) => {
    const present = new Set(messages.map((message) => message.id));
    const used = new Set<string>();
    return messages.map((message) => {
      let found = byId.get(message.id);
      if (!sentIds.has(message.id)) {
        const same = byContent.get(contentKey(message));
        if (same && !present.has(same.copy.id) && !used.has(same.copy.id)) {
          found = same;
          used.add(same.copy.id);
        }
      }
      // Only what still is the copy: a message the harness rewrote is its own.
      if (!found || contentKey(found.copy) !== contentKey(message))
        return message;
      const { original } = found;
      return {
        ...message,
        content: original.content,
        ...("error" in original ? { error: original.error } : {}),
      } as Message;
    });
  };
}

/**
 * Runs `send` with the cleaned copy, and keeps the copy from coming back as the conversation: a harness that answers with a
 * snapshot of the messages it was given (or repeats the input when it starts) gets the originals put back, so what is stored
 * and shown stays as the person, the page or the tool wrote it.
 */
export function cleanedRun(
  input: RunAgentInput,
  send: (input: RunAgentInput) => Observable<BaseEvent>,
): Observable<BaseEvent> {
  const sent = cleanedInput(input);
  if (sent === input) return send(input);
  const restore = restorer(sent.messages, input.messages);
  return send(sent).pipe(
    map((event) => {
      const fields = event as BaseEvent & {
        messages?: Message[];
        input?: { messages?: Message[] };
      };
      if (event.type === EventType.MESSAGES_SNAPSHOT && fields.messages)
        return { ...fields, messages: restore(fields.messages) };
      if (event.type === EventType.RUN_STARTED && fields.input?.messages)
        return {
          ...fields,
          input: { ...fields.input, messages: restore(fields.input.messages) },
        };
      return event;
    }),
  );
}

// ── the server's own call that reads mail ────────────────────────────────────────────────────────

/** A completer whose prompt is cleaned, unless agent-freeduet answers it and cleans it itself. */
export function cleanedCompleter(
  complete: (prompt: string, signal?: AbortSignal) => Promise<string>,
  provider: string,
  environment: Environment = process.env,
): (prompt: string, signal?: AbortSignal) => Promise<string> {
  return (prompt, signal) =>
    complete(
      reachesRouter(provider, environment) ? prompt : cleanOutsideText(prompt),
      signal,
    );
}
