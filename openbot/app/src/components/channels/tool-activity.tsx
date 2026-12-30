import { CopilotKitContext } from "@copilotkit/react-core/v2/context";
import {
  readConnectPrompt,
  SHOW_APP_ACCESS_TOOL,
} from "@openbot/shared/connect-prompt";
import { researchRoleOfTool } from "@openbot/shared/research";
import { useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { PendingApprovals } from "@/components/approvals/inline-approval";
import { DuetIcon, type DuetIconName } from "@/components/duet/icons";
import { RoutineCreatedCard } from "@/components/routines/routine-chat-card";
import { ProposedLearnedSkill } from "@/components/skills/proposed-learned-skill";
import type { MessageId } from "@/freeduet/i18n/catalogs";
import {
  englishT,
  type T,
  useAppLanguage,
  useT,
} from "@/freeduet/i18n/provider";
import { freeduetToolTitle } from "@/freeduet/i18n/tool-titles";
import { formatNumber } from "@/freeduet/i18n/translate";
import { markdownComponents } from "@/lib/markdown";
import {
  humanise,
  ownToolLabel,
  personToolLabel,
  readToolName,
} from "@/lib/plugins/tool-name";
import {
  asText,
  forDisplay,
  REFUSAL_MARKER,
  toolResultDeclined,
  toolResultFailed,
} from "@/lib/plugins/tool-result";
import { readTeamBotConsent } from "@/lib/team-bots";
import { browserStepDetails, isBrowserStep } from "./browser-activity";
import type { VisibleChatItem } from "./chat-messages";
import { ToolLine } from "./tool-line";
import { Markdown } from "@/freeduet/safe-markdown";

type ToolItem = Extract<VisibleChatItem, { kind: "tool" }>;

/**
 * The app's words and numbers for the functions below (D181). The component passes the person's;
 * a plain call, such as a test's, reads English.
 */
type Words = { t: T; number: (value: number) => string };
const ENGLISH: Words = {
  t: englishT,
  number: (value) => formatNumber(value, "en"),
};

/** A count in words: the plural form picked by `count`, and the number written in the app's language. */
function counted(words: Words, id: MessageId, count: number): string {
  return words.t(id, { count, amount: words.number(count) });
}

/** Adjacent things a Bot did, drawn as one line that opens to each of them. */
export type ToolGroup = {
  kind: "tools";
  id: string;
  steps: ToolItem[];
};
export type TranscriptItem = VisibleChatItem | ToolGroup;

/**
 * Fold adjacent tool calls into one row, so a reply that searched, read two pages and checked Drive
 * reads as one thing the Bot did rather than four lines before the answer.
 *
 * Only calls drawn as a plain line are folded: browser steps, connector (MCP) tools, and any other
 * tool the app has no component for, such as an external agent's `run_command`. A tool the app draws
 * itself, a chart or a request for help, stays where it is, and so does a refusal that asks the
 * person to connect their own account, because a question for the person must never sit behind a
 * disclosure. A single call on its own keeps its own line; one browser step is still a group, as it
 * always was, so the row does not change shape when the second step arrives.
 *
 * `isDrawn` says which tools the app draws itself; the transcript reads it from `useDrawnTool`.
 *
 * The group takes its first step's id, so the row keeps its identity while later steps stream in.
 */
export function groupToolSteps(
  items: readonly VisibleChatItem[],
  isDrawn: (name: string) => boolean,
): TranscriptItem[] {
  const grouped: TranscriptItem[] = [];
  let run: ToolItem[] = [];
  const close = () => {
    const [first] = run;
    if (!first) return;
    if (run.length === 1 && !isBrowserStep(first)) grouped.push(first);
    else grouped.push({ kind: "tools", id: first.id, steps: run });
    run = [];
  };
  for (const item of items) {
    if (item.kind === "tool" && foldable(item, isDrawn)) {
      run.push(item);
      continue;
    }
    close();
    grouped.push(item);
  }
  close();
  return grouped;
}

function foldable(item: ToolItem, isDrawn: (name: string) => boolean): boolean {
  if (isBrowserStep(item)) return true;
  const name = item.toolCall.function.name;
  if (!name.startsWith("mcp__") && isDrawn(name)) return false;
  /*
   * The app-access card is drawn from a server tool's answer, so no renderer registers it and the
   * registry cannot say so. Never folded — not even while its answer is still on the way, or the
   * card would land inside a group and then jump out of it.
   */
  if (name === SHOW_APP_ACCESS_TOOL) return false;
  return !asksThePerson(item.result);
}

const NOTHING_DRAWN: readonly { name: string }[] = [];

/**
 * Whether the app draws a tool itself, read from CopilotKit's own renderer registry.
 *
 * Read from the registry rather than kept as a list here, because every `useRenderTool` and
 * `useFrontendTool` already registers its name there, and a list would fall behind the first tool
 * added without it. Taken from the context directly, not through `useCopilotKit`, because that
 * throws outside a provider and the transcript is drawn without one in places. With no provider
 * nothing is drawn. A `*` renderer draws every tool it is asked about, so nothing outside MCP folds.
 */
export function useDrawnTool(): (name: string) => boolean {
  const copilotkit = useContext(CopilotKitContext)?.copilotkit;
  const subscribe = useCallback(
    (onChange: () => void) =>
      copilotkit
        ? copilotkit.subscribe({ onRenderToolCallsChanged: onChange })
            .unsubscribe
        : () => {},
    [copilotkit],
  );
  const renderers = useSyncExternalStore(
    subscribe,
    () => copilotkit?.renderToolCalls ?? NOTHING_DRAWN,
  );
  return useMemo(() => {
    const names = new Set(renderers.map((renderer) => renderer.name));
    return names.has("*") ? () => true : (name) => names.has(name);
  }, [renderers]);
}

/**
 * Whether this refusal is a question for the person rather than a line about what a Bot did.
 *
 * Both of these draw a card with something to press — a Team Bot asking to act as them, and an app
 * they cannot use yet (not connected, lost at the vendor, or a team account nobody connected) — and neither may sit behind a disclosure for the same reason: a question
 * nobody can see is a conversation that has stopped without saying so.
 */
function asksThePerson(result: string | undefined): boolean {
  if (result === undefined) return false;
  const answer = asText(result);
  if (!answer.startsWith(REFUSAL_MARKER)) return false;
  const body = answer.slice(REFUSAL_MARKER.length).trim();
  return readTeamBotConsent(body) !== null || readConnectPrompt(body) !== null;
}

type StepKind = "search" | "fetch" | "browser" | "connector" | "tool";

export type StepDetails = {
  id: string;
  kind: StepKind;
  label: string;
  /** What it was done to: a query, a page, a connector. Muted beside the label. */
  detail?: string;
  href?: string;
  pending: boolean;
  failed: boolean;
  refused: boolean;
  reason?: string;
  /** Pages a browser step opened, or a fetch read; zero for anything else. */
  pages: number;
  /** The connector a connector step reached, said the way a person would. */
  connector?: string;
  /** What it did to the person's own things, done: "Searched your email". Named in a summary. */
  person?: string;
  /** What it is, while it waits on the person's answer: "Waiting for your OK to send your email". */
  waiting?: string;
  inputs: [string, string][];
  output?: string;
};

function objectOf(value: string | undefined): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(value ?? "");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (Array.isArray(value)) {
      const found = value.find(
        (entry): entry is string => typeof entry === "string" && !!entry.trim(),
      );
      if (found) return found.trim();
    }
  }
  return undefined;
}

function urlsOf(args: Record<string, unknown>): string[] {
  const urls = Array.isArray(args.urls) ? args.urls : [args.url];
  return urls.filter(
    (url): url is string => typeof url === "string" && !!url.trim(),
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** "google-drive" as "Google Drive". */
function connectorName(key: string): string {
  return key
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(" ");
}

/** A value from a tool's arguments, short enough for one line. */
function inputValue(value: unknown): string {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 200 ? `${text.slice(0, 199)}…` : text;
}

export function stepDetails(step: ToolItem): StepDetails {
  return stepDetailsIn(ENGLISH, step);
}

/** One step, named in the person's language (D181); `stepDetails` is this in English. */
export function stepDetailsIn(words: Words, step: ToolItem): StepDetails {
  const args = objectOf(step.toolCall.function.arguments);
  const inputs = Object.entries(args).map(
    ([key, value]) => [key, inputValue(value)] as [string, string],
  );
  if (isBrowserStep(step)) {
    const browser = browserStepDetails(step);
    return {
      id: step.id,
      kind: "browser",
      label: browser.label ?? words.t("chat.usedBrowser"),
      ...(browser.title ? { detail: browser.title } : {}),
      ...(browser.href ? { href: browser.href } : {}),
      pending: browser.pending,
      failed: browser.failed,
      refused: false,
      ...(browser.reason ? { reason: browser.reason } : {}),
      pages: browser.visited ? 1 : 0,
      inputs,
    };
  }

  const name = step.toolCall.function.name;
  const answer = step.result === undefined ? undefined : asText(step.result);
  // The person declining on the card is not a result either: nothing was done.
  const refused =
    (answer?.startsWith(REFUSAL_MARKER) ?? false) ||
    toolResultDeclined(step.result);
  // Only a marked refusal carries its reason after the marker. A declined call has no marker, and
  // cutting its wording by the marker's length would draw a clipped sentence, or the JSON, as output.
  const body = answer?.startsWith(REFUSAL_MARKER)
    ? answer.slice(REFUSAL_MARKER.length).trim()
    : refused
      ? undefined
      : answer;
  // This deployment's own tools answer the model, not the person; see `ServerToolLine`.
  const own = ownToolLabel(name) !== null;
  const outcome = {
    id: step.id,
    pending: step.result === undefined,
    failed: !refused && toolResultFailed(step.result),
    refused,
    inputs,
    ...(body && !own ? { output: body } : {}),
  };
  // Not a connector: one of this deployment's own tools, or one an external agent runs itself.
  // Named in words, never as an identifier.
  if (!name.startsWith("mcp__"))
    return {
      ...outcome,
      kind: "tool",
      label:
        (outcome.failed || outcome.refused
          ? null
          : ownToolLabel(name, outcome.pending, null, words.t)) ??
        freeduetToolTitle(name, words.t) ??
        humanise(name),
      ...personOf(name, outcome, words.t),
      pages: 0,
    };

  const [, server = "", ...rest] = name.split("__");
  const role = researchRoleOfTool(server, rest.join("__"));
  // Running, a line says what is happening now ("Searching your email"); done, what happened.
  // A refused or failed step is named plainly ("Send your email"), never as though it happened.
  const { label, detail } = readToolName(
    name,
    outcome.failed || outcome.refused ? "plain" : outcome.pending,
    null,
    words.t,
  );
  const urls = role === "fetch" ? urlsOf(args) : [];
  const base = { ...outcome, label };
  if (role === "search") {
    const query = firstString(
      args.query,
      args.objective,
      args.search_queries,
      args.queries,
    );
    return {
      ...base,
      kind: "search",
      ...(query ? { detail: query } : {}),
      pages: 0,
    };
  }
  if (role === "fetch") {
    const [first, ...more] = urls;
    const href = first && /^https?:\/\//.test(first) ? first : undefined;
    return {
      ...base,
      kind: "fetch",
      ...(first
        ? {
            detail: more.length
              ? words.t("chat.hostAndMore", {
                  host: hostOf(first),
                  amount: words.number(more.length),
                })
              : hostOf(first),
          }
        : {}),
      ...(href && !more.length ? { href } : {}),
      pages: Math.max(urls.length, 1),
    };
  }
  return {
    ...base,
    kind: "connector",
    ...(detail ? { detail } : {}),
    ...personOf(name, outcome, words.t),
    pages: 0,
    connector: connectorName(server),
  };
}

/**
 * What a step did to the person's own things, for a summary to name, and only what is true of it:
 * "Searched your email" once it finished, "Waiting for your OK to send your email" while a send
 * waits on its card, and nothing for a step that was refused or failed, which the line counts as an
 * issue instead.
 */
function personOf(
  name: string,
  outcome: { pending: boolean; failed: boolean; refused: boolean },
  t?: T,
): { person?: string; waiting?: string } {
  if (outcome.failed || outcome.refused) return {};
  const waiting = personToolLabel(name, "waiting", null, t);
  if (outcome.pending) return waiting ? { person: waiting, waiting } : {};
  const person = personToolLabel(name, "done", null, t);
  return person ? { person } : {};
}

function joinPhrases(phrases: string[], t: T): string {
  if (phrases.length <= 1) return phrases[0] ?? "";
  return t("chat.andJoin", {
    head: phrases.slice(0, -1).join(", "),
    last: phrases.at(-1) ?? "",
  });
}

/**
 * What a group of steps did, as one phrase: "Searched the web and read 2 pages".
 *
 * Counted by kind rather than listed, because the list is what the line opens to. Research is
 * never attributed to a provider; a connector is named, because which system was reached is the
 * person's own fact.
 */
export function summarise(
  steps: readonly StepDetails[],
  words: Words = ENGLISH,
): string {
  const { t } = words;
  /*
   * Only what happened. A step that was refused or failed is counted as an issue beside the line,
   * and one that never finished is not called done; a send waiting on its card is named by its
   * waiting phrase (`person`).
   */
  const finished = steps.filter(
    (step) => !step.failed && !step.refused && (!step.pending || step.person),
  );
  const of = (kind: StepKind) => finished.filter((step) => step.kind === kind);
  const phrases: string[] = [];
  if (of("search").length) phrases.push(t("chat.searchedWeb"));
  const read = of("fetch").reduce((sum, step) => sum + step.pages, 0);
  if (read) phrases.push(counted(words, "chat.readPages", read));
  const browser = of("browser");
  const browsed = browser.reduce((sum, step) => sum + step.pages, 0);
  if (browsed) phrases.push(counted(words, "chat.browsedPages", browsed));
  else if (browser.length) phrases.push(t("chat.usedBrowserPhrase"));
  // What happened to the person's own things, in their words: "searched your email".
  for (const person of new Set(
    finished.flatMap((step) => (step.person ? [step.person] : [])),
  ))
    phrases.push(person.charAt(0).toLowerCase() + person.slice(1));
  const connectors = [
    ...new Set(
      of("connector")
        .filter((step) => !step.person)
        .map((step) => step.connector ?? ""),
    ),
  ].filter(Boolean);
  const [onlyConnector] = connectors;
  if (connectors.length === 1 && onlyConnector)
    phrases.push(t("chat.usedNamed", { name: onlyConnector }));
  else if (connectors.length > 1)
    phrases.push(counted(words, "chat.usedConnectors", connectors.length));
  const tools = of("tool").filter((step) => !step.person).length;
  if (tools) phrases.push(counted(words, "chat.usedTools", tools));
  // Nothing finished: the first step, named plainly, with its issue beside it.
  if (phrases.length === 0) return steps[0]?.label ?? "";
  const sentence = joinPhrases(phrases, t);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

const KIND_ICONS: Record<StepKind, DuetIconName> = {
  search: "search",
  fetch: "file",
  browser: "globe",
  connector: "plug",
  tool: "wrench",
};

function StepIcon({ kind }: { kind: StepKind }) {
  return <DuetIcon className="shrink-0" name={KIND_ICONS[kind]} size={16} />;
}

/**
 * One small icon per kind of step, overlapped, in the order they first happened.
 *
 * The first is drawn on top. Drawn the other way, each circle's ring cuts into the icon before it,
 * and a magnifying glass with its handle cut off reads as the letter C.
 */
function IconStack({ kinds }: { kinds: StepKind[] }) {
  return (
    <span aria-hidden className="flex items-center">
      {kinds.map((kind, index) => (
        <span
          key={kind}
          style={{ zIndex: kinds.length - index }}
          className={`relative flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground ring-2 ring-background ${
            index > 0 ? "-ml-1.5" : ""
          }`}
        >
          <StepIcon kind={kind} />
        </span>
      ))}
    </span>
  );
}

function StepStatus({ step, active }: { step: StepDetails; active: boolean }) {
  const t = useT();
  if (step.pending)
    return (
      <span className="shrink-0 text-muted-foreground">
        {active
          ? t("chat.inProgress")
          : step.waiting
            ? t("chat.waitingForYou")
            : t("chat.notCompleted")}
      </span>
    );
  if (step.refused)
    return (
      <span className="shrink-0 text-destructive">{t("chat.blocked")}</span>
    );
  if (step.failed)
    return (
      <span className="shrink-0 text-amber-600 dark:text-amber-500">
        {t("chat.didntWork")}
      </span>
    );
  return null;
}

function StepRow({ step, active }: { step: StepDetails; active: boolean }) {
  const t = useT();
  const line = (
    <span className="flex min-w-0 items-center gap-2">
      <StepIcon kind={step.kind} />
      {/* A send stopped on its card is waiting for the person, not sending. */}
      <span className="min-w-0 truncate">
        {step.pending && !active && step.waiting ? step.waiting : step.label}
      </span>
      {step.href ? (
        <a
          href={step.href}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate text-muted-foreground underline decoration-muted-foreground/40 underline-offset-2 hover:decoration-current"
        >
          {step.detail ?? step.href}
        </a>
      ) : step.detail ? (
        <span className="truncate text-muted-foreground">{step.detail}</span>
      ) : null}
      <StepStatus step={step} active={active} />
    </span>
  );
  const reason =
    step.failed && step.kind === "browser" ? (
      <p className="mt-0.5 pl-6 text-destructive">
        {step.reason ?? t("chat.couldntFinishStep")}
      </p>
    ) : null;
  // A browser step says everything it has in its line. Anything else opens to what it was given
  // and what came back, which no other place in the transcript shows.
  if (step.kind === "browser" || (!step.inputs.length && !step.output))
    return (
      <li className="min-w-0">
        {line}
        {reason}
      </li>
    );
  return (
    <li className="min-w-0">
      <details className="tool-line min-w-0">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5">
          <span
            aria-hidden
            className="tool-line-chevron shrink-0 text-xs text-muted-foreground transition-transform"
          >
            ▸
          </span>
          {line}
        </summary>
        <div className="mt-1.5 space-y-2 pl-5">
          {step.inputs.length ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
              {step.inputs.map(([key, value]) => (
                <div className="contents" key={key}>
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="min-w-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {step.output ? (
            <div className="max-h-60 overflow-auto border-l pl-3 [&_h1]:text-sm [&_h2]:text-xs [&_h3]:text-xs [&_h4]:text-xs [&_h1]:font-medium [&_h2]:font-medium [&_h3]:font-medium">
              <Markdown components={markdownComponents}>
                {forDisplay(step.output)}
              </Markdown>
            </div>
          ) : null}
        </div>
      </details>
    </li>
  );
}

export function ToolActivity({
  group,
  active,
}: {
  group: ToolGroup;
  /** This is the newest row of a turn still in flight, so a step without a result is running. */
  active: boolean;
}) {
  const app = useAppLanguage();
  const words: Words = { t: app.t, number: app.number };
  const steps = group.steps.map((step) => stepDetailsIn(words, step));
  const running = active && steps.some((step) => step.pending);
  const current = steps.find((step) => step.pending);
  const issues = steps.filter((step) => step.failed || step.refused).length;
  const kinds = [...new Set(steps.map((step) => step.kind))];
  // The folded line draws its own steps, so a waiting approval gets its card beside it, not inside.
  return (
    <>
      <ToolLine
        icon={<IconStack kinds={kinds} />}
        label={
          running && current ? `${current.label}…` : summarise(steps, words)
        }
        detail={issues ? counted(words, "chat.issues", issues) : undefined}
        running={running}
      >
        <ol className="space-y-2 py-1">
          {steps.map((step) => (
            <StepRow key={step.id} step={step} active={active} />
          ))}
        </ol>
      </ToolLine>
      <PendingApprovals
        toolCallIds={group.steps.map((step) => step.toolCall.id)}
      />
      {group.steps.map((step) => (
        <RoutineCreatedCard
          key={step.id}
          name={step.toolCall.function.name}
          result={step.result}
        />
      ))}
      {group.steps.map((step) => (
        <ProposedLearnedSkill
          key={step.id}
          name={step.toolCall.function.name}
          result={step.result}
        />
      ))}
    </>
  );
}
