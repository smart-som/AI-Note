import Link from "next/link";
import { ArrowRight, Mic, Sparkles, Upload } from "lucide-react";
import { NotesList } from "@/components/notes-list";
import { SetupNotice } from "@/components/setup-notice";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerSession } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";
import { listNotesForUser } from "@/lib/notes";
import { getSupabaseSetupMessage, isSupabaseSetupError } from "@/lib/supabase-setup";
import type { NoteRecord } from "@/lib/types";

export default async function HomePage() {
  if (!isAppConfigured()) {
    return <SetupNotice />;
  }

  const { supabase, user } = await getServerSession();

  if (!supabase || !user) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-4 py-10 sm:px-6">
        <section className="panel grid w-full gap-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
              Signal Notes
            </p>
            <h1 className="font-heading text-4xl font-semibold text-[var(--ink)] sm:text-6xl">
              Capture live conversations, then shape them into cleaner notes with AI.
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-[var(--ink-soft)]">
              The app is mobile-first now and structured for future Zoom, Meet, and Teams
              adapters later.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className="button-primary" href="/login">
              Open login
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link className="button-secondary" href="/notes/new">
              Preview create flow
            </Link>
          </div>
        </section>
      </main>
    );
  }

  let notes: NoteRecord[];

  try {
    notes = await listNotesForUser(supabase, user.id);
  } catch (error) {
    if (isSupabaseSetupError(error)) {
      return <SetupNotice projectIssue={getSupabaseSetupMessage(error)} />;
    }

    throw error;
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
      <header className="panel grid gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
              Signal Notes
            </p>
            <h1 className="font-heading max-w-3xl text-4xl font-semibold text-[var(--ink)] sm:text-6xl">
              Capture it messy. Review it clean.
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-[var(--ink-soft)]">
              Manual text, live audio, and uploaded recordings all feed one note pipeline so
              future meeting connectors can plug in without changing the experience.
            </p>
          </div>
          <SignOutButton />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[28px] bg-white/65 p-4">
            <Mic className="mb-3 h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-heading text-xl font-semibold text-[var(--ink)]">
              Live capture
            </h2>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-soft)]">
              Record a conversation or event, then transcribe after you stop.
            </p>
          </div>
          <div className="rounded-[28px] bg-white/65 p-4">
            <Upload className="mb-3 h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-heading text-xl font-semibold text-[var(--ink)]">
              Upload audio
            </h2>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-soft)]">
              Drop in recorded files and run the same transcript-to-note workflow.
            </p>
          </div>
          <div className="rounded-[28px] bg-white/65 p-4">
            <Sparkles className="mb-3 h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-heading text-xl font-semibold text-[var(--ink)]">
              Improve later
            </h2>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-soft)]">
              Keep the source text safe while AI proposes a cleaner version.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link className="button-primary" href="/notes/new">
            Create note
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <NotesList notes={notes} />
    </main>
  );
}
