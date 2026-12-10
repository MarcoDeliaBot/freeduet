import { queryOptions, useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { tryClient } from "@/lib/client";
import { type PlayerState, voicePlayer } from "./player";

export type VoiceStatus = { on: boolean; languages: string[] };

const OFF: VoiceStatus = { on: false, languages: [] };

/** `GET /api/freeduet/voice`: whether a local voice is set up, and its languages. Any failure reads as off. */
export const voiceStatusOptions = queryOptions({
  queryKey: ["freeduet", "voice"],
  queryFn: async (): Promise<VoiceStatus> => {
    try {
      const response = await tryClient("/api/freeduet/voice");
      if (!response.ok) return OFF;
      const body = (await response.json()) as Partial<VoiceStatus>;
      return body.on === true && Array.isArray(body.languages)
        ? {
            on: true,
            languages: body.languages.filter((l) => typeof l === "string"),
          }
        : OFF;
    } catch {
      return OFF;
    }
  },
  staleTime: 5 * 60_000,
  retry: false,
});

export function useVoiceStatus(): VoiceStatus {
  return useQuery(voiceStatusOptions).data ?? OFF;
}

export function useVoicePlayerState(): PlayerState {
  return useSyncExternalStore(
    voicePlayer.subscribe,
    voicePlayer.getState,
    voicePlayer.getState,
  );
}
