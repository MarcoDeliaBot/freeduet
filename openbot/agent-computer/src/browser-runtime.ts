import { type BrowserMode, browserModeFromEnv } from "./browser-mode";

export type BrowserRuntime = {
  backend: "managed" | "local-chrome";
  channel: "chromium" | "chrome" | "msedge";
  mode: BrowserMode;
  useVirtualDisplay: boolean;
  hostname?: "127.0.0.1";
  allowExec: boolean;
};

/** The same launch decision is used by profiles and the computer HTTP process. */
export function browserRuntimeFromEnv(
  env: Record<string, string | undefined>,
  platform: string = process.platform,
): BrowserRuntime {
  const backend = env.COMPUTER_BROWSER_BACKEND?.trim() || "managed";
  if (backend !== "managed" && backend !== "local-chrome") {
    throw new Error(
      "COMPUTER_BROWSER_BACKEND must be managed or local-chrome.",
    );
  }
  const local = backend === "local-chrome";
  /*
   * Which installed browser a local computer drives (D314): Google Chrome, or Microsoft Edge when the launcher found
   * no Chrome. Unset means Chrome, as before. Nothing else is accepted, so the value cannot name a program. It does
   * not apply to the managed backend, which always runs the bundled Chromium.
   */
  const localBrowser = env.COMPUTER_LOCAL_BROWSER?.trim() || "chrome";
  if (localBrowser !== "chrome" && localBrowser !== "msedge") {
    throw new Error("COMPUTER_LOCAL_BROWSER must be chrome or msedge.");
  }
  /*
   * Headed wherever a hosted computer runs, which is Linux: a container, a Kubernetes pod, the
   * desktop app's Podman machine. Headless Chromium is the browser bot checks are best at spotting
   * (it says `HeadlessChrome`, renders without a GPU path a person's browser has, and is missing what
   * a windowed browser has), and Cloudflare in front of ChatGPT, Canva and the like challenges it on
   * sight. The window goes to the in-container X server (`virtual-display.ts`), so nothing appears
   * anywhere and the live screen is unchanged. A developer running this directly on a Mac or Windows
   * keeps headless, where a headed default would open windows on their desktop.
   * `COMPUTER_BROWSER_MODE=headless` still chooses headless anywhere.
   */
  const mode = browserModeFromEnv(
    env.COMPUTER_BROWSER_MODE?.trim() ||
      (local || platform === "linux" ? "headed" : "headless"),
  );
  /*
   * Headed stays the default of a local Chrome (a person's own desktop, where a window is wanted).
   * Headless is allowed when asked for (D310): the browser-only computer the Windows launcher starts
   * for a member has no desktop to show a window on (section 5.4 of docs/design/windows-native.md).
   */
  return {
    backend,
    channel: local ? localBrowser : "chromium",
    mode,
    useVirtualDisplay: platform === "linux" && mode === "headed",
    ...(local ? { hostname: "127.0.0.1" as const } : {}),
    allowExec: !local,
  };
}
