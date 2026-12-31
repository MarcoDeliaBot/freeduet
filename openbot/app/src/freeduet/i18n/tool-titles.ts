import type { MessageId } from "./catalogs";
import type { T } from "./provider";

/**
 * The step titles of the tools FreeDuet defines itself (D337): the line a person reads above a
 * member's tool call. The names are the server's (`server/src/freeduet/dax-tools.ts`); the app cannot
 * import them, so they are written here, and a rename there must change this table too.
 *
 * Only Dax's three tools are listed. The other tools of this deployment have their words in
 * `lib/plugins/tool-name.ts` (`OWN_TOOLS`), which are English and are not translated here.
 */
export const FREEDUET_TOOL_TITLE: Readonly<Record<string, MessageId>> = {
  market_snapshot: "tool.title.market_snapshot",
  paper_order: "tool.title.paper_order",
  paper_portfolio: "tool.title.paper_portfolio",
};

/**
 * The title of one of those tools in the person's language, or null for any other name, which keeps
 * its own English words (`humanise`).
 */
export function freeduetToolTitle(name: string, t: T): string | null {
  if (!Object.hasOwn(FREEDUET_TOOL_TITLE, name)) return null;
  return t(FREEDUET_TOOL_TITLE[name] as MessageId);
}

/**
 * The running and finished words of the own tools (`OWN_TOOLS` in `lib/plugins/tool-name.ts`, D337):
 * the step line and the pill read them through `ownToolLabel` when they are given the app's translator.
 * Keys are the tools' names as the server offers them (`show_app_access` is `SHOW_APP_ACCESS_TOOL`).
 */
export const OWN_TOOL_TITLE: Readonly<
  Record<string, { running: MessageId; done: MessageId }>
> = {
  show_app_access: {
    running: "tool.own.show_app_access.running",
    done: "tool.own.show_app_access.done",
  },
  morning_brief: {
    running: "tool.own.morning_brief.running",
    done: "tool.own.morning_brief.done",
  },
  add_tasks: {
    running: "tool.own.add_tasks.running",
    done: "tool.own.add_tasks.done",
  },
  make_page: {
    running: "tool.own.make_page.running",
    done: "tool.own.make_page.done",
  },
  offer_task: {
    running: "tool.own.offer_task.running",
    done: "tool.own.offer_task.done",
  },
  start_task: {
    running: "tool.own.start_task.running",
    done: "tool.own.start_task.done",
  },
  recall_personal_memory: {
    running: "tool.own.recall_personal_memory.running",
    done: "tool.own.recall_personal_memory.done",
  },
  engines_overview: {
    running: "tool.own.engines_overview.running",
    done: "tool.own.engines_overview.done",
  },
  sort_notes: {
    running: "tool.own.sort_notes.running",
    done: "tool.own.sort_notes.done",
  },
  propose_skill: {
    running: "tool.own.propose_skill.running",
    done: "tool.own.propose_skill.done",
  },
  remember_personal_fact: {
    running: "tool.own.remember_personal_fact.running",
    done: "tool.own.remember_personal_fact.done",
  },
};

/**
 * The words of the person's own mail and calendar (`PERSONAL_TOOLS` in `lib/plugins/tool-name.ts`), in
 * the app's language. Keyed by the tool's name without its server, as `PERSONAL_TOOLS` is. The two send
 * tools share one set of words, because to the person they are the same act.
 */
export const PERSONAL_TOOL_TITLE: Readonly<
  Record<
    string,
    {
      running: MessageId;
      done: MessageId;
      plain: MessageId;
      waiting?: MessageId;
    }
  >
> = {
  gmail_search_messages: {
    running: "tool.personal.searchEmail.running",
    done: "tool.personal.searchEmail.done",
    plain: "tool.personal.searchEmail.plain",
  },
  gmail_read_message: {
    running: "tool.personal.readEmail.running",
    done: "tool.personal.readEmail.done",
    plain: "tool.personal.readEmail.plain",
  },
  calendar_list_events: {
    running: "tool.personal.calendar.running",
    done: "tool.personal.calendar.done",
    plain: "tool.personal.calendar.plain",
  },
  gmail_send_reply: {
    running: "tool.personal.sendEmail.running",
    done: "tool.personal.sendEmail.done",
    plain: "tool.personal.sendEmail.plain",
    waiting: "tool.personal.sendEmail.waiting",
  },
  gmail_send_message: {
    running: "tool.personal.sendEmail.running",
    done: "tool.personal.sendEmail.done",
    plain: "tool.personal.sendEmail.plain",
    waiting: "tool.personal.sendEmail.waiting",
  },
};

/**
 * The pill's phrases (`STEP_PHRASES` in `lib/plugins/tool-name.ts`) in the app's language. They are the
 * `chat.step.*` words the header already draws; keyed by the name `STEP_PHRASES` gives each phrase.
 */
export const STEP_PHRASE_TITLE: Readonly<
  Record<
    | "thinking"
    | "searchEmail"
    | "readEmail"
    | "calendar"
    | "searchWeb"
    | "readWeb"
    | "browser"
    | "sendEmail"
    | "startTask"
    | "memory"
    | "working",
    MessageId
  >
> = {
  thinking: "chat.step.thinking",
  searchEmail: "chat.step.searchEmail",
  readEmail: "chat.step.readEmail",
  calendar: "chat.step.calendar",
  searchWeb: "chat.step.searchWeb",
  readWeb: "chat.step.readWeb",
  browser: "chat.step.browser",
  sendEmail: "chat.step.sendEmail",
  startTask: "chat.step.startTask",
  memory: "chat.step.memory",
  working: "chat.step.working",
};
