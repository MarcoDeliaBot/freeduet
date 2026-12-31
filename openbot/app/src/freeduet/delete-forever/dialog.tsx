import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { channelKeys } from "@/lib/channels/queries";
import { useT } from "../i18n/provider";
import {
  type DeleteForeverAnswer,
  deleteForever,
  deleteForeverKeys,
  knowsReason,
  refusalMessage,
} from "./api";
import {
  askDeleteForever,
  type DeleteForeverTarget,
  useDeleteForeverTarget,
} from "./store";

/** D479: the one confirmation for "Delete for good", mounted once in the app's layout. */
export function DeleteForeverDialog() {
  const target = useDeleteForeverTarget();
  if (!target) return null;
  return (
    <Confirmation
      key={target.kind === "one" ? target.channelId : "hidden"}
      target={target}
    />
  );
}

function Confirmation({ target }: { target: DeleteForeverTarget }) {
  const t = useT();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const openChannel = useParams({
    strict: false,
    select: (params) => (params as { channelId?: string }).channelId,
  });
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [answer, setAnswer] = useState<DeleteForeverAnswer | null>(null);
  const close = () => {
    if (!working) askDeleteForever(null);
  };

  const confirm = async () => {
    setWorking(true);
    setProblem(null);
    try {
      const result = await deleteForever(target);
      if (!("deleted" in result)) {
        // A refusal this app has no sentence for (a remote session's, say) is said as the server said it.
        setProblem(
          knowsReason(result.code) || !result.error
            ? t(refusalMessage(result.code))
            : result.error,
        );
        return;
      }
      if (target.kind === "one" && result.refused.length > 0) {
        setProblem(t(refusalMessage(result.refused[0]?.reason)));
        return;
      }
      if (openChannel && result.deleted.includes(openChannel))
        await navigate({ to: "/" });
      await queryClient.invalidateQueries({ queryKey: channelKeys.all });
      await queryClient.invalidateQueries({
        queryKey: deleteForeverKeys.status,
      });
      // Said only when there is something left to say: otherwise the conversation is simply gone.
      if (target.kind === "one" && result.filesRemoved && result.unclear === 0)
        askDeleteForever(null);
      else setAnswer(result);
    } catch {
      setProblem(t("roster.deleteForever.failed"));
    } finally {
      setWorking(false);
    }
  };

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) close();
      }}
      open
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {target.kind === "one"
              ? t("roster.deleteForever.title", { name: target.name })
              : t("roster.deleteForever.titleHidden", { count: target.count })}
          </DialogTitle>
          {answer ? null : (
            <DialogDescription>
              {t("roster.deleteForever.undone")}
            </DialogDescription>
          )}
        </DialogHeader>
        {answer ? (
          <div className="flex flex-col gap-2 text-sm" role="status">
            {target.kind === "hidden" ? (
              <p>
                {t("roster.deleteForever.done", {
                  count: answer.deleted.length,
                })}
              </p>
            ) : null}
            {[...new Set(answer.refused.map((each) => each.reason))].map(
              (reason) => (
                <p key={reason}>
                  {t("roster.deleteForever.kept", {
                    count: answer.refused.filter(
                      (each) => each.reason === reason,
                    ).length,
                  })}{" "}
                  {t(refusalMessage(reason))}
                </p>
              ),
            )}
            {answer.unclear > 0 ? (
              <p>
                {t("roster.deleteForever.unclear", { count: answer.unclear })}
              </p>
            ) : null}
            {answer.filesRemoved ? null : (
              <p className="text-destructive">
                {t(
                  answer.filesRemovable
                    ? "roster.deleteForever.filesLeft"
                    : "roster.deleteForever.filesNoService",
                )}
              </p>
            )}
          </div>
        ) : (
          <div className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto text-sm">
            <p>{t("roster.deleteForever.removes")}</p>
            <p>{t("roster.deleteForever.keeps")}</p>
            <p>{t("roster.deleteForever.log")}</p>
            <p>{t("roster.deleteForever.older")}</p>
          </div>
        )}
        {problem ? (
          <p className="text-destructive text-sm" role="alert">
            {problem}
          </p>
        ) : null}
        <DialogFooter>
          <Button disabled={working} onClick={close} size="sm" variant="ghost">
            {answer ? t("roster.deleteForever.close") : t("settings.cancel")}
          </Button>
          {answer ? null : (
            <Button
              disabled={working}
              onClick={() => {
                void confirm();
              }}
              size="sm"
              variant="destructive"
            >
              {working
                ? t("bot.manage.deleting")
                : t("roster.deleteForever.confirm")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
