import type { MessageId } from "./catalogs";
import type { T } from "./provider";

/**
 * The title a member shows (D266, D271). A shipped member that still holds its shipped title reads in
 * the app's language; any other title is shown exactly as it is stored.
 *
 * "Shipped" is decided here and nowhere else: the ids of `openbot/examples/freeduet/agents.yaml`,
 * each with the English titles it has shipped with. `titles` lists every shipped title the id has had,
 * because a team seeded before a title changed keeps the old one until somebody edits it, and that one is
 * translated too. A member the person made has an `agent_` id and is never in this list. A title that
 * somebody changed is not in `titles`, so it is shown as stored.
 */
const SHIPPED: Readonly<
  Record<string, { key: MessageId; titles: readonly string[] }>
> = {
  freeduet: {
    key: "member.title.freeduet",
    titles: ["Right hand", "Chief of Staff"],
  },
  creator: { key: "member.title.creator", titles: ["Creator"] },
  inbox: { key: "member.title.inbox", titles: ["Inbox"] },
  counsel: { key: "member.title.counsel", titles: ["Counsel"] },
  bookkeeper: { key: "member.title.bookkeeper", titles: ["Bookkeeper"] },
  concierge: { key: "member.title.concierge", titles: ["Concierge"] },
  writer: { key: "member.title.writer", titles: ["Writer"] },
  fixer: { key: "member.title.fixer", titles: ["Fixer"] },
  chef: { key: "member.title.chef", titles: ["Chef"] },
  reviewer: { key: "member.title.reviewer", titles: ["Reviewer"] },
  marketer: { key: "member.title.marketer", titles: ["Marketer"] },
  video: { key: "member.title.video", titles: ["Video maker"] },
  trainer: { key: "member.title.trainer", titles: ["Model trainer"] },
  webdev: { key: "member.title.webdev", titles: ["Web developer"] },
  gamedev: { key: "member.title.gamedev", titles: ["Game and app developer"] },
  designer: { key: "member.title.designer", titles: ["Graphic designer"] },
  markets: { key: "member.title.markets", titles: ["Markets analyst"] },
  teacher: { key: "member.title.teacher", titles: ["Teacher"] },
};

/**
 * The title to draw for a member: its translation when it is a shipped member with a shipped title, and
 * the stored title in every other case, including a blank one.
 */
export function memberTitle(
  t: T,
  member: { id: string; title: string },
): string {
  const shipped = Object.hasOwn(SHIPPED, member.id)
    ? SHIPPED[member.id]
    : undefined;
  if (!shipped?.titles.includes(member.title)) return member.title;
  return t(shipped.key);
}
