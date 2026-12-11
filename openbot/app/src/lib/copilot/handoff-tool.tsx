import { useRenderTool } from "@copilotkit/react-core/v2";
import { readDoneWhen } from "@openbot/shared/handoff-done-when";
import { z } from "zod";
import { ToolLine } from "@/components/channels/tool-line";
import { useT } from "@/freeduet/i18n/provider";
import { HANDED_OVER } from "@/lib/copilot/markers";
import { saidItWentAhead } from "@/lib/plugins/tool-result";

/**
 * How a Bot handing work to another Bot reads in the transcript.
 *
 * RENDER ONLY. `message_bot` runs on the server, where the grant, the caps and the audit row are, so
 * nothing here registers a tool or decides anything. What it registers is a line, because a hop that
 * happens off-screen is the thing the issue asks to avoid: a conversation that quietly fans out to
 * four Bots and bills for all of them should say so while it is doing it.
 *
 * Without this the call still appears, as a generic tool call named `message_bot` with its arguments
 * as JSON. That is technically visible and practically not: the point is that a person can see their
 * Bot bringing in another one and read what it asked for.
 */
const parameters = z.object({
  bot: z.string().optional(),
  task: z.string().optional(),
  constraints: z.string().optional(),
  expecting: z.string().optional(),
  done_when: z.string().optional(),
});

/**
 * Whether the deployment refused the hop.
 *
 * The result is a sentence the Bot can say either way, because a refusal mid-run is an answer rather
 * than an exception. The transcript still has to tell the two apart: one is a Bot bringing in help,
 * the other is a boundary holding, and drawing them the same way would make a working cap look like
 * a working handoff.
 */
function refused(result: unknown): boolean {
  return !saidItWentAhead(result, HANDED_OVER);
}

export function HandoffTool() {
  useRenderTool({
    name: "message_bot",
    parameters,
    render: ({ parameters: given, result, status }) => (
      <HandoffLine given={given} result={result} status={status} />
    ),
  });

  return null;
}

/**
 * One hand-off in the transcript, in the person's language. A component rather than code in the
 * render function above, because the translator is a hook.
 */
function HandoffLine({
  given,
  result,
  status,
}: {
  given: z.infer<typeof parameters> | undefined;
  result: unknown;
  status: string;
}) {
  const t = useT();
  const asked = given?.bot?.trim();
  const running = status !== "complete" && result === undefined;
  const turnedAway = !running && refused(result);
  const row = (
    <ToolLine
      label={
        asked
          ? t("copilot.handoff.asked", { asked })
          : t("member.lib.askedAnother")
      }
      detail={given?.task}
      running={running}
      refused={turnedAway}
    >
      {/*
       * The parts, kept as parts. The asking model was made to name them so the receiving one
       * need not infer them, and a person reading the conversation gets the same benefit: what
       * was asked, what bounded it, and what was wanted back.
       */}
      <div className="space-y-1 text-sm">
        {given?.task ? <p>{given.task}</p> : null}
        {given?.constraints ? (
          <p className="text-muted-foreground">
            {t("copilot.handoff.constraints", {
              constraints: given.constraints,
            })}
          </p>
        ) : null}
        {given?.expecting ? (
          <p className="text-muted-foreground">
            {t("copilot.handoff.wantedBack", { expecting: given.expecting })}
          </p>
        ) : null}
        {/*
         * D330: a hand-off that went ahead says so in the person's language. The server's result for
         * it is an instruction to the Bot that asked (what to say, what not to), so it is never drawn
         * here. A refusal is the deployment's sentence to the person, so that one still is.
         */}
        {typeof result === "string" ? (
          <p className="text-muted-foreground">
            {turnedAway ? result : t("copilot.handoff.sent")}
          </p>
        ) : null}
      </div>
    </ToolLine>
  );
  /*
   * What counts as done, in the words of the Bot that asked, under the row where a person sees it
   * without opening anything. Read by the function the server reads it with, so a line the server
   * would refuse is not drawn; and drawn as a text node, so a line with markup or a link in it is
   * shown as the characters it is. A hand-off that was turned away shows none: nothing was asked.
   * Without a line the row is returned as it always was.
   */
  const finish = readDoneWhen(given?.done_when);
  if (!finish.ok || !finish.line || turnedAway) return row;
  return (
    <div className="min-w-0">
      {row}
      <p
        className="-mt-2 type-caption break-words pb-1 pl-[49px] text-duet-ink-3"
        data-done-when
      >
        {t("copilot.handoff.doneWhen", { line: finish.line })}
      </p>
    </div>
  );
}
