import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getServerSession() {
  if (!isSupabaseConfigured()) {
    return {
      supabase: null,
      user: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
}

export async function requireUser() {
  const { supabase, user } = await getServerSession();

  if (!supabase || !user) {
    redirect("/login");
  }

  return { supabase, user };
}
