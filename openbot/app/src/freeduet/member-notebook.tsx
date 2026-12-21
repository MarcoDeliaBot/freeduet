import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DuetCard, Tile } from "@/components/duet/kit";
import { client } from "@/lib/client";
import { useAppLanguage } from "./i18n/provider";
import "./light/tokens.css";

/*
 * The notebook of one member (docs/M1_PLAN.md, D267): the short notes the member keeps after each finished task, read
 * only, with "Delete" for each note and "Delete all". It sits under the panel on the member's Files page, the smallest place
 * that fits: the notes are files in the member's own workspace, and the person already looks there for what the member saved.
 *
 * WHAT IT ASKS. `GET /api/freeduet/notebook/:botId` (the person's own notes, newest first; the route answers 404 for a
 * member the person may not use) and `DELETE` on the same path, with a note's id for one. Nothing here edits a note.
 */

export type NotebookNote = {
  id: string;
  at: string;
  asked: string;
  worked: string;
  corrected: string;
  /** D405: ideas the member dropped for the task, with the reason; absent or empty when nothing was dropped. */
  dropped?: string;
};

/** D405: a weekly look-back of the member, read only. */
export type NotebookReview = { id: string; at: string; text: string };

export const notebookUrl = (botId: string) =>
  `/api/freeduet/notebook/${encodeURIComponent(botId)}`;
export const notebookQueryKey = (botId: string) =>
  ["member-notebook", botId] as const;

const quiet =
  "type-label min-h-11 shrink-0 rounded-full px-4 py-2 font-semibold text-duet-ink outline-none shadow-[inset_0_0_0_1px_var(--duet-hair)] transition-colors hover:bg-duet-card focus-visible:ring-3 focus-visible:ring-duet-violet/40 disabled:opacity-50";

function NoteRow({
  note,
  busy,
  onDelete,
}: {
  note: NotebookNote;
  busy: boolean;
  onDelete: () => void;
}) {
  const { t, date } = useAppLanguage();
  return (
    <li className="py-3" data-testid="notebook-note">
      <div className="flex flex-wrap items-start gap-3">
        <Tile icon="file" />
        <div className="min-w-[10rem] flex-1">
          <p className="type-label text-duet-ink-3">
            {date(new Date(note.at), {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <p className="type-row font-semibold [overflow-wrap:anywhere]">
            {note.asked}
          </p>
          <p className="type-sub text-duet-ink-2 [overflow-wrap:anywhere]">
            {t("notebook.worked", { text: note.worked })}
          </p>
          <p className="type-sub text-duet-ink-2 [overflow-wrap:anywhere]">
            {t("notebook.corrected", { text: note.corrected })}
          </p>
          {note.dropped ? (
            <p className="type-sub text-duet-ink-2 [overflow-wrap:anywhere]">
              {t("notebook.dropped", { text: note.dropped })}
            </p>
          ) : null}
        </div>
        <button
          className={`${quiet} ml-auto`}
          disabled={busy}
          onClick={onDelete}
          type="button"
        >
          {t("notebook.delete")}
        </button>
      </div>
    </li>
  );
}

function ReviewRow({
  review,
  busy,
  onDelete,
}: {
  review: NotebookReview;
  busy: boolean;
  onDelete: () => void;
}) {
  const { t, date } = useAppLanguage();
  return (
    <li className="py-3" data-testid="notebook-review">
      <div className="flex flex-wrap items-start gap-3">
        <Tile icon="file" />
        <div className="min-w-[10rem] flex-1">
          <p className="type-label text-duet-ink-3">
            {date(new Date(review.at), {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <p className="type-sub text-duet-ink-2 [overflow-wrap:anywhere]">
            {review.text}
          </p>
        </div>
        <button
          className={`${quiet} ml-auto`}
          disabled={busy}
          onClick={onDelete}
          type="button"
        >
          {t("notebook.delete")}
        </button>
      </div>
    </li>
  );
}

/** The notes of one member: `botId` is its agent id, `name` the name the words use. */
export function MemberNotebook({
  botId,
  name,
}: {
  botId: string;
  name: string;
}) {
  const { t } = useAppLanguage();
  const queryClient = useQueryClient();
  const notes = useQuery({
    queryKey: notebookQueryKey(botId),
    queryFn: async (): Promise<{
      notes: NotebookNote[];
      reviews: NotebookReview[];
    }> => {
      const response = await client(notebookUrl(botId), {
        fallback: t("notebook.loadError"),
      });
      const body = (await response.json()) as {
        notes?: NotebookNote[];
        reviews?: NotebookReview[];
      };
      return {
        notes: Array.isArray(body.notes) ? body.notes : [],
        reviews: Array.isArray(body.reviews) ? body.reviews : [],
      };
    },
  });
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(path: string) {
    setBusy(true);
    setError(null);
    try {
      await client(path, {
        method: "DELETE",
        fallback: t("notebook.deleteError"),
      });
      await queryClient.invalidateQueries({
        queryKey: notebookQueryKey(botId),
      });
    } catch (failure) {
      setError(
        failure instanceof Error && !(failure instanceof TypeError)
          ? failure.message
          : t("notebook.deleteError"),
      );
    }
    setConfirming(false);
    setBusy(false);
  }

  return (
    <section
      aria-labelledby="notebook-title"
      className="mt-8 flex flex-col gap-4"
      data-testid="member-notebook"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-[12rem] flex-1">
          <h2 className="type-row font-semibold" id="notebook-title">
            {t("notebook.title")}
          </h2>
          <p className="type-sub text-duet-ink-2">
            {t("notebook.lead", { name })}
          </p>
        </div>
        {notes.data &&
        (notes.data.notes.length > 0 || notes.data.reviews.length > 0) ? (
          confirming ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                className={quiet}
                disabled={busy}
                onClick={() => setConfirming(false)}
                type="button"
              >
                {t("notebook.cancel")}
              </button>
              <button
                className="type-label min-h-11 shrink-0 rounded-full bg-duet-black px-4 py-2 font-semibold text-duet-on-black transition-[filter,transform,opacity] hover:brightness-125 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-duet-violet/40 active:scale-[0.98] disabled:opacity-50"
                disabled={busy}
                onClick={() => void remove(notebookUrl(botId))}
                type="button"
              >
                {t("notebook.confirmAll")}
              </button>
            </div>
          ) : (
            <button
              className={quiet}
              disabled={busy}
              onClick={() => setConfirming(true)}
              type="button"
            >
              {t("notebook.deleteAll")}
            </button>
          )
        ) : null}
      </div>
      {error ? (
        <p className="type-label text-duet-red" role="alert">
          {error}
        </p>
      ) : null}
      {notes.isPending ? (
        <p className="type-sub text-duet-ink-3" role="status">
          {t("notebook.loading")}
        </p>
      ) : notes.error ? (
        <p className="type-sub text-duet-red" role="alert">
          {notes.error instanceof Error && !(notes.error instanceof TypeError)
            ? notes.error.message
            : t("notebook.loadError")}
        </p>
      ) : notes.data.notes.length === 0 ? (
        <DuetCard className="px-4 py-4" role="status">
          <p className="type-sub text-duet-ink-2">
            {t("notebook.empty", { name })}
          </p>
        </DuetCard>
      ) : (
        <DuetCard className="px-4 py-2">
          <ul className="divide-y divide-duet-hair">
            {notes.data.notes.map((note) => (
              <NoteRow
                busy={busy}
                key={note.id}
                note={note}
                onDelete={() =>
                  void remove(
                    `${notebookUrl(botId)}/${encodeURIComponent(note.id)}`,
                  )
                }
              />
            ))}
          </ul>
        </DuetCard>
      )}
      {notes.data && notes.data.reviews.length > 0 ? (
        <div className="flex flex-col gap-2" data-testid="notebook-reviews">
          <div>
            <h3 className="type-row font-semibold">
              {t("notebook.reviewsTitle")}
            </h3>
            <p className="type-sub text-duet-ink-2">
              {t("notebook.reviewsLead", { name })}
            </p>
          </div>
          <DuetCard className="px-4 py-2">
            <ul className="divide-y divide-duet-hair">
              {notes.data.reviews.map((review) => (
                <ReviewRow
                  busy={busy}
                  key={review.id}
                  onDelete={() =>
                    void remove(
                      `${notebookUrl(botId)}/${encodeURIComponent(review.id)}`,
                    )
                  }
                  review={review}
                />
              ))}
            </ul>
          </DuetCard>
        </div>
      ) : null}
    </section>
  );
}
