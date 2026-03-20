import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { SetupNotice } from "@/components/setup-notice";
import { getServerSession } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export default async function LoginPage() {
  if (!isAppConfigured()) {
    return <SetupNotice />;
  }

  const { user } = await getServerSession();

  if (user) {
    redirect("/");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center px-4 py-8 sm:px-6">
      <section className="grid w-full gap-6 lg:grid-cols-[1.2fr_0.9fr]">
        <article className="panel space-y-6">
          <Link className="button-tertiary w-fit" href="/">
            <ArrowLeft className="h-4 w-4" />
            Back home
          </Link>
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
              Magic-link sign in
            </p>
            <h1 className="font-heading text-4xl font-semibold text-[var(--ink)] sm:text-5xl">
              Open the note studio on your phone and keep capture simple.
            </h1>
            <p className="max-w-xl text-sm leading-7 text-[var(--ink-soft)]">
              Sign in once, capture manual notes or audio on the go, and return later to
              improve the note with AI.
            </p>
          </div>
        </article>

        <article className="panel">
          <LoginForm />
        </article>
      </section>
    </main>
  );
}
