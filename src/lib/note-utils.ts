import type {
  NoteRecord,
  NoteSourceMetadata,
  NoteSourceProvider,
  NoteSourceType,
  NoteStatus,
} from "@/lib/types";

const SOURCE_LABELS: Record<NoteSourceType, string> = {
  audio_upload: "Uploaded recording",
  live_audio: "Live capture",
  manual: "Manual note",
  meeting: "Meeting adapter",
};

const PROVIDER_LABELS: Record<NoteSourceProvider, string> = {
  browser_mic: "Browser mic",
  file_upload: "File upload",
  google_meet: "Google Meet",
  manual_entry: "Manual entry",
  teams: "Teams",
  zoom: "Zoom",
};

const STATUS_LABELS: Record<NoteStatus, string> = {
  draft: "Draft",
  failed: "Needs attention",
  improving: "Improving note",
  ready: "Ready",
  transcribed: "Transcript ready",
  transcribing: "Transcribing audio",
  uploaded: "Audio uploaded",
};

export function deriveNoteTitle(
  title: string | undefined,
  originalText: string | undefined,
  sourceType: NoteSourceType,
) {
  if (title?.trim()) {
    return title.trim();
  }

  if (originalText?.trim()) {
    const compact = originalText.trim().replace(/\s+/g, " ");
    return compact.slice(0, 56) + (compact.length > 56 ? "..." : "");
  }

  return SOURCE_LABELS[sourceType];
}

export function getAcceptedText(note: Pick<NoteRecord, "accepted_version" | "improved_text" | "original_text">) {
  if (note.accepted_version === "improved" && note.improved_text?.trim()) {
    return note.improved_text;
  }

  return note.original_text ?? "";
}

export function getSourceLabel(sourceType: NoteSourceType, provider: NoteSourceProvider) {
  return `${SOURCE_LABELS[sourceType]} via ${PROVIDER_LABELS[provider]}`;
}

export function getStatusLabel(status: NoteStatus) {
  return STATUS_LABELS[status];
}

export function formatNoteDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatDuration(seconds: number) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (totalSeconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

export function mergeSourceMetadata(
  current: NoteRecord["source_metadata"] | undefined,
  patch: NoteSourceMetadata,
) {
  const base =
    current && typeof current === "object" && !Array.isArray(current)
      ? current
      : {};

  return {
    ...base,
    ...patch,
  };
}

export function buildAudioPath(noteId: string, userId: string, fileName: string) {
  const cleanName = fileName.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  const hasExtension = /\.[a-z0-9]+$/.test(cleanName);
  const finalName = hasExtension ? cleanName : `${cleanName || "recording"}.webm`;
  return `${userId}/${noteId}/${Date.now()}-${finalName}`;
}
