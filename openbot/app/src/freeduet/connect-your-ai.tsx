import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useId, useState } from "react";
import { PageEmpty } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { tryClient } from "@/lib/client";
import { deploymentCapabilitiesQueryOptions } from "@/lib/deployment/queries";
import {
  type CheckAnswer,
  type CheckOutcome,
  checkOutcome,
  OUTCOME_TONE,
  outcomeWordsOf,
  SIGN_IN_COMMAND,
} from "./claude-connect";
import {
  countLabel,
  KEY_MODELS,
  KEY_PAGES,
  ollamaLook,
  TILES,
  type Tile,
  type TileId,
  tagLabel,
  tileName,
} from "./connect-tiles";
import "./connect-your-ai.css";
import { PROVIDERS_PATH, panelCall } from "./engines-providers";
import {
  checkText,
  type ProviderId,
  type ProviderView,
} from "./engines-providers-text";
import { enginesQueryOptions } from "./engines-section";
import {
  blockText,
  type EnginesReading,
  engineReasonText,
} from "./engines-text";
import type { MessageId } from "./i18n/catalogs";
import { type T, useAppLanguage } from "./i18n/provider";
import { LightPageShell } from "./light/light-page";

/**
 * "Connect your AI" (D285, phase 1 of docs/design/connect-your-ai.md): one page, shown from Settings and from the card that says
 * Claude is not connected. Seven tiles; the one chosen shows on the right what to do, in numbered steps, with one main button and
 * one note.
 *
 * THE PAGE HOLDS NO TRUTH OF ITS OWN. It reads the Engines page's reading and writes through the Engines page's routes, so the same
 * guards decide who may (D106) and a phone or a remote session sees the status and cannot change anything. A key is typed into a
 * password field, sent once, and the field is emptied: the page never receives it back. Nothing paid is switched on here: the
 * cards used are the free ones, and the server refuses a paid one. There is no sign-in code in phase 1: the page never types a
 * password and never reads the provider's page, it only opens it.
 */

const KEY_PAGE_NAME: Partial<Record<ProviderId, string>> = {
  google: "Gemini",
  zai: "GLM",
};

function cardOf(
  reading: EnginesReading | undefined,
  id: ProviderId,
): ProviderView | undefined {
  return reading?.providers?.find((card) => card.id === id);
}

/** One external link that opens the provider's own page in a new tab. */
function PageLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      className="fdc-link"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {children}
    </a>
  );
}

/**
 * A key card in four moves: open the provider's key page, paste the key and press Save, and the page turns the provider on with
 * the one suggested model; Save tests it when `testOnSave` says so, else the person presses Test. The key goes only to
 * `PUT /providers/:id/key`.
 */
function KeyFlow({
  provider,
  card,
  canChange,
  testOnSave,
  onChanged,
}: {
  provider: ProviderId;
  card: ProviderView;
  canChange: boolean;
  testOnSave: boolean;
  onChanged: () => void;
}) {
  const { t } = useAppLanguage();
  const ids = useId();
  const [key, setKey] = useState("");
  const [check, setCheck] = useState<{ ok: boolean; code: string } | null>(
    null,
  );
  const path = `${PROVIDERS_PATH}/${encodeURIComponent(provider)}`;
  const runTest = async () => {
    const response = await panelCall(
      `${path}/test`,
      { method: "POST", fallback: t("engines.providers.testFailed") },
      t,
    );
    setCheck((await response.json()) as { ok: boolean; code: string });
  };
  const save = useMutation({
    mutationFn: async () => {
      const value = key;
      setKey("");
      setCheck(null);
      await panelCall(
        `${path}/key`,
        {
          method: "PUT",
          body: { key: value },
          fallback: t("engines.providers.keySaveFailed"),
        },
        t,
      );
      await panelCall(
        path,
        {
          method: "PUT",
          body: {
            enabled: true,
            baseUrl: card.baseUrl,
            model: card.model || KEY_MODELS[provider] || "",
          },
          fallback: t("engines.providers.changeFailed"),
        },
        t,
      );
      onChanged();
      if (testOnSave) await runTest();
    },
  });
  const test = useMutation({ mutationFn: runTest });
  const remove = useMutation({
    mutationFn: async () => {
      await panelCall(
        `${path}/key`,
        {
          method: "DELETE",
          fallback: t("engines.providers.keyRemoveFailed"),
        },
        t,
      );
      setCheck(null);
      onChanged();
    },
  });
  const failure = save.error ?? test.error ?? remove.error;
  const busy = save.isPending || remove.isPending;
  return (
    <div className="fdc-flow">
      {card.keySaved ? (
        <div className="fdc-row">
          <p className="fdc-ok" role="status">
            {t("engines.providers.keySaved")}
          </p>
          <Button
            disabled={!canChange || busy}
            onClick={() => remove.mutate()}
            variant="outline"
          >
            {t("admin.boundaries.remove")}
          </Button>
        </div>
      ) : (
        <div className="fdc-row">
          <label className="sr-only" htmlFor={`${ids}-key`}>
            {t("triggers.key")}
          </label>
          <Input
            autoComplete="off"
            disabled={!canChange}
            id={`${ids}-key`}
            onChange={(event) => setKey(event.target.value)}
            placeholder={t("engines.providers.keyPlaceholder")}
            spellCheck={false}
            type="password"
            value={key}
          />
          <Button
            data-testid="connect-save"
            disabled={!canChange || busy || key.trim() === ""}
            onClick={() => save.mutate()}
          >
            {t("settings.save")}
          </Button>
        </div>
      )}
      {!testOnSave && card.keySaved ? (
        <Button
          data-testid="connect-test"
          disabled={!canChange || test.isPending || !card.enabled}
          onClick={() => test.mutate()}
          variant="outline"
        >
          {t("engines.providers.test")}
        </Button>
      ) : null}
      {check ? (
        <p
          className={check.ok ? "fdc-ok" : "fdc-bad"}
          data-testid="connect-check"
          role="status"
        >
          {checkText(check.code, t)}
        </p>
      ) : null}
      {failure ? (
        <p className="fdc-bad" role="alert">
          {failure.message}
        </p>
      ) : null}
    </div>
  );
}

/** Claude today (docs/design/first-start.md section 5): Claude's own program signs in, in a terminal; FreeDuet only looks again. */
function ClaudeFlow({
  reading,
  canChange,
}: {
  reading: EnginesReading | undefined;
  canChange: boolean;
}) {
  const { t } = useAppLanguage();
  const capabilities = useQuery(deploymentCapabilitiesQueryOptions());
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [copied, setCopied] = useState(false);
  const connected = reading?.engines.some(
    (engine) => engine.id === "claude-code" && engine.state === "ready",
  );
  const check = useMutation({
    mutationFn: async () => {
      try {
        const response = await tryClient("/api/freeduet/engines/claude/check", {
          method: "POST",
        });
        let body: Partial<CheckAnswer> | null = null;
        try {
          body = (await response.json()) as Partial<CheckAnswer>;
        } catch {
          // Not JSON: the outcome says the engine did not answer.
        }
        setOutcome(checkOutcome(response.status, body));
      } catch {
        setOutcome("no_engine");
      }
    },
  });
  if (capabilities.data?.deployment === "hosted")
    return (
      <p className="fdc-bad" role="status">
        {outcomeWordsOf("hosted", t)}
      </p>
    );
  return (
    <div className="fdc-flow">
      {connected ? (
        <p className="fdc-ok" role="status">
          {t("connect.claude.connected")}
        </p>
      ) : null}
      <pre className="fdc-command" data-testid="connect-command">
        {SIGN_IN_COMMAND}
      </pre>
      <div className="fdc-row fdc-wrap">
        <Button
          disabled={!canChange}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(SIGN_IN_COMMAND);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
          variant="outline"
        >
          {copied ? t("claude.copied") : t("claude.copy")}
        </Button>
        <Button
          data-testid="connect-claude-check"
          disabled={!canChange || check.isPending}
          onClick={() => check.mutate()}
        >
          {check.isPending ? t("claude.checking") : t("claude.checkAgain")}
        </Button>
      </div>
      {outcome ? (
        <p className={OUTCOME_TONE[outcome]} role="status">
          {outcomeWordsOf(outcome, t, false)}
        </p>
      ) : null}
    </div>
  );
}

/** "I have none": Ollama on this computer when it is there, else OpenRouter's free models with a free key. */
function FreeFlow({
  reading,
  canChange,
  onChanged,
}: {
  reading: EnginesReading | undefined;
  canChange: boolean;
  onChanged: () => void;
}) {
  const { t } = useAppLanguage();
  const ollama = cardOf(reading, "ollama");
  const router = cardOf(reading, "openrouter");
  // A look is a request to the Engines page's own route, so only a person who may change an engine can ask it.
  const look = useQuery({
    queryKey: ["freeduet", "connect", "ollama-look"],
    enabled: canChange && !!ollama && !ollama.enabled,
    staleTime: 0,
    queryFn: async () => {
      const response = await tryClient(`${PROVIDERS_PATH}/ollama/models`, {
        method: "POST",
      });
      const body = await response.json().catch(() => null);
      // D377: the address that answered (the stock one, or the bridge on the Docker host), so Use saves that one.
      const said = (body as { address?: unknown } | null)?.address;
      return {
        ...ollamaLook(response.status, body),
        address: typeof said === "string" ? said : undefined,
      };
    },
  });
  const use = useMutation({
    mutationFn: async (model: string) => {
      await panelCall(
        `${PROVIDERS_PATH}/ollama`,
        {
          method: "PUT",
          body: {
            enabled: true,
            baseUrl: look.data?.address ?? ollama?.baseUrl,
            model,
          },
          fallback: t("engines.providers.changeFailed"),
        },
        t,
      );
      onChanged();
    },
  });
  if (!ollama || !router)
    return (
      <p className="fdc-muted" role="status">
        {t("connect.free.noCards")}
      </p>
    );
  if (ollama.enabled)
    return (
      <p className="fdc-ok" data-testid="connect-ollama-on" role="status">
        {t("connect.free.ollamaOn")}
      </p>
    );
  const found = look.data?.state === "found" ? look.data : null;
  return (
    <div className="fdc-flow">
      {look.isFetching ? (
        <p className="fdc-muted" role="status">
          {t("connect.free.looking")}
        </p>
      ) : null}
      {found ? (
        <>
          <p
            className="fdc-ok"
            data-testid="connect-ollama-found"
            role="status"
          >
            {t("connect.free.found")}
          </p>
          <Button
            data-testid="connect-ollama-use"
            disabled={!canChange || use.isPending}
            onClick={() => use.mutate(found.model)}
          >
            {t("connect.free.useOllama")}
          </Button>
        </>
      ) : null}
      {look.data?.state === "no_model" ? (
        <p className="fdc-muted" role="status">
          {t("connect.free.noModel")}
        </p>
      ) : null}
      {use.error ? (
        <p className="fdc-bad" role="alert">
          {use.error.message}
        </p>
      ) : null}
      {!found && !look.isFetching ? (
        <>
          <p className="fdc-muted" data-testid="connect-ollama-missing">
            {look.data?.state === "no_model" ? null : t("connect.free.missing")}{" "}
            <PageLink href={KEY_PAGES.ollama}>
              {t("connect.free.installOllama")}
            </PageLink>
          </p>
          <div className="fdc-row fdc-wrap">
            <Button
              disabled={!canChange || look.isFetching}
              onClick={() => look.refetch()}
              variant="outline"
            >
              {t("connect.free.lookAgain")}
            </Button>
            <PageLink href={KEY_PAGES.openrouter}>
              {t("connect.free.openRouter")}
            </PageLink>
          </div>
          <KeyFlow
            canChange={canChange}
            card={router}
            onChanged={onChanged}
            provider="openrouter"
            testOnSave
          />
          {CLOUD_NOTES.map((id) => (
            <p
              className="fdc-note"
              data-testid="connect-cloud-note"
              key={id}
              role="note"
            >
              {t(id)}
            </p>
          ))}
        </>
      ) : null}
    </div>
  );
}

/** What the free cloud option says about itself; shown only with the cloud options. */
const CLOUD_NOTES: MessageId[] = [
  "connect.free.members",
  "engines.providers.cloudWarning",
];

type Detail = {
  steps: MessageId[];
  note: MessageId[];
};

/** The numbered steps and the notes of each tile (the words are in the catalogues; the English is the source). */
const DETAILS: Record<TileId, Detail> = {
  claude: {
    steps: ["connect.claude.s1", "connect.claude.s2", "connect.claude.s3"],
    note: ["connect.claude.note", "connect.planTerms"],
  },
  chatgpt: { steps: [], note: ["connect.chatgpt.note", "connect.planTerms"] },
  gemini: {
    steps: ["connect.gemini.s1", "connect.gemini.s2", "connect.gemini.s3"],
    note: ["connect.gemini.note", "engines.providers.googleData"],
  },
  grok: { steps: [], note: ["connect.grok.note"] },
  glm: {
    steps: ["connect.glm.s1", "connect.glm.s2"],
    note: ["connect.glm.note", "engines.providers.zaiData"],
  },
  free: {
    steps: [],
    // The two cloud notes ("connect.free.members", "engines.providers.cloudWarning") are shown by FreeFlow, under the cloud
    // options only: next to a found Ollama they would read as if they were about Ollama (D387).
    note: ["connect.free.note"],
  },
  look: { steps: [], note: ["connect.look.note"] },
};

function Chosen({
  tile,
  reading,
  canChange,
  onChanged,
}: {
  tile: Tile;
  reading: EnginesReading | undefined;
  canChange: boolean;
  onChanged: () => void;
}) {
  const { t } = useAppLanguage();
  const detail = DETAILS[tile.id];
  const keyed =
    tile.id === "gemini" ? "google" : tile.id === "glm" ? "zai" : null;
  const keyCard = keyed ? cardOf(reading, keyed) : undefined;
  let main: ReactNode = null;
  if (tile.id === "claude")
    main = <ClaudeFlow canChange={canChange} reading={reading} />;
  else if (keyed && keyCard)
    main = (
      <>
        <PageLink href={KEY_PAGES[keyed]}>
          {t("connect.openKeyPage", {
            name: KEY_PAGE_NAME[keyed] ?? keyed,
          })}
        </PageLink>
        <KeyFlow
          canChange={canChange}
          card={keyCard}
          onChanged={onChanged}
          provider={keyed}
          testOnSave={tile.id === "glm"}
        />
      </>
    );
  else if (tile.id === "free")
    main = (
      <FreeFlow canChange={canChange} onChanged={onChanged} reading={reading} />
    );
  else if (tile.id === "chatgpt" || tile.id === "grok" || tile.id === "look")
    main = (
      <p className="fdc-muted" data-testid="connect-soon" role="status">
        {t(`connect.${tile.id}.soon` as MessageId)}
      </p>
    );
  return (
    <section
      aria-labelledby="fdc-chose"
      className="fdc-chosen"
      data-tile={tile.id}
      data-testid="connect-chosen"
    >
      <p className="fdc-eyebrow" id="fdc-chose">
        {t("connect.youChose")}
      </p>
      <h2 className="fdc-chosen-name">{tileName(tile, t)}</h2>
      {detail.steps.length > 0 ? (
        <ol className="fdc-steps">
          {detail.steps.map((id) => (
            <li key={id}>{t(id)}</li>
          ))}
        </ol>
      ) : null}
      {main}
      {detail.note.map((id) => (
        <p className="fdc-note" key={id} role="note">
          {t(id)}
        </p>
      ))}
    </section>
  );
}

function TileButton({
  tile,
  picked,
  on,
  onPick,
  t,
}: {
  tile: Tile;
  picked: boolean;
  on: boolean;
  onPick: () => void;
  t: T;
}) {
  return (
    <button
      aria-pressed={picked}
      className="fdc-tile"
      data-on={on || undefined}
      data-picked={picked || undefined}
      data-tile={tile.id}
      onClick={onPick}
      type="button"
    >
      <span className="fdc-tile-top">
        <strong>{tileName(tile, t)}</strong>
        <span className="fdc-tag" data-tag={tile.tag}>
          {tagLabel(tile.tag, t)}
        </span>
      </span>
      <small>{t(tile.line)}</small>
      <span className="fdc-count">
        {on ? `${t("connect.on")} · ` : ""}
        {countLabel(tile.count, t)}
      </span>
    </button>
  );
}

/** Is this tile's engine on now? Read from the engines the page already holds; "I have none" is on when Ollama or OpenRouter is. */
export function tileIsOn(
  id: TileId,
  reading: EnginesReading | undefined,
): boolean {
  const enabled = (provider: ProviderId) =>
    cardOf(reading, provider)?.enabled === true;
  switch (id) {
    case "claude":
      return (
        reading?.engines.some(
          (engine) => engine.id === "claude-code" && engine.state === "ready",
        ) ?? false
      );
    case "gemini":
      return enabled("google");
    case "glm":
      return enabled("zai");
    case "free":
      return enabled("ollama") || enabled("openrouter");
    default:
      return false;
  }
}

/** D286: the chat's card opens this page on the tile the person pressed (`?tile=glm`); anything else is Claude, as before. */
function tileFromAddress(): TileId {
  try {
    const wanted = new URLSearchParams(window.location.search).get("tile");
    return TILES.find((item) => item.id === wanted)?.id ?? "claude";
  } catch {
    return "claude";
  }
}

/** The page's body, drawn from a reading. Split from the route so a test can draw it with a reading of its own. */
export function ConnectYourAiBody({
  reading,
  onChanged,
}: {
  reading: EnginesReading | undefined;
  onChanged: () => void;
}) {
  const { t } = useAppLanguage();
  const [picked, setPicked] = useState<TileId>(tileFromAddress);
  const usable =
    reading?.canChange === true && reading.providersLocked !== "file_is_yours";
  const block = reading?.cannotChange ?? null;
  const tile = TILES.find((item) => item.id === picked) ?? TILES[0];
  return (
    <div className="fdc" data-testid="connect-your-ai">
      {reading && !usable ? (
        <p className="fdc-banner" data-testid="connect-readonly" role="status">
          {reading.providersLocked === "file_is_yours"
            ? t("engines.providers.lockedOwnFile")
            : block && block !== "choices_unreadable"
              ? blockText(block, t)
              : t("connect.readOnly")}
        </p>
      ) : null}
      <div className="fdc-layout">
        <ul aria-label={t("connect.tilesLabel")} className="fdc-tiles">
          {TILES.map((item) => (
            <li key={item.id}>
              <TileButton
                on={tileIsOn(item.id, reading)}
                onPick={() => {
                  setPicked(item.id);
                  // On a narrow screen the steps sit under the tiles: bring them into view.
                  setTimeout(() => {
                    if (window.matchMedia?.("(max-width: 899px)").matches)
                      document.getElementById("fdc-chose")?.scrollIntoView?.({
                        block: "start",
                        behavior: "smooth",
                      });
                  }, 0);
                }}
                picked={item.id === picked}
                t={t}
                tile={item}
              />
            </li>
          ))}
        </ul>
        <Chosen
          canChange={usable}
          onChanged={onChanged}
          reading={reading}
          tile={tile}
        />
      </div>
      <p className="fdc-foot">
        <Link to="/admin/engines">{t("connect.engineLink")}</Link>
      </p>
    </div>
  );
}

export function ConnectYourAi() {
  const { t } = useAppLanguage();
  const engines = useQuery(enginesQueryOptions(t));
  const reading = engines.data;
  return (
    <LightPageShell
      purpose={t("connect.purpose")}
      title={t("connect.title")}
      width="wide"
    >
      {engines.error ? (
        <p className="fdc-bad" role="alert">
          {t("engines.loadFailed")}
        </p>
      ) : null}
      {reading?.reason ? (
        <PageEmpty>{engineReasonText(reading.reason, t)}</PageEmpty>
      ) : (
        <ConnectYourAiBody
          onChanged={() => engines.refetch()}
          reading={reading}
        />
      )}
    </LightPageShell>
  );
}
