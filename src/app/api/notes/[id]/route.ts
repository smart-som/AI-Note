import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getApiContext, handleApiError, jsonError, resolveParams } from "@/lib/api";
import { getNoteForUser, updateNoteRecord } from "@/lib/notes";
import { deriveNoteTitle, mergeSourceMetadata } from "@/lib/note-utils";
import { updateNoteSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getApiContext();
  if ("error" in context) {
    return context.error;
  }

  const { id } = await resolveParams(params);
  const body = await request.json();
  const parsed = updateNoteSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid note update.");
  }

  try {
    const existing = await getNoteForUser(context.supabase, context.user.id, id);
    const nextOriginalText = parsed.data.originalText?.trim();
    const originalTextChanged =
      typeof parsed.data.originalText === "string" &&
      parsed.data.originalText !== (existing.original_text ?? "");

    const note = await updateNoteRecord(context.supabase, id, context.user.id, {
      accepted_version: originalTextChanged ? "original" : existing.accepted_version,
      improved_text: originalTextChanged ? null : existing.improved_text,
      original_text:
        typeof parsed.data.originalText === "string"
          ? parsed.data.originalText
          : existing.original_text,
      source_metadata: parsed.data.sourceMetadata
        ? mergeSourceMetadata(existing.source_metadata, parsed.data.sourceMetadata)
        : existing.source_metadata,
      status:
        originalTextChanged && existing.source_type === "manual"
          ? "ready"
          : originalTextChanged && existing.audio_path
            ? "transcribed"
            : existing.status,
      title:
        parsed.data.title?.trim() ||
        deriveNoteTitle(
          existing.title,
          nextOriginalText ?? existing.original_text ?? undefined,
          existing.source_type,
        ),
    });

    revalidatePath("/");
    revalidatePath(`/notes/${id}`);

    return NextResponse.json({ note });
  } catch (error) {
    return handleApiError(error, "Unable to update the note.");
  }
}
