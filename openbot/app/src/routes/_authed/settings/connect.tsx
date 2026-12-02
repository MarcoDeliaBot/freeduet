import { createFileRoute } from "@tanstack/react-router";
import { ConnectYourAi } from "@/freeduet/connect-your-ai";

/** Settings → Connect your AI (D285, phase 1): the first-start page with every way to connect, no sign-in code. */
export const Route = createFileRoute("/_authed/settings/connect")({
  component: ConnectYourAi,
});
