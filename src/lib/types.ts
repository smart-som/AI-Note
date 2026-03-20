import type { SupabaseClient } from "@supabase/supabase-js";

export const NOTE_SOURCE_TYPES = [
  "manual",
  "live_audio",
  "audio_upload",
  "meeting",
] as const;

export const NOTE_SOURCE_PROVIDERS = [
  "manual_entry",
  "browser_mic",
  "file_upload",
  "zoom",
  "google_meet",
  "teams",
] as const;

export const NOTE_STATUSES = [
  "draft",
  "uploaded",
  "transcribing",
  "transcribed",
  "improving",
  "ready",
  "failed",
] as const;

export const NOTE_ACCEPTED_VERSIONS = ["original", "improved"] as const;
export const AUDIO_BUCKET = "note-audio";

export type NoteSourceType = (typeof NOTE_SOURCE_TYPES)[number];
export type NoteSourceProvider = (typeof NOTE_SOURCE_PROVIDERS)[number];
export type NoteStatus = (typeof NOTE_STATUSES)[number];
export type NoteAcceptedVersion = (typeof NOTE_ACCEPTED_VERSIONS)[number];

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface NoteSourceMetadata {
  adapter_version?: string;
  event_label?: string;
  file_name?: string;
  file_size_bytes?: number;
  last_error?: string;
  mime_type?: string;
  recording_seconds?: number;
  [key: string]: Json | undefined;
}

export interface Database {
  public: {
    Tables: {
      notes: {
        Row: {
          accepted_version: NoteAcceptedVersion;
          audio_path: string | null;
          created_at: string;
          id: string;
          improved_text: string | null;
          original_text: string | null;
          source_metadata: Json;
          source_provider: NoteSourceProvider;
          source_type: NoteSourceType;
          status: NoteStatus;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          accepted_version?: NoteAcceptedVersion;
          audio_path?: string | null;
          created_at?: string;
          id?: string;
          improved_text?: string | null;
          original_text?: string | null;
          source_metadata?: Json;
          source_provider: NoteSourceProvider;
          source_type: NoteSourceType;
          status?: NoteStatus;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          accepted_version?: NoteAcceptedVersion;
          audio_path?: string | null;
          created_at?: string;
          id?: string;
          improved_text?: string | null;
          original_text?: string | null;
          source_metadata?: Json;
          source_provider?: NoteSourceProvider;
          source_type?: NoteSourceType;
          status?: NoteStatus;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type NoteRecord = Database["public"]["Tables"]["notes"]["Row"];
export type NoteInsert = Database["public"]["Tables"]["notes"]["Insert"];
export type NoteUpdate = Database["public"]["Tables"]["notes"]["Update"];
export type AppSupabaseClient = SupabaseClient<Database>;
