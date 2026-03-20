import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getApiContext, handleApiError, jsonError, resolveParams } from "@/lib/api";
import { getNoteForUser, updateNoteRecord, uploadAudioForNote } from "@/lib/notes";
import { mergeSourceMetadata } from "@/lib/note-utils";

function isAudioLikeFile(file: File) {
  return (
    file.size > 0 &&
    (file.type.startsWith("audio/") || /\.(mp3|wav|m4a|ogg|webm|aac)$/i.test(file.name))
  );
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getApiContext();
  if ("error" in context) {
    return context.error;
  }

  const { id } = await resolveParams(params);
  try {
    const note = await getNoteForUser(context.supabase, context.user.id, id);
    const formData = await request.formData();
    const file = formData.get("file");
    const recordingSecondsValue = formData.get("recordingSeconds");

    if (!(file instanceof File) || !isAudioLikeFile(file)) {
      return jsonError("Upload a supported audio file.");
    }

    const audioPath = await uploadAudioForNote(context.supabase, note, file);
    const recordingSeconds =
      typeof recordingSecondsValue === "string" ? Number(recordingSecondsValue) : undefined;

    const updatedNote = await updateNoteRecord(context.supabase, id, context.user.id, {
      accepted_version: "original",
      audio_path: audioPath,
      improved_text: null,
      source_metadata: mergeSourceMetadata(note.source_metadata, {
        file_name: file.name,
        file_size_bytes: file.size,
        mime_type: file.type,
        recording_seconds: Number.isFinite(recordingSeconds) ? recordingSeconds : undefined,
      }),
      status: "uploaded",
    });

    revalidatePath("/");
    revalidatePath(`/notes/${id}`);

    return NextResponse.json({ note: updatedNote });
  } catch (error) {
    return handleApiError(error, "Unable to upload audio.");
  }
}
