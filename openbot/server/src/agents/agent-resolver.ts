import type { AbstractAgent } from "@ag-ui/client";
import type { GrantedTool } from "@openbot/toolkit/granted-tool";
import type { AuditInitiator, AuditStore } from "../audit";
import { isOutsideEndpoint } from "./outside-tool-list";
import { refusingWhilePaused } from "./paused-tools";
import type { AgentFetch, StallGuard } from "../channels/stall-guard";
import {
  type HandoffForRun,
  type LoadAgentsForActor,
  type LoadAttachment,
  type LoadInstructions,
  type LoadToolsForBot,
  type MarkAttachmentsSent,
  type RuntimeModel,
  resolveRuntimeAgents,
  type SignRun,
  type ToolSelection,
} from "../copilot";
import type { AcquireLearnedSkills } from "../learning/runtime";
import type { LoadPersonLanguage } from "../freeduet/person-language-choice";
import type { LoadSkillDay } from "../freeduet/learned-skills/day";
import type { LoadPackageSkills } from "../freeduet/package-skills";
import type { LoadOpenHandoffs } from "../freeduet/open-handoffs";
import type { LoadPersonTone } from "../freeduet/person-tone";
import type { LoadPersonalMemory } from "../memory/tools";
import type { AgentActor } from "./profile-types";

export type AgentResolutionContext = {
  initiator?: AuditInitiator;
  depth?: number;
  /** D435: the person's own live chat request, signed into the run (`RunAssertion.watched`). */
  watched?: true;
};

export class CoworkerUnavailableError extends Error {}

export type ActorAgentResolver = {
  resolveAgentsForActor(
    actor: AgentActor,
    context?: AgentResolutionContext,
  ): Promise<Record<string, AbstractAgent>>;
  resolveAgentForActor(
    actor: AgentActor,
    agentId: string,
    context?: AgentResolutionContext,
  ): Promise<AbstractAgent>;
};

export type ActorAgentResolverDependencies = {
  loadAgents: LoadAgentsForActor;
  model: RuntimeModel;
  resolveModelApiKey: () => Promise<string | null>;
  stallGuard?: StallGuard;
  loadToolsForActor?: (
    actorId: string,
    initiator?: AuditInitiator,
  ) => LoadToolsForBot;
  signRunForActor?: (
    actorId: string,
    initiator?: AuditInitiator,
    depth?: number,
    watched?: true,
  ) => SignRun;
  computerGuidance?: string;
  loadVendors?: () => Promise<readonly string[]>;
  selectionForActor?: (actorId: string) => ToolSelection;
  agentFetch?: AgentFetch;
  /**
   * What a Bot may reach past itself for, resolved for whoever is asking.
   *
   * Per actor for the same reason the tools are: which Bots may be reached is decided against the
   * roster that person can see, so a Bot must never be able to address one they cannot.
   */
  handoffForActor?: (
    actorId: string,
    initiator?: AuditInitiator,
    depth?: number,
  ) => HandoffForRun;
  loadInstructionsForActor?: (actorId: string) => LoadInstructions;
  loadAttachmentForActor?: (actorId: string) => LoadAttachment;
  markAttachmentsSentForActor?: (actorId: string) => MarkAttachmentsSent;
  acquireLearnedSkills?: AcquireLearnedSkills;
  loadPersonalMemoryForActor?: (actorId: string) => LoadPersonalMemory;
  /** The tone each of this person's members talks to them in (freeduet/person-tone.ts). */
  loadPersonToneForActor?: (actorId: string) => LoadPersonTone;
  /** The language this person chose for the team (freeduet/person-language-choice.ts). */
  loadPersonLanguageForActor?: (actorId: string) => LoadPersonLanguage;
  /** The hand-offs a conversation has open, for Iris's run (freeduet/open-handoffs.ts, D185). */
  loadOpenHandoffsForActor?: (actorId: string) => LoadOpenHandoffs;
  /** Iris's day note about learned skills (freeduet/learned-skills/day.ts, D454). */
  loadSkillDayForActor?: (actorId: string) => LoadSkillDay;
  /** The member's package skills (freeduet/package-skills.ts, D475). */
  loadPackageSkills?: LoadPackageSkills;
  /** D482: where a tool refused because an outside agent is paused is recorded. */
  auditStore?: AuditStore;
};

/**
 * Resolves the coworkers available to one OpenBot actor.
 *
 * Every surface enters through this boundary so it shares the same visibility, grants, assertions,
 * skill selection, and endpoint dial policy for a person.
 */
export function createActorAgentResolver(
  deps: ActorAgentResolverDependencies,
): ActorAgentResolver {
  const resolveRegisteredAgents = (
    actor: AgentActor,
    registered: Awaited<ReturnType<LoadAgentsForActor>>,
    /**
     * Build only this Bot, when the caller already knows which one it wants.
     *
     * The roster is still read in full, so a Bot this person cannot see is still absent. The others
     * are simply neither built nor asked what they hold, which is a query per Bot a headless turn
     * or a Slack thread has no use for.
     */
    onlyAgentId?: string,
    context?: AgentResolutionContext,
  ) => {
    /*
     * D482: for an outside agent, the loader's tools and the coordination tools each ask the pause before they run.
     * Every other Bot gets them as they are (D227). Told from the address already loaded, so no read can fail here.
     */
    const outside = new Set(
      registered
        .filter(
          (agent) => "endpoint" in agent && isOutsideEndpoint(agent.endpoint),
        )
        .map((agent) => agent.id),
    );
    function whilePaused<A extends unknown[], R extends readonly GrantedTool[]>(
      load: ((botId: string, ...rest: A) => Promise<R>) | undefined,
    ) {
      if (!load) return undefined;
      return async (botId: string, ...rest: A) => {
        const tools = await load(botId, ...rest);
        if (!outside.has(botId)) return tools;
        return refusingWhilePaused(tools, {
          actorId: actor.id,
          botId,
          initiator: context?.initiator,
          auditStore: deps.auditStore,
        });
      };
    }
    return resolveRuntimeAgents(
      () => Promise.resolve(registered),
      deps.model,
      deps.resolveModelApiKey,
      deps.stallGuard,
      // D482: a paused outside agent runs none of these.
      whilePaused(deps.loadToolsForActor?.(actor.id, context?.initiator)),
      deps.signRunForActor?.(
        actor.id,
        context?.initiator,
        context?.depth,
        context?.watched,
      ),
      deps.computerGuidance,
      deps.loadVendors,
      deps.selectionForActor?.(actor.id),
      deps.agentFetch,
      whilePaused(
        deps.handoffForActor?.(actor.id, context?.initiator, context?.depth),
      ),
      onlyAgentId,
      deps.loadInstructionsForActor?.(actor.id),
      context?.initiator,
      deps.loadAttachmentForActor?.(actor.id),
      deps.markAttachmentsSentForActor?.(actor.id),
      deps.acquireLearnedSkills,
      deps.loadPersonalMemoryForActor?.(actor.id),
      deps.loadPersonToneForActor?.(actor.id),
      deps.loadPersonLanguageForActor?.(actor.id),
      deps.loadOpenHandoffsForActor?.(actor.id),
      deps.loadSkillDayForActor?.(actor.id),
      deps.loadPackageSkills,
    );
  };

  const resolveAgentsForActor = async (
    actor: AgentActor,
    context?: AgentResolutionContext,
  ) =>
    resolveRegisteredAgents(
      actor,
      await deps.loadAgents(actor),
      undefined,
      context,
    );

  return {
    resolveAgentsForActor,
    async resolveAgentForActor(actor, agentId, context) {
      const registered = await deps.loadAgents(actor);
      if (!registered.some((agent) => agent.id === agentId)) {
        throw new CoworkerUnavailableError(
          `Coworker ${agentId} is unavailable to this user.`,
        );
      }

      const agents = await resolveRegisteredAgents(
        actor,
        registered,
        agentId,
        context,
      );
      const agent = Object.hasOwn(agents, agentId)
        ? agents[agentId]
        : undefined;
      if (!agent) {
        throw new CoworkerUnavailableError(
          `Coworker ${agentId} is unavailable to this user.`,
        );
      }
      return agent;
    },
  };
}
