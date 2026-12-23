import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PreviewPage } from "@/freeduet/preview/preview-page";
import { searchTextEntry } from "@/lib/search-text";

/**
 * A member's page on its own address (D414): `/preview/<member>?path=out/<file>.html`. Under `_authed`
 * and outside `_app`, so it is behind sign-in and takes the whole screen, with no shell around a page
 * that has to be seen at computer width.
 */
export const Route = createFileRoute("/_authed/preview/$botId")({
  validateSearch: (search: Record<string, unknown>): { path?: string } =>
    searchTextEntry("path", search.path),
  component: RouteComponent,
});

function RouteComponent() {
  const { botId } = Route.useParams();
  const { path } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <PreviewPage
      botId={botId}
      openChat={(channelId) =>
        navigate({ to: "/channel/$channelId", params: { channelId } })
      }
      path={path ?? ""}
    />
  );
}
