import { createFileRoute } from "@tanstack/react-router";
import { SavedPage } from "@/freeduet/saved/saved-page";

/** "Salvati" (D262): the messages the person starred. */
export const Route = createFileRoute("/_authed/_app/saved")({
  component: SavedPage,
});
