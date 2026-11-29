import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import {
  TAKE_BACK_KEY,
  type TakeBackAction,
  type TakeBackResult,
  takeBackMutationOptions,
  takeBackStatusQueryOptions,
} from "./model";
import "./take-back-control.css";

/** The newest press, wherever it was made: the strip that pressed it may be gone by the time the answer is read. */
export function useLastTakeBack(): {
  action: TakeBackAction;
  result: TakeBackResult;
} | null {
  const states = useMutationState({
    filters: { mutationKey: TAKE_BACK_KEY, status: "success" },
    select: (mutation) => ({
      action: mutation.state.variables as TakeBackAction,
      result: mutation.state.data as TakeBackResult,
    }),
  });
  return states.at(-1) ?? null;
}

/** "Stopped 3 jobs", or the line for nothing running. */
export function TakeBackResultLine({
  result,
}: {
  result: { action: TakeBackAction; result: TakeBackResult };
}) {
  const { t } = useAppLanguage();
  const stopped = result.result.stopped ?? 0;
  return (
    <span data-testid="take-back-result" role="status">
      {result.action === "resume"
        ? t("tbc.resumed")
        : stopped > 0
          ? t("tbc.result", { count: stopped })
          : t("tbc.result.none")}
    </span>
  );
}

/**
 * D227: the control. `header` is the Team dashboard's (it also reads whether the pause is on, so "Resume" is there after a
 * reload); `foot` is the sidebar's, always in view and built like the header's (D250); `strip` is the "Working now" strip's (something is running, so there is nothing to resume yet, and it asks
 * nothing of the server until pressed). One confirmation, then a short result. Sends no member and no person other than
 * the signed-in one anywhere: the route takes no id.
 */
export function TakeBackControl({
  variant,
}: {
  variant: "header" | "strip" | "foot";
}) {
  const { t } = useAppLanguage();
  const queryClient = useQueryClient();
  const status = useQuery({
    ...takeBackStatusQueryOptions(),
    enabled: variant !== "strip",
  });
  const press = useMutation(takeBackMutationOptions(queryClient));
  const last = useLastTakeBack();
  const [asking, setAsking] = useState(false);
  // What was pressed last wins over what was read before; a read that failed is "not paused", which leaves the safe button.
  const paused = last ? last.result.paused : (status.data?.paused ?? false);

  if (paused)
    return (
      <div
        className="fd-tbc"
        data-testid="take-back-paused"
        data-variant={variant}
      >
        <span className="fd-tbc-text">{t("tbc.paused")}</span>
        {last?.action === "stop" ? <TakeBackResultLine result={last} /> : null}
        <button
          className="fd-tbc-btn"
          data-testid="take-back-resume"
          disabled={press.isPending}
          onClick={() => press.mutate("resume")}
          type="button"
        >
          {press.isPending ? t("tbc.resuming") : t("tbc.resume")}
        </button>
        {press.isError ? (
          <span className="fd-tbc-error" role="alert">
            {t("tbc.error")}
          </span>
        ) : null}
      </div>
    );

  if (asking)
    return (
      <div
        aria-label={t("tbc.button")}
        className="fd-tbc fd-tbc-ask"
        data-testid="take-back-confirm"
        data-variant={variant}
        role="alertdialog"
      >
        <b className="fd-tbc-question">{t("tbc.confirm")}</b>
        <span className="fd-tbc-text">{t("tbc.confirm.detail")}</span>
        <span className="fd-tbc-actions">
          <button
            className="fd-tbc-btn fd-tbc-danger"
            data-testid="take-back-yes"
            disabled={press.isPending}
            onClick={() =>
              press.mutate("stop", { onSettled: () => setAsking(false) })
            }
            type="button"
          >
            {press.isPending ? t("tbc.working") : t("tbc.confirm.yes")}
          </button>
          <button
            className="fd-tbc-btn"
            data-testid="take-back-no"
            disabled={press.isPending}
            onClick={() => setAsking(false)}
            type="button"
          >
            {t("tbc.confirm.no")}
          </button>
        </span>
        {press.isError ? (
          <span className="fd-tbc-error" role="alert">
            {t("tbc.error")}
          </span>
        ) : null}
      </div>
    );

  return (
    <div className="fd-tbc" data-variant={variant}>
      <button
        className="fd-tbc-btn fd-tbc-danger"
        data-testid="take-back-button"
        onClick={() => {
          press.reset();
          setAsking(true);
        }}
        title={t("tbc.hint")}
        type="button"
      >
        {t("tbc.button")}
      </button>
      {last?.action === "resume" ? <TakeBackResultLine result={last} /> : null}
      {press.isError ? (
        <span className="fd-tbc-error" role="alert">
          {t("tbc.error")}
        </span>
      ) : null}
    </div>
  );
}
