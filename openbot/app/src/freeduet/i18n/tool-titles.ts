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
  remember_personal_fact: {
    running: "tool.own.remember_personal_fact.running",
    done: "tool.own.remember_personal_fact.done",
  },
};
