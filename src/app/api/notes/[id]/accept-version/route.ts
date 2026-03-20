import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { acceptVersionSchema } from "@/lib/validators";
import { getApiContext, handleApiError, jsonError, resolveParams } from "@/lib/api";
import { getNoteForUser, updateNoteRecord } from "@/lib/notes";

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
  const parsed = acceptVersionSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid version selection.");
  }

  try {
    const note = await getNoteForUser(context.supabase, context.user.id, id);

    if (parsed.data.version === "improved" && !note.improved_text?.trim()) {
      return jsonError("Generate an improved note before selecting it.");
    }

    const updatedNote = await updateNoteRecord(context.supabase, id, context.user.id, {
      accepted_version: parsed.data.version,
      status: note.status === "failed" ? "ready" : note.status,
    });

    revalidatePath("/");
    revalidatePath(`/notes/${id}`);

    return NextResponse.json({ note: updatedNote });
  } catch (error) {
    return handleApiError(error, "Unable to switch note versions.");
  }
}
