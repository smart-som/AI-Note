import { notFound } from "next/navigation";
import { NoteDetailClient } from "@/components/note-detail-client";
import { SetupNotice } from "@/components/setup-notice";
import { requireUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";
import { getNoteForUser, isNoteAccessError } from "@/lib/notes";
import { getSupabaseSetupMessage, isSupabaseSetupError } from "@/lib/supabase-setup";

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isAppConfigured()) {
    return <SetupNotice />;
  }

  const { id } = await params;
  const { supabase, user } = await requireUser();
  let note = null;

  try {
    note = await getNoteForUser(supabase, user.id, id);
  } catch (error) {
    if (isSupabaseSetupError(error)) {
      return <SetupNotice projectIssue={getSupabaseSetupMessage(error)} />;
    }

    if (isNoteAccessError(error)) {
      notFound();
    }
  }

  if (!note) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <NoteDetailClient note={note} />
    </main>
  );
}
