import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { DuetIcon } from "@/components/duet/icons";
import type { MessageId } from "./i18n/catalogs";
import { useT } from "./i18n/provider";
import {
  ENGINES_ITEM,
  SETTINGS_HOME_GROUPS,
  SETTINGS_HOME_LABELS,
  SETTINGS_HOME_TITLES,
  type SettingsHomeItem,
} from "./settings-home";
import "./light/tokens.css";
import "./settings-nav.css";

/** The groups the navigation shows: the settings home's own list, Engines in the team group (as D286 had it). */
export function settingsNavGroups(isAdmin: boolean) {
  return SETTINGS_HOME_GROUPS.map((group) => ({
    ...group,
    items: group.items
      .flatMap((item) =>
        group.id === "team" && item.to === "/capabilities"
          ? [ENGINES_ITEM, item]
          : [item],
      )
      .filter((item) => !item.adminOnly || isAdmin),
  })).filter((group) => group.items.length > 0);
}

/** The row of the page you are on: the longest route that holds the path. A row with an anchor is never the current one. */
export function currentSettingsRoute(
  pathname: string,
  isAdmin: boolean,
): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  let best: string | null = null;
  for (const group of settingsNavGroups(isAdmin)) {
    for (const item of group.items) {
      if (item.hash) continue;
      const to = String(item.to);
      if (
        (path === to || path.startsWith(`${to}/`)) &&
        (best === null || to.length > best.length)
      ) {
        best = to;
      }
    }
  }
  return best;
}

/**
 * D319, proposal C: the settings navigation that replaces the members column on every settings page. "Back to chat", the
 * title, then the groups and rows of the settings home, the page you are on marked. `column` is the 280 px column of a
 * wide screen; `fold` is one line at the top of a narrow one, with the rows opening below it. It only links to pages.
 */
export function SettingsNav({
  pathname,
  isAdmin,
  layout,
}: {
  pathname: string;
  isAdmin: boolean;
  layout: "column" | "fold";
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const router = useRouter({ warn: false });
  const inRouter = Boolean(router);
  const current = currentSettingsRoute(pathname, isAdmin);
  const folded = layout === "fold";
  const textOf = (item: SettingsHomeItem) => {
    const key = `${String(item.to)}${item.hash ? `#${item.hash}` : ""}`;
    const id: MessageId | undefined = SETTINGS_HOME_LABELS[key];
    return id ? t(id) : item.label;
  };
  const back = (
    <>
      <DuetIcon name="chevronLeft" size={18} />
      {t("settingsNav.back")}
    </>
  );
  return (
    <aside
      className="fds"
      data-layout={layout}
      data-testid="settings-nav"
      aria-label={t("nav.settings")}
    >
      <div className="fds-top">
        {inRouter ? (
          <Link className="fds-back" data-testid="settings-back" to="/">
            {back}
          </Link>
        ) : (
          <a className="fds-back" data-testid="settings-back" href="/">
            {back}
          </a>
        )}
        {folded ? (
          <button
            aria-controls="fds-panel"
            aria-expanded={open}
            className="fds-toggle"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            {t("nav.settings")}
            <DuetIcon name="chevronRight" size={16} />
          </button>
        ) : null}
      </div>
      {folded ? null : <p className="fds-title">{t("nav.settings")}</p>}
      <nav
        aria-label={t("nav.settings")}
        className="fds-panel"
        hidden={folded && !open}
        id="fds-panel"
      >
        {settingsNavGroups(isAdmin).map((group) => (
          <div className="fds-group" key={group.id}>
            <p className="fds-group-title">
              {t(SETTINGS_HOME_TITLES[group.id])}
            </p>
            {group.items.map((item) => {
              const to = String(item.to);
              const here = !item.hash && to === current;
              const key = `${to}#${item.hash ?? ""}`;
              const label = textOf(item);
              const href = `${to}${item.hash ? `#${item.hash}` : ""}`;
              // A plain anchor that navigates through the router: the router's own Link marks every row that
              // points at the page as current, and here only the row of the page itself is.
              return (
                <a
                  aria-current={here ? "page" : undefined}
                  className="fds-link"
                  href={href}
                  key={key}
                  onClick={(event) => {
                    if (
                      !router ||
                      event.defaultPrevented ||
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    void router.navigate({
                      to: item.to,
                      ...(item.hash ? { hash: item.hash } : {}),
                    });
                  }}
                >
                  {label}
                </a>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
