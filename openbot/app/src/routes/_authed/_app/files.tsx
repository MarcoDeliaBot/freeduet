import { createFileRoute } from "@tanstack/react-router";
import { AllFilesPage } from "@/freeduet/all-files-page";

/** One Files page for all members (D255): the finished work of every member the person may use. */
export const Route = createFileRoute("/_authed/_app/files")({
  component: AllFilesPage,
});
