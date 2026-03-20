import Link from "next/link";
import { ArrowUpRight, FileText, Mic, Upload } from "lucide-react";
import { formatNoteDate, getAcceptedText, getSourceLabel, getStatusLabel } from "@/lib/note-utils";
import type { NoteRecord } from "@/lib/types";

function SourceIcon({ source_type: sourceType }: Pick<NoteRecord, "source_type">) {
  if (sourceType === "live_audio") {
    return <Mic className="h-4 w-4" />;
  }

  if (sourceType === "audio_upload") {
    return <Upload className="h-4 w-4" />;
  }

  return <FileText className="h-4 w-4" />;
}

export function NotesList({ notes }: { notes: NoteRecord[] }) {
  if (!notes.length) {
    return (
      <section className="panel flex flex-col gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--ink-soft)]">
            First note
          </p>
          <h2 className="font-heading text-2xl font-semibold text-[var(--ink)]">
            Capture a conversation, event, or rough idea.
          </h2>
          <p className="text-sm leading-7 text-[var(--ink-soft)]">
            Start with manual text, record live audio, or upload an audio file and let AI
            refine it when you are ready.
          </p>
        </div>
        <Link className="button-primary w-fit" href="/notes/new">
          Create your first note
        </Link>
      </section>
    );
  }

  return (
    <section className="grid gap-4">
      {notes.map((note) => (
        <Link
          className="panel group grid gap-4 transition-transform duration-200 hover:-translate-y-0.5"
          href={`/notes/${note.id}`}
          key={note.id}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink)]">
                <SourceIcon source_type={note.source_type} />
                {getSourceLabel(note.source_type, note.source_provider)}
              </div>
              <h3 className="font-heading text-xl font-semibold text-[var(--ink)]">
                {note.title}
              </h3>
            </div>
            <ArrowUpRight className="h-5 w-5 text-[var(--ink-soft)] transition group-hover:text-[var(--accent)]" />
          </div>

          <p className="line-clamp-3 text-sm leading-7 text-[var(--ink-soft)]">
            {getAcceptedText(note) || "No transcript yet."}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-soft)]">
            <span className="status-pill">{getStatusLabel(note.status)}</span>
            <span>{formatNoteDate(note.updated_at)}</span>
          </div>
        </Link>
      ))}
    </section>
  );
}
