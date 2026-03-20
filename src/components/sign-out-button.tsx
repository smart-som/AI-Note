"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  async function handleSignOut() {
    setError("");

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        throw signOutError;
      }

      startTransition(() => {
        router.push("/login");
        router.refresh();
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to sign out right now.",
      );
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        className="button-secondary inline-flex items-center gap-2"
        disabled={isPending}
        onClick={handleSignOut}
        type="button"
      >
        <LogOut className="h-4 w-4" />
        {isPending ? "Signing out..." : "Sign out"}
      </button>
      {error ? <p className="text-right text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
