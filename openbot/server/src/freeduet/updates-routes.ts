/**
 * `POST /api/freeduet/updates/check` (D379): the Configuration page's "Check for updates". Administrators
 * only. Nothing is checked unless the person presses the button: no timer, no call at start-up.
 *
 * The answer is the current release (`git describe --tags --always` in this folder, else `FREEDUET_VERSION`,
 * else "unknown"), the newest release on GitHub, and whether that one is later. The command shown to the
 * person is `bash scripts/update.sh`; nothing is updated here. At most one call to GitHub per 60 seconds: a
 * press inside that time gets the answer kept from the first, and so does a press while that call is running.
 * GitHub's own text is never passed on: a failure is one of three short reasons.
 */
import { execFile } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Hono, type MiddlewareHandler } from "hono";
import { type AppVariables, requireAdmin } from "../auth/guards";

export const UPDATE_COMMAND = "bash scripts/update.sh";
export const LATEST_RELEASE_URL =
  "https://api.github.com/repos/MarcoDeliaBot/freeduet/releases/latest";
const GIT_TIMEOUT_MS = 5_000;
const GITHUB_TIMEOUT_MS = 10_000;
const KEPT_MS = 60_000;
/** A release tag as the answer must name it: `v0.2.4` (or `v0.2`). Anything else is a bad answer. */
const RELEASE = /^v\d+\.\d+(\.\d+)?$/;
/** `git describe` on a release, with or without the commits after it: `v0.2.4` or `v0.2.4-123-gabc`. */
const DESCRIBED = /^(v\d+\.\d+(?:\.\d+)?)(?:-\d+-g[0-9a-f]+)?(?:-dirty)?$/;
/** `FREEDUET_VERSION` may be written with or without the `v`. */
const ENVIRONMENT_VERSION = /^v?(\d+\.\d+(?:\.\d+)?)$/;

export type UpdateFailure = "offline" | "github_error" | "bad_answer";

export type UpdateAnswer =
  | {
      ok: true;
      current: string;
      latest: string;
      newer: boolean;
      command: string;
    }
  | { ok: false; reason: UpdateFailure };

export type UpdateDeps = {
  /** Runs git with fixed arguments and no shell; resolves to its standard output. */
  runGit: (
    args: readonly string[],
    options: { cwd: string; timeout: number },
  ) => Promise<string>;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  environment: Record<string, string | undefined>;
  now: () => number;
  folder: string;
};

const execFileAsync = promisify(execFile);

const defaultDeps: UpdateDeps = {
  runGit: async (args, options) => {
    const { stdout } = await execFileAsync("git", [...args], {
      cwd: options.cwd,
      timeout: options.timeout,
      encoding: "utf8",
      windowsHide: true,
    });
    return String(stdout);
  },
  fetch: (url, init) => fetch(url, init),
  environment: process.env,
  now: () => Date.now(),
  folder: dirname(fileURLToPath(import.meta.url)),
};

/** The release part of the current version: `v0.2.4-123-gabc` is `v0.2.4`. Null when it names no release. */
async function currentVersion(deps: UpdateDeps): Promise<string | null> {
  let described = "";
  try {
    described = (
      await deps.runGit(["describe", "--tags", "--always"], {
        cwd: deps.folder,
        timeout: GIT_TIMEOUT_MS,
      })
    ).trim();
  } catch {
    described = "";
  }
  const fromGit = DESCRIBED.exec(described)?.[1];
  if (fromGit) return fromGit;
  const fromEnvironment = ENVIRONMENT_VERSION.exec(
    (deps.environment.FREEDUET_VERSION ?? "").trim(),
  )?.[1];
  return fromEnvironment ? `v${fromEnvironment}` : null;
}

/** Numeric order, so v0.10.0 is later than v0.9.1. A missing part counts as 0. */
export function isLater(candidate: string, than: string): boolean {
  const a = candidate.replace(/^v/, "").split(".").map(Number);
  const b = than.replace(/^v/, "").split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

async function latestRelease(
  deps: UpdateDeps,
): Promise<{ ok: true; tag: string } | { ok: false; reason: UpdateFailure }> {
  let text: string;
  try {
    const response = await deps.fetch(LATEST_RELEASE_URL, {
      // A fixed User-Agent is the only identifier sent: no cookie, no token, no address of the person.
      headers: { "User-Agent": "FreeDuet" },
      redirect: "error",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });
    if (!response.ok) return { ok: false, reason: "github_error" };
    text = await response.text();
  } catch {
    return { ok: false, reason: "offline" };
  }
  let tag: unknown;
  try {
    const body = JSON.parse(text) as { tag_name?: unknown };
    tag = body.tag_name;
  } catch {
    return { ok: false, reason: "bad_answer" };
  }
  if (typeof tag !== "string" || !RELEASE.test(tag))
    return { ok: false, reason: "bad_answer" };
  return { ok: true, tag };
}

async function checkNow(deps: UpdateDeps): Promise<UpdateAnswer> {
  const latest = await latestRelease(deps);
  if (!latest.ok) return { ok: false, reason: latest.reason };
  // With no version known, the notice shows the newest release and says the current one is unknown.
  const current = (await currentVersion(deps)) ?? "unknown";
  const newer = current === "unknown" || isLater(latest.tag, current);
  return {
    ok: true,
    current,
    latest: latest.tag,
    newer,
    command: UPDATE_COMMAND,
  };
}

export function createUpdatesRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  overrides: Partial<UpdateDeps> = {},
) {
  const deps: UpdateDeps = { ...defaultDeps, ...overrides };
  // The check that is running, or the one kept from the last 60 seconds. Shared by every press in that time.
  let kept: { at: number; answer: Promise<UpdateAnswer> } | null = null;
  const routes = new Hono<{ Variables: AppVariables }>();
  routes.use("*", requireUser);
  routes.post("/check", async (context) => {
    const denied = requireAdmin(context);
    if (denied) return denied;
    const now = deps.now();
    if (!kept || now - kept.at >= KEPT_MS)
      kept = { at: now, answer: checkNow(deps) };
    context.header("Cache-Control", "no-store");
    return context.json(await kept.answer);
  });
  return routes;
}
