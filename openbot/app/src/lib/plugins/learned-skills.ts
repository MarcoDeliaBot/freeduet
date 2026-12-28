/**
 * D451: the person's learned skills, as `/api/freeduet/learned-skills` gives them. The server decides and computes
 * everything the card shows (server/src/freeduet/learned-skills/view.ts); the app only draws it and sends back the
 * fingerprint of the text it drew.
 */
import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { MessageId } from "@/freeduet/i18n/catalogs";
import { useT } from "@/freeduet/i18n/provider";
import { tryClient } from "@/lib/client";

export const LEARNED_SKILLS_URL = "/api/freeduet/learned-skills";
const KEY = ["freeduet", "learned-skills"] as const;

export type LearnedMember = { id: string; name: string };
export type LearnedText = {
  title: string;
  summary: string;
  steps: string[];
  ifFails: string;
};
export type LearnedVersion = {
  id: string;
  number: number;
  state:
    | "proposed"
    | "active"
    | "superseded"
    | "refused"
    | "not_checked"
    | "did_not_pass"
    | "withdrawn";
  title: string;
  summary: string;
  ifFails: string;
  steps: {
    text: string;
    member: LearnedMember | null;
    date: string | null;
    quote: string;
    unavailable: boolean;
    label: "grounded" | "hallucinated" | "contradicted" | null;
  }[];
  fingerprint: string;
  stamp: string;
  reason: string | null;
  check: null | {
    engine: string;
    model: string;
    grounded: number;
    total: number;
    percent: number;
    score: number | null;
    previousScore: number | null;
  };
  previous: (LearnedText & { number: number }) | null;
  evidenceUnavailable: boolean;
  createdAt: string;
  activatedAt: string | null;
  canApprove: boolean;
  didNotPass: boolean;
  canRollback: boolean;
};
export type LearnedSkill = {
  id: string;
  scope: "member" | "team";
  member: LearnedMember | null;
  status: "waiting" | "on" | "off" | "closed";
  mainId: string;
  activeId: string | null;
  waitingId: string | null;
  versions: LearnedVersion[];
  checking: boolean;
};
export type LearnedSkillsPage = {
  skills: LearnedSkill[];
  approveFailed: boolean;
  canChange: boolean;
  canActivate: boolean;
};

export function learnedSkillsQueryOptions(loadError: string) {
  return queryOptions({
    queryKey: KEY,
    retry: false,
    queryFn: async (): Promise<LearnedSkillsPage> => {
      const response = await tryClient(LEARNED_SKILLS_URL);
      if (!response.ok) throw new Error(loadError);
      return response.json();
    },
    // A check asked for again takes minutes: the list is read until it is done.
    refetchInterval: (query) =>
      query.state.data?.skills.some((skill) => skill.checking) ? 5_000 : false,
  });
}

/** D455: one of this person's approved skills, as a `/` menu needs it. */
export type LearnedSkillCommand = {
  slug: string;
  title: string;
  summary: string;
  instructions: string;
};

/**
 * D455: this person's approved skills for one member. Under the list's key, so that switching one off or deleting it
 * reads this again. A refusal (a browser away from the computer) or a failure means none.
 */
export function learnedSkillCommandsQueryOptions(agentId: string) {
  return queryOptions({
    queryKey: [...KEY, "for", agentId],
    enabled: agentId.length > 0,
    retry: false,
    refetchInterval: 15_000,
    queryFn: async (): Promise<LearnedSkillCommand[]> => {
      const response = await tryClient(
        `${LEARNED_SKILLS_URL}/for/${encodeURIComponent(agentId)}`,
      );
      if (!response.ok) return [];
      const body = (await response.json()) as {
        skills?: LearnedSkillCommand[];
      };
      return Array.isArray(body.skills) ? body.skills : [];
    },
  });
}

export type LearnedSkillAction =
  | {
      kind: "approve";
      skillId: string;
      versionId: string;
      fingerprint: string;
      /** The verdict that was on screen. */
      stamp: string;
    }
  | {
      kind: "rollback";
      skillId: string;
      versionId: string;
      fingerprint: string;
    }
  | { kind: "refuse" | "recheck"; skillId: string; versionId: string }
  | { kind: "switch-off"; skillId: string }
  | { kind: "delete"; skillId: string }
  | { kind: "setting"; enabled: boolean };

/** The sentence of each refusal, by the server's code, in the person's language. */
const ERRORS: Record<string, MessageId> = {
  no_skill: "learnedSkills.errorGone",
  no_version: "learnedSkills.errorGone",
  state: "learnedSkills.errorChanged",
  fingerprint: "learnedSkills.errorChanged",
  stale: "learnedSkills.errorStale",
  verdict: "learnedSkills.errorVerdict",
  setting_off: "learnedSkills.needsSetting",
  away: "learnedSkills.atTheComputer",
  remote_session_limited: "learnedSkills.atTheComputer",
  no_secret: "learnedSkills.cannotActivate",
  no_audit: "learnedSkills.errorTrail",
};

function request(action: LearnedSkillAction) {
  if (action.kind === "setting")
    return tryClient(`${LEARNED_SKILLS_URL}/setting`, {
      method: "PUT",
      body: action.enabled
        ? { enabled: true, confirm: true }
        : { enabled: false },
    });
  const skill = `${LEARNED_SKILLS_URL}/${encodeURIComponent(action.skillId)}`;
  if (action.kind === "delete") return tryClient(skill, { method: "DELETE" });
  const url = `${skill}/${action.kind}`;
  if (action.kind === "switch-off") return tryClient(url, { method: "POST" });
  return tryClient(url, {
    method: "POST",
    body: {
      versionId: action.versionId,
      ...("fingerprint" in action ? { fingerprint: action.fingerprint } : {}),
      ...("stamp" in action ? { stamp: action.stamp } : {}),
    },
  });
}

/** The list is read again after every answer, a refusal included: what was on screen may be old. */
const refresh = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: KEY });

export function useLearnedSkillAction() {
  const t = useT();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: LearnedSkillAction) => {
      const response = await request(action);
      if (response.ok) return;
      const code = await response
        .json()
        .then((body: { code?: unknown }) => String(body?.code))
        .catch(() => "");
      throw new Error(t(ERRORS[code] ?? "learnedSkills.errorSave"));
    },
    onSettled: () => refresh(queryClient),
  });
}
