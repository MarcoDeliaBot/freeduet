import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink } from "./ExternalLink";

/** The page the first run ends on: "Connect your AI" (D285). */
export const CONNECT_URL = "http://localhost:3010/settings/connect";
/** Where FreeDuet answers when it is already installed in Ubuntu (D289). */
export const APP_URL = "http://localhost:3010";

export type StepState =
  | "pending"
  | "running"
  | "done"
  | "skipped"
  | "waiting"
  | "failed";
export type StepId =
  | "check"
  | "source"
  | "wsl"
  | "restart"
  | "ubuntu-user"
  | "freeduet"
  | "service"
  | "open";
export type Snapshot = {
  steps: { id: StepId; title: string; state: StepState; detail: string }[];
  findings: { area: string; state: string; detail: string }[];
  admin_prompt: boolean;
  outcome: string | null;
  exit_code: number | null;
  failed_step: StepId | null;
  reason: string | null;
  distro: string;
  log_path: string | null;
};

const MARK: Record<StepState, string> = {
  pending: "·",
  running: "…",
  done: "✓",
  skipped: "–",
  waiting: "!",
  failed: "✕",
};
const WORD: Record<StepState, string> = {
  pending: "Not yet",
  running: "Working",
  done: "Done",
  skipped: "Nothing to do",
  waiting: "Waiting for you",
  failed: "Stopped",
};

/**
 * The guided install on Windows (D288): look at the computer, then each step with its own line and
 * state. The script does the work; this window says what is happening, in plain words, and keeps
 * every password and every Windows prompt with the person.
 */
export function FirstRun({
  installed,
  updateAvailable = false,
}: {
  installed: boolean;
  updateAvailable?: boolean;
}) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState<"check" | "install" | null>(null);
  const [service, setService] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(installed);
  const started = useRef(false);

  const run = useCallback(async (mode: "check" | "install", svc: boolean) => {
    setBusy(mode);
    setError(null);
    try {
      const result = await invoke<Snapshot>(`first_run_${mode}`, {
        service: svc,
      });
      setSnap(result);
      if (mode === "install" && result.exit_code === 0) setReady(true);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  }, []);

  useEffect(() => {
    let off: (() => void) | undefined;
    let gone = false;
    listen<Snapshot>("first-run", (event) => setSnap(event.payload)).then(
      (unlisten) => {
        if (gone) unlisten();
        else off = unlisten;
      },
    );
    return () => {
      gone = true;
      off?.();
    };
  }, []);

  useEffect(() => {
    if (started.current || installed) return;
    started.current = true;
    void run("check", false);
  }, [installed, run]);

  const failed = snap?.steps.find((s) => s.state === "failed");
  const waiting = snap?.steps.find((s) => s.state === "waiting");
  // D289: FreeDuet is already installed in that Ubuntu. Nothing was changed; open it, never install a second copy.
  const already = snap?.outcome === "already-installed";

  if (ready && !busy) {
    return (
      <main className="fdr">
        <section className="fdr-sheet" aria-labelledby="fdr-title">
          <h1 id="fdr-title">FreeDuet is installed</h1>
          <p className="fdr-lead">
            It runs inside Ubuntu on this computer. Open it to connect your AI.
            {updateAvailable &&
              " This installer carries a newer FreeDuet: Update puts its files over the old ones and keeps your settings and data."}
          </p>
          <div className="fdr-actions">
            <ExternalLink className="fdr-primary" href={CONNECT_URL}>
              Open FreeDuet
            </ExternalLink>
            {updateAvailable && (
              <button
                type="button"
                className="fdr-quiet"
                onClick={() => {
                  setReady(false);
                  void run("install", service);
                }}
              >
                Update FreeDuet
              </button>
            )}
            <button
              type="button"
              className="fdr-quiet"
              onClick={() => {
                setReady(false);
                void run("check", service);
              }}
            >
              Check this computer again
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="fdr">
      <section className="fdr-sheet" aria-labelledby="fdr-title">
        <h1 id="fdr-title">Install FreeDuet on this computer</h1>
        <p className="fdr-lead">
          First this window looks at your computer. Then it does what is
          missing, one step at a time, and shows each one here.
        </p>

        <ol className="fdr-steps" aria-live="polite">
          {(snap?.steps ?? []).map((step) => (
            <li key={step.id} data-state={step.state}>
              <span className="fdr-mark" aria-hidden="true">
                {MARK[step.state]}
              </span>
              <span className="fdr-step-text">
                <strong>{step.title}</strong>
                <span className="fdr-state">{WORD[step.state]}</span>
                {step.detail && (
                  <span className="fdr-detail">{step.detail}</span>
                )}
              </span>
            </li>
          ))}
        </ol>

        {snap && snap.findings.length > 0 && (
          <details className="fdr-findings">
            <summary>What was found on this computer</summary>
            <ul>
              {snap.findings.map((f) => (
                <li key={`${f.area}-${f.detail}`}>
                  <strong>{f.area}</strong> {f.state}: {f.detail}
                </li>
              ))}
            </ul>
          </details>
        )}

        {failed && (
          <div className="fdr-problem" role="alert">
            <strong>{failed.title} did not finish.</strong>
            <span>{failed.detail || snap?.reason}</span>
          </div>
        )}
        {error && (
          <div className="fdr-problem" role="alert">
            <span>{error}</span>
          </div>
        )}

        {!busy && already && (
          <p className="fdr-note" role="status">
            {snap?.reason ??
              "FreeDuet is already installed in Ubuntu on this computer."}{" "}
            Nothing was installed or changed.
          </p>
        )}

        {!busy &&
          snap &&
          !failed &&
          !waiting &&
          !already &&
          snap.admin_prompt && (
            <p className="fdr-note">
              Windows will ask for your permission once, in its own window, to
              turn on its Linux part (WSL 2). Answer it yourself. This app never
              sees your Windows password and never answers it for you.
            </p>
          )}
        {waiting?.id === "restart" && (
          <p className="fdr-note">
            Restart Windows now. Then open FreeDuet from the Start menu: this
            window finds what is in place and carries on from there.
          </p>
        )}
        {waiting?.id === "ubuntu-user" && (
          <p className="fdr-note">
            Open Ubuntu, choose a user name and a password in its own window,
            close it, and come back. You choose them; this app never sees them.
          </p>
        )}

        {!busy &&
          !failed &&
          !waiting &&
          !already &&
          snap?.outcome !== "restart" && (
            <label className="fdr-tick">
              <input
                type="checkbox"
                checked={service}
                onChange={(e) => setService(e.target.checked)}
              />
              Start FreeDuet by itself every time Ubuntu starts
            </label>
          )}

        <div className="fdr-actions">
          {busy && (
            <button type="button" className="fdr-primary" disabled>
              {busy === "check" ? "Looking at your computer…" : "Installing…"}
            </button>
          )}
          {!busy && failed && (
            <>
              <button
                type="button"
                className="fdr-primary"
                onClick={() =>
                  void run(
                    failed.id === "check" || failed.id === "source"
                      ? "check"
                      : "install",
                    service,
                  )
                }
              >
                Try this step again
              </button>
              {snap?.log_path && (
                <button
                  type="button"
                  className="fdr-quiet"
                  onClick={() =>
                    void invoke("first_run_show_log", { path: snap.log_path })
                  }
                >
                  Show the log file
                </button>
              )}
            </>
          )}
          {!busy && !failed && waiting?.id === "restart" && (
            <button
              type="button"
              className="fdr-primary"
              onClick={() => void run("check", service)}
            >
              Check again
            </button>
          )}
          {!busy && !failed && waiting?.id === "ubuntu-user" && (
            <>
              <button
                type="button"
                className="fdr-quiet"
                onClick={() =>
                  void invoke("first_run_open_ubuntu", {
                    distro: snap?.distro,
                  }).catch((e) => setError(String(e)))
                }
              >
                Open Ubuntu
              </button>
              <button
                type="button"
                className="fdr-primary"
                onClick={() => void run("install", service)}
              >
                I created my user: continue
              </button>
            </>
          )}
          {!busy && !failed && waiting?.id === "freeduet" && (
            <button
              type="button"
              className="fdr-primary"
              onClick={() => void run("install", service)}
            >
              Continue
            </button>
          )}
          {!busy && already && (
            <ExternalLink className="fdr-primary" href={APP_URL}>
              Open FreeDuet
            </ExternalLink>
          )}
          {!busy &&
            snap &&
            !failed &&
            !waiting &&
            !already &&
            snap.outcome !== "restart" && (
              <button
                type="button"
                className="fdr-primary"
                onClick={() => void run("install", service)}
              >
                Install FreeDuet
              </button>
            )}
        </div>

        {snap?.log_path && (
          <p className="fdr-log">
            Log file, to send if something goes wrong: {snap.log_path}
          </p>
        )}
        {!busy && (
          <button
            type="button"
            className="fdr-link"
            onClick={() =>
              void invoke("first_run_skip").then(() => setReady(true))
            }
          >
            FreeDuet is already installed on this computer
          </button>
        )}
      </section>
    </main>
  );
}
