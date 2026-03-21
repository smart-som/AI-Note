import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { transcribeAudio } from "@/lib/ai";
import { getErrorStatus, normalizeAIError } from "@/lib/ai-errors";
import { getApiContext, handleApiError, jsonError, resolveParams } from "@/lib/api";
import { downloadAudioFile, getNoteForUser, updateNoteRecord } from "@/lib/notes";
import { mergeSourceMetadata } from "@/lib/note-utils";
import { isSupabaseSetupError } from "@/lib/supabase-setup";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getApiContext();
  if ("error" in context) {
    return context.error;
  }

  try {
    const { id } = await resolveParams(params);
    const note = await getNoteForUser(context.supabase, context.user.id, id);

    if (!note.audio_path) {
      return jsonError("There is no audio attached to this note.");
    }

    if (note.status === "transcribing") {
      return jsonError("This note is already being transcribed.", 409);
    }

    await updateNoteRecord(context.supabase, id, context.user.id, {
      status: "transcribing",
    });

    const audioBlob = await downloadAudioFile(context.supabase, note.audio_path);
    const metadata =
      note.source_metadata && typeof note.source_metadata === "object" && !Array.isArray(note.source_metadata)
        ? note.source_metadata
        : {};
    const sourceName =
      typeof metadata.file_name === "string" ? metadata.file_name : "recording.webm";
    const sourceMimeType =
      typeof metadata.mime_type === "string" ? metadata.mime_type : audioBlob.type || "audio/webm";

    const file = new File([audioBlob], sourceName, {
      type: sourceMimeType,
    });

    let transcript: string;

    try {
      transcript = await transcribeAudio(file);
    } catch (error) {
      throw normalizeAIError(error, "transcribe");
    }

    const updatedNote = await updateNoteRecord(context.supabase, id, context.user.id, {
      accepted_version: "original",
      improved_text: null,
      original_text: transcript,
      source_metadata: mergeSourceMetadata(note.source_metadata, {
        last_error: undefined,
      }),
      status: "transcribed",
    });

    revalidatePath("/");
    revalidatePath(`/notes/${id}`);

    return NextResponse.json({ note: updatedNote });
  } catch (error) {
    if (isSupabaseSetupError(error)) {
      return handleApiError(error, "Unable to transcribe audio.");
    }

    try {
      const { id } = await resolveParams(params);
      const note = await getNoteForUser(context.supabase, context.user.id, id);
      const failedNote = await updateNoteRecord(context.supabase, id, context.user.id, {
        source_metadata: mergeSourceMetadata(note.source_metadata, {
          last_error: error instanceof Error ? error.message : "Unable to transcribe audio.",
        }),
        status: "failed",
      });

      return NextResponse.json(
        {
          error: error instanceof Error ? error.message : "Unable to transcribe audio.",
          note: failedNote,
        },
        { status: getErrorStatus(error) },
      );
    } catch (updateError) {
      return handleApiError(updateError, "Unable to transcribe audio.");
    }
  }
}
