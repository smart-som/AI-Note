"use client";

import type { ChangeEvent } from "react";
import { startTransition, useState } from "react";
import { FilePenLine, Mic, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { LiveRecorder } from "@/components/live-recorder";
import type { NoteRecord, NoteSourceProvider, NoteSourceType } from "@/lib/types";

type CreateMode = "manual" | "live_audio" | "audio_upload";

interface ApiNoteResponse {
  note: NoteRecord;
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const json = (await response.json()) as T & { error?: string };

  if (!response.ok) {
    throw new Error(json.error || "The request could not be completed.");
  }

  return json;
}

export function CreateNoteShell() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manualText, setManualText] = useState("");
  const [mode, setMode] = useState<CreateMode>("manual");
  const [statusMessage, setStatusMessage] = useState("");
  const [title, setTitle] = useState("");

  async function createNote(input: {
    originalText?: string;
    sourceMetadata?: Record<string, unknown>;
    sourceProvider: NoteSourceProvider;
    sourceType: NoteSourceType;
  }) {
    const response = await fetch("/api/notes", {
      body: JSON.stringify({
        originalText: input.originalText,
        sourceMetadata: input.sourceMetadata,
        sourceProvider: input.sourceProvider,
        sourceType: input.sourceType,
        title,
      }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    return parseApiResponse<ApiNoteResponse>(response);
  }

  async function handleManualSave() {
    setError("");
    setStatusMessage("");

    if (!manualText.trim()) {
      setError("Add some source notes before saving.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { note } = await createNote({
        originalText: manualText,
        sourceProvider: "manual_entry",
        sourceType: "manual",
      });

      startTransition(() => {
        router.push(`/notes/${note.id}`);
        router.refresh();
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "We could not save that note.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAudioFlow(
    file: File,
    sourceType: Extract<NoteSourceType, "live_audio" | "audio_upload">,
    sourceProvider: Extract<NoteSourceProvider, "browser_mic" | "file_upload">,
    recordingSeconds?: number,
  ) {
    setError("");
    setIsSubmitting(true);

    try {
      setStatusMessage("Creating note session...");
      const { note } = await createNote({
        sourceMetadata: {
          file_name: file.name,
          file_size_bytes: file.size,
          mime_type: file.type,
          recording_seconds: recordingSeconds,
        },
        sourceProvider,
        sourceType,
      });

      setStatusMessage("Uploading audio...");
      const formData = new FormData();
      formData.append("file", file);
      if (typeof recordingSeconds === "number") {
        formData.append("recordingSeconds", String(recordingSeconds));
      }

      const uploadResponse = await fetch(`/api/notes/${note.id}/audio`, {
        body: formData,
        method: "POST",
      });
      await parseApiResponse<ApiNoteResponse>(uploadResponse);

      setStatusMessage("Transcribing audio...");
      const transcribeResponse = await fetch(`/api/notes/${note.id}/transcribe`, {
        method: "POST",
      });
      await parseApiResponse<ApiNoteResponse>(transcribeResponse);

      startTransition(() => {
        router.push(`/notes/${note.id}`);
        router.refresh();
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "We could not process that audio note.",
      );
    } finally {
      setIsSubmitting(false);
      setStatusMessage("");
    }
  }

  async function handleUploadChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    await handleAudioFlow(file, "audio_upload", "file_upload");
    event.target.value = "";
  }

  async function handleRecorded(blob: Blob, recordingSeconds: number) {
    const file = new File([blob], `live-note-${Date.now()}.webm`, {
      type: blob.type || "audio/webm",
    });

    await handleAudioFlow(file, "live_audio", "browser_mic", recordingSeconds);
  }

  return (
    <div className="grid gap-6">
      <section className="panel grid gap-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
            New note
          </p>
          <h1 className="font-heading text-4xl font-semibold text-[var(--ink)] sm:text-5xl">
            Capture rough input now. Refine it with AI after.
          </h1>
          <p className="max-w-2xl text-sm leading-7 text-[var(--ink-soft)]">
            This flow is ready for manual notes today and future meeting adapters later.
            Every source feeds the same review and improvement pipeline.
          </p>
        </div>

        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
            Note title
          </span>
          <div className="input-shell">
            <input
              className="input-base"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Weekly review, event recap, customer call..."
              type="text"
              value={title}
            />
          </div>
        </label>

        <div className="grid grid-cols-3 gap-2 rounded-[28px] bg-white/60 p-2">
          <button
            className={mode === "manual" ? "mode-pill-active" : "mode-pill"}
            onClick={() => setMode("manual")}
            type="button"
          >
            <FilePenLine className="h-4 w-4" />
            Manual
          </button>
          <button
            className={mode === "live_audio" ? "mode-pill-active" : "mode-pill"}
            onClick={() => setMode("live_audio")}
            type="button"
          >
            <Mic className="h-4 w-4" />
            Live
          </button>
          <button
            className={mode === "audio_upload" ? "mode-pill-active" : "mode-pill"}
            onClick={() => setMode("audio_upload")}
            type="button"
          >
            <Upload className="h-4 w-4" />
            Upload
          </button>
        </div>
      </section>

      {mode === "manual" ? (
        <section className="panel grid gap-4">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-semibold text-[var(--ink)]">
              Manual note capture
            </h2>
            <p className="text-sm leading-7 text-[var(--ink-soft)]">
              Save your raw draft first. The detail screen will let you improve it with AI
              without losing the original.
            </p>
          </div>
          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
              Source note
            </span>
            <textarea
              className="textarea-base min-h-[260px]"
              onChange={(event) => setManualText(event.target.value)}
              placeholder="Paste rough meeting notes, type what was said, or jot down key moments as they happen..."
              value={manualText}
            />
          </label>
          <div className="sticky bottom-4 flex flex-col gap-3 rounded-[30px] border border-white/80 bg-white/85 p-4 shadow-soft backdrop-blur">
            <button className="button-primary w-full justify-center" disabled={isSubmitting} onClick={handleManualSave} type="button">
              {isSubmitting ? "Saving note..." : "Save note"}
            </button>
            <p className="text-xs leading-6 text-[var(--ink-soft)]">
              AI improvement stays optional and non-destructive.
            </p>
          </div>
        </section>
      ) : null}

      {mode === "live_audio" ? (
        <section className="panel">
          <LiveRecorder disabled={isSubmitting} onRecorded={handleRecorded} />
        </section>
      ) : null}

      {mode === "audio_upload" ? (
        <section className="panel grid gap-4">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-semibold text-[var(--ink)]">
              Upload an existing recording
            </h2>
            <p className="text-sm leading-7 text-[var(--ink-soft)]">
              Use this for event audio, interview clips, or exported recordings. The app
              uploads first, then transcribes it on the server.
            </p>
          </div>

          <label className="grid gap-3 rounded-[30px] border border-dashed border-[var(--accent)]/40 bg-[var(--surface)] px-5 py-8 text-center">
            <span className="font-heading text-xl font-semibold text-[var(--ink)]">
              Choose an audio file
            </span>
            <span className="text-sm text-[var(--ink-soft)]">
              Supported: common audio formats like MP3, WAV, M4A, OGG, and WEBM.
            </span>
            <input
              accept="audio/*"
              className="sr-only"
              disabled={isSubmitting}
              onChange={handleUploadChange}
              type="file"
            />
            <span className="button-primary mx-auto w-fit">Pick file</span>
          </label>
        </section>
      ) : null}

      {statusMessage ? (
        <p className="rounded-[24px] bg-[var(--sage-soft)] px-4 py-3 text-sm text-[var(--ink)]">
          {statusMessage}
        </p>
      ) : null}
      {error ? <p className="rounded-[24px] bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
