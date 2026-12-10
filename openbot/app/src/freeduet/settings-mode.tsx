import { createContext, useContext } from "react";

/**
 * D319 (proposal C): which screens are settings pages. On these the shell swaps the members column for the
 * settings navigation, and (except the security pages, see below) draws the page inside one shared frame.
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
 * The security pages (Approval rules and Full access, Passwords, Credentials, Boundaries). They show the settings
 * navigation like every settings page, but keep their own inner layout until the second pull request gives them
 * the frame, with an independent review (D174 rule).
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

/** Whether this address is one of the security pages left for the second pull request. */
export function isSecurityPath(pathname: string): boolean {
  const path = clean(pathname);
  return SECURITY_SETTINGS_PATHS.some((root) => under(path, root));
}

/** Whether this page is drawn in the shared settings frame. */
export function usesSettingsFrame(pathname: string): boolean {
  return isSettingsPath(pathname) && !isSecurityPath(pathname);
}

const SettingsFrameContext = createContext(false);
export const SettingsFrameProvider = SettingsFrameContext.Provider;

/** True under the shell for a page that sits in the shared frame (`PageShell` reads it). */
export function useSettingsFrame(): boolean {
  return useContext(SettingsFrameContext);
}
