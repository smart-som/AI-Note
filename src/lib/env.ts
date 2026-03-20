function readEnv(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

export const env = {
  appUrl: readEnv("NEXT_PUBLIC_APP_URL") || "http://localhost:3000",
  openAiApiKey: readEnv("OPENAI_API_KEY"),
  noteModel: readEnv("OPENAI_NOTE_MODEL") || "gpt-4.1-mini",
  transcriptionModel:
    readEnv("OPENAI_TRANSCRIPTION_MODEL") || "gpt-4o-mini-transcribe",
  supabaseAnonKey: readEnv(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY",
  ),
  supabaseUrl: readEnv("NEXT_PUBLIC_SUPABASE_URL"),
};

export function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function isOpenAIConfigured() {
  return Boolean(env.openAiApiKey);
}

export function isAppConfigured() {
  return isSupabaseConfigured() && isOpenAIConfigured();
}

export function getMissingEnvVars() {
  const missing: string[] = [];

  if (!env.supabaseUrl) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }

  if (!env.supabaseAnonKey) {
    missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY");
  }

  if (!env.openAiApiKey) {
    missing.push("OPENAI_API_KEY");
  }

  return missing;
}
