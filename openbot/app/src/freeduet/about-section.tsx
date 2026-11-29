import React from "react";
import { PageRows, PageSection } from "@/components/layout/page-shell";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { useT } from "@/freeduet/i18n/provider";
import { useBuildLabel } from "./build-label";

/**
 * FreeDuet's About rows on the Settings page: what FreeDuet is, what it is built on, and that it is an
 * independent project. Kept in app/src/freeduet/ so the upstream page only gains one line
 * (docs/UPSTREAM_TOUCHES.md).
 */
export function FreeDuetAbout() {
  const t = useT();
  const build = useBuildLabel();
  const about = [
    {
      title: "FreeDuet",
      description: t("member.about.team"),
    },
    {
      title: t("about.builtOn"),
      description: t("about.builtOnText"),
    },
    {
      title: t("about.independent"),
      description: t("about.independentText"),
    },
  ];
  const rows = build
    ? [...about, { title: t("about.thisBuild"), description: build }]
    : about;
  return (
    <PageSection title={t("about.title")}>
      <PageRows>
        {rows.map((row, index) => (
          <React.Fragment key={row.title}>
            <Item size="sm">
              <ItemContent>
                <ItemTitle>{row.title}</ItemTitle>
                <ItemDescription>{row.description}</ItemDescription>
              </ItemContent>
            </Item>
            {index !== rows.length - 1 && <Separator />}
          </React.Fragment>
        ))}
      </PageRows>
    </PageSection>
  );
}
