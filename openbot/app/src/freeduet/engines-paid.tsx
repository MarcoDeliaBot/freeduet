import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ClientOptions } from "@/lib/client";
import {
  checkText,
  PROVIDER_TEXT,
  type PaidView,
  type ProviderView,
  providerBlurb,
  tagText,
} from "./engines-providers-text";
import { useAppLanguage } from "./i18n/provider";
import { formatNumber } from "./i18n/translate";

/**
 * The paid card (D287): the person's own API credits. Paste a key, type a monthly limit, choose a model, press Save: one action that
 * writes the key (once, never shown again), the entry and the person's own limit, and then asks the provider one small question. The
 * card then shows the limit, what was spent today and this month, why it stopped when it did, and ONE button that switches it off.
 *
 * The page holds no truth of its own: the limit is the person's typed number, the spend is what the service's ledger counted, and
 * "stopped" is the service's word. It says in plain words, on the card, that it spends the person's money. Kept in
 * app/src/freeduet/ (docs/UPSTREAM_TOUCHES.md).
 */

type Call = (
  path: string,
  options: ClientOptions & { fallback: string },
) => Promise<Response>;
type Check = { ok: boolean; code: string };

export function PaidCard({
  card,
  paid,
  canChange,
  memberName,
  onChanged,
  call,
  basePath,
}: {
  card: ProviderView;
  paid: PaidView;
  canChange: boolean;
  memberName: (id: string) => string;
  onChanged: () => void;
  call: Call;
  basePath: string;
}) {
  const { t, language } = useAppLanguage();
  const ids = useId();
  const text = PROVIDER_TEXT[card.id];
  const tag = tagText(card.tag, t);
  const [key, setKey] = useState("");
  // No default limit: the box starts empty, and a card that is already on shows the person's own number.
  const [cap, setCap] = useState(
    card.enabled && paid.capMonthly !== null ? String(paid.capMonthly) : "",
  );
  const [model, setModel] = useState(card.model);
  const [chosen, setChosen] = useState<string[]>(card.useFor?.chosen ?? []);
  const [check, setCheck] = useState<Check | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  // D287 review: the limit is one for all paid engines; a Save that would change one other engines live under needs a tick.
  const [replace, setReplace] = useState(false);
  const money = (value: number) =>
    formatNumber(value, language, {
      style: "currency",
      currency: paid.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });

  const save = useMutation({
    mutationFn: async () => {
      setCheck(null);
      setSaid(null);
      const sentKey = key.trim();
      setKey("");
      const response = await call(
        `${basePath}/${encodeURIComponent(card.id)}/paid`,
        {
          method: "PUT",
          body: {
            key: sentKey === "" ? null : sentKey,
            monthlyCap: cap.trim(),
            model,
            members: chosen,
            replaceCap: replace,
          },
          fallback: t("engines.providers.saveFailed"),
        },
      );
      const answer = (await response.json()) as { test?: Check };
      setCheck(answer.test ?? null);
      setSaid(t("engines.paid.saved"));
      onChanged();
    },
  });
  const clear = useMutation({
    mutationFn: async () => {
      setCheck(null);
      await call(
        `${basePath}/${encodeURIComponent(card.id)}/paid/clear-unknown`,
        { method: "POST", fallback: t("engines.providers.changeFailed") },
      );
      setSaid(t("engines.paid.cleared"));
      onChanged();
    },
  });
  const off = useMutation({
    mutationFn: async () => {
      setCheck(null);
      await call(`${basePath}/${encodeURIComponent(card.id)}/paid`, {
        method: "DELETE",
        fallback: t("engines.providers.changeFailed"),
      });
      setSaid(t("engines.paid.switchedOff"));
      onChanged();
    },
  });

  const locked = !canChange;
  const busy = save.isPending || off.isPending || clear.isPending;
  const on = card.enabled;
  const typed = Number(cap.trim().replace(",", "."));
  // Another paid engine lives under a different limit than the one typed: the person must tick before it is replaced.
  const replacing =
    paid.sharedCap !== null &&
    Number.isFinite(typed) &&
    typed !== paid.sharedCap &&
    cap.trim() !== "";
  const canSave =
    !locked &&
    !busy &&
    cap.trim() !== "" &&
    model !== "" &&
    (card.keySaved || key.trim() !== "") &&
    (!replacing || replace);
  const failure = save.error ?? off.error ?? clear.error;
  const stateLabel = on ? t("engines.page.on") : t("engines.page.off");
  const state = on ? "on" : "off";
  const until = paid.heldUntil ?? "";

  const form = (
    <div className="fde-details-body">
      <label className="grid gap-1" htmlFor={`${ids}-key`}>
        <span className="type-label text-duet-ink-2">
          {t("engines.paid.key")}
        </span>
        <Input
          autoComplete="off"
          disabled={locked}
          id={`${ids}-key`}
          onChange={(event) => setKey(event.target.value)}
          placeholder={t("engines.providers.keyPlaceholder")}
          spellCheck={false}
          type="password"
          value={key}
        />
        {card.keySaved ? (
          <span className="type-label text-duet-green">
            {t("engines.paid.keyKept")}
          </span>
        ) : null}
      </label>
      <label className="grid gap-1" htmlFor={`${ids}-cap`}>
        <span className="type-label text-duet-ink-2">
          {t("engines.paid.cap", { currency: paid.currency })}
        </span>
        <Input
          disabled={locked}
          id={`${ids}-cap`}
          inputMode="decimal"
          onChange={(event) => setCap(event.target.value)}
          required
          value={cap}
        />
        <span className="type-label text-duet-ink-2">
          {t("engines.paid.capHint")}
        </span>
        {paid.sharedCap !== null ? (
          <span
            className="type-label text-duet-amber"
            data-testid="paid-shared"
          >
            {t("engines.paid.shared", {
              cap: formatNumber(paid.sharedCap, language),
              currency: paid.currency,
            })}
          </span>
        ) : null}
      </label>
      {replacing && paid.sharedCap !== null ? (
        <label className="type-label flex items-center gap-2">
          <input
            checked={replace}
            onChange={() => setReplace((now) => !now)}
            type="checkbox"
          />
          {t("engines.paid.replace", {
            old: formatNumber(paid.sharedCap, language),
            new: formatNumber(typed, language),
            currency: paid.currency,
          })}
        </label>
      ) : null}
      <label className="grid gap-1" htmlFor={`${ids}-model`}>
        <span className="type-label text-duet-ink-2">
          {t("engines.paid.model")}
        </span>
        <select
          className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          disabled={locked}
          id={`${ids}-model`}
          onChange={(event) => setModel(event.target.value)}
          value={model}
        >
          <option value="">{t("engines.paid.modelChoose")}</option>
          {paid.models.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {paid.priceReadOn ? (
          <span className="type-label text-duet-ink-2">
            {t("engines.paid.prices", { date: paid.priceReadOn })}
          </span>
        ) : null}
      </label>
      {card.useFor ? (
        <fieldset className="grid gap-1.5" disabled={locked || busy}>
          <legend className="type-label text-duet-ink-2">
            {t("engines.paid.members")}
          </legend>
          {card.useFor.available.map((id) => (
            <label className="type-label flex items-center gap-2" key={id}>
              <input
                checked={chosen.includes(id)}
                onChange={() =>
                  setChosen((now) =>
                    now.includes(id)
                      ? now.filter((item) => item !== id)
                      : [...now, id],
                  )
                }
                type="checkbox"
              />
              {memberName(id)}
            </label>
          ))}
          {chosen.length === 0 ? (
            <p className="type-label text-duet-ink-2">
              {t("engines.paid.membersNone")}
            </p>
          ) : null}
        </fieldset>
      ) : null}
      <div>
        <Button disabled={!canSave} onClick={() => save.mutate()}>
          {t("engines.paid.save")}
        </Button>
      </div>
    </div>
  );

  return (
    <article
      aria-label={text.name}
      className="fde-card"
      data-paid="true"
      data-provider={card.id}
      data-slot="provider"
      data-state={state}
    >
      <div className="fde-card-head">
        <div className="min-w-0">
          <h3 className="fde-name">{text.name}</h3>
          <span className="fde-kind">{tag.label}</span>
        </div>
        <span className="fde-badge" data-state={state}>
          {stateLabel}
        </span>
      </div>
      <p className="fde-blurb">{providerBlurb(card.id, t)}</p>
      <p className="fde-blurb text-duet-amber" role="note">
        {t("engines.paid.spends", { provider: text.name })}
      </p>
      {on && paid.capMonthly !== null && paid.capDaily !== null ? (
        <>
          <p className="fde-mono" data-testid="paid-limit">
            {t("engines.paid.summary", {
              month: formatNumber(paid.capMonthly, language),
              day: formatNumber(paid.capDaily, language),
              currency: paid.currency,
            })}
          </p>
          <p className="fde-mono" data-testid="paid-spent">
            {paid.spentMonth !== null && paid.spentToday !== null
              ? t("engines.paid.spent", {
                  month: money(paid.spentMonth),
                  today: money(paid.spentToday),
                })
              : null}
          </p>
          {paid.held ? (
            <p className="fde-blurb text-destructive" role="status">
              {paid.held === "daily"
                ? t("engines.paid.heldDaily", { until })
                : paid.held === "monthly"
                  ? t("engines.paid.heldMonthly", { until })
                  : t("engines.paid.heldUnknown")}
            </p>
          ) : null}
          {paid.held === "unknown" ? (
            <div className="fde-actions">
              <Button
                disabled={locked || busy}
                onClick={() => clear.mutate()}
                variant="outline"
              >
                {t("engines.paid.clear")}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
      {said ? (
        <p className="fde-blurb" role="status">
          {said}
        </p>
      ) : null}
      {check ? (
        <p
          className={`fde-blurb ${check.ok ? "text-duet-green" : "text-destructive"}`}
          role="status"
        >
          {checkText(check.code, t)}
        </p>
      ) : null}
      {failure ? (
        <p className="fde-blurb text-destructive" role="alert">
          {failure.message}
        </p>
      ) : null}
      {on ? (
        <>
          <div className="fde-actions">
            <Button
              disabled={locked || busy}
              onClick={() => off.mutate()}
              variant="outline"
            >
              {t("engines.page.turnOff")}
            </Button>
          </div>
          <details className="fde-details">
            <summary>{t("engines.paid.change")}</summary>
            {form}
          </details>
        </>
      ) : (
        form
      )}
    </article>
  );
}
