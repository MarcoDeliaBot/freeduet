import { useMutation, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useT } from "@/freeduet/i18n/provider";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { setNoCardMutationOptions } from "@/lib/passwords/mutations";
import { type NoCardSwitch, noCardQueryOptions } from "@/lib/passwords/queries";
import { queryClient } from "@/query-client";

/**
 * D481: "Type with no card", on the Passwords page. Off by default. One saved login goes to one member, and
 * switching it on or off resets that member's computer. The warning is shown before either.
 */
function useMemberName() {
  const agents = useQuery(agentListQueryOptions());
  return {
    agents: Array.isArray(agents.data) ? agents.data : [],
    name: (botId: string) =>
      (Array.isArray(agents.data) ? agents.data : []).find(
        (agent) => agent.id === botId,
      )?.name ?? botId,
  };
}

/** One switch that is set: what it says, and switching it off (or finishing it). */
function SwitchLine({ entry, text }: { entry: NoCardSwitch; text: string }) {
  const t = useT();
  const { name } = useMemberName();
  const [open, setOpen] = useState(false);
  const set = useMutation(setNoCardMutationOptions(queryClient));
  const member = name(entry.botId);
  return (
    <div className="mt-2 flex flex-col items-start gap-1 text-sm">
      <p>{text}</p>
      <div className="flex flex-wrap gap-2">
        {entry.state === "turning_on" ? (
          <Button
            disabled={set.isPending}
            onClick={() =>
              set.mutate({ botId: entry.botId, loginId: entry.loginId })
            }
            size="sm"
            variant="outline"
          >
            {t("passwords.noCard.retry")}
          </Button>
        ) : null}
        <Button
          disabled={set.isPending}
          onClick={() => setOpen(true)}
          size="sm"
          variant="outline"
        >
          {t("passwords.noCard.off")}
        </Button>
      </div>
      {set.error ? (
        <p className="text-destructive" role="alert">
          {set.error.message}
        </p>
      ) : null}
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("passwords.noCard.off")}</DialogTitle>
            <DialogDescription>
              {t("passwords.noCard.offBody", { member })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              disabled={set.isPending}
              onClick={() =>
                set.mutate(
                  { botId: entry.botId, loginId: null },
                  { onSettled: () => setOpen(false) },
                )
              }
              size="sm"
            >
              {t("passwords.noCard.offConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function NoCardForLogin({
  loginId,
  origin,
}: {
  loginId: string;
  origin: string;
}) {
  const t = useT();
  const id = useId();
  const { agents, name } = useMemberName();
  const state = useQuery(noCardQueryOptions());
  const [open, setOpen] = useState(false);
  const [botId, setBotId] = useState("");
  const set = useMutation(setNoCardMutationOptions(queryClient));
  const data = state.data;
  if (!data?.switches) return null;
  const entry = data.switches.find((one) => one.loginId === loginId);
  if (entry) {
    const member = name(entry.botId);
    return (
      <SwitchLine
        entry={entry}
        text={
          entry.state !== "on"
            ? t("passwords.noCard.unfinished", { member })
            : entry.failed
              ? t("passwords.noCard.failed", { member })
              : t("passwords.noCard.on", { member })
        }
      />
    );
  }
  if (!data.available || !origin.startsWith("https://")) return null;
  const free = agents.filter(
    (agent) => !data.switches.some((one) => one.botId === agent.id),
  );
  return (
    <div className="mt-2">
      <Button
        onClick={() => {
          set.reset();
          setOpen(true);
        }}
        size="sm"
        variant="outline"
      >
        {t("passwords.noCard.open")}
      </Button>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("passwords.noCard.title")}</DialogTitle>
            <DialogDescription>
              {t("passwords.noCard.body", { origin })}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="mt-4 grid gap-3 overflow-y-auto text-sm">
            <p>{t("passwords.noCard.cost")}</p>
            <p className="text-destructive">{t("passwords.noCard.risk")}</p>
            <label className="flex flex-col gap-1" htmlFor={`${id}-member`}>
              {t("passwords.noCard.member")}
              <select
                className="h-9 rounded-md border bg-background px-2"
                id={`${id}-member`}
                onChange={(event) => setBotId(event.target.value)}
                value={botId}
              >
                <option value="">-</option>
                {free.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>
            </label>
            {set.error ? (
              <p className="text-destructive" role="alert">
                {set.error.message}
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button
              disabled={!botId || set.isPending}
              onClick={() =>
                set.mutate(
                  { botId, loginId },
                  { onSuccess: () => setOpen(false) },
                )
              }
              size="sm"
            >
              {t("passwords.noCard.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Switches whose saved login was deleted: the member still runs no commands until they are switched off. */
export function NoCardOrphans({ loginIds }: { loginIds: string[] }) {
  const t = useT();
  const { name } = useMemberName();
  const state = useQuery(noCardQueryOptions());
  return (
    <>
      {(state.data?.switches ?? [])
        .filter((entry) => !loginIds.includes(entry.loginId))
        .map((entry) => (
          <SwitchLine
            entry={{ ...entry, state: "on" }}
            key={entry.botId}
            text={t("passwords.noCard.orphan", { member: name(entry.botId) })}
          />
        ))}
    </>
  );
}
