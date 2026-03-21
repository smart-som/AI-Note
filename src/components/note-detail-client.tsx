"use client";

import { startTransition, useState } from "react";
import { Copy, Download, Sparkles, WandSparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { copyNoteToClipboard, downloadNoteAsPdf } from "@/lib/note-export";
import { formatNoteDate, getAcceptedText, getSourceLabel, getStatusLabel } from "@/lib/note-utils";
import type { NoteRecord } from "@/lib/types";

interface NoteDetailClientProps {
  note: NoteRecord;
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const json = (await response.json()) as T & { error?: string };

  if (!response.ok) {
    throw new Error(json.error || "The request could not be completed.");
  }

  return json;
}

export function NoteDetailClient({ note }: NoteDetailClientProps) {
  const router = useRouter();
  const [currentNote, setCurrentNote] = useState(note);
  const [draftOriginalText, setDraftOriginalText] = useState(note.original_text ?? "");
  const [draftTitle, setDraftTitle] = useState(note.title);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isWorking, setIsWorking] = useState(false);

  async function syncNote(url: string, init: RequestInit) {
    setError("");
    setInfoMessage("");
    setIsWorking(true);

    try {
      const response = await fetch(url, init);
      const result = await parseApiResponse<{ note: NoteRecord }>(response);
      setCurrentNote(result.note);
      setDraftTitle(result.note.title);
      setDraftOriginalText(result.note.original_text ?? "");

      startTransition(() => {
        router.refresh();
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "We could not update this note.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  async function handleSaveEdits() {
    await syncNote(`/api/notes/${currentNote.id}`, {
      body: JSON.stringify({
        originalText: draftOriginalText,
        title: draftTitle,
      }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "PATCH",
    });
    setIsEditing(false);
  }

  async function handleCopy() {
    setError("");
    setInfoMessage("");

    try {
      await copyNoteToClipboard(currentNote);
      setInfoMessage("Copied note to clipboard.");
    } catch {
      setError("We could not copy this note right now.");
    }
  }

  function handleDownloadPdf() {
    setError("");
    setInfoMessage("");

    try {
      downloadNoteAsPdf(currentNote);
      setInfoMessage("PDF download started.");
    } catch {
      setError("We could not generate the PDF right now.");
    }
  }

  async function handleImprove() {
    await syncNote(`/api/notes/${currentNote.id}/improve`, {
      method: "POST",
    });
  }

  async function handleTranscribe() {
    await syncNote(`/api/notes/${currentNote.id}/transcribe`, {
      method: "POST",
    });
  }

  async function handleAccept(version: "original" | "improved") {
    await syncNote(`/api/notes/${currentNote.id}/accept-version`, {
      body: JSON.stringify({ version }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "PATCH",
    });
  }

  const acceptedText = getAcceptedText(currentNote);
  const canImprove = Boolean(currentNote.original_text?.trim());
  const canTranscribe = Boolean(currentNote.audio_path && !currentNote.original_text?.trim());

  return (
    <div className="grid gap-6">
      <section className="panel grid gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink)]">
              <Sparkles className="h-4 w-4" />
              {getSourceLabel(currentNote.source_type, currentNote.source_provider)}
            </div>
            {isEditing ? (
              <div className="input-shell">
                <input
                  className="input-base text-3xl font-semibold"
                  onChange={(event) => setDraftTitle(event.target.value)}
                  type="text"
                  value={draftTitle}
                />
              </div>
            ) : (
              <h1 className="font-heading text-4xl font-semibold text-[var(--ink)] sm:text-5xl">
                {currentNote.title}
              </h1>
            )}
            <p className="text-sm text-[var(--ink-soft)]">
              Last updated {formatNoteDate(currentNote.updated_at)}
            </p>
          </div>
          <span className="status-pill">{getStatusLabel(currentNote.status)}</span>
        </div>

        <div className="rounded-[30px] border border-white/70 bg-white/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
                Active version
              </p>
              <p className="mt-1 text-sm text-[var(--ink-soft)]">
                {currentNote.accepted_version === "improved" ? "Improved note selected" : "Original note selected"}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                className={currentNote.accepted_version === "original" ? "button-secondary" : "button-tertiary"}
                disabled={isWorking}
                onClick={() => handleAccept("original")}
                type="button"
              >
                Use original
              </button>
              <button
                className={currentNote.accepted_version === "improved" ? "button-primary" : "button-tertiary"}
                disabled={isWorking || !currentNote.improved_text}
                onClick={() => handleAccept("improved")}
                type="button"
              >
                Use improved
              </button>
            </div>
          </div>
          <div className="mt-4 whitespace-pre-wrap rounded-[24px] bg-[var(--surface)] p-4 text-sm leading-7 text-[var(--ink)]">
            {acceptedText || "No note content has been saved yet."}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {canTranscribe ? (
            <button className="button-secondary" disabled={isWorking} onClick={handleTranscribe} type="button">
              {isWorking ? "Working..." : "Transcribe audio"}
            </button>
          ) : null}
          {canImprove ? (
            <button className="button-primary" disabled={isWorking} onClick={handleImprove} type="button">
              <WandSparkles className="h-4 w-4" />
              {isWorking ? "Working..." : currentNote.improved_text ? "Refresh AI draft" : "Improve with AI"}
            </button>
          ) : null}
          <button
            className="button-secondary"
            disabled={isWorking || !acceptedText.trim()}
            onClick={handleCopy}
            type="button"
          >
            <Copy className="h-4 w-4" />
            Copy
          </button>
          <button
            className="button-secondary"
            disabled={isWorking || !acceptedText.trim()}
            onClick={handleDownloadPdf}
            type="button"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
          <button
            className="button-tertiary"
            disabled={isWorking}
            onClick={() => setIsEditing((value) => !value)}
            type="button"
          >
            {isEditing ? "Cancel editing" : "Edit original"}
          </button>
          {isEditing ? (
            <button className="button-secondary" disabled={isWorking} onClick={handleSaveEdits} type="button">
              Save edits
            </button>
          ) : null}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <article className="panel grid gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
              Original note / transcript
            </p>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-soft)]">
              This is the source of truth. Editing it clears any stale AI draft so the next
              improvement pass stays accurate.
            </p>
          </div>
          {isEditing ? (
            <textarea
              className="textarea-base min-h-[320px]"
              onChange={(event) => setDraftOriginalText(event.target.value)}
              value={draftOriginalText}
            />
          ) : (
            <div className="whitespace-pre-wrap rounded-[24px] bg-white/60 p-4 text-sm leading-7 text-[var(--ink)]">
              {currentNote.original_text || "No source text yet. Upload or transcribe audio first."}
            </div>
          )}
        </article>

        <article className="panel grid gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
              Improved version
            </p>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-soft)]">
              The app keeps this separate from the original so you can compare, accept, or
              discard it.
            </p>
          </div>
          <div className="whitespace-pre-wrap rounded-[24px] bg-white/60 p-4 text-sm leading-7 text-[var(--ink)]">
            {currentNote.improved_text || "No AI draft yet. Tap 'Improve with AI' when you want a cleaner version."}
          </div>
        </article>
      </section>

      {infoMessage ? (
        <p className="rounded-[24px] bg-[var(--sage-soft)] px-4 py-3 text-sm text-[var(--ink)]">
          {infoMessage}
        </p>
      ) : null}
      {error ? <p className="rounded-[24px] bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
