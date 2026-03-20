"use client";

import type { FormEvent } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSent(false);
    setIsSubmitting(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const redirectUrl = `${window.location.origin}/auth/callback`;
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (authError) {
        throw authError;
      }

      setSent(true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "We could not send the magic link.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
          Email address
        </span>
        <div className="input-shell flex items-center gap-3">
          <Mail className="h-4 w-4 text-[var(--ink-soft)]" />
          <input
            autoComplete="email"
            className="input-base"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
            type="email"
            value={email}
          />
        </div>
      </label>

      <button className="button-primary w-full justify-center" disabled={isSubmitting} type="submit">
        <ArrowRight className="h-4 w-4" />
        {isSubmitting ? "Sending magic link..." : "Send magic link"}
      </button>

      {sent ? (
        <p className="rounded-3xl bg-[var(--sage-soft)] px-4 py-3 text-sm text-[var(--ink)]">
          Check your inbox for a secure sign-in link.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-3xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}
    </form>
  );
}
