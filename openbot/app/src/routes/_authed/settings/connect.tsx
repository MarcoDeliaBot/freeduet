import { createFileRoute } from "@tanstack/react-router";
import { searchText } from "@/lib/search-text";
import { ConnectYourAi } from "@/freeduet/connect-your-ai";

/** Settings → Connect your AI (D285, phase 1): the first-start page with every way to connect, no sign-in code. */
export const Route = createFileRoute("/_authed/settings/connect")({
  // D286: the chat's "Connect your AI" card links here with the tile the person chose.
  validateSearch: (search: Record<string, unknown>): { tile?: string } => {
    const tile = searchText(search.tile);
    return tile === undefined ? {} : { tile };
  },
  component: ConnectYourAi,
});
