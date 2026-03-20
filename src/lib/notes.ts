import type { User } from "@supabase/supabase-js";
import {
  AUDIO_BUCKET,
  type AppSupabaseClient,
  type NoteInsert,
  type NoteRecord,
  type NoteUpdate,
} from "@/lib/types";
import { buildAudioPath, deriveNoteTitle } from "@/lib/note-utils";
import { normalizeSupabaseError } from "@/lib/supabase-setup";

export async function listNotesForUser(
  supabase: AppSupabaseClient,
  userId: string,
): Promise<NoteRecord[]> {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw normalizeSupabaseError(error, "Unable to list notes.");
  }

  return data as NoteRecord[];
}

export async function getNoteForUser(
  supabase: AppSupabaseClient,
  userId: string,
  noteId: string,
): Promise<NoteRecord> {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("id", noteId)
    .eq("user_id", userId)
    .single();

  if (error) {
    throw normalizeSupabaseError(error, "Unable to load the note.");
  }

  return data as NoteRecord;
}

export async function createNoteRecord(
  supabase: AppSupabaseClient,
  user: User,
  input: Omit<NoteInsert, "user_id" | "title"> & { title?: string; original_text?: string | null },
): Promise<NoteRecord> {
  const payload: NoteInsert = {
    ...input,
    title: deriveNoteTitle(input.title, input.original_text ?? undefined, input.source_type),
    user_id: user.id,
  };

  const { data, error } = await supabase.from("notes").insert(payload).select("*").single();

  if (error) {
    throw normalizeSupabaseError(error, "Unable to create the note.");
  }

  return data as NoteRecord;
}

export async function updateNoteRecord(
  supabase: AppSupabaseClient,
  noteId: string,
  userId: string,
  updates: NoteUpdate,
): Promise<NoteRecord> {
  const { data, error } = await supabase
    .from("notes")
    .update(updates)
    .eq("id", noteId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) {
    throw normalizeSupabaseError(error, "Unable to update the note.");
  }

  return data as NoteRecord;
}

export async function uploadAudioForNote(
  supabase: AppSupabaseClient,
  note: NoteRecord,
  file: File,
) {
  const path = buildAudioPath(note.id, note.user_id, file.name || "recording.webm");
  const { error } = await supabase.storage.from(AUDIO_BUCKET).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type || "audio/webm",
    upsert: true,
  });

  if (error) {
    throw normalizeSupabaseError(error, "Unable to upload audio.");
  }

  return path;
}

export async function downloadAudioFile(supabase: AppSupabaseClient, path: string) {
  const { data, error } = await supabase.storage.from(AUDIO_BUCKET).download(path);

  if (error) {
    throw normalizeSupabaseError(error, "Unable to download audio.");
  }

  return data;
}
