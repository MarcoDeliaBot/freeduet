/**
 * D475: a member can use a skill it holds without the person picking it with "/" (docs/M1_PLAN.md section 406).
 *
 * The run of a member served by agent-freeduet carries the skills granted to that member whose text is the package's
 * own, as `forwardedProps.openbotSkills`. agent-freeduet puts one short line for each in the member's prompt and serves
 * `read_skill`, which gives one body when the member asks (freeduet/skills.py).
 *
 * ONLY PACKAGE TEXT. A skill a person wrote, imported or edited is not sent: it stays a "/" skill. The stored text must
 * be equal to the text this server loaded from skills.yaml, so a row's `origin` alone is not trusted. Nothing here
 * grants a tool, and a skill's declared tools are not sent: what a run may call and what asks for an approval are as before.
 *
 * A skill marked `only_when_picked` is not sent either: picking it is the person's opt-in (an install pilot, or a text
 * that says to run a downloaded package), and it must not be met by a member alone, in a routine or a hand-off.
 */
import {
  type AbstractAgent,
  type BaseEvent,
  Middleware,
  type RunAgentInput,
} from "@ag-ui/client";
import { defer, from, type Observable, switchMap } from "rxjs";

/** The name agent-freeduet reads (freeduet/skills.py). */
export const PACKAGE_SKILLS_PROP = "openbotSkills";

export type PackageSkill = {
  slug: string;
  title: string;
  summary: string;
  instructions: string;
  /** `only_when_picked` in skills.yaml: the text reaches a run only when the person picks the skill with "/". */
  onlyWhenPicked?: boolean;
};

/** This member's skills that carry the package's own text. */
export type LoadPackageSkills = (botId: string) => Promise<PackageSkill[]>;

export function packageSkillsReader(
  shipped: readonly PackageSkill[],
  granted: (botId: string) => Promise<{ skills: readonly PackageSkill[] }>,
): LoadPackageSkills {
  const bySlug = new Map(shipped.map((skill) => [skill.slug, skill]));
  return async (botId) =>
    (await granted(botId)).skills
      .filter((held) => {
        const own = bySlug.get(held.slug);
        return (
          own !== undefined &&
          own.onlyWhenPicked !== true &&
          own.title === held.title &&
          own.summary === held.summary &&
          own.instructions === held.instructions
        );
      })
      .map(({ slug, title, summary, instructions }) => ({
        slug,
        title,
        summary,
        instructions,
      }))
      // A stable order: the list is part of the prompt, and a prompt that does not change is read from the cache.
      .sort((a, b) => (a.slug < b.slug ? -1 : 1));
}

/**
 * Always removes what a caller put under the name: its text would be read as FreeDuet's own. Adds the server's list when
 * there is a reader, which is only for a member agent-freeduet serves.
 */
export class PackageSkillsMiddleware extends Middleware {
  constructor(
    private readonly botId: string,
    private readonly load: LoadPackageSkills | undefined,
  ) {
    super();
  }

  run(input: RunAgentInput, next: AbstractAgent): Observable<BaseEvent> {
    const { [PACKAGE_SKILLS_PROP]: _fromCaller, ...own } =
      (input.forwardedProps ?? {}) as Record<string, unknown>;
    const clean = { ...input, forwardedProps: own };
    const load = this.load;
    if (!load) return this.runNext(clean, next);
    return defer(() =>
      // A failed read costs the list, never the turn: the "/" menu still works.
      from(
        load(this.botId).catch(() => {
          console.warn("[skills] the member's skill list was not read");
          return [];
        }),
      ),
    ).pipe(
      switchMap((skills) =>
        this.runNext(
          skills.length === 0
            ? clean
            : {
                ...clean,
                forwardedProps: { ...own, [PACKAGE_SKILLS_PROP]: skills },
              },
          next,
        ),
      ),
    );
  }
}
