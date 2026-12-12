import { createContext, useContext } from "react";

/**
 * D319 (proposal C): which screens are settings pages. On these the shell swaps the members column for the
 * settings navigation and draws the page inside one shared frame. D339: the security pages are in the frame too.
 * Nothing here changes a setting, a permission or a request: it only picks the layout.
 */

/** The first path segment of every page in `SETTINGS_HOME_GROUPS`, plus the settings home and the admin pages. */
const SETTINGS_ROOTS = [
  "/settings",
  "/admin",
  "/bots",
  "/capabilities",
  "/files",
  "/connections",
  "/routines",
  "/dashboard",
  "/team-dashboard",
] as const;

/**
 * The security pages (Approval rules and Full access, Passwords, Credentials, Boundaries). D339: they sit in the
 * shared frame like every settings page (the first pull request, D319, had left them out). This list only names
 * them, so a test can pin that each one is a settings page, is in the frame and is reachable from the navigation.
 * Being in it changes the layout only, never a control, a label or a request.
 */
export const SECURITY_SETTINGS_PATHS = [
  "/settings/approvals",
  "/settings/passwords",
  "/admin/approvals",
  "/admin/credentials",
  "/admin/boundaries",
] as const;

const clean = (pathname: string) => pathname.replace(/\/+$/, "") || "/";
const under = (path: string, root: string) =>
  path === root || path.startsWith(`${root}/`);

/** Whether the shell is in settings mode for this address. */
export function isSettingsPath(pathname: string): boolean {
  const path = clean(pathname);
  return SETTINGS_ROOTS.some((root) => under(path, root));
}

/** Whether this page is drawn in the shared settings frame. */
export function usesSettingsFrame(pathname: string): boolean {
  return isSettingsPath(pathname);
}

const SettingsFrameContext = createContext(false);
export const SettingsFrameProvider = SettingsFrameContext.Provider;

/** True under the shell for a page that sits in the shared frame (`PageShell` reads it). */
export function useSettingsFrame(): boolean {
  return useContext(SettingsFrameContext);
}
