import { useMutation, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { agentListQueryOptions } from "@/lib/agents/queries";
import { type ClientOptions, tryClient } from "@/lib/client";
import {
  checkText,
  freeModelsSourceText,
  modelsLoadedText,
  PROVIDER_ORDER,
  PROVIDER_TEXT,
  type ProviderView,
  providerBlurb,
  refusalText,
  tagText,
  usersText,
  warningFor,
} from "./engines-providers-text";
import { PaidCard } from "./engines-paid";
import { blockText, type EnginesReading } from "./engines-text";
import { type T, useAppLanguage } from "./i18n/provider";
import { formatNumber } from "./i18n/translate";
import { tokensQueryOptions } from "./engines-tokens";

/**
 * The provider cards of the Engines page (D109, docs/design/engines-three-clicks.md): one card per provider, with a switch, the
 * server address, a model with "Load list", a key with Save and Remove, a Test button, a tag, and for a cloud service the
 * warning that what is sent leaves the computer. Three clicks: switch on, paste the key and Save, Test.
 *
 * The page holds no truth of its own. It sends the person's click and draws what the server answers. A key is typed into a
 * password field, sent once, and the field is emptied: the page never receives it back, only "saved". A card the service says
 * cannot be switched on (a paid engine, a trial that needs a card) has no working switch, and says why in words. Kept in
 * app/src/freeduet/ (docs/UPSTREAM_TOUCHES.md).
 */

export const PROVIDERS_PATH = "/api/freeduet/engines/providers";

type Check = { ok: boolean; code: string };
type FreeModels = { models: string[]; source: string };
/** D116: the one card that chooses its model from OpenRouter's public list of free models that can use tools. */
const FREE_CHOICE_ID = "openrouter";
const FREE_ROUTER = "openrouter/free";

/**
 * D276. The server answers a refused request with `{ error, code }`: the sentence is English, the code is one word of a closed
 * list. The card shows the code in the person's language (`refusalText`), and the card's own fallback sentence for a word it does
 * not know, never the server's English sentence.
 */
export async function panelCall(
  path: string,
  options: ClientOptions & { fallback: string },
  t: T,
): Promise<Response> {
  const response = await tryClient(path, options);
  if (response.ok) return response;
  const code = await response
    .json()
    .then((body: { code?: unknown }) => body.code)
    .catch(() => undefined);
  throw new Error(
    (typeof code === "string" ? refusalText(code, t) : null) ??
      options.fallback,
  );
}

function ProviderCard({
  card,
  canChange,
  memberName,
  onChanged,
  usageToday,
}: {
  card: ProviderView;
  canChange: boolean;
  memberName: (id: string) => string;
  onChanged: () => void;
  /** Tokens this engine's turns used today (given and written), from the usage reading; 0 when none. */
  usageToday: number;
}) {
  const { t, language } = useAppLanguage();
  const call = (path: string, options: ClientOptions & { fallback: string }) =>
    panelCall(path, options, t);
  const put = (id: string, path: string, body: unknown, fallback: string) =>
    call(`${PROVIDERS_PATH}/${encodeURIComponent(id)}${path}`, {
      method: "PUT",
      body,
      fallback,
    });
  const text = PROVIDER_TEXT[card.id];
  const tag = tagText(card.tag, t);
  const ids = useId();
  const locked = !canChange || card.blocked !== null;
  const [address, setAddress] = useState(card.baseUrl);
  const [model, setModel] = useState(card.model || text.suggestedModel);
  const [key, setKey] = useState("");
  const [models, setModels] = useState<string[]>([]);
  /** The person switched it on and it still needs a key or a model, so the card is open and says what is left. */
  const [wantOn, setWantOn] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const freeChoice = card.id === FREE_CHOICE_ID;
  // The list is public and needs no key, so it is read as soon as the card is drawn. The server caches it and falls back
  // to the router alone when OpenRouter cannot be reached.
  const freeModels = useQuery({
    queryKey: ["freeduet", "engines", "free-models", card.id],
    enabled: freeChoice && card.blocked === null,
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<FreeModels> => {
      const response = await call(
        `${PROVIDERS_PATH}/${encodeURIComponent(card.id)}/free-models`,
        { method: "POST", fallback: t("engines.providers.listFailed") },
      );
      return (await response.json()) as FreeModels;
    },
  });
  const sourceLine = freeModels.isPending
    ? t("engines.providers.freeModelsLoading")
    : freeModelsSourceText(freeModels.data?.source ?? "fallback", t);
  const freeOptions = [
    ...new Set([
      FREE_ROUTER,
      ...(freeModels.data?.models ?? []),
      ...(model.trim() ? [model.trim()] : []), // what the file holds stays choosable, so opening the card changes nothing
    ]),
  ];

  const settings = { baseUrl: address, model };
  const settingsChanged = address !== card.baseUrl || model !== card.model;
  const ready = !card.needsKey || card.keySaved;

  const done = (message: string) => {
    setSaid(message);
    onChanged();
  };

  const toggle = useMutation({
    mutationFn: async (on: boolean) => {
      if (on && (!ready || !model.trim())) {
        setWantOn(true);
        setSaid(null);
        return;
      }
      await put(
        card.id,
        "",
        { enabled: on, ...(on ? settings : {}) },
        t("engines.providers.changeFailed"),
      );
      setWantOn(false);
      done(t("engines.providers.settingsSaved"));
    },
  });
  const saveKey = useMutation({
    mutationFn: async () => {
      const value = key;
      setKey("");
      await put(
        card.id,
        "/key",
        { key: value },
        t("engines.providers.keySaveFailed"),
      );
      if (wantOn && model.trim()) {
        await put(
          card.id,
          "",
          { enabled: true, ...settings },
          t("engines.providers.changeFailed"),
        );
        setWantOn(false);
        // D286: Save also tests, so "turn on, paste, Save" is the whole job and the card says at once whether it works.
        const response = await call(
          `${PROVIDERS_PATH}/${encodeURIComponent(card.id)}/test`,
          { method: "POST", fallback: t("engines.providers.testFailed") },
        ).catch(() => null);
        setCheck(response ? ((await response.json()) as Check) : null);
      }
      setSaid(null);
      onChanged();
    },
  });
  const removeKey = useMutation({
    mutationFn: async () => {
      await call(`${PROVIDERS_PATH}/${encodeURIComponent(card.id)}/key`, {
        method: "DELETE",
        fallback: t("engines.providers.keyRemoveFailed"),
      });
      setWantOn(false);
      done(t("engines.providers.keyRemoved"));
    },
  });
  const saveSettings = useMutation({
    mutationFn: async () => {
      const on = card.enabled || (wantOn && ready);
      await put(
        card.id,
        "",
        { enabled: on, ...settings },
        t("engines.providers.saveFailed"),
      );
      if (on) setWantOn(false);
      done(t("engines.providers.settingsSaved"));
    },
  });
  const choose = useMutation({
    mutationFn: async (members: string[]) => {
      await put(card.id, "", { members }, t("engines.providers.changeFailed"));
      done(t("engines.providers.settingsSaved"));
    },
  });
  const load = useMutation({
    mutationFn: async () => {
      const response = await call(
        `${PROVIDERS_PATH}/${encodeURIComponent(card.id)}/models`,
        { method: "POST", fallback: t("engines.providers.listFailed") },
      );
      return (await response.json()) as Check & {
        models: string[];
        address?: string;
      };
    },
    onSuccess: (result) => {
      // D377: Ollama answered at the bridge, not at the address the card holds: that is the one Save then writes.
      if (card.id === "ollama" && result.ok && result.address)
        setAddress(result.address);
      setModels(result.models);
      setCheck(result.ok ? null : result);
      setSaid(result.ok ? modelsLoadedText(result.models.length, t) : null);
    },
  });
  const test = useMutation({
    mutationFn: async () => {
      setCheck(null);
      const response = await call(
        `${PROVIDERS_PATH}/${encodeURIComponent(card.id)}/test`,
        { method: "POST", fallback: t("engines.providers.testFailed") },
      );
      return (await response.json()) as Check;
    },
    onSuccess: (result) => {
      setSaid(null);
      setCheck(result);
    },
  });

  const busy =
    toggle.isPending ||
    saveKey.isPending ||
    removeKey.isPending ||
    saveSettings.isPending;
  const failure =
    toggle.error ??
    saveKey.error ??
    removeKey.error ??
    saveSettings.error ??
    load.error ??
    test.error;
  const on = card.enabled;
  const needsKeyNow = wantOn && card.needsKey && !card.keySaved;
  const needsSettingsNow = wantOn && !needsKeyNow && !card.enabled;
  const canTest = !locked && ready && card.model !== "" && !settingsChanged;
  const state: "on" | "key" | "off" | "blocked" =
    card.blocked !== null
      ? "blocked"
      : on
        ? "on"
        : wantOn || (card.needsKey && !card.keySaved)
          ? "key"
          : "off";
  const stateLabel = {
    on: t("engines.page.on"),
    key: t("engines.page.needsKey"),
    off: t("engines.page.off"),
    blocked: t("engines.page.unavailable"),
  }[state];
  const [more, setMore] = useState(false);
  const warnings = card.cloud && card.blocked === null;

  return (
    <article
      aria-label={text.name}
      className="fde-card"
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
      <p className="fde-mono" data-testid="provider-today">
        {usageToday > 0
          ? t("engines.page.usageToday", {
              count: formatNumber(usageToday, language),
            })
          : t("engines.page.noUsage")}
      </p>
      {card.blocked === "paid" ? (
        <p className="fde-blurb" role="note">
          {t("engines.page.paidWhy")}
        </p>
      ) : card.blocked === "no_price" ? (
        <p className="fde-blurb" role="note">
          {t("engines.page.noPriceWhy")}
        </p>
      ) : card.blocked === "trial_needs_card" ? (
        <p className="fde-blurb" role="note">
          {usersText(card, t)}
        </p>
      ) : null}
      {needsKeyNow ? (
        <>
          <div className="fde-key">
            <Input
              aria-label={t("triggers.key")}
              autoComplete="off"
              disabled={locked}
              id={`${ids}-key`}
              onChange={(event) => setKey(event.target.value)}
              placeholder={t("engines.providers.keyPlaceholder")}
              spellCheck={false}
              type="password"
              value={key}
            />
            <Button
              disabled={locked || busy || key.trim() === ""}
              onClick={() => saveKey.mutate()}
            >
              {t("settings.save")}
            </Button>
          </div>
          {warnings ? (
            <p className="fde-blurb text-duet-amber" role="note">
              {card.tag === "router"
                ? t("engines.providers.routerWarning")
                : t("engines.providers.cloudWarning")}
            </p>
          ) : null}
        </>
      ) : null}
      {needsSettingsNow ? (
        <p className="fde-blurb" role="status">
          {t("engines.providers.notOnSettings")}
        </p>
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

      {card.blocked === null ? (
        <div className="fde-actions">
          {on ? (
            <Button
              disabled={!canTest || test.isPending}
              onClick={() => test.mutate()}
            >
              {t("engines.providers.test")}
            </Button>
          ) : (
            <Button
              disabled={locked || busy || wantOn}
              onClick={() => toggle.mutate(true)}
            >
              {t("engines.page.turnOn")}
            </Button>
          )}
          {settingsChanged && ready ? (
            <Button
              disabled={locked || busy || model.trim() === ""}
              onClick={() => saveSettings.mutate()}
              variant="outline"
            >
              {t("engines.providers.saveSettings")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {card.blocked === null ? (
        <details
          className="fde-details"
          onToggle={(event) => setMore(event.currentTarget.open)}
          open={more || needsSettingsNow}
        >
          <summary>{t("engines.page.details")}</summary>
          <div className="fde-details-body">
            <p className="fde-blurb">{usersText(card, t)}</p>
            {card.tag === "router" ? (
              <p className="fde-blurb" role="note">
                {t("engines.providers.routerAdvanced")}
              </p>
            ) : null}
            {warnings ? (
              <>
                {needsKeyNow ? null : (
                  <p className="fde-blurb text-duet-amber" role="note">
                    {card.tag === "router"
                      ? t("engines.providers.routerWarning")
                      : t("engines.providers.cloudWarning")}
                  </p>
                )}
                {card.tag === "free" ? (
                  <p className="fde-blurb">{t("engines.providers.freeNote")}</p>
                ) : null}
                {card.id === "kilo" ? (
                  <p className="fde-blurb text-duet-amber" role="note">
                    {t("engines.providers.kiloData")}
                  </p>
                ) : null}
                {card.id === "zai" ? (
                  <p className="fde-blurb text-duet-amber" role="note">
                    {t("engines.providers.zaiData")}
                  </p>
                ) : null}
                {card.id === "google" ? (
                  <p className="fde-blurb text-duet-amber" role="note">
                    {t("engines.providers.googleData")}
                  </p>
                ) : null}
                {card.id === "google" && model.endsWith("-live") ? (
                  <p className="fde-blurb" role="note">
                    {t("engines.providers.liveNote")}
                  </p>
                ) : null}
              </>
            ) : null}
            {card.useFor && card.enabled ? (
              <fieldset className="grid gap-1.5" disabled={locked || busy}>
                <legend className="type-label text-duet-ink-2">
                  {t("engines.providers.useFor")}
                </legend>
                {card.useFor.available.map((id) => {
                  const ticked = card.useFor?.chosen.includes(id) ?? false;
                  const warning = ticked ? warningFor(id, t) : null;
                  return (
                    <div key={id}>
                      <label className="type-label flex items-center gap-2">
                        <input
                          checked={ticked}
                          onChange={() => {
                            const now = card.useFor?.chosen ?? [];
                            choose.mutate(
                              ticked
                                ? now.filter((item) => item !== id)
                                : [...now, id],
                            );
                          }}
                          type="checkbox"
                        />
                        {memberName(id)}
                      </label>
                      {warning ? (
                        <p
                          className="type-label ml-6 text-duet-amber"
                          role="note"
                        >
                          {warning}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
                {card.useFor.chosen.length === 0 ? (
                  <p className="type-label text-duet-ink-2">
                    {t("engines.providers.useForNone")}
                  </p>
                ) : null}
              </fieldset>
            ) : null}
            <label className="grid gap-1" htmlFor={`${ids}-address`}>
              <span className="type-label text-duet-ink-2">
                {t("engines.providers.address")}
              </span>
              <Input
                disabled={locked || card.addressFixed}
                id={`${ids}-address`}
                onChange={(event) => setAddress(event.target.value)}
                placeholder={text.addressPlaceholder}
                value={address}
              />
            </label>
            {card.tag === "router" ? (
              <p className="fde-blurb">
                {t("engines.providers.routerAddress")}
              </p>
            ) : null}
            {freeChoice ? (
              <div className="grid gap-1">
                <label
                  className="type-label text-duet-ink-2"
                  htmlFor={`${ids}-model`}
                >
                  {t("admin.credentials.model")}
                </label>
                <select
                  className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  disabled={locked}
                  id={`${ids}-model`}
                  onChange={(event) => setModel(event.target.value)}
                  value={model.trim() || FREE_ROUTER}
                >
                  {freeOptions.map((name) => (
                    <option key={name} value={name}>
                      {name === FREE_ROUTER
                        ? t("engines.providers.freeRouterLabel")
                        : name}
                    </option>
                  ))}
                </select>
                {sourceLine ? <p className="fde-blurb">{sourceLine}</p> : null}
                <p className="fde-blurb">
                  {t("engines.providers.freeModelsNote")}
                </p>
              </div>
            ) : (
              <div className="grid gap-1">
                <label
                  className="type-label text-duet-ink-2"
                  htmlFor={`${ids}-model`}
                >
                  {t("admin.credentials.model")}
                </label>
                <div className="flex gap-2">
                  <Input
                    disabled={locked}
                    id={`${ids}-model`}
                    list={`${ids}-models`}
                    onChange={(event) => setModel(event.target.value)}
                    value={model}
                  />
                  <datalist id={`${ids}-models`}>
                    {models.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                  <Button
                    disabled={locked || load.isPending || !ready}
                    onClick={() => load.mutate()}
                    variant="outline"
                  >
                    {t("engines.providers.loadList")}
                  </Button>
                </div>
              </div>
            )}
            {card.needsKey && card.keySaved ? (
              <div className="flex items-center justify-between gap-2">
                <p className="type-label text-duet-green">
                  {t("engines.providers.keySaved")}
                </p>
                <Button
                  disabled={locked || busy}
                  onClick={() => removeKey.mutate()}
                  variant="outline"
                >
                  {t("admin.boundaries.remove")}
                </Button>
              </div>
            ) : null}
            {on ? (
              <div>
                <Button
                  disabled={locked || busy}
                  onClick={() => toggle.mutate(false)}
                  variant="outline"
                >
                  {t("engines.page.turnOff")}
                </Button>
              </div>
            ) : null}
          </div>
        </details>
      ) : null}
    </article>
  );
}

export function EngineProviders({
  reading,
  onChanged,
}: {
  reading: EnginesReading;
  onChanged: () => void;
}) {
  const { t } = useAppLanguage();
  const cards = reading.providers ?? [];
  const agents = useQuery({
    ...agentListQueryOptions(),
    enabled: cards.length > 0 && !reading.reason,
  });
  // D286: today's use per card, read from the usage reading the Usage section already asks for (the same cache).
  const usage = useQuery({
    ...tokensQueryOptions(t),
    enabled: cards.length > 0 && !reading.reason,
    staleTime: 30_000,
  });
  const memberName = (id: string) =>
    agents.data?.find((agent) => agent.id === id)?.name ?? id;
  if (reading.reason || cards.length === 0) return null;

  const locked = reading.providersLocked === "file_is_yours";
  const usable = reading.canChange === true && !locked;
  const block = reading.cannotChange ?? null;
  const ordered = PROVIDER_ORDER.flatMap((id) =>
    cards.filter((card) => card.id === id),
  );
  const todayOf = (id: string) =>
    (usage.data?.engines ?? [])
      .filter(
        (row) => row.engine === `${id}-assist` || row.engine === `${id}-member`,
      )
      .reduce(
        (sum, row) => sum + row.today.inputTokens + row.today.outputTokens,
        0,
      );
  return (
    <section aria-labelledby="fde-cards-title">
      <h2 className="fde-h" id="fde-cards-title">
        {t("engines.page.cardsTitle")}
      </h2>
      {locked ? (
        <p className="mb-3 text-duet-ink-2 text-sm">
          {t("engines.providers.lockedOwnFile")}
        </p>
      ) : null}
      {!usable && !locked && block && block !== "choices_unreadable" ? (
        <p className="mb-3 text-duet-ink-2 text-sm">{blockText(block, t)}</p>
      ) : null}
      <ul className="fde-grid">
        {ordered.map((card) => (
          <li className="min-w-0" key={card.id}>
            {card.paid ? (
              <PaidCard
                basePath={PROVIDERS_PATH}
                call={(path, options) => panelCall(path, options, t)}
                canChange={usable}
                card={card}
                memberName={memberName}
                onChanged={onChanged}
                paid={card.paid}
              />
            ) : (
              <ProviderCard
                canChange={usable}
                card={card}
                memberName={memberName}
                onChanged={onChanged}
                usageToday={todayOf(card.id)}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
