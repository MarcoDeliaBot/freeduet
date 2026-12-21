import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { client } from "@/lib/client";
import { englishT, useAppLanguage } from "./i18n/provider";

/**
 * D408 (docs/design/routine-autonomy.md): "Act without asking" for ONE routine or ONE trigger's run. Off by
 * default. Turning it on opens a warning, the picker of the tools it may write with, a limit per run and a
 * confirmation; the server refuses it without that confirmation. Turning it off is immediate. It lifts
 * nothing but the routine's own writes on the tools picked: payments, purchases, credentials, security
 * settings, deletions, setting up or changing a routine or a trigger, and a colleague it hands work to
 * still ask. Kept in app/src/freeduet/ so the upstream pages gain one line each (docs/UPSTREAM_TOUCHES.md).
 */
export type AutomationKind = "routine" | "responsibility";
type Entry = { since: string; tools: string[]; limit: number };
type Data = { entries: Record<string, Entry> };
type Tool = { ref: string; name: string; description: string };

const PATH = "/api/approvals/routine-autonomy";
const KEY = ["freeduet", "routine-autonomy"] as const;
export const DEFAULT_LIMIT = 10;

const listOptions = (fallback: string = englishT("routineAutonomy.err.load")) =>
  queryOptions({
    queryKey: KEY,
    queryFn: async (): Promise<Data> =>
      (await client(PATH, { fallback })).json(),
  });

export function RoutineAutonomyControl({
  kind,
  id,
  botId,
  name,
}: {
  kind: AutomationKind;
  id: string;
  /** The member that carries the routine out: the tools it may be given come from this member. */
  botId: string;
  /** What names it to the person (the schedule, or the goal's title), for the screen reader. */
  name: string;
}) {
  const { t } = useAppLanguage();
  const queryClient = useQueryClient();
  const state = useQuery(listOptions(t("routineAutonomy.err.load")));
  const entry = state.data?.entries?.[`${kind}:${id}`];
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [limit, setLimit] = useState(String(DEFAULT_LIMIT));
  const [understood, setUnderstood] = useState(false);
  const tools = useQuery({
    queryKey: [...KEY, "tools", botId],
    queryFn: async (): Promise<{ tools: Tool[] }> =>
      (
        await client(`${PATH}/tools/${encodeURIComponent(botId)}`, {
          fallback: t("routineAutonomy.err.load"),
        })
      ).json(),
    enabled: open,
  });
  const save = useMutation({
    mutationFn: (body: unknown) =>
      client(`${PATH}/${kind}/${encodeURIComponent(id)}`, {
        method: "PUT",
        body,
        fallback: t("routineAutonomy.err.save"),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: KEY });
      setOpen(false);
    },
  });
  const begin = () => {
    save.reset();
    setPicked(entry?.tools ?? []);
    setLimit(String(entry?.limit ?? DEFAULT_LIMIT));
    setUnderstood(false);
    setOpen(true);
  };
  const limitNumber = Number(limit);
  const limitOk =
    Number.isInteger(limitNumber) && limitNumber >= 1 && limitNumber <= 100;
  return (
    <div className="flex basis-full items-start gap-2">
      <Switch
        aria-label={t("routineAutonomy.aria", { name })}
        checked={entry !== undefined}
        disabled={state.isPending || (save.isPending && !open)}
        onCheckedChange={(next) => {
          if (next) begin();
          else save.mutate({ enabled: false });
        }}
        size="sm"
      />
      <div className="flex flex-col">
        <span className="text-xs">{t("routineAutonomy.label")}</span>
        <span className="text-muted-foreground text-xs">
          {t("routineAutonomy.help")}
        </span>
        {entry ? (
          <span className="text-muted-foreground text-xs">
            {t("routineAutonomy.summary", {
              count: entry.tools.length,
              limit: entry.limit,
            })}{" "}
            <button className="underline" onClick={begin} type="button">
              {t("routineAutonomy.edit")}
            </button>
          </span>
        ) : null}
        {state.error || (save.error && !open) ? (
          <span className="text-destructive text-xs" role="alert">
            {(save.error ?? state.error)?.message}
          </span>
        ) : null}
      </div>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("routineAutonomy.dialog.title")}</DialogTitle>
            <DialogDescription>{t("routineAutonomy.help")}</DialogDescription>
          </DialogHeader>
          <DialogBody className="mt-4 grid gap-3 overflow-y-auto">
            <section
              aria-label={t("routineAutonomy.warning.aria")}
              className="rounded-lg border border-destructive/40 bg-destructive/5 p-3"
            >
              <p className="text-sm">{t("routineAutonomy.warning")}</p>
            </section>
            <fieldset className="grid gap-2 text-sm">
              <legend className="font-medium">
                {t("routineAutonomy.tools.legend")}
              </legend>
              {tools.isPending ? (
                <p className="text-muted-foreground">
                  {t("routineAutonomy.tools.loading")}
                </p>
              ) : tools.data && tools.data.tools.length > 0 ? (
                tools.data.tools.map((tool) => (
                  <label className="flex items-start gap-2" key={tool.ref}>
                    <input
                      checked={picked.includes(tool.ref)}
                      onChange={(event) =>
                        setPicked(
                          event.target.checked
                            ? [...picked, tool.ref]
                            : picked.filter((ref) => ref !== tool.ref),
                        )
                      }
                      type="checkbox"
                    />
                    <span>
                      {tool.name}
                      <span className="block text-muted-foreground text-xs">
                        {tool.ref}
                      </span>
                    </span>
                  </label>
                ))
              ) : (
                <p className="text-muted-foreground">
                  {t("routineAutonomy.tools.empty")}
                </p>
              )}
            </fieldset>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">
                {t("routineAutonomy.limit.label")}
              </span>
              <input
                className="w-24 rounded-md border bg-background px-2 py-1"
                inputMode="numeric"
                max={100}
                min={1}
                onChange={(event) => setLimit(event.target.value)}
                type="number"
                value={limit}
              />
              <span className="text-muted-foreground text-xs">
                {t("routineAutonomy.limit.help")}
              </span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                checked={understood}
                onChange={(event) => setUnderstood(event.target.checked)}
                type="checkbox"
              />
              {t("routineAutonomy.understood")}
            </label>
            {save.error ? (
              <p className="text-destructive text-sm" role="alert">
                {save.error.message}
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter className="mt-4">
            <Button onClick={() => setOpen(false)} variant="outline">
              {t("settings.cancel")}
            </Button>
            <Button
              disabled={
                save.isPending || picked.length === 0 || !limitOk || !understood
              }
              onClick={() =>
                save.mutate({
                  enabled: true,
                  tools: picked,
                  limit: limitNumber,
                  confirm: true,
                })
              }
            >
              {t("routineAutonomy.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
