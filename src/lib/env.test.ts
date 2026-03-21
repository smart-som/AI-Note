import { afterEach, describe, expect, it, vi } from "vitest";

const originalEnv = {
  AI_PROVIDER: process.env.AI_PROVIDER,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL,
  GEMINI_TRANSCRIPTION_MODEL: process.env.GEMINI_TRANSCRIPTION_MODEL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_NOTE_MODEL: process.env.OPENAI_NOTE_MODEL,
  OPENAI_TRANSCRIPTION_MODEL: process.env.OPENAI_TRANSCRIPTION_MODEL,
};

async function loadEnvModule() {
  vi.resetModules();
  return import("@/lib/env");
}

afterEach(() => {
  process.env.AI_PROVIDER = originalEnv.AI_PROVIDER;
  process.env.GEMINI_API_KEY = originalEnv.GEMINI_API_KEY;
  process.env.GEMINI_MODEL = originalEnv.GEMINI_MODEL;
  process.env.GEMINI_TRANSCRIPTION_MODEL = originalEnv.GEMINI_TRANSCRIPTION_MODEL;
  process.env.NEXT_PUBLIC_APP_URL = originalEnv.NEXT_PUBLIC_APP_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = originalEnv.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY =
    originalEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
  process.env.OPENAI_API_KEY = originalEnv.OPENAI_API_KEY;
  process.env.OPENAI_NOTE_MODEL = originalEnv.OPENAI_NOTE_MODEL;
  process.env.OPENAI_TRANSCRIPTION_MODEL = originalEnv.OPENAI_TRANSCRIPTION_MODEL;
});

describe("env", () => {
  it("uses the public anon key when it is available", async () => {
    process.env.AI_PROVIDER = "openai";
    process.env.NEXT_PUBLIC_SUPABASE_URL = " https://example.supabase.co ";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = " anon-key ";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = " fallback-key ";

    const { env, isSupabaseConfigured } = await loadEnvModule();

    expect(env.supabaseUrl).toBe("https://example.supabase.co");
    expect(env.supabaseAnonKey).toBe("anon-key");
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("falls back to the publishable default key when needed", async () => {
    process.env.AI_PROVIDER = "openai";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "   ";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = "publishable-key";

    const { env, isSupabaseConfigured } = await loadEnvModule();

    expect(env.supabaseAnonKey).toBe("publishable-key");
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("reports missing Supabase config when the public url is absent", async () => {
    process.env.AI_PROVIDER = "openai";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = "";

    const { getMissingEnvVars, isSupabaseConfigured } = await loadEnvModule();

    expect(isSupabaseConfigured()).toBe(false);
    expect(getMissingEnvVars()).toContain("NEXT_PUBLIC_SUPABASE_URL");
  });

  it("uses Gemini when the provider is set to gemini", async () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.GEMINI_API_KEY = " gemini-key ";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = "";

    const { env, getAIProviderLabel, getMissingEnvVars, isAIConfigured } = await loadEnvModule();

    expect(env.aiProvider).toBe("gemini");
    expect(env.geminiApiKey).toBe("gemini-key");
    expect(getAIProviderLabel()).toBe("Gemini");
    expect(isAIConfigured()).toBe(true);
    expect(getMissingEnvVars()).not.toContain("GEMINI_API_KEY");
  });

  it("reports the Gemini key as missing when Gemini is selected", async () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.GEMINI_API_KEY = " ";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = "";

    const { getMissingEnvVars, isAIConfigured } = await loadEnvModule();

    expect(isAIConfigured()).toBe(false);
    expect(getMissingEnvVars()).toContain("GEMINI_API_KEY");
  });
});
