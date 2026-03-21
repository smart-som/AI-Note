import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { improveNote } from "@/lib/ai";
import { getErrorStatus, normalizeAIError } from "@/lib/ai-errors";
import { getApiContext, handleApiError, jsonError, resolveParams } from "@/lib/api";
import { getNoteForUser, updateNoteRecord } from "@/lib/notes";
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

    if (!note.original_text?.trim()) {
      return jsonError("Add source text before improving the note.");
    }

    if (note.status === "improving") {
      return jsonError("This note is already being improved.", 409);
    }

    await updateNoteRecord(context.supabase, id, context.user.id, {
      status: "improving",
    });

    let improvedText: string;

    try {
      improvedText = await improveNote(note);
    } catch (error) {
      throw normalizeAIError(error, "improve");
    }

    const updatedNote = await updateNoteRecord(context.supabase, id, context.user.id, {
      improved_text: improvedText,
      source_metadata: mergeSourceMetadata(note.source_metadata, {
        last_error: undefined,
      }),
      status: "ready",
    });

    revalidatePath("/");
    revalidatePath(`/notes/${id}`);

    return NextResponse.json({ note: updatedNote });
  } catch (error) {
    if (isSupabaseSetupError(error)) {
      return handleApiError(error, "Unable to improve note.");
    }

    try {
      const { id } = await resolveParams(params);
      const note = await getNoteForUser(context.supabase, context.user.id, id);
      const failedNote = await updateNoteRecord(context.supabase, id, context.user.id, {
        source_metadata: mergeSourceMetadata(note.source_metadata, {
          last_error: error instanceof Error ? error.message : "Unable to improve note.",
        }),
        status: "failed",
      });

      return NextResponse.json(
        {
          error: error instanceof Error ? error.message : "Unable to improve note.",
          note: failedNote,
        },
        { status: getErrorStatus(error) },
      );
    } catch (updateError) {
      return handleApiError(updateError, "Unable to improve note.");
    }
  }
}
