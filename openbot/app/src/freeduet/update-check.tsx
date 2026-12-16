import { useState } from "react";
import { DuetCard } from "@/components/duet/kit";
import { useT } from "@/freeduet/i18n/provider";
import { tryClient } from "@/lib/client";

/**
 * The Version section of the Configuration page (D379). Nothing is checked until the person presses the button,
 * and each press asks the server once (the server keeps the answer for a minute). When a newer release is out,
 * the command to copy is shown in a code line with a Copy button, as the Claude connect card shows its command.
 */

type UpdateAnswer =
  | {
      ok: true;
      current: string;
      latest: string;
      newer: boolean;
      command: string;
    }
  | { ok: false; reason?: string };

type State =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "answered"; answer: UpdateAnswer }
  | { status: "failed" };

const BUTTON =
  "type-label min-h-11 shrink-0 rounded-full px-4 py-2 font-semibold transition-[filter,transform,opacity] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50";

export function UpdateCheck() {
  const t = useT();
  const [state, setState] = useState<State>({ status: "idle" });
  const [copied, setCopied] = useState(false);

  const check = async () => {
    setState({ status: "checking" });
    setCopied(false);
    try {
      const response = await tryClient("/api/freeduet/updates/check", {
        method: "POST",
      });
      const body = (await response
        .json()
        .catch(() => null)) as UpdateAnswer | null;
      if (!body || typeof body.ok !== "boolean") {
        setState({ status: "failed" });
        return;
      }
      setState({ status: "answered", answer: body });
    } catch {
      setState({ status: "failed" });
    }
  };

  const copy = async (command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const checking = state.status === "checking";

  const result = (() => {
    if (state.status === "failed")
      return (
        <p data-state="failed" data-testid="update-check-result">
          {t("updates.failed")}
        </p>
      );
    if (state.status !== "answered") return null;
    const { answer } = state;
    if (!answer.ok) {
      const reason =
        answer.reason === "offline"
          ? t("updates.reason.offline")
          : answer.reason === "bad_answer"
            ? t("updates.reason.bad_answer")
            : answer.reason === "github_error"
              ? t("updates.reason.github_error")
              : t("updates.failed");
      return (
        <p data-state="failed" data-testid="update-check-result">
          {reason}
        </p>
      );
    }
    if (!answer.newer)
      return (
        <p data-state="same" data-testid="update-check-result">
          {t("updates.same", { version: answer.current })}
        </p>
      );
    const isUnknown = answer.current === "unknown";
    return (
      <div data-state={isUnknown ? "unknown" : "newer"}>
        <p data-testid="update-check-result">
          {isUnknown
            ? t("updates.unknown", { latest: answer.latest })
            : t("updates.newer", {
                latest: answer.latest,
                current: answer.current,
              })}
        </p>
        <p className="type-label mt-2">{t("updates.command")}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <pre
            className="type-label overflow-x-auto rounded-lg bg-duet-black/5 px-3 py-2 whitespace-pre-wrap [overflow-wrap:anywhere]"
            data-testid="update-check-command"
          >
            {answer.command}
          </pre>
          <button
            className={`${BUTTON} bg-duet-black/5 text-duet-ink hover:brightness-95`}
            onClick={() => copy(answer.command)}
            type="button"
          >
            {copied ? t("claude.copied") : t("claude.copy")}
          </button>
        </div>
      </div>
    );
  })();

  return (
    <DuetCard
      aria-label={t("updates.title")}
      className="mt-6 px-4 py-3"
      data-testid="update-check"
      role="region"
    >
      <p className="type-row font-semibold">{t("updates.title")}</p>
      <p className="type-label mt-1 text-duet-ink-3">{t("updates.lead")}</p>
      <div className="mt-3">
        <button
          className={`${BUTTON} bg-duet-black text-duet-on-black hover:brightness-125`}
          data-testid="update-check-button"
          disabled={checking}
          onClick={check}
          type="button"
        >
          {checking ? t("updates.checking") : t("updates.check")}
        </button>
      </div>
      <div aria-live="polite" className="type-label mt-3">
        {result}
      </div>
    </DuetCard>
  );
}
