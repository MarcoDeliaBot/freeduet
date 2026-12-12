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
