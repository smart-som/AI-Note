import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseSetupMessage, isSupabaseSetupError } from "@/lib/supabase-setup";

function getKnownErrorStatus(error: unknown, fallbackStatus = 500) {
  if (
    typeof error === "object" &&
    error &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  ) {
    return (error as { status: number }).status;
  }

  return fallbackStatus;
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function jsonSetupError(message: string) {
  return NextResponse.json({ error: message, setupRequired: true }, { status: 503 });
}

export function handleApiError(error: unknown, fallbackMessage = "Unable to complete the request.") {
  if (isSupabaseSetupError(error)) {
    return jsonSetupError(getSupabaseSetupMessage(error));
  }

  return jsonError(
    error instanceof Error ? error.message : fallbackMessage,
    getKnownErrorStatus(error),
  );
}

export async function getApiContext() {
  if (!isSupabaseConfigured()) {
    return {
      error: jsonError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY.",
        503,
      ),
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        error: jsonError("Authentication required.", 401),
      };
    }

    return { supabase, user };
  } catch (error) {
    return {
      error: jsonError(
        error instanceof Error ? error.message : "Unable to prepare the request.",
        500,
      ),
    };
  }
}

export async function resolveParams<T>(params: Promise<T> | T) {
  return Promise.resolve(params);
}
