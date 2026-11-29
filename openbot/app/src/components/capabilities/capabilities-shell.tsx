import { Link, type LinkOptions, useMatchRoute } from "@tanstack/react-router";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/freeduet/i18n/provider";
import { LightPageShell } from "@/freeduet/light/light-page";

/**
 * What a person gives their own Bots beyond the apps they connect: the skills they write and what
 * their Bots remember about them. Connections, the apps a Bot reaches as them, is its own page.
 *
 * Skills used to sit beside Bots and Memory in Settings, though both answer the same question: what
 * do my Bots know how to do, and what do they know about me?
 */
const TABS = [
  {
    label: "capabilities.tabSkills",
    linkOptions: { to: "/capabilities/skills" },
  },
  {
    label: "capabilities.tabMemory",
    linkOptions: { to: "/capabilities/memory" },
  },
] as const satisfies readonly { label: string; linkOptions: LinkOptions }[];

/**
 * The tabs are links drawn as buttons. Each page keeps its own address, so it can be bookmarked,
 * opened in a new tab and reached by Back. The match is fuzzy so a tab stays lit on a page beneath
 * it.
 */
export function CapabilitiesTabs() {
  const matchRoute = useMatchRoute();
  const t = useT();
  return (
    <nav
      aria-label={t("nav.capabilities")}
      className="mt-6 flex items-center gap-1"
    >
      {TABS.map((tab) => (
        <Button
          key={tab.label}
          render={(props) => <Link {...tab.linkOptions} {...props} />}
          variant={
            matchRoute({ ...tab.linkOptions, fuzzy: true })
              ? "secondary"
              : "ghost"
          }
        >
          {t(tab.label)}
        </Button>
      ))}
    </nav>
  );
}

/**
 * The frame each tab draws itself in: the Capabilities title with the tabs beneath it, and no
 * description, since every section beneath them has its own title and says what it is for.
 *
 * A component each page renders rather than the `/capabilities` layout route drawing it once,
 * because Skills wraps its whole page — heading included — in the side panel that writes and edits a
 * skill. A heading drawn by the layout would sit outside that panel and stay full width while it is
 * open.
 */
export function CapabilitiesShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <LightPageShell
      className="@container"
      purpose={t("member.capabilities.purpose")}
      title={t("nav.capabilities")}
    >
      <CapabilitiesTabs />
      {children}
    </LightPageShell>
  );
}
