import {
  mutationOptions,
  type QueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { client } from "@/lib/client";

/*
 * "Take back control" (D227): one control that stops every member's work for the person, and the same control, pressed
 * again as "Resume", lifts the pause. The server does all of it (`server/src/freeduet/take-back-control-routes.ts`); this
 * file only asks and reads the answer.
 */

export const TAKE_BACK_PATH = "/api/freeduet/take-back-control";

/** The mutation key, so that a result outlives the screen that pressed (the strip is gone once the work is stopped). */
export const TAKE_BACK_KEY = [
  "freeduet",
  "take-back-control",
  "press",
] as const;

export type TakeBackAction = "stop" | "resume";
export type TakeBackResult = { paused: boolean; stopped?: number };
export type TakeBackStatus = { paused: boolean; pausedAt: string | null };

export const takeBackStatusQueryOptions = () =>
  queryOptions({
    queryKey: ["freeduet", "take-back-control"],
    queryFn: () =>
      client<TakeBackStatus>(TAKE_BACK_PATH, "take-back-control", {
        fallback: "Could not read whether the members' work is paused.",
      }),
    retry: false,
    staleTime: 15_000,
  });

export const takeBackMutationOptions = (queryClient: QueryClient) =>
  mutationOptions({
    mutationKey: TAKE_BACK_KEY,
    mutationFn: async (action: TakeBackAction): Promise<TakeBackResult> => {
      const response = await client(TAKE_BACK_PATH, {
        method: "POST",
        body: { action },
        fallback: "Could not stop the members' work.",
      });
      const body = (await response.json().catch(() => null)) as {
        paused?: unknown;
        stopped?: unknown;
      } | null;
      return {
        paused: body?.paused === true,
        ...(typeof body?.stopped === "number" ? { stopped: body.stopped } : {}),
      };
    },
    onSuccess: async () => {
      // What is running, what the dashboard counts and whether the pause is on all read differently now.
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["freeduet", "work-status"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["freeduet", "team-dashboard"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["freeduet", "take-back-control"],
        }),
      ]);
    },
  });
