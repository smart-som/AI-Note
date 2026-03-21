function readValue(value: string | undefined) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

export type AIProvider = "openai" | "gemini";

function readAiProvider(value: string | undefined): AIProvider {
  return value?.trim().toLowerCase() === "gemini" ? "gemini" : "openai";
}

// Next.js only inlines NEXT_PUBLIC_* env vars in client bundles when they are
// referenced statically, so avoid process.env[key] for shared browser code.
const nextPublicAppUrl = readValue(process.env.NEXT_PUBLIC_APP_URL);
const nextPublicSupabaseUrl = readValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
const nextPublicSupabaseAnonKey = readValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const nextPublicSupabasePublishableDefaultKey = readValue(
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
);
const aiProvider = readAiProvider(process.env.AI_PROVIDER);
const geminiApiKey = readValue(process.env.GEMINI_API_KEY);
const geminiNoteModel = readValue(process.env.GEMINI_MODEL);
const geminiTranscriptionModel = readValue(process.env.GEMINI_TRANSCRIPTION_MODEL);
const openAiApiKey = readValue(process.env.OPENAI_API_KEY);
const openAiNoteModel = readValue(process.env.OPENAI_NOTE_MODEL);
const openAiTranscriptionModel = readValue(process.env.OPENAI_TRANSCRIPTION_MODEL);

export const env = {
  appUrl: nextPublicAppUrl || "http://localhost:3000",
  aiProvider,
  geminiApiKey,
  geminiNoteModel: geminiNoteModel || "gemini-2.5-flash",
  geminiTranscriptionModel: geminiTranscriptionModel || "gemini-2.5-flash",
  openAiApiKey,
  openAiNoteModel: openAiNoteModel || "gpt-4.1-mini",
  openAiTranscriptionModel: openAiTranscriptionModel || "gpt-4o-mini-transcribe",
  supabaseAnonKey: nextPublicSupabaseAnonKey || nextPublicSupabasePublishableDefaultKey,
  supabaseUrl: nextPublicSupabaseUrl,
};

export function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function getAIProviderLabel(provider = env.aiProvider) {
  return provider === "gemini" ? "Gemini" : "OpenAI";
}

export function isAIConfigured() {
  if (env.aiProvider === "gemini") {
    return Boolean(env.geminiApiKey);
  }

  return Boolean(env.openAiApiKey);
}

export function isAppConfigured() {
  return isSupabaseConfigured() && isAIConfigured();
}

export function getMissingEnvVars() {
  const missing: string[] = [];

  if (!env.supabaseUrl) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }

  if (!env.supabaseAnonKey) {
    missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY");
  }

  if (env.aiProvider === "gemini") {
    if (!env.geminiApiKey) {
      missing.push("GEMINI_API_KEY");
    }
  } else if (!env.openAiApiKey) {
    missing.push("OPENAI_API_KEY");
  }

  return missing;
}
