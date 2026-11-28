import { createFileRoute } from "@tanstack/react-router";
import { CapabilitiesShell } from "@/components/capabilities/capabilities-shell";
import { MemoryList, RememberFact } from "@/components/memory/memories";
import { useT } from "@/freeduet/i18n/provider";

export const Route = createFileRoute("/_authed/_app/capabilities/memory")({
  component: MemoryPage,
});

function MemoryPage() {
  const t = useT();
  return (
    <CapabilitiesShell>
      <MemoryList
        action={<RememberFact />}
        description={t("member.route.memory")}
      />
    </CapabilitiesShell>
  );
}
