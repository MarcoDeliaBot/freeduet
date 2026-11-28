import { createFileRoute } from "@tanstack/react-router";
import { TeamDashboardPage } from "@/freeduet/team-dashboard/team-dashboard";

/** The Team dashboard (D191): the team's work counted from this installation's own rows. */
export const Route = createFileRoute("/_authed/_app/team-dashboard")({
  component: TeamDashboardPage,
});
