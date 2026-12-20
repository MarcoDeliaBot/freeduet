import { Button } from "@/components/ui/button";
import { useT } from "@/freeduet/i18n/provider";

/**
 * D401: the button at the top of a long conversation that reads the 25 turns before the oldest one on
 * screen. Drawn in the transcript's lead slot, so it is always the first thing above the first message.
 */
export function EarlierMessages({
  busy,
  failed,
  onLoad,
}: {
  busy: boolean;
  failed: boolean;
  onLoad: () => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-1 pb-4">
      <Button
        disabled={busy}
        onClick={onLoad}
        size="sm"
        type="button"
        variant="ghost"
      >
        {busy ? t("channel.earlier.loading") : t("channel.earlier.load")}
      </Button>
      {failed ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("channel.earlier.failed")}
        </p>
      ) : null}
    </div>
  );
}
