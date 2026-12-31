/*
 * D480 (docs/M1_PLAN.md, section 411): the old notes that may hold a password, in Settings. The person asks for the
 * check, sees each note as it is cleaned today, can show its stored text, and keeps or deletes it.
 *
 * A check is one request per member and page, so no single request has to outlast every computer. What a delete says
 * comes from the delete's own answer, and the note leaves the list with no new check.
 *
 * The stored text lives only in this screen's own state, never in the query cache, and goes when the row is closed.
 * Where the server offers nothing (a remote session, no computer), the section draws nothing.
 */
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { PageSection } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { client, tryClient } from "@/lib/client";
import { useAppLanguage } from "../i18n/provider";

const BASE = "/api/freeduet/old-notes";

type Texts = Partial<
  Record<"asked" | "worked" | "corrected" | "dropped" | "text", string>
>;
export type OldNote = {
  member: string;
  memberName: string;
  id: string;
  kind: "note" | "review";
  at: string;
  version: string;
  clean: Texts;
};
type Check = {
  notes: OldNote[];
  kept: number;
  unreadable: number;
  unreached: string[];
  partial: string[];
};
type Page = {
  notes: OldNote[];
  kept: number;
  unreadable: number;
  unreached: boolean;
  partial: boolean;
  next: string | null;
};
type Outcome = "deleted" | "changed" | "gone" | "failed";
type Progress = { name: string; n: number; total: number };
type Stored = { file: Texts | null; row: Texts | null };

const keyOf = (note: OldNote) => `${note.member}/${note.id}`;
const noteUrl = (note: OldNote, what: "stored" | "keep" | "delete") =>
  `${BASE}/${encodeURIComponent(note.member)}/${encodeURIComponent(note.id)}/${what}`;

function Fields({ texts }: { texts: Texts }) {
  const { t } = useAppLanguage();
  return (
    <div className="[overflow-wrap:anywhere]">
      {texts.asked ? <p className="font-medium">{texts.asked}</p> : null}
      {texts.worked ? (
        <p>{t("notebook.worked", { text: texts.worked })}</p>
      ) : null}
      {texts.corrected ? (
        <p>{t("notebook.corrected", { text: texts.corrected })}</p>
      ) : null}
      {texts.dropped ? (
        <p>{t("notebook.dropped", { text: texts.dropped })}</p>
      ) : null}
      {texts.text ? <p>{texts.text}</p> : null}
    </div>
  );
}

function Row({
  note,
  busy,
  onKeep,
  onDelete,
  onError,
}: {
  note: OldNote;
  busy: boolean;
  onKeep: () => void;
  onDelete: () => void;
  onError: () => void;
}) {
  const { t, date } = useAppLanguage();
  const [stored, setStored] = useState<Stored | null>(null);

  async function toggle() {
    if (stored) return setStored(null);
    try {
      const response = await client(noteUrl(note, "stored"), {
        fallback: t("oldNotes.actionError"),
      });
      setStored((await response.json()) as Stored);
    } catch {
      onError();
    }
  }

  return (
    <li className="flex flex-col gap-2 py-3" data-testid="old-note">
      <p className="text-muted-foreground">
        {note.memberName}
        {" · "}
        {date(new Date(note.at), { dateStyle: "medium", timeStyle: "short" })}
        {note.kind === "review" ? ` · ${t("oldNotes.review")}` : ""}
      </p>
      <Fields texts={note.clean} />
      {stored ? (
        <div
          className="flex flex-col gap-2 rounded-md border p-3"
          data-testid="old-note-stored"
        >
          {stored.file ? (
            <div>
              <p className="text-muted-foreground">{t("oldNotes.inFile")}</p>
              <Fields texts={stored.file} />
            </div>
          ) : null}
          {stored.row ? (
            <div>
              <p className="text-muted-foreground">{t("oldNotes.inServer")}</p>
              <Fields texts={stored.row} />
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void toggle()} size="sm" variant="outline">
          {t(stored ? "oldNotes.hide" : "oldNotes.show")}
        </Button>
        <Button disabled={busy} onClick={onKeep} size="sm" variant="outline">
          {t("oldNotes.keep")}
        </Button>
        <Button
          disabled={busy}
          onClick={onDelete}
          size="sm"
          variant="destructive"
        >
          {t("notebook.delete")}
        </Button>
      </div>
    </li>
  );
}

export function OldNotesSetting() {
  const { t } = useAppLanguage();
  const available = useQuery({
    queryKey: ["old-notes", "available"],
    queryFn: async () => {
      await client(BASE, { fallback: "Not available." });
      return true;
    },
    retry: false,
  });
  const [found, setFound] = useState<Check | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  /** False once the screen is closed, so a check does not go on asking computers. */
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  if (!available.data) return null;

  async function check() {
    const started = await tryClient(`${BASE}/check`, { method: "POST" });
    if (started.status === 409) return setMessages([t("oldNotes.busy")]);
    if (!started.ok) throw new Error("not started");
    const { walk, members } = (await started.json()) as {
      walk: string;
      members: { id: string; name: string }[];
    };
    let all: Check = {
      notes: [],
      kept: 0,
      unreadable: 0,
      unreached: [],
      partial: [],
    };
    for (const [index, member] of members.entries()) {
      setProgress({ name: member.name, n: index + 1, total: members.length });
      let after: string | undefined;
      do {
        if (!open.current) return;
        let page: Page | null = null;
        try {
          const response = await tryClient(
            `${BASE}/check/${encodeURIComponent(member.id)}`,
            { method: "POST", body: { walk, after } },
          );
          // Another check took this one's place: what follows would only be refused.
          if (response.status === 409) return setMessages([t("oldNotes.busy")]);
          if (response.ok) page = (await response.json()) as Page;
        } catch {
          page = null;
        }
        if (!page || page.unreached) {
          all = { ...all, unreached: [...all.unreached, member.name] };
          break;
        }
        all = {
          notes: [...all.notes, ...page.notes],
          kept: all.kept + page.kept,
          unreadable: all.unreadable + page.unreadable,
          unreached: all.unreached,
          partial:
            page.partial && !all.partial.includes(member.name)
              ? [...all.partial, member.name]
              : all.partial,
        };
        after = page.next ?? undefined;
      } while (after);
    }
    setFound(all);
  }

  /** One thing at a time; a failure says so and leaves the list as it was. */
  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    setMessages([]);
    try {
      await action();
    } catch {
      setMessages([failure]);
    }
    setProgress(null);
    setConfirming(false);
    setBusy(false);
  }

  const without = (note: OldNote) =>
    setFound((now) =>
      now
        ? {
            ...now,
            notes: now.notes.filter((each) => keyOf(each) !== keyOf(note)),
          }
        : now,
    );

  /** One request for each note; each answer is said as it is. No answer means the screen does not know. */
  async function remove(notes: OldNote[]) {
    const count = { changed: 0, failed: 0, unsure: 0 };
    for (const note of notes) {
      if (!open.current) return;
      try {
        const response = await tryClient(noteUrl(note, "delete"), {
          method: "POST",
          body: { confirm: true, version: note.version },
        });
        if (!response.ok) throw new Error("no outcome");
        const { outcome } = (await response.json()) as { outcome: Outcome };
        if (outcome === "deleted" || outcome === "gone") without(note);
        else count[outcome] += 1;
      } catch {
        count.unsure += 1;
      }
    }
    setMessages(
      (["failed", "changed", "unsure"] as const)
        .filter((key) => count[key])
        .map((key) => t(`oldNotes.${key}`, { count: count[key] })),
    );
  }

  async function keep(note: OldNote) {
    const response = await tryClient(noteUrl(note, "keep"), {
      method: "POST",
      body: { version: note.version },
    });
    if (!response.ok) return setMessages([t("oldNotes.actionError")]);
    without(note);
    setFound((now) => (now ? { ...now, kept: now.kept + 1 } : now));
  }

  const notes = found?.notes ?? [];
  return (
    <PageSection title={t("oldNotes.title")}>
      <div
        className="mt-3 flex flex-col items-start gap-2 text-sm"
        data-testid="old-notes"
      >
        <p>{t("oldNotes.lead")}</p>
        <Button
          disabled={busy}
          onClick={() => void run(check, t("oldNotes.error"))}
          size="sm"
          variant="outline"
        >
          {t("oldNotes.check")}
        </Button>
        {progress ? (
          <p role="status">{t("oldNotes.checking", progress)}</p>
        ) : null}
        {found ? (
          <>
            <p role="status">
              {notes.length
                ? t("oldNotes.count", { count: notes.length })
                : t("oldNotes.none")}
            </p>
            <p className="text-muted-foreground">{t("oldNotes.limits")}</p>
            {found.kept ? (
              <p>{t("oldNotes.kept", { count: found.kept })}</p>
            ) : null}
            {found.unreadable ? (
              <p>{t("oldNotes.unreadable", { count: found.unreadable })}</p>
            ) : null}
            {found.unreached.length ? (
              <p>
                {t("oldNotes.unreached", {
                  names: found.unreached.join(", "),
                })}
              </p>
            ) : null}
            {found.partial.length ? (
              <p>
                {t("oldNotes.partial", { names: found.partial.join(", ") })}
              </p>
            ) : null}
          </>
        ) : null}
        {messages.map((message) => (
          <p className="text-destructive" key={message} role="alert">
            {message}
          </p>
        ))}
        {notes.length ? (
          <>
            <p>{t("oldNotes.removes")}</p>
            <p>{t("oldNotes.stays")}</p>
            <ul className="w-full divide-y">
              {notes.map((note) => (
                <Row
                  busy={busy}
                  // A note whose stored text changed is a new row, so no older text stays open under it.
                  key={`${keyOf(note)}/${note.version}`}
                  note={note}
                  onDelete={() =>
                    void run(() => remove([note]), t("oldNotes.actionError"))
                  }
                  onError={() => setMessages([t("oldNotes.actionError")])}
                  onKeep={() =>
                    void run(() => keep(note), t("oldNotes.actionError"))
                  }
                />
              ))}
            </ul>
            {confirming ? (
              <div className="flex flex-col items-start gap-2">
                <p>{t("oldNotes.confirm", { count: notes.length })}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={busy}
                    onClick={() => setConfirming(false)}
                    size="sm"
                    variant="outline"
                  >
                    {t("notebook.cancel")}
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run(() => remove(notes), t("oldNotes.actionError"))
                    }
                    size="sm"
                    variant="destructive"
                  >
                    {t("oldNotes.confirmYes")}
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                disabled={busy}
                onClick={() => setConfirming(true)}
                size="sm"
                variant="destructive"
              >
                {t("oldNotes.deleteAll")}
              </Button>
            )}
          </>
        ) : null}
      </div>
    </PageSection>
  );
}
