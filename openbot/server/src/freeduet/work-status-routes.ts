/**
 * `GET /api/freeduet/work-status` (D168): who is working and on what, read-only, in a `work-status` envelope. Behind `requireUser`,
 * and every row is narrowed to the signed-in person's own hand-offs. The answer holds member ids and
 * names, a clip of the task the person's own Bot wrote, times, a state and a plain step label made from a
 * tool NAME (`work-status.ts`); no tool argument, no page content, no address, no secret.
 */
import { Hono, type MiddlewareHandler } from "hono";
import type { AppVariables } from "../auth/guards";
import { DEFAULT_MAX_ATTEMPTS } from "../work/queue";
import { boardView, type Whiteboards, whiteboards } from "./whiteboard";
import type { BoardFiles } from "./whiteboard-checkpoint";
import { plainClip, STEPS_SERVED, TASK_TEXT_MAX } from "./work-mirror";
import {
  buildWorkStatus,
  DONE_VISIBLE_MS,
  type HopRow,
  handoffNoteKey,
  type OwnTurn,
  type WorkNotes,
  workNotes,
} from "./work-status";

const DEV_ACTOR_EMAIL = "dev@openbot.local";

/** What a hop's id looks like on the wire: the queue's own keys are `hop:<hex>:<hex>`; anything else is not looked up. */
const HOP_ID = /^[A-Za-z0-9:_.-]{1,128}$/;

export type WorkStatusSources = {
  hops: (
    ownerUserId: string,
    sinceMs: number,
    threadId?: string,
  ) => Promise<readonly HopRow[]>;
  attention: (
    ownerUserId: string,
  ) => Promise<
    ReadonlyArray<{ agentId: string; questions: number; approvals: number }>
  >;
  /** D457: the person's conversations whose relay of a colleague's answer is not finished. */
  relays?: (ownerUserId: string) => Promise<readonly string[]>;
  /** D233: members whose own turn runs now for this person, from the server's busy claims. Optional: absent, none are shown. */
  turns?: (ownerUserId: string) => Promise<readonly OwnTurn[]>;
};

/**
 * D248: how long a hop with no board file is not asked about again (the strip polls; each ask is one audited file read).
 * D363: five minutes, not one. A hop that never wrote a board was asked about every minute for as long as it stayed in
 * the strip: over a thousand audited reads a day for one dead hand-off.
 */
const NO_FILE_RECHECK_MS = 5 * 60_000;

/** The one reader of a board file: the same `load` as `createBoardFiles`, nothing else of it. */
export type WhiteboardReader = Pick<BoardFiles, "load">;

export function createWorkStatusRoutes(
  requireUser: MiddlewareHandler<{ Variables: AppVariables }>,
  sources: WorkStatusSources,
  notes: Pick<WorkNotes, "get"> = workNotes,
  now: () => number = Date.now,
  boards: Pick<Whiteboards, "get"> &
    Partial<Pick<Whiteboards, "restore">> = whiteboards,
  /** D248: where the board is kept (the member's computer). Absent, the routes read the in-memory copy only. */
  files?: WhiteboardReader,
) {
  const routes = new Hono<{ Variables: AppVariables }>();
  const probed = new Map<string, number>();
  /**
   * D248: a board the map does not hold (after a restart) is read from the member's computer through the gateway, as the
   * signed-in person, ONE read per hop and then put in the map. The path is made from the hop's own key (never from the
   * request) and the file is used only if it names this person, this member and this hop. Returns the sentence when the
   * file was refused (too large, not a checkpoint), for the mirror to say; null otherwise.
   */
  const hydrate = async (
    rows: readonly HopRow[],
    actor: AppVariables["actor"],
  ): Promise<string | null> => {
    if (!files || !boards.restore) return null;
    let problem: string | null = null;
    for (const row of rows) {
      const payload = row.payload as { toBotId?: unknown };
      if (typeof payload.toBotId !== "string") continue;
      // D363: a hop that is over, or gave up, runs nothing that could write a board: its file is not read for the strip.
      if (row.finishedAt !== null || row.attempts >= DEFAULT_MAX_ATTEMPTS)
        continue;
      const key = handoffNoteKey(
        row.payload as Parameters<typeof handoffNoteKey>[0],
      );
      if (boards.get(key, actor.id)) continue;
      const asked = probed.get(key);
      if (asked !== undefined && now() - asked < NO_FILE_RECHECK_MS) continue;
      probed.set(key, now());
      if (probed.size > 500)
        probed.delete(probed.keys().next().value as string);
      const found = await files.load(
        { key, ownerId: actor.id, botId: payload.toBotId },
        {
          id: actor.id,
          ...(actor.email === DEV_ACTOR_EMAIL ? {} : { userId: actor.id }),
        },
      );
      if (found.found)
        boards.restore(key, actor.id, payload.toBotId, found.board);
      else if (found.reason) problem = found.reason;
    }
    return problem;
  };
  // The list asks for sign-in as before. The mirror (`/:id`) wraps it itself, below, so that a refused sign-in answers 404.
  routes.use("/", requireUser);
  routes.get("/", async (context) => {
    const ownerUserId = context.var.actor.id;
    const [hops, attention, turns, relaying] = await Promise.all([
      sources.hops(ownerUserId, DONE_VISIBLE_MS),
      sources.attention(ownerUserId),
      // A turn read that fails leaves the hand-offs as they were; it never hides them.
      sources.turns?.(ownerUserId).catch(() => []) ?? [],
      // Unread is null, never an empty list: the Continue button reads it as "no".
      sources.relays?.(ownerUserId).catch(() => null) ?? null,
    ]);
    await hydrate(hops, context.var.actor).catch(() => null);
    const needsYou = new Map(
      attention.map((row) => [row.agentId, row.questions + row.approvals]),
    );
    context.header("Cache-Control", "private, no-store");
    // The app unwraps the key it names (`client(path, "work-status")`), as the other FreeDuet reads do.
    return context.json({
      "work-status": {
        ...buildWorkStatus({
          hops,
          notes,
          boards,
          needsYou,
          turns,
          names: new Map(),
          now: now(),
          maxAttempts: DEFAULT_MAX_ATTEMPTS,
        }),
        at: new Date(now()).toISOString(),
        relaying,
      },
    });
  });
  /**
   * D189, the one-way mirror: `GET /api/freeduet/work-status/:id`, one hand-off's view. READ-ONLY: it reads the
   * person's own hop rows (the same query the strip uses, `sources.hops`, so nothing outside the owner's rows is
   * read) and the in-memory note; it sends nothing to the colleague, writes nothing and starts nothing.
   *
   * ONE 404 FOR EVERY REFUSAL OF THIS ROUTE'S OWN GUARD: no sign-in, a member's token (it is not a session), another person's hop, a hop that
   * does not exist, a malformed id, a hop the strip no longer shows (stopped, or finished over 30 minutes ago). The
   * answer does not say which, so a hop id cannot be probed through this route. An EARLIER layer (the app's own session or
   * remote-access middleware) may still answer 401 or 403 for a caller with no session before this guard runs.
   *
   * WHAT LEAVES (see `work-mirror.ts` for why): the hop's id, the colleague's id and name, the asking member's id,
   * the asking conversation's id, the state and its times, the task text run through `plainClip` (a filter that tries to hide paths, links, commands and keys; not a proof) (at most 1,500
   * characters), the plain reason a hop gave up, and the newest 40 steps (at most): a message the colleague said
   * (filtered, at most 400 characters) or a tool's NAME and its plain label. `more` is true when older steps exist
   * that this answer does not hold (more than 40 were made, or a restart lost the older ones).
   */
  routes.get(
    "/:id",
    async (context, next) => {
      let signedIn = false;
      const refused = await requireUser(context, async () => {
        signedIn = true;
        await next();
      });
      return signedIn ? refused : context.json({ error: "Not found." }, 404);
    },
    async (context) => {
      const notFound = () => context.json({ error: "Not found." }, 404);
      const id = context.req.param("id");
      if (!HOP_ID.test(id)) return notFound();
      const ownerUserId = context.var.actor.id;
      const hops = await sources.hops(ownerUserId, DONE_VISIBLE_MS);
      const row = hops.find((hop) => hop.key === id);
      if (!row) return notFound();
      const whiteboardProblem = await hydrate([row], context.var.actor).catch(
        () => null,
      );
      const attention = await sources.attention(ownerUserId);
      const needsYou = new Map(
        attention.map((each) => [
          each.agentId,
          each.questions + each.approvals,
        ]),
      );
      const seen = buildWorkStatus({
        hops: [row],
        notes,
        boards,
        needsYou,
        names: new Map(),
        now: now(),
        maxAttempts: DEFAULT_MAX_ATTEMPTS,
      }).handoffs[0];
      if (!seen) return notFound();
      const task = (row.payload as { task?: unknown }).task;
      const note = notes.get(
        handoffNoteKey(row.payload as Parameters<typeof handoffNoteKey>[0]),
      );
      const kept = note?.steps ?? [];
      const steps = kept.slice(-STEPS_SERVED).map((step) => ({
        at: new Date(step.at).toISOString(),
        role: step.role,
        ...(step.text !== undefined ? { text: step.text } : {}),
        ...(step.tool !== undefined ? { tool: step.tool } : {}),
        ...(step.label !== undefined ? { label: step.label } : {}),
      }));
      const made = note?.stepsTotal ?? 0;
      // D190: the colleague's whiteboard, for the person the hop row belongs to (the rows came from their own query).
      const board = boards.get(
        handoffNoteKey(row.payload as Parameters<typeof handoffNoteKey>[0]),
        ownerUserId,
      );
      context.header("Cache-Control", "private, no-store");
      return context.json({
        "work-mirror": {
          id: seen.id,
          fromBotId: seen.fromBotId,
          toBotId: seen.toBotId,
          toName: seen.toName,
          threadId: seen.threadId,
          state: seen.state,
          since: seen.since,
          lastEventAt: seen.lastEventAt,
          stalled: seen.stalled,
          task: plainClip(task, TASK_TEXT_MAX),
          steps,
          more: made > steps.length,
          whiteboard: board ? boardView(board) : null,
          plan: seen.plan,
          // D248: why a whiteboard file on the computer was not used (a sentence), or null. The page may ignore it.
          whiteboardProblem: board ? null : whiteboardProblem,
          at: new Date(now()).toISOString(),
        },
      });
    },
  );
  return routes;
}
