/**
 * The check of one workspace HTML page, at computer and phone width (docs/M1_PLAN.md, D419 and D420).
 *
 * The computer's renderer (D416) does the rendering, in a browser of its own with no network. Two users:
 *
 * - `check_page`, a tool of Ada and Kai: the report as TEXT, no pictures (members do not see their
 *   computer's pictures).
 * - `offer_file` (`member-files.ts`): the server runs the same check itself and puts COUNTS in the
 *   tool's result, which the file card draws. No model writes that line. It never blocks the offer.
 *
 * BOTH GO THROUGH `gateway.renderPage`, so both are judged and audited as a download of the file. And
 * both run OUTSIDE the tool call's approval continuation: a rule that asks before a download then
 * refuses the check, as it refuses the person's render from the app, instead of raising a card under
 * the name of another tool (an answer the person gave to that call could be taken as the answer to
 * this one).
 *
 * WHAT COMES FROM THE PAGE IS DATA. Every string of a report was written by a page a model made, so the
 * text a member reads is wrapped as untrusted, and the card gets numbers only.
 */
import type { OfferedCheck } from "@openbot/shared/member-file";
import { markLine } from "@openbot/shared/page-mark";
import type {
  PageRenderResult,
  RenderSize,
  RenderSizeReport,
} from "@openbot/shared/page-render";
import { withoutApprovalContext } from "@openbot/toolkit/continuation";
import type { GrantedTool } from "@openbot/toolkit/granted-tool";
import { z } from "zod";
import type { AuditInitiator } from "../audit";
import {
  type ActionActor,
  ActionRefusedError,
  type ComputerGateway,
  ComputerUnavailableError,
  WorkspaceNotFoundError,
  WorkspaceRefusedError,
  WorkspaceRequestError,
  WorkspaceTooLargeError,
} from "../computer/gateway";
import { REFUSAL_MARKER } from "../plugins/tools";
import { markUntrusted } from "../untrusted-content";
import { type Dependencies, personWhoMayUse } from "./member-files";

export const CHECK_PAGE_TOOL = "check_page";

/** Ada and Kai. */
const CHECK_PAGE_MEMBERS = new Set(["webdev", "gamedev"]);

/** The tool's own wait. The computer gives up after 35 s and the server's call after 45 s. */
const TOOL_TIMEOUT_MS = 45_000;

/** How much later than the transport's own limit the caller gives up by itself. */
const BACKSTOP_MS = 500;

/*
 * The renderer bounds its report, but the report comes from the computer: the server bounds what a
 * member reads again, so a computer that was tampered with cannot fill its context.
 */
const LIST_MAX = 20;
const ITEM_MAX = 300;
export const REPORT_MAX = 16_000;
const SIZE_MAX = REPORT_MAX / 2;

/** The files the renderer takes, by name. */
export const isHtmlPath = (path: string) => /\.html?$/i.test(path);

/**
 * One render, bounded. The limit goes to the transport, which records a computer that did not answer as a
 * failed action: aborting a signal of our own would be written on the trail as a person pressing Stop. The
 * timer here is only for a gateway that does not come back. Throws what the gateway throws, or a timeout.
 */
export async function renderPageNow(
  gateway: Pick<ComputerGateway, "renderPage">,
  botId: string,
  actor: ActionActor,
  path: string,
  timeoutMs: number,
): Promise<PageRenderResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new ComputerUnavailableError("The check took too long.")),
      timeoutMs + BACKSTOP_MS,
    );
  });
  try {
    return await Promise.race([
      withoutApprovalContext(() =>
        gateway.renderPage(botId, actor, { path }, undefined, timeoutMs),
      ),
      late,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Both widths were checked. Anything less is "not checked", never "no errors". */
const complete = (result: PageRenderResult) =>
  Array.isArray(result?.sizes) &&
  ["computer", "phone"].every((size) =>
    result.sizes.some((report) => report.size === size && report.checked),
  );

const distinct = (
  sizes: RenderSizeReport[],
  of: (report: RenderSizeReport) => string[],
) => new Set(sizes.flatMap(of)).size;

/**
 * The counts of a report. The same finding at both widths counts once. Errors: script errors, console
 * errors, broken pictures. Points: requests the page tried (the preview loads nothing), sideways
 * scroll, controls with no name, small touch targets, no viewport tag.
 */
export function summariseCheck(result: PageRenderResult): OfferedCheck {
  if (!complete(result)) return { status: "not_checked" };
  const { sizes } = result;
  return {
    status: "checked",
    errors:
      distinct(sizes, (r) => r.pageErrors) +
      distinct(sizes, (r) => r.consoleErrors) +
      distinct(sizes, (r) => r.brokenPictures),
    points:
      distinct(sizes, (r) =>
        r.requests.map((item) => `${item.kind} ${item.url}`),
      ) +
      sizes.filter((r) => r.horizontalScroll).length +
      distinct(sizes, (r) => r.unlabelledControls) +
      distinct(sizes, (r) => r.smallTouchTargets.map((item) => item.element)) +
      (sizes.some((r) => r.missingViewport) ? 1 : 0),
  };
}

const NOT_COVERED =
  "Not covered: a real phone, Safari or Firefox, anything on a server, and any use of the page: it was only loaded.";

function sizeText(size: RenderSize, report: RenderSizeReport): string {
  // The frame's numbers are the server's own: nothing in the heading comes from the computer.
  const head = `[${size} ${size === "phone" ? "390x844" : "1280x800"}]`;
  // One line each, with no control, format or other invisible character (`page-mark.ts`).
  const clean = (value: unknown) => markLine(String(value), ITEM_MAX);
  if (!report.checked) {
    return `${head} NOT CHECKED: ${clean(report.problem ?? "no reason given")}`;
  }
  const lines = [head];
  let cut = report.truncated;
  const list = (title: string, items: string[]) => {
    if (items.length > LIST_MAX) cut = true;
    lines.push(
      items.length === 0
        ? `${title}: none`
        : `${title}:\n${items
            .slice(0, LIST_MAX)
            .map((item) => `- ${clean(item)}`)
            .join("\n")}`,
    );
  };
  list("page errors", report.pageErrors);
  list("console errors", report.consoleErrors);
  list(
    "requests the page tried (all blocked)",
    report.requests.map((item) => `${item.kind}: ${item.url}`),
  );
  lines.push(`horizontal scroll: ${report.horizontalScroll ? "YES" : "no"}`);
  list("broken pictures", report.brokenPictures);
  list("controls with no name", report.unlabelledControls);
  if (size === "phone") {
    list(
      "touch targets under 44 pixels",
      report.smallTouchTargets.map(
        (item) => `${item.element} (${item.width}x${item.height})`,
      ),
    );
  }
  if (cut) lines.push("Some lists were cut: there may be more.");
  if (report.problem) lines.push(clean(report.problem));
  return lines.join("\n");
}

/** What `check_page` answers: the findings of each width, as untrusted text. No pictures. */
export function checkReportText(result: PageRenderResult): string {
  const summary = summariseCheck(result);
  const headline =
    summary.status === "checked"
      ? `Checked at computer and phone width: ${summary.errors} errors, ${summary.points} other findings.`
      : "The page was NOT fully checked: say so, and do not say it has no errors.";
  const missing = result.sizes.some((r) => r.checked && r.missingViewport)
    ? '\nNo viewport tag: a real phone shows this page zoomed out. Add <meta name="viewport" content="width=device-width, initial-scale=1">.'
    : "";
  // Each width has its own half of the limit, so a long computer report never hides the phone's.
  const found = (["computer", "phone"] as const)
    .flatMap((size) => {
      const report = result.sizes.find((each) => each.size === size);
      if (!report) return [];
      const text = sizeText(size, report);
      return [
        text.length > SIZE_MAX
          ? `${text.slice(0, SIZE_MAX)}\nThe report was cut here: there is more.`
          : text,
      ];
    })
    .join("\n\n");
  return `${headline}${missing}\n${markUntrusted(found, "checked page")}\n${NOT_COVERED}`;
}

function refusalFor(error: unknown): string {
  if (error instanceof WorkspaceNotFoundError)
    return `${REFUSAL_MARKER} There is no such file in your workspace. List the folder to find it.`;
  if (
    error instanceof WorkspaceRefusedError ||
    error instanceof WorkspaceRequestError ||
    error instanceof WorkspaceTooLargeError ||
    error instanceof ActionRefusedError ||
    error instanceof ComputerUnavailableError
  )
    // The message can carry the computer's own words: one clean, bounded line.
    return `${REFUSAL_MARKER} ${markLine(error.message, ITEM_MAX)} The page was not checked.`;
  // A rule that asks first, or a fault of ours: no detail for a model to repeat.
  return `${REFUSAL_MARKER} The page could not be checked just now. Say that it was not checked.`;
}

export function pageCheckTools(
  deps: Omit<Dependencies, "computerGateway"> & {
    computerGateway: Pick<ComputerGateway, "renderPage"> | undefined;
  },
) {
  return async ({
    ownerUserId,
    agentId,
    initiator,
  }: {
    ownerUserId: string;
    agentId: string;
    initiator: AuditInitiator;
  }): Promise<GrantedTool[]> => {
    const gateway = deps.computerGateway;
    if (!gateway || !CHECK_PAGE_MEMBERS.has(agentId)) return [];
    // Same rule as `offer_file`: this person may use that computer and has not switched it off.
    const actor = await personWhoMayUse(deps, ownerUserId, agentId);
    if (!actor) return [];
    const parameters = z
      .object({
        path: z
          .string()
          .trim()
          .min(1)
          .max(1024)
          .describe(
            "The .html file in your workspace, relative to it, for example out/index.html.",
          ),
      })
      .strict();
    return [
      {
        name: CHECK_PAGE_TOOL,
        ref: `freeduet/${CHECK_PAGE_TOOL}`,
        description: [
          "Open one .html file of your workspace in a real browser with no network, at computer width (1280) and phone width (390), and get the findings as text: page errors, console errors, requests the page tried, horizontal scroll, broken pictures, controls with no name, small touch targets, a missing viewport tag.",
          "Run it before you offer a page, fix what it finds and run it again. It only reads and asks for no approval. You get no picture.",
          "It does not test a real phone, Safari or a server, and does not use the page: it only loads it.",
        ].join(" "),
        parameters,
        initiator,
        async execute(args) {
          const parsed = parameters.safeParse(args ?? {});
          if (!parsed.success || !isHtmlPath(parsed.data.path))
            return `${REFUSAL_MARKER} ${CHECK_PAGE_TOOL} takes the path of one .html file in your workspace, relative to it.`;
          try {
            return checkReportText(
              await renderPageNow(
                gateway,
                agentId,
                { id: actor.id, userId: actor.id, initiator },
                parsed.data.path,
                TOOL_TIMEOUT_MS,
              ),
            );
          } catch (error) {
            return refusalFor(error);
          }
        },
      },
    ];
  };
}
