import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { MessageId } from "@/freeduet/i18n/catalogs";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import {
  confirmTtsLicence,
  serverVoiceFor,
  TTS_MEMBER,
  useLocalTtsStatus,
} from "@/freeduet/voice-out/local-tts";
import {
  cloudLineOf,
  useVoiceStatus,
} from "@/freeduet/voice-out/use-voice-out";
import {
  installedVoices,
  pickVoice,
  setReadAloudEnabled,
  useReadAloudEnabled,
} from "@/lib/voice/speech";

/**
 * The read-aloud switch in Settings (docs/design/voice.md, S1). It is kept in this browser and is
 * off until it is turned on. It does not turn on without a local Italian voice to read with: then it
 * says so and stays off.
 */
export function ReadAloudSetting() {
  const tts = useLocalTtsStatus();
  const enabled = useReadAloudEnabled();
  const { t } = useAppLanguage();
  const voice = useVoiceStatus();
  const cloudLine = cloudLineOf(voice);
  const [note, setNote] = useState<MessageId | null>(null);
  return (
    <>
      <Item>
        <ItemContent>
          <ItemTitle>{t("settings.readAloudTitle")}</ItemTitle>
          <ItemDescription>
            {t(note ?? "settings.readAloudDescription")}
          </ItemDescription>
          {cloudLine ? <ItemDescription>{t(cloudLine)}</ItemDescription> : null}
        </ItemContent>
        <ItemActions>
          <Switch
            aria-label={t("settings.readAloudTitle")}
            checked={enabled}
            onCheckedChange={(on) => {
              if (
                on &&
                !pickVoice(installedVoices()) &&
                !serverVoiceFor(tts, TTS_MEMBER)
              ) {
                setNote("settings.noItalianVoice");
                return;
              }
              setNote(null);
              setReadAloudEnabled(on);
            }}
          />
        </ItemActions>
      </Item>
      <LocalVoiceSetting />
    </>
  );
}

/**
 * D410: Sofia's local voice (docs/design/voice.md S5). Drawn only when the server says the voice is on
 * (`FREEDUET_TTS=local`). While it waits, it shows the licence notice in the app's language (Italian or English),
 * the size of the download and a confirmation: nothing is downloaded before the person has pressed it.
 */
export function LocalVoiceSetting() {
  const tts = useLocalTtsStatus(true);
  const { t, language } = useAppLanguage();
  const [checked, setChecked] = useState(false);
  const [sending, setSending] = useState(false);
  if (tts.state === "off") return null;
  const percent =
    tts.totalBytes > 0
      ? Math.min(99, Math.floor((tts.receivedBytes / tts.totalBytes) * 100))
      : 0;
  const notice = tts.licence
    ? language === "it"
      ? tts.licence.it
      : tts.licence.en
    : "";
  const line: string =
    tts.state === "ready"
      ? t("settings.localVoiceReady")
      : tts.state === "unreachable"
        ? t("settings.localVoiceUnreachable")
        : tts.state === "error"
          ? t("settings.localVoiceError", { error: tts.error })
          : tts.state === "downloading"
            ? t("settings.localVoiceDownloading", { percent })
            : tts.state === "licence"
              ? t("settings.localVoiceIntro")
              : t("settings.localVoicePreparing");
  return (
    <Item>
      <ItemContent>
        <ItemTitle>{t("settings.localVoiceTitle")}</ItemTitle>
        <ItemDescription className="line-clamp-none">{line}</ItemDescription>
        {tts.state === "licence" ? (
          <>
            {/* The whole notice is read before the box is ticked: no two-line clamp here. */}
            <ItemDescription
              className="line-clamp-none"
              data-testid="local-voice-licence"
            >
              {notice}
            </ItemDescription>
            {(tts.licence?.links ?? []).map((link) => (
              <ItemDescription key={link}>
                <a
                  className="underline"
                  href={link}
                  rel="noreferrer noopener"
                  target="_blank"
                >
                  {link}
                </a>
              </ItemDescription>
            ))}
            <div className="mt-3 flex flex-col gap-3 rounded-lg border border-border bg-muted/50 p-4">
              <label className="flex cursor-pointer items-start gap-3 type-label font-medium">
                <input
                  checked={checked}
                  className="mt-0.5 size-5 shrink-0 cursor-pointer"
                  onChange={(event) => setChecked(event.target.checked)}
                  type="checkbox"
                />
                <span>
                  {t("settings.localVoiceConfirmCheck", {
                    size: tts.sizeLabel,
                  })}
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  disabled={!checked || sending}
                  onClick={async () => {
                    setSending(true);
                    await confirmTtsLicence(tts.licenceVersion);
                    setSending(false);
                  }}
                  type="button"
                >
                  {t("settings.localVoiceConfirmButton")}
                </Button>
                {checked ? null : (
                  <p
                    className="type-label text-muted-foreground"
                    data-testid="local-voice-check-first"
                  >
                    {t("settings.localVoiceCheckFirst")}
                  </p>
                )}
              </div>
            </div>
          </>
        ) : null}
      </ItemContent>
    </Item>
  );
}
