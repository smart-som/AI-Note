import Link from "next/link";
import { getAIProviderLabel, getMissingEnvVars } from "@/lib/env";

interface SetupNoticeProps {
  projectIssue?: string;
}

export function SetupNotice({ projectIssue }: SetupNoticeProps) {
  const aiProviderLabel = getAIProviderLabel();
  const missingEnvVars = getMissingEnvVars();
  const hasMissingEnvVars = missingEnvVars.length > 0;
  const hasProjectIssue = Boolean(projectIssue?.trim());

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-10 sm:px-6">
      <section className="panel w-full space-y-6">
        <div className="inline-flex rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-[var(--ink)]">
          Setup Required
        </div>
        <div className="space-y-3">
          <h1 className="font-heading text-4xl font-semibold text-[var(--ink)] sm:text-5xl">
            {hasProjectIssue
              ? "Finish Supabase project setup to launch the note studio."
              : "Finish local setup to launch the note studio."}
          </h1>
          <p className="max-w-2xl text-sm leading-7 text-[var(--ink-soft)] sm:text-base">
            {hasProjectIssue ? (
              <>
                The app can reach Supabase, but the connected project is still missing
                required Signal Notes tables, storage, or policies. Run{" "}
                <code>supabase/schema.sql</code> in the Supabase SQL editor, then reload
                the app.
              </>
            ) : (
              <>
                The app is fully wired for magic-link auth, audio uploads, transcription,
                and AI note refinement. Copy <code>.env.example</code> to{" "}
                <code>.env.local</code>, add the missing values below, run{" "}
                <code>supabase/schema.sql</code>, and start the dev server.
              </>
            )}
          </p>
        </div>
        {hasMissingEnvVars ? (
          <div className="rounded-[28px] border border-white/80 bg-white/60 p-5 text-sm text-[var(--ink-soft)]">
            <p className="font-semibold text-[var(--ink)]">Missing environment values</p>
            <p className="mt-2">{missingEnvVars.join(", ")}</p>
          </div>
        ) : null}
        {hasProjectIssue ? (
          <div className="rounded-[28px] border border-white/80 bg-white/60 p-5 text-sm text-[var(--ink-soft)]">
            <p className="font-semibold text-[var(--ink)]">Project setup issue</p>
            <p className="mt-2">{projectIssue}</p>
          </div>
        ) : null}
        <div className="grid gap-3 rounded-[28px] border border-white/80 bg-white/60 p-5 text-sm text-[var(--ink-soft)]">
          {hasProjectIssue ? (
            <>
              <p>
                1. Open the Supabase project referenced by <code>.env.local</code>.
              </p>
              <p>
                2. Run the database and storage setup in <code>supabase/schema.sql</code>.
              </p>
              <p>
                3. Confirm Auth redirect URLs include <code>http://localhost:3000</code> and{" "}
                <code>http://localhost:3000/auth/callback</code>.
              </p>
            </>
          ) : (
            <>
              <p>
                1. Copy <code>.env.example</code> to <code>.env.local</code>.
              </p>
              <p>
                2. Add your Supabase values and the {aiProviderLabel} API key to{" "}
                <code>.env.local</code>.
              </p>
              <p>
                3. Run the database and storage policies in <code>supabase/schema.sql</code>.
              </p>
              <p>
                Keep <code>.env.example</code> secret-free so it stays safe to share.
              </p>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link className="button-primary" href="/login">
            Open login screen
          </Link>
          <Link className="button-secondary" href="/notes/new">
            Open compose screen
          </Link>
        </div>
      </section>
    </main>
  );
}
