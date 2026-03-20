import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getApiContext, handleApiError, jsonError } from "@/lib/api";
import { createNoteRecord } from "@/lib/notes";
import { createNoteSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const context = await getApiContext();
  if ("error" in context) {
    return context.error;
  }

  const body = await request.json();
  const parsed = createNoteSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid note payload.");
  }

  const { originalText, sourceMetadata, sourceProvider, sourceType, title } = parsed.data;

  if (sourceType === "manual" && !originalText?.trim()) {
    return jsonError("Manual notes need source text before saving.");
  }

  try {
    const note = await createNoteRecord(context.supabase, context.user, {
      accepted_version: "original",
      audio_path: null,
      improved_text: null,
      original_text: originalText ?? null,
      source_metadata: sourceMetadata ?? {},
      source_provider: sourceProvider,
      source_type: sourceType,
      status: sourceType === "manual" ? "ready" : "draft",
      title,
    });

    revalidatePath("/");
    revalidatePath(`/notes/${note.id}`);

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Unable to create the note.");
  }
}
