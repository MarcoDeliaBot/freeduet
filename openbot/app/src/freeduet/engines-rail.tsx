import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import type { MessageId } from "./i18n/catalogs";
import { useT } from "./i18n/provider";
import {
  ENGINES_ITEM,
  SETTINGS_HOME_GROUPS,
  SETTINGS_HOME_LABELS,
  SETTINGS_HOME_TITLES,
} from "./settings-home";

/**
 * D286: the settings column of the approved Engines page: the groups of the settings home (Team, Connections, Safety, Jobs,
 * Progress, System), each row a link to its page, Engines marked as the page you are on. It reads the settings home's own list,
 * so a row added there shows here. It changes no setting.
 */
export function EnginesRail({ isAdmin }: { isAdmin: boolean }) {
  const t = useT();
  // Open beside the page on a wide screen; folded into one line on a narrow one.
  const [open, setOpen] = useState(
    () => window.matchMedia?.("(min-width: 62rem)").matches ?? true,
  );
  const inRouter = Boolean(useRouter({ warn: false }));
  const groups = SETTINGS_HOME_GROUPS.map((group) => ({
    ...group,
    // Engines sits in the team group, between Members and Capabilities, as in the artboard.
    items: group.items.flatMap((item) =>
      group.id === "team" && item.to === "/capabilities"
        ? [ENGINES_ITEM, item]
        : [item],
    ),
  })).map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.adminOnly || isAdmin),
  }));
  const textOf = (to: string, hash: string | undefined, fallback: string) => {
    const id: MessageId | undefined =
      SETTINGS_HOME_LABELS[`${to}${hash ? `#${hash}` : ""}`];
    return id ? t(id) : fallback;
  };
  return (
    <details
      className="fde-rail"
      data-testid="engines-rail"
      onToggle={(event) => setOpen(event.currentTarget.open)}
      open={open}
    >
      <summary>{t("nav.settings")}</summary>
      <nav aria-label={t("nav.settings")}>
        {groups
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <div className="fde-rail-group" key={group.id}>
              <p className="fde-rail-title">
                {t(SETTINGS_HOME_TITLES[group.id])}
              </p>
              {group.items.map((item) => {
                const to = String(item.to);
                const current = item.to === ENGINES_ITEM.to;
                const label = textOf(to, item.hash, item.label);
                return inRouter ? (
                  <Link
                    aria-current={current ? "page" : undefined}
                    className="fde-rail-link"
                    hash={item.hash}
                    key={`${to}#${item.hash ?? ""}`}
                    to={item.to}
                  >
                    {label}
                  </Link>
                ) : (
                  <a
                    aria-current={current ? "page" : undefined}
                    className="fde-rail-link"
                    href={to}
                    key={`${to}#${item.hash ?? ""}`}
                  >
                    {label}
                  </a>
                );
              })}
            </div>
          ))}
      </nav>
    </details>
  );
}
