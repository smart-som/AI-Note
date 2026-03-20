import { CreateNoteShell } from "@/components/create-note-shell";
import { SetupNotice } from "@/components/setup-notice";
import { requireUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export default async function NewNotePage() {
  if (!isAppConfigured()) {
    return <SetupNotice />;
  }

  await requireUser();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <CreateNoteShell />
    </main>
  );
}
