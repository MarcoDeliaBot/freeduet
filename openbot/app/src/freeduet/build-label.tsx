import { queryOptions, useQuery } from "@tanstack/react-query";
import {
  type T,
  englishT,
  useAppLanguage,
} from "@/freeduet/i18n/provider";
import { client } from "@/lib/client";

/*
 * Which build is online (D162): one small grey line, "v0.2.2 · 94313002 · 26 Nov 2026 22:05", under
 * Settings and Sign out in the sidebar and the phone's menu, and a row in Settings > About. The server
 * works the line out at start (server/src/freeduet/build-info.ts); this only shows it. Where it cannot be
 * read (not signed in, an older server) nothing is drawn.
 */
export type BuildInfo = {
  version: string;
  commit: string | null;
  builtAt: string;
  label: string;
};

/** The words a failed read says: English unless the caller passes the person's own (D274). */
export const buildInfoQueryOptions = (
  fallback: string = englishT("build.unreadable"),
) =>
  queryOptions({
    queryKey: ["freeduet", "build"],
    queryFn: () =>
      client<BuildInfo>("/api/freeduet/build", "build", { fallback }),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });

/** The build date in the app's language (D181): the month follows the person's language, not the server's. */
const BUILT_AT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
};

/** The same line the server works out (version · commit · build time), with the words in the app's language. */
export function buildLine(
  info: BuildInfo,
  t: T,
  date: (value: Date, options?: Intl.DateTimeFormatOptions) => string,
): string {
  const built = new Date(info.builtAt);
  if (Number.isNaN(built.getTime())) return info.label;
  return [
    info.version === "unknown" ? t("build.unknownVersion") : `v${info.version}`,
    info.commit,
    date(built, BUILT_AT),
  ]
    .filter(Boolean)
    .join(" · ");
}

export function useBuildLabel(): string | null {
  const { t, date } = useAppLanguage();
  const info = useQuery(buildInfoQueryOptions(t("build.unreadable"))).data;
  return info ? buildLine(info, t, date) : null;
}

export function BuildLabel({ className }: { className?: string }) {
  const label = useBuildLabel();
  if (!label) return null;
  return (
    <p
      className={`px-3 pt-2 pb-1 text-[11px] leading-4 text-duet-ink-2 select-text ${className ?? ""}`}
      data-testid="build-label"
    >
      {label}
    </p>
  );
}
