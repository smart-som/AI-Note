import { createServerClient } from "@supabase/ssr";
import { type ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies";
import { env, isSupabaseConfigured } from "@/lib/env";
import type { Database } from "@/lib/types";

export const createClient = (cookieStore: ReadonlyRequestCookies) => {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured.");
  }

  return createServerClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, options, value }) => cookieStore.set(name, value, options));
        } catch {
          // This can be ignored from server components when middleware refreshes sessions.
        }
      },
    },
  });
};
